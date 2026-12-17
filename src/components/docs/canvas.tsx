"use client";

// NodeCanvas: a faithful, read-only replica of the machine's editor canvas
// (src/shape-computer/Machine.tsx). Same shapes, same colors, same port
// geometry, same wire curves. The docs use it for every diagram, and the
// interactive Runner renders its live ticks through it, so what a reader
// sees here is exactly what the machine draws.

import { useEffect, useMemo, useState } from "react";
import { COLOR, dia, fmt, path, pathMid, poly, port, star, diamond } from "@/shape-computer/evaluator";
import { inputsOf, isBusWidth, parseChannel } from "@/shape-computer/isa";
import type { ComponentDef } from "@/shape-computer/graph";
import type { Connection, Node, Value } from "@/shape-computer/types";

const FILL = "#0d1626";
const DARK = "#08131f";
const GRID = "#1a2433";

const LABEL = { fontSize: 11, fontWeight: 600 } as const;
const LABEL_SM = { fontSize: 8, fontWeight: 700, letterSpacing: "0.15em" } as const;

// effective value of a node for rendering: what the machine would draw
// (produced value of this tick wins, else the node's own constant)
const eff = (n: Node, produced?: Record<string, Value>): Value | undefined =>
  produced?.[n.id] ?? n.value;

const opLabel = (op?: string): string => {
  if (op === "add") return "+";
  if (op === "sub") return "−";
  if (op === "multiply") return "×";
  if (op === "divide") return "÷";
  if (op === "lt") return "<";
  if (op === "gt") return ">";
  if (op === "eq") return "=";
  if (op === "neq") return "≠";
  return "?";
};

// stroke color per kind (mirrors Machine.tsx)
const strokeOf = (n: Node): string =>
  n.kind === "value"
    ? (n.value ? COLOR[n.value.valueType] : COLOR.op)
    : n.kind === "read" ? COLOR.read
    : n.kind === "write" ? COLOR.write
    : n.kind === "load" ? COLOR.load
    : n.kind === "store" ? COLOR.store
    : n.kind === "file" ? COLOR.file
    : n.kind === "in" ? COLOR.in
    : n.kind === "if" ? COLOR.if
    : n.kind === "label" ? COLOR.label
    : n.kind === "jump" ? COLOR.jump
    : n.kind === "jumpif" ? COLOR.jumpif
    : n.kind === "display" ? COLOR.display
    : n.kind === "xy" ? COLOR.xy
    : n.kind === "gfx" ? COLOR.gfx
    : n.kind === "gate" ? COLOR.gate
    : n.kind === "dff" ? COLOR.dff
    : n.kind === "reg" ? COLOR.reg
    : n.kind === "mux" ? COLOR.mux
    : n.kind === "demux" ? COLOR.demux
    : n.kind === "split" ? COLOR.split
    : n.kind === "join" ? COLOR.join
    : n.kind === "slice" ? COLOR.slice
    : n.kind === "pin" ? COLOR.pin
    : n.kind === "comp" ? COLOR.comp
    : COLOR.op;

