import { ConfirmModal, DialogButton, DropdownItem, Focusable, TextField, ToggleField, showModal } from "@decky/ui";
import { Fragment, useEffect, useRef, useState } from "react";
import { currentConfig, setConfigValue } from "../config";
import { t } from "../i18n";
import { CHORD_KEYS, QuickCommand, SLOTS, WheelDef, canTurnOffWheel, chordName, defaultWheels, keyTokenGroups, moveWheel, newId, newWheel, partitionWheels as partition, presetToChord, submits } from "../quickCommands";
import { WheelDiagram } from "../terminal/Wheel";
import { Btn } from "../input/buttons";
import { GearIcon } from "../ui/icons";
import { GlyphText } from "../ui/Glyph";
import { Switch } from "../ui/Switch";
import { HintText, SectionLabel } from "../ui/Text";
import { color } from "../ui/tokens";
import { useConfigValue } from "./useConfig";

// Focusable's typings omit autoFocus and the cancel-button props; they exist at runtime.
const FocusableAny = Focusable as any;

const SLOT_NAMES = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
const SLOT_OPTIONS = SLOT_NAMES.map((n, i) => ({ data: i, label: n }));
const KEY_OPTIONS = CHORD_KEYS.map(([k, label]) => ({ data: k, label }));

type SubmitMode = "default" | "always" | "never";
const submitMode = (c: QuickCommand): SubmitMode => (c.kind === "text" && c.submit !== undefined ? (c.submit ? "always" : "never") : "default");

/** A copy of the stored wheels that can be edited and then saved. */
const latest = (): WheelDef[] => currentConfig().wheels.map((w) => ({ ...w, slots: [...w.slots] }));
const save = (list: WheelDef[]) => setConfigValue({ wheels: list });

function summary(c: QuickCommand): string {
  if (c.kind === "keys") return `⌨ ${c.keys}`;
  if (c.kind === "chord") return `⌨ ${chordName(c)}`;
  const enter = submits(c, false, currentConfig().quickCommandsSubmit) ? "⏎" : "";
  return c.text === c.label ? enter : `${c.text}  ${enter}`.trim();
}

