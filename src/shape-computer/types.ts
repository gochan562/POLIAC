// POLIAC Type Definitions
// This file contains type definitions for the POLIAC module,
// which is responsible for calculating and managing shapes
import type { FsOp } from "./fs";

export type ValueType = "int" | "number" | "string" | "list";

export type Value = {
    valueType: ValueType;
    //scalar
    value?: number |string;
    //lists
    items?: Value[];
};

// The node kinds of the POLIAC ISA v2 (§20 — see isa.ts, the
// single source of truth for ports, roles and error vocabulary):
//
//   sources:  value (any constant), read (variable), in (hardware input
//             channel "DEV:CHANNEL"), label (region name)
//   compute:  operator (8 binary ALU ops), if (value mux), load (state
//             read by value address), file (disk op)
//   sinks:    write, store (state write by value address), print,
//             display, xy, gfx (display command)
//   control:  label, jump, jumpif (regions + program counter)
//
// `in` replaced the four former input-hardware kinds (key/keyev/mouse/
// time — identical contracts, four shapes); `list` folded into `value`
// (a list-typed constant); read/write/load/store share ONE state space:
// a string address names a variable, a non-negative integer addresses a
// memory cell.
export type NodeKind =
    | "value" | "operator" | "print"
    | "read" | "write"
    | "in" // hardware input read (§15/§18): "DEV:CHANNEL" — KEY, KEYEV, MOUSE, TIME
    | "load" | "store"
    | "file" // virtual filesystem ops (§17)
    | "if"
    | "label" | "jump" | "jumpif"
    | "display" | "xy"
    | "gfx";

export type Operator = "add" | "sub" | "multiply" | "divide" | "lt" | "gt" | "eq" | "neq";

// Virtual filesystem operations (§17). One `file` node performs one op;
// the disk is a directory tree owned by the Runtime (see fs.ts). Reads
// (read/list/exists) resolve against the tick-start disk; mutations
// (write/delete/rename/mkdir) commit after the tick like writes/stores.
export type FileOp = "read" | "write" | "delete" | "rename" | "mkdir" | "list" | "exists";

// Virtual display commands (§14). One `gfx` node emits exactly one command;
// the Runtime rasterizes them into the framebuffer AFTER the tick, in
// emission (BFS) order — the commands of a tick form a little sequential
// program (painter's algorithm: later commands overwrite earlier ones).
// Colors are NOT part of drawing commands: everything draws with the VM's
// current pen (default 7), set by the `pen` command — a pen command takes
// effect for commands emitted after it, even within the same tick.
export type GfxOp = "cls" | "pen" | "px" | "rect" | "line" | "circle" | "text";

export type GfxCmd =
    | { op: "cls" }                                    // clear the whole screen to color 0
    | { op: "pen"; color: number }                     // set the drawing color (palette index 0..15)
    | { op: "px"; x: number; y: number }               // single pixel
    | { op: "rect"; x: number; y: number; w: number; h: number } // filled rectangle
    | { op: "line"; x1: number; y1: number; x2: number; y2: number } // Bresenham line
    | { op: "circle"; cx: number; cy: number; r: number }          // midpoint circle outline
    | { op: "text"; x: number; y: number; s: string };             // 5×7 font, 6px advance

export type Node = {
    id : string;
    kind: NodeKind;
    x: number;
    y: number;
    //value nodes
    value?: Value;
    //operator / gfx / file nodes
    op?: Operator | GfxOp | FileOp;
    name?: string;
};

export type Connection = {
  id: string
  from: string
  to: string
  port?: "A" | "B" | "C" | "in"
}

// The unified state view handed to evaluate(): ONE address space where
// a NUMBER key is a memory cell and a STRING key is a named variable
// (read/write/load/store all resolve here). Read-only, tick-start;
// stores commit back in the Runtime after the tick (same as write).
export type Mem = ReadonlyMap<number | string, Value>;

export type Program = { nodes: Node[]; conns : Connection[]};

//Execution events for visualization
export type Ev =
| {type: "node"; id: string} //activate
| {type: "conn"; id: string} //activate
| {type: "produce"; id: string; value: Value}
| {type: "out"; value: Value}
| {type: "err"; msg: string; id?: string}
| {type: "write"; name: string; value: Value}
| {type: "store"; addr: number | string; value: Value}
| {type: "display"; name: string; value: Value}
| {type: "jump"; id: string; target: string}
| {type: "xy"; x: number; y: number}
| {type: "gfx"; id: string; cmd: GfxCmd};

export type Result = {
    evs : Ev[];
    outs : Value[];
    errs : string[];
    produced: Record<string, Value>; //map of node id to produced value
    writes: Array<{name: string; value: Value}>;
    stores: Array<{addr: number | string; value: Value}>;
    // committed filesystem mutations, in acceptance (BFS emission) order —
    // the Runtime replays them on the live disk after the tick (§17)
    fsops: FsOp[];
    displays: Array<{ name: string; value: Value}>;
    // display commands emitted this tick; the Runtime rasterizes them into
    // the framebuffer after evaluation (same commit discipline as writes)
    gfx: GfxCmd[];
    xy: { x:number; y: number} | null;
    // next control location (label name) when a jump fired this tick;
    // absent when no jump fired — a flow program then halts (see §12)
    pc?: string;
};
