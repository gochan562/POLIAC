"use client";

// The chip inspector/editor: open a component instance and see its REAL
// internal circuitry — every gate, every wire, editable. Encapsulation
// never hides anything permanently; this is the whole point of chips
// being reusable circuits rather than opaque functions.
//
// All mutations go through `updateDef`, which lives in Machine.tsx and
// propagates pin renames to every instance's wires. The same NodeSvg
// renders here as on the main canvas, so the chip looks exactly like the
// sub-circuit it came from.

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { COLOR, path, pathMid, port, uid } from "./evaluator";
import type { ComponentDef } from "./graph";
import { BUS_WIDTHS, isBusWidth } from "./isa";
import type { RuntimeSnapshot } from "./runtime";
import type { Node, Value } from "./types";
import { NodeSvg, inputPorts, inputReadout } from "./NodeSvg";
import { EditNode } from "./EditNode";

// the mini palette for building inside a chip (no control flow — that is
// top-level only). Other chips in the program can also be placed here:
// nesting is real circuitry, and the list excludes this chip and every
// chip that (transitively) contains it, so a cycle can never be built.)
const CHIP_PAL: Array<{ label: string; make: (x: number, y: number) => Node }> = [
  { label: "VALUE", make: (x, y) => ({ id: uid("n"), kind: "value", x, y, value: { valueType: "int", value: 1 } }) },
  { label: "AND", make: (x, y) => ({ id: uid("n"), kind: "gate", x, y, op: "and" }) },
  { label: "OR", make: (x, y) => ({ id: uid("n"), kind: "gate", x, y, op: "or" }) },
  { label: "NOT", make: (x, y) => ({ id: uid("n"), kind: "gate", x, y, op: "not" }) },
  { label: "XOR", make: (x, y) => ({ id: uid("n"), kind: "gate", x, y, op: "xor" }) },
  { label: "NAND", make: (x, y) => ({ id: uid("n"), kind: "gate", x, y, op: "nand" }) },
  { label: "DFF", make: (x, y) => ({ id: uid("n"), kind: "dff", x, y }) },
  { label: "MUX", make: (x, y) => ({ id: uid("n"), kind: "mux", x, y }) },
  { label: "DEMUX", make: (x, y) => ({ id: uid("n"), kind: "demux", x, y }) },
  { label: "REG8", make: (x, y) => ({ id: uid("n"), kind: "reg", x, y, width: 8 }) },
  { label: "SPLIT8", make: (x, y) => ({ id: uid("n"), kind: "split", x, y, width: 8 }) },
  { label: "TAP", make: (x, y) => ({ id: uid("n"), kind: "slice", x, y, width: 1, index: 0 }) },
  { label: "JOIN", make: (x, y) => ({ id: uid("n"), kind: "join", x, y }) },
  { label: "ADD", make: (x, y) => ({ id: uid("n"), kind: "operator", x, y, op: "add" }) },
  { label: "READ", make: (x, y) => ({ id: uid("n"), kind: "read", x, y, name: "x" }) },
  { label: "WRITE", make: (x, y) => ({ id: uid("n"), kind: "write", x, y, name: "x" }) },
  { label: "PRINT", make: (x, y) => ({ id: uid("n"), kind: "print", x, y }) },
  { label: "PIN.IN", make: (x, y) => ({ id: uid("n"), kind: "pin", x, y, dir: "in", name: "IN" }) },
  { label: "PIN.OUT", make: (x, y) => ({ id: uid("n"), kind: "pin", x, y, dir: "out", name: "OUT" }) },
];

export type ChipEditorProps = {
  def: ComponentDef;
  defs: ComponentDef[];
  snap: RuntimeSnapshot;
  // live readouts from one instance of this chip (expanded ids), if any
  produced: Record<string, Value>;
  activeNodes: Set<string>;
  activeConns: Set<string>;
  prefix?: string;
  updateDef: (next: ComponentDef) => void;
  onDelete: () => void;
  onClose: () => void;
};