// port geometry with render-time values (value circles resize with data)
const portOf = (n: Node, p: "A" | "B" | "C" | "in" | "out" | string, v?: Value, defs?: ComponentDef[]): { x: number; y: number } => {
  if (n.kind === "value" || n.kind === "read") {
    const r = dia(v ?? n.value) / 2;
    return p === "out" ? { x: n.x + r, y: n.y } : { x: n.x, y: n.y };
  }
  if (n.kind === "in") {
    return p === "out" ? { x: n.x + 20, y: n.y } : { x: n.x, y: n.y };
  }
  if (n.kind === "operator") {
    if (p === "A") return { x: n.x, y: n.y - 28 };
    if (p === "B") return { x: n.x, y: n.y + 28 };
    return { x: n.x + 28, y: n.y };
  }
  if (n.kind === "if") {
    if (p === "in") return { x: n.x - 32, y: n.y };
    if (p === "A") return { x: n.x, y: n.y - 32 };
    if (p === "B") return { x: n.x, y: n.y + 32 };
    return { x: n.x + 32, y: n.y };
  }
  if (n.kind === "xy") {
    if (p === "A") return { x: n.x, y: n.y - 28 };
    if (p === "B") return { x: n.x, y: n.y + 28 };
    return { x: n.x, y: n.y };
  }
  if (n.kind === "load") {
    if (p === "A") return { x: n.x - 32, y: n.y };
    return { x: n.x + 32, y: n.y };
  }
  if (n.kind === "store") {
    if (p === "A") return { x: n.x, y: n.y - 32 };
    if (p === "B") return { x: n.x, y: n.y + 32 };
    return { x: n.x, y: n.y };
  }
  if (n.kind === "file") {
    if (p === "A") return { x: n.x - 36, y: n.y };
    if (p === "B") return { x: n.x, y: n.y - 36 };
    return { x: n.x + 36, y: n.y };
  }
  if (n.kind === "label") {
    return p === "out" ? { x: n.x + 38, y: n.y } : { x: n.x, y: n.y };
  }
  if (n.kind === "jump") {
    if (p === "in") return { x: n.x - 38, y: n.y };
    if (p === "A") return { x: n.x, y: n.y - 24 };
    return { x: n.x, y: n.y };
  }
  if (n.kind === "jumpif") {
    if (p === "in") return { x: n.x - 32, y: n.y };
    if (p === "A") return { x: n.x, y: n.y - 32 };
    if (p === "B") return { x: n.x, y: n.y + 32 };
    return { x: n.x, y: n.y };
  }
  if (n.kind === "gfx") {
    const h = 34;
    if (p === "A") return { x: n.x, y: n.y - h };
    if (p === "B") return { x: n.x, y: n.y + h };
    if (p === "C") return { x: n.x - h, y: n.y - h * 0.66 };
    if (p === "in") return { x: n.x - h, y: n.y + h * 0.66 };
    return { x: n.x + h, y: n.y };
  }
  // ---- hardware primitives (ISA v3), same geometry as the machine ----
  if (n.kind === "gate") {
    const h = 24;
    if (n.op === "not") return p === "in" ? { x: n.x - h, y: n.y } : { x: n.x + h, y: n.y };
    if (p === "A") return { x: n.x, y: n.y - h };
    if (p === "B") return { x: n.x, y: n.y + h };
    return { x: n.x + h, y: n.y };
  }
  if (n.kind === "dff" || n.kind === "reg") {
    const w = 40;
    if (p === "A") return { x: n.x - w, y: n.y - 12 };
    if (p === "B") return { x: n.x - w, y: n.y + 12 };
    if (p === "nQ") return { x: n.x + w, y: n.y + 12 };
    return { x: n.x + w, y: n.y - 12 };
  }
  if (n.kind === "mux") {
    const h = 28;
    if (p === "in") return { x: n.x - h, y: n.y };
    if (p === "A") return { x: n.x, y: n.y - h };
    if (p === "B") return { x: n.x, y: n.y + h };
    return { x: n.x + h, y: n.y };
  }
  if (n.kind === "demux") {
    const h = 28;
    if (p === "in") return { x: n.x - h, y: n.y };
    if (p === "A") return { x: n.x, y: n.y - h };
    if (p === "Y1") return { x: n.x + h, y: n.y + 14 };
    return { x: n.x + h, y: n.y - 14 };
  }
  if (n.kind === "split") {
    if (p === "in") return { x: n.x - 32, y: n.y };
    const w = isBusWidth(n.width) ? n.width : 1;
    const i = /^b\d+$/.test(p) ? Number(p.slice(1)) : 0;
    return { x: n.x + 32, y: n.y + (i - (w - 1) / 2) * 12 };
  }
  if (n.kind === "join") {
    if (p === "A") return { x: n.x - 28, y: n.y - 14 };
    if (p === "B") return { x: n.x - 28, y: n.y + 14 };
    return { x: n.x + 36, y: n.y };
  }
  if (n.kind === "slice") {
    return p === "in" ? { x: n.x - 32, y: n.y } : { x: n.x + 32, y: n.y };
  }
  if (n.kind === "pin") {
    return p === "in" ? { x: n.x - 28, y: n.y } : { x: n.x + 28, y: n.y };
  }
  if (n.kind === "comp") {
    const def = defs?.find((d) => d.id === n.ref);
    const ins = (def?.nodes ?? []).filter((m) => m.kind === "pin" && m.dir === "in");
    const outs = (def?.nodes ?? []).filter((m) => m.kind === "pin" && m.dir === "out");
    const on = p === "in" ? ins : outs;
    const i = Math.max(0, on.findIndex((m) => m.name === p));
    return {
      x: n.x + (p === "in" ? -54 : 54),
      y: n.y + (i - (Math.max(on.length, 1) - 1) / 2) * 22,
    };
  }
  // print / write / display
  if (p === "in") return { x: n.x - 32, y: n.y };
  return { x: n.x, y: n.y };
};

