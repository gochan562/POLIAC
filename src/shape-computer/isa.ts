// The POLIAC instruction set (ISA v2 — BASELINE §20).
//
// ONE source of truth for what each node type IS: its input ports, its
// role in the machine, its op vocabulary, and its error messages. The
// three consumers all derive from this module instead of keeping private
// copies of the same knowledge:
//
//   evaluator.ts — firing readiness ("all declared inputs arrived")
//                  and the waiting/no-input error messages
//   runtime.ts   — which nodes are seeded sources (inject())
//   Machine.tsx  — which ports a wire may land on (inputPorts) and the
//                  op pickers in the edit modal
//
// The set: 16 node kinds, grouped by role.
//
//   SOURCES (seed each tick; no inputs)
//     value    a constant of any type — int, number, string, list
//     read     variable read (static name; tick-start view)
//     in       hardware input read — name is "DEV:CHANNEL"
//              (KEY:RIGHT, KEYEV:LAST, MOUSE:X, TIME:MS — the one node
//              behind which ALL input devices live; new hardware adds
//              channels, never node kinds)
//     label    names a region; produces its own name string
//
//   COMPUTE (pure; one value out)
//     operator binary ALU: add/sub/multiply/divide (numeric; add also
//              string-concat and list-concat) and lt/gt/eq/neq (→ 1/0)
//     if       value mux: in (numeric, nonzero = true) ? A : B
//     load     state read by VALUE address: a non-negative integer
//              addresses a memory cell, a string addresses a named
//              variable — ONE state space, two address forms
//     file     disk op that produces a value (read/list/exists) or
//              commits a mutation (write/delete/rename/mkdir)
//
//   SINKS (effects; fire once when inputs complete; commits land after
//   the tick — state exists at tick boundaries)
//     write    variable write (static name)
//     store    state write by VALUE address (int → cell, string → variable)
//     print    console output (the OUTPUT strip)
//     display  named output register (the STAGE readouts)
//     xy       plotter output (x, y — the XY trace)
//     gfx      display command: cls/pen/px/rect/line/circle/text
//
//   CONTROL
//     label/jump/jumpif — regions + the program counter (§12);
//              jump = jumpif with a constant-true condition (kept: both
//              are canonical, and a self-jump is how a region loops)
//
// read/write are the static-address face of load/store: read "x" is
// load with the constant address "x", write "x" v is store at "x". One
// state space, four nodes — ergonomic names for hands, computed
// addresses for algorithms.

import type { FileOp, GfxOp, Node, Operator } from "./types";

export type PortName = "A" | "B" | "C" | "in";

// One declared input. `optional` marks ports whose absence is legal:
// jumpif's B — a false condition with no B target falls off the program
// (halt) instead of erroring.
export type PortSpec = {
    port: PortName;
    label: string;
    optional?: boolean;
};

// ---- op vocabularies (the modal's op pickers) ----

export const OPERATORS: readonly Operator[] =
    ["add", "sub", "multiply", "divide", "lt", "gt", "eq", "neq"];

export const GFX_OPS: readonly GfxOp[] =
    ["cls", "pen", "px", "rect", "line", "circle", "text"];

export const FILE_OPS: readonly FileOp[] =
    ["read", "write", "delete", "rename", "mkdir", "list", "exists"];

// ---- hardware input channels (the `in` node's namespace) ----
// name = "DEV:CHANNEL", uppercased on read. Unknown device or channel
// reads int 0 — lenient I/O, the documented read philosophy: input
// hardware never errors, it just has nothing to say.
export const INPUT_DEVICES: readonly { dev: string; channels: string; hint: string }[] = [
    { dev: "KEY",   channels: "RIGHT, LEFT, UP, DOWN, SPACE, A..Z, 0..9…", hint: "key held right now (level, 1/0)" },
    { dev: "KEYEV", channels: "LAST or a key name",                        hint: "key pressed THIS tick (edge; LAST = its name, a string)" },
    { dev: "MOUSE", channels: "X, Y, L, M, R, CLK",                        hint: "mouse position / buttons / click edge" },
    { dev: "TIME",  channels: "TICKS, MS, SEC, DT",                        hint: "machine clock channels" },
];

export function parseChannel(name: string): { dev: string; ch: string } | null {
    const i = name.indexOf(":");
    if (i < 1) return null; // no "DEV:" prefix — not a channel
    return { dev: name.slice(0, i).trim().toUpperCase(), ch: name.slice(i + 1).trim().toUpperCase() };
}

// ---- roles ----

// Nodes that seed every tick: constants, runtime-injected reads (read,
// in) and labels (their own name string — the jump-target namespace).
export function isSource(n: Pick<Node, "kind">): boolean {
    return n.kind === "value" || n.kind === "read" || n.kind === "in" || n.kind === "label";
}

// Effect nodes: their firing IS the point (no value flows onward).
export function isSink(n: Pick<Node, "kind">): boolean {
    return n.kind === "write" || n.kind === "store" || n.kind === "print" ||
        n.kind === "display" || n.kind === "xy" || n.kind === "gfx";
}

// ---- the port table ----
// Which inputs a node needs before it can fire. Op-aware for file and
// gfx. Sources have none — they seed.

