import { callable } from "@decky/api";

export interface TermInfo {
  id: string;
  title: string;
  command: string;
  alive: boolean;
  exit_code: number | null;
  rows: number;
  cols: number;
  buffer?: string;
}

export const getTerminals = callable<[], TermInfo[]>("get_terminals");
export const createTerminal = callable<[string, string | null, number, number], TermInfo>("create_terminal");
export const restartTerminal = callable<[string], TermInfo>("restart_terminal");
export const removeTerminal = callable<[string], boolean>("remove_terminal");
export const sendInput = callable<[string, string], void>("send_terminal_input");
export const resizeTerminal = callable<[string, number, number], void>("resize_terminal");
export const subscribeTerminal = callable<[string], TermInfo>("subscribe_terminal");
export const unsubscribeTerminal = callable<[string], void>("unsubscribe_terminal");
export const getConfigRaw = callable<[], Record<string, unknown>>("get_config");
export const appendConfig = callable<[Record<string, unknown>], Record<string, unknown>>("append_config");
export const setConfig = callable<[Record<string, unknown>], Record<string, unknown>>("set_config");
