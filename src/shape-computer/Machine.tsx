"use client";

import { memo, useCallback, useEffect, useMemo, useRef, useState, type MouseEvent as ReactMouseEvent } from "react";
import type { Connection, Node, Program, Value } from "./types";
import { COLOR, dia, fmt, path, pathMid, poly, port, star, uid } from "./evaluator";
import { FILE_OPS, GATE_OPS, GFX_OPS, INPUT_DEVICES, OPERATORS, BUS_WIDTHS, inputsOf, isBusWidth, parseChannel } from "./isa";
import type { ComponentDef } from "./graph";
import { NodeSvg, inputPorts, inputReadout } from "./NodeSvg";
import { EditNode } from "./EditNode";
import { ChipEditor } from "./ChipEditor";
import { encapsulate } from "./components";
import { ReplayPlayer } from "./replay";
import { decode, encode } from "./scs";
import { APP_CATEGORIES, fetchApp, fetchManifest, type AppManifest, type AppMeta } from "./apps";
import { deleteProgram, getProgram, listPrograms, saveProgram, type StoredProgram } from "./store";
import { useRuntime } from "./useRuntime";
import { LatestFrame, browserFrameScheduler, tickHasEvents } from "./render";
import type { RuntimeSnapshot } from "./runtime";

type PalEntry = {
  kind: Node["kind"];
  label: string;
  glyph: string;
  op?: Node["op"];
  val?: Value;
  name?: string;
  width?: number;   // default declared width for bus parts (REG8, SPLIT8…)
  index?: number;
  dir?: "in" | "out"; // boundary side for pin legs
  ref?: string;      // chip instances: the component definition to place
  group: string; // the palette's section (§20: the ISA, grouped by role)
};

// §18 continuous-execution speeds (ms per tick). 0 = MAX: each scheduling
// cycle runs as many ticks as fit in the runtime's work budget, then
// yields the event loop — continuous, non-blocking.
const SPEEDS = [
  { label: "×1",  ms: 200, title: "200 ms per tick" },
  { label: "×4",  ms: 50,  title: "50 ms per tick" },
  { label: "×12", ms: 16,  title: "16 ms per tick (~60 fps)" },
  { label: "MAX", ms: 0,   title: "as fast as the budget allows" },
];

// The instruction set (§20), grouped by role — mirrors isa.ts, the
// single source of truth. Sources → state → compute → control →
// input → output → devices.
const PAL: PalEntry[] = [
  // values: constants of every type (list is a type, not a node kind)
  { kind: "value", label: "INT", glyph: "○", val: { valueType: "int", value: 5 }, group: "VALUES" },
  { kind: "value", label: "NUM", glyph: "○", val: { valueType: "number", value: 3.14 }, group: "VALUES" },
  { kind: "value", label: "STR", glyph: "○", val: { valueType: "string", value: "x" }, group: "VALUES" },
  { kind: "value", label: "LIST", glyph: "○", val: { valueType: "list", items: [
    { valueType: "int", value: 1 }, { valueType: "int", value: 2 }, { valueType: "int", value: 3 } ] }, group: "VALUES" },
  // state: ONE address space — names (read/write) and computed addresses
  // (load/store: int → cell, string → variable)
  { kind: "read",    label: "READ",  glyph: "◍", name: "x", group: "STATE" },
  { kind: "write",   label: "WRITE", glyph: "▣", name: "x", group: "STATE" },
  { kind: "load",    label: "LOAD",  glyph: "▤", group: "STATE" },
  { kind: "store",   label: "STORE", glyph: "▥", group: "STATE" },
  // compute: the ALU + the value mux
  { kind: "operator", label: "ADD", glyph: "□", op: "add", group: "COMPUTE" },
  { kind: "operator", label: "SUB", glyph: "□", op: "sub", group: "COMPUTE" },
  { kind: "operator", label: "MUL", glyph: "⬟", op: "multiply", group: "COMPUTE" },
  { kind: "operator", label: "DIV", glyph: "★", op: "divide", group: "COMPUTE" },
  { kind: "operator", label: "LT",  glyph: "△", op: "lt", group: "COMPUTE" },
  { kind: "operator", label: "GT",  glyph: "△", op: "gt", group: "COMPUTE" },
  { kind: "operator", label: "EQ",  glyph: "△", op: "eq", group: "COMPUTE" },
  { kind: "operator", label: "NEQ", glyph: "△", op: "neq", group: "COMPUTE" },
  { kind: "if",       label: "IF",  glyph: "◇", group: "COMPUTE" },
  // logic: real 1-bit Boolean parts (ISA v3) — truth tables, not arithmetic
  { kind: "gate", label: "AND",  glyph: "∧", op: "and",  group: "LOGIC" },
  { kind: "gate", label: "OR",   glyph: "∨", op: "or",   group: "LOGIC" },
  { kind: "gate", label: "NOT",  glyph: "¬", op: "not",  group: "LOGIC" },
  { kind: "gate", label: "XOR",  glyph: "⊕", op: "xor",  group: "LOGIC" },
  { kind: "gate", label: "NAND", glyph: "⊼", op: "nand", group: "LOGIC" },
  { kind: "gate", label: "NOR",  glyph: "⊽", op: "nor",  group: "LOGIC" },
  { kind: "gate", label: "XNOR", glyph: "⊙", op: "xnor", group: "LOGIC" },
  // stateful logic: state updates commit at the tick boundary — a part's
  // Q reads its tick-start state, so clocked feedback is legal circuitry
  { kind: "dff",  label: "DFF",  glyph: "◷", group: "LOGIC" },
  { kind: "reg",  label: "REG8", glyph: "▥", width: 8, group: "LOGIC" },
  { kind: "mux",  label: "MUX",  glyph: "≻", group: "LOGIC" },
  { kind: "demux", label: "DEMUX", glyph: "≺", group: "LOGIC" },
  // control: regions + the program counter
  { kind: "label",   label: "LABEL",  glyph: "⚑", name: "START", group: "CONTROL" },
  { kind: "jump",    label: "JUMP",   glyph: "↪", group: "CONTROL" },
  { kind: "jumpif",  label: "JUMPIF", glyph: "⇄", group: "CONTROL" },
  // input: THE hardware input node — "DEV:CHANNEL" (KEY, KEYEV, MOUSE, TIME)
  { kind: "in", label: "IN", glyph: "◉", name: "KEY:RIGHT", group: "INPUT" },
  // output: console, registers, plotter
  { kind: "print",   label: "PRINT", glyph: "⬢", group: "OUTPUT" },
  { kind: "display", label: "DISP",  glyph: "▭", name: "out", group: "OUTPUT" },
  { kind: "xy",      label: "XY",    glyph: "▣", group: "OUTPUT" },
  // virtual display commands (§14) — the VM's display interface
  { kind: "gfx", label: "CLS",  glyph: "▦", op: "cls", group: "SCREEN" },
  { kind: "gfx", label: "PEN",  glyph: "◧", op: "pen", group: "SCREEN" },
  { kind: "gfx", label: "PX",   glyph: "▪", op: "px", group: "SCREEN" },
  { kind: "gfx", label: "RECT", glyph: "▬", op: "rect", group: "SCREEN" },
  { kind: "gfx", label: "LINE", glyph: "╱", op: "line", group: "SCREEN" },
  { kind: "gfx", label: "CIRC", glyph: "◯", op: "circle", group: "SCREEN" },
  { kind: "gfx", label: "TEXT", glyph: "▉", op: "text", group: "SCREEN" },
  // virtual filesystem ops (§17) — the VM's disk interface
  { kind: "file", label: "FREAD",   glyph: "◪", op: "read", group: "DISK" },
  { kind: "file", label: "FWRITE",  glyph: "▩", op: "write", group: "DISK" },
  { kind: "file", label: "FDEL",    glyph: "⊟", op: "delete", group: "DISK" },
  { kind: "file", label: "FREN",    glyph: "⇉", op: "rename", group: "DISK" },
  { kind: "file", label: "FMKDIR",  glyph: "◫", op: "mkdir", group: "DISK" },
  { kind: "file", label: "FLIST",   glyph: "☰", op: "list", group: "DISK" },
  { kind: "file", label: "FEXISTS", glyph: "◌", op: "exists", group: "DISK" },
  // typed buses (ISA v3): one connection carries a whole multi-bit word;
  // split/join/slice are the explicit breakout, merger and tap parts
  { kind: "split", label: "SPLIT8",  glyph: "⋔", width: 8, group: "BUS" },
  { kind: "split", label: "SPLIT16", glyph: "⋔", width: 16, group: "BUS" },
  { kind: "join",  label: "JOIN",    glyph: "⨝", group: "BUS" },
  { kind: "slice", label: "BIT0",    glyph: "⌷", width: 1, index: 0, group: "BUS" },
  { kind: "slice", label: "NIB HI",  glyph: "⌷", width: 4, index: 4, group: "BUS" },
  { kind: "slice", label: "NIB LO",  glyph: "⌷", width: 4, index: 0, group: "BUS" },
  // chips (ISA v3): reusable components + their boundary legs
  { kind: "pin", label: "PIN.IN",  glyph: "⊣", dir: "in", name: "IN", group: "CHIPS" },
  { kind: "pin", label: "PIN.OUT", glyph: "⊢", dir: "out", name: "OUT", group: "CHIPS" },
];

