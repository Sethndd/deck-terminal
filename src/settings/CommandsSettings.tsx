import { ConfirmModal, DialogButton, DropdownItem, Focusable, TextField, ToggleField, showModal } from "@decky/ui";
import { Fragment, useEffect, useRef, useState } from "react";
import { currentConfig, setConfigValue } from "../config";
import { t } from "../i18n";
import { CHORD_KEYS, QuickCommand, SLOTS, WheelDef, canTurnOffWheel, chordName, defaultWheels, keyTokenGroups, moveSlot, moveWheel, newId, newWheel, partitionWheels as partition, presetToChord, submits } from "../quickCommands";
import { WheelDiagram } from "../terminal/Wheel";
import { Btn } from "../input/buttons";
import { DragHandleIcon } from "../ui/icons";
import { GlyphText } from "../ui/Glyph";
import { Switch } from "../ui/Switch";
import { HintText, SectionLabel } from "../ui/Text";
import { color } from "../ui/tokens";
import { useConfigValue } from "./useConfig";

// Focusable's typings omit autoFocus and the cancel-button props; they exist at runtime.
const FocusableAny = Focusable as any;

const SLOT_NAMES = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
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

/** The label an entry gets while the user has not typed one: the text itself, or the chord's name. */
function autoLabel(c: QuickCommand): string {
  if (c.kind === "chord") return chordName(c);
  if (c.kind === "text") return c.text.trim() || t("cmd.new");
  return c.label;
}

