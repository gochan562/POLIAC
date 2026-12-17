"use client";

// The SVG body of one node — every node kind, shared by the PROGRAM
// canvas and the chip editor. Pure presentation: all interaction comes
// in as handler props, all live readouts come from the runtime snapshot
// (never from the runtime's internals).

import { Fragment, memo, type MouseEvent } from "react";
import { COLOR, dia, diamond, fmt, poly, port, star } from "./evaluator";
import { isBusWidth, inputsOf, parseChannel } from "./isa";
import type { ComponentDef } from "./graph";
import type { RuntimeSnapshot } from "./runtime";
import type { Node, Value } from "./types";

// Which ports a wire may land on — straight from the isa.ts port table
// (§20): the editor and the evaluator agree by construction, not by
// duplication. Port geometry comes from port(); sources accept no wires.
export function inputPorts(n: Node): Array<{ port: string; x: number; y: number }> {
  return inputsOf(n).map((p) => ({ port: p.port, ...port(n, p.port as "A" | "B" | "C" | "in") }));
}

// default shown for unset variables (matches the runtime's readVar default)
const ZERO_VALUE: Value = { valueType: "int", value: 0 };

export function strokeFor(n: Node, pv?: Value): string {
  const v = pv ?? n.value;
  return n.kind === "value"
    ? (v ? COLOR[v.valueType] : COLOR.op)
    : n.kind in COLOR ? COLOR[n.kind as keyof typeof COLOR]
    : COLOR.op;
}

export type NodeSvgProps = {
  n: Node;
  isSel: boolean;
  isAct: boolean;
  pv?: Value;                        // the value this node produced last tick
  // Live readouts are narrowed to the values this node actually renders.
  // Passing the whole runtime snapshot here made every node change props on
  // every publication, even when its own readout had not changed.
  readValue?: Value;
  displayValue?: Value;
  xyValue?: { x: number; y: number } | null;
  ffValue?: Value;
  inputText?: string;
  inputHot?: boolean;
  // Values crossing a chip instance's output boundary. Each entry is keyed
  // by the definition-local output-pin node id, so renamed/duplicate pin
  // names cannot collide.
  compOutputs?: readonly { pinId: string; value: Value }[];
  compDef?: ComponentDef;            // the referenced definition for a chip instance
  hotPort?: string;                  // the highlighted input port on this node
  onStartDrag: (id: string, e: MouseEvent) => void;
  onStartConn: (id: string, e: MouseEvent, fromPort?: string) => void;
  onEdit: (id: string) => void;
};

// Resolve one hardware-input node against a runtime snapshot. The result is
// deliberately reduced to the two primitives the SVG renders, so unrelated
// snapshot churn cannot invalidate the node.
export function inputReadout(n: Node, snap: RuntimeSnapshot): { text: string; hot: boolean } {
  const ch = parseChannel(n.name ?? "") ?? { dev: "", ch: "" };
  let text = "—";
  let hot = false;
  if (ch.dev === "KEY") {
    hot = snap.keys.includes(ch.ch);
    text = hot ? "1" : "0";
  } else if (ch.dev === "KEYEV") {
    const it = snap.inputTick;
    const fired = it ? (ch.ch === "LAST" ? it.lastKey !== "" : it.downs.includes(ch.ch)) : false;
    text = ch.ch === "LAST" ? (it?.lastKey || "—") : fired ? "1" : "0";
    hot = fired;
  } else if (ch.dev === "MOUSE") {
    const m = snap.mouse;
    if (ch.ch === "X") text = String(m.x);
    else if (ch.ch === "Y") text = String(m.y);
    else if (ch.ch === "L" || ch.ch === "M" || ch.ch === "R") {
      const idx = ch.ch === "L" ? 0 : ch.ch === "M" ? 1 : 2;
      hot = m.buttons.includes(idx);
      text = hot ? "1" : "0";
    } else if (ch.ch === "CLK") {
      hot = (snap.inputTick?.clicks ?? 0) > 0;
      text = String(snap.inputTick?.clicks ?? 0);
    }
  } else if (ch.dev === "TIME") {
    const tm = snap.time;
    if (tm) {
      if (ch.ch === "TICKS") text = String(tm.ticks);
      else if (ch.ch === "MS") { text = String(tm.ms); hot = true; }
      else if (ch.ch === "SEC") { text = String(Math.round(tm.sec * 100) / 100); hot = true; }
      else if (ch.ch === "DT") text = String(tm.dt);
    }
  }
  return { text, hot };
}

