/**
 * Tiny localization layer. Decky has no plugin i18n, so: English is the source language, Spanish the
 * second one, picked from Steam's UI language (the page URL carries `LANGUAGE=<name>`).
 */
const EN = {
  // panel
  "panel.terminals": "Terminals",
  "panel.add": "Add Terminal",
  "panel.settings": "Settings",
  "panel.shell": "Shell",
  "panel.exited": "(exited)",
  // settings sidebar
  "settings.title": "Deck Terminal",
  "settings.terminal": "Terminal",
  "settings.buttons": "Buttons",
  "settings.commands": "Quick commands",
  "settings.help": "Help",
  // terminal settings
  "term.appearance": "Appearance",
  "term.font": "Font",
  "term.font.custom": "Custom font family (CSS)",
  "term.font.custom.desc": "Any installed font, e.g. 'FiraCode Nerd Font Mono'. Empty = use the list above.",
  "term.fontSize": "Font size",
  "term.lineHeight": "Line height",
  "term.theme": "Color theme",
  "term.cursor": "Cursor style",
  "term.cursorBlink": "Blinking cursor",
  "term.scrollback": "Scrollback lines",
  "term.behavior": "Behavior",
  "term.defaultCommand": "Command for new terminals",
  "term.defaultCommand.desc": "Empty = your login shell. Example: claude",
  "term.holdTime": "Hold time",
  "term.holdTime.desc": "How long a button is held to trigger its hold action (all buttons).",
  "term.repeatDelay": "Key repeat delay",
  "term.repeatInterval": "Key repeat interval",
  "term.scrollLines": "Lines per scroll step",
  "term.keyboardPos": "Keyboard opens at",
  "term.layout": "Layout",
  "term.hintPos": "Exit hint position",
  "term.insetTop": "Top margin",
  "term.insetBottom": "Bottom margin",
  "term.debug": "Log button presses",
  "term.debug.desc": "Writes button events to the Steam console (for troubleshooting).",
  "term.reset": "Reset terminal settings to defaults",
  "term.top": "Top",
  "term.bottom": "Bottom",
  "term.block": "Block",
  "term.bar": "Bar",
  "term.underline": "Underline",
  "hint.topRight": "Top right",
  "hint.topLeft": "Top left",
  "hint.bottomLeft": "Bottom left",
  "hint.bottomRight": "Bottom right",
  "hint.bottomCenter": "Bottom center",
  "hint.hidden": "Hidden",
  "ms": "ms",
  // quick commands editor
  "cmd.intro": "Hold L2 in a terminal to open the wheel. Entries fill the wheel 8 at a time (N, NE, E, SE, S, SW, W, NW); L1/R1 flip between pages.",
  "cmd.page": "Wheel page",
  "cmd.add": "Add entry",
  "cmd.reset": "Reset to the default commands",
  "cmd.edit": "Edit entry",
  "cmd.label": "Label",
  "cmd.kind": "Type",
  "cmd.kind.text": "Text",
  "cmd.kind.keys": "Key",
  "cmd.text": "Text to send",
  "cmd.submit": "Press Enter after it",
  "cmd.key": "Key to send",
  "cmd.delete": "Delete",
  "cmd.moveUp": "Move earlier",
  "cmd.moveDown": "Move later",
  "cmd.save": "Save",
  "cmd.cancel": "Cancel",
  "cmd.new": "New command",
} as const;

export type Key = keyof typeof EN;

const ES: Partial<Record<Key, string>> = {
  "panel.terminals": "Terminales",
  "panel.add": "Agregar terminal",
  "panel.settings": "Ajustes",
  "panel.shell": "Shell",
  "panel.exited": "(terminada)",
  "settings.title": "Deck Terminal",
  "settings.terminal": "Terminal",
  "settings.buttons": "Botones",
  "settings.commands": "Comandos rápidos",
  "settings.help": "Ayuda",
  "term.appearance": "Apariencia",
  "term.font": "Fuente",
  "term.font.custom": "Fuente personalizada (CSS)",
  "term.font.custom.desc": "Cualquier fuente instalada, p. ej. 'FiraCode Nerd Font Mono'. Vacío = usar la lista de arriba.",
  "term.fontSize": "Tamaño de fuente",
  "term.lineHeight": "Altura de línea",
  "term.theme": "Tema de colores",
  "term.cursor": "Estilo del cursor",
  "term.cursorBlink": "Cursor parpadeante",
  "term.scrollback": "Líneas de historial",
  "term.behavior": "Comportamiento",
  "term.defaultCommand": "Comando de las terminales nuevas",
  "term.defaultCommand.desc": "Vacío = tu shell de login. Ejemplo: claude",
  "term.holdTime": "Tiempo de mantener",
  "term.holdTime.desc": "Cuánto se mantiene un botón para activar su acción de mantener (todos los botones).",
  "term.repeatDelay": "Retardo de repetición",
  "term.repeatInterval": "Intervalo de repetición",
  "term.scrollLines": "Líneas por paso de scroll",
  "term.keyboardPos": "El teclado se abre en",
  "term.layout": "Distribución",
  "term.hintPos": "Posición de la ayuda de salida",
  "term.insetTop": "Margen superior",
  "term.insetBottom": "Margen inferior",
  "term.debug": "Registrar pulsaciones",
  "term.debug.desc": "Escribe los eventos de botones en la consola de Steam (para diagnóstico).",
  "term.reset": "Restablecer ajustes de la terminal",
  "term.top": "Arriba",
  "term.bottom": "Abajo",
  "term.block": "Bloque",
  "term.bar": "Barra",
  "term.underline": "Subrayado",
  "hint.topRight": "Arriba a la derecha",
  "hint.topLeft": "Arriba a la izquierda",
  "hint.bottomLeft": "Abajo a la izquierda",
  "hint.bottomRight": "Abajo a la derecha",
  "hint.bottomCenter": "Abajo al centro",
  "hint.hidden": "Oculta",
  "cmd.intro": "Mantén L2 en una terminal para abrir la rueda. Las entradas llenan la rueda de 8 en 8 (N, NE, E, SE, S, SO, O, NO); L1/R1 cambian de página.",
  "cmd.page": "Página de la rueda",
  "cmd.add": "Agregar entrada",
  "cmd.reset": "Restablecer los comandos por defecto",
  "cmd.edit": "Editar entrada",
  "cmd.label": "Etiqueta",
  "cmd.kind": "Tipo",
  "cmd.kind.text": "Texto",
  "cmd.kind.keys": "Tecla",
  "cmd.text": "Texto a enviar",
  "cmd.submit": "Pulsar Enter después",
  "cmd.key": "Tecla a enviar",
  "cmd.delete": "Borrar",
  "cmd.moveUp": "Mover antes",
  "cmd.moveDown": "Mover después",
  "cmd.save": "Guardar",
  "cmd.cancel": "Cancelar",
  "cmd.new": "Comando nuevo",
};

let lang: "en" | "es" | undefined;
function detect(): "en" | "es" {
  const raw = (() => {
    try {
      return new URLSearchParams(globalThis.location?.search ?? "").get("LANGUAGE") ?? "";
    } catch {
      return "";
    }
  })().toLowerCase();
  if (raw === "spanish" || raw === "latam") return "es";
  if (raw) return "en";
  return (globalThis.navigator?.language ?? "en").toLowerCase().startsWith("es") ? "es" : "en";
}

/** Translate a key (falls back to English). */
export function t(key: Key): string {
  lang ??= detect();
  return (lang === "es" ? ES[key] : undefined) ?? EN[key];
}
