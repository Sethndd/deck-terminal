"""Deck Terminal backend: PTY sessions for the Decky frontend.

PTY layer is ptyprocess (ISC, vendored in py_modules/). Output is read with
loop.add_reader (no polling, no blocking reads), decoded incrementally as UTF-8
and pushed to the frontend as events:

    terminal_output#<id>  (text)
    terminal_title#<id>   (title)
    terminal_exit#<id>    (exit code, or -signal)
"""

import asyncio
import codecs
import errno
import json
import os
import pwd
import re
import sys
import traceback
from typing import Any, Optional

import decky

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "py_modules"))
from ptyprocess import PtyProcess  # noqa: E402

BUFFER_MAX = 512 * 1024  # raw bytes kept per terminal for replay
READ_SIZE = 64 * 1024
OSC_TITLE = re.compile(rb"\x1b\][02];([^\x07\x1b]*)(?:\x07|\x1b\\)")
OSC_TAIL_MAX = 1024
DEFAULT_ROWS, DEFAULT_COLS = 24, 80

# Variables injected by Steam's runtime that break ordinary programs.
STRIP_ENV = ("LD_LIBRARY_PATH", "LD_PRELOAD")


def _user_shell() -> str:
    try:
        shell = pwd.getpwuid(os.getuid()).pw_shell
        if shell and os.path.exists(shell):
            return shell
    except KeyError:
        pass
    return os.environ.get("SHELL") or "/bin/bash"


def _build_env() -> dict:
    env = {k: v for k, v in os.environ.items() if k not in STRIP_ENV}
    env["TERM"] = "xterm-256color"
    env["COLORTERM"] = "truecolor"
    if "UTF-8" not in env.get("LANG", "").upper().replace("UTF8", "UTF-8"):
        env["LANG"] = "C.UTF-8"
    env["HOME"] = decky.HOME
    env.setdefault("USER", decky.USER)
    env["SHELL"] = _user_shell()
    # Decky starts plugins with a minimal environment. Programs that talk to the session (audio for
    # Claude Code voice, D-Bus) need these to find PipeWire/PulseAudio and the session bus.
    runtime = f"/run/user/{os.getuid()}"
    if os.path.isdir(runtime):
        env.setdefault("XDG_RUNTIME_DIR", runtime)
        if os.path.exists(f"{runtime}/bus"):
            env.setdefault("DBUS_SESSION_BUS_ADDRESS", f"unix:path={runtime}/bus")
        if os.path.exists(f"{runtime}/pulse/native"):
            env.setdefault("PULSE_SERVER", f"unix:{runtime}/pulse/native")
    return env


def _deep_merge(base: dict, extra: dict) -> dict:
    for key, value in extra.items():
        if isinstance(value, dict) and isinstance(base.get(key), dict):
            _deep_merge(base[key], value)
        else:
            base[key] = value
    return base