/** Edit, create (empty slot), move or clear one entry of a wheel. */
function SlotModal({ wheelId, index, closeModal }: { wheelId: string; index: number; closeModal?: () => void }) {
  const existing = latest().find((w) => w.id === wheelId)?.slots[index] ?? null;
  // Preset keys open as chords, so every key entry is edited the same way (it is saved as a chord).
  const initial: QuickCommand = existing?.kind === "keys" ? { kind: "chord", label: existing.label, ...presetToChord(existing.keys) } : existing ?? { kind: "text", label: t("cmd.new"), text: "" };
  const [entry, setEntry] = useState<QuickCommand>(initial);
  const [pos, setPos] = useState(index);

  /** Change the chord; the label follows it as long as it was not typed by hand. */
  const setChord = (patch: { key?: string; ctrl?: boolean; alt?: boolean; shift?: boolean }) => {
    if (entry.kind !== "chord") return;
    const next = { ...entry, ...patch };
    const auto = entry.label === chordName(entry) || entry.label === t("cmd.new") || entry.label === "";
    setEntry({ ...next, label: auto ? chordName(next) : entry.label });
  };

  const withWheel = (fn: (slots: Array<QuickCommand | null>) => void) => {
    const list = latest();
    const w = list.find((x) => x.id === wheelId);
    if (!w) return;
    fn(w.slots);
    save(list);
  };

  return (
    <ConfirmModal
      strTitle={existing ? t("cmd.edit") : t("cmd.create")}
      strOKButtonText={t("cmd.save")}
      strCancelButtonText={t("cmd.cancel")}
      strMiddleButtonText={t("cmd.delete")}
      bDestructiveWarning={false}
      onOK={() =>
        withWheel((slots) => {
          const other = slots[pos] ?? null; // moving onto another slot swaps the two
          slots[pos] = entry;
          if (pos !== index) slots[index] = other;
        })
      }
      // The middle button only exists for an entry that is already there (it clears the slot).
      onMiddleButton={
        existing
          ? () => {
              withWheel((slots) => {
                slots[index] = null;
              });
              closeModal?.();
            }
          : undefined
      }
      closeModal={closeModal}
    >
      <TextField label={t("cmd.label")} value={entry.label} onChange={(e) => setEntry({ ...entry, label: e.target.value })} />
      <DropdownItem
        label={t("cmd.kind")}
        rgOptions={[
          { data: "text", label: t("cmd.kind.text") },
          { data: "keys", label: t("cmd.kind.keys") },
        ]}
        selectedOption={entry.kind === "text" ? "text" : "keys"}
        onChange={(o) => {
          if (o.data === "text") setEntry({ kind: "text", label: entry.label, text: "" });
          else if (entry.kind === "text") {
            const chord = { key: "z", ctrl: true };
            setEntry({ kind: "chord", label: entry.label === t("cmd.new") ? chordName(chord) : entry.label, ...chord });
          }
        }}
      />
      {entry.kind === "text" ? (
        <>
          <TextField label={t("cmd.text")} description={t("cmd.text.desc")} value={entry.text} onChange={(e) => setEntry({ ...entry, text: e.target.value })} />
          {/* Picking a key appends its {token} to the text: no braces to type with the Steam keyboard. */}
          <DropdownItem
            label={t("cmd.insertKey")}
            strDefaultLabel="…"
            rgOptions={keyTokenGroups().map((g) => ({ label: t(g.title), options: g.items.map(([token, label]) => ({ data: token, label })) }))}
            selectedOption={undefined as never}
            onChange={(o) => setEntry({ ...entry, text: entry.text + o.data })}
          />
          <DropdownItem
            label={t("cmd.submit")}
            description={t("cmd.submit.desc")}
            rgOptions={[
              { data: "default", label: t("cmd.submit.follow") },
              { data: "always", label: t("cmd.submit.always") },
              { data: "never", label: t("cmd.submit.never") },
            ]}
            selectedOption={submitMode(entry)}
            onChange={(o) => {
              const { submit: _drop, ...rest } = entry;
              setEntry(o.data === "default" ? rest : { ...rest, submit: o.data === "always" });
            }}
          />
        </>
      ) : entry.kind === "chord" ? (
        <>
          <Focusable style={{ display: "flex", gap: 8, padding: "8px 0" }} flow-children="horizontal">
            {(["ctrl", "alt", "shift"] as const).map((m) => (
              <DialogButton key={m} style={modBtn(!!entry[m])} onClick={() => setChord({ [m]: !entry[m] })}>
                {m === "ctrl" ? "Ctrl" : m === "alt" ? "Alt" : "Shift"}
              </DialogButton>
            ))}
          </Focusable>
          <DropdownItem label={t("cmd.key")} rgOptions={KEY_OPTIONS} selectedOption={entry.key} onChange={(o) => setChord({ key: o.data })} />
        </>
      ) : null}
      <DropdownItem label={t("cmd.slot")} rgOptions={SLOT_OPTIONS} selectedOption={pos} onChange={(o) => setPos(o.data)} />
    </ConfirmModal>
  );
}