const OP_PORTS: Record<Operator, readonly PortSpec[]> = {
    add:      [{ port: "A", label: "left" }, { port: "B", label: "right" }],
    sub:      [{ port: "A", label: "left" }, { port: "B", label: "right" }],
    multiply: [{ port: "A", label: "left" }, { port: "B", label: "right" }],
    divide:   [{ port: "A", label: "left" }, { port: "B", label: "right" }],
    lt:       [{ port: "A", label: "left" }, { port: "B", label: "right" }],
    gt:       [{ port: "A", label: "left" }, { port: "B", label: "right" }],
    eq:       [{ port: "A", label: "left" }, { port: "B", label: "right" }],
    neq:      [{ port: "A", label: "left" }, { port: "B", label: "right" }],
};

const FILE_PORTS: Record<FileOp, readonly PortSpec[]> = {
    read:   [{ port: "A", label: "path" }],
    write:  [{ port: "A", label: "path" }, { port: "B", label: "data" }],
    delete: [{ port: "A", label: "path" }],
    rename: [{ port: "A", label: "from" }, { port: "B", label: "to" }],
    mkdir:  [{ port: "A", label: "path" }],
    list:   [{ port: "A", label: "path" }],
    exists: [{ port: "A", label: "path" }],
};

const GFX_PORTS: Record<GfxOp, readonly PortSpec[]> = {
    cls:   [{ port: "in", label: "fire" }],
    pen:   [{ port: "in", label: "color" }],
    px:    [{ port: "A", label: "x" }, { port: "B", label: "y" }],
    rect:  [{ port: "A", label: "x" }, { port: "B", label: "y" }, { port: "C", label: "w" }, { port: "in", label: "h" }],
    line:  [{ port: "A", label: "x1" }, { port: "B", label: "y1" }, { port: "C", label: "x2" }, { port: "in", label: "y2" }],
    circle: [{ port: "A", label: "cx" }, { port: "B", label: "cy" }, { port: "C", label: "r" }],
    text:  [{ port: "A", label: "x" }, { port: "B", label: "y" }, { port: "in", label: "string" }],
};

// The port order in each list is also the drawing order in the editor.
export function inputsOf(n: Pick<Node, "kind" | "op">): readonly PortSpec[] {
    switch (n.kind) {
        case "value":
        case "read":
        case "in":
        case "label":
            return [];
        case "operator":
            return OP_PORTS[(n.op as Operator) ?? "add"] ?? OP_PORTS.add;
        case "if":
            return [{ port: "in", label: "cond" }, { port: "A", label: "true" }, { port: "B", label: "false" }];
        case "jump":
            return [{ port: "in", label: "fire" }, { port: "A", label: "target" }];
        case "jumpif":
            return [
                { port: "in", label: "cond" },
                { port: "A", label: "true" },
                { port: "B", label: "false", optional: true },
            ];
        case "load":
            return [{ port: "A", label: "address" }];
        case "store":
            return [{ port: "A", label: "address" }, { port: "B", label: "value" }];
        case "xy":
            return [{ port: "A", label: "x" }, { port: "B", label: "y" }];
        case "file":
            return FILE_PORTS[(n.op as FileOp) ?? "read"] ?? FILE_PORTS.read;
        case "gfx":
            return GFX_PORTS[(n.op as GfxOp) ?? "cls"] ?? GFX_PORTS.cls;
        case "write":
        case "print":
        case "display":
            return [{ port: "in", label: "value" }];
    }
}

// Fire readiness: every non-optional declared input has arrived.
export function ready(n: Pick<Node, "kind" | "op">, ps: { A?: unknown; B?: unknown; C?: unknown; in?: unknown }): boolean {
    return inputsOf(n).every((p) => p.optional || ps[p.port] !== undefined);
}

// ---- error vocabulary (single format: ERROR: NAME - ...) ----
// NAME is op-based where the op IS the node (ADD, FREAD, GFX RECT),
// kind-based otherwise (IF, JUMP, LOAD…).

export function nodeName(n: Pick<Node, "kind" | "op">): string {
    if (n.kind === "operator") return String(n.op ?? "").toUpperCase();
    if (n.kind === "file") return `F${String(n.op ?? "").toUpperCase()}`;
    if (n.kind === "gfx") return `GFX ${String(n.op ?? "").toUpperCase()}`;
    return n.kind.toUpperCase();
}

// "waiting for N input(s)" — the message a node reports when the tick
// ended with incomplete inputs. Optional ports never count as missing.
export function waitingFor(n: Pick<Node, "kind" | "op">, ps: { A?: unknown; B?: unknown; C?: unknown; in?: unknown }): string {
    const need = inputsOf(n);
    const missing = need.filter((p) => !p.optional && ps[p.port] === undefined).length;
    // legacy detail suffixes kept: they say WHAT the node is missing
    const detail =
        n.kind === "jump" ? " (activation, target)" :
        n.kind === "jumpif" ? " (condition, true-target)" :
        n.kind === "load" ? " (address)" : "";
    return `ERROR: ${nodeName(n)} - waiting for ${missing} input${missing === 1 ? "" : "s"}${detail}`;
}

// The message for an input-less sink that never fired.
export function noInput(n: Pick<Node, "kind" | "op">): string {
    return `ERROR: ${nodeName(n)} - no input`;
}