function NodeSvgImpl({
  n, isSel, isAct, pv,
  readValue, displayValue, xyValue, ffValue, inputText, inputHot, compOutputs,
  compDef, hotPort, onStartDrag, onStartConn, onEdit,
}: NodeSvgProps) {
  const stroke = strokeFor(n, pv);
  const v = pv ?? n.value;
  const hp = (portName: string) =>
    `mc-port ${hotPort === portName ? "is-hot" : ""}`;
  return (
    <g transform={`translate(${n.x},${n.y})`} className={`mc-node ${isSel ? "is-sel" : ""} ${isAct ? "is-active" : ""}`}>
      {isAct && <circle r={40} fill="none" stroke={stroke} strokeWidth="0.6" opacity="0.5" className="mc-halo" />}

      {n.kind === "value" && (() => {
        const r = dia(v) / 2;
        return (
          <>
            <circle r={r} fill={stroke} stroke={isSel ? "#fff" : stroke} strokeWidth={isSel ? 2 : 1} opacity="0.95"
              onMouseDown={(e) => onStartDrag(n.id, e)}
              onDoubleClick={() => onEdit(n.id)} />
            <text textAnchor="middle" dy="0.35em" className="mc-label" fill="#08131f">{fmt(v)}</text>
            <circle cx={r} cy={0} r="6" fill="#08131f" stroke={stroke} strokeWidth="1.5" className="mc-port" onMouseDown={(e) => onStartConn(n.id, e)} />
          </>
        );
      })()}

      {n.kind === "read" && (() => {
        const cv = readValue ?? ZERO_VALUE;
        const r = dia(cv) / 2;
        return (
          <>
            <circle r={r} fill={stroke} stroke={isSel ? "#fff" : stroke} strokeWidth={isSel ? 2 : 1} opacity="0.95"
              onMouseDown={(e) => onStartDrag(n.id, e)}
              onDoubleClick={() => onEdit(n.id)} />
            <text textAnchor="middle" dy="-0.1em" className="mc-label-sm" fill="#08131f">{n.name ?? "_"}</text>
            <text textAnchor="middle" dy="1em" className="mc-label" fill="#08131f">{fmt(cv)}</text>
            <circle cx={r} cy={0} r="6" fill="#08131f" stroke={stroke} strokeWidth="1.5" className="mc-port" onMouseDown={(e) => onStartConn(n.id, e)} />
          </>
        );
      })()}

      {n.kind === "in" && (() => {
        const val = inputText ?? "—";
        const hot = inputHot ?? false;
        const r = 20;
        const ch = parseChannel(n.name ?? "");
        const tfill = hot ? "#08131f" : stroke;
        return (
          <>
            <circle r={r} fill={hot ? stroke : "#0d1626"} stroke={isSel ? "#fff" : stroke} strokeWidth={isSel ? 2 : 1.5} opacity={hot ? 0.95 : 0.6}
              onMouseDown={(e) => onStartDrag(n.id, e)}
              onDoubleClick={() => onEdit(n.id)} />
            {ch ? (
              <>
                <text textAnchor="middle" dy="-0.85em" className="mc-label-sm" fill={tfill}>{ch.dev}</text>
                <text textAnchor="middle" dy="0.3em" className="mc-label-sm" fill={tfill}>{ch.ch}</text>
              </>
            ) : (
              <text textAnchor="middle" dy="-0.1em" className="mc-label-sm" fill={tfill}>{(n.name ?? "?").slice(0, 10)}</text>
            )}
            <text textAnchor="middle" dy="1.05em" className="mc-label" fill={tfill}>{val}</text>
            <circle cx={r} cy={0} r="6" fill="#08131f" stroke={stroke} strokeWidth="1.5" className="mc-port" onMouseDown={(e) => onStartConn(n.id, e)} />
          </>
        );
      })()}

      {n.kind === "operator" && (() => {
        const h = 28;
        let pts = "", lab = opLabel(n.op);
        if (n.op === "add") pts = poly(4, h);
        else if (n.op === "sub") pts = poly(4, h);
        else if (n.op === "multiply") pts = poly(5, h);
        else if (n.op === "divide") pts = star(5, h * 1.15, h * 0.5);
        else pts = poly(3, h * 1.15);
        const aP = port(n, "A"), bP = port(n, "B"), oP = port(n, "out");
        return (
          <>
            <polygon points={pts} fill="#0d1626" stroke={isSel ? "#fff" : COLOR.op} strokeWidth={isSel ? 2 : 1.25}
              onMouseDown={(e) => onStartDrag(n.id, e)}
              onDoubleClick={() => onEdit(n.id)} />
            <text textAnchor="middle" dy="0.35em" className="mc-label" fill={COLOR.op}>{lab}</text>
            {pv && (
              <g transform={`translate(${h + 18}, 0)`}>
                <circle r={dia(pv) / 2} fill={COLOR[pv.valueType]} stroke={COLOR[pv.valueType]} strokeWidth="1" opacity="0.95" className="mc-produced" />
                <text textAnchor="middle" dy="0.35em" className="mc-label" fill="#08131f">{fmt(pv)}</text>
              </g>
            )}
            <circle cx={aP.x - n.x} cy={aP.y - n.y} r="6" fill="#08131f" stroke={COLOR.op} strokeWidth="1.5" className={hp("A")} onMouseDown={(e) => e.stopPropagation()} />
            <circle cx={bP.x - n.x} cy={bP.y - n.y} r="6" fill="#08131f" stroke={COLOR.op} strokeWidth="1.5" className={hp("B")} onMouseDown={(e) => e.stopPropagation()} />
            <circle cx={oP.x - n.x} cy={oP.y - n.y} r="6" fill="#08131f" stroke={COLOR.op} strokeWidth="1.5" className="mc-port" onMouseDown={(e) => onStartConn(n.id, e)} />
          </>
        );
      })()}

      {n.kind === "if" && (() => {
        const h = 32;
        const pts = diamond(h);
        const iP = port(n, "in"), aP = port(n, "A"), bP = port(n, "B"), oP = port(n, "out");
        return (
          <>
            <polygon points={pts} fill="#0d1626" stroke={isSel ? "#fff" : COLOR.if} strokeWidth={isSel ? 2 : 1.25}
              onMouseDown={(e) => onStartDrag(n.id, e)} />
            <text textAnchor="middle" dy="0.35em" className="mc-label-sm" fill={COLOR.if}>IF</text>
            {pv && (
              <g transform={`translate(${h + 18}, 0)`}>
                <circle r={dia(pv) / 2} fill={COLOR[pv.valueType]} stroke={COLOR[pv.valueType]} strokeWidth="1" opacity="0.95" className="mc-produced" />
                <text textAnchor="middle" dy="0.35em" className="mc-label" fill="#08131f">{fmt(pv)}</text>
              </g>
            )}
            <circle cx={iP.x - n.x} cy={iP.y - n.y} r="6" fill="#08131f" stroke={COLOR.if} strokeWidth="1.5" className={hp("in")} onMouseDown={(e) => e.stopPropagation()} />
            <circle cx={aP.x - n.x} cy={aP.y - n.y} r="6" fill="#08131f" stroke={COLOR.if} strokeWidth="1.5" className={hp("A")} onMouseDown={(e) => e.stopPropagation()} />
            <circle cx={bP.x - n.x} cy={bP.y - n.y} r="6" fill="#08131f" stroke={COLOR.if} strokeWidth="1.5" className={hp("B")} onMouseDown={(e) => e.stopPropagation()} />
            <circle cx={oP.x - n.x} cy={oP.y - n.y} r="6" fill="#08131f" stroke={COLOR.if} strokeWidth="1.5" className="mc-port" onMouseDown={(e) => onStartConn(n.id, e)} />
          </>
        );
      })()}

      {n.kind === "label" && (() => {
        const w = 84, h = 28;
        const oP = port(n, "out");
        const isEntry = false; // entry marker is the canvas's concern (first label)
        void isEntry;
        return (
          <>
            <rect x={-w / 2} y={-h / 2} width={w} height={h} rx="2" fill="#0d1626" stroke={isSel ? "#fff" : COLOR.label} strokeWidth={isSel ? 2 : 1.25}
              onMouseDown={(e) => onStartDrag(n.id, e)}
              onDoubleClick={() => onEdit(n.id)} />
            <text textAnchor="middle" dy="0.35em" className="mc-label-sm" fill={COLOR.label}>⚑ {n.name ?? "?"}</text>
            <circle cx={oP.x - n.x} cy={oP.y - n.y} r="6" fill="#08131f" stroke={COLOR.label} strokeWidth="1.5" className="mc-port" onMouseDown={(e) => onStartConn(n.id, e)} />
          </>
        );
      })()}

      {n.kind === "jump" && (() => {
        const w = 76, h = 32;
        const iP = port(n, "in"), aP = port(n, "A");
        return (
          <>
            <rect x={-w / 2} y={-h / 2} width={w} height={h} rx="1" fill="#0d1626" stroke={isSel ? "#fff" : COLOR.jump} strokeWidth={isSel ? 2 : 1.25}
              onMouseDown={(e) => onStartDrag(n.id, e)} />
            <text textAnchor="middle" dy="-0.15em" className="mc-label-sm" fill={COLOR.jump}>JUMP</text>
            <text textAnchor="middle" dy="1em" className="mc-label" fill={COLOR.jump}>↪</text>
            <circle cx={iP.x - n.x} cy={iP.y - n.y} r="6" fill="#08131f" stroke={COLOR.jump} strokeWidth="1.5" className={hp("in")} onMouseDown={(e) => e.stopPropagation()} />
            <circle cx={aP.x - n.x} cy={aP.y - n.y} r="6" fill="#08131f" stroke={COLOR.jump} strokeWidth="1.5" className={hp("A")} onMouseDown={(e) => e.stopPropagation()} />
          </>
        );
      })()}

      {n.kind === "jumpif" && (() => {
        const h = 32;
        const pts = diamond(h);
        const iP = port(n, "in"), aP = port(n, "A"), bP = port(n, "B");
        return (
          <>
            <polygon points={pts} fill="#0d1626" stroke={isSel ? "#fff" : COLOR.jumpif} strokeWidth={isSel ? 2 : 1.25}
              onMouseDown={(e) => onStartDrag(n.id, e)} />
            <text textAnchor="middle" dy="0.35em" className="mc-label-sm" fill={COLOR.jumpif}>JIF</text>
            <circle cx={iP.x - n.x} cy={iP.y - n.y} r="6" fill="#08131f" stroke={COLOR.jumpif} strokeWidth="1.5" className={hp("in")} onMouseDown={(e) => e.stopPropagation()} />
            <circle cx={aP.x - n.x} cy={aP.y - n.y} r="6" fill="#08131f" stroke={COLOR.jumpif} strokeWidth="1.5" className={hp("A")} onMouseDown={(e) => e.stopPropagation()} />
            <circle cx={bP.x - n.x} cy={bP.y - n.y} r="6" fill="#08131f" stroke={COLOR.jumpif} strokeWidth="1.5" className={hp("B")} onMouseDown={(e) => e.stopPropagation()} />
          </>
        );
      })()}

      {n.kind === "gfx" && (() => {
        const h = 34;
        const pts = poly(6, h);
        const ip = inputPorts(n);
        return (
          <>
            <polygon points={pts} fill="#0d1626" stroke={isSel ? "#fff" : COLOR.gfx} strokeWidth={isSel ? 2 : 1.25}
              onMouseDown={(e) => onStartDrag(n.id, e)}
              onDoubleClick={() => onEdit(n.id)} />
            <text textAnchor="middle" dy="0.35em" className="mc-label-sm" fill={COLOR.gfx}>
              {(n.op ?? "").toUpperCase()}
            </text>
            {ip.map((pp) => (
              <circle key={pp.port} cx={pp.x - n.x} cy={pp.y - n.y} r="6" fill="#08131f" stroke={COLOR.gfx} strokeWidth="1.5"
                className={hp(pp.port)}
                onMouseDown={(e) => e.stopPropagation()} />
            ))}
          </>
        );
      })()}

      {n.kind === "write" && (() => {
        const h = 32;
        const pts = poly(5, h);
        const iP = port(n, "in");
        return (
          <>
            <polygon points={pts} fill="#0d1626" stroke={isSel ? "#fff" : COLOR.write} strokeWidth={isSel ? 2 : 1.25}
              onMouseDown={(e) => onStartDrag(n.id, e)}
              onDoubleClick={() => onEdit(n.id)} />
            <text textAnchor="middle" dy="-0.1em" className="mc-label-sm" fill={COLOR.write}>WRITE</text>
            <text textAnchor="middle" dy="1em" className="mc-label" fill={COLOR.write}>{n.name ?? "_"}</text>
            <circle cx={iP.x - n.x} cy={iP.y - n.y} r="6" fill="#08131f" stroke={COLOR.write} strokeWidth="1.5" className={hp("in")} onMouseDown={(e) => e.stopPropagation()} />
          </>
        );
      })()}

      {n.kind === "load" && (() => {
        const w = 70, h = 32;
        const aP = port(n, "A"), oP = port(n, "out");
        return (
          <>
            <rect x={-w / 2} y={-h / 2} width={w} height={h} rx="1" fill="#0d1626" stroke={isSel ? "#fff" : COLOR.load} strokeWidth={isSel ? 1.5 : 1}
              onMouseDown={(e) => onStartDrag(n.id, e)} />
            <text textAnchor="middle" dy="-0.15em" className="mc-label-sm" fill={COLOR.load}>LOAD</text>
            <text textAnchor="middle" dy="1em" className="mc-label" fill={COLOR.load}>{pv ? fmt(pv) : "@?"}</text>
            <circle cx={aP.x - n.x} cy={aP.y - n.y} r="6" fill="#08131f" stroke={COLOR.load} strokeWidth="1.5" className={hp("A")} onMouseDown={(e) => e.stopPropagation()} />
            <circle cx={oP.x - n.x} cy={oP.y - n.y} r="6" fill="#08131f" stroke={COLOR.load} strokeWidth="1.5" className="mc-port" onMouseDown={(e) => onStartConn(n.id, e)} />
          </>
        );
      })()}

      {n.kind === "store" && (() => {
        const h = 32;
        const aP = port(n, "A"), bP = port(n, "B");
        return (
          <>
            <rect x={-h} y={-h} width={h * 2} height={h * 2} rx="1" fill="#0d1626" stroke={isSel ? "#fff" : COLOR.store} strokeWidth={isSel ? 1.5 : 1.25}
              onMouseDown={(e) => onStartDrag(n.id, e)} />
            <text textAnchor="middle" dy="-0.1em" className="mc-label-sm" fill={COLOR.store}>STORE</text>
            <text textAnchor="middle" dy="1em" className="mc-label" fill={COLOR.store}>A▼B</text>
            <circle cx={aP.x - n.x} cy={aP.y - n.y} r="6" fill="#08131f" stroke={COLOR.store} strokeWidth="1.5" className={hp("A")} onMouseDown={(e) => e.stopPropagation()} />
            <circle cx={bP.x - n.x} cy={bP.y - n.y} r="6" fill="#08131f" stroke={COLOR.store} strokeWidth="1.5" className={hp("B")} onMouseDown={(e) => e.stopPropagation()} />
          </>
        );
      })()}

      {n.kind === "file" && (() => {
        const w = 84, h = 72;
        const aP = port(n, "A"), oP = port(n, "out");
        const two = n.op === "write" || n.op === "rename";
        const bP = port(n, "B");
        return (
          <>
            <rect x={-w / 2} y={-h / 2} width={w} height={h} rx="1" fill="#0d1626" stroke={isSel ? "#fff" : COLOR.file} strokeWidth={isSel ? 1.5 : 1}
              onMouseDown={(e) => onStartDrag(n.id, e)}
              onDoubleClick={() => onEdit(n.id)} />
            <text textAnchor="middle" dy="-1.2em" className="mc-label-sm" fill={COLOR.file}>{`F${(n.op ?? "").toUpperCase()}`}</text>
            <text textAnchor="middle" dy="1.2em" className="mc-label" fill={COLOR.file}>{pv ? fmt(pv) : "…"}</text>
            <circle cx={aP.x - n.x} cy={aP.y - n.y} r="6" fill="#08131f" stroke={COLOR.file} strokeWidth="1.5" className={hp("A")} onMouseDown={(e) => e.stopPropagation()} />
            {two && <circle cx={bP.x - n.x} cy={bP.y - n.y} r="6" fill="#08131f" stroke={COLOR.file} strokeWidth="1.5" className={hp("B")} onMouseDown={(e) => e.stopPropagation()} />}
            <circle cx={oP.x - n.x} cy={oP.y - n.y} r="6" fill="#08131f" stroke={COLOR.file} strokeWidth="1.5" className="mc-port" onMouseDown={(e) => onStartConn(n.id, e)} />
          </>
        );
      })()}

      {n.kind === "display" && (() => {
        const w = 70, h = 32;
        const iP = port(n, "in");
        const cv = displayValue;
        return (
          <>
            <rect x={-w / 2} y={-h / 2} width={w} height={h} rx="1" fill="#0d1626" stroke={isSel ? "#fff" : COLOR.display} strokeWidth={isSel ? 1.5 : 1}
              onMouseDown={(e) => onStartDrag(n.id, e)}
              onDoubleClick={() => onEdit(n.id)} />
            <text textAnchor="middle" dy="-0.15em" className="mc-label-sm" fill={COLOR.display}>DISP</text>
            <text textAnchor="middle" dy="1em" className="mc-label" fill={COLOR.display}>{cv ? fmt(cv) : "—"}</text>
            <circle cx={iP.x - n.x} cy={iP.y - n.y} r="6" fill="#08131f" stroke={COLOR.display} strokeWidth="1.5" className={hp("in")} onMouseDown={(e) => e.stopPropagation()} />
          </>
        );
      })()}

      {n.kind === "xy" && (() => {
        const h = 32;
        const aP = port(n, "A"), bP = port(n, "B");
        const xyPos = xyValue;
        return (
          <>
            <rect x={-h} y={-h} width={h * 2} height={h * 2} rx="1" fill="#0d1626" stroke={isSel ? "#fff" : COLOR.xy} strokeWidth={isSel ? 1.5 : 1.25}
              onMouseDown={(e) => onStartDrag(n.id, e)} />
            <text textAnchor="middle" dy="-0.1em" className="mc-label-sm" fill={COLOR.xy}>XY</text>
            {xyPos && <text textAnchor="middle" dy="1em" className="mc-label" fill={COLOR.xy}>{Math.round(xyPos.x)},{Math.round(xyPos.y)}</text>}
            <circle cx={aP.x - n.x} cy={aP.y - n.y} r="6" fill="#08131f" stroke={COLOR.xy} strokeWidth="1.5" className={hp("A")} onMouseDown={(e) => e.stopPropagation()} />
            <circle cx={bP.x - n.x} cy={bP.y - n.y} r="6" fill="#08131f" stroke={COLOR.xy} strokeWidth="1.5" className={hp("B")} onMouseDown={(e) => e.stopPropagation()} />
          </>
        );
      })()}

      {n.kind === "print" && (() => {
        const h = 32;
        const pts = poly(6, h * 1.1, 0);
        const iP = port(n, "in");
        return (
          <>
            <polygon points={pts} fill="#0d1626" stroke={isSel ? "#fff" : COLOR.op} strokeWidth={isSel ? 2 : 1.25}
              onMouseDown={(e) => onStartDrag(n.id, e)} />
            <text textAnchor="middle" dy="-0.15em" className="mc-label-sm" fill={COLOR.op}>PRINT</text>
            {pv && <text textAnchor="middle" dy="1.1em" className="mc-label" fill={COLOR[pv.valueType]}>{fmt(pv)}</text>}
            <circle cx={iP.x - n.x} cy={iP.y - n.y} r="6" fill="#08131f" stroke={COLOR.op} strokeWidth="1.5" className={hp("in")} onMouseDown={(e) => e.stopPropagation()} />
          </>
        );
      })()}

      {/* ---- hardware primitives (ISA v3) ---- */}
      {n.kind === "gate" && (() => {
        const h = 22;
        const pts = n.op === "not" ? poly(3, h * 1.3) : poly(6, h);
        const iP = port(n, "in"), aP = port(n, "A"), bP = port(n, "B"), oP = port(n, "out");
        return (
          <>
            <polygon points={pts} fill="#0d1626" stroke={isSel ? "#fff" : COLOR.gate} strokeWidth={isSel ? 2 : 1.25}
              onMouseDown={(e) => onStartDrag(n.id, e)}
              onDoubleClick={() => onEdit(n.id)} />
            <text textAnchor="middle" dy="0.35em" className="mc-label-sm" fill={COLOR.gate}>{(n.op ?? "and").toUpperCase()}</text>
            {pv && (
              <g transform={`translate(${h + 16}, 0)`}>
                <circle r="12" fill={pv.value === 1 ? COLOR.gate : "#1a2433"} stroke={COLOR.gate} strokeWidth="1" className="mc-produced" />
                <text textAnchor="middle" dy="0.35em" className="mc-label" fill={pv.value === 1 ? "#08131f" : COLOR.gate}>{fmt(pv)}</text>
              </g>
            )}
            {n.op === "not"
              ? <circle cx={iP.x - n.x} cy={iP.y - n.y} r="6" fill="#08131f" stroke={COLOR.gate} strokeWidth="1.5" className={hp("in")} onMouseDown={(e) => e.stopPropagation()} />
              : <>
                <circle cx={aP.x - n.x} cy={aP.y - n.y} r="6" fill="#08131f" stroke={COLOR.gate} strokeWidth="1.5" className={hp("A")} onMouseDown={(e) => e.stopPropagation()} />
                <circle cx={bP.x - n.x} cy={bP.y - n.y} r="6" fill="#08131f" stroke={COLOR.gate} strokeWidth="1.5" className={hp("B")} onMouseDown={(e) => e.stopPropagation()} />
              </>}
            <circle cx={oP.x - n.x} cy={oP.y - n.y} r="6" fill="#08131f" stroke={COLOR.gate} strokeWidth="1.5" className="mc-port" onMouseDown={(e) => onStartConn(n.id, e)} />
          </>
        );
      })()}

      {(n.kind === "dff" || n.kind === "reg") && (() => {
        const w = 84, h = 48;
        const aP = port(n, "A"), bP = port(n, "B"), qP = port(n, "Q"), nqP = port(n, "nQ");
        const shown = ffValue ?? n.value;
        return (
          <>
            <rect x={-w / 2} y={-h / 2} width={w} height={h} rx="2" fill="#0d1626" stroke={isSel ? "#fff" : stroke} strokeWidth={isSel ? 2 : 1.25}
              onMouseDown={(e) => onStartDrag(n.id, e)}
              onDoubleClick={() => onEdit(n.id)} />
            <text textAnchor="middle" dy="-0.15em" className="mc-label-sm" fill={stroke}>{n.kind === "dff" ? "DFF" : `REG${n.width ?? 1}`}</text>
            <text textAnchor="middle" dy="1.05em" className="mc-label" fill={stroke}>{shown !== undefined ? fmt(shown) : "?"}</text>
            <text x={-w / 2 + 5} y={-2} className="mc-label-sm" fill={stroke} opacity="0.7">{n.kind === "dff" ? "D" : "data"}</text>
            <text x={-w / 2 + 5} y={h / 2 - 4} className="mc-label-sm" fill={stroke} opacity="0.7">{n.kind === "dff" ? "clk" : "load"}</text>
            <circle cx={aP.x - n.x} cy={aP.y - n.y} r="6" fill="#08131f" stroke={stroke} strokeWidth="1.5" className={hp("A")} onMouseDown={(e) => e.stopPropagation()} />
            <circle cx={bP.x - n.x} cy={bP.y - n.y} r="6" fill="#08131f" stroke={stroke} strokeWidth="1.5" className={hp("B")} onMouseDown={(e) => e.stopPropagation()} />
            <circle cx={qP.x - n.x} cy={qP.y - n.y} r="6" fill="#08131f" stroke={stroke} strokeWidth="1.5" className="mc-port" onMouseDown={(e) => onStartConn(n.id, e, "Q")} />
            {n.kind === "dff" && (
              <circle cx={nqP.x - n.x} cy={nqP.y - n.y} r="6" fill="#08131f" stroke={stroke} strokeWidth="1.5" className="mc-port" onMouseDown={(e) => onStartConn(n.id, e, "nQ")} />
            )}
          </>
        );
      })()}

      {n.kind === "mux" && (() => {
        const pts = "-28,-26 28,-12 28,12 -28,26";
        const iP = port(n, "in"), aP = port(n, "A"), bP = port(n, "B"), oP = port(n, "out");
        return (
          <>
            <polygon points={pts} fill="#0d1626" stroke={isSel ? "#fff" : COLOR.mux} strokeWidth={isSel ? 2 : 1.25}
              onMouseDown={(e) => onStartDrag(n.id, e)}
              onDoubleClick={() => onEdit(n.id)} />
            <text textAnchor="middle" dy="0.35em" className="mc-label-sm" fill={COLOR.mux}>MUX</text>
            {pv && (
              <g transform={`translate(46, 0)`}>
                <circle r={dia(pv) / 2} fill={COLOR[pv.valueType]} stroke={COLOR[pv.valueType]} strokeWidth="1" opacity="0.95" className="mc-produced" />
                <text textAnchor="middle" dy="0.35em" className="mc-label" fill="#08131f">{fmt(pv)}</text>
              </g>
            )}
            <circle cx={iP.x - n.x} cy={iP.y - n.y} r="6" fill="#08131f" stroke={COLOR.mux} strokeWidth="1.5" className={hp("in")} onMouseDown={(e) => e.stopPropagation()} />
            <circle cx={aP.x - n.x} cy={aP.y - n.y} r="6" fill="#08131f" stroke={COLOR.mux} strokeWidth="1.5" className={hp("A")} onMouseDown={(e) => e.stopPropagation()} />
            <circle cx={bP.x - n.x} cy={bP.y - n.y} r="6" fill="#08131f" stroke={COLOR.mux} strokeWidth="1.5" className={hp("B")} onMouseDown={(e) => e.stopPropagation()} />
            <circle cx={oP.x - n.x} cy={oP.y - n.y} r="6" fill="#08131f" stroke={COLOR.mux} strokeWidth="1.5" className="mc-port" onMouseDown={(e) => onStartConn(n.id, e)} />
          </>
        );
      })()}

      {n.kind === "demux" && (() => {
        const pts = "-28,-12 28,-26 28,26 -28,12";
        const iP = port(n, "in"), aP = port(n, "A"), y0 = port(n, "Y0"), y1 = port(n, "Y1");
        return (
          <>
            <polygon points={pts} fill="#0d1626" stroke={isSel ? "#fff" : COLOR.demux} strokeWidth={isSel ? 2 : 1.25}
              onMouseDown={(e) => onStartDrag(n.id, e)}
              onDoubleClick={() => onEdit(n.id)} />
            <text textAnchor="middle" dy="0.35em" className="mc-label-sm" fill={COLOR.demux}>DEMUX</text>
            <circle cx={iP.x - n.x} cy={iP.y - n.y} r="6" fill="#08131f" stroke={COLOR.demux} strokeWidth="1.5" className={hp("in")} onMouseDown={(e) => e.stopPropagation()} />
            <circle cx={aP.x - n.x} cy={aP.y - n.y} r="6" fill="#08131f" stroke={COLOR.demux} strokeWidth="1.5" className={hp("A")} onMouseDown={(e) => e.stopPropagation()} />
            <circle cx={y0.x - n.x} cy={y0.y - n.y} r="6" fill="#08131f" stroke={COLOR.demux} strokeWidth="1.5" className="mc-port" onMouseDown={(e) => onStartConn(n.id, e, "Y0")} />
            <circle cx={y1.x - n.x} cy={y1.y - n.y} r="6" fill="#08131f" stroke={COLOR.demux} strokeWidth="1.5" className="mc-port" onMouseDown={(e) => onStartConn(n.id, e, "Y1")} />
          </>
        );
      })()}

      {n.kind === "split" && (() => {
        const w = (isBusWidth(n.width) ? n.width : 1);
        const iP = port(n, "in");
        const h = Math.max(48, w * 12 + 12);
        return (
          <>
            <rect x={-26} y={-h / 2} width={52} height={h} rx="2" fill="#0d1626" stroke={isSel ? "#fff" : COLOR.split} strokeWidth={isSel ? 2 : 1.25}
              onMouseDown={(e) => onStartDrag(n.id, e)}
              onDoubleClick={() => onEdit(n.id)} />
            <text textAnchor="middle" dy="-0.1em" className="mc-label-sm" fill={COLOR.split}>SPLIT</text>
            <text textAnchor="middle" dy="1em" className="mc-label" fill={COLOR.split}>{`×${w}`}</text>
            <circle cx={iP.x - n.x} cy={iP.y - n.y} r="6" fill="#08131f" stroke={COLOR.split} strokeWidth="1.5" className={hp("in")} onMouseDown={(e) => e.stopPropagation()} />
            {Array.from({ length: w }, (_, i) => {
              const pp = port(n, `b${i}`);
              return <circle key={i} cx={pp.x - n.x} cy={pp.y - n.y} r="4.5" fill="#08131f" stroke={COLOR.split} strokeWidth="1.25"
                className="mc-port" onMouseDown={(e) => onStartConn(n.id, e, `b${i}`)} />;
            })}
          </>
        );
      })()}

      {n.kind === "join" && (() => {
        const iP = port(n, "A"), bP = port(n, "B"), oP = port(n, "out");
        return (
          <>
            <rect x={-30} y={-26} width={60} height={52} rx="2" fill="#0d1626" stroke={isSel ? "#fff" : COLOR.join} strokeWidth={isSel ? 2 : 1.25}
              onMouseDown={(e) => onStartDrag(n.id, e)}
              onDoubleClick={() => onEdit(n.id)} />
            <text textAnchor="middle" dy="-0.1em" className="mc-label-sm" fill={COLOR.join}>JOIN</text>
            <text textAnchor="middle" dy="1em" className="mc-label" fill={COLOR.join}>{pv ? fmt(pv) : "⨝"}</text>
            <circle cx={iP.x - n.x} cy={iP.y - n.y} r="6" fill="#08131f" stroke={COLOR.join} strokeWidth="1.5" className={hp("A")} onMouseDown={(e) => e.stopPropagation()} />
            <circle cx={bP.x - n.x} cy={bP.y - n.y} r="6" fill="#08131f" stroke={COLOR.join} strokeWidth="1.5" className={hp("B")} onMouseDown={(e) => e.stopPropagation()} />
            <circle cx={oP.x - n.x} cy={oP.y - n.y} r="6" fill="#08131f" stroke={COLOR.join} strokeWidth="1.5" className="mc-port" onMouseDown={(e) => onStartConn(n.id, e)} />
          </>
        );
      })()}

      {n.kind === "slice" && (() => {
        const iP = port(n, "in"), oP = port(n, "out");
        const hi = (n.index ?? 0) + (n.width ?? 1) - 1;
        return (
          <>
            <rect x={-30} y={-22} width={60} height={44} rx="2" fill="#0d1626" stroke={isSel ? "#fff" : COLOR.slice} strokeWidth={isSel ? 2 : 1.25}
              onMouseDown={(e) => onStartDrag(n.id, e)}
              onDoubleClick={() => onEdit(n.id)} />
            <text textAnchor="middle" dy="-0.1em" className="mc-label-sm" fill={COLOR.slice}>TAP</text>
            <text textAnchor="middle" dy="1em" className="mc-label" fill={COLOR.slice}>{`[${n.index ?? 0}:${hi}]`}</text>
            <circle cx={iP.x - n.x} cy={iP.y - n.y} r="6" fill="#08131f" stroke={COLOR.slice} strokeWidth="1.5" className={hp("in")} onMouseDown={(e) => e.stopPropagation()} />
            <circle cx={oP.x - n.x} cy={oP.y - n.y} r="6" fill="#08131f" stroke={COLOR.slice} strokeWidth="1.5" className="mc-port" onMouseDown={(e) => onStartConn(n.id, e)} />
          </>
        );
      })()}

      {n.kind === "pin" && (() => {
        const iP = port(n, "in"), oP = port(n, "out");
        return (
          <>
            <rect x={-26} y={-14} width={52} height={28} rx="2" fill="#0d1626" stroke={isSel ? "#fff" : COLOR.pin} strokeWidth={isSel ? 2 : 1.25}
              strokeDasharray={n.dir === "out" ? "5 3" : undefined}
              onMouseDown={(e) => onStartDrag(n.id, e)}
              onDoubleClick={() => onEdit(n.id)} />
            <text textAnchor="middle" dy="0.35em" className="mc-label-sm" fill={COLOR.pin}>{(n.name ?? "?").slice(0, 7)}</text>
            <circle cx={iP.x - n.x} cy={iP.y - n.y} r="6" fill="#08131f" stroke={COLOR.pin} strokeWidth="1.5" className={hp("in")} onMouseDown={(e) => e.stopPropagation()} />
            <circle cx={oP.x - n.x} cy={oP.y - n.y} r="6" fill="#08131f" stroke={COLOR.pin} strokeWidth="1.5" className="mc-port" onMouseDown={(e) => onStartConn(n.id, e)} />
          </>
        );
      })()}

      {n.kind === "comp" && (() => {
        const def = compDef;
        const inPins = (def?.nodes ?? []).filter((m) => m.kind === "pin" && m.dir === "in");
        const outPins = (def?.nodes ?? []).filter((m) => m.kind === "pin" && m.dir === "out");
        const rows = Math.max(inPins.length, outPins.length, 1);
        const h = Math.max(56, rows * 22 + 16);
        const w = 108;
        const pinPos = (i: number, count: number, side: -1 | 1) => ({
          x: side * (w / 2),
          y: (i - (count - 1) / 2) * 22,
        });
        return (
          <>
            <rect x={-w / 2} y={-h / 2} width={w} height={h} rx="3" fill="#0d1626" stroke={isSel ? "#fff" : COLOR.comp} strokeWidth={isSel ? 2 : 1.5}
              onMouseDown={(e) => onStartDrag(n.id, e)}
              onDoubleClick={() => onEdit(n.id)} />
            <text textAnchor="middle" dy="-0.1em" className="mc-label-sm" fill={COLOR.comp}>{(def?.name ?? n.ref ?? "?").slice(0, 12)}</text>
            <text textAnchor="middle" dy="1em" className="mc-label" fill={COLOR.comp} opacity="0.7">chip</text>
            {inPins.map((m, i) => {
              const pp = pinPos(i, inPins.length, -1);
              return <circle key={m.id} cx={pp.x} cy={pp.y} r="5.5" fill="#08131f" stroke={COLOR.pin} strokeWidth="1.25"
                className={hp(m.name ?? "")}
                onMouseDown={(e) => e.stopPropagation()} />;
            })}
            {outPins.map((m, i) => {
              const pp = pinPos(i, outPins.length, 1);
              const boundaryValue = compOutputs?.find((o) => o.pinId === m.id)?.value ??
                (outPins.length === 1 ? pv : undefined);
              return (
                <Fragment key={m.id}>
                  <circle cx={pp.x} cy={pp.y} r="5.5" fill="#08131f" stroke={COLOR.pin} strokeWidth="1.25"
                    className="mc-port" onMouseDown={(e) => onStartConn(n.id, e, m.name ?? "")} />
                  {boundaryValue && (
                    <>
                      <line x1={w / 2} y1={pp.y} x2={w / 2 + 12 + i * 28} y2={pp.y}
                        stroke={COLOR[boundaryValue.valueType]} strokeWidth="1.25" className="mc-boundary-link" />
                      <g transform={`translate(${w / 2 + 24 + i * 28},${pp.y})`}>
                        <circle r="12" fill={COLOR[boundaryValue.valueType]} stroke={COLOR[boundaryValue.valueType]} strokeWidth="1" className="mc-produced" />
                        <text textAnchor="middle" dy="0.35em" className="mc-label" fill="#08131f">{fmt(boundaryValue)}</text>
                      </g>
                    </>
                  )}
                </Fragment>
              );
            })}
          </>
        );
      })()}
    </g>
  );
}

