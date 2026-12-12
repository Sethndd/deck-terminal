"""Smoke test for main.py using a fake `decky` module. Run: python3 tests/backend_smoke.py"""
import asyncio, os, sys, types, logging, tempfile

root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
events = []
fake = types.ModuleType("decky")
fake.HOME = os.path.expanduser("~")
fake.USER = os.environ.get("USER", "deck")
fake.DECKY_PLUGIN_SETTINGS_DIR = tempfile.mkdtemp()
fake.logger = logging.getLogger("t")
logging.basicConfig(level=logging.INFO)
async def emit(ev, *a): events.append((ev, a))
fake.emit = emit
sys.modules["decky"] = fake
sys.path.insert(0, root)
import main

async def run():
    p = main.Plugin(); await p._main()
    await p.create_terminal("a", None, 30, 100)
    await p.subscribe_terminal("a")
    await asyncio.sleep(1.0)
    await p.send_terminal_input("a", "printf '\\033]0;mytitle\\007'; tput cols; tput lines; echo héllo; env | grep -c LD_LIBRARY\r")
    await asyncio.sleep(1.0)
    await p.resize_terminal("a", 40, 120)
    await p.send_terminal_input("a", "tput cols; tput lines; exit 3\r")
    await asyncio.sleep(1.5)
    info = (await p.get_terminals())[0]
    out = "".join(a[0] for e, a in events if e.startswith("terminal_output"))
    print("info:", info)
    print("title events:", [a for e, a in events if e.startswith("terminal_title")][-1:])
    print("exit events:", [a for e, a in events if e.startswith("terminal_exit")])
    print("output tail:", repr(out[-200:]))
    assert info["alive"] is False and info["exit_code"] == 3
    assert "100" in out and "120" in out and "héllo" in out
    await p.append_config({"a": {"b": 1}}); await p.append_config({"a": {"c": 2}})
    assert (await p.get_config()) == {"a": {"b": 1, "c": 2}}
    await p.create_terminal("b"); await p.remove_terminal("b")
    await p._unload()
    print("OK")
asyncio.run(run())