export function ChipEditor({ def, defs, snap, produced, activeNodes, activeConns, prefix, updateDef, onDelete, onClose }: ChipEditorProps) {
  const [sel, setSel] = useState<string | null>(null);
  const [editId, setEditId] = useState<string | null>(null);
  const [dragConn, setDragConn] = useState<{ from: string; fromPort?: string; x: number; y: number } | null>(null);
  const [highlightPort, setHighlightPort] = useState<{ id: string; port: string } | null>(null);
  const [view, setView] = useState({ x: 40, y: 40, zoom: 1 });
  const [palChoice, setPalChoice] = useState("AND");
  const svgRef = useRef<SVGSVGElement | null>(null);
  const viewRef = useRef(view);
  useEffect(() => { viewRef.current = view; }, [view]);

  const toCanvas = useCallback((cx: number, cy: number) => {
    const r = svgRef.current?.getBoundingClientRect();
    const v = viewRef.current;
    return { x: (cx - (r?.left ?? 0) - v.x) / v.zoom, y: (cy - (r?.top ?? 0) - v.y) / v.zoom };
  }, []);
  const byId = useMemo(() => new Map(def.nodes.map((n) => [n.id, n])), [def.nodes]);
  const defsById = useMemo(() => new Map(defs.map((d) => [d.id, d])), [defs]);
  const outputPinsByRef = useMemo(() => {
    const map = new Map<string, Node[]>();
    for (const d of defs) {
      map.set(d.id, d.nodes.filter((pin) => pin.kind === "pin" && pin.dir === "out"));
    }
    return map;
  }, [defs]);
  // chips that can legally be placed inside THIS one: never itself, and
  // never a chip that already contains this one (directly or through a
  // chain) — that would close a recursive definition
  const references = (id: string, target: string, seen = new Set<string>()): boolean => {
    if (id === target) return true;
    if (seen.has(id)) return false;
    seen.add(id);
    const d = defs.find((x) => x.id === id);
    return (d?.nodes ?? []).some((n) => n.kind === "comp" && n.ref ? references(n.ref, target, seen) : false);
  };
  const placeable = useMemo(() => defs.filter((d) => d.id !== def.id && !references(d.id, def.id)), [def.id, defs]);
  const portOn = useCallback((node: Node, portName: string) => {
    if (node.kind === "comp") {
      const d = defsById.get(node.ref ?? "");
      const ins = (d?.nodes ?? []).filter((m) => m.kind === "pin" && m.dir === "in");
      const outs = (d?.nodes ?? []).filter((m) => m.kind === "pin" && m.dir === "out");
      const isIn = ins.some((m) => (m.name ?? "") === portName);
      const list = isIn ? ins : outs;
      const i = list.findIndex((m) => (m.name ?? "") === portName);
      return { x: node.x + (isIn ? -54 : 54), y: node.y + (i - (list.length - 1) / 2) * 22 };
    }
    return port(node, portName);
  }, [defsById]);
  const dropPorts = useMemo(() => {
    const list: Array<{ id: string; port: string; x: number; y: number }> = [];
    for (const n of def.nodes) {
      if (n.kind === "comp") {
        const d = defsById.get(n.ref ?? "");
        const ins = (d?.nodes ?? []).filter((m) => m.kind === "pin" && m.dir === "in");
        ins.forEach((m, i) => list.push({ id: n.id, port: m.name ?? "", x: n.x - 54, y: n.y + (i - (ins.length - 1) / 2) * 22 }));
        continue;
      }
      for (const pp of inputPorts(n)) list.push({ id: n.id, port: pp.port, x: pp.x, y: pp.y });
    }
    return list;
  }, [def.nodes, defsById]);

  // Stable interaction handlers read the newest definition through refs.
  // This lets NodeSvg skip unchanged chip nodes even while one node is
  // being dragged and the definition object changes on every pointer move.
  const defRef = useRef(def);
  const updateDefRef = useRef(updateDef);
  const byIdRef = useRef(byId);
  const dropPortsRef = useRef(dropPorts);
  useEffect(() => {
    defRef.current = def;
    updateDefRef.current = updateDef;
    byIdRef.current = byId;
    dropPortsRef.current = dropPorts;
  }, [def, updateDef, byId, dropPorts]);

  const startNodeDrag = useCallback((id: string, e: React.MouseEvent) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    setSel(id);
    const n = byIdRef.current.get(id);
    if (!n) return;
    const p = toCanvas(e.clientX, e.clientY);
    const ox = p.x - n.x, oy = p.y - n.y;
    const move = (ev: MouseEvent) => {
      const cp = toCanvas(ev.clientX, ev.clientY);
      const current = defRef.current;
      updateDefRef.current({ ...current, nodes: current.nodes.map((m) => (m.id === id ? { ...m, x: cp.x - ox, y: cp.y - oy } : m)) });
    };
    const up = () => { window.removeEventListener("mousemove", move); window.removeEventListener("mouseup", up); };
    window.addEventListener("mousemove", move); window.addEventListener("mouseup", up);
  }, [toCanvas]);

  const startConn = useCallback((id: string, e: React.MouseEvent, fromPort?: string) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    const p = toCanvas(e.clientX, e.clientY);
    setDragConn({ from: id, fromPort, x: p.x, y: p.y });
    const nearRef: { id: string; port: string } = { id: "", port: "" };
    const move = (ev: MouseEvent) => {
      const cp = toCanvas(ev.clientX, ev.clientY);
      setDragConn((d) => (d ? { ...d, x: cp.x, y: cp.y } : d));
      let near: { id: string; port: string } | null = null;
      let best = 24 * 24;
      for (const pp of dropPortsRef.current) {
        if (pp.id === id) continue;
        const dx = pp.x - cp.x, dy = pp.y - cp.y;
        const d2 = dx * dx + dy * dy;
        if (d2 < best) { best = d2; near = { id: pp.id, port: pp.port }; }
      }
      nearRef.id = near?.id ?? "";
      nearRef.port = near?.port ?? "";
      setHighlightPort(near);
    };
    const up = () => {
      window.removeEventListener("mousemove", move); window.removeEventListener("mouseup", up);
      setDragConn(null);
      setHighlightPort(null);
      if (nearRef.id) {
        const target = nearRef.id, portArg = nearRef.port;
        const current = defRef.current;
        const filtered = current.conns.filter((c) => (c.to === target && portArg !== "in" ? c.port !== portArg : true));
        const c = { id: uid("c"), from: id, to: target, port: portArg === "in" ? undefined : portArg, fromPort };
        updateDefRef.current({ ...current, conns: [...filtered, c] });
      }
    };
    window.addEventListener("mousemove", move); window.addEventListener("mouseup", up);
  }, [toCanvas]);

  const delNode = (id: string) => {
    updateDef({
      ...def,
      nodes: def.nodes.filter((n) => n.id !== id),
      conns: def.conns.filter((c) => c.from !== id && c.to !== id),
    });
    if (sel === id) setSel(null);
  };
  const delConn = (id: string) => {
    updateDef({ ...def, conns: def.conns.filter((c) => c.id !== id) });
    if (sel === id) setSel(null);
  };

  const onCanvasMouseDown = (e: React.MouseEvent) => {
    if (e.button !== 0) return;
    const tgt = e.target as Element;
    if (tgt.tagName !== "svg" && tgt.id !== "mc-bg-chip") return;
    setSel(null);
    let lastX = e.clientX, lastY = e.clientY;
    const move = (ev: MouseEvent) => {
      const dx = ev.clientX - lastX, dy = ev.clientY - lastY;
      lastX = ev.clientX; lastY = ev.clientY;
      const v = viewRef.current;
      setView({ ...v, x: v.x + dx, y: v.y + dy });
    };
    const up = () => { window.removeEventListener("mousemove", move); window.removeEventListener("mouseup", up); };
    window.addEventListener("mousemove", move); window.addEventListener("mouseup", up);
  };

  const onWheel = (e: React.WheelEvent) => {
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect) return;
    const mx = e.clientX - rect.left, my = e.clientY - rect.top;
    const v = viewRef.current;
    const cx = (mx - v.x) / v.zoom, cy = (my - v.y) / v.zoom;
    const nz = Math.max(0.4, Math.min(3, v.zoom * (e.deltaY < 0 ? 1.1 : 1 / 1.1)));
    setView({ zoom: nz, x: mx - cx * nz, y: my - cy * nz });
  };

  const editing = editId ? byId.get(editId) : undefined;
  const onNodeEdit = useCallback((id: string) => setEditId(id), []);
  // a selected wire opens the same width inspector the main canvas has —
  // bus widths are part of the circuitry, so they must be editable here
  const selConn = sel ? def.conns.find((c) => c.id === sel) : undefined;
  const setConnWidth = (id: string, width: number | undefined) =>
    updateDef({
      ...def,
      conns: def.conns.map((c) => {
        if (c.id !== id) return c;
        if (width === undefined) {
          const { width: _drop, ...rest } = c;
          return rest;
        }
        return { ...c, width };
      }),
    });
  const setName = (id: string, name: string) =>
    updateDef({ ...def, nodes: def.nodes.map((n) => (n.id === id ? { ...n, name } : n)) });
  const setValue = (id: string, value: Value | undefined) =>
    updateDef({
      ...def,
      nodes: def.nodes.map((n) => {
        if (n.id !== id) return n;
        if (value === undefined) {
          const { value: _removed, ...rest } = n;
          return rest;
        }
        return { ...n, value };
      }),
    });
  const setOp = (id: string, op: NonNullable<Node["op"]>) =>
    updateDef({ ...def, nodes: def.nodes.map((n) => (n.id === id ? { ...n, op } : n)) });
  const setWidth = (id: string, width: number) =>
    updateDef({ ...def, nodes: def.nodes.map((n) => (n.id === id ? { ...n, width } : n)) });
  const setIndex = (id: string, index: number) =>
    updateDef({ ...def, nodes: def.nodes.map((n) => (n.id === id ? { ...n, index } : n)) });
  const setDir = (id: string, dir: "in" | "out") =>
    updateDef({ ...def, nodes: def.nodes.map((n) => (n.id === id ? { ...n, dir } : n)) });

  return (
    <div className="mc-lib" onMouseDown={onClose}>
      <div className="mc-lib-panel mc-chip-panel" onMouseDown={(e) => e.stopPropagation()}>
        <div className="mc-lib-hdr">
          <span>CHIP:</span>
          <input className="mc-chip-name-input" type="text" value={def.name} maxLength={16}
            title="chip name (the palette label)"
            onChange={(e) => updateDef({ ...def, name: e.target.value })} />
          <span className="mc-chip-hint">{def.nodes.length} nodes · {def.conns.length} wires · edits update every instance</span>
          <button className="mc-lib-close" onClick={onClose} title="close chip">×</button>
        </div>
        <div className="mc-chip-tools">
          <select value={palChoice} onChange={(e) => setPalChoice(e.target.value)} className="mc-chip-select">
            {CHIP_PAL.map((p) => <option key={p.label} value={p.label}>{p.label}</option>)}
            {placeable.length > 0 && (
              <optgroup label="CHIPS">
                {placeable.map((d) => <option key={d.id} value={`chip:${d.id}`}>CHIP: {d.name}</option>)}
              </optgroup>
            )}
          </select>
          <button className="mc-btn mc-btn-ghost" onClick={() => {
            if (palChoice.startsWith("chip:")) {
              const d = placeable.find((x) => `chip:${x.id}` === palChoice);
              if (!d) return;
              updateDef({ ...def, nodes: [...def.nodes, { id: uid("n"), kind: "comp", x: 160, y: 160, ref: d.id }] });
              return;
            }
            const p = CHIP_PAL.find((q) => q.label === palChoice)!;
            updateDef({ ...def, nodes: [...def.nodes, p.make(160, 160)] });
          }}>ADD</button>
          <button className="mc-btn mc-btn-warn" disabled={!sel}
            onClick={() => {
              if (!sel) return;
              if (byId.has(sel)) delNode(sel);
              else delConn(sel);
            }}>DELETE</button>
          <button className="mc-btn mc-btn-warn" onClick={onDelete}
            title="remove this chip definition and every instance of it">DISCARD</button>
          <span className="mc-chip-hint">drag to move · drag from an out pin to wire · double-click to edit</span>
        </div>
        <svg ref={svgRef} className="mc-chip-canvas" onMouseDown={onCanvasMouseDown} onWheel={onWheel}>
          <defs>
            <pattern id="mc-chip-grid" width="24" height="24" patternUnits="userSpaceOnUse">
              <circle cx="0.5" cy="0.5" r="0.6" fill="#1a2433" />
            </pattern>
          </defs>
          <rect id="mc-bg-chip" width="100%" height="100%" fill="url(#mc-chip-grid)" />
          <g transform={`translate(${view.x}, ${view.y}) scale(${view.zoom})`}>
            {def.conns.map((c) => {
              const f = byId.get(c.from), t = byId.get(c.to);
              if (!f || !t) return null;
              const a = portOn(f, c.fromPort ?? "out"), b = portOn(t, c.port ?? "in");
              const active = prefix ? activeConns.has(`${c.id}§in`) || activeConns.has(c.id) : false;
              const w = c.width;
              return (
                <g key={c.id}>
                  <path d={path(a, b)} fill="none"
                    stroke={active ? COLOR.connActive : COLOR.conn}
                    strokeWidth={w !== undefined && w > 1 ? Math.min(9, 1.5 + w * 0.24) : 1.25}
                    className={`mc-conn ${sel === c.id ? "is-sel" : ""}`}
                    onClick={(e) => { e.stopPropagation(); setSel(c.id); }} />
                  {w !== undefined && w > 1 && (
                    <text x={pathMid(a, b).x} y={pathMid(a, b).y - 5} textAnchor="middle" className="mc-label-sm" fill="#7fa0c0">×{w}</text>
                  )}
                </g>
              );
            })}
            {dragConn && (() => {
              const f = byId.get(dragConn.from);
              if (!f) return null;
              return <path d={path(portOn(f, dragConn.fromPort ?? "out"), { x: dragConn.x, y: dragConn.y })}
                fill="none" stroke={COLOR.connActive} strokeWidth="1.5" strokeDasharray="4 3" />;
            })()}
            {def.nodes.map((n) => {
              const input = n.kind === "in" ? inputReadout(n, snap) : null;
              const nestedDef = n.kind === "comp" ? defsById.get(n.ref ?? "") : undefined;
              const nestedPath = prefix ? `${prefix}${n.id}` : n.id;
              const outputPins = n.kind === "comp" ? outputPinsByRef.get(n.ref ?? "") : undefined;
              const compOutputs = outputPins && outputPins.length > 1
                ? outputPins.flatMap((pin) => {
                    const value = produced[`${nestedPath}§${pin.id}`];
                    return value ? [{ pinId: pin.id, value }] : [];
                  })
                : undefined;
              return (
                <NodeSvg key={n.id} n={n}
                  isSel={sel === n.id}
                  isAct={prefix ? activeNodes.has(`${prefix}${n.id}`) : false}
                  pv={prefix ? produced[`${prefix}${n.id}`] : undefined}
                  readValue={n.kind === "read" ? snap.vars[n.name ?? "_"] : undefined}
                  displayValue={n.kind === "display" ? snap.displays[n.name ?? "_"] : undefined}
                  xyValue={n.kind === "xy" ? snap.xy : undefined}
                  ffValue={n.kind === "dff" || n.kind === "reg" ? snap.ffs[n.id] : undefined}
                  inputText={input?.text}
                  inputHot={input?.hot}
                  compOutputs={compOutputs}
                  compDef={nestedDef}
                  hotPort={highlightPort?.id === n.id ? highlightPort.port : undefined}
                  onStartDrag={startNodeDrag}
                  onStartConn={startConn}
                  onEdit={onNodeEdit} />
              );
            })}
          </g>
        </svg>
        {selConn && (
          <div className="mc-edit" onMouseDown={() => setSel(null)}>
            <form className="mc-edit-form" onMouseDown={(e) => e.stopPropagation()}
              onSubmit={(e) => { e.preventDefault(); setSel(null); }}>
              <div className="mc-edit-hdr">WIRE</div>
              <div className="mc-edit-row">
                <label>WIDTH</label>
                <div className="mc-edit-types">
                  <button type="button" className={`mc-edit-type ${selConn.width === undefined ? "is-on" : ""}`}
                    style={{ borderColor: selConn.width === undefined ? COLOR.op : undefined }}
                    onClick={() => setConnWidth(selConn.id, undefined)}>word</button>
                  {BUS_WIDTHS.map((w) => (
                    <button key={w} type="button" className={`mc-edit-type ${selConn.width === w ? "is-on" : ""}`}
                      style={{ borderColor: selConn.width === w ? COLOR.split : undefined }}
                      onClick={() => setConnWidth(selConn.id, w)}>{w}b</button>
                  ))}
                  <input className="mc-edit-input mc-edit-bits" type="number" min={1} max={32}
                    title="custom width in bits (1..32)" placeholder="n"
                    value={selConn.width ?? ""}
                    onChange={(e) => {
                      const raw = e.target.value;
                      if (raw === "") { setConnWidth(selConn.id, undefined); return; }
                      const w = Math.round(Number(raw));
                      if (isBusWidth(w)) setConnWidth(selConn.id, w);
                    }} />
                </div>
                <div className="mc-edit-hint">
                  word = legacy untyped wire (any value). A declared width is a bus:
                  unsigned integers only, range-checked end to end.
                </div>
              </div>
              <div className="mc-edit-foot">
                <button type="button" className="mc-btn mc-btn-warn" onClick={() => { delConn(selConn.id); setSel(null); }}>DELETE</button>
                <button type="button" className="mc-btn" onClick={() => setSel(null)}>CLOSE</button>
              </div>
            </form>
          </div>
        )}
        {editing && (
          <EditNode editing={editing}
            onClose={() => setEditId(null)}
            setName={setName} setValue={setValue} setOp={setOp}
            setWidth={setWidth} setIndex={setIndex} setDir={setDir} />
        )}
      </div>
    </div>
  );
}