// Values are immutable records, but a tick can allocate an equivalent value
// again. Compare them by content so an unchanged bubble is not a reason to
// rebuild the node's SVG subtree.
export function sameValue(a?: Value, b?: Value): boolean {
  if (a === b) return true;
  if (!a || !b || a.valueType !== b.valueType) return false;
  if (a.valueType === "list") {
    const ai = a.items ?? [];
    const bi = b.items ?? [];
    return ai.length === bi.length && ai.every((v, i) => sameValue(v, bi[i]));
  }
  return Object.is(a.value, b.value);
}

const sameXY = (a?: { x: number; y: number } | null, b?: { x: number; y: number } | null) =>
  a === b || (!!a && !!b && a.x === b.x && a.y === b.y);

const sameCompOutputs = (
  a?: readonly { pinId: string; value: Value }[],
  b?: readonly { pinId: string; value: Value }[],
): boolean => {
  if (a === b) return true;
  if (!a || !b || a.length !== b.length) return false;
  return a.every((out, i) => {
    const other = b[i];
    return !!other && out.pinId === other.pinId && sameValue(out.value, other.value);
  });
};

// The canvas can contain thousands of nodes. Memoization keeps snapshot
// publication from rebuilding every node's SVG subtree when its own props
// have not changed.
export function nodeSvgPropsEqual(a: NodeSvgProps, b: NodeSvgProps): boolean {
  return a.n === b.n &&
    a.isSel === b.isSel &&
    a.isAct === b.isAct &&
    sameValue(a.pv, b.pv) &&
    sameValue(a.readValue, b.readValue) &&
    sameValue(a.displayValue, b.displayValue) &&
    sameXY(a.xyValue, b.xyValue) &&
    sameValue(a.ffValue, b.ffValue) &&
    sameCompOutputs(a.compOutputs, b.compOutputs) &&
    a.inputText === b.inputText &&
    a.inputHot === b.inputHot &&
    a.compDef === b.compDef &&
    a.hotPort === b.hotPort &&
    a.onStartDrag === b.onStartDrag &&
    a.onStartConn === b.onStartConn &&
    a.onEdit === b.onEdit;
}

export const NodeSvg = memo(NodeSvgImpl, nodeSvgPropsEqual);
NodeSvg.displayName = "NodeSvg";

function opLabel(op?: string): string {
  if (op === "add") return "+";
  if (op === "sub") return "−";
  if (op === "multiply") return "×";
  if (op === "divide") return "÷";
  if (op === "lt") return "<";
  if (op === "gt") return ">";
  if (op === "eq") return "=";
  if (op === "neq") return "≠";
  return "?";
}