/** Name, on/off, order and housekeeping of one wheel. */
function WheelModal({ wheelId, closeModal }: { wheelId: string; closeModal?: () => void }) {
  const start = latest().find((w) => w.id === wheelId);
  const [name, setName] = useState(start?.name ?? "");
  const [enabled, setEnabled] = useState(start?.enabled ?? true);

  const change = (fn: (list: WheelDef[], i: number) => void) => {
    const list = latest();
    const i = list.findIndex((w) => w.id === wheelId);
    if (i < 0) return;
    fn(list, i);
    save(list);
  };
  const move = (delta: number) => {
    change((list, i) => {
      const to = i + delta;
      if (to >= 0 && to < list.length) [list[i], list[to]] = [list[to], list[i]];
    });
    closeModal?.();
  };

  return (
    <ConfirmModal
      strTitle={start?.name ?? t("cmd.wheels")}
      strOKButtonText={t("cmd.save")}
      strCancelButtonText={t("cmd.cancel")}
      bDestructiveWarning={false}
      onOK={() =>
        change((list, i) => {
          list[i].name = name.trim() || list[i].name;
          // At least one wheel always stays on, otherwise L2 would open nothing.
          const othersOn = list.some((w, j) => j !== i && w.enabled);
          list[i].enabled = enabled || !othersOn;
        })
      }
      closeModal={closeModal}
    >
      <TextField label={t("cmd.wheelName")} value={name} onChange={(e) => setName(e.target.value)} />
      <ToggleField label={t("cmd.wheelEnabled")} description={t("cmd.wheelEnabled.desc")} checked={enabled} onChange={setEnabled} />
      <Focusable style={{ display: "flex", gap: 8, padding: "8px 0" }} flow-children="horizontal">
        <DialogButton style={actionBtn} onClick={() => move(-1)}>◀ {t("cmd.moveUp")}</DialogButton>
        <DialogButton style={actionBtn} onClick={() => move(1)}>{t("cmd.moveDown")} ▶</DialogButton>
        <DialogButton
          style={actionBtn}
          onClick={() => {
            change((list, i) => list.splice(i + 1, 0, { ...list[i], id: newId(), name: `${list[i].name} ${t("cmd.copy")}`, slots: [...list[i].slots] }));
            closeModal?.();
          }}
        >
          {t("cmd.wheelDuplicate")}
        </DialogButton>
        <DialogButton
          style={actionBtn}
          onClick={() => {
            showModal(
              <ConfirmModal
                strTitle={t("cmd.wheelDelete")}
                strDescription={t("cmd.wheelDeleteConfirm")}
                strOKButtonText={t("cmd.delete")}
                strCancelButtonText={t("cmd.cancel")}
                bDestructiveWarning
                onOK={() => change((list, i) => list.splice(i, 1))}
              />,
            );
            closeModal?.();
          }}
        >
          {t("cmd.wheelDelete")}
        </DialogButton>
      </Focusable>
    </ConfirmModal>
  );
}

const actionBtn = { flex: 1, minWidth: 0, minHeight: 40, padding: "0 8px", whiteSpace: "nowrap" as const };

const modBtn = (on: boolean) => ({
  flex: 1, minWidth: 0, minHeight: 40, padding: "0 8px",
  background: on ? color.accent : undefined, color: on ? "#fff" : undefined, fontWeight: on ? 700 : 400,
});

const rowStyle = (active: boolean) => ({
  display: "flex", alignItems: "center", gap: 10, width: "100%", minHeight: 38, padding: "4px 12px",
  textAlign: "left" as const, justifyContent: "flex-start", outline: active ? "2px solid #1a9fff" : "none",
});