// bounding box of the whole diagram, padded for bubbles and labels
export function viewBoxFor(nodes: Node[], produced?: Record<string, Value>): string {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  const grow = (x: number, y: number) => {
    minX = Math.min(minX, x); minY = Math.min(minY, y);
    maxX = Math.max(maxX, x); maxY = Math.max(maxY, y);
  };
  for (const n of nodes) {
    const v = eff(n, produced);
    const r = dia(v) / 2;
    const kinds = {
      big: n.kind === "value" || n.kind === "read",
      square: n.kind === "store" || n.kind === "xy",
      wide: n.kind === "label" || n.kind === "jump" || n.kind === "load" ||
        n.kind === "display" || n.kind === "file" || n.kind === "print" ||
        n.kind === "write" || n.kind === "gfx" || n.kind === "operator" ||
        n.kind === "if" || n.kind === "jumpif",
    };
    if (kinds.big) { grow(n.x - r, n.y - r); grow(n.x + r + 8, n.y + r); }
    else if (n.kind === "in") { grow(n.x - 22, n.y - 22); grow(n.x + 30, n.y + 22); }
    else if (kinds.square) { grow(n.x - 34, n.y - 34); grow(n.x + 34, n.y + 34); }
    else if (n.kind === "file") { grow(n.x - 42, n.y - 40); grow(n.x + 42, n.y + 40); }
    else if (n.kind === "label") { grow(n.x - 44, n.y - 30); grow(n.x + 42, n.y + 16); }
    else if (n.kind === "jump") { grow(n.x - 40, n.y - 26); grow(n.x + 40, n.y + 18); }
    else if (n.kind === "gfx") { grow(n.x - 36, n.y - 36); grow(n.x + 36, n.y + 36); }
    else if (n.kind === "gate") { grow(n.x - 32, n.y - 32); grow(n.x + 32, n.y + 32); }
    else if (n.kind === "dff" || n.kind === "reg") { grow(n.x - 48, n.y - 34); grow(n.x + 48, n.y + 34); }
    else if (n.kind === "mux" || n.kind === "demux") { grow(n.x - 40, n.y - 36); grow(n.x + 40, n.y + 36); }
    else if (n.kind === "split") {
      const bw = isBusWidth(n.width) ? n.width : 1;
      const half = Math.max(48, bw * 12 + 12) / 2;
      grow(n.x - 38, n.y - half - 6); grow(n.x + 38, n.y + half + 6);
    }
    else if (n.kind === "join") { grow(n.x - 38, n.y - 34); grow(n.x + 42, n.y + 34); }
    else if (n.kind === "slice" || n.kind === "pin") { grow(n.x - 36, n.y - 26); grow(n.x + 36, n.y + 26); }
    else if (n.kind === "comp") { grow(n.x - 58, n.y - 70); grow(n.x + 58, n.y + 70); }
    else { grow(n.x - 46, n.y - 40); grow(n.x + 46, n.y + 40); }
    // compute nodes may grow a produced bubble to the right
    if (n.kind === "operator" || n.kind === "if" || n.kind === "gate" || n.kind === "mux" || n.kind === "join") {
      const h = n.kind === "operator" ? 28 : n.kind === "gate" ? 24 : n.kind === "join" ? 36 : n.kind === "mux" ? 46 : 32;
      if (produced?.[n.id]) grow(n.x + h + 18 + dia(produced[n.id]) / 2 + 4, n.y);
    }
  }
  if (!nodes.length) return "0 0 400 200";
  return `${Math.round(minX - 30)} ${Math.round(minY - 34)} ${Math.round(maxX - minX + 148)} ${Math.round(maxY - minY + 62)}`;
}

export type RegionBox = {
  x: number; y: number; w: number; h: number;
  label: string; color: string; active?: boolean;
};

export type NodeCanvasProps = {
  uid: string;
  nodes: Node[];
  conns: Connection[];
  defs?: ComponentDef[];             // chip definitions (comp pin names)
  activeNodes?: Set<string>;
  activeConns?: Set<string>;
  produced?: Record<string, Value>;
  displays?: Record<string, Value>;
  xyPos?: { x: number; y: number } | null;
  hotPorts?: Set<string>;
  portLabels?: boolean;
  regions?: RegionBox[];
  entryLabel?: string;
  maxWidth?: number;
  className?: string;
};

