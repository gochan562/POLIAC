"use client";

// The EDIT modal for a single node — shared by the PROGRAM editor and the
// chip editor. All mutations come in as callbacks; only text drafts stay
// local until the user commits them.

import { useState } from "react";

import { COLOR } from "./evaluator";
import { BUS_WIDTHS, FILE_OPS, GATE_OPS, GFX_OPS, INPUT_DEVICES, OPERATORS, isBusWidth } from "./isa";
import type { Node, Value } from "./types";

export type EditNodeProps = {
  editing: Node;
  defName?: string;                 // for comp instances: the referenced chip's name
  onClose: () => void;
  setName: (id: string, name: string) => void;
  setValue: (id: string, v: Value | undefined) => void;
  setOp: (id: string, op: NonNullable<Node["op"]>) => void;
  setWidth: (id: string, w: number) => void;
  setIndex: (id: string, i: number) => void;
  setDir: (id: string, dir: "in" | "out") => void;
  onOpenChip?: (id: string) => void; // open a chip instance's internals
};

export function formatPinList(items: readonly Value[] = []): string {
  return items
    .map((item) => item.valueType === "string" ? `"${item.value ?? ""}"` : String(item.value ?? ""))
    .join(",");
}

export function parsePinList(text: string): Value[] {
  return text
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean)
    .map((item) => {
      if (item.startsWith('"') && item.endsWith('"')) {
        return { valueType: "string", value: item.slice(1, -1) };
      }
      const n = Number(item);
      if (Number.isFinite(n)) {
        return { valueType: Number.isInteger(n) ? "int" : "number", value: n };
      }
      return { valueType: "string", value: item };
    });
}

type PinScalarValue = Value & { valueType: "int" | "number" | "string" };
type PinListValue = Value & { valueType: "list" };

function PinDefaultValueInput({
  value,
  setValue,
}: {
  value: PinScalarValue;
  setValue: (value: Value) => void;
}) {
  const [draft, setDraft] = useState(String(value.value ?? ""));
  const commit = () => {
    if (value.valueType === "string") {
      setValue({ valueType: "string", value: draft });
      return;
    }
    const n = Number(draft);
    if (!Number.isFinite(n)) {
      setDraft(String(value.value ?? 0));
      return;
    }
    if (value.valueType === "int") {
      const normalized = Math.round(n);
      setDraft(String(normalized));
      setValue({ valueType: "int", value: normalized });
    } else {
      setValue({ valueType: "number", value: n });
    }
  };
  return (
    <div className="mc-edit-row">
      <label>VALUE</label>
      <input className="mc-edit-input"
        type={value.valueType === "string" ? "text" : "number"}
        step={value.valueType === "number" ? "any" : undefined}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            (e.target as HTMLInputElement).blur();
          }
        }} />
    </div>
  );
}

function PinDefaultListInput({
  value,
  setValue,
}: {
  value: PinListValue;
  setValue: (value: Value) => void;
}) {
  const [draft, setDraft] = useState(formatPinList(value.items));
  const commit = () => setValue({ valueType: "list", items: parsePinList(draft) });
  return (
    <div className="mc-edit-row">
      <label>ITEMS (comma-sep)</label>
      <input className="mc-edit-input"
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            (e.target as HTMLInputElement).blur();
          }
        }} />
    </div>
  );
}