/** One wheel: the drawn wheel next to its 8 slots. */
function WheelEditor({ wheelId, onBack }: { wheelId: string; onBack: () => void }) {
  const wheels = useConfigValue((c) => c.wheels);
  const index = wheels.findIndex((w) => w.id === wheelId);
  const wheel = wheels[index];
  const [slot, setSlot] = useState<number | null>(null);
  if (!wheel) return null;

  return (
    <FocusableAny autoFocus onCancelButton={onBack} onCancelActionDescription={t("cmd.back")}>
      <div style={{ padding: "8px 16px" }}>
        <DialogButton style={{ ...rowStyle(false), width: "auto", display: "inline-flex" }} onClick={onBack}>◀ {t("cmd.back")}</DialogButton>
      </div>
      <div style={{ display: "flex", gap: 16, alignItems: "flex-start", padding: "0 8px" }}>
        {/* The wheel as it will look in the terminal: the slot of the focused row lights up. */}
        <div style={{ flex: "none", width: 330 }}>
          <WheelDiagram slots={wheel.slots} name={wheel.name} selected={slot} page={index} pages={wheels.length} insertOnly={false} size={330} centerHint="" />
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          {Array.from({ length: SLOTS }, (_, k) => {
            const c = wheel.slots[k];
            return (
              <DialogButton
                key={k}
                style={rowStyle(slot === k)}
                onGamepadFocus={() => setSlot(k)}
                onGamepadBlur={() => setSlot((s) => (s === k ? null : s))}
                onClick={() => showModal(<SlotModal wheelId={wheelId} index={k} />)}
              >
                <b style={{ width: 28, color: color.accent }}>{SLOT_NAMES[k]}</b>
                <span style={{ flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  {c ? (
                    <>
                      {c.label}
                      <span style={{ opacity: 0.55, marginLeft: 10, fontSize: 12 }}>{summary(c)}</span>
                    </>
                  ) : (
                    <span style={{ opacity: 0.4 }}>{t("cmd.empty")}</span>
                  )}
                </span>
              </DialogButton>
            );
          })}
        </div>
      </div>
    </FocusableAny>
  );
}

const stop = (evt: any) => {
  evt.preventDefault?.();
  evt.stopPropagation?.();
};

export function CommandsSettings() {
  const wheels = useConfigValue((c) => c.wheels);
  const submitDefault = useConfigValue((c) => c.quickCommandsSubmit);
  const [editing, setEditing] = useState<string | null>(null);
  // The list only grabs the gamepad focus when coming back from a wheel editor; on first entry the focus stays in the sidebar.
  const [returned, setReturned] = useState(false);
  // While a wheel is being moved (gamepad pick-up or touch drag) the order lives here; it is saved on drop.
  const [draft, setDraft] = useState<WheelDef[] | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const [dragging, setDragging] = useState<string | null>(null);
  // Row that moved because it was switched on/off: it gets the gamepad focus back once it is in its new place.
  const [refocus, setRefocus] = useState<string | null>(null);
  const rowEls = useRef(new Map<string, HTMLElement>());
  const navRefs = useRef(new Map<string, { current: any }>());
  const shown = draft ?? wheels;
  const moving = picked ?? dragging;

  // After a wheel moves, keep the gamepad focus on it.
  useEffect(() => {
    if (picked) navRefs.current.get(picked)?.current?.TakeFocus?.();
  }, [picked, draft]);
  useEffect(() => {
    if (!refocus) return;
    navRefs.current.get(refocus)?.current?.TakeFocus?.();
    setRefocus(null);
  }, [refocus, wheels]);

  if (editing) return <WheelEditor wheelId={editing} onBack={() => { setEditing(null); setReturned(true); }} />;

  const commit = () => {
    if (draft) save(partition(draft));
    setDraft(null);
    setPicked(null);
    setDragging(null);
  };
  const cancel = () => {
    setDraft(null);
    setPicked(null);
    setDragging(null);
  };
  /** Move a wheel to position `to`, never across the on/off boundary. */
  const moveTo = (id: string, to: number) => {
    const current = draft ?? wheels;
    const next = moveWheel(current, id, to);
    if (next !== current) setDraft(next);
  };
  const toggle = (id: string) => {
    const list = latest();
    const w = list.find((x) => x.id === id);
    if (!w) return;
    if (w.enabled && !canTurnOffWheel(list, id)) return;
    w.enabled = !w.enabled;
    save(partition(list));
    setRefocus(id);
  };
  const add = () => {
    const w = newWheel(t("cmd.wheelNew"));
    save([...latest(), w]);
    setEditing(w.id);
  };

  // Touch: dragging the handle moves the row to wherever the finger is.
  const gripDown = (e: any, id: string) => {
    setDraft(wheels.map((w) => ({ ...w })));
    setDragging(id);
    try {
      e.currentTarget.setPointerCapture?.(e.pointerId); // keeps the moves coming when the finger leaves the handle
    } catch {
      /* not capturable (e.g. a synthetic event): the drag still works while the pointer stays over the list */
    }
  };
  const gripMove = (e: any) => {
    if (!dragging) return;
    const ids = shown.map((w) => w.id);
    let to = ids.length - 1;
    for (let i = 0; i < ids.length; i++) {
      const r = rowEls.current.get(ids[i])?.getBoundingClientRect();
      if (r && e.clientY < r.top + r.height / 2) {
        to = i;
        break;
      }
    }
    moveTo(dragging, to);
  };

  const firstOff = shown.findIndex((w) => !w.enabled);
  // A press while a wheel is picked up drops it instead of acting on the button.
  const act = (fn: () => void) => () => (picked ? commit() : fn());

  return (
    <>
      <HintText>{t("cmd.intro")}</HintText>
      <ToggleField
        label={t("cmd.submitDefault")}
        description={t("cmd.submitDefault.desc")}
        checked={submitDefault}
        onChange={(v) => setConfigValue({ quickCommandsSubmit: v })}
      />
      <SectionLabel>{t("cmd.wheels")}</SectionLabel>
      <HintText pad="0 16px 6px" alpha={0.7}>
        <GlyphText text={picked ? t("cmd.reorderActive") : t("cmd.reorderHint")} />
      </HintText>
      <FocusableAny autoFocus={returned} style={{ padding: "0 8px" }}>
        {shown.map((w, i) => {
          const on = w.enabled;
          const number = on ? shown.slice(0, i + 1).filter((x) => x.enabled).length : "–";
          let navRef = navRefs.current.get(w.id);
          if (!navRef) navRefs.current.set(w.id, (navRef = { current: null }));
          return (
            <Fragment key={w.id}>
              {i === firstOff && <SectionLabel style={{ padding: "10px 8px 6px" }}>{t("cmd.wheelsOff")}</SectionLabel>}
              <div
                ref={(el) => {
                  if (el) rowEls.current.set(w.id, el);
                  else rowEls.current.delete(w.id);
                }}
                style={{ marginBottom: 4, borderRadius: 8, opacity: on ? 1 : 0.55, outline: moving === w.id ? `2px dashed ${color.accent}` : "none" }}
              >
                <FocusableAny
                  style={{ display: "flex", gap: 2, alignItems: "stretch", borderRadius: 8, overflow: "hidden" }}
                  flow-children="horizontal"
                  navRef={navRef}
                  onButtonDown={(evt: any) => {
                    const b = evt.detail?.button;
                    if (b === Btn.Y) {
                      stop(evt);
                      if (picked) commit();
                      else {
                        setDraft(wheels.map((x) => ({ ...x })));
                        setPicked(w.id);
                      }
                    } else if (picked === w.id) {
                      if (b === Btn.UP || b === Btn.DOWN) {
                        stop(evt);
                        moveTo(w.id, i + (b === Btn.UP ? -1 : 1));
                      } else if (b === Btn.LEFT || b === Btn.RIGHT) stop(evt);
                    }
                  }}
                  {...(picked ? { onCancelButton: cancel } : {})}
                >
                  <div
                    onPointerDown={(e) => gripDown(e, w.id)}
                    onPointerMove={gripMove}
                    onPointerUp={commit}
                    onPointerCancel={cancel}
                    style={{ flex: "none", width: 34, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 22, letterSpacing: -3, color: "rgba(255,255,255,0.6)", background: color.control, touchAction: "none", cursor: "grab" }}
                  >
                    ⋮⋮
                  </div>
                  <DialogButton style={{ ...rowStyle(false), flex: 1, minWidth: 0, borderRadius: 0 }} onClick={act(() => setEditing(w.id))}>
                    <b style={{ width: 28, color: color.accent }}>{number}</b>
                    <span style={{ flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      {w.name}
                      <span style={{ opacity: 0.55, marginLeft: 10, fontSize: 12 }}>
                        {t("cmd.entries", { n: String(w.slots.filter(Boolean).length) })}
                        {moving === w.id ? ` · ${t("cmd.moving")}` : ""}
                      </span>
                    </span>
                  </DialogButton>
                  <DialogButton style={{ ...rowStyle(false), width: 76, minWidth: 0, flex: "none", padding: 0, justifyContent: "center", borderRadius: 0 }} onClick={act(() => toggle(w.id))}>
                    <Switch on={on} />
                  </DialogButton>
                  <DialogButton
                    style={{ ...rowStyle(false), width: 64, minWidth: 0, flex: "none", padding: 0, justifyContent: "center", borderRadius: 0 }}
                    onClick={act(() => showModal(<WheelModal wheelId={w.id} />))}
                    aria-label={t("cmd.wheelOptions")}
                  >
                    <GearIcon size={24} />
                  </DialogButton>
                </FocusableAny>
              </div>
            </Fragment>
          );
        })}
        <DialogButton style={{ ...rowStyle(false), marginTop: 8 }} onClick={act(add)}>{t("cmd.wheelAdd")}</DialogButton>
        <DialogButton
          style={{ ...rowStyle(false), marginTop: 4 }}
          onClick={act(() =>
            showModal(
              <ConfirmModal
                strTitle={t("cmd.reset")}
                strDescription={t("cmd.resetConfirm")}
                strOKButtonText={t("cmd.reset")}
                strCancelButtonText={t("cmd.cancel")}
                bDestructiveWarning
                onOK={() => save(defaultWheels())}
              />,
            ),
          )}
        >
          {t("cmd.reset")}
        </DialogButton>
      </FocusableAny>
    </>
  );
}
