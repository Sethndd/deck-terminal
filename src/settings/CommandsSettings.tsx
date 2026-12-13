import { ButtonItem, ConfirmModal, DialogButton, DropdownItem, Focusable, TextField, ToggleField, showModal } from "@decky/ui";
import { useState } from "react";
import { currentConfig, setConfigValue } from "../config";
import { t } from "../i18n";
import { DEFAULT_QUICK_COMMANDS, KEY_SEQUENCES, KeyName, QuickCommand, SLOTS, pageSlots } from "../quickCommands";
import { WheelDiagram } from "../terminal/Wheel";
import { useConfig } from "./useConfig";

const SLOT_NAMES = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
const KEY_OPTIONS = (Object.keys(KEY_SEQUENCES) as KeyName[]).map((k) => ({ data: k, label: k }));

const save = (list: QuickCommand[]) => setConfigValue({ quickCommands: list });
const latest = () => [...currentConfig().quickCommands];

function summary(c: QuickCommand): string {
  return c.kind === "keys" ? `⌨ ${c.keys}` : `${c.text}${c.submit ? "  ⏎" : ""}`;
}

function EntryModal({ index, closeModal }: { index: number; closeModal?: () => void }) {
  const [entry, setEntry] = useState<QuickCommand>(latest()[index]);

  const move = (delta: number) => {
    const list = latest();
    const to = index + delta;
    if (to < 0 || to >= list.length) return;
    [list[index], list[to]] = [list[to], list[index]];
    save(list);
    closeModal?.();
  };

  return (
    <ConfirmModal
      strTitle={t("cmd.edit")}
      strOKButtonText={t("cmd.save")}
      strCancelButtonText={t("cmd.cancel")}
      strMiddleButtonText={t("cmd.delete")}
      bDestructiveWarning={false}
      onOK={() => {
        const list = latest();
        list[index] = entry;
        save(list);
      }}
      onMiddleButton={() => {
        const list = latest();
        list.splice(index, 1);
        save(list);
        closeModal?.();
      }}
      closeModal={closeModal}
    >
      <TextField label={t("cmd.label")} value={entry.label} onChange={(e) => setEntry({ ...entry, label: e.target.value })} />
      <DropdownItem
        label={t("cmd.kind")}
        rgOptions={[
          { data: "text", label: t("cmd.kind.text") },
          { data: "keys", label: t("cmd.kind.keys") },
        ]}
        selectedOption={entry.kind}
        onChange={(o) =>
          setEntry(o.data === "keys" ? { kind: "keys", label: entry.label, keys: "ctrl+c" } : { kind: "text", label: entry.label, text: "", submit: true })
        }
      />
      {entry.kind === "text" ? (
        <>
          <TextField label={t("cmd.text")} value={entry.text} onChange={(e) => setEntry({ ...entry, text: e.target.value })} />
          <ToggleField label={t("cmd.submit")} checked={!!entry.submit} onChange={(v) => setEntry({ ...entry, submit: v })} />
        </>
      ) : (
        <DropdownItem label={t("cmd.key")} rgOptions={KEY_OPTIONS} selectedOption={entry.keys} onChange={(o) => setEntry({ ...entry, keys: o.data })} />
      )}
      <ButtonItem layout="below" onClick={() => move(-1)}>
        {t("cmd.moveUp")}
      </ButtonItem>
      <ButtonItem layout="below" onClick={() => move(1)}>
        {t("cmd.moveDown")}
      </ButtonItem>
    </ConfirmModal>
  );
}

export function CommandsSettings() {
  const list = useConfig().quickCommands;
  const pages = Math.max(1, Math.ceil(list.length / SLOTS));
  const [page, setPage] = useState(0);
  const [slot, setSlot] = useState<number | null>(null);
  const current = Math.min(page, pages - 1);
  const slots = pageSlots(list, current);

  const edit = (i: number) => showModal(<EntryModal index={i} />);
  const add = () => {
    const next = latest();
    next.push({ kind: "text", label: t("cmd.new"), text: "", submit: true });
    save(next);
    setPage(Math.floor((next.length - 1) / SLOTS));
    edit(next.length - 1);
  };
  const flip = (d: number) => setPage((current + d + pages) % pages);
  const rowStyle = (active: boolean) => ({
    display: "flex", alignItems: "center", gap: 10, width: "100%", minHeight: 38, padding: "4px 12px",
    textAlign: "left" as const, justifyContent: "flex-start", outline: active ? "2px solid #1a9fff" : "none",
  });

  return (
    <>
      <div style={{ padding: "8px 16px", opacity: 0.75, fontSize: 13 }}>{t("cmd.intro")}</div>
      <div style={{ display: "flex", gap: 16, alignItems: "flex-start", padding: "0 8px" }}>
        {/* The wheel as it will look in the terminal: the slot of the focused entry lights up. */}
        <div style={{ flex: "none", width: 330 }}>
          <WheelDiagram slots={slots} selected={slot} page={current} pages={pages} insertOnly={false} size={330} centerHint={t("cmd.page") + " " + (current + 1)} />
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <Focusable style={{ display: "flex", gap: 8, marginBottom: 8, width: "100%" }} flow-children="horizontal">
            <DialogButton style={{ flex: 1, minWidth: 0, padding: "0 8px" }} onClick={() => flip(-1)}>◀</DialogButton>
            <DialogButton style={{ flex: 3, minWidth: 0, padding: "0 8px", whiteSpace: "nowrap" }} onClick={() => flip(1)}>{t("cmd.page")} {current + 1} / {pages}</DialogButton>
            <DialogButton style={{ flex: 1, minWidth: 0, padding: "0 8px" }} onClick={() => flip(1)}>▶</DialogButton>
          </Focusable>
          {slots.map((c, k) => {
            const i = current * SLOTS + k;
            return c ? (
              <DialogButton
                key={k}
                style={rowStyle(slot === k)}
                onGamepadFocus={() => setSlot(k)}
                onGamepadBlur={() => setSlot((s) => (s === k ? null : s))}
                onClick={() => edit(i)}
              >
                <b style={{ width: 28, color: "#1a9fff" }}>{SLOT_NAMES[k]}</b>
                <span style={{ flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  {c.label}
                  <span style={{ opacity: 0.55, marginLeft: 10, fontSize: 12 }}>{summary(c)}</span>
                </span>
              </DialogButton>
            ) : null;
          })}
          <DialogButton style={{ ...rowStyle(false), marginTop: 8 }} onClick={add}>{t("cmd.add")}</DialogButton>
          <DialogButton style={{ ...rowStyle(false), marginTop: 4 }} onClick={() => save(DEFAULT_QUICK_COMMANDS)}>{t("cmd.reset")}</DialogButton>
        </div>
      </div>
    </>
  );
}
