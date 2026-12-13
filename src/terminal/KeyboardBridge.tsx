import { TextField } from "@decky/ui";
import type { Terminal } from "@xterm/xterm";
import { useEffect, useRef, useState } from "react";
import { translateKey } from "../input/keys";
import { resolveClasses } from "../steam/chrome";

export interface KeyboardApi {
  open(): void;
  close(): void;
  isOpen(): boolean;
}

interface Props {
  apiRef: { current: KeyboardApi | null };
  getTerm: () => Terminal;
  send: (data: string) => void;
  debug: () => boolean;
  /** Called when the Steam keyboard closes, so the page can take gamepad focus back. */
  onClosed: () => void;
  /** Fired when we open the Steam keyboard or it closes. */
  onOpenChange: (open: boolean) => void;
}

const SENTINEL = "​"; // keeps one character in the input so Backspace always has something to delete
const DEDUP_MS = 150;

/**
 * Keyboard input, one translation path (input/keys.ts) for everything:
 *  - physical keyboard: a window-level keydown listener (always on);
 *  - Steam's on-screen keyboard: a hidden Steam TextField that is mounted ONLY while the keyboard is
 *    open. If it were always mounted, Steam's gamepad navigation would focus it instead of the page and
 *    the controller buttons would stop reaching the terminal. DOM focus stays on that <input> while the
 *    keyboard is open (moving focus to xterm's textarea would close it).
 */
export function KeyboardBridge({ apiRef, getTerm, send, debug, onClosed, onOpenChange }: Props) {
  const [mounted, setMounted] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const probe = useRef<HTMLDivElement>(null); // always mounted: gives us the right window
  const openRef = useRef(false);
  const last = useRef({ data: "", at: 0, tag: "" });

  const emit = (data: string, tag: "k" | "i") => {
    const now = performance.now();
    const l = last.current;
    if (data === l.data && now - l.at < DEDUP_MS && tag !== l.tag) return; // same key via keydown+input
    last.current = { data, at: now, tag };
    send(data);
  };

  const handleKey = (e: KeyboardEvent): boolean => {
    if (debug()) console.log("[deck-terminal] keydown", e.key, e.code, { c: e.ctrlKey, a: e.altKey, s: e.shiftKey });
    if (e.isComposing) return false;
    const term = getTerm();
    if (e.ctrlKey && e.shiftKey) {
      if (e.key === "C" || e.key === "c") {
        const sel = term.getSelection();
        if (sel) navigator.clipboard?.writeText(sel).catch(() => {});
        e.preventDefault();
        return true;
      }
      if (e.key === "V" || e.key === "v") {
        navigator.clipboard?.readText().then((t) => t && term.paste(t)).catch(() => {});
        e.preventDefault();
        return true;
      }
    }
    const seq = translateKey(e, term.modes.applicationCursorKeysMode);
    if (seq === null) return false;
    e.preventDefault();
    e.stopPropagation();
    emit(seq, "k");
    return true;
  };

  // Physical keyboard + API. Window of the page, not SharedJSContext.
  useEffect(() => {
    const win = probe.current?.ownerDocument.defaultView ?? window;
    const onWindowKeydown = (e: KeyboardEvent) => {
      if (openRef.current && (e.target as HTMLElement)?.tagName === "INPUT") return; // hidden input handles its own
      handleKey(e);
    };
    win.addEventListener("keydown", onWindowKeydown, true);
    apiRef.current = {
      isOpen: () => openRef.current,
      open: () => {
        if (openRef.current) return;
        openRef.current = true;
        onOpenChange(true);
        setMounted(true);
      },
      close: () => {
        wrap.current?.querySelector("input")?.blur();
        close();
      },
    };
    return () => {
      apiRef.current = null;
      win.removeEventListener("keydown", onWindowKeydown, true);
    };
  }, []);

  const close = () => {
    ((globalThis as any).__deckTerminal?.trace ?? []).push(`${Math.round(performance.now())} kbd-close open=${openRef.current}`);
    if (!openRef.current) return;
    openRef.current = false;
    setMounted(false);
    onOpenChange(false);
    // Take gamepad focus back right away, and again shortly after in case Steam re-focuses the field.
    const pw = probe.current?.ownerDocument.defaultView ?? window;
    [0, 100, 300].forEach((ms) => pw.setTimeout(onClosed, ms));
  };

  // When the hidden field appears: wire it, focus it and ask Steam to show its keyboard.
  useEffect(() => {
    if (!mounted) return;
    const input = wrap.current?.querySelector("input") as HTMLInputElement | null;
    if (!input) {
      console.error("[deck-terminal] hidden input not found");
      close();
      return;
    }
    const reset = () => {
      input.value = SENTINEL;
      try {
        input.setSelectionRange(1, 1);
      } catch {
        /* not selectable right now */
      }
    };
    const onKeydown = (e: KeyboardEvent) => void handleKey(e);
    const onInput = (e: Event) => {
      const ev = e as InputEvent;
      if (debug()) console.log("[deck-terminal] input", ev.inputType, JSON.stringify(ev.data));
      switch (ev.inputType) {
        case "insertText":
        case "insertCompositionText":
          if (ev.data) emit(ev.data, "i");
          break;
        case "insertLineBreak":
          emit("\r", "i");
          break;
        case "deleteContentBackward":
          emit("\x7f", "i");
          break;
        case "insertFromPaste":
          if (ev.data) getTerm().paste(ev.data);
          break;
      }
      reset();
    };
    const onBlur = () => close();
    input.addEventListener("keydown", onKeydown);
    input.addEventListener("input", onInput);
    input.addEventListener("blur", onBlur);
    reset();
    // Let Steam finish mounting its keyboard hooks before asking for focus + click.
    const pw = input.ownerDocument.defaultView ?? window;
    const t = pw.setTimeout(() => {
      input.focus();
      input.click(); // Steam shows the keyboard on click of a keyboard-target input
    }, 50);
    // Steam hides its keyboard (B, or the keyboard key) without blurring our input, so watch the
    // keyboard container itself: once it has been seen and is gone, we are closed.
    const doc = input.ownerDocument;
    const sel = resolveClasses("VirtualKeyboardContainer").map((c) => "." + c).join(",");
    const started = performance.now();
    let seen = false;
    const watcher = pw.setInterval(() => {
      const shown = !!sel && [...doc.querySelectorAll(sel)].some((el) => el.getBoundingClientRect().height > 0);
      if (shown) seen = true;
      else if ((seen && performance.now() - started > 400) || performance.now() - started > 3000) {
        input.blur();
        close();
      }
    }, 50);
    return () => {
      pw.clearInterval(watcher);
      pw.clearTimeout(t);
      input.removeEventListener("keydown", onKeydown);
      input.removeEventListener("input", onInput);
      input.removeEventListener("blur", onBlur);
    };
  }, [mounted]);

  return (
    <div ref={probe} style={{ position: "absolute", left: 0, top: 0, width: 0, height: 0 }}>
      {mounted && (
        <div
          ref={wrap}
          style={{ position: "absolute", left: 0, top: 0, width: 1, height: 1, overflow: "hidden", opacity: 0, pointerEvents: "none" }}
        >
          <TextField value={undefined} onChange={() => {}} />
        </div>
      )}
    </div>
  );
}