class Terminal:
    def __init__(self, tid: str, command: Optional[str]):
        self.id = tid
        self.command = (command or "").strip()
        self.proc: Optional[PtyProcess] = None
        self.rows, self.cols = DEFAULT_ROWS, DEFAULT_COLS
        self.title = ""
        self.buffer = bytearray()
        self.alive = False
        self.exit_code: Optional[int] = None
        self.subscribed = False
        self._decoder = codecs.getincrementaldecoder("utf-8")(errors="replace")
        self._osc_tail = b""
        self._out: "asyncio.Queue[tuple[str, Any]]" = asyncio.Queue()
        self._sender: Optional[asyncio.Task] = None
        self._wbuf = bytearray()
        self._writer_on = False
        self._loop = asyncio.get_running_loop()

    # -- lifecycle ---------------------------------------------------------

    def start(self) -> None:
        shell = _user_shell()
        argv = [shell, "-l"] if not self.command else [shell, "-l", "-i", "-c", self.command]
        self.proc = PtyProcess.spawn(
            argv,
            cwd=decky.HOME,
            env=_build_env(),
            dimensions=(self.rows, self.cols),
        )
        os.set_blocking(self.proc.fd, False)
        self.alive = True
        self.exit_code = None
        self._decoder.reset()
        self._osc_tail = b""
        self._loop.add_reader(self.proc.fd, self._on_readable)
        if self._sender is None or self._sender.done():
            self._sender = self._loop.create_task(self._send_loop())

    async def close(self) -> None:
        """Stop reading, kill the child and release the fd."""
        proc = self.proc
        if proc is not None:
            self._stop_io(proc.fd)
            self.proc = None
            await asyncio.to_thread(self._kill, proc)
        self.alive = False
        if self._sender is not None:
            self._sender.cancel()
            self._sender = None

    @staticmethod
    def _kill(proc: PtyProcess) -> None:
        try:
            proc.close(force=True)
        except Exception:
            decky.logger.error("close failed:\n" + traceback.format_exc())

    def _stop_io(self, fd: int) -> None:
        try:
            self._loop.remove_reader(fd)
        except Exception:
            pass
        if self._writer_on:
            try:
                self._loop.remove_writer(fd)
            except Exception:
                pass
            self._writer_on = False
        self._wbuf.clear()

    # -- output ------------------------------------------------------------

    def _on_readable(self) -> None:
        proc = self.proc
        if proc is None:
            return
        try:
            data = os.read(proc.fd, READ_SIZE)
        except BlockingIOError:
            return
        except OSError as e:
            if e.errno == errno.EIO:
                data = b""  # child closed the slave side: EOF
            else:
                decky.logger.error(f"read error on {self.id}: {e}")
                data = b""
        if not data:
            self._on_eof(proc)
            return
        self.buffer += data
        if len(self.buffer) > BUFFER_MAX:
            del self.buffer[: len(self.buffer) - BUFFER_MAX]
        self._scan_title(data)
        if self.subscribed:
            text = self._decoder.decode(data)
            if text:
                self._out.put_nowait(("output", text))

    def _scan_title(self, data: bytes) -> None:
        chunk = self._osc_tail + data
        last = None
        for m in OSC_TITLE.finditer(chunk):
            last = m
        if last is not None:
            title = last.group(1).decode("utf-8", errors="replace")
            if title != self.title:
                self.title = title
                self._out.put_nowait(("title", title))
        # Keep an unterminated OSC for the next chunk.
        start = chunk.rfind(b"\x1b]", last.end() if last else 0)
        self._osc_tail = chunk[start:][:OSC_TAIL_MAX] if start != -1 else b""

    def _on_eof(self, proc: PtyProcess) -> None:
        self._stop_io(proc.fd)
        self._loop.create_task(self._reap(proc))

    async def _reap(self, proc: PtyProcess) -> None:
        code = await asyncio.to_thread(self._wait_exit, proc)
        if self.proc is proc:  # not replaced by a restart
            self.alive = False
            self.exit_code = code
            self._out.put_nowait(("exit", code))

    @staticmethod
    def _wait_exit(proc: PtyProcess) -> int:
        for _ in range(30):
            if not proc.isalive():
                break
            import time
            time.sleep(0.1)
        else:
            proc.terminate(force=True)
        if proc.exitstatus is not None:
            return proc.exitstatus
        if proc.signalstatus is not None:
            return -proc.signalstatus
        return 0

    async def _send_loop(self) -> None:
        while True:
            kind, payload = await self._out.get()
            if kind == "output":
                # Coalesce everything already queued so we emit fewer events.
                parts = [payload]
                held: list = []
                while not self._out.empty():
                    k, p = self._out.get_nowait()
                    if k == "output":
                        parts.append(p)
                    else:
                        held.append((k, p))
                await self._emit("output", "".join(parts))
                for k, p in held:
                    await self._emit(k, p)
            else:
                await self._emit(kind, payload)

    async def _emit(self, kind: str, payload: Any) -> None:
        try:
            await decky.emit(f"terminal_{kind}#{self.id}", payload)
        except Exception:
            decky.logger.error("emit failed:\n" + traceback.format_exc())

    # -- input -------------------------------------------------------------

    def write(self, data: bytes) -> None:
        proc = self.proc
        if proc is None or not self.alive:
            return
        if self._wbuf:
            self._wbuf += data
            return
        try:
            n = os.write(proc.fd, data)
        except BlockingIOError:
            n = 0
        except OSError as e:
            decky.logger.error(f"write error on {self.id}: {e}")
            return
        if n < len(data):
            self._wbuf += data[n:]
            if not self._writer_on:
                self._loop.add_writer(proc.fd, self._on_writable)
                self._writer_on = True

    def _on_writable(self) -> None:
        proc = self.proc
        if proc is None:
            return
        try:
            n = os.write(proc.fd, bytes(self._wbuf))
        except BlockingIOError:
            return
        except OSError as e:
            decky.logger.error(f"write error on {self.id}: {e}")
            self._wbuf.clear()
            n = 0
        del self._wbuf[:n]
        if not self._wbuf and self._writer_on:
            self._loop.remove_writer(proc.fd)
            self._writer_on = False

    def resize(self, rows: int, cols: int) -> None:
        self.rows, self.cols = rows, cols
        if self.proc is not None and self.alive:
            # TIOCSWINSZ on the master; the kernel signals the foreground group.
            self.proc.setwinsize(rows, cols)

    def info(self) -> dict:
        return {
            "id": self.id,
            "title": self.title,
            "command": self.command,
            "alive": self.alive,
            "exit_code": self.exit_code,
            "rows": self.rows,
            "cols": self.cols,
        }