// palette sections in order (the sidebar renders one header per group)
const PAL_GROUPS = ["VALUES", "STATE", "COMPUTE", "LOGIC", "CONTROL", "INPUT", "OUTPUT", "SCREEN", "DISK", "BUS", "CHIPS"];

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

// bus thickness by declared width — a 32-bit bus is one path, drawn
// thicker, never 32 paths
function busStroke(w?: number): number {
  if (w === undefined) return 1.25;
  return Math.min(9, 1.5 + w * 0.24);
}

// The chip symbol: definitions from the current program appear as
// placeable palette entries next to PIN.IN/PIN.OUT.
function chipPalEntries(defs: ComponentDef[] | undefined): PalEntry[] {
  return (defs ?? []).map((d) => ({
    kind: "comp" as const,
    label: d.name.toUpperCase().slice(0, 10),
    glyph: "▩",
    ref: d.id,
    group: "CHIPS",
  }));
}

// default shown for unset variables (matches the runtime's readVar default)
const ZERO_VALUE: Value = { valueType: "int", value: 0 };

// A wire is stable unless its geometry, selection or active state changes.
// Isolating it from the rest of the canvas prevents every runtime snapshot
// from rebuilding every path element.
type ConnectionSvgProps = {
  c: Connection;
  d: string;
  mid: { x: number; y: number };
  active: boolean;
  selected: boolean;
  onSelect: (id: string, e: ReactMouseEvent) => void;
};

const ConnectionSvg = memo(function ConnectionSvg({ c, d, mid, active, selected, onSelect }: ConnectionSvgProps) {
  const w = c.width;
  const bus = w !== undefined && w > 1;
  return (
    <g>
      <path
        d={d}
        className={`mc-conn ${active ? "is-active" : ""} ${selected ? "is-sel" : ""}`}
        fill="none"
        stroke={active ? COLOR.connActive : bus ? COLOR.split : COLOR.conn}
        strokeWidth={active ? Math.max(2, busStroke(w)) : busStroke(w)}
        markerEnd={active ? "url(#mc-arr-a)" : "url(#mc-arr)"}
        onClick={(e) => onSelect(c.id, e)}
      />
      {bus && (
        <text x={mid.x} y={mid.y - 5} textAnchor="middle" className="mc-label-sm"
          fill={active ? COLOR.connActive : "#7fa0c0"}>×{w}</text>
      )}
    </g>
  );
});
ConnectionSvg.displayName = "ConnectionSvg";

type PresentationState = {
  activeNodes: Set<string>;
  activeConns: Set<string>;
  produced: Record<string, Value>;
  outs: Value[];
  errs: string[];
};