export function NodeCanvas({
  uid, nodes, conns, defs, activeNodes, activeConns, produced,
  displays, xyPos, hotPorts, portLabels, regions, entryLabel,
  maxWidth, className,
}: NodeCanvasProps) {
  const nodeById = useMemo(() => new Map(nodes.map((n) => [n.id, n])), [nodes]);
  const vb = useMemo(() => viewBoxFor(nodes, produced), [nodes, produced]);
  const gid = `pd-grid-${uid}`;
  const mk = `pd-arr-${uid}`;
  const mka = `pd-arr-a-${uid}`;

  const isHot = (n: Node, p: string) => hotPorts?.has(`${n.id}:${p}`) ?? false;

  const portCircle = (n: Node, p: string, color: string, key?: string) => {
    // portOf returns absolute coords; this circle renders inside the node's
    // translated group, so subtract the node origin (mirrors Machine.tsx)
    const pos = portOf(n, p, eff(n, produced), defs);
    const lx = pos.x - n.x;
    const ly = pos.y - n.y;
    const hot = p !== "out" && isHot(n, p);
    return (
      <g key={key ?? p}>
        <circle cx={lx} cy={ly} r={hot ? 7.5 : 6} fill={DARK} stroke={hot ? "#ffffff" : color} strokeWidth={1.5} />
        {portLabels && (
          <text x={lx + (p === "out" ? 10 : p === "A" ? 0 : p === "B" ? 0 : -11)}
            y={ly + (p === "A" ? -9 : p === "B" ? 15 : 3)}
            textAnchor="middle" fontSize={6.5} fill={color} opacity={0.85}>
            {p === "out" ? "out" : p}
          </text>
        )}
      </g>
    );
  };

  const renderNode = (n: Node) => {
    const v = eff(n, produced);
    const pv = produced?.[n.id];
    const stroke = strokeOf(n);
    const act = activeNodes?.has(n.id) ?? false;
    const halo = act ? <circle r={40} fill="none" stroke={stroke} strokeWidth="0.6" opacity="0.5" className="pd-halo" /> : null;

    const body = (() => {
      switch (n.kind) {
        case "value": {
          const r = dia(v ?? n.value) / 2;
          return (
            <>
              {halo}
              <circle r={r} fill={stroke} stroke={stroke} strokeWidth="1" opacity="0.95" />
              <text textAnchor="middle" dy="0.35em" style={LABEL} fill={DARK}>{fmt(v ?? n.value)}</text>
              {portCircle(n, "out", stroke)}
            </>
          );
        }
        case "read": {
          const cv = v ?? n.value;
          const r = dia(cv) / 2;
          return (
            <>
              {halo}
              <circle r={r} fill={stroke} stroke={stroke} strokeWidth="1" opacity="0.95" />
              <text textAnchor="middle" dy="-0.1em" style={LABEL_SM} fill={DARK}>{n.name ?? "_"}</text>
              <text textAnchor="middle" dy="1em" style={LABEL} fill={DARK}>{fmt(cv)}</text>
              {portCircle(n, "out", stroke)}
            </>
          );
        }
        case "in": {
          const hot = act;
          const ch = parseChannel(n.name ?? "");
          const tfill = hot ? DARK : stroke;
          return (
            <>
              {halo}
              <circle r={20} fill={hot ? stroke : FILL} stroke={stroke} strokeWidth={1.5} opacity={hot ? 0.95 : 0.6} />
              {ch ? (
                <>
                  <text textAnchor="middle" dy="-0.85em" style={LABEL_SM} fill={tfill}>{ch.dev}</text>
                  <text textAnchor="middle" dy="0.3em" style={LABEL_SM} fill={tfill}>{ch.ch}</text>
                </>
              ) : (
                <text textAnchor="middle" dy="-0.1em" style={LABEL_SM} fill={tfill}>{(n.name ?? "?").slice(0, 10)}</text>
              )}
              <text textAnchor="middle" dy="1.05em" style={LABEL} fill={tfill}>{hot ? "1" : "0"}</text>
              {portCircle(n, "out", stroke)}
            </>
          );
        }
        case "label": {
          return (
            <>
              {halo}
              <rect x={-42} y={-14} width={84} height={28} rx="2" fill={FILL} stroke={stroke} strokeWidth="1.25" />
              <text textAnchor="middle" dy="0.35em" style={LABEL_SM} fill={stroke}>⚑ {n.name ?? "?"}</text>
              {entryLabel === n.name && (
                <text textAnchor="middle" y={-22} style={LABEL_SM} fill={stroke}>entry</text>
              )}
              {portCircle(n, "out", stroke)}
            </>
          );
        }
        case "jump": {
          return (
            <>
              {halo}
              <rect x={-38} y={-16} width={76} height={32} rx="1" fill={FILL} stroke={stroke} strokeWidth="1.25" />
              <text textAnchor="middle" dy="-0.15em" style={LABEL_SM} fill={stroke}>JUMP</text>
              <text textAnchor="middle" dy="1em" style={LABEL} fill={stroke}>↪</text>
              {portCircle(n, "in", stroke)}
              {portCircle(n, "A", stroke)}
            </>
          );
        }
        case "jumpif": {
          return (
            <>
              {halo}
              <polygon points={diamond(32)} fill={FILL} stroke={stroke} strokeWidth="1.25" />
              <text textAnchor="middle" dy="0.35em" style={LABEL_SM} fill={stroke}>JIF</text>
              {portCircle(n, "in", stroke)}
              {portCircle(n, "A", stroke)}
              {portCircle(n, "B", stroke)}
            </>
          );
        }
        case "if": {
          return (
            <>
              {halo}
              <polygon points={diamond(32)} fill={FILL} stroke={stroke} strokeWidth="1.25" />
              <text textAnchor="middle" dy="0.35em" style={LABEL_SM} fill={stroke}>IF</text>
              {pv && (
                <g transform="translate(50, 0)" className="pd-produced">
                  <circle r={dia(pv) / 2} fill={COLOR[pv.valueType]} stroke={COLOR[pv.valueType]} />
                  <text textAnchor="middle" dy="0.35em" style={LABEL} fill={DARK}>{fmt(pv)}</text>
                </g>
              )}
              {portCircle(n, "in", stroke)}
              {portCircle(n, "A", stroke)}
              {portCircle(n, "B", stroke)}
              {portCircle(n, "out", stroke)}
            </>
          );
        }
        case "operator": {
          const h = 28;
          let pts = "";
          if (n.op === "add" || n.op === "sub") pts = poly(4, h);
          else if (n.op === "multiply") pts = poly(5, h);
          else if (n.op === "divide") pts = star(5, h * 1.15, h * 0.5);
          else pts = poly(3, h * 1.15);
          return (
            <>
              {halo}
              <polygon points={pts} fill={FILL} stroke={stroke} strokeWidth="1.25" />
              <text textAnchor="middle" dy="0.35em" style={LABEL} fill={stroke}>{opLabel(n.op)}</text>
              {pv && (
                <g transform={`translate(${h + 18}, 0)`} className="pd-produced">
                  <circle r={dia(pv) / 2} fill={COLOR[pv.valueType]} stroke={COLOR[pv.valueType]} />
                  <text textAnchor="middle" dy="0.35em" style={LABEL} fill={DARK}>{fmt(pv)}</text>
                </g>
              )}
              {portCircle(n, "A", stroke)}
              {portCircle(n, "B", stroke)}
              {portCircle(n, "out", stroke)}
            </>
          );
        }
        case "gfx": {
          const pts = poly(6, 34);
          return (
            <>
              {halo}
              <polygon points={pts} fill={FILL} stroke={stroke} strokeWidth="1.25" />
              <text textAnchor="middle" dy="0.35em" style={LABEL_SM} fill={stroke}>{(n.op ?? "").toUpperCase()}</text>
              {inputsOf(n).map((pp) => portCircle(n, pp.port as "A" | "B" | "C" | "in", stroke, pp.port))}
            </>
          );
        }
        // ---- hardware primitives (ISA v3): real gates, stateful parts,
        // typed buses and chip instances — drawn exactly like the machine
        case "gate": {
          const h = 22;
          const pts = n.op === "not" ? poly(3, h * 1.3) : poly(6, h);
          return (
            <>
              {halo}
              <polygon points={pts} fill={FILL} stroke={stroke} strokeWidth="1.25" />
              <text textAnchor="middle" dy="0.35em" style={LABEL_SM} fill={stroke}>{(n.op ?? "and").toUpperCase()}</text>
              {pv && (
                <g transform={`translate(${h + 16}, 0)`} className="pd-produced">
                  <circle r="12" fill={pv.value === 1 ? stroke : GRID} stroke={stroke} strokeWidth="1" />
                  <text textAnchor="middle" dy="0.35em" style={LABEL} fill={pv.value === 1 ? DARK : stroke}>{fmt(pv)}</text>
                </g>
              )}
              {(n.op === "not" ? ["in"] : ["A", "B"]).map((pp) => portCircle(n, pp, stroke))}
              {portCircle(n, "out", stroke)}
            </>
          );
        }
        case "dff":
        case "reg": {
          const w = 84, h = 48;
          return (
            <>
              {halo}
              <rect x={-w / 2} y={-h / 2} width={w} height={h} rx="2" fill={FILL} stroke={stroke} strokeWidth="1.25" />
              <text textAnchor="middle" dy="-0.15em" style={LABEL_SM} fill={stroke}>
                {n.kind === "dff" ? "DFF" : `REG${n.width ?? 1}`}
              </text>
              <text textAnchor="middle" dy="1.05em" style={LABEL} fill={stroke}>{pv ? fmt(pv) : (n.kind === "dff" ? "Q/nQ" : "bus")}</text>
              <text x={-w / 2 + 5} y={-2} style={LABEL_SM} fill={stroke} opacity="0.7">{n.kind === "dff" ? "D" : "data"}</text>
              <text x={-w / 2 + 5} y={h / 2 - 4} style={LABEL_SM} fill={stroke} opacity="0.7">{n.kind === "dff" ? "clk" : "load"}</text>
              {portCircle(n, "A", stroke)}
              {portCircle(n, "B", stroke)}
              {portCircle(n, "Q", stroke)}
              {n.kind === "dff" && portCircle(n, "nQ", stroke)}
            </>
          );
        }
        case "mux": {
          return (
            <>
              {halo}
              <polygon points="-28,-26 28,-12 28,12 -28,26" fill={FILL} stroke={stroke} strokeWidth="1.25" />
              <text textAnchor="middle" dy="0.35em" style={LABEL_SM} fill={stroke}>MUX</text>
              {pv && (
                <g transform="translate(46, 0)" className="pd-produced">
                  <circle r={dia(pv) / 2} fill={COLOR[pv.valueType]} stroke={COLOR[pv.valueType]} strokeWidth="1" />
                  <text textAnchor="middle" dy="0.35em" style={LABEL} fill={DARK}>{fmt(pv)}</text>
                </g>
              )}
              {["in", "A", "B", "out"].map((pp) => portCircle(n, pp, stroke))}
            </>
          );
        }
        case "demux": {
          return (
            <>
              {halo}
              <polygon points="-28,-12 28,-26 28,26 -28,12" fill={FILL} stroke={stroke} strokeWidth="1.25" />
              <text textAnchor="middle" dy="0.35em" style={LABEL_SM} fill={stroke}>DEMUX</text>
              {["in", "A", "Y0", "Y1"].map((pp) => portCircle(n, pp, stroke))}
            </>
          );
        }
        case "split": {
          const bw = isBusWidth(n.width) ? n.width : 1;
          const sh = Math.max(48, bw * 12 + 12);
          return (
            <>
              {halo}
              <rect x={-26} y={-sh / 2} width={52} height={sh} rx="2" fill={FILL} stroke={stroke} strokeWidth="1.25" />
              <text textAnchor="middle" dy="-0.1em" style={LABEL_SM} fill={stroke}>SPLIT</text>
              <text textAnchor="middle" dy="1em" style={LABEL} fill={stroke}>{`×${bw}`}</text>
              {portCircle(n, "in", stroke)}
              {Array.from({ length: bw }, (_, i) => portCircle(n, `b${i}`, stroke, `b${i}`))}
            </>
          );
        }
        case "join": {
          return (
            <>
              {halo}
              <rect x={-30} y={-26} width={60} height={52} rx="2" fill={FILL} stroke={stroke} strokeWidth="1.25" />
              <text textAnchor="middle" dy="-0.1em" style={LABEL_SM} fill={stroke}>JOIN</text>
              <text textAnchor="middle" dy="1em" style={LABEL} fill={stroke}>{pv ? fmt(pv) : "⨝"}</text>
              {["A", "B", "out"].map((pp) => portCircle(n, pp, stroke))}
            </>
          );
        }
        case "slice": {
          const hi = (n.index ?? 0) + (n.width ?? 1) - 1;
          return (
            <>
              {halo}
              <rect x={-30} y={-22} width={60} height={44} rx="2" fill={FILL} stroke={stroke} strokeWidth="1.25" />
              <text textAnchor="middle" dy="-0.1em" style={LABEL_SM} fill={stroke}>TAP</text>
              <text textAnchor="middle" dy="1em" style={LABEL} fill={stroke}>{`[${n.index ?? 0}:${hi}]`}</text>
              {portCircle(n, "in", stroke)}
              {portCircle(n, "out", stroke)}
            </>
          );
        }
        case "pin": {
          return (
            <>
              {halo}
              <rect x={-26} y={-14} width={52} height={28} rx="2" fill={FILL} stroke={stroke} strokeWidth="1.25"
                strokeDasharray={n.dir === "out" ? "5 3" : undefined} />
              <text textAnchor="middle" dy="0.35em" style={LABEL_SM} fill={stroke}>{(n.name ?? "?").slice(0, 7)}</text>
              {portCircle(n, "in", stroke)}
              {portCircle(n, "out", stroke)}
            </>
          );
        }
        case "comp": {
          const def = defs?.find((d) => d.id === n.ref);
          const ins = (def?.nodes ?? []).filter((m) => m.kind === "pin" && m.dir === "in");
          const outs = (def?.nodes ?? []).filter((m) => m.kind === "pin" && m.dir === "out");
          const rows = Math.max(ins.length, outs.length, 1);
          const ch = Math.max(56, rows * 22 + 16);
          const cw = 108;
          const leg = (i: number, count: number, side: -1 | 1) => ({
            x: side * (cw / 2),
            y: (i - (count - 1) / 2) * 22,
          });
          return (
            <>
              {halo}
              <rect x={-cw / 2} y={-ch / 2} width={cw} height={ch} rx="3" fill={FILL} stroke={stroke} strokeWidth="1.5" />
              <text textAnchor="middle" dy="-0.1em" style={LABEL_SM} fill={stroke}>{(def?.name ?? n.ref ?? "?").slice(0, 12)}</text>
              <text textAnchor="middle" dy="1em" style={LABEL} fill={stroke} opacity="0.7">chip</text>
              {ins.map((m, i) => {
                const pp = leg(i, ins.length, -1);
                return <circle key={m.id} cx={pp.x} cy={pp.y} r="5.5" fill={DARK} stroke={COLOR.pin} strokeWidth="1.25" />;
              })}
              {outs.map((m, i) => {
                const pp = leg(i, outs.length, 1);
                return <circle key={m.id} cx={pp.x} cy={pp.y} r="5.5" fill={DARK} stroke={COLOR.pin} strokeWidth="1.25" />;
              })}
            </>
          );
        }
        case "write": {
          return (
            <>
              {halo}
              <polygon points={poly(5, 32)} fill={FILL} stroke={stroke} strokeWidth="1.25" />
              <text textAnchor="middle" dy="-0.1em" style={LABEL_SM} fill={stroke}>WRITE</text>
              <text textAnchor="middle" dy="1em" style={LABEL} fill={stroke}>{n.name ?? "_"}</text>
              {portCircle(n, "in", stroke)}
            </>
          );
        }
        case "load": {
          return (
            <>
              {halo}
              <rect x={-35} y={-16} width={70} height={32} rx="1" fill={FILL} stroke={stroke} strokeWidth="1" />
              <text textAnchor="middle" dy="-0.15em" style={LABEL_SM} fill={stroke}>LOAD</text>
              <text textAnchor="middle" dy="1em" style={LABEL} fill={stroke}>{pv ? fmt(pv) : "@?"}</text>
              {portCircle(n, "A", stroke)}
              {portCircle(n, "out", stroke)}
            </>
          );
        }
        case "store": {
          return (
            <>
              {halo}
              <rect x={-32} y={-32} width={64} height={64} rx="1" fill={FILL} stroke={stroke} strokeWidth="1.25" />
              <text textAnchor="middle" dy="-0.1em" style={LABEL_SM} fill={stroke}>STORE</text>
              <text textAnchor="middle" dy="1em" style={LABEL} fill={stroke}>A▼B</text>
              {portCircle(n, "A", stroke)}
              {portCircle(n, "B", stroke)}
            </>
          );
        }
        case "file": {
          const two = n.op === "write" || n.op === "rename";
          return (
            <>
              {halo}
              <rect x={-42} y={-36} width={84} height={72} rx="1" fill={FILL} stroke={stroke} strokeWidth="1" />
              <text textAnchor="middle" dy="-1.2em" style={LABEL_SM} fill={stroke}>{`F${(n.op ?? "").toUpperCase()}`}</text>
              <text textAnchor="middle" dy="1.2em" style={LABEL} fill={stroke}>{pv ? fmt(pv) : "…"}</text>
              {portCircle(n, "A", stroke)}
              {two && portCircle(n, "B", stroke)}
              {portCircle(n, "out", stroke)}
            </>
          );
        }
        case "display": {
          const cv = displays?.[n.name ?? "_"];
          return (
            <>
              {halo}
              <rect x={-35} y={-16} width={70} height={32} rx="1" fill={FILL} stroke={stroke} strokeWidth="1" />
              <text textAnchor="middle" dy="-0.15em" style={LABEL_SM} fill={stroke}>DISP</text>
              <text textAnchor="middle" dy="1em" style={LABEL} fill={stroke}>{cv !== undefined ? fmt(cv) : "-"}</text>
              {portCircle(n, "in", stroke)}
            </>
          );
        }
        case "xy": {
          return (
            <>
              {halo}
              <rect x={-32} y={-32} width={64} height={64} rx="1" fill={FILL} stroke={stroke} strokeWidth="1.25" />
              <text textAnchor="middle" dy="-0.1em" style={LABEL_SM} fill={stroke}>XY</text>
              <text textAnchor="middle" dy="1em" style={LABEL} fill={stroke}>
                {xyPos ? `${Math.round(xyPos.x)},${Math.round(xyPos.y)}` : ""}
              </text>
              {portCircle(n, "A", stroke)}
              {portCircle(n, "B", stroke)}
            </>
          );
        }
        case "print": {
          const pts = poly(6, 35.2, 0);
          return (
            <>
              {halo}
              <polygon points={pts} fill={FILL} stroke={stroke} strokeWidth="1.25" />
              <text textAnchor="middle" dy="-0.15em" style={LABEL_SM} fill={stroke}>PRINT</text>
              {pv && <text textAnchor="middle" dy="1.1em" style={LABEL} fill={COLOR[pv.valueType]}>{fmt(pv)}</text>}
              {portCircle(n, "in", stroke)}
            </>
          );
        }
        default:
          return null;
      }
    })();

    return (
      <g key={n.id} transform={`translate(${n.x},${n.y})`}>
        {body}
      </g>
    );
  };

  return (
    <svg viewBox={vb} className={`pd-svg ${className ?? ""}`} style={maxWidth ? { maxWidth } : undefined} role="img">
      <defs>
        <pattern id={gid} width="24" height="24" patternUnits="userSpaceOnUse">
          <circle cx="0.5" cy="0.5" r="0.6" fill={GRID} />
        </pattern>
        <marker id={mk} markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
          <path d="M0,0 L6,3 L0,6 z" fill={COLOR.conn} />
        </marker>
        <marker id={mka} markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
          <path d="M0,0 L6,3 L0,6 z" fill={COLOR.connActive} />
        </marker>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${gid})`} />
      {regions?.map((r, i) => (
        <g key={i}>
          <rect x={r.x} y={r.y} width={r.w} height={r.h} rx="4"
            fill={r.active ? `${r.color}14` : "transparent"}
            stroke={r.color} strokeOpacity={r.active ? 0.9 : 0.35}
            strokeWidth={r.active ? 1.5 : 1} strokeDasharray="5 4" />
          <text x={r.x + 6} y={r.y - 7} style={LABEL_SM} fill={r.color} opacity={r.active ? 1 : 0.6}>
            {r.label}{r.active ? " · here" : ""}
          </text>
        </g>
      ))}
      {conns.map((c) => {
        const f = nodeById.get(c.from);
        const t = nodeById.get(c.to);
        if (!f || !t) return null;
        const a = portOf(f, c.fromPort ?? "out", eff(f, produced), defs);
        const b = portOf(t, (c.port ?? "in") as "A" | "B" | "C" | "in", eff(t, produced));
        const active = activeConns?.has(c.id) ?? false;
        // a declared width is a real bus: one thicker wire carrying an
        // unsigned N-bit integer, labelled with its width
        const bus = isBusWidth(c.width) ? c.width : 0;
        const mid = bus ? pathMid(a, b) : null;
        return (
          <g key={c.id}>
            <path d={path(a, b)} fill="none"
              stroke={active ? COLOR.connActive : COLOR.conn}
              strokeWidth={bus ? (active ? 3.2 : 2.6) : (active ? 1.5 : 1)}
              markerEnd={active ? `url(#${mka})` : `url(#${mk})`} />
            {mid && (
              <text x={mid.x} y={mid.y - 4} textAnchor="middle" fontSize={9} fill={COLOR.split} opacity={0.9}>
                ×{bus}
              </text>
            )}
          </g>
        );
      })}
      {nodes.map(renderNode)}
    </svg>
  );
}