class Plugin:
    terminals: dict

    async def _main(self):
        self.terminals = {}
        self.config_path = os.path.join(decky.DECKY_PLUGIN_SETTINGS_DIR, "config.json")
        decky.logger.info("Deck Terminal backend started")

    async def _unload(self):
        for term in list(self.terminals.values()):
            await term.close()
        self.terminals.clear()
        decky.logger.info("Deck Terminal backend unloaded")

    # -- terminals ---------------------------------------------------------

    async def get_terminals(self) -> list:
        return [t.info() for t in self.terminals.values()]

    async def create_terminal(self, id: str, cmd: Optional[str] = None,
                              rows: int = DEFAULT_ROWS, cols: int = DEFAULT_COLS) -> dict:
        existing = self.terminals.get(id)
        if existing is not None:
            return existing.info()
        term = Terminal(id, cmd)
        term.rows, term.cols = int(rows), int(cols)
        term.start()
        self.terminals[id] = term
        decky.logger.info(f"created terminal {id} cmd={term.command!r}")
        return term.info()

    async def restart_terminal(self, id: str) -> dict:
        term = self.terminals.get(id)
        if term is None:
            raise KeyError(id)
        if term.proc is not None:
            await term.close()
        term.buffer.clear()
        term.start()
        return term.info()

    async def remove_terminal(self, id: str) -> bool:
        term = self.terminals.pop(id, None)
        if term is None:
            return False
        await term.close()
        decky.logger.info(f"removed terminal {id}")
        return True

    async def send_terminal_input(self, id: str, data: str) -> None:
        term = self.terminals.get(id)
        if term is not None:
            term.write(data.encode("utf-8"))

    async def resize_terminal(self, id: str, rows: int, cols: int) -> None:
        term = self.terminals.get(id)
        if term is not None:
            term.resize(int(rows), int(cols))

    async def subscribe_terminal(self, id: str) -> dict:
        """Start output events and return the replay buffer atomically."""
        term = self.terminals.get(id)
        if term is None:
            raise KeyError(id)
        term.subscribed = True
        info = term.info()
        info["buffer"] = bytes(term.buffer).decode("utf-8", errors="replace")
        return info

    async def unsubscribe_terminal(self, id: str) -> None:
        term = self.terminals.get(id)
        if term is not None:
            term.subscribed = False

    async def get_buffer(self, id: str) -> str:
        term = self.terminals.get(id)
        return bytes(term.buffer).decode("utf-8", errors="replace") if term else ""

    # -- config ------------------------------------------------------------

    def _read_config(self) -> dict:
        try:
            with open(self.config_path, "r", encoding="utf-8") as f:
                data = json.load(f)
            return data if isinstance(data, dict) else {}
        except FileNotFoundError:
            return {}
        except Exception:
            decky.logger.error("config unreadable:\n" + traceback.format_exc())
            return {}

    def _write_config(self, data: dict) -> None:
        os.makedirs(os.path.dirname(self.config_path), exist_ok=True)
        tmp = self.config_path + ".tmp"
        with open(tmp, "w", encoding="utf-8") as f:
            json.dump(data, f, indent=2, ensure_ascii=False)
        os.replace(tmp, self.config_path)

    async def get_config(self) -> dict:
        return self._read_config()

    async def append_config(self, patch: dict) -> dict:
        """Deep-merge `patch` into the stored config (lists are replaced)."""
        merged = _deep_merge(self._read_config(), patch)
        self._write_config(merged)
        return merged

    async def set_config(self, config: dict) -> dict:
        self._write_config(config)
        return config
