import { ButtonItem, ConfirmModal, DropdownItem, PanelSection, PanelSectionRow, TextField, ToggleField, showModal } from "@decky/ui";
import { useState } from "react";
import { currentConfig, setConfigValue } from "../config";
import { t } from "../i18n";
import { DEFAULT_QUICK_COMMANDS, KEY_SEQUENCES, KeyName, QuickCommand, SLOTS } from "../quickCommands";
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

  const edit = (i: number) => showModal(<EntryModal index={i} />);
  const add = () => {
    const next = latest();
    next.push({ kind: "text", label: t("cmd.new"), text: "", submit: true });
    save(next);
    edit(next.length - 1);
  };

  return (
    <>
      <div style={{ padding: "8px 16px", opacity: 0.75, fontSize: 13 }}>{t("cmd.intro")}</div>
      {Array.from({ length: pages }, (_, p) => (
        <PanelSection key={p} title={`${t("cmd.page")} ${p + 1}`}>
          {list.slice(p * SLOTS, p * SLOTS + SLOTS).map((c, k) => {
            const i = p * SLOTS + k;
            return (
              <PanelSectionRow key={i}>
                <ButtonItem layout="below" description={summary(c)} onClick={() => edit(i)}>
                  {SLOT_NAMES[k]} · {c.label}
                </ButtonItem>
              </PanelSectionRow>
            );
          })}
        </PanelSection>
      ))}
      <PanelSection>
        <PanelSectionRow>
          <ButtonItem layout="below" onClick={add}>
            {t("cmd.add")}
          </ButtonItem>
        </PanelSectionRow>
        <PanelSectionRow>
          <ButtonItem layout="below" onClick={() => save(DEFAULT_QUICK_COMMANDS)}>
            {t("cmd.reset")}
          </ButtonItem>
        </PanelSectionRow>
      </PanelSection>
    </>
  );
}