// A continuous loop that replays one tick's events forever: the hero and
// §3 use it to show the wave without any user input.
export function useTickWave(
  program: { nodes: Node[]; conns: Connection[] },
  evaluate: (p: { nodes: Node[]; conns: Connection[] }) => {
    evs: Array<{ type: string; id?: string }>;
    produced: Record<string, Value>;
  },
  periodMs = 3200,
) {
  const result = useMemo(() => evaluate(program), [program, evaluate]);
  const evs = result.evs.filter((e) => e.type === "node" || e.type === "conn" || e.type === "produce");
  const [stage, setStage] = useState(0);

  useEffect(() => {
    const total = evs.length + Math.round(periodMs / 180);
    const iv = setInterval(() => {
      setStage((s) => (s + 1) % total);
    }, 180);
    return () => clearInterval(iv);
  }, [evs.length, periodMs]);

  const activeNodes = useMemo(() => {
    const s = new Set<string>();
    let i = 0;
    for (const e of evs) {
      if (i++ > stage) break;
      if (e.type === "node" && e.id) s.add(e.id);
    }
    return s;
  }, [evs, stage]);

  const activeConns = useMemo(() => {
    const s = new Set<string>();
    let i = 0;
    for (const e of evs) {
      if (i++ > stage) break;
      if (e.type === "conn" && e.id) s.add(e.id);
    }
    return s;
  }, [evs, stage]);

  const produced = useMemo(() => {
    const out: Record<string, Value> = {};
    let i = 0;
    for (const e of evs) {
      if (i++ > stage) break;
      if (e.type === "produce" && e.id) out[e.id] = result.produced[e.id];
    }
    return out;
  }, [evs, stage, result]);

  return { activeNodes, activeConns, produced, done: stage >= evs.length };
}
