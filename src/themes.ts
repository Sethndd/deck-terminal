export type ThemeName = "dark" | "dracula" | "solarized" | "light";

export interface Theme {
  label: string;
  colors: { background: string; foreground: string; cursor: string; selectionBackground?: string };
}

export const THEMES: Record<ThemeName, Theme> = {
  dark: { label: "Dark", colors: { background: "#000000", foreground: "#e6e6e6", cursor: "#e6e6e6" } },
  dracula: { label: "Dracula", colors: { background: "#282a36", foreground: "#f8f8f2", cursor: "#f8f8f2", selectionBackground: "#44475a" } },
  solarized: { label: "Solarized Dark", colors: { background: "#002b36", foreground: "#93a1a1", cursor: "#93a1a1", selectionBackground: "#073642" } },
  light: { label: "Light", colors: { background: "#fdf6e3", foreground: "#073642", cursor: "#073642", selectionBackground: "#eee8d5" } },
};
