import { TextField } from "@decky/ui";
import type { Terminal } from "@xterm/xterm";
import { useEffect, useRef } from "react";
import { translateKey } from "../input/keys";

export interface KeyboardApi {
  toggle(): void;
  isOpen(): boolean;
}

interface Props {
  apiRef: { current: KeyboardApi | null };
  getTerm: () => Terminal;
  send: (data: string) => void;
  debug: () => boolean;
  /** Called when the Steam keyboard closes, so the page can take gamepad focus back. */
  onClosed: () => void;
  /** Fired when we open the Steam keyboard or it closes (so the page can make room for it). */
  onOpenChange: (open: boolean) => void;
}

const SENTINEL = "​"; // keeps one character in the input so Backspace always has something to delete
const DEDUP_MS = 150;

/**
 * Hidden Steam TextField bound to Steam's virtual keyboard. DOM focus stays on its <input> while the
 * keyboard is open (moving focus to xterm's textarea would close it). All keyboard input, on-screen
 * or physical, goes through one translation path (input/keys.ts).
 */
export function KeyboardBridge({ apiRef, getTerm, send, debug, onClosed, onOpenChange }: Props) {
  const wrap = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const input = wrap.current?.querySelector("input") as HTMLInputElement | null;
    if (!input) {
      console.error("[deck-terminal] hidden input not found");
      return;
    }
    const win = input.ownerDocument.defaultView ?? window;
    let open = false;
    let last = { data: "", at: 0, tag: "" };

    const reset = () => {
      input.value = SENTINEL;
      try {
        input.setSelectionRange(1, 1);
      } catch {
        /* not selectable right now */
      }
    };
    reset();

    const emit = (data: string, tag: "k" | "i") => {
      const now = performance.now();
      if (data === last.data && now - last.at < DEDUP_MS && tag !== last.tag) return; // same key via keydown+input
      last = { data, at: now, tag };
      send(data);
    };

    const clipboardShortcut = (e: KeyboardEvent): boolean => {
      if (!(e.ctrlKey && e.shiftKey)) return false;
      const term = getTerm();
      if (e.key === "C" || e.key === "c") {
        const sel = term.getSelection();
        if (sel) navigator.clipboard?.writeText(sel).catch(() => {});
        return true;
      }
      if (e.key === "V" || e.key === "v") {
        navigator.clipboard?.readText().then((t) => t && term.paste(t)).catch(() => {});
        return true;
      }
      return false;
    };

    const handleKey = (e: KeyboardEvent) => {
      if (debug()) console.log("[deck-terminal] keydown", e.key, e.code, { c: e.ctrlKey, a: e.altKey, s: e.shiftKey });
      if (e.isComposing) return;
      if (clipboardShortcut(e)) {
        e.preventDefault();
        return;
      }
      const seq = translateKey(e, getTerm().modes.applicationCursorKeysMode);
      if (seq === null) return;
      e.preventDefault();
      e.stopPropagation();
      emit(seq, "k");
    };

    const onInputKeydown = (e: KeyboardEvent) => handleKey(e);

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

    // Physical keyboard while the hidden input is not focused (keyboard closed).
    const onWindowKeydown = (e: KeyboardEvent) => {
      if (e.target === input) return;
      handleKey(e);
    };

    // "open" means: we asked Steam to show its keyboard. Steam may also focus this input through
    // gamepad navigation without showing a keyboard, so focus alone must not count as open.
    const onFocus = () => {
      reset();
    };
    const onBlur = () => {
      if (!open) return;
      open = false;
      onOpenChange(false);
      window.setTimeout(onClosed, 50);
    };

    input.addEventListener("keydown", onInputKeydown);
    input.addEventListener("input", onInput);
    input.addEventListener("focus", onFocus);
    input.addEventListener("blur", onBlur);
    win.addEventListener("keydown", onWindowKeydown, true);

    apiRef.current = {
      isOpen: () => open,
      toggle: () => {
        if (open) {
          input.blur();
        } else {
          open = true;
          onOpenChange(true);
          input.focus();
          input.click(); // Steam shows the keyboard on click of a keyboard-target input
        }
      },
    };

    return () => {
      apiRef.current = null;
      input.removeEventListener("keydown", onInputKeydown);
      input.removeEventListener("input", onInput);
      input.removeEventListener("focus", onFocus);
      input.removeEventListener("blur", onBlur);
      win.removeEventListener("keydown", onWindowKeydown, true);
    };
  }, []);

  return (
    <div
      ref={wrap}
      style={{ position: "absolute", left: 0, top: 0, width: 1, height: 1, overflow: "hidden", opacity: 0, pointerEvents: "none" }}
    >
      <TextField value={undefined} onChange={() => {}} />
    </div>
  );
}