export function Machine({ active }: { active: boolean }) {
  const [prog, setProg] = useState<Program>({ nodes: [], conns: [] });
  const [sel, setSel] = useState<string | null>(null);
  const [editId, setEditId] = useState<string | null>(null);
  // Canvas presentation is one state object: a runtime tick can publish all
  // five facets together, so batching them avoids five independent renders.
  const [presentation, setPresentation] = useState<PresentationState>(() => ({
    activeNodes: new Set(),
    activeConns: new Set(),
    produced: {},
    outs: [],
    errs: [],
  }));
  const { activeNodes, activeConns, produced, outs, errs } = presentation;
  const patchPresentation = useCallback((patch: Partial<PresentationState>) => {
    setPresentation((prev) => ({ ...prev, ...patch }));
  }, []);
  // Small setters keep the existing call sites readable; each one still
  // updates the single presentation state object.
  const setActiveNodes = useCallback((value: Set<string>) => patchPresentation({ activeNodes: value }), [patchPresentation]);
  const setActiveConns = useCallback((value: Set<string>) => patchPresentation({ activeConns: value }), [patchPresentation]);
  const setProduced = useCallback((value: Record<string, Value>) => patchPresentation({ produced: value }), [patchPresentation]);
  const setOuts = useCallback((value: Value[]) => patchPresentation({ outs: value }), [patchPresentation]);
  const setErrs = useCallback((value: string[]) => patchPresentation({ errs: value }), [patchPresentation]);
  const [running, setRunning] = useState(false);
  // §22 debug mode: RUN is now an animated, pausable, non-destructive
  // execution path — distinct from LOOP (the high-speed non-animated
  // continuous clock). While `debugging` is true, a setTimeout chain
  // steps the runtime one tick at a time and animates each tick's events
  // (nodes/conns lighting up, produced values appearing) at a slow,
  // inspectable cadence. Pause stops the chain but keeps every bit of
  // machine state; resume picks up exactly where it left off; RESET
  // (or CLR) is the only thing that wipes state. A finite flow program
  // auto-pauses when it halts (pc === null), so it plays once and stops.
  const [debugging, setDebugging] = useState(false);
  const [dragConn, setDragConn] = useState<{ from: string; fromPort?: string; x: number; y: number } | null>(null);
  const [highlightPort, setHighlightPort] = useState<{ id: string; port: string } | null>(null);
  // continuous-execution speed (§18): ms per tick; 0 = MAX (budget-batched)
  const [speed, setSpeed] = useState(200);
  const [view, setView] = useState({ x: 0, y: 0, zoom: 1 });
  const viewRef = useRef(view);
  // keep the ref in sync WITHOUT writing it during render — the React
  // compiler's refs rule rejects render-scope ref writes (the handlers
  // below only ever run after commit, so an effect is equivalent; the
  // chip editor already syncs its view ref this way)
  useEffect(() => { viewRef.current = view; }, [view]);

  // §21 — the native file world. `file` tracks where the program on the
  // canvas came from: "new" (unsaved), "builtin" (library app, read-only —
  // saving one goes through SAVE AS), "user" (in MY PROGRAMS, id set) or
  // "file" (opened from disk, not in local storage). The library panel
  // lazily loads the manifest (public/pol/manifest.json) and the saved
  // programs (IndexedDB) on first open.
  const [file, setFile] = useState<{
    source: "new" | "builtin" | "user" | "file";
    id?: string;
    name: string;
    desc: string;
    created?: number;
  }>({ source: "new", name: "UNTITLED", desc: "" });
  // §21 the library root: public/pol/manifest.json (renamed from public/scs/ —
  // the file extension is .pol, the on-disk directory mirrors it).
  const [libOpen, setLibOpen] = useState(false);
  const [manifest, setManifest] = useState<AppManifest | null>(null);
  const [libErr, setLibErr] = useState<string | null>(null);
  const [saved, setSaved] = useState<StoredProgram[] | null>(null);
  const [saveAsOpen, setSaveAsOpen] = useState(false);
  const [saveAsName, setSaveAsName] = useState("");
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  // chips (ISA v3): shift-click builds a selection for encapsulation;
  // chipOpen = the component definition currently being inspected/edited
  const [multi, setMulti] = useState<Set<string>>(new Set());
  const [chipOpen, setChipOpen] = useState<string | null>(null);
  const [chipDialog, setChipDialog] = useState(false);
  const [chipName, setChipName] = useState("");

  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // §22 debug replay: the player owns the frame timers of the paced
  // playback (see replay.ts); the component owns the chain around it
  // (step → replay → next step) and the cancellation.
  const playerRef = useRef<ReplayPlayer | null>(null);
  // the output/error strips carried across the frames of a debug chain
  const replayOuts = useRef<Value[]>([]);
  const replayErrs = useRef<string[]>([]);
  const svgRef = useRef<SVGSVGElement | null>(null);
  // execution engine — commands go to `rt`, observation comes from `snap`;
  // this component never touches the runtime's internal execution state
  const { rt, snap } = useRuntime();
  // derived once here (before the handler/effect block) so every closure and
  // useEffect dependency below sees an initialized value — `looping` is read
  // by the RUN/STEP/LOOP handlers and the editor-shortcut effect deps.
  const looping = snap.status === "running";
  // tick index whose result was last mirrored into presentation state
  const loopAppliedTick = useRef<number | null>(null);
  // paint-aligned coalescer for runtime snapshots (created after mount)
  const loopFrame = useRef<LatestFrame<RuntimeSnapshot> | null>(null);

  // ---- derived graph data (large-graph rendering) ----
  // Computed once per program change — never re-derived during pan,
  // zoom, selection or highlight updates. The naive version looked up
  // both endpoints of EVERY connection with nodes.find() on every render
  // (O(N·C) per frame) and re-walked all nodes × ports on every mouse
  // move of a wire drag.
  const nodeById = useMemo(() => new Map(prog.nodes.map((n) => [n.id, n])), [prog.nodes]);
  // port position on ANY node — isa.ts geometry, plus chip instances
  // whose pin geometry comes from their component definition's leg nodes
  const portOn = useMemo(() => {
    const defs = new Map((prog.components ?? []).map((d) => [d.id, d]));
    return (node: Node, portName: string): { x: number; y: number } => {
      if (node.kind === "comp") {
        const def = defs.get(node.ref ?? "");
        const ins = (def?.nodes ?? []).filter((m) => m.kind === "pin" && m.dir === "in");
        const outs = (def?.nodes ?? []).filter((m) => m.kind === "pin" && m.dir === "out");
        const isIn = ins.some((m) => (m.name ?? "") === portName);
        const list = isIn ? ins : outs;
        const i = list.findIndex((m) => (m.name ?? "") === portName);
        return { x: node.x + (isIn ? -54 : 54), y: node.y + (i - (list.length - 1) / 2) * 22 };
      }
      return port(node, portName);
    };
  }, [prog.components]);
  const connGeo = useMemo(
    () =>
      prog.conns.map((c) => {
        const f = nodeById.get(c.from);
        const t = nodeById.get(c.to);
        if (!f || !t) return null;
        const a = portOn(f, c.fromPort ?? "out"), b = portOn(t, c.port ?? "in");
        return { c, d: path(a, b), mid: pathMid(a, b) };
      }).filter((x): x is { c: Connection; d: string; mid: { x: number; y: number } } => x !== null),
    [prog.conns, nodeById, portOn],
  );
  // every droppable input port, precomputed for wire-drag hit testing
  // (the drag handler reads the snapshot taken when the drag started —
  // wire dragging never moves nodes, so it cannot go stale)
  const dropPorts = useMemo(() => {
    const list: Array<{ id: string; port: string; x: number; y: number }> = [];
    for (const n of prog.nodes) {
      if (n.kind === "comp") {
        const def = (prog.components ?? []).find((d) => d.id === n.ref);
        const ins = (def?.nodes ?? []).filter((m) => m.kind === "pin" && m.dir === "in");
        ins.forEach((m, i) => {
          list.push({ id: n.id, port: m.name ?? "", x: n.x - 54, y: n.y + (i - (ins.length - 1) / 2) * 22 });
        });
        continue;
      }
      for (const pp of inputPorts(n)) list.push({ id: n.id, port: pp.port, x: pp.x, y: pp.y });
    }
    return list;
  }, [prog.nodes, prog.components]);
  // Stable handlers read the newest graph data through refs. This keeps the
  // interaction props stable while one node is dragged, so unchanged nodes
  // can still be skipped by React.memo.
  const nodeByIdRef = useRef(nodeById);
  const dropPortsRef = useRef(dropPorts);
  useEffect(() => {
    nodeByIdRef.current = nodeById;
    dropPortsRef.current = dropPorts;
  }, [nodeById, dropPorts]);

  const toCanvas = useCallback((cx: number, cy: number) => {
    const r = svgRef.current?.getBoundingClientRect();
    const v = viewRef.current;
    return { x: (cx - (r?.left ?? 0) - v.x) / v.zoom, y: (cy - (r?.top ?? 0) - v.y) / v.zoom };
  }, []);
  const selectConnection = useCallback((id: string, e: ReactMouseEvent) => {
    e.stopPropagation();
    setSel(id);
  }, []);

  const addNode = (p: PalEntry, x: number, y: number) => {
    const n: Node = { id: uid("n"), kind: p.kind, x, y, value: p.val, op: p.op, name: p.name };
    if (p.width !== undefined) n.width = p.width;
    if (p.index !== undefined) n.index = p.index;
    if (p.dir) n.dir = p.dir;
    if (p.ref) n.ref = p.ref;
    if (p.kind === "label" && n.name) {
      // label names must be unique — auto-number instead of colliding
      const names = new Set(prog.nodes.filter((q) => q.kind === "label").map((q) => q.name ?? ""));
      if (names.has(n.name)) { let i = 2; while (names.has(`${n.name}${i}`)) i++; n.name = `${n.name}${i}`; }
    }
    setProg((s) => ({ ...s, nodes: [...s.nodes, n] }));
    setSel(n.id);
  };
  const moveNode = useCallback((id: string, x: number, y: number) =>
    setProg((s) => ({ ...s, nodes: s.nodes.map((n) => (n.id === id ? { ...n, x, y } : n)) })), []);
  const delNode = (id: string) =>
    setProg((s) => ({
      nodes: s.nodes.filter((n) => n.id !== id),
      conns: s.conns.filter((c) => c.from !== id && c.to !== id),
      // keep every chip definition: deleting an instance must not
      // invalidate the other instances (or the palette)
      components: s.components,
    }));
  const delConn = (id: string) => setProg((s) => ({ ...s, conns: s.conns.filter((c) => c.id !== id) }));
  const link = useCallback((from: string, to: string, portArg?: "A" | "B" | "C", fromPort?: string) =>
    setProg((s) => {
      const filtered = s.conns.filter((c) =>
        c.to === to ? (portArg ? c.port !== portArg : false) : true
      );
      if (filtered.some((c) => c.from === from && c.to === to && c.port === portArg && c.fromPort === fromPort)) return s;
      const c: Connection = { id: uid("c"), from, to, port: portArg, fromPort };
      return { ...s, conns: [...filtered, c] };
    }), []);
  const clear = () => {
    if (!prog.nodes.length) return;
    if (!confirm("CLEAR machine?")) return;
    stopAnim();
    rt.pause();
    rt.reset();
    setProg({ nodes: [], conns: [] });
    setOuts([]); setErrs([]); setActiveNodes(new Set()); setActiveConns(new Set()); setProduced({}); setSel(null);
    setView({ x: 0, y: 0, zoom: 1 });
    setFile({ source: "new", name: "UNTITLED", desc: "" });
  };
  // §21: load a decoded program onto the canvas. Node ids, positions and
  // connections are kept EXACTLY as stored (no re-iding) — save/reopen
  // round trips are lossless and everything stays inspectable/editable.
  const loadProgram = (program: Program) => {
    stopAnim();
    rt.pause();
    rt.reset();
    // components travel with the program: a canvas full of chip
    // instances is useless without the definitions they refer to
    setProg({ nodes: program.nodes, conns: program.conns, components: program.components });
    setOuts([]); setErrs([]); setActiveNodes(new Set()); setActiveConns(new Set()); setProduced({}); setSel(null);
    setView({ x: 0, y: 0, zoom: 1 });
  };
  const reportErr = (e: unknown) => setErrs([e instanceof Error ? e.message : String(e)]);

  // ---- §21 file operations (serialize / storage / transfer) ----

  // the .pol bytes of the current canvas — SAVE, SAVE AS and EXPORT all
  // serialize the same live program (what you save is what you export)
  const currentBytes = () =>
    encode(prog, { title: file.name, desc: file.desc, created: file.created ?? Date.now() });

  const refreshSaved = async () => {
    try { setSaved(await listPrograms()); setLibErr(null); }
    catch (e) { setLibErr(e instanceof Error ? e.message : String(e)); }
  };

  const openLibrary = async () => {
    setLibOpen(true);
    if (!manifest) {
      try { setManifest(await fetchManifest()); setLibErr(null); }
      catch (e) { setLibErr(e instanceof Error ? e.message : String(e)); }
    }
    void refreshSaved();
  };

  // select a built-in app: fetch its .pol, decode, load, mark read-only
  const openApp = async (a: AppMeta) => {
    try {
      const f = await fetchApp(a);
      loadProgram(f.program);
      setFile({ source: "builtin", name: f.meta.title || a.name, desc: f.meta.desc, created: f.meta.created });
      setLibOpen(false);
    } catch (e) { reportErr(e); }
  };

  // reopen one of MY PROGRAMS from IndexedDB
  const openStored = async (s: StoredProgram) => {
    try {
      const f = decode(s.bytes);
      loadProgram(f.program);
      setFile({ source: "user", id: s.id, name: s.name, desc: f.meta.desc, created: f.meta.created });
      setLibOpen(false);
    } catch (e) {
      reportErr(new Error(`stored program "${s.name}" failed to decode — ${e instanceof Error ? e.message : String(e)}`));
    }
  };

  // OPEN: import a .pol file from disk into the editor
  const onOpenFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const input = e.target;
    const f0 = input.files?.[0];
    input.value = ""; // allow opening the same file twice in a row
    if (!f0) return;
    try {
      const f = decode(new Uint8Array(await f0.arrayBuffer()));
      loadProgram(f.program);
      setFile({ source: "file", name: f.meta.title || f0.name.replace(/\.pol$/i, ""), desc: f.meta.desc, created: f.meta.created });
    } catch (err) { reportErr(err); }
  };

  // SAVE: update the stored record in place; anything else (new, builtin,
  // opened from disk) goes through SAVE AS — built-ins are never written
  const doSave = async () => {
    if (file.source === "user" && file.id) {
      try {
        const existing = await getProgram(file.id);
        if (existing) {
          await saveProgram(file.name, currentBytes(), existing);
          await refreshSaved();
          setErrs([]);
          return;
        }
      } catch (e) { reportErr(e); return; }
    }
    setSaveAsName(file.name === "UNTITLED" ? "" : file.name);
    setSaveAsOpen(true);
  };

  const doSaveAs = async (name: string) => {
    const clean = name.trim();
    if (!clean) return;
    try {
      const rec = await saveProgram(clean, currentBytes());
      setFile({ source: "user", id: rec.id, name: clean, desc: file.desc, created: rec.createdAt });
      await refreshSaved();
      setSaveAsOpen(false);
      setErrs([]);
    } catch (e) { reportErr(e); }
  };

  // EXPORT: download the current program as a .pol file
  const doExport = () => {
    const bytes = currentBytes();
    const url = URL.createObjectURL(new Blob([bytes], { type: "application/octet-stream" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `${(file.name === "UNTITLED" ? "program" : file.name).replace(/[^\w.-]+/g, "_")}.pol`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const delStored = async (id: string) => {
    try { await deleteProgram(id); await refreshSaved(); }
    catch (e) { reportErr(e); }
  };

  const setValue = (id: string, v: Value | undefined) =>
    setProg((s) => ({
      ...s,
      nodes: s.nodes.map((n) => {
        if (n.id !== id) return n;
        if (v === undefined) {
          const { value: _removed, ...rest } = n;
          return rest;
        }
        return { ...n, value: v };
      }),
    }));
  const setName = (id: string, name: string) =>
    setProg((s) => ({ ...s, nodes: s.nodes.map((n) => (n.id === id ? { ...n, name } : n)) }));
  // §20: op becomes editable (operator/file/gfx/gate) — a node's op is a
  // config of its KIND, and the modal picks from the isa.ts vocabulary
  const setOp = (id: string, op: NonNullable<Node["op"]>) =>
    setProg((s) => ({ ...s, nodes: s.nodes.map((n) => (n.id === id ? { ...n, op } : n)) }));
  // ISA v3 configs: declared bus width (reg/split/slice), the tap's bit
  // index (slice), a pin's boundary side (pin)
  const setWidth = (id: string, width: number) =>
    setProg((s) => ({ ...s, nodes: s.nodes.map((n) => (n.id === id ? { ...n, width } : n)) }));
  const setIndex = (id: string, index: number) =>
    setProg((s) => ({ ...s, nodes: s.nodes.map((n) => (n.id === id ? { ...n, index } : n)) }));
  const setDir = (id: string, dir: "in" | "out") =>
    setProg((s) => ({ ...s, nodes: s.nodes.map((n) => (n.id === id ? { ...n, dir } : n)) }));
  // wire config: declare (or clear) a bus width on a connection. An
  // undeclared key is REMOVED, not undefined-valued (canonical round trips)
  const setConnWidth = (id: string, width: number | undefined) =>
    setProg((s) => ({
      ...s,
      conns: s.conns.map((c) => {
        if (c.id !== id) return c;
        if (width === undefined) {
          const { width: _drop, ...rest } = c;
          return rest;
        }
        return { ...c, width };
      }),
    }));

  // §22 debug mode — the animated, pausable execution path. RUN no longer
  // advances a single tick and stops; it toggles a continuous, slow,
  // inspectable animation. Each cycle: step the runtime one tick, then
  // replay that tick's events over a few frames so the graph lights up
  // the way the old single-tick RUN did. The machine is never reset by
  // RUN — pause keeps every variable/display/the screen, and resume (or
  // STEP) continues from the exact same state.
  //
  // P0 (docs/ENGINE-AUDIT.md): the replay runs on a FIXED ~60 fps frame
  // cadence (replay.ts). Every frame consumes a BATCH of the tick's events
  // and publishes the accumulated highlights/values ONCE. The old path
  // scheduled one timer per event, which made a 1k-node tick take minutes.
  // The semantics are unchanged: the events are consumed in order, the
  // final highlight/produced state is the same, and the chain still steps,
  // animates and repeats.
  //
  // Stop the replay (its frame timers) and the chain timer. Cancelling the
  // player prevents the pending onComplete from scheduling another tick.
  const stopReplay = () => {
    playerRef.current?.cancel();
    playerRef.current = null;
    if (timer.current) { clearTimeout(timer.current); timer.current = null; }
  };
  const startDebug = () => {
    stopReplay();
    if (snap.status === "running") rt.pause(); // LOOP and debug are mutually exclusive
    // §22 don't clear highlights on RUN/resume — keep the last tick's active
    // nodes/conns lit until the first new tick overwrites them (smooth resume).
    setOuts([]); setErrs([]);
    replayOuts.current = []; replayErrs.current = [];
    setDebugging(true);
    // the chain: step, then animate this tick's events, then schedule the next
    const cycle = () => {
      const r = rt.step();
      // a flow program that has halted produces no events and sets pc=null —
      // stop the chain so a finite program plays once and parks, rather than
      // spinning on empty ticks. (Non-flow programs have no halt; they keep
      // re-evaluating, which is fine — the user can pause.)
      const flow = prog.nodes.some((n) => n.kind === "label");
      if (flow && rt.getSnapshot().pc === null && r.evs.length === 0 && r.errs.length === 0) {
        setDebugging(false);
        // §22 keep the last working tick's highlights lit on auto-halt —
        // halt is a pause, not a reset.
        return;
      }
      if (r.evs.length === 0) {
        // nothing to animate — carry the tick's outcome and queue the next tick
        if (r.errs.length) { replayErrs.current = r.errs.slice(); setErrs(r.errs); }
        timer.current = setTimeout(cycle, 60);
        return;
      }
      const player = new ReplayPlayer(r.evs, {
        onFrame: (st) => {
          // publish the frame's accumulated state ONCE
          replayOuts.current = [...st.outs];
          replayErrs.current = [...st.errs];
          setPresentation((prev) => ({
            ...prev,
            activeNodes: new Set(st.activeNodes),
            activeConns: new Set(st.activeConns),
            produced: { ...st.produced },
            outs: [...st.outs],
            errs: [...st.errs],
          }));
        },
        onComplete: () => {
          playerRef.current = null;
          // tick fully replayed — carry its outputs forward and queue the next tick
          if (r.errs.length) { replayErrs.current = r.errs.slice(); setErrs(r.errs); }
          timer.current = setTimeout(cycle, 60);
        },
      }, {
        // the RUN chain starts each tick fresh (the produced map is the
        // tick's own), while the output/error strips carry across ticks
        initial: { outs: replayOuts.current, errs: replayErrs.current },
      });
      playerRef.current = player;
      player.start();
    };
    cycle();
  };
  const stopDebug = () => {
    stopReplay();
    setDebugging(false);
    // §22 keep the working connections highlighted when paused — pause is
    // not a reset. The last tick's active nodes/conns stay lit so you can
    // inspect what just executed; the next tick (STEP or resume) overwrites
    // them. Only a real state change (CLR/RESET/load/LOOP-start) clears.
  };
  // Stop any client-side animation chain (debug RUN or a STEP replay) and
  // clear the highlights. The runtime clock (LOOP) is separate — paused by
  // callers that need a full stop. Used by CLR, RESET, loadProgram and the
  // RUN→LOOP transitions so a leftover chain can never keep firing into a
  // fresh machine state.
  const stopAnim = () => {
    stopReplay();
    setDebugging(false);
    setRunning(false);
    setActiveNodes(new Set()); setActiveConns(new Set());
  };
  // single-step exactly one tick while paused (debug mode's inspect-per-step
  // affordance). Works whether or not the debug chain is running; it never
  // resets — it just advances the machine one tick and animates that tick.
  // §22 state-persistence fix: STEP must NOT wipe the produced-value map.
  // Each operator/IF/print/load/file node shows `produced[n.id]` as a value
  // bubble on the canvas; clearing it on every STEP made the previous tick's
  // computed values vanish, so "pause then step" looked like a reset. Seed
  // from the runtime's last-tick produced and let this tick's `produce`
  // events layer new values on top — values only change when a node actually
  // produces again (matching the live-tick semantics).
  const stepOnce = () => {
    stopReplay();
    if (snap.status === "running") rt.pause();
    setDebugging(false); // STEP is a one-shot, not the chain
    // §22 don't clear highlights — keep the previous tick's active nodes/conns
    // lit; the new tick's events overwrite them as they animate (and if the
    // new tick is halted/empty, the last working highlights remain).
    // carry produced forward from the last executed tick — never blank it
    const seed = snap.last?.produced ?? {};
    setProduced({ ...seed });
    setOuts([]); setErrs([]);
    replayOuts.current = []; replayErrs.current = [];
    const r = rt.step();
    setRunning(true);
    if (r.evs.length === 0) {
      // no events to animate — the tick's outcome IS the final state
      setRunning(false);
      if (r.errs.length) setErrs(r.errs);
      return;
    }
    const player = new ReplayPlayer(r.evs, {
      onFrame: (st) => {
        // publish the frame's accumulated state ONCE
        replayOuts.current = [...st.outs];
        replayErrs.current = [...st.errs];
        setPresentation((prev) => ({
          ...prev,
          activeNodes: new Set(st.activeNodes),
          activeConns: new Set(st.activeConns),
          produced: { ...st.produced },
          outs: [...st.outs],
          errs: [...st.errs],
        }));
      },
      onComplete: () => {
        playerRef.current = null;
        setRunning(false);
        if (r.errs.length) setErrs(r.errs);
      },
    }, {
      // STEP carries the previous tick's values forward (the produced map is
      // layered on top of the seed, exactly as before)
      initial: { produced: seed, outs: [], errs: [] },
    });
    playerRef.current = player;
    player.start();
  };
  // legacy single-tick RUN (Ctrl+Enter) — kept as a one-tick nudge so the
  // editor shortcut still advances exactly one tick when nothing is running.
  const run = () => { if (!debugging && !looping) stepOnce(); };

  const startLoop = () => {
    stopAnim(); // RUN/STEP and LOOP are mutually exclusive — LOOP takes over
    setActiveNodes(new Set()); setActiveConns(new Set()); setOuts([]); setErrs([]);
    // LOOP is the non-debug clock: skip the bulky visual event log. STEP
    // and RUN still use Runtime.step()'s full event log for replay.
    rt.start(speed, "quiet");
    // swallow the status-change notification so highlights from a previous
    // RUN don't flash before the clock's first tick lands
    loopAppliedTick.current = rt.getSnapshot().tickCount;
  };
  const stopLoop = () => {
    rt.pause();
    // LOOP is live running, not debugging — on pause it does NOT keep the
    // last tick's connections highlighted (unlike debug RUN→PAUSE / STEP).
    // Clear so the canvas goes quiet when LOOP stops.
    setActiveNodes(new Set()); setActiveConns(new Set());
  };
  // §18 speed control: ms per tick (0 = MAX). Live while LOOP runs; also
  // selects the cadence the next LOOP starts at.
  const changeSpeed = (ms: number) => {
    setSpeed(ms);
    if (snap.status === "running") rt.setRate(ms);
  };
  const reset = () => {
    stopAnim();
    rt.reset();
    setOuts([]); setErrs([]); setActiveNodes(new Set()); setActiveConns(new Set()); setProduced({});
  };

  useEffect(() => () => {
    stopReplay();
  }, []);

  // §22 if LOOP somehow restarts while a debug chain is mid-flight (e.g. the
  // observer effect flips status), drop the chain — LOOP owns the clock then.
  useEffect(() => {
    if (snap.status === "running" && debugging) { stopAnim(); }
  }, [snap.status]); // debugging read here is intentional; deps cover the trigger

  // wheel zoom (non-passive listener so preventDefault works)
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const rect = svg.getBoundingClientRect();
      if (!rect) return;
      const mx = e.clientX - rect.left, my = e.clientY - rect.top;
      const v = viewRef.current;
      const cx = (mx - v.x) / v.zoom, cy = (my - v.y) / v.zoom;
      const factor = e.deltaY < 0 ? 1.1 : 1 / 1.1;
      const newZoom = Math.max(0.25, Math.min(4, v.zoom * factor));
      setView({ zoom: newZoom, x: mx - cx * newZoom, y: my - cy * newZoom });
    };
    svg.addEventListener("wheel", onWheel, { passive: false });
    return () => svg.removeEventListener("wheel", onWheel);
  }, []);

  // keep the runtime's program in sync with the editor: the runtime owns
  // the clock, so edits made while LOOP runs take effect on the next tick
  useEffect(() => { rt.load(prog); }, [rt, prog]);

  // observe the runtime: while the clock is running, mirror each tick's
  // result into presentation state. P2's quiet LOOP mode has no node/conn
  // events, so LOOP mirrors available value/output/error readouts without
  // per-wire flashes. stopLoop clears the active highlight layers on STOP —
  // LOOP is live running, not debugging, so those overlays do not persist
  // after the clock stops (unlike debug RUN→PAUSE / STEP, which keep the
  // last tick lit).
  // Paint-aligned snapshot mirror. Runtime publications can arrive faster
  // than the browser paints (especially in MAX mode); the coalescer keeps
  // only the newest snapshot and publishes one combined presentation state
  // on the next animation frame.
  useEffect(() => {
    const frame = new LatestFrame<RuntimeSnapshot>((latest) => {
      const r = latest.last;
      if (!r) return;
      const aN = new Set<string>();
      const aC = new Set<string>();
      for (const e of r.evs) {
        if (e.type === "node" || e.type === "jump") aN.add(e.id);
        if (e.type === "conn") aC.add(e.id);
      }
      setPresentation((prev) => ({
        ...prev,
        activeNodes: aN,
        activeConns: aC,
        produced: { ...(r.produced ?? {}) },
        // mirror the tick's printed values (the strip = the most recent
        // executed tick's outputs — same surface the RUN path produces).
        outs: r.outs ?? [],
        errs: r.errs ?? [],
      }));
    }, browserFrameScheduler);
    loopFrame.current = frame;
    return () => {
      frame.cancel();
      if (loopFrame.current === frame) loopFrame.current = null;
    };
  }, []);

  // Observe the runtime while the clock is running. Halted ticks have no
  // events and therefore no canvas state to mirror; leave the previous frame
  // untouched instead of publishing an empty highlight/value set.
  useEffect(() => {
    if (snap.status !== "running") {
      loopFrame.current?.cancel();
      loopAppliedTick.current = null;
      return;
    }
    if (loopAppliedTick.current === snap.tickCount) return;
    loopAppliedTick.current = snap.tickCount;
    if (!tickHasEvents(snap.last)) return;
    loopFrame.current?.schedule(snap);
  }, [snap]);

  // editor keyboard shortcuts — EDITOR-ONLY (§15): the window listeners are
  // attached exactly while this tab is active, and they never route keys
  // into the VM's input hardware. Machine input (full keyboard + mouse) is
  // captured by the COMPUTER console's InputCapture instead, so typing on
  // the PROGRAM tab can only ever hit the editor, and vice versa.
  useEffect(() => {
    if (!active) return; // hidden tab: no editor shortcuts either way
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      const inField = t.tagName === "INPUT" || t.tagName === "TEXTAREA";
      if ((e.key === "Delete" || e.key === "Backspace") && !inField) {
        if (sel) {
          e.preventDefault();
          if (prog.nodes.some((n) => n.id === sel)) delNode(sel);
          else delConn(sel);
        }
        return;
      }
      if (e.key === "Escape") { setSel(null); return; }
      if ((e.metaKey || e.ctrlKey) && e.key === "Enter") { e.preventDefault(); run(); return; }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
    };
  }, [active, sel, prog, debugging, looping]);

  const startNodeDrag = useCallback((id: string, e: ReactMouseEvent) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    if (e.shiftKey) {
      // multi-select for encapsulation (CHIP)
      setMulti((m) => {
        const next = new Set(m);
        if (next.has(id)) next.delete(id);
        else next.add(id);
        return next;
      });
      return;
    }
    setSel(id);
    const n = nodeByIdRef.current.get(id);
    if (!n) return;
    const p = toCanvas(e.clientX, e.clientY);
    const ox = p.x - n.x, oy = p.y - n.y;
    const move = (ev: MouseEvent) => { const cp = toCanvas(ev.clientX, ev.clientY); moveNode(id, cp.x - ox, cp.y - oy); };
    const up = () => { window.removeEventListener("mousemove", move); window.removeEventListener("mouseup", up); };
    window.addEventListener("mousemove", move); window.addEventListener("mouseup", up);
  }, [moveNode, toCanvas]);
  const startConn = useCallback((id: string, e: ReactMouseEvent, fromPort?: string) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    const p = toCanvas(e.clientX, e.clientY);
    setDragConn({ from: id, fromPort, x: p.x, y: p.y });
    const nearRef: { id: string; port: string } | null = { id: "", port: "" };
    const move = (ev: MouseEvent) => {
      const cp = toCanvas(ev.clientX, ev.clientY);
      setDragConn((d) => (d ? { ...d, x: cp.x, y: cp.y } : d));
      // nearest-port hit test over the precomputed port list — squared
      // distance, no sqrt, no per-move graph walk (and unlike the old
      // last-match loop it snaps to the CLOSEST port)
      let near: { id: string; port: string } | null = null;
      let best = 24 * 24;
      for (const pp of dropPortsRef.current) {
        if (pp.id === id) continue;
        const dx = pp.x - cp.x, dy = pp.y - cp.y;
        const d2 = dx * dx + dy * dy;
        if (d2 < best) { best = d2; near = { id: pp.id, port: pp.port }; }
      }
      if (near) {
        nearRef.id = near.id; nearRef.port = near.port;
        setHighlightPort(near);
      } else {
        nearRef.id = ""; nearRef.port = "";
        setHighlightPort(null);
      }
    };
    const up = () => {
      window.removeEventListener("mousemove", move); window.removeEventListener("mouseup", up);
      setDragConn(null);
      if (nearRef.id) {
        link(id, nearRef.id, nearRef.port === "in" ? undefined : (nearRef.port as "A" | "B" | "C"), fromPort);
      }
      setHighlightPort(null);
    };
    window.addEventListener("mousemove", move); window.addEventListener("mouseup", up);
  }, [link, toCanvas]);
  // background pan: drag on empty canvas pans the view
  const onCanvasMouseDown = (e: React.MouseEvent) => {
    if (e.button !== 0) return;
    const tgt = e.target as Element;
    if (tgt.tagName !== "svg" && tgt.id !== "mc-bg") return;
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

  const editing = prog.nodes.find((n) => n.id === editId);
  // a selected CONNECTION opens the wire inspector (width / delete)
  const selConn = sel ? prog.conns.find((c) => c.id === sel) : null;
  // the palette, plus one placeable entry per component definition
  const pal = useMemo(() => [...PAL, ...chipPalEntries(prog.components)], [prog.components]);
  // double-click: a chip instance opens its internal circuitry (that is
  // the point of chips); anything else opens the usual edit modal
  const onNodeEdit = useCallback((id: string) => {
    const n = nodeByIdRef.current.get(id);
    if (n?.kind === "comp" && n.ref) { setChipOpen(n.ref); return; }
    setEditId(id);
  }, []);
  // the definition currently open in the chip inspector (if any), plus
  // the instance whose live values we mirror (the first on canvas)
  const chipDef = (prog.components ?? []).find((d) => d.id === chipOpen);
  const chipPrefix = chipDef
    ? (prog.nodes.find((n) => n.kind === "comp" && n.ref === chipDef.id)?.id ?? "") + "§"
    : undefined;
  // a chip edit lands in the definition AND propagates to every instance:
  // pin renames are carried onto each instance's wires so nothing dangles
  const updateDef = useCallback((next: ComponentDef) => {
    setProg((s) => {
      const prev = (s.components ?? []).find((d) => d.id === next.id);
      if (!prev) return s;
      // pins removed or flipped cannot keep their outside wires: a wire to
      // a pin that no longer exists would dangle, so it is pruned (the
      // definition edit is the authoritative side of the boundary)
      const gone = prev.nodes.filter((o) =>
        o.kind === "pin" && !next.nodes.some((m) => m.id === o.id && m.kind === "pin"));
      const flipped = next.nodes.filter((m) => {
        if (m.kind !== "pin") return false;
        const o = prev.nodes.find((x) => x.id === m.id);
        return !!o && o.kind === "pin" && o.dir !== m.dir;
      });
      const stale = [...gone, ...flipped];
      const renames = new Map<string, string>();
      for (const m of next.nodes) {
        if (m.kind !== "pin") continue;
        const old = prev.nodes.find((o) => o.id === m.id);
        if (old && (old.name ?? "") !== (m.name ?? "")) renames.set(old.name ?? "", m.name ?? "");
      }
      const instances = new Set(s.nodes.filter((n) => n.kind === "comp" && n.ref === next.id).map((n) => n.id));
      const conns = s.conns
        .filter((c) => {
          if (!instances.has(c.to) && !instances.has(c.from)) return true;
          for (const pin of stale) {
            if (pin.dir === "in" && instances.has(c.to) && c.port === (pin.name ?? "")) return false;
            if (pin.dir === "out" && instances.has(c.from) && (c.fromPort ?? "out") === (pin.name ?? "")) return false;
          }
          return true;
        })
        .map((c) => {
          if (instances.has(c.to) && renames.has(c.port ?? "")) return { ...c, port: renames.get(c.port ?? "") };
          if (instances.has(c.from) && renames.has(c.fromPort ?? "")) return { ...c, fromPort: renames.get(c.fromPort ?? "") };
          return c;
        });
      return {
        ...s,
        components: (s.components ?? []).map((d) => (d.id === next.id ? next : d)),
        conns,
      };
    });
  }, []);
  // discard a definition and every placed instance of it. A chip that is
  // itself used inside another definition cannot be discarded (that would
  // leave a dangling reference) — remove it from the outer chip first.
  const deleteDef = (id: string) => {
    const def = (prog.components ?? []).find((d) => d.id === id);
    if (!def) return;
    const users = (prog.components ?? []).filter((d) =>
      d.id !== id && d.nodes.some((n) => n.kind === "comp" && n.ref === id));
    if (users.length) {
      setErrs([`ERROR: CHIP - "${def.name}" is used inside ${users.map((d) => `"${d.name}"`).join(", ")} (remove it there first)`]);
      return;
    }
    if (!confirm(`Discard chip "${def.name}" and every placed instance?`)) return;
    setProg((s) => {
      const inst = new Set(s.nodes.filter((n) => n.kind === "comp" && n.ref === id).map((n) => n.id));
      return {
        ...s,
        nodes: s.nodes.filter((n) => !inst.has(n.id)),
        conns: s.conns.filter((c) => !inst.has(c.from) && !inst.has(c.to)),
        components: (s.components ?? []).filter((d) => d.id !== id),
      };
    });
    setChipOpen(null);
    setErrs([]);
  };
  // encapsulate the current selection (shift-click multi-select, or the
  // single selected node) into a reusable chip + one placed instance
  const doEncapsulate = () => {
    const ids = multi.size ? multi : (sel && prog.nodes.some((n) => n.id === sel) ? new Set([sel]) : new Set<string>());
    const r = encapsulate(prog, ids, chipName.trim() || "CHIP");
    if ("error" in r) { setErrs([r.error]); return; }
    setProg(r.program);
    setSel(r.instanceId);
    setMulti(new Set());
    setChipDialog(false);
    setChipOpen(r.def.id);
    setErrs([]);
  };

  const stateSnap = snap.vars;
  // These lists are derived from the runtime snapshot, not from editor
  // state. Memoizing by snapshot identity avoids rebuilding them for
  // selection, pan/zoom and debug-highlight renders.
  const memSnap = useMemo<Array<{ addr: number; value: Value }>>(
    () => Object.entries(snap.mem)
      .map(([k, v]) => ({ addr: Number(k), value: v }))
      .sort((a, b) => a.addr - b.addr),
    [snap],
  );
  const displaySnap = useMemo<Array<{ name: string; value: Value }>>(
    () => Object.entries(snap.displays).map(([name, value]) => ({ name, value })),
    [snap],
  );
  const xyPos = snap.xy;
  const heldKeys = snap.keys;

  // The node and wire lists are memoized separately from the surrounding
  // editor shell. Each node receives only the live value it renders, so a
  // snapshot publication cannot invalidate unrelated nodes.
  const connectionViews = useMemo(
    () => connGeo.map(({ c, d, mid }) => (
      <ConnectionSvg
        key={c.id}
        c={c}
        d={d}
        mid={mid}
        active={activeConns.has(c.id)}
        selected={sel === c.id}
        onSelect={selectConnection}
      />
    )),
    [connGeo, activeConns, sel, selectConnection],
  );
  const compDefsById = useMemo(
    () => new Map((prog.components ?? []).map((def) => [def.id, def])),
    [prog.components],
  );
  const compOutputPinsByRef = useMemo(() => {
    const map = new Map<string, Node[]>();
    for (const def of prog.components ?? []) {
      map.set(def.id, def.nodes.filter((pin) => pin.kind === "pin" && pin.dir === "out"));
    }
    return map;
  }, [prog.components]);
  const nodeViews = useMemo(
    () => prog.nodes.map((n) => {
      const input = n.kind === "in" ? inputReadout(n, snap) : null;
      const compDef = n.kind === "comp" ? compDefsById.get(n.ref ?? "") : undefined;
      const outputPins = n.kind === "comp" ? compOutputPinsByRef.get(n.ref ?? "") : undefined;
      const compOutputs = outputPins && outputPins.length > 1
        ? outputPins.flatMap((pin) => {
            const value = produced[`${n.id}§${pin.id}`];
            return value ? [{ pinId: pin.id, value }] : [];
          })
        : undefined;
      return (
        <NodeSvg
          key={n.id}
          n={n}
          isSel={sel === n.id || multi.has(n.id)}
          isAct={activeNodes.has(n.id)}
          pv={produced[n.id]}
          readValue={n.kind === "read" ? snap.vars[n.name ?? "_"] : undefined}
          displayValue={n.kind === "display" ? snap.displays[n.name ?? "_"] : undefined}
          xyValue={n.kind === "xy" ? snap.xy : undefined}
          ffValue={n.kind === "dff" || n.kind === "reg" ? snap.ffs[n.id] : undefined}
          inputText={input?.text}
          inputHot={input?.hot}
          compOutputs={compOutputs}
          compDef={compDef}
          hotPort={highlightPort?.id === n.id ? highlightPort.port : undefined}
          onStartDrag={startNodeDrag}
          onStartConn={startConn}
          onEdit={onNodeEdit}
        />
      );
    }),
    [
      prog.nodes, compDefsById, compOutputPinsByRef, sel, multi, activeNodes, produced, snap,
      highlightPort, startNodeDrag, startConn, onNodeEdit,
    ],
  );

  return (
    <div className="mc">
      <header className="mc-bar">
        <span className="mc-title">POLIAC</span>
        <span className="mc-meta">v0.2 · .pol</span>
        {/* §21 file operations (replaces the demo strip): LIBRARY browses
            the built-in applications + MY PROGRAMS, OPEN imports a .pol
            file, SAVE/SAVE AS persist to local storage (IndexedDB), EXPORT
            downloads the .pol bytes. The name readout shows what is on the
            canvas and where it came from. */}
        <div className="mc-file">
          <button className="mc-btn mc-btn-ghost" onClick={() => void openLibrary()} title="application library + my programs">LIBRARY</button>
          <button className="mc-btn mc-btn-ghost" onClick={() => fileInputRef.current?.click()} title="open a .pol file from disk">OPEN</button>
          <button className="mc-btn mc-btn-ghost" onClick={() => void doSave()} title={file.source === "user" ? `update "${file.name}" in MY PROGRAMS` : "save to MY PROGRAMS (will ask for a name)"}>SAVE</button>
          <button className="mc-btn mc-btn-ghost" onClick={() => { setSaveAsName(file.name === "UNTITLED" ? "" : file.name); setSaveAsOpen(true); }} title="save under a new name in MY PROGRAMS">SAVE AS</button>
          <button className="mc-btn mc-btn-ghost" onClick={doExport} title="export the current program as a .pol file">EXPORT</button>
          <span className="mc-file-name" title={
            file.source === "user" ? `${file.name} — saved in MY PROGRAMS` :
            file.source === "builtin" ? `${file.name} — built-in library program (read-only; SAVE AS keeps your own copy)` :
            file.source === "file" ? `${file.name} — opened from disk (not in MY PROGRAMS)` :
            "unsaved program"
          }>{file.source === "user" ? "◆" : file.source === "builtin" ? "▣" : file.source === "file" ? "▤" : "○"} {file.name}</span>
          <input ref={fileInputRef} type="file" accept=".pol,application/octet-stream" className="mc-file-input" onChange={(e) => void onOpenFile(e)} />
        </div>
        {/* fixed control cluster: never scrolls, never shrinks — always
            visible next to the demo strip on any screen the bar fits on */}
        <div className="mc-ctl">
          <button className="mc-btn mc-btn-warn" onClick={clear} disabled={running || debugging || looping}>CLR</button>
          <button className="mc-btn mc-btn-warn" onClick={reset} disabled={running}>RESET</button>
          {/* §22 RUN is now an animated, pausable debug mode — it does NOT
              reset the machine. Press once to start slow, inspectable,
              event-by-event execution; press again (now labelled PAUSE) to
              freeze it in place; press again (RUN) to resume from the exact
              same state. A finite flow program auto-pauses when it halts.
              Ctrl+Enter still nudges a single tick. */}
          <button className={`mc-btn ${debugging ? "mc-btn-warn" : "mc-btn-ghost"} ${debugging ? "is-on" : ""}`}
            onClick={() => (debugging ? stopDebug() : startDebug())} disabled={running || looping}
            title={debugging ? "pause animated execution (state is kept — resume or STEP continues from here)" : "RUN: animated debug execution — step tick by tick with live highlights; press to pause/resume; never resets"}>
            {running ? "…" : debugging ? "PAUSE" : "RUN"}
          </button>
          <button className="mc-btn mc-btn-ghost" onClick={stepOnce} disabled={running || debugging || looping}
            title="STEP: execute exactly one tick and animate it (no reset)">STEP</button>
          {/* ISA v3 chips: encapsulate a selection into a reusable
              component — shift-click builds the selection */}
          <button className="mc-btn mc-btn-ghost" onClick={() => { setChipName(""); setChipDialog(true); }}
            disabled={running || debugging || (multi.size === 0 && !(sel && prog.nodes.some((n) => n.id === sel)))}
            title="encapsulate the selected nodes into a reusable chip (shift-click to select multiple)">CHIP</button>
          {/* §18 execution speed: ms per tick for LOOP; MAX = budget-batched
              continuous execution. RUN/STEP is unaffected — single-step is
              the debugging path */}
          <div className="mc-speed" title="LOOP speed — ms per tick (MAX: budget-batched)">
            {SPEEDS.map((s) => (
              <button key={s.label} type="button" className={`mc-speed-btn ${speed === s.ms ? "is-on" : ""}`} style={speed === s.ms ? { borderColor: COLOR.in, color: COLOR.in } : undefined}
                onClick={() => changeSpeed(s.ms)} title={`${s.title}${looping ? " · live" : ""}`}>{s.label}</button>
            ))}
          </div>
          <button className={`mc-btn mc-btn-go ${looping ? "is-on" : ""}`} onClick={() => (looping ? stopLoop() : startLoop())} disabled={running || debugging}>{looping ? "STOP" : "LOOP"}</button>
        </div>
      </header>

      <div className="mc-main">
        <aside className="mc-side">
          <div className="mc-side-hdr">INSTRUCTIONS</div>
          {/* scrollable UP/DOWN — the palette outgrew every sane viewport
              height; header and legend stay pinned around it */}
          <div className="mc-inst-scroll">
            {PAL_GROUPS.map((g) => (
              <div key={g} className="mc-inst-group">
                <div className="mc-inst-group-hdr">{g}</div>
                {pal.filter((p) => p.group === g).map((p) => (
                  <button
                    key={p.label}
                    className="mc-inst"
                    draggable
                    onDragStart={(e) => { e.dataTransfer.setData("mc", JSON.stringify(p)); e.dataTransfer.effectAllowed = "copy"; }}
                    onDoubleClick={() => addNode(p, 280, 240)}
                    title={p.label}
                  >
                    <span className="mc-inst-glyph">{p.glyph}</span>
                    <span className="mc-inst-label">{p.label}</span>
                  </button>
                ))}
              </div>
            ))}
          </div>
          <div className="mc-side-foot">
            <div className="mc-leg"><i style={{ background: COLOR.int }} /> INT</div>
            <div className="mc-leg"><i style={{ background: COLOR.number }} /> NUM</div>
            <div className="mc-leg"><i style={{ background: COLOR.string }} /> STR</div>
            <div className="mc-leg"><i style={{ background: COLOR.list }} /> LIST</div>
            <div className="mc-leg"><i style={{ background: COLOR.read }} /> READ</div>
            <div className="mc-leg"><i style={{ background: COLOR.write }} /> WRITE</div>
            <div className="mc-leg"><i style={{ background: COLOR.load }} /> LOAD</div>
            <div className="mc-leg"><i style={{ background: COLOR.store }} /> STORE</div>
            <div className="mc-leg"><i style={{ background: COLOR.in }} /> IN</div>
            <div className="mc-leg"><i style={{ background: COLOR.file }} /> FILE</div>
            <div className="mc-leg"><i style={{ background: COLOR.if }} /> IF</div>
            <div className="mc-leg"><i style={{ background: COLOR.label }} /> LABEL</div>
            <div className="mc-leg"><i style={{ background: COLOR.jump }} /> JUMP</div>
            <div className="mc-leg"><i style={{ background: COLOR.jumpif }} /> JUMPIF</div>
            <div className="mc-leg"><i style={{ background: COLOR.display }} /> DISP</div>
            <div className="mc-leg"><i style={{ background: COLOR.xy }} /> XY</div>
          </div>
        </aside>

        <div className="mc-canvas-wrap">
          <svg
            ref={svgRef}
            className="mc-canvas"
            onMouseDown={onCanvasMouseDown}
            onDragOver={(e) => { e.preventDefault(); e.dataTransfer.dropEffect = "copy"; }}
            onDrop={(e) => {
              e.preventDefault();
              const raw = e.dataTransfer.getData("mc");
              if (!raw) return;
              const p = JSON.parse(raw) as PalEntry;
              const pos = toCanvas(e.clientX, e.clientY);
              addNode(p, pos.x, pos.y);
            }}
          >
            <defs>
              <pattern id="mc-grid" width="24" height="24" patternUnits="userSpaceOnUse">
                <circle cx="0.5" cy="0.5" r="0.6" fill="#1a2433" />
              </pattern>
              <marker id="mc-arr" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
                <path d="M0,0 L6,3 L0,6 z" fill={COLOR.conn} />
              </marker>
              <marker id="mc-arr-a" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
                <path d="M0,0 L6,3 L0,6 z" fill={COLOR.connActive} />
              </marker>
            </defs>
            <rect id="mc-bg" width="100%" height="100%" fill="url(#mc-grid)" />

            <g transform={`translate(${view.x}, ${view.y}) scale(${view.zoom})`}>
              {/* connections (geometry precomputed in connGeo). A DECLARED
                  width renders as a physically thicker bus with its bit
                  count labelled — one SVG path per bus, never N wires */}
              {connectionViews}

              {/* dragging preview */}
              {dragConn && (() => {
                const f = nodeById.get(dragConn.from);
                if (!f) return null;
                const a = port(f, dragConn.fromPort ?? "out");
                return <path d={path(a, { x: dragConn.x, y: dragConn.y })} fill="none" stroke={COLOR.connActive} strokeWidth="1.5" strokeDasharray="4 3" />;
              })()}

              {/* nodes (shared SVG renderer — also used by the chip editor) */}
              {nodeViews}
            </g>
          </svg>
        </div>

        <aside className="mc-stage">
          <div className="mc-stage-hdr">STAGE</div>
          <div className="mc-stage-sec">
            <div className="mc-stage-sub">LOCATION</div>
            {prog.nodes.some((n) => n.kind === "label")
              ? (
                <div className="mc-stage-row">
                  <span className="mc-stage-k">PC</span>
                  <span className="mc-stage-v" style={{ color: snap.pc ? COLOR.jump : COLOR.label }}>{snap.pc || "HALTED"}</span>
                </div>
              )
              : <div className="mc-stage-empty">—</div>}
          </div>
          <div className="mc-stage-sec">
            <div className="mc-stage-sub">CLOCK</div>
            <div className="mc-stage-row">
              <span className="mc-stage-k">RATE</span>
              <span className="mc-stage-v" style={{ color: COLOR.in }}>
                {snap.clock.rate === 0 ? "MAX" : `${snap.clock.rate}ms/tick`}
              </span>
            </div>
            <div className="mc-stage-row">
              <span className="mc-stage-k">CYCLE</span>
              <span className="mc-stage-v" style={{ color: COLOR.in }}>
                {snap.clock.cycleTicks}t · {snap.clock.cycleMs}ms / {snap.clock.budget}ms
              </span>
            </div>
          </div>
          <div className="mc-stage-sec">
            <div className="mc-stage-sub">STATE</div>
            {Object.keys(stateSnap).length === 0
              ? <div className="mc-stage-empty">—</div>
              : Object.entries(stateSnap).map(([k, v]) => (
                  <div key={k} className="mc-stage-row">
                    <span className="mc-stage-k">{k}</span>
                    <span className="mc-stage-v" style={{ color: COLOR[v.valueType] }}>{fmt(v)}</span>
                  </div>
                ))}
          </div>
          <div className="mc-stage-sec">
            <div className="mc-stage-sub">MEMORY</div>
            {memSnap.length === 0
              ? <div className="mc-stage-empty">—</div>
              : memSnap.map(({ addr, value }) => (
                  <div key={addr} className="mc-stage-row">
                    <span className="mc-stage-k">[{addr}]</span>
                    <span className="mc-stage-v" style={{ color: COLOR[value.valueType] }}>{fmt(value)}</span>
                  </div>
                ))}
          </div>
          <div className="mc-stage-sec">
            <div className="mc-stage-sub">FILES</div>
            {snap.files.length === 0
              ? <div className="mc-stage-empty">—</div>
              : snap.files.slice(0, 14).map((f) => (
                  <div key={f.path} className="mc-stage-row">
                    <span className="mc-stage-k">{f.path}</span>
                    <span className="mc-stage-v" style={{ color: COLOR.file }}>
                      {f.type === "dir" ? "DIR" : `${f.bytes}B${f.binary ? " BIN" : " TXT"}`}
                    </span>
                  </div>
                ))}
            {snap.files.length > 14 && (
              <div className="mc-stage-empty">+{snap.files.length - 14} more</div>
            )}
          </div>
          <div className="mc-stage-sec">
            <div className="mc-stage-sub">DISPLAY</div>
            {displaySnap.length === 0
              ? <div className="mc-stage-empty">—</div>
              : displaySnap.map(({ name, value }) => (
                  <div key={name} className="mc-stage-row">
                    <span className="mc-stage-k">{name}</span>
                    <span className="mc-stage-v" style={{ color: COLOR[value.valueType] }}>{fmt(value)}</span>
                  </div>
                ))}
          </div>
          <div className="mc-stage-sec">
            <div className="mc-stage-sub">XY</div>
            <div className="mc-xy-pad">
              {xyPos ? (
                <div className="mc-xy-dot" style={{
                  left: `${Math.max(0, Math.min(100, ((xyPos.x + 50) / 100) * 100))}%`,
                  top:  `${Math.max(0, Math.min(100, ((xyPos.y + 50) / 100) * 100))}%`,
                }} />
              ) : <div className="mc-stage-empty">—</div>}
            </div>
          </div>
          <div className="mc-stage-sec">
            <div className="mc-stage-sub">KEYS</div>
            {heldKeys.length === 0
              ? <div className="mc-stage-empty">—</div>
              : heldKeys.map((k) => (
                  <div key={k} className="mc-stage-row">
                    <span className="mc-stage-k">{k}</span>
                    <span className="mc-stage-v" style={{ color: COLOR.in }}>1</span>
                  </div>
                ))}
          </div>
        </aside>
      </div>

      <footer className="mc-out">
        <span className="mc-out-prompt">OUTPUT&gt;</span>
        {outs.length === 0 && errs.length === 0 && <span className="mc-out-empty">{running ? "executing…" : debugging ? `debug · tick ${snap.tickCount}` : looping ? `tick #${snap.tickCount}` : "—"}</span>}
        {outs.map((o, i) => (
          <span key={i} className="mc-out-val" style={{ color: COLOR[o.valueType] }}>{fmt(o)}</span>
        ))}
        {errs.map((m, i) => (
          <span key={i} className="mc-out-err">{m}</span>
        ))}
        {looping && <span className="mc-out-empty">| tick {snap.tickCount}</span>}
      </footer>

      {/* §21 application library: browse by category, load the real .pol
          programs; MY PROGRAMS lists the IndexedDB store. Machine-styled,
          not a website — same palette/typography as the editor. */}
      {libOpen && (
        <div className="mc-lib" onMouseDown={() => setLibOpen(false)}>
          <div className="mc-lib-panel" onMouseDown={(e) => e.stopPropagation()}>
            <div className="mc-lib-hdr">
              <span>LIBRARY</span>
              <button className="mc-lib-close" onClick={() => setLibOpen(false)} title="close">×</button>
            </div>
            <div className="mc-lib-scroll">
              <div className="mc-lib-cat">MY PROGRAMS</div>
              {libErr && <div className="mc-lib-err">{libErr}</div>}
              {saved === null && !libErr && <div className="mc-lib-empty">…</div>}
              {saved?.length === 0 && (
                <div className="mc-lib-empty">nothing saved yet — SAVE / SAVE AS stores the current program here (browser storage)</div>
              )}
              {saved?.map((s) => (
                <div key={s.id} className="mc-lib-row">
                  <button className="mc-lib-open" onClick={() => void openStored(s)} title="load into the editor (editable)">
                    <span className="mc-lib-name">{s.name}</span>
                    <span className="mc-lib-desc">{new Date(s.updatedAt).toLocaleString()} · {s.bytes.length} B</span>
                  </button>
                  <button className="mc-lib-del" onClick={() => void delStored(s.id)} title="delete this program">×</button>
                </div>
              ))}
              {APP_CATEGORIES.map((c) => (
                <div key={c.key} className="mc-lib-group">
                  <div className="mc-lib-cat" title={c.hint}>{c.label}</div>
                  {manifest === null && !libErr && <div className="mc-lib-empty">…</div>}
                  {manifest?.apps.filter((a) => a.cat === c.key).map((a) => (
                    <button key={a.id} className="mc-lib-open" onClick={() => void openApp(a)} title="load into the editor (editable)">
                      <span className="mc-lib-name">{a.name}</span>
                      <span className="mc-lib-desc">{a.desc}</span>
                    </button>
                  ))}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* §21 SAVE AS: name the program going into MY PROGRAMS */}
      {saveAsOpen && (
        <div className="mc-edit" onMouseDown={() => setSaveAsOpen(false)}>
          <form className="mc-edit-form" onMouseDown={(e) => e.stopPropagation()}
            onSubmit={(e) => { e.preventDefault(); void doSaveAs(saveAsName); }}>
            <div className="mc-edit-hdr">SAVE AS</div>
            <div className="mc-edit-row">
              <label>NAME</label>
              <input autoFocus className="mc-edit-input" type="text" value={saveAsName}
                onChange={(e) => setSaveAsName(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); void doSaveAs(saveAsName); } }}
                placeholder="MY PROGRAM" maxLength={64} />
              <div className="mc-edit-hint">stores the program in MY PROGRAMS (this browser) — export it as a .pol file anytime</div>
            </div>
            <div className="mc-edit-foot">
              <button type="submit" className="mc-btn mc-btn-go" disabled={!saveAsName.trim()}>SAVE</button>
              <button type="button" className="mc-btn" onClick={() => setSaveAsOpen(false)}>CANCEL</button>
            </div>
          </form>
        </div>
      )}

      {editing && (
        <EditNode editing={editing}
          defName={editing.kind === "comp" ? (prog.components ?? []).find((d) => d.id === editing.ref)?.name : undefined}
          onClose={() => setEditId(null)}
          setName={setName} setValue={setValue} setOp={setOp}
          setWidth={setWidth} setIndex={setIndex} setDir={setDir}
          onOpenChip={(id) => { const n = nodeById.get(id); if (n?.ref) setChipOpen(n.ref); }} />
      )}

      {/* wire inspector: click a connection to declare (or clear) its bus
          width. "word" = the legacy untyped wire; a declared width makes
          it a typed bus — unsigned, range-checked, drawn thicker */}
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
                {/* any width 1..32 is legal (the parts support arbitrary
                    bus widths); the buttons are just the common sizes */}
                <input className="mc-edit-input mc-edit-bits" type="number" min={1} max={32}
                  title="custom width in bits (1..32)"
                  placeholder="n"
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
                unsigned integers only, range-checked end to end, drawn thicker with a ×N label.
              </div>
            </div>
            <div className="mc-edit-foot">
              <button type="button" className="mc-btn mc-btn-warn" onClick={() => { delConn(selConn.id); setSel(null); }}>DELETE</button>
              <button type="button" className="mc-btn" onClick={() => setSel(null)}>CLOSE</button>
            </div>
          </form>
        </div>
      )}

      {/* encapsulate a selection into a reusable chip */}
      {chipDialog && (
        <div className="mc-edit" onMouseDown={() => setChipDialog(false)}>
          <form className="mc-edit-form" onMouseDown={(e) => e.stopPropagation()}
            onSubmit={(e) => { e.preventDefault(); doEncapsulate(); }}>
            <div className="mc-edit-hdr">MAKE CHIP</div>
            <div className="mc-edit-row">
              <label>NAME</label>
              <input autoFocus className="mc-edit-input" type="text" value={chipName}
                onChange={(e) => setChipName(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); doEncapsulate(); } }}
                placeholder="FULL ADDER" maxLength={16} />
              <div className="mc-edit-hint">
                the selected {(multi.size || (sel ? 1 : 0))} nodes and every wire between them
                become a reusable component; the wires that crossed the selection become
                its input/output legs. Open any instance to inspect the circuitry.
              </div>
            </div>
            <div className="mc-edit-foot">
              <button type="submit" className="mc-btn mc-btn-go">ENCAPSULATE</button>
              <button type="button" className="mc-btn" onClick={() => setChipDialog(false)}>CANCEL</button>
            </div>
          </form>
        </div>
      )}

      {/* the chip inspector: real internal circuitry, editable */}
      {chipDef && (
        <ChipEditor
          key={chipDef.id}
          def={chipDef}
          defs={prog.components ?? []}
          snap={snap}
          produced={produced}
          activeNodes={activeNodes}
          activeConns={activeConns}
          prefix={chipPrefix}
          updateDef={updateDef}
          onDelete={() => deleteDef(chipDef.id)}
          onClose={() => setChipOpen(null)}
        />
      )}
    </div>
  );
}
