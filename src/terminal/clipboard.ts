import type { Terminal } from "@xterm/xterm";
import { currentConfig } from "../config";
import { t } from "../i18n";
import { showToast } from "./toast";

/**
 * System clipboard access. It must go through the window the page lives in: `navigator.clipboard` of SharedJSContext
 * (where plugin code runs) is never focused and always rejects ("Document is not focused"). gamescope bridges the
 * Xwayland clipboards, so what is written here is visible to Firefox and the other way round.
 */
const clipboardOf = (term: Terminal) => term.element?.ownerDocument.defaultView?.navigator.clipboard;

const warn = (what: string, e: unknown) => {
  if (currentConfig().debugButtons) console.warn(`[deck-terminal] clipboard ${what} failed`, e);
};

/** Put `text` on the system clipboard and say so. Returns false when it is empty or the write failed. */
export async function copyText(term: Terminal, text: string): Promise<boolean> {
  if (!text) return false;
  try {
    await clipboardOf(term)?.writeText(text);
    showToast(t("toast.copied"));
    return true;
  } catch (e) {
    warn("write", e);
    showToast(t("toast.copyFailed"));
    return false;
  }
}

/** Copy the terminal's current selection. Returns false when nothing is selected or the write failed. */
export async function copySelection(term: Terminal): Promise<boolean> {
  if (!term.hasSelection()) {
    showToast(t("toast.nothingSelected"));
    return false;
  }
  return copyText(term, term.getSelection());
}

/** Paste the clipboard into the terminal (term.paste honours bracketed paste mode). */
export async function pasteClipboard(term: Terminal): Promise<boolean> {
  try {
    const text = await clipboardOf(term)?.readText();
    if (!text) {
      showToast(t("toast.clipboardEmpty"));
      return false;
    }
    term.paste(text);
    return true;
  } catch (e) {
    warn("read", e);
    showToast(t("toast.pasteFailed"));
    return false;
  }
}