/** Edit, create (empty slot), move or clear one entry of a wheel. */
function SlotModal({ wheelId, index, closeModal }: { wheelId: string; index: number; closeModal?: () => void }) {
  const existing = latest().find((w) => w.id === wheelId)?.slots[index] ?? null;
  // Preset keys open as chords, so every key entry is edited the same way (it is saved as a chord).
  const initial: QuickCommand = existing?.kind === "keys" ? { kind: "chord", label: existing.label, ...presetToChord(existing.keys) } : existing ?? { kind: "text", label: t("cmd.new"), text: "" };
  const [entry, setEntry] = useState<QuickCommand>(initial);
  // The label follows what is entered (the text, or the chord's name) until the user types one by hand. A stored label
  // that equals what would be generated counts as not typed by hand; clearing the field hands the label back.
  const [labelAuto, setLabelAuto] = useState(!existing || initial.label === "" || initial.label === autoLabel(initial));

  /** Replace the entry's content; the label is regenerated while it is automatic. */
  const change = (next: QuickCommand) => setEntry(labelAuto ? { ...next, label: autoLabel(next) } : next);

  const setChord = (patch: { key?: string; ctrl?: boolean; alt?: boolean; shift?: boolean }) => {
    if (entry.kind === "chord") change({ ...entry, ...patch });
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
          slots[index] = entry.label.trim() ? entry : { ...entry, label: autoLabel(entry) }; // never save a blank label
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
      <TextField
        label={t("cmd.label")}
        value={entry.label}
        onChange={(e) => {
          setLabelAuto(e.target.value === "");
          setEntry({ ...entry, label: e.target.value });
        }}
      />
      <DropdownItem
        label={t("cmd.kind")}
        rgOptions={[
          { data: "text", label: t("cmd.kind.text") },
          { data: "keys", label: t("cmd.kind.keys") },
        ]}
        selectedOption={entry.kind === "text" ? "text" : "keys"}
        onChange={(o) => {
          if (o.data === "text") change({ kind: "text", label: entry.label, text: "" });
          else if (entry.kind === "text") change({ kind: "chord", label: entry.label, key: "z", ctrl: true });
        }}
      />
      {entry.kind === "text" ? (
        <>
          <TextField label={t("cmd.text")} description={t("cmd.text.desc")} value={entry.text} onChange={(e) => change({ ...entry, text: e.target.value })} />
          {/* Picking a key appends its {token} to the text: no braces to type with the Steam keyboard. */}
          <DropdownItem
            label={t("cmd.insertKey")}
            strDefaultLabel="…"
            rgOptions={keyTokenGroups().map((g) => ({ label: t(g.title), options: g.items.map(([token, label]) => ({ data: token, label })) }))}
            selectedOption={undefined as never}
            onChange={(o) => change({ ...entry, text: entry.text + o.data })}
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
    </ConfirmModal>
  );
}

/** Name, duplicate and delete for one wheel: a section at the bottom of the wheel's detail view. */
function WheelOptions({ wheelId, onDone }: { wheelId: string; onDone: () => void }) {
  const wheel = useConfigValue((c) => c.wheels.find((w) => w.id === wheelId));
  const [name, setName] = useState(wheel?.name ?? "");
  if (!wheel) return null;
  const change = (fn: (list: WheelDef[], i: number) => void) => {
    const list = latest();
    const i = list.findIndex((w) => w.id === wheelId);
    if (i < 0) return;
    fn(list, i);
    save(list);
  };
  return (
    <div style={{ padding: "12px 8px 16px" }}>
      <SectionLabel style={{ padding: "4px 8px" }}>{t("cmd.wheelOptions")}</SectionLabel>
      <TextField
        label={t("cmd.wheelName")}
        value={name}
        onChange={(e) => {
          setName(e.target.value);
          // An empty name is not saved: the list would show a blank row.
          if (e.target.value.trim()) change((list, i) => void (list[i].name = e.target.value));
        }}
      />
      <Focusable style={{ display: "flex", gap: 8, padding: "8px 0" }} flow-children="horizontal">
        <DialogButton
          style={actionBtn}
          onClick={() => {
            change((list, i) => list.splice(i + 1, 0, { ...list[i], id: newId(), name: `${list[i].name} ${t("cmd.copy")}`, slots: [...list[i].slots] }));
            onDone();
          }}
        >
          {t("cmd.wheelDuplicate")}
        </DialogButton>
        <DialogButton
          style={actionBtn}
          onClick={() =>
            showModal(
              <ConfirmModal
                strTitle={t("cmd.wheelDelete")}
                strDescription={t("cmd.wheelDeleteConfirm")}
                strOKButtonText={t("cmd.delete")}
                strCancelButtonText={t("cmd.cancel")}
                bDestructiveWarning
                onOK={() => change((list, i) => void list.splice(i, 1))}
              />,
            )
          }
        >
          {t("cmd.wheelDelete")}
        </DialogButton>
      </Focusable>
    </div>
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

const stop = (evt: any) => {
  evt.preventDefault?.();
  evt.stopPropagation?.();
};

/** One wheel: the drawn wheel next to its 8 slots. */
function WheelEditor({ wheelId, onBack }: { wheelId: string; onBack: () => void }) {
  const wheels = useConfigValue((c) => c.wheels);
  const index = wheels.findIndex((w) => w.id === wheelId);
  const wheel = wheels[index];
  const [slot, setSlot] = useState<number | null>(null);
  // While an entry is being moved (gamepad pick-up or touch drag) the slots live here; they are saved on drop.
  const [draft, setDraft] = useState<Array<QuickCommand | null> | null>(null);
  const [picked, setPicked] = useState<number | null>(null);
  const [dragging, setDragging] = useState<number | null>(null);
  const rowEls = useRef<Array<HTMLElement | null>>([]);
  const navRefs = useRef<Array<{ current: any }>>(Array.from({ length: SLOTS }, () => ({ current: null })));
  // The wheel can disappear while this view is open (deleted from its options): go back to the list.
  useEffect(() => {
    if (!wheel) onBack();
  }, [wheel]);
  // After an entry moves, keep the gamepad focus on it.
  useEffect(() => {
    if (picked !== null) navRefs.current[picked]?.current?.TakeFocus?.();
  }, [picked, draft]);
  if (!wheel) return null;

  const shown = draft ?? wheel.slots;
  const moving = picked ?? dragging;
  const commit = () => {
    if (draft) {
      const list = latest();
      const w = list.find((x) => x.id === wheelId);
      if (w) {
        w.slots = [...draft];
        save(list);
      }
    }
    setDraft(null);
    setPicked(null);
    setDragging(null);
  };
  const cancel = () => {
    setDraft(null);
    setPicked(null);
    setDragging(null);
  };
  /** Move the entry at `from` to position `to`; the moving entry is tracked by its new index. */
  const moveTo = (from: number, to: number, track: (i: number) => void) => {
    const next = moveSlot(shown, from, to);
    if (next === shown) return;
    setDraft(next);
    track(to);
    setSlot(to);
  };
  const pickUp = (k: number) => {
    if (!shown[k]) return; // only an entry can be moved
    setDraft([...wheel.slots]);
    setPicked(k);
  };
  // A press while an entry is picked up drops it instead of acting on the button.
  const act = (fn: () => void) => () => (picked !== null ? commit() : fn());

  // Touch: dragging the handle moves the entry to wherever the finger is.
  const gripDown = (e: any, k: number) => {
    setDraft([...wheel.slots]);
    setDragging(k);
    try {
      e.currentTarget.setPointerCapture?.(e.pointerId); // keeps the moves coming when the finger leaves the handle
    } catch {
      /* not capturable (e.g. a synthetic event): the drag still works while the pointer stays over the list */
    }
  };
  const gripMove = (e: any) => {
    if (dragging === null) return;
    let to = SLOTS - 1;
    for (let i = 0; i < SLOTS; i++) {
      const r = rowEls.current[i]?.getBoundingClientRect();
      if (r && e.clientY < r.top + r.height / 2) {
        to = i;
        break;
      }
    }
    moveTo(dragging, to, setDragging);
  };

  return (
    <FocusableAny autoFocus onCancelButton={onBack} onCancelActionDescription={t("cmd.back")}>
      <Focusable style={{ display: "flex", gap: 8, padding: "8px 16px" }} flow-children="horizontal">
        <DialogButton style={{ ...rowStyle(false), width: "auto", display: "inline-flex" }} onClick={onBack}>◀ {t("cmd.back")}</DialogButton>
      </Focusable>
      <div style={{ display: "flex", gap: 16, alignItems: "flex-start", padding: "0 8px" }}>
        {/* The wheel as it will look in the terminal: the slot of the focused row lights up. */}
        <div style={{ flex: "none", width: 330 }}>
          <WheelDiagram slots={shown} name={wheel.name} selected={moving ?? slot} page={index} pages={wheels.length} insertOnly={false} size={330} centerHint="" />
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <HintText pad="0 4px 6px" alpha={0.7}>
            <GlyphText text={picked !== null ? t("cmd.reorderActive") : t("cmd.slotReorderHint")} />
          </HintText>
          {Array.from({ length: SLOTS }, (_, k) => {
            const c = shown[k];
            return (
              <div key={k} ref={(el) => void (rowEls.current[k] = el)} style={{ marginBottom: 4, borderRadius: 8, outline: moving === k ? `2px dashed ${color.accent}` : "none" }}>
                <FocusableAny
                  style={{ borderRadius: 8, overflow: "hidden" }}
                  navRef={navRefs.current[k]}
                  onButtonDown={(evt: any) => {
                    const b = evt.detail?.button;
                    if (b === Btn.Y) {
                      stop(evt);
                      if (picked !== null) commit();
                      else pickUp(k);
                    } else if (picked === k) {
                      if (b === Btn.UP || b === Btn.DOWN) {
                        stop(evt);
                        moveTo(k, k + (b === Btn.UP ? -1 : 1), setPicked);
                      } else if (b === Btn.LEFT || b === Btn.RIGHT) stop(evt);
                    }
                  }}
                  {...(picked !== null ? { onCancelButton: cancel } : {})}
                >
                  <DialogButton
                    style={{ ...rowStyle(false), width: "100%", padding: "0 0 0 12px", borderRadius: 8 }}
                    onGamepadFocus={() => setSlot(k)}
                    onGamepadBlur={() => setSlot((s) => (s === k ? null : s))}
                    onClick={act(() => showModal(<SlotModal wheelId={wheelId} index={k} />))}
                  >
                    <b style={{ width: 28, color: color.accent }}>{SLOT_NAMES[k]}</b>
                    <span style={{ flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      {c ? (
                        <>
                          {c.label}
                          <span style={{ opacity: 0.55, marginLeft: 10, fontSize: 12 }}>
                            {summary(c)}
                            {moving === k ? ` · ${t("cmd.moving")}` : ""}
                          </span>
                        </>
                      ) : (
                        <span style={{ opacity: 0.4 }}>{t("cmd.empty")}</span>
                      )}
                    </span>
                    {c && (
                      <span
                        onPointerDown={(e) => gripDown(e, k)}
                        onPointerMove={gripMove}
                        onPointerUp={commit}
                        onPointerCancel={cancel}
                        onClick={(e) => e.stopPropagation()}
                        style={{ flex: "none", alignSelf: "stretch", width: 56, display: "flex", alignItems: "center", justifyContent: "center", opacity: 0.65, touchAction: "none", cursor: "grab" }}
                      >
                        <DragHandleIcon size={24} />
                      </span>
                    )}
                  </DialogButton>
                </FocusableAny>
              </div>
            );
          })}
        </div>
      </div>
      <WheelOptions wheelId={wheelId} onDone={onBack} />
    </FocusableAny>
  );
}

export function CommandsSettings() {
  const wheels = useConfigValue((c) => c.wheels);
  const submitDefault = useConfigValue((c) => c.quickCommandsSubmit);
  const showType = useConfigValue((c) => c.wheelShowType);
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
                  style={{ borderRadius: 8, overflow: "hidden" }}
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
                    } else if (b === Btn.X && !picked) {
                      stop(evt);
                      toggle(w.id);
                    }
                  }}
                  {...(picked ? { onCancelButton: cancel } : {})}
                >
                  {/* One focusable body: A opens the detail, X turns the wheel on/off, Y reorders. Touch: tap the switch to toggle, drag the bars to move. */}
                  <DialogButton style={{ ...rowStyle(false), width: "100%", padding: "0 0 0 12px", borderRadius: 8 }} onClick={act(() => setEditing(w.id))}>
                    <b style={{ width: 28, color: color.accent }}>{number}</b>
                    <span style={{ flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      {w.name}
                      <span style={{ opacity: 0.55, marginLeft: 10, fontSize: 12 }}>
                        {t("cmd.entries", { n: String(w.slots.filter(Boolean).length) })}
                        {moving === w.id ? ` · ${t("cmd.moving")}` : ""}
                      </span>
                    </span>
                    <span
                      onClick={(e) => {
                        e.stopPropagation();
                        act(() => toggle(w.id))();
                      }}
                      style={{ flex: "none", alignSelf: "stretch", display: "flex", alignItems: "center", padding: "0 16px" }}
                    >
                      <Switch on={on} />
                    </span>
                    <span
                      onPointerDown={(e) => gripDown(e, w.id)}
                      onPointerMove={gripMove}
                      onPointerUp={commit}
                      onPointerCancel={cancel}
                      onClick={(e) => e.stopPropagation()}
                      style={{ flex: "none", alignSelf: "stretch", width: 56, display: "flex", alignItems: "center", justifyContent: "center", opacity: 0.65, touchAction: "none", cursor: "grab" }}
                    >
                      <DragHandleIcon size={24} />
                    </span>
                  </DialogButton>
                </FocusableAny>
              </div>
            </Fragment>
          );
        })}
        <DialogButton style={{ ...rowStyle(false), marginTop: 8 }} onClick={act(add)}>{t("cmd.wheelAdd")}</DialogButton>
      </FocusableAny>
      <SectionLabel>{t("cmd.display")}</SectionLabel>
      <ToggleField label={t("cmd.showType")} description={t("cmd.showType.desc")} checked={showType} onChange={(v) => setConfigValue({ wheelShowType: v })} />
      <SectionLabel>{t("cmd.textEntries")}</SectionLabel>
      <ToggleField
        label={t("cmd.submitDefault")}
        description={t("cmd.submitDefault.desc")}
        checked={submitDefault}
        onChange={(v) => setConfigValue({ quickCommandsSubmit: v })}
      />
      <div style={{ padding: "0 8px" }}>
        <DialogButton
          style={{ ...rowStyle(false), marginTop: 12 }}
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
      </div>
    </>
  );
}