export function EditNode({
  editing, defName, onClose, setName, setValue, setOp, setWidth, setIndex, setDir, onOpenChip,
}: EditNodeProps) {
  return (
    <div className="mc-edit" onMouseDown={onClose}>
      <form className="mc-edit-form" onMouseDown={(e) => e.stopPropagation()} onSubmit={(e) => { e.preventDefault(); onClose(); }}>
        <div className="mc-edit-hdr">EDIT {editing.kind.toUpperCase()}</div>

        {(editing.kind === "read" || editing.kind === "write" || editing.kind === "in" ||
          editing.kind === "display" || editing.kind === "label") && (
          <div className="mc-edit-row">
            <label>{editing.kind === "in" ? "CHANNEL" : "NAME"}</label>
            <input autoFocus className="mc-edit-input" type="text"
              defaultValue={editing.name ?? ""}
              onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); (e.target as HTMLInputElement).blur(); onClose(); } }}
              onChange={(e) => setName(editing.id, e.target.value.toUpperCase())}
            />
            {editing.kind === "in" && (
              <div className="mc-edit-hint">
                DEV:CHANNEL — {INPUT_DEVICES.map((d) => `${d.dev} (${d.channels})`).join(" · ")}
              </div>
            )}
            {editing.kind === "label" && (
              <div className="mc-edit-hint">jump / jumpif targets are strings matching this name</div>
            )}
          </div>
        )}

        {/* §20: op is a CONFIG of the kind (the isa.ts vocabulary) —
            switch ADD→SUB or FREAD→FWRITE without re-placing the node */}
        {(editing.kind === "operator" || editing.kind === "file" || editing.kind === "gfx") && (
          <div className="mc-edit-row">
            <label>OP</label>
            <div className="mc-edit-types">
              {(editing.kind === "operator" ? OPERATORS : editing.kind === "file" ? FILE_OPS : GFX_OPS).map((o) => (
                <button key={o} type="button" className={`mc-edit-type ${editing.op === o ? "is-on" : ""}`}
                  style={{ borderColor: editing.op === o ? (editing.kind === "operator" ? COLOR.op : editing.kind === "file" ? COLOR.file : COLOR.gfx) : undefined }}
                  onClick={() => setOp(editing.id, o)}>{o}</button>
              ))}
            </div>
          </div>
        )}

        {editing.kind === "value" && (
          <>
            <div className="mc-edit-row">
              <label>TYPE</label>
              <div className="mc-edit-types">
                {(["int", "number", "string", "list"] as const).map((t) => (
                  <button key={t} type="button" className={`mc-edit-type ${editing.value?.valueType === t ? "is-on" : ""}`} style={{ borderColor: editing.value?.valueType === t ? COLOR[t] : undefined }}
                    onClick={() => {
                      if (t === "list") setValue(editing.id, { valueType: "list", items: editing.value?.valueType === "list" ? editing.value.items : [{ valueType: "int", value: 1 }] });
                      else if (t === "string") setValue(editing.id, { valueType: "string", value: String(editing.value?.value ?? "x") });
                      else setValue(editing.id, { valueType: t, value: t === "int" ? Math.round(Number(editing.value?.value ?? 0)) : Number(editing.value?.value ?? 0) });
                    }}>{t}</button>
                ))}
              </div>
            </div>
            {editing.value?.valueType === "list" ? (
              <div className="mc-edit-row">
                <label>ITEMS (comma-sep)</label>
                <input autoFocus className="mc-edit-input"
                  defaultValue={(editing.value.items ?? []).map((i) => i.valueType === "string" ? `"${i.value}"` : String(i.value)).join(",")}
                  onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); (e.target as HTMLInputElement).blur(); onClose(); } }}
                  onChange={(e) => {
                    const raw = e.target.value.split(",").map((s) => s.trim()).filter(Boolean);
                    const items: Value[] = raw.map((s) => {
                      if (s.startsWith('"') && s.endsWith('"')) return { valueType: "string", value: s.slice(1, -1) };
                      const n = Number(s);
                      if (!isNaN(n)) return { valueType: Number.isInteger(n) ? "int" : "number", value: n };
                      return { valueType: "string", value: s };
                    });
                    setValue(editing.id, { valueType: "list", items });
                  }}
                />
              </div>
            ) : (
              <div className="mc-edit-row">
                <label>VALUE</label>
                <input autoFocus className="mc-edit-input" type={editing.value?.valueType === "string" ? "text" : "number"}
                  defaultValue={String(editing.value?.value ?? "")}
                  onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); (e.target as HTMLInputElement).blur(); onClose(); } }}
                  onChange={(e) => {
                    const t = editing.value?.valueType ?? "int";
                    if (t === "string") setValue(editing.id, { valueType: "string", value: e.target.value });
                    else { const n = Number(e.target.value); setValue(editing.id, { valueType: t, value: t === "int" ? Math.round(n) : n }); }
                  }}
                />
              </div>
            )}
          </>
        )}

        {/* ISA v3 configs */}
        {editing.kind === "gate" && (
          <div className="mc-edit-row">
            <label>OP</label>
            <div className="mc-edit-types">
              {GATE_OPS.map((o) => (
                <button key={o} type="button" className={`mc-edit-type ${editing.op === o ? "is-on" : ""}`}
                  style={{ borderColor: editing.op === o ? COLOR.gate : undefined }}
                  onClick={() => setOp(editing.id, o)}>{o}</button>
              ))}
            </div>
          </div>
        )}
        {(editing.kind === "reg" || editing.kind === "split" || editing.kind === "slice") && (
          <div className="mc-edit-row">
            <label>WIDTH</label>
            <div className="mc-edit-types">
              {BUS_WIDTHS.map((w) => (
                <button key={w} type="button" className={`mc-edit-type ${editing.width === w ? "is-on" : ""}`}
                  style={{ borderColor: editing.width === w ? COLOR.split : undefined }}
                  onClick={() => setWidth(editing.id, w)}>{w}b</button>
              ))}
              {/* arbitrary widths are supported (1..32 bits) — the buttons
                  are the common sizes, this field takes the rest */}
              <input className="mc-edit-input mc-edit-bits" type="number" min={1} max={32}
                title="custom width in bits (1..32)"
                placeholder="n"
                value={editing.width ?? ""}
                onChange={(e) => {
                  const raw = e.target.value;
                  if (raw === "") return;
                  const w = Math.round(Number(raw));
                  if (isBusWidth(w)) setWidth(editing.id, w);
                }} />
            </div>
            <div className="mc-edit-hint">the declared signal width in bits (unsigned)</div>
          </div>
        )}
        {editing.kind === "slice" && (
          <div className="mc-edit-row">
            <label>INDEX</label>
            <input className="mc-edit-input" type="number" min={0} max={31}
              defaultValue={String(editing.index ?? 0)}
              onChange={(e) => setIndex(editing.id, Math.max(0, Math.min(31, Math.round(Number(e.target.value) || 0))))} />
            <div className="mc-edit-hint">taps bits [index … index+width) of the bus</div>
          </div>
        )}
        {editing.kind === "pin" && (
          <>
            <div className="mc-edit-row">
              <label>PIN NAME</label>
              <input autoFocus className="mc-edit-input" type="text" defaultValue={editing.name ?? ""}
                onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); (e.target as HTMLInputElement).blur(); onClose(); } }}
                onChange={(e) => setName(editing.id, e.target.value.toUpperCase())}
              />
            </div>
            <div className="mc-edit-row">
              <label>DIR</label>
              <div className="mc-edit-types">
                {(["in", "out"] as const).map((d) => (
                  <button key={d} type="button" className={`mc-edit-type ${editing.dir === d ? "is-on" : ""}`}
                    style={{ borderColor: editing.dir === d ? COLOR.pin : undefined }}
                    onClick={() => setDir(editing.id, d)}>{d === "in" ? "IN (input)" : "OUT (output)"}</button>
                ))}
              </div>
            </div>
            {editing.dir === "in" && (
              <>
                <div className="mc-edit-row">
                  <label>DEFAULT</label>
                  <div className="mc-edit-types">
                    <button type="button" className={`mc-edit-type ${editing.value === undefined ? "is-on" : ""}`}
                      onClick={() => setValue(editing.id, undefined)}>required</button>
                    {(["int", "number", "string", "list"] as const).map((t) => (
                      <button key={t} type="button" className={`mc-edit-type ${editing.value?.valueType === t ? "is-on" : ""}`}
                        style={{ borderColor: editing.value?.valueType === t ? COLOR[t] : undefined }}
                        onClick={() => {
                          if (t === "list") setValue(editing.id, { valueType: "list", items: editing.value?.valueType === "list" ? editing.value.items : [{ valueType: "int", value: 1 }] });
                          else if (t === "string") setValue(editing.id, { valueType: "string", value: String(editing.value?.value ?? "x") });
                          else {
                            const n = Number(editing.value?.value);
                            const safe = Number.isFinite(n) ? n : 0;
                            setValue(editing.id, { valueType: t, value: t === "int" ? Math.round(safe) : safe });
                          }
                        }}>{t}</button>
                    ))}
                  </div>
                </div>
                {editing.value === undefined ? (
                  <div className="mc-edit-hint">required — an unconnected instance reports a missing input</div>
                ) : editing.value.valueType === "list" ? (
                  <PinDefaultListInput
                    key={`${editing.id}:list`}
                    value={editing.value as PinListValue}
                    setValue={(value) => setValue(editing.id, value)} />
                ) : (
                  <PinDefaultValueInput
                    key={`${editing.id}:${editing.value.valueType}`}
                    value={editing.value as PinScalarValue}
                    setValue={(value) => setValue(editing.id, value)} />
                )}
              </>
            )}
          </>
        )}

        {/* chip instances: the whole point is that you can always open the
            chip and see the circuitry it contains — never an opaque box */}
        {editing.kind === "comp" && (
          <div className="mc-edit-row">
            <label>COMPONENT</label>
            <div className="mc-edit-hint">{defName ?? editing.ref ?? "unknown component"}</div>
            {onOpenChip && (
              <button type="button" className="mc-btn mc-btn-go" onClick={() => { onClose(); onOpenChip(editing.id); }}>OPEN CHIP</button>
            )}
          </div>
        )}

        <div className="mc-edit-foot">
          <button type="button" className="mc-btn mc-btn-ghost" onClick={onClose}>CLOSE</button>
        </div>
      </form>
    </div>
  );
}
