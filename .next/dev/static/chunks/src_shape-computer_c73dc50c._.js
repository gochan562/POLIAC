(globalThis.TURBOPACK || (globalThis.TURBOPACK = [])).push([typeof document === "object" ? document.currentScript : undefined,
"[project]/src/shape-computer/isa.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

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
__turbopack_context__.s([
    "BUS_WIDTHS",
    ()=>BUS_WIDTHS,
    "FILE_OPS",
    ()=>FILE_OPS,
    "GATE_OPS",
    ()=>GATE_OPS,
    "GFX_OPS",
    ()=>GFX_OPS,
    "INPUT_DEVICES",
    ()=>INPUT_DEVICES,
    "MAX_BUS",
    ()=>MAX_BUS,
    "OPERATORS",
    ()=>OPERATORS,
    "asBit",
    ()=>asBit,
    "bitOf",
    ()=>bitOf,
    "busMax",
    ()=>busMax,
    "inWidthReq",
    ()=>inWidthReq,
    "inputsOf",
    ()=>inputsOf,
    "isBusWidth",
    ()=>isBusWidth,
    "isSink",
    ()=>isSink,
    "isSource",
    ()=>isSource,
    "noInput",
    ()=>noInput,
    "nodeName",
    ()=>nodeName,
    "outPinsOf",
    ()=>outPinsOf,
    "parseChannel",
    ()=>parseChannel,
    "ready",
    ()=>ready,
    "staticOutWidth",
    ()=>staticOutWidth,
    "waitingFor",
    ()=>waitingFor
]);
const OPERATORS = [
    "add",
    "sub",
    "multiply",
    "divide",
    "lt",
    "gt",
    "eq",
    "neq"
];
const GFX_OPS = [
    "cls",
    "pen",
    "px",
    "rect",
    "line",
    "circle",
    "text"
];
const FILE_OPS = [
    "read",
    "write",
    "delete",
    "rename",
    "mkdir",
    "list",
    "exists"
];
const GATE_OPS = [
    "and",
    "or",
    "not",
    "xor",
    "nand",
    "nor",
    "xnor"
];
const MAX_BUS = 32;
const BUS_WIDTHS = [
    1,
    4,
    8,
    16,
    32
];
const isBusWidth = (w)=>typeof w === "number" && Number.isInteger(w) && w >= 1 && w <= MAX_BUS;
const busMax = (w)=>Math.pow(2, w) - 1;
const bitOf = (v, i)=>Math.floor(v / Math.pow(2, i)) % 2;
const asBit = (v)=>{
    if (!v || !num(v)) return null;
    const n = asNum(v);
    return n === 0 || n === 1 ? n : null;
};
function num(v) {
    return !!v && (v.valueType === "int" || v.valueType === "number");
}
function asNum(v) {
    return typeof v.value === "number" ? v.value : parseFloat(String(v.value));
}
const INPUT_DEVICES = [
    {
        dev: "KEY",
        channels: "RIGHT, LEFT, UP, DOWN, SPACE, A..Z, 0..9…",
        hint: "key held right now (level, 1/0)"
    },
    {
        dev: "KEYEV",
        channels: "LAST or a key name",
        hint: "key pressed THIS tick (edge; LAST = its name, a string)"
    },
    {
        dev: "MOUSE",
        channels: "X, Y, L, M, R, CLK",
        hint: "mouse position / buttons / click edge"
    },
    {
        dev: "TIME",
        channels: "TICKS, MS, SEC, DT",
        hint: "machine clock channels"
    }
];
function parseChannel(name) {
    const i = name.indexOf(":");
    if (i < 1) return null; // no "DEV:" prefix — not a channel
    return {
        dev: name.slice(0, i).trim().toUpperCase(),
        ch: name.slice(i + 1).trim().toUpperCase()
    };
}
function isSource(n) {
    return n.kind === "value" || n.kind === "read" || n.kind === "in" || n.kind === "label";
}
function isSink(n) {
    return n.kind === "write" || n.kind === "store" || n.kind === "print" || n.kind === "display" || n.kind === "xy" || n.kind === "gfx";
}
// ---- the port table ----
// Which inputs a node needs before it can fire. Op-aware for file and
// gfx. Sources have none — they seed.
const OP_PORTS = {
    add: [
        {
            port: "A",
            label: "left"
        },
        {
            port: "B",
            label: "right"
        }
    ],
    sub: [
        {
            port: "A",
            label: "left"
        },
        {
            port: "B",
            label: "right"
        }
    ],
    multiply: [
        {
            port: "A",
            label: "left"
        },
        {
            port: "B",
            label: "right"
        }
    ],
    divide: [
        {
            port: "A",
            label: "left"
        },
        {
            port: "B",
            label: "right"
        }
    ],
    lt: [
        {
            port: "A",
            label: "left"
        },
        {
            port: "B",
            label: "right"
        }
    ],
    gt: [
        {
            port: "A",
            label: "left"
        },
        {
            port: "B",
            label: "right"
        }
    ],
    eq: [
        {
            port: "A",
            label: "left"
        },
        {
            port: "B",
            label: "right"
        }
    ],
    neq: [
        {
            port: "A",
            label: "left"
        },
        {
            port: "B",
            label: "right"
        }
    ]
};
const FILE_PORTS = {
    read: [
        {
            port: "A",
            label: "path"
        }
    ],
    write: [
        {
            port: "A",
            label: "path"
        },
        {
            port: "B",
            label: "data"
        }
    ],
    delete: [
        {
            port: "A",
            label: "path"
        }
    ],
    rename: [
        {
            port: "A",
            label: "from"
        },
        {
            port: "B",
            label: "to"
        }
    ],
    mkdir: [
        {
            port: "A",
            label: "path"
        }
    ],
    list: [
        {
            port: "A",
            label: "path"
        }
    ],
    exists: [
        {
            port: "A",
            label: "path"
        }
    ]
};
const GFX_PORTS = {
    cls: [
        {
            port: "in",
            label: "fire"
        }
    ],
    pen: [
        {
            port: "in",
            label: "color"
        }
    ],
    px: [
        {
            port: "A",
            label: "x"
        },
        {
            port: "B",
            label: "y"
        }
    ],
    rect: [
        {
            port: "A",
            label: "x"
        },
        {
            port: "B",
            label: "y"
        },
        {
            port: "C",
            label: "w"
        },
        {
            port: "in",
            label: "h"
        }
    ],
    line: [
        {
            port: "A",
            label: "x1"
        },
        {
            port: "B",
            label: "y1"
        },
        {
            port: "C",
            label: "x2"
        },
        {
            port: "in",
            label: "y2"
        }
    ],
    circle: [
        {
            port: "A",
            label: "cx"
        },
        {
            port: "B",
            label: "cy"
        },
        {
            port: "C",
            label: "r"
        }
    ],
    text: [
        {
            port: "A",
            label: "x"
        },
        {
            port: "B",
            label: "y"
        },
        {
            port: "in",
            label: "string"
        }
    ]
};
const GATE_PORTS = {
    and: [
        {
            port: "A",
            label: "a"
        },
        {
            port: "B",
            label: "b"
        }
    ],
    or: [
        {
            port: "A",
            label: "a"
        },
        {
            port: "B",
            label: "b"
        }
    ],
    xor: [
        {
            port: "A",
            label: "a"
        },
        {
            port: "B",
            label: "b"
        }
    ],
    nand: [
        {
            port: "A",
            label: "a"
        },
        {
            port: "B",
            label: "b"
        }
    ],
    nor: [
        {
            port: "A",
            label: "a"
        },
        {
            port: "B",
            label: "b"
        }
    ],
    xnor: [
        {
            port: "A",
            label: "a"
        },
        {
            port: "B",
            label: "b"
        }
    ],
    not: [
        {
            port: "in",
            label: "in"
        }
    ]
};
function inputsOf(n) {
    switch(n.kind){
        case "value":
        case "read":
        case "in":
        case "label":
        case "comp":
            return [];
        case "operator":
            return OP_PORTS[n.op ?? "add"] ?? OP_PORTS.add;
        case "gate":
            return GATE_PORTS[n.op ?? "and"] ?? GATE_PORTS.and;
        case "if":
            return [
                {
                    port: "in",
                    label: "cond"
                },
                {
                    port: "A",
                    label: "true"
                },
                {
                    port: "B",
                    label: "false"
                }
            ];
        case "jump":
            return [
                {
                    port: "in",
                    label: "fire"
                },
                {
                    port: "A",
                    label: "target"
                }
            ];
        case "jumpif":
            return [
                {
                    port: "in",
                    label: "cond"
                },
                {
                    port: "A",
                    label: "true"
                },
                {
                    port: "B",
                    label: "false",
                    optional: true
                }
            ];
        case "load":
            return [
                {
                    port: "A",
                    label: "address"
                }
            ];
        case "store":
            return [
                {
                    port: "A",
                    label: "address"
                },
                {
                    port: "B",
                    label: "value"
                }
            ];
        case "xy":
            return [
                {
                    port: "A",
                    label: "x"
                },
                {
                    port: "B",
                    label: "y"
                }
            ];
        case "file":
            return FILE_PORTS[n.op ?? "read"] ?? FILE_PORTS.read;
        case "gfx":
            return GFX_PORTS[n.op ?? "cls"] ?? GFX_PORTS.cls;
        case "write":
        case "print":
        case "display":
            return [
                {
                    port: "in",
                    label: "value"
                }
            ];
        // ---- hardware primitives (ISA v3) ----
        case "dff":
            return [
                {
                    port: "A",
                    label: "D"
                },
                {
                    port: "B",
                    label: "clk"
                }
            ];
        case "reg":
            return [
                {
                    port: "A",
                    label: "data"
                },
                {
                    port: "B",
                    label: "load"
                }
            ];
        case "mux":
            return [
                {
                    port: "in",
                    label: "sel"
                },
                {
                    port: "A",
                    label: "data0"
                },
                {
                    port: "B",
                    label: "data1"
                }
            ];
        case "demux":
            return [
                {
                    port: "in",
                    label: "data"
                },
                {
                    port: "A",
                    label: "sel"
                }
            ];
        case "split":
            return [
                {
                    port: "in",
                    label: "bus"
                }
            ];
        case "join":
            return [
                {
                    port: "A",
                    label: "low"
                },
                {
                    port: "B",
                    label: "high"
                }
            ];
        case "slice":
            return [
                {
                    port: "in",
                    label: "bus"
                }
            ];
        case "pin":
            return [
                {
                    port: "in",
                    label: "in"
                }
            ];
    }
}
function ready(n, ps) {
    return inputsOf(n).every((p)=>p.optional || ps[p.port] !== undefined);
}
function outPinsOf(n) {
    switch(n.kind){
        case "dff":
            return [
                "Q",
                "nQ"
            ];
        case "reg":
            return [
                "Q"
            ]; // a register's word out, named like a DFF's
        case "demux":
            return [
                "Y0",
                "Y1"
            ];
        case "split":
            {
                const w = n.width ?? 1;
                return Array.from({
                    length: isBusWidth(w) ? w : 1
                }, (_, i)=>`b${i}`);
            }
        default:
            return [
                "out"
            ];
    }
}
function staticOutWidth(n) {
    switch(n.kind){
        case "gate":
        case "dff":
        case "split":
            return 1;
        case "reg":
        case "slice":
            return isBusWidth(n.width) ? n.width : null;
        default:
            return null;
    }
}
function inWidthReq(n, port) {
    switch(n.kind){
        case "gate":
        case "dff":
            return {
                bits: 1,
                strict: false
            };
        case "mux":
            return port === "in" ? {
                bits: 1,
                strict: false
            } : null;
        case "demux":
            return port === "A" ? {
                bits: 1,
                strict: false
            } : null;
        case "reg":
            return port === "A" ? isBusWidth(n.width) ? {
                bits: n.width,
                strict: true
            } : null : {
                bits: 1,
                strict: false
            };
        case "split":
            return isBusWidth(n.width) ? {
                bits: n.width,
                strict: true
            } : null;
        // slice taps a field of a possibly WIDER bus — the ≥ index+width
        // check happens at fire time, where the delivered wire width is known
        default:
            return null; // join checks both declared widths at fire
    }
}
function nodeName(n) {
    if (n.kind === "operator") return String(n.op ?? "").toUpperCase();
    if (n.kind === "file") return `F${String(n.op ?? "").toUpperCase()}`;
    if (n.kind === "gfx") return `GFX ${String(n.op ?? "").toUpperCase()}`;
    if (n.kind === "gate") return String(n.op ?? "").toUpperCase();
    if (n.kind === "pin") return n.dir === "out" ? "PIN.OUT" : "PIN.IN";
    return n.kind.toUpperCase();
}
function waitingFor(n, ps) {
    const need = inputsOf(n);
    const missing = need.filter((p)=>!p.optional && ps[p.port] === undefined).length;
    // legacy detail suffixes kept: they say WHAT the node is missing
    const detail = n.kind === "jump" ? " (activation, target)" : n.kind === "jumpif" ? " (condition, true-target)" : n.kind === "load" ? " (address)" : "";
    return `ERROR: ${nodeName(n)} - waiting for ${missing} input${missing === 1 ? "" : "s"}${detail}`;
}
function noInput(n) {
    return `ERROR: ${nodeName(n)} - no input`;
}
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/src/shape-computer/graph.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

// The compiled graph — one immutable analysis of a Program, cached by
// object identity.
//
// The evaluator used to re-derive the same structural facts on every
// tick: hasCycle() rebuilt a `conns.filter()` adjacency per node,
// activeSet() re-scanned the whole connection array in a loop until a
// backward-dependency fixpoint, and the BFS resolved fan-out with
// `conns.filter(c => c.from === id)` per dequeued node — O(N·C) per tick
// on large graphs. This module computes all of it ONCE per program
// version:
//
//   nodeById   id → Node
//   outOf      id → outgoing connections (array order preserved — it is
//              semantic: BFS delivery and event order follow it)
//   inTo       id → incoming connections
//   cycle      first node on a wire cycle, or null
//   active(e)  the label-e region set (cached per entry label)
//
// Caching contract: a WeakMap keyed on the Program OBJECT. Programs are
// treated as immutable — the editor replaces the object on every edit and
// the Runtime keeps one instance between edits, so a live edit can never
// execute a stale graph (a new object compiles fresh). NO execution
// state or values live here: only structure.
//
// Component instances (kind "comp") are expanded here too: the flat
// program is what the evaluator sees. Inner ids are prefixed
// `${instanceId}§${innerId}` so the editor can map events back to the
// owning instance. Boundary `pin` nodes SURVIVE expansion as ordinary
// pass-through nodes (a chip's legs are physical elements: an input leg
// forwards the value it receives inward, an output leg forwards outward)
// — expansion stays a simple recursive rewrite, works for arbitrarily
// nested chips, and keeps every internal wire inspectable. Expansion is
// cycle-checked (a chip containing itself, directly or transitively, is
// an error, never infinite recursion) and depth-limited.
__turbopack_context__.s([
    "compileGraph",
    ()=>compileGraph,
    "expandProgram",
    ()=>expandProgram,
    "getCompiled",
    ()=>getCompiled
]);
const MAX_EXPAND_DEPTH = 32;
// control flow is top-level only (§12): labels name regions of THE
// program; two instances of one chip could not share a label namespace
const CONTROL_KINDS = new Set([
    "label",
    "jump",
    "jumpif"
]);
const isLegIn = (n)=>n.kind === "pin" && n.dir === "in";
const isLegOut = (n)=>n.kind === "pin" && n.dir === "out";
// pin lookup per definition (legs are top-level nodes of the def)
function pinIndex(def) {
    const ins = new Map(), outs = new Map();
    for (const n of def.nodes){
        if (n.kind !== "pin") continue;
        (n.dir === "out" ? outs : ins).set(n.name ?? "", n);
    }
    return {
        ins,
        outs
    };
}
// Recursively expand a node/conn list into `acc`, inlining every comp
// instance. `prefix` namespaces the ids of THIS level's nodes; an
// instance nests its contents under `${prefix}${instanceId}§`.
function expandInto(nodes, conns, defs, prefix, seen, depth, acc) {
    if (depth > MAX_EXPAND_DEPTH) return {
        msg: `ERROR: COMPONENT - nested deeper than ${MAX_EXPAND_DEPTH} levels`
    };
    const compNodes = new Map();
    for (const n of nodes){
        if (n.kind !== "comp") continue;
        compNodes.set(n.id, n);
        const def = defs.get(n.ref ?? "");
        if (!def) return {
            msg: `ERROR: COMPONENT - unknown component "${n.ref ?? "?"}"`,
            id: `${prefix}${n.id}`
        };
        if (seen.has(def.id)) return {
            msg: `ERROR: COMPONENT - recursive definition "${def.name}"`,
            id: `${prefix}${n.id}`
        };
        seen.add(def.id);
        const e = expandInto(def.nodes, def.conns, defs, `${prefix}${n.id}§`, seen, depth + 1, acc);
        seen.delete(def.id);
        if (e) return e;
    }
    for (const n of nodes){
        if (n.kind === "comp") continue; // replaced by its contents
        if (CONTROL_KINDS.has(n.kind) && prefix !== "") return {
            msg: `ERROR: COMPONENT - "${n.kind}" inside a component (control flow is top-level only)`,
            id: `${prefix}${n.id}`
        };
        acc.nodes.push(prefix === "" ? n : {
            ...n,
            id: `${prefix}${n.id}`
        });
    }
    // wires. Instance boundary wires are redirected to the expanded pin
    // legs (pass-through nodes); every other wire is kept as-is, with
    // this level's prefix applied to both endpoints (and the id, so two
    // instances of one chip never share event ids).
    const remap = (c)=>prefix === "" ? c : {
            ...c,
            from: `${prefix}${c.from}`,
            to: `${prefix}${c.to}`,
            id: `${prefix}${c.id}`
        };
    if (compNodes.size === 0) {
        for (const c of conns)acc.conns.push(remap(c));
        return null;
    }
    const pins = new Map();
    for (const n of compNodes.values()){
        pins.set(n.id, pinIndex(defs.get(n.ref ?? "")));
    }
    for (const c of conns){
        const toInst = compNodes.get(c.to);
        const fromInst = compNodes.get(c.from);
        if (!toInst && !fromInst) {
            acc.conns.push(remap(c));
            continue;
        }
        if (toInst && fromInst) {
            // instance-to-instance wire: output leg to input leg, direct
            const oPin = pins.get(fromInst.id).outs.get(c.fromPort ?? "");
            const iPins = pins.get(toInst.id).ins.get(c.port ?? "");
            if (!oPin || !iPins) {
                const def = defs.get((oPin ? toInst : fromInst).ref ?? "");
                return oPin ? {
                    msg: `ERROR: COMPONENT - "${def.name}" has no input pin "${c.port ?? "?"}"`,
                    id: `${prefix}${toInst.id}`
                } : {
                    msg: `ERROR: COMPONENT - "${def.name}" has no output pin "${c.fromPort ?? "?"}"`,
                    id: `${prefix}${fromInst.id}`
                };
            }
            acc.conns.push({
                ...c,
                port: "in",
                fromPort: undefined,
                from: `${prefix}${fromInst.id}§${oPin.id}`,
                to: `${prefix}${toInst.id}§${iPins.id}`,
                id: `${prefix}${c.id}§io`
            });
            continue;
        }
        if (toInst) {
            const leg = pins.get(toInst.id).ins.get(c.port ?? "");
            if (!leg) {
                const def = defs.get(toInst.ref ?? "");
                return {
                    msg: `ERROR: COMPONENT - "${def.name}" has no input pin "${c.port ?? "?"}"`,
                    id: `${prefix}${toInst.id}`
                };
            }
            acc.conns.push({
                ...c,
                from: `${prefix}${c.from}`,
                to: `${prefix}${toInst.id}§${leg.id}`,
                port: "in",
                id: `${prefix}${c.id}§in`
            });
            continue;
        }
        // fromInst only
        const leg = pins.get(fromInst.id).outs.get(c.fromPort ?? "");
        if (!leg) {
            const def = defs.get(fromInst.ref ?? "");
            return {
                msg: `ERROR: COMPONENT - "${def.name}" has no output pin "${c.fromPort ?? "?"}"`,
                id: `${prefix}${fromInst.id}`
            };
        }
        acc.conns.push({
            ...c,
            from: `${prefix}${fromInst.id}§${leg.id}`,
            to: `${prefix}${c.to}`,
            fromPort: undefined,
            id: `${prefix}${c.id}§out`
        });
    }
    return null;
}
function expandProgram(p) {
    const hasComp = p.nodes.some((n)=>n.kind === "comp");
    if (!hasComp) return {
        program: p,
        error: null
    };
    const defs = new Map();
    for (const d of p.components ?? [])defs.set(d.id, d);
    const acc = {
        nodes: [],
        conns: []
    };
    const error = expandInto(p.nodes, p.conns, defs, "", new Set(), 0, acc);
    if (error) return {
        program: {
            nodes: [],
            conns: []
        },
        error
    };
    return {
        program: {
            nodes: acc.nodes,
            conns: acc.conns
        },
        error: null
    };
}
// The forward region walk skips jump TARGET wires (they only NAME a
// destination); the backward feeder pass uses every edge. Mirrors the
// original evaluator semantics exactly (§12).
function isTargetWire(c, t) {
    return !!t && (t.kind === "jump" && c.port === "A" || t.kind === "jumpif" && (c.port === "A" || c.port === "B"));
}
// A state boundary: the data input of a flip-flop/register. Wires INTO
// these ports never form same-tick loops — the part's Q output reads the
// TICK-START state and the capture commits at the tick boundary, so the
// canonical clocked feedback (Q → logic → D) is legal circuitry, exactly
// like a real register. Combinational cycles that avoid a state boundary
// (gate → gate → gate) remain circular-dependency errors.
function isStateBoundary(c, t) {
    return !!t && (t.kind === "dff" || t.kind === "reg") && c.port === "A";
}
// Cycle detection with the ORIGINAL recursive DFS order (nodes in array
// order, children in connection order), emulated with an explicit frame
// stack so a 10k-node chain cannot overflow the call stack.
function findCycle(g) {
    const color = new Map(); // 1 = gray (in progress), 2 = black (done); absent = white
    for (const n of g.nodes){
        if (color.get(n.id)) continue;
        color.set(n.id, 1);
        const frames = [
            {
                id: n.id,
                i: 0,
                list: g.outOf.get(n.id) ?? []
            }
        ];
        while(frames.length){
            const fr = frames[frames.length - 1];
            if (fr.i >= fr.list.length) {
                color.set(fr.id, 2);
                frames.pop();
                continue;
            }
            const c = fr.list[fr.i++];
            const to = c.to;
            // state boundaries break the combinational walk (see above)
            if (isStateBoundary(c, g.nodeById.get(to))) continue;
            const col = color.get(to) ?? 0;
            if (col === 1) return to;
            if (col === 0) {
                color.set(to, 1);
                frames.push({
                    id: to,
                    i: 0,
                    list: g.outOf.get(to) ?? []
                });
            }
        }
    }
    return null;
}
// Region of one entry label: forward DFS from the label (skipping target
// wires), then ONE reverse BFS over incoming edges to pull feeders —
// replaces the original rescan-until-fixpoint loop with two linear walks.
function computeActive(ix, entry) {
    const act = new Set([
        entry
    ]);
    const stack = [
        entry
    ];
    while(stack.length){
        const id = stack.pop();
        for (const c of ix.outOf.get(id) ?? []){
            if (act.has(c.to)) continue;
            if (isTargetWire(c, ix.nodeById.get(c.to))) continue;
            act.add(c.to);
            stack.push(c.to);
        }
    }
    // backward fixpoint as reverse reachability: any node with a wire
    // into the active set is active (its value must be produced), but
    // activation never spreads onward from a pulled feeder
    const q = [
        ...act
    ];
    for(let head = 0; head < q.length; head++){
        for (const c of ix.inTo.get(q[head]) ?? []){
            if (!act.has(c.from)) {
                act.add(c.from);
                q.push(c.from);
            }
        }
    }
    return act;
}
function compileGraph(p) {
    const { program: flat, error } = expandProgram(p);
    const nodeById = new Map();
    for (const n of flat.nodes)nodeById.set(n.id, n); // duplicates: last wins (encode refuses them)
    const outOf = new Map();
    const inTo = new Map();
    for (const c of flat.conns){
        (outOf.get(c.from) ?? outOf.set(c.from, []).get(c.from)).push(c);
        (inTo.get(c.to) ?? inTo.set(c.to, []).get(c.to)).push(c);
    }
    const g = {
        source: p,
        flat,
        expandError: error,
        nodes: flat.nodes,
        conns: flat.conns,
        nodeById,
        outOf,
        inTo,
        cycle: null,
        active: ()=>new Set()
    };
    g.cycle = findCycle(g);
    const cache = new Map();
    g.active = (entry)=>{
        let a = cache.get(entry);
        if (!a) {
            a = computeActive({
                nodeById,
                outOf,
                inTo
            }, entry);
            cache.set(entry, a);
        }
        return a;
    };
    return g;
}
const compiledCache = new WeakMap();
function getCompiled(p) {
    let g = compiledCache.get(p);
    if (!g) {
        g = compileGraph(p);
        compiledCache.set(p, g);
    }
    return g;
}
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/src/shape-computer/fs.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

// Virtual filesystem (§17) — the machine's "disk".
//
// A pure in-memory tree: the root is a directory, directories map names to
// children, and files are raw bytes plus a text/binary flag. It NEVER
// touches the host computer's filesystem (no node:fs, no IndexedDB, no
// fetch) — the only inputs and outputs are plain data structures.
//
// Discipline (mirrors the memory model, §10):
//   - READS (read / list / exists) resolve against a caller-supplied tree
//     and never mutate it. The Runtime passes the tick-start disk, so
//     same-tick writes are invisible to reads — exactly like load vs store.
//   - MUTATIONS (write / delete / rename / mkdir) are validated here and
//     applied by the caller: the evaluator applies them to a private clone
//     (so a later op in the same tick validates against the evolving state)
//     and records a descriptor (FsOp) for the Runtime to replay on the live
//     disk after the tick — the same commit discipline as writes/stores.
//
// Persistence: the disk outlives program execution, load() and reset()
// (a reboot does not format the disk — Runtime.reset() never touches it;
// formatFs() is the only wipe). It lives in the Runtime instance, so a page
// reload starts a fresh empty disk.
__turbopack_context__.s([
    "applyFsOp",
    ()=>applyFsOp,
    "cloneFs",
    ()=>cloneFs,
    "decodeFile",
    ()=>decodeFile,
    "encodeValue",
    ()=>encodeValue,
    "fsDelete",
    ()=>fsDelete,
    "fsExists",
    ()=>fsExists,
    "fsListDir",
    ()=>fsListDir,
    "fsMkdir",
    ()=>fsMkdir,
    "fsReadFile",
    ()=>fsReadFile,
    "fsRename",
    ()=>fsRename,
    "fsWalk",
    ()=>fsWalk,
    "fsWriteFile",
    ()=>fsWriteFile,
    "newFs",
    ()=>newFs,
    "parsePath",
    ()=>parsePath
]);
const newFs = ()=>({
        type: "dir",
        children: new Map()
    });
const cloneFs = (d)=>{
    const out = newFs();
    for (const [name, node] of d.children){
        out.children.set(name, node.type === "dir" ? cloneFs(node) : {
            type: "file",
            data: Uint8Array.from(node.data),
            binary: node.binary
        });
    }
    return out;
};
function parsePath(p) {
    const segs = [];
    for (const raw of p.split("/")){
        if (raw === "" || raw === ".") continue;
        if (raw === "..") {
            segs.pop();
            continue;
        }
        segs.push(raw);
    }
    return segs;
}
// Walk a segment list to its node; undefined when any component is missing.
const walk = (root, segs)=>{
    let cur = root;
    for (const s of segs){
        if (cur.type !== "dir") return undefined;
        const next = cur.children.get(s);
        if (!next) return undefined;
        cur = next;
    }
    return cur;
};
// The parent directory of a segment list + the final name. undefined when
// the parent chain is missing or blocked by a file.
const parentOf = (root, segs)=>{
    if (!segs.length) return undefined;
    const p = walk(root, segs.slice(0, -1));
    if (!p || p.type !== "dir") return undefined;
    return {
        parent: p,
        name: segs[segs.length - 1]
    };
};
function fsReadFile(root, p) {
    const segs = parsePath(p);
    if (!segs.length) return {
        ok: false,
        err: {
            code: "IS_DIR",
            path: p
        }
    };
    const n = walk(root, segs);
    if (!n) return {
        ok: false,
        err: {
            code: "NO_FILE",
            path: p
        }
    };
    if (n.type === "dir") return {
        ok: false,
        err: {
            code: "IS_DIR",
            path: p
        }
    };
    return {
        ok: true,
        value: {
            data: n.data,
            binary: n.binary
        }
    };
}
function fsListDir(root, p) {
    const segs = parsePath(p);
    const n = segs.length ? walk(root, segs) : root;
    if (!n) return {
        ok: false,
        err: {
            code: "NO_DIR",
            path: p
        }
    };
    if (n.type !== "dir") return {
        ok: false,
        err: {
            code: "IS_FILE",
            path: p
        }
    };
    return {
        ok: true,
        value: [
            ...n.children.keys()
        ].sort()
    };
}
function fsExists(root, p) {
    return walk(root, parsePath(p)) !== undefined;
}
function fsWriteFile(root, p, data, binary) {
    const segs = parsePath(p);
    if (!segs.length) return {
        ok: false,
        err: {
            code: "IS_DIR",
            path: p
        }
    };
    // walk the parent chain, creating missing directories
    let cur = root;
    for (const s of segs.slice(0, -1)){
        const next = cur.children.get(s);
        if (!next) {
            const d = newFs();
            cur.children.set(s, d);
            cur = d;
            continue;
        }
        if (next.type !== "dir") return {
            ok: false,
            err: {
                code: "IS_FILE",
                path: p
            }
        };
        cur = next;
    }
    const name = segs[segs.length - 1];
    const existing = cur.children.get(name);
    if (existing && existing.type === "dir") return {
        ok: false,
        err: {
            code: "IS_DIR",
            path: p
        }
    };
    cur.children.set(name, {
        type: "file",
        data: Uint8Array.from(data),
        binary
    });
    return {
        ok: true,
        value: data.length
    };
}
function fsDelete(root, p) {
    const segs = parsePath(p);
    if (!segs.length) return {
        ok: false,
        err: {
            code: "BAD_PATH",
            path: p
        }
    };
    const at = parentOf(root, segs);
    if (!at) return {
        ok: false,
        err: {
            code: "NO_FILE",
            path: p
        }
    };
    const n = at.parent.children.get(at.name);
    if (!n) return {
        ok: false,
        err: {
            code: "NO_FILE",
            path: p
        }
    };
    if (n.type === "dir" && n.children.size > 0) return {
        ok: false,
        err: {
            code: "NOT_EMPTY",
            path: p
        }
    };
    at.parent.children.delete(at.name);
    return {
        ok: true,
        value: null
    };
}
function fsMkdir(root, p) {
    const segs = parsePath(p);
    if (!segs.length) return {
        ok: false,
        err: {
            code: "EXISTS",
            path: p
        }
    };
    const at = parentOf(root, segs);
    if (!at) return {
        ok: false,
        err: {
            code: "NO_DIR",
            path: p
        }
    };
    if (at.parent.children.has(at.name)) return {
        ok: false,
        err: {
            code: "EXISTS",
            path: p
        }
    };
    at.parent.children.set(at.name, newFs());
    return {
        ok: true,
        value: null
    };
}
function fsRename(root, from, to) {
    const fsegs = parsePath(from), tsegs = parsePath(to);
    if (!fsegs.length) return {
        ok: false,
        err: {
            code: "BAD_PATH",
            path: from
        }
    };
    if (!tsegs.length) return {
        ok: false,
        err: {
            code: "BAD_PATH",
            path: to
        }
    };
    const src = parentOf(root, fsegs);
    if (!src || !src.parent.children.has(src.name)) return {
        ok: false,
        err: {
            code: "NO_FILE",
            path: from
        }
    };
    const dst = parentOf(root, tsegs);
    if (!dst) return {
        ok: false,
        err: {
            code: "NO_DIR",
            path: to
        }
    };
    if (dst.parent.children.has(dst.name)) return {
        ok: false,
        err: {
            code: "EXISTS",
            path: to
        }
    };
    // a directory must not move into its own subtree: tsegs starts with fsegs
    if (fsegs.every((s, i)=>s === tsegs[i]) && tsegs.length >= fsegs.length) return {
        ok: false,
        err: {
            code: "INTO_ITSELF",
            path: from
        }
    };
    dst.parent.children.set(dst.name, src.parent.children.get(src.name));
    src.parent.children.delete(src.name);
    return {
        ok: true,
        value: null
    };
}
function applyFsOp(root, op) {
    switch(op.op){
        case "write":
            {
                const r = fsWriteFile(root, op.path, op.data, op.binary);
                return r.ok ? {
                    ok: true,
                    value: null
                } : r;
            }
        case "delete":
            return fsDelete(root, op.path);
        case "rename":
            return fsRename(root, op.from, op.to);
        case "mkdir":
            return fsMkdir(root, op.path);
    }
}
function fsWalk(root) {
    const out = [];
    const rec = (d, prefix)=>{
        for (const [name, node] of [
            ...d.children.entries()
        ].sort(([a], [b])=>a < b ? -1 : 1)){
            const path = prefix ? `${prefix}/${name}` : `/${name}`;
            if (node.type === "dir") {
                out.push({
                    path,
                    type: "dir",
                    bytes: 0,
                    binary: false
                });
                rec(node, path);
            } else out.push({
                path,
                type: "file",
                bytes: node.data.length,
                binary: node.binary
            });
        }
    };
    rec(root, "");
    return out;
}
function encodeValue(v) {
    if (v.valueType === "string") return {
        ok: true,
        data: new TextEncoder().encode(String(v.value ?? "")),
        binary: false
    };
    if (v.valueType === "list") {
        const items = v.items ?? [];
        const data = new Uint8Array(items.length);
        for(let i = 0; i < items.length; i++){
            const it = items[i];
            if (it.valueType !== "int" || typeof it.value !== "number" || !Number.isInteger(it.value) || it.value < 0 || it.value > 255) return {
                ok: false,
                msg: "ERROR: FWRITE - data must be a string or a list of bytes (int 0..255)"
            };
            data[i] = it.value;
        }
        return {
            ok: true,
            data,
            binary: true
        };
    }
    return {
        ok: false,
        msg: "ERROR: FWRITE - data must be a string or a list of bytes (int 0..255)"
    };
}
function decodeFile(f) {
    if (f.binary) return {
        valueType: "list",
        items: Array.from(f.data, (b)=>({
                valueType: "int",
                value: b
            }))
    };
    return {
        valueType: "string",
        value: new TextDecoder().decode(f.data)
    };
}
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/src/shape-computer/evaluator.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "COLOR",
    ()=>COLOR,
    "MAX_D",
    ()=>MAX_D,
    "MIN_D",
    ()=>MIN_D,
    "dia",
    ()=>dia,
    "diamond",
    ()=>diamond,
    "evaluate",
    ()=>evaluate,
    "fmt",
    ()=>fmt,
    "path",
    ()=>path,
    "pathMid",
    ()=>pathMid,
    "poly",
    ()=>poly,
    "port",
    ()=>port,
    "star",
    ()=>star,
    "uid",
    ()=>uid
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$isa$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/shape-computer/isa.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$graph$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/shape-computer/graph.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$fs$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/shape-computer/fs.ts [app-client] (ecmascript)");
;
;
;
const num = (v)=>!!v && (v.valueType === "int" || v.valueType === "number");
const asNum = (v)=>typeof v.value === "number" ? v.value : parseFloat(String(v.value));
// A valid state address (the read/write/load/store discipline): a
// non-negative integer (a memory cell), or any string (a named variable
// — the read/write face of the same address space). Anything else
// (negative, fractional, list) is invalid access and errors.
// Uninitialized addresses are NOT errors: load returns int 0 there,
// mirroring read of an unknown variable.
const addrOf = (v)=>{
    if (!v) return null;
    if (v.valueType === "string") return String(v.value);
    if (num(v) && Number.isInteger(asNum(v)) && asNum(v) >= 0) return asNum(v);
    return null;
};
function apply(op, a, b) {
    // string + string = concat
    if (op === "add" && a.valueType === "string" && b.valueType === "string") {
        return {
            ok: true,
            v: {
                valueType: "string",
                value: String(a.value) + String(b.value)
            }
        };
    }
    if (op === "add" && a.valueType === "list" && b.valueType === "list") {
        return {
            ok: true,
            v: {
                valueType: "list",
                items: [
                    ...a.items ?? [],
                    ...b.items ?? []
                ]
            }
        };
    }
    if (!num(a) || !num(b)) return {
        ok: false,
        msg: "ERROR: TYPE MISMATCH - expected number"
    };
    const x = asNum(a), y = asNum(b);
    const bothInt = a.valueType === "int" && b.valueType === "int";
    if (op === "add") {
        const s = x + y;
        return {
            ok: true,
            v: {
                valueType: bothInt ? "int" : "number",
                value: bothInt ? Math.round(s) : s
            }
        };
    }
    ;
    // subtraction — numeric-only, same typing as add (the DECJZ decrement of
    // the Minsky construction, §13; guarding against underflow is the
    // program's job, via `if`/`gt`)
    if (op === "sub") {
        const s = x - y;
        return {
            ok: true,
            v: {
                valueType: bothInt ? "int" : "number",
                value: bothInt ? Math.round(s) : s
            }
        };
    }
    ;
    if (op === "multiply") {
        const m = x * y;
        return {
            ok: true,
            v: {
                valueType: bothInt ? "int" : "number",
                value: bothInt ? Math.round(m) : m
            }
        };
    }
    ;
    if (op === "divide") {
        if (y === 0) return {
            ok: false,
            msg: "ERROR: DIVIDE BY ZERO"
        };
        const d = x / y;
        const clean = x % y === 0 && bothInt;
        return {
            ok: true,
            v: {
                valueType: clean ? "int" : "number",
                value: clean ? Math.round(d) : d
            }
        };
    }
    if (op === "lt") return {
        ok: true,
        v: {
            valueType: "int",
            value: x < y ? 1 : 0
        }
    };
    if (op === "gt") return {
        ok: true,
        v: {
            valueType: "int",
            value: x > y ? 1 : 0
        }
    };
    if (op === "eq") return {
        ok: true,
        v: {
            valueType: "int",
            value: x === y ? 1 : 0
        }
    };
    if (op === "neq") return {
        ok: true,
        v: {
            valueType: "int",
            value: x !== y ? 1 : 0
        }
    };
    return {
        ok: false,
        msg: "ERROR: UNKNOWN OPERATOR"
    };
}
// Control flow — the region a label owns (§12): everything reachable from
// the label through wires that carry flow, plus every node feeding an
// active node (its data dependencies must fire so the region has inputs).
// Jump TARGET wires (jump.A, jumpif.A, jumpif.B) only NAME a destination —
// they never activate (a jumpif must not re-fire inside the region it
// jumps TO). Labels always seed, so a pulled label still delivers its
// name string without activating its own region.
// (The traversal itself lives in graph.ts: forward DFS + one reverse BFS
// over precomputed adjacency, compiled once per program version.)
// A produced value has a natural width on width-typed parts; a wire that
// declares a DIFFERENT width is a wiring fault — refused at execution
// (the editor blocks it interactively; this is the backstop). natW ===
// null (word-level parts) accepts any wire.
function checkOutWidths(t, natW, pin, conns) {
    if (natW === null) return null;
    for (const c of conns){
        if (c.from !== t.id) continue;
        if ((c.fromPort ?? "out") !== pin) continue;
        if (c.width !== undefined && c.width !== natW) return `ERROR: WIDTH - ${(0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$isa$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["nodeName"])(t)} output is ${natW} bit${natW === 1 ? "" : "s"} (wire declares ${c.width})`;
    }
    return null;
}
// ---- virtual filesystem (§17) ----
// Which ports each file op needs before it can fire lives in isa.ts
// (FILE_PORTS) — the single source of truth shared with the editor.
// Map a structured fs error onto the machine's error-message style.
// `path` names the offending side (source or destination) of the op.
const fsErrMsg = (fop, e)=>{
    const F = `ERROR: F${fop.toUpperCase()}`;
    switch(e.code){
        case "NO_FILE":
            return `${F} - no such file "${e.path}"`;
        case "NO_DIR":
            return `${F} - no such directory "${e.path}"`;
        case "IS_DIR":
            return `${F} - "${e.path}" is a directory`;
        case "IS_FILE":
            return `${F} - "${e.path}" is a file`;
        case "EXISTS":
            return `${F} - "${e.path}" already exists`;
        case "NOT_EMPTY":
            return `${F} - directory "${e.path}" not empty`;
        case "INTO_ITSELF":
            return `${F} - cannot move "${e.path}" into itself`;
        case "BAD_PATH":
            return `${F} - invalid path "${e.path}"`;
    }
};
// ---- virtual display (§14) ----
// Which ports each gfx op needs before it can fire lives in isa.ts
// (GFX_PORTS) — the single source of truth shared with the editor.
// coordinate check (the validAddr discipline): numeric + integral
const gfxInt = (v)=>{
    if (!num(v) || !Number.isInteger(asNum(v))) return null;
    return asNum(v);
};
// Build the command a gfx node emits, validating inputs HERE — a bad
// coordinate/color/string aborts the tick like every other invalid input,
// so the Runtime's rasterization is infallible.
function gfxCommand(n, ps) {
    const op = n.op;
    const coordErr = `ERROR: GFX ${op.toUpperCase()} - invalid coordinate (need integer)`;
    switch(op){
        case "cls":
            return {
                ok: true,
                cmd: {
                    op: "cls"
                }
            };
        case "pen":
            {
                const c = gfxInt(ps.in);
                if (c === null || c < 0 || c > 15) return {
                    ok: false,
                    msg: "ERROR: GFX PEN - invalid color (need int 0..15)"
                };
                return {
                    ok: true,
                    cmd: {
                        op: "pen",
                        color: c
                    }
                };
            }
        case "px":
            {
                const x = gfxInt(ps.A), y = gfxInt(ps.B);
                if (x === null || y === null) return {
                    ok: false,
                    msg: coordErr
                };
                return {
                    ok: true,
                    cmd: {
                        op: "px",
                        x,
                        y
                    }
                };
            }
        case "rect":
            {
                const x = gfxInt(ps.A), y = gfxInt(ps.B), w = gfxInt(ps.C), h = gfxInt(ps.in);
                if (x === null || y === null || w === null || h === null) return {
                    ok: false,
                    msg: coordErr
                };
                return {
                    ok: true,
                    cmd: {
                        op: "rect",
                        x,
                        y,
                        w,
                        h
                    }
                };
            }
        case "line":
            {
                const x1 = gfxInt(ps.A), y1 = gfxInt(ps.B), x2 = gfxInt(ps.C), y2 = gfxInt(ps.in);
                if (x1 === null || y1 === null || x2 === null || y2 === null) return {
                    ok: false,
                    msg: coordErr
                };
                return {
                    ok: true,
                    cmd: {
                        op: "line",
                        x1,
                        y1,
                        x2,
                        y2
                    }
                };
            }
        case "circle":
            {
                const cx = gfxInt(ps.A), cy = gfxInt(ps.B), r = gfxInt(ps.C);
                if (cx === null || cy === null || r === null) return {
                    ok: false,
                    msg: coordErr
                };
                return {
                    ok: true,
                    cmd: {
                        op: "circle",
                        cx,
                        cy,
                        r
                    }
                };
            }
        case "text":
            {
                const x = gfxInt(ps.A), y = gfxInt(ps.B);
                if (x === null || y === null) return {
                    ok: false,
                    msg: coordErr
                };
                if (ps.in?.valueType !== "string") return {
                    ok: false,
                    msg: "ERROR: GFX TEXT - need a string value"
                };
                return {
                    ok: true,
                    cmd: {
                        op: "text",
                        x,
                        y,
                        s: String(ps.in.value ?? "")
                    }
                };
            }
    }
}
function evaluate(p, mem = new Map(), pc, fs = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$fs$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["newFs"])(), env = {}) {
    const evs = [];
    const outs = [];
    const errs = [];
    const produced = {};
    const writes = [];
    const stores = [];
    const fsops = [];
    let fsWork = null; // private evolving copy (lazily cloned)
    const work = ()=>fsWork ??= (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$fs$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["cloneFs"])(fs);
    const displays = [];
    const gfx = [];
    const ffNext = {}; // stateful parts' tick-boundary captures
    let xy = null;
    let nextPc;
    let active = null; // control flow: this tick's region
    const finish = ()=>({
            evs,
            outs,
            errs,
            produced,
            writes,
            stores,
            fsops,
            displays,
            gfx,
            xy,
            pc: nextPc,
            ffNext
        });
    // error + abort (one shape for every invalid input — id highlights the node)
    const fail = (m, id)=>{
        evs.push({
            type: "err",
            msg: m,
            id
        });
        errs.push(m);
        return finish();
    };
    if (!p.nodes.length) return finish();
    // the compiled graph: adjacency, cycle check, component expansion and
    // region analysis — computed once per program version and cached
    const g = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$graph$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["getCompiled"])(p);
    if (g.expandError) {
        evs.push({
            type: "err",
            msg: g.expandError.msg,
            id: g.expandError.id
        });
        errs.push(g.expandError.msg);
        return finish();
    }
    if (g.cycle) {
        const m = "ERROR: CIRCULAR DEPENDENCY";
        evs.push({
            type: "err",
            msg: m,
            id: g.cycle
        });
        errs.push(m);
        return finish();
    }
    // ---- control flow: labels partition the program into regions ----
    // Programs without labels evaluate exactly as before (active = null).
    const labelNodes = g.nodes.filter((n)=>n.kind === "label");
    const labelByName = new Map();
    if (labelNodes.length) {
        for (const l of labelNodes){
            const nm = l.name ?? "";
            if (labelByName.has(nm)) {
                const m = `ERROR: LABEL - duplicate name "${nm}"`;
                evs.push({
                    type: "err",
                    msg: m,
                    id: l.id
                });
                errs.push(m);
                return finish();
            }
            labelByName.set(nm, l);
        }
        if (pc !== undefined && !labelByName.has(pc)) {
            // a location that no longer exists in this program: execute
            // nothing (freeze) — an invalid location can never corrupt
            // runtime state by restarting mid-state
            return finish();
        }
        // the entry point is the FIRST label in the program; an explicit
        // pc (from the Runtime) starts at its region
        const entry = labelByName.get(pc ?? labelNodes[0].name ?? "");
        active = g.active(entry.id);
    }
    const nodeById = g.nodeById;
    const out = (id)=>g.outOf.get(id) ?? [];
    const valAt = {};
    const done = {};
    const ports = {};
    // altVal: values on SECONDARY output pins (dff nQ, demux Y1, split b1..)
    // keyed `${nodeId}·${pin}`; valAt holds every node's primary output
    const altVal = {};
    // portW: the DECLARED width each delivered wire had (0 = word wire),
    // for the wire-derived widths of mux/demux/join
    const portW = {};
    const q = [];
    // seed — the sources (isa.ts): constants, runtime-injected reads
    // (read = variables, in = hardware channels), and labels. env.injects
    // carries the Runtime's tick-start values by node id (no program copy
    // per tick); a pure evaluate() call seeds from the node's own value.
    for (const n of g.nodes){
        if (n.kind === "value" || n.kind === "read" || n.kind === "in") {
            const sv = env.injects?.get(n.id) ?? n.value;
            if (sv) {
                valAt[n.id] = sv;
                done[n.id] = true;
                q.push(n.id);
            }
        }
        // labels ALWAYS seed: their name string is a jump target, and the
        // active region reads it even while the label's own region is idle
        if (n.kind === "label") {
            valAt[n.id] = {
                valueType: "string",
                value: n.name ?? ""
            };
            done[n.id] = true;
            q.push(n.id);
        }
        // stateful logic parts seed their Q output from the stored state
        // (tick-start snapshot — the register discipline) and deliver it
        // immediately; their own fire (a possible state capture) happens
        // when D/data and clk/load arrive. NOT done: an unwired flip-flop
        // reports waiting, like any other part with missing inputs.
        if (n.kind === "dff" || n.kind === "reg") {
            const qv = env.ff?.get(n.id) ?? {
                valueType: "int",
                value: 0
            };
            valAt[n.id] = qv;
            if (n.kind === "dff") altVal[`${n.id}·nQ`] = {
                valueType: "int",
                value: (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$isa$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["asBit"])(qv) === 1 ? 0 : 1
            };
            q.push(n.id);
        }
    }
    // Wire pickup: which value leaves the source. The primary output is
    // `valAt` (explicitly naming it — "Q", "Y0", "b0" — also reads it);
    // any other fromPort reads the secondary-pin map.
    const resolvePin = (srcId, pin)=>{
        if (!pin || pin === "out") return valAt[srcId];
        const snode = nodeById.get(srcId);
        if (snode && (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$isa$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["outPinsOf"])(snode)[0] === pin) return valAt[srcId];
        return altVal[`${srcId}·${pin}`];
    };
    // head-index FIFO (never Array.shift — O(N²) on long queues). The
    // order is exactly the old shift() order.
    for(let head = 0; head < q.length; head++){
        const src = q[head];
        if (valAt[src] === undefined) continue; // nothing to deliver (no value seeded)
        for (const c of out(src)){
            const t = nodeById.get(c.to);
            if (!t) continue;
            // control flow: only the active label's region executes this
            // tick — inactive nodes neither fire nor error
            if (active && !active.has(t.id)) continue;
            const sv = resolvePin(src, c.fromPort);
            if (!sv) continue; // named a pin that does not exist (editor prevents) — skip like a missing node
            evs.push({
                type: "conn",
                id: c.id
            });
            evs.push({
                type: "node",
                id: t.id
            });
            if (!ports[t.id]) ports[t.id] = {};
            const p = c.port ?? "in";
            ports[t.id][p] = sv;
            // wire discipline (ISA v3): a DECLARED bus (Connection.width)
            // carries unsigned integers that must fit; an undeclared wire
            // is the legacy word wire. Width-strict parts (reg data,
            // split) additionally demand a declared wire of exactly the
            // right width; gates demand declared wires to be 1 bit.
            {
                const bw = c.width;
                if (bw !== undefined) {
                    if (!(0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$isa$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["isBusWidth"])(bw)) {
                        const m = `ERROR: BUS - invalid wire width ${bw} (need 1..${32})`;
                        evs.push({
                            type: "err",
                            msg: m,
                            id: t.id
                        });
                        errs.push(m);
                        return finish();
                    }
                    const nv = num(sv) ? asNum(sv) : NaN;
                    if (!Number.isInteger(nv) || nv < 0 || nv > (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$isa$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["busMax"])(bw)) {
                        const m = Number.isInteger(nv) && nv >= 0 ? `ERROR: BUS - value ${sv.value} does not fit a ${bw}-bit wire` : `ERROR: BUS - value ${fmt(sv)} is not a bus value (need an unsigned integer)`;
                        evs.push({
                            type: "err",
                            msg: m,
                            id: t.id
                        });
                        errs.push(m);
                        return finish();
                    }
                }
                const wr = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$isa$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["inWidthReq"])(t, p);
                if (wr) {
                    const declared = c.width;
                    const ok = declared === undefined ? !wr.strict : declared === wr.bits;
                    if (!ok) {
                        const got = declared === undefined ? "no declared width" : `${declared} bit${declared === 1 ? "" : "s"}`;
                        const m = `ERROR: WIDTH - ${(0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$isa$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["nodeName"])(t)} input needs a ${wr.bits}-bit wire (got ${got})`;
                        evs.push({
                            type: "err",
                            msg: m,
                            id: t.id
                        });
                        errs.push(m);
                        return finish();
                    }
                }
            }
            if (c.width !== undefined) (portW[t.id] ??= {})[p] = c.width;
            if (t.kind === "operator" && !done[t.id]) {
                const ps = ports[t.id];
                if ((0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$isa$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["ready"])(t, ps)) {
                    const r = apply(t.op, ps.A, ps.B);
                    if ("msg" in r) {
                        evs.push({
                            type: "err",
                            msg: r.msg,
                            id: t.id
                        });
                        errs.push(r.msg);
                        return finish();
                    }
                    valAt[t.id] = r.v;
                    done[t.id] = true;
                    evs.push({
                        type: "produce",
                        id: t.id,
                        value: r.v
                    });
                    produced[t.id] = r.v;
                    q.push(t.id);
                }
            } else if (t.kind === "if" && !done[t.id]) {
                const ps = ports[t.id];
                if ((0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$isa$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["ready"])(t, ps)) {
                    // Branch condition: must be numeric; truthiness = nonzero.
                    // A non-numeric condition is invalid access — error + abort,
                    // the same policy as operator TYPE MISMATCH and bad
                    // load/store addresses (it used to silently fall to B).
                    if (!num(ps.in)) {
                        const m = "ERROR: IF - invalid condition (need number)";
                        evs.push({
                            type: "err",
                            msg: m,
                            id: t.id
                        });
                        errs.push(m);
                        return finish();
                    }
                    const result = asNum(ps.in) !== 0 ? ps.A : ps.B;
                    valAt[t.id] = result;
                    done[t.id] = true;
                    evs.push({
                        type: "produce",
                        id: t.id,
                        value: result
                    });
                    produced[t.id] = result;
                    q.push(t.id);
                }
            } else if (t.kind === "jump" && !done[t.id]) {
                // unconditional jump: `in` is the activation (any value —
                // the wire that carries flow here), `A` the target (a
                // string naming an existing label)
                const ps = ports[t.id];
                if ((0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$isa$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["ready"])(t, ps)) {
                    const tgt = ps.A.valueType === "string" ? labelByName.get(String(ps.A.value ?? "")) : undefined;
                    if (!tgt) {
                        const m = ps.A.valueType === "string" ? `ERROR: JUMP - unknown target "${String(ps.A.value)}"` : "ERROR: JUMP - invalid target (need label name string)";
                        evs.push({
                            type: "err",
                            msg: m,
                            id: t.id
                        });
                        errs.push(m);
                        return finish();
                    }
                    done[t.id] = true;
                    nextPc = tgt.name ?? "";
                    evs.push({
                        type: "jump",
                        id: t.id,
                        target: nextPc
                    });
                }
            } else if (t.kind === "jumpif" && !done[t.id]) {
                // conditional jump: same condition semantics as `if` (nonzero
                // numeric = true, non-numeric → error). A = true target,
                // B = false target — an absent B on a false condition falls
                // off the program (halt)
                const ps = ports[t.id];
                if ((0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$isa$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["ready"])(t, ps)) {
                    if (!num(ps.in)) {
                        const m = "ERROR: JUMPIF - invalid condition (need number)";
                        evs.push({
                            type: "err",
                            msg: m,
                            id: t.id
                        });
                        errs.push(m);
                        return finish();
                    }
                    done[t.id] = true;
                    const take = asNum(ps.in) !== 0;
                    const tv = take ? ps.A : ps.B;
                    if (tv !== undefined) {
                        const tgt = tv.valueType === "string" ? labelByName.get(String(tv.value ?? "")) : undefined;
                        if (!tgt) {
                            const m = tv.valueType === "string" ? `ERROR: JUMPIF - unknown target "${String(tv.value)}"` : "ERROR: JUMPIF - invalid target (need label name string)";
                            evs.push({
                                type: "err",
                                msg: m,
                                id: t.id
                            });
                            errs.push(m);
                            return finish();
                        }
                        nextPc = tgt.name ?? "";
                        evs.push({
                            type: "jump",
                            id: t.id,
                            target: nextPc
                        });
                    }
                }
            } else if (t.kind === "print" && !done[t.id]) {
                done[t.id] = true;
                const v = ports[t.id].in;
                evs.push({
                    type: "out",
                    value: v
                });
                outs.push(v);
            } else if (t.kind === "write" && !done[t.id]) {
                done[t.id] = true;
                const v = ports[t.id].in;
                evs.push({
                    type: "write",
                    name: t.name ?? "_",
                    value: v
                });
                writes.push({
                    name: t.name ?? "_",
                    value: v
                });
            } else if (t.kind === "load" && !done[t.id]) {
                // state read: fires when its address input (A) arrives.
                // The address is a VALUE, so it can be computed mid-graph:
                // a non-negative integer addresses a memory cell, a string
                // addresses a named variable — ONE state space (§20).
                const ps = ports[t.id];
                if (ps.A !== undefined) {
                    const a = addrOf(ps.A);
                    if (a === null) {
                        const m = "ERROR: LOAD - invalid address (need integer >= 0 or a string name)";
                        evs.push({
                            type: "err",
                            msg: m,
                            id: t.id
                        });
                        errs.push(m);
                        return finish();
                    }
                    // tick-start state snapshot; uninitialized -> int 0
                    const v = mem.get(a) ?? {
                        valueType: "int",
                        value: 0
                    };
                    valAt[t.id] = v;
                    done[t.id] = true;
                    evs.push({
                        type: "produce",
                        id: t.id,
                        value: v
                    });
                    produced[t.id] = v;
                    q.push(t.id);
                }
            } else if (t.kind === "store" && !done[t.id]) {
                // state write: fires when address (A) and value (B) both
                // arrive. An integer address stores a memory cell, a string
                // address stores a variable — write is the static-name face
                // of exactly this. Commits after evaluation (same as write):
                // a same-tick load of the address sees the old value.
                const ps = ports[t.id];
                if ((0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$isa$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["ready"])(t, ps)) {
                    const a = addrOf(ps.A);
                    if (a === null) {
                        const m = "ERROR: STORE - invalid address (need integer >= 0 or a string name)";
                        evs.push({
                            type: "err",
                            msg: m,
                            id: t.id
                        });
                        errs.push(m);
                        return finish();
                    }
                    done[t.id] = true;
                    evs.push({
                        type: "store",
                        addr: a,
                        value: ps.B
                    });
                    stores.push({
                        addr: a,
                        value: ps.B
                    });
                }
            } else if (t.kind === "file" && !done[t.id]) {
                // filesystem op (§17): fires when its path input (A) — and
                // for write/rename the second argument (B) — arrives (the
                // port table lives in isa.ts).
                // Reads resolve against the tick-start disk; mutations are
                // validated against the evolving work clone and recorded in
                // fsops for the Runtime to commit after the tick.
                const ps = ports[t.id];
                const fop = t.op;
                if (fop && (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$isa$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["ready"])(t, ps)) {
                    const F = `ERROR: F${(fop ?? "").toUpperCase()}`;
                    const fail = (msg)=>{
                        evs.push({
                            type: "err",
                            msg,
                            id: t.id
                        });
                        errs.push(msg);
                        return finish();
                    };
                    if (ps.A?.valueType !== "string") return fail(`${F} - path must be a string`);
                    if (fop === "rename" && ps.B?.valueType !== "string") return fail(`${F} - destination must be a string`);
                    const path = String(ps.A.value ?? "");
                    const emit = (v)=>{
                        valAt[t.id] = v;
                        done[t.id] = true;
                        evs.push({
                            type: "produce",
                            id: t.id,
                            value: v
                        });
                        produced[t.id] = v;
                        q.push(t.id);
                    };
                    if (fop === "read") {
                        const r = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$fs$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["fsReadFile"])(fs, path);
                        if (!r.ok) return fail(fsErrMsg("read", r.err));
                        emit((0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$fs$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["decodeFile"])(r.value));
                    } else if (fop === "exists") {
                        // never errors on a missing path — that IS the answer
                        emit({
                            valueType: "int",
                            value: (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$fs$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["fsExists"])(fs, path) ? 1 : 0
                        });
                    } else if (fop === "list") {
                        const r = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$fs$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["fsListDir"])(fs, path);
                        if (!r.ok) return fail(fsErrMsg("list", r.err));
                        emit({
                            valueType: "list",
                            items: r.value.map((n)=>({
                                    valueType: "string",
                                    value: n
                                }))
                        });
                    } else if (fop === "write") {
                        const d = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$fs$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["encodeValue"])(ps.B);
                        if (!d.ok) return fail(d.msg);
                        const r = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$fs$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["fsWriteFile"])(work(), path, d.data, d.binary);
                        if (!r.ok) return fail(fsErrMsg("write", r.err));
                        fsops.push({
                            op: "write",
                            path,
                            data: d.data,
                            binary: d.binary
                        });
                        emit({
                            valueType: "int",
                            value: r.value
                        }); // bytes written
                    } else if (fop === "delete") {
                        const r = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$fs$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["fsDelete"])(work(), path);
                        if (!r.ok) return fail(fsErrMsg("delete", r.err));
                        fsops.push({
                            op: "delete",
                            path
                        });
                        emit({
                            valueType: "int",
                            value: 1
                        });
                    } else if (fop === "rename") {
                        const to = String(ps.B.value ?? "");
                        const r = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$fs$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["fsRename"])(work(), path, to);
                        if (!r.ok) return fail(fsErrMsg("rename", r.err));
                        fsops.push({
                            op: "rename",
                            from: path,
                            to
                        });
                        emit({
                            valueType: "int",
                            value: 1
                        });
                    } else if (fop === "mkdir") {
                        const r = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$fs$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["fsMkdir"])(work(), path);
                        if (!r.ok) return fail(fsErrMsg("mkdir", r.err));
                        fsops.push({
                            op: "mkdir",
                            path
                        });
                        emit({
                            valueType: "int",
                            value: 1
                        });
                    }
                }
            } else if (t.kind === "display" && !done[t.id]) {
                done[t.id] = true;
                const v = ports[t.id].in;
                evs.push({
                    type: "display",
                    name: t.name ?? "_",
                    value: v
                });
                displays.push({
                    name: t.name ?? "_",
                    value: v
                });
            } else if (t.kind === "xy" && !done[t.id]) {
                const ps = ports[t.id];
                if (ps.A !== undefined && ps.B !== undefined && num(ps.A) && num(ps.B)) {
                    done[t.id] = true;
                    const x = asNum(ps.A), y = asNum(ps.B);
                    evs.push({
                        type: "xy",
                        x,
                        y
                    });
                    xy = {
                        x,
                        y
                    };
                }
            } else if (t.kind === "gfx" && !done[t.id]) {
                // display command (§14): fires when all of the op's inputs
                // arrive (the port table lives in isa.ts), validates them
                // here, and lands in r.gfx — the Runtime rasterizes the
                // command list after the tick
                const ps = ports[t.id];
                const gop = t.op;
                if (gop && (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$isa$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["ready"])(t, ps)) {
                    const g = gfxCommand(t, ps);
                    if ("msg" in g) {
                        evs.push({
                            type: "err",
                            msg: g.msg,
                            id: t.id
                        });
                        errs.push(g.msg);
                        return finish();
                    }
                    done[t.id] = true;
                    evs.push({
                        type: "gfx",
                        id: t.id,
                        cmd: g.cmd
                    });
                    gfx.push(g.cmd);
                }
            } else if (t.kind === "gate" && !done[t.id]) {
                // 1-bit Boolean logic: REAL truth tables over strict bit
                // inputs (int 0/1 only — never a numeric approximation;
                // anything else is invalid access, like a bad IF condition)
                const ps = ports[t.id];
                if ((0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$isa$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["ready"])(t, ps)) {
                    const op = t.op ?? "and";
                    const a = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$isa$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["asBit"])(ps[op === "not" ? "in" : "A"]);
                    const bb = op === "not" ? 0 : (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$isa$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["asBit"])(ps.B);
                    if (a === null || bb === null) {
                        return fail(`ERROR: ${(0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$isa$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["nodeName"])(t)} - input is not a bit (need int 0 or 1)`, t.id);
                    }
                    const b = bb;
                    const werr = checkOutWidths(t, (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$isa$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["staticOutWidth"])(t), "out", out(t.id));
                    if (werr) return fail(werr, t.id);
                    let v;
                    switch(op){
                        case "and":
                            v = a * b;
                            break;
                        case "or":
                            v = a + b > 0 ? 1 : 0;
                            break;
                        case "xor":
                            v = (a + b) % 2;
                            break;
                        case "nand":
                            v = 1 - a * b;
                            break;
                        case "nor":
                            v = a + b === 0 ? 1 : 0;
                            break;
                        case "xnor":
                            v = (a + b) % 2 === 0 ? 1 : 0;
                            break;
                        default:
                            v = 1 - a;
                            break; // not
                    }
                    const ov = {
                        valueType: "int",
                        value: v
                    };
                    valAt[t.id] = ov;
                    done[t.id] = true;
                    evs.push({
                        type: "produce",
                        id: t.id,
                        value: ov
                    });
                    produced[t.id] = ov;
                    q.push(t.id);
                }
            } else if (t.kind === "dff" && !done[t.id]) {
                // D flip-flop: Q (and nQ) already read the tick-start state
                // (seeded above). While CLK = 1 the part captures D — the
                // capture lands in ffNext and commits at the tick boundary,
                // so a Q fed back through wires can never race itself.
                const ps = ports[t.id];
                if ((0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$isa$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["ready"])(t, ps)) {
                    const d = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$isa$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["asBit"])(ps.A), clk = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$isa$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["asBit"])(ps.B);
                    if (d === null || clk === null) {
                        return fail("ERROR: DFF - input is not a bit (need int 0 or 1)", t.id);
                    }
                    done[t.id] = true;
                    if (clk === 1) ffNext[t.id] = {
                        valueType: "int",
                        value: d
                    };
                }
            } else if (t.kind === "reg" && !done[t.id]) {
                // clocked register (width W): its Q output is the tick-start
                // stored word; while load = 1 it captures its data bus (a
                // declared W-bit wire, range-checked at delivery)
                const ps = ports[t.id];
                if ((0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$isa$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["ready"])(t, ps)) {
                    const w = t.width ?? 1;
                    if (!(0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$isa$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["isBusWidth"])(w)) return fail(`ERROR: REG - invalid width ${t.width ?? "?"} (need 1..${__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$isa$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["MAX_BUS"]})`, t.id);
                    if (!num(ps.A)) return fail("ERROR: REG - data is not a bus value (need an unsigned integer)", t.id);
                    const load = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$isa$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["asBit"])(ps.B);
                    if (load === null) return fail("ERROR: REG - load is not a bit (need int 0 or 1)", t.id);
                    done[t.id] = true;
                    if (load === 1) ffNext[t.id] = {
                        valueType: "int",
                        value: asNum(ps.A)
                    };
                }
            } else if (t.kind === "mux" && !done[t.id]) {
                // multiplexer: sel (a bit) picks data0 (A) or data1 (B);
                // the two data wires must agree on width
                const ps = ports[t.id];
                if ((0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$isa$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["ready"])(t, ps)) {
                    const sel = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$isa$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["asBit"])(ps.in);
                    if (sel === null) return fail("ERROR: MUX - sel is not a bit (need int 0 or 1)", t.id);
                    const wA = portW[t.id]?.A ?? 0, wB = portW[t.id]?.B ?? 0;
                    if (wA !== wB) {
                        return fail(`ERROR: MUX - data wires must be the same width (got ${wA || "word"} and ${wB || "word"})`, t.id);
                    }
                    const natW = wA > 0 ? wA : null;
                    const werr = checkOutWidths(t, natW, "out", out(t.id));
                    if (werr) return fail(werr, t.id);
                    const result = sel === 1 ? ps.B : ps.A;
                    valAt[t.id] = result;
                    done[t.id] = true;
                    evs.push({
                        type: "produce",
                        id: t.id,
                        value: result
                    });
                    produced[t.id] = result;
                    q.push(t.id);
                }
            } else if (t.kind === "demux" && !done[t.id]) {
                // demultiplexer: data → Y0 while sel = 0, → Y1 while sel = 1;
                // the unselected pin reads 0 (a real demux, not a route)
                const ps = ports[t.id];
                if ((0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$isa$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["ready"])(t, ps)) {
                    const sel = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$isa$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["asBit"])(ps.A);
                    if (sel === null) return fail("ERROR: DEMUX - sel is not a bit (need int 0 or 1)", t.id);
                    const wD = portW[t.id]?.in ?? 0;
                    const natW = wD > 0 ? wD : null;
                    for (const pin of [
                        "Y0",
                        "Y1"
                    ]){
                        const werr = checkOutWidths(t, natW, pin, out(t.id));
                        if (werr) return fail(werr, t.id);
                    }
                    const d = ps.in;
                    const zero = {
                        valueType: "int",
                        value: 0
                    };
                    valAt[t.id] = sel === 0 ? d : zero; // Y0 (primary)
                    altVal[`${t.id}·Y1`] = sel === 1 ? d : zero;
                    done[t.id] = true;
                    evs.push({
                        type: "produce",
                        id: t.id,
                        value: valAt[t.id]
                    });
                    produced[t.id] = valAt[t.id];
                    q.push(t.id);
                }
            } else if (t.kind === "split" && !done[t.id]) {
                // bus splitter: a declared W-bit bus breaks out into W
                // one-bit pins b0..b{W-1} — one connection per bit, real
                // wires a hand can follow (never a cosmetic bundle)
                const w = t.width ?? 1;
                if (!(0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$isa$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["isBusWidth"])(w)) return fail(`ERROR: SPLIT - invalid width ${t.width ?? "?"} (need 1..${__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$isa$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["MAX_BUS"]})`, t.id);
                const v = num(ports[t.id].in) ? asNum(ports[t.id].in) : NaN;
                if (!Number.isInteger(v) || v < 0 || v > (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$isa$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["busMax"])(w)) {
                    return fail("ERROR: SPLIT - input is not a bus value (need an unsigned integer)", t.id);
                }
                for(let i = 0; i < w; i++){
                    const werr = checkOutWidths(t, 1, `b${i}`, out(t.id));
                    if (werr) return fail(werr, t.id);
                }
                for(let i = 0; i < w; i++){
                    const bv = {
                        valueType: "int",
                        value: (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$isa$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["bitOf"])(v, i)
                    };
                    if (i === 0) valAt[t.id] = bv;
                    else altVal[`${t.id}·b${i}`] = bv;
                }
                done[t.id] = true;
                evs.push({
                    type: "produce",
                    id: t.id,
                    value: valAt[t.id]
                });
                produced[t.id] = valAt[t.id];
                q.push(t.id);
            } else if (t.kind === "join" && !done[t.id]) {
                // bus joiner: A = low bits, B = high bits → one wider bus
                // (join a nibble pair into a byte; chain joins for words)
                const ps = ports[t.id];
                if ((0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$isa$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["ready"])(t, ps)) {
                    const wA = portW[t.id]?.A ?? 0, wB = portW[t.id]?.B ?? 0;
                    if (!wA || !wB) {
                        return fail("ERROR: JOIN - both input wires need declared widths (set WIDTH on the wires)", t.id);
                    }
                    if (wA + wB > __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$isa$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["MAX_BUS"]) {
                        return fail(`ERROR: JOIN - result would be ${wA + wB} bits wide (max ${__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$isa$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["MAX_BUS"]})`, t.id);
                    }
                    if (!num(ps.A) || !num(ps.B)) {
                        return fail("ERROR: JOIN - inputs are not bus values (need unsigned integers)", t.id);
                    }
                    const natW = wA + wB;
                    const werr = checkOutWidths(t, natW, "out", out(t.id));
                    if (werr) return fail(werr, t.id);
                    const ov = {
                        valueType: "int",
                        value: asNum(ps.A) + asNum(ps.B) * Math.pow(2, wA)
                    };
                    valAt[t.id] = ov;
                    done[t.id] = true;
                    evs.push({
                        type: "produce",
                        id: t.id,
                        value: ov
                    });
                    produced[t.id] = ov;
                    q.push(t.id);
                }
            } else if (t.kind === "slice" && !done[t.id]) {
                // bus tap: the width-bit field starting at bit index — the
                // way one bit (or one nibble) of a bus reaches a gate. The
                // input bus must be at least index+width wide (tapping a
                // field of a wider bus is the whole point)
                const w = t.width ?? 1, i0 = t.index ?? 0;
                if (!(0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$isa$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["isBusWidth"])(w) || !Number.isInteger(i0) || i0 < 0 || i0 + w > __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$isa$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["MAX_BUS"]) {
                    return fail(`ERROR: SLICE - invalid width/index (width 1..${__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$isa$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["MAX_BUS"]}, index ≥ 0, index+width ≤ ${__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$isa$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["MAX_BUS"]})`, t.id);
                }
                const wv = portW[t.id]?.in ?? 0;
                if (wv && wv < i0 + w) {
                    return fail(`ERROR: SLICE - bus too narrow (needs ${i0 + w} bits, wire is ${wv})`, t.id);
                }
                if (!wv) {
                    return fail(`ERROR: SLICE - input needs a declared bus of ${i0 + w}+ bits (word wires have no bits to tap)`, t.id);
                }
                const v = num(ports[t.id].in) ? asNum(ports[t.id].in) : NaN;
                if (!Number.isInteger(v) || v < 0 || v > (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$isa$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["busMax"])(wv)) {
                    return fail("ERROR: SLICE - input is not a bus value (need an unsigned integer)", t.id);
                }
                const natW = w;
                const werr = checkOutWidths(t, natW, "out", out(t.id));
                if (werr) return fail(werr, t.id);
                const ov = {
                    valueType: "int",
                    value: Math.floor(v / Math.pow(2, i0)) % Math.pow(2, w)
                };
                valAt[t.id] = ov;
                done[t.id] = true;
                evs.push({
                    type: "produce",
                    id: t.id,
                    value: ov
                });
                produced[t.id] = ov;
                q.push(t.id);
            } else if (t.kind === "pin" && !done[t.id]) {
                // a chip's leg: a real pass-through element. An input leg
                // forwards the value it received from outside inward; an
                // output leg forwards the chip's result outward. Never a
                // hidden function call — the wire visibly enters and leaves.
                const v = ports[t.id].in;
                valAt[t.id] = v;
                done[t.id] = true;
                evs.push({
                    type: "produce",
                    id: t.id,
                    value: v
                });
                produced[t.id] = v;
                q.push(t.id);
            }
        }
    }
    // surface missing-input errors — generated from the isa.ts port
    // table, so the message can never drift from the declared inputs
    for (const n of g.nodes){
        // control flow: nodes outside this tick's region are skipped
        // silently — they are not executing, not broken
        if (active && !active.has(n.id)) continue;
        const ps = ports[n.id] ?? {};
        // sources (value/read/in) are seeded by the Runtime's inject();
        // without a value there is nothing to report — pure evaluate()
        // on them just stays silent (documented semantics). Labels never
        // wait (they seed themselves).
        if ((0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$isa$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["isSource"])(n)) continue;
        if (done[n.id]) continue;
        if ((0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$isa$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["inputsOf"])(n).length === 0) continue; // nothing declared to wait for
        // sinks with a single `in` (write/print/display) and load report
        // "no input"/"waiting" distinctly (legacy shapes preserved);
        // everything else: the uniform waiting-for-N-inputs form
        const m = n.kind === "write" || n.kind === "print" || n.kind === "display" ? (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$isa$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["noInput"])(n) : (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$isa$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["waitingFor"])(n, ps);
        evs.push({
            type: "err",
            msg: m,
            id: n.id
        });
        errs.push(m);
    }
    return finish();
}
// tiny helpers shared with UI
let _id = 0;
const uid = (p)=>`${p}${++_id}`;
const MIN_D = 28, MAX_D = 64;
function dia(v) {
    if (!v) return MIN_D;
    if (v.valueType === "string" || v.valueType === "list") return 48;
    const n = typeof v.value === "number" ? Math.abs(v.value) : 0;
    if (n === 0) return MIN_D;
    return Math.max(MIN_D, Math.min(MAX_D, MIN_D + Math.log10(n + 1) * 14));
}
const COLOR = {
    int: "#22c55e",
    number: "#38bdf8",
    string: "#fb923c",
    list: "#a78bfa",
    op: "#cbd5e1",
    conn: "#475569",
    connActive: "#e2e8f0",
    read: "#facc15",
    write: "#f97316",
    load: "#2dd4bf",
    store: "#6366f1",
    file: "#7c3aed",
    in: "#22d3ee",
    if: "#e879f9",
    label: "#f59e0b",
    jump: "#f43f5e",
    jumpif: "#ec4899",
    display: "#a3e635",
    xy: "#fb7185",
    gfx: "#f0abfc",
    // ISA v3: logic, buses, chips
    gate: "#94a3b8",
    dff: "#c084fc",
    reg: "#a855f7",
    mux: "#5eead4",
    demux: "#99f6e4",
    split: "#7dd3fc",
    join: "#bae6fd",
    slice: "#0ea5e9",
    pin: "#fde68a",
    comp: "#67e8f9"
};
function port(n, p) {
    if (n.kind === "value" || n.kind === "read" || n.kind === "in") {
        const r = dia(n.value) / 2;
        return p === "out" ? {
            x: n.x + r,
            y: n.y
        } : {
            x: n.x,
            y: n.y
        };
    }
    if (n.kind === "operator") {
        const h = 28;
        if (p === "A") return {
            x: n.x,
            y: n.y - h
        };
        if (p === "B") return {
            x: n.x,
            y: n.y + h
        };
        return {
            x: n.x + h,
            y: n.y
        };
    }
    if (n.kind === "if") {
        const h = 32;
        if (p === "in") return {
            x: n.x - h,
            y: n.y
        };
        if (p === "A") return {
            x: n.x,
            y: n.y - h
        };
        if (p === "B") return {
            x: n.x,
            y: n.y + h
        };
        return {
            x: n.x + h,
            y: n.y
        };
    }
    if (n.kind === "xy") {
        const h = 28;
        if (p === "A") return {
            x: n.x,
            y: n.y - h
        };
        if (p === "B") return {
            x: n.x,
            y: n.y + h
        };
        return {
            x: n.x,
            y: n.y
        };
    }
    if (n.kind === "load") {
        // address in on the left (single data input, like print/write "in"),
        // value out on the right
        const h = 32;
        if (p === "A") return {
            x: n.x - h,
            y: n.y
        };
        return {
            x: n.x + h,
            y: n.y
        };
    }
    if (n.kind === "store") {
        // A = address (top), B = value (bottom) — the operator/xy two-input
        // convention; store is a sink, there is no out port
        const h = 32;
        if (p === "A") return {
            x: n.x,
            y: n.y - h
        };
        if (p === "B") return {
            x: n.x,
            y: n.y + h
        };
        return {
            x: n.x,
            y: n.y
        };
    }
    if (n.kind === "file") {
        // filesystem op (§17): A = path on the left (the load convention),
        // B = second argument (write data / rename destination) on top,
        // result out on the right — never collides with A or B
        const h = 36;
        if (p === "A") return {
            x: n.x - h,
            y: n.y
        };
        if (p === "B") return {
            x: n.x,
            y: n.y - h
        };
        return {
            x: n.x + h,
            y: n.y
        };
    }
    if (n.kind === "label") {
        // location marker: source-like, name string out to the right
        const h = 38;
        return p === "out" ? {
            x: n.x + h,
            y: n.y
        } : {
            x: n.x,
            y: n.y
        };
    }
    if (n.kind === "jump") {
        // activation (in, left), target (A, top)
        if (p === "in") return {
            x: n.x - 38,
            y: n.y
        };
        if (p === "A") return {
            x: n.x,
            y: n.y - 24
        };
        return {
            x: n.x,
            y: n.y
        };
    }
    if (n.kind === "jumpif") {
        // the `if` layout minus the output: cond (in, left), A (top), B (bottom)
        const h = 32;
        if (p === "in") return {
            x: n.x - h,
            y: n.y
        };
        if (p === "A") return {
            x: n.x,
            y: n.y - h
        };
        if (p === "B") return {
            x: n.x,
            y: n.y + h
        };
        return {
            x: n.x,
            y: n.y
        };
    }
    if (n.kind === "gfx") {
        // A (top) / B (bottom) follow the operator convention; C sits at the
        // upper-left, the `in` port at the lower-left (they never co-occur
        // with A/B on the same side, so 4 inputs fit cleanly)
        const h = 34;
        if (p === "A") return {
            x: n.x,
            y: n.y - h
        };
        if (p === "B") return {
            x: n.x,
            y: n.y + h
        };
        if (p === "C") return {
            x: n.x - h,
            y: n.y - h * 0.66
        };
        if (p === "in") return {
            x: n.x - h,
            y: n.y + h * 0.66
        };
        return {
            x: n.x + h,
            y: n.y
        };
    }
    if (n.kind === "print" || n.kind === "write" || n.kind === "display") {
        const h = 32;
        if (p === "in") return {
            x: n.x - h,
            y: n.y
        };
        if (p === "out") return {
            x: n.x + h,
            y: n.y
        };
    }
    // ---- hardware primitives (ISA v3) ----
    if (n.kind === "gate") {
        // the operator convention at gate scale: A top, B bottom, out right;
        // NOT is the one-input form (in left)
        const h = 24;
        if (n.op === "not") {
            if (p === "in") return {
                x: n.x - h,
                y: n.y
            };
            return {
                x: n.x + h,
                y: n.y
            };
        }
        if (p === "A") return {
            x: n.x,
            y: n.y - h
        };
        if (p === "B") return {
            x: n.x,
            y: n.y + h
        };
        return {
            x: n.x + h,
            y: n.y
        };
    }
    if (n.kind === "dff" || n.kind === "reg") {
        // D/data upper-left, clk/load lower-left; Q (primary) upper-right,
        // nQ lower-right (dff only)
        const w = 40;
        if (p === "A") return {
            x: n.x - w,
            y: n.y - 12
        };
        if (p === "B") return {
            x: n.x - w,
            y: n.y + 12
        };
        if (p === "nQ") return {
            x: n.x + w,
            y: n.y + 12
        };
        return {
            x: n.x + w,
            y: n.y - 12
        }; // Q
    }
    if (n.kind === "mux") {
        const h = 28;
        if (p === "in") return {
            x: n.x - h,
            y: n.y
        }; // sel
        if (p === "A") return {
            x: n.x,
            y: n.y - h
        }; // data0
        if (p === "B") return {
            x: n.x,
            y: n.y + h
        }; // data1
        return {
            x: n.x + h,
            y: n.y
        };
    }
    if (n.kind === "demux") {
        const h = 28;
        if (p === "in") return {
            x: n.x - h,
            y: n.y
        }; // data
        if (p === "A") return {
            x: n.x,
            y: n.y - h
        }; // sel
        if (p === "Y1") return {
            x: n.x + h,
            y: n.y + 14
        };
        return {
            x: n.x + h,
            y: n.y - 14
        }; // Y0
    }
    if (n.kind === "split") {
        // one 1-bit pin per bus bit, stacked down the right side
        if (p === "in") return {
            x: n.x - 32,
            y: n.y
        };
        const w = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$isa$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["isBusWidth"])(n.width) ? n.width : 1;
        const i = /^b\d+$/.test(p) ? Number(p.slice(1)) : 0;
        return {
            x: n.x + 32,
            y: n.y + (i - (w - 1) / 2) * 12
        };
    }
    if (n.kind === "join") {
        const h = 28;
        if (p === "A") return {
            x: n.x - h,
            y: n.y - 14
        }; // low bits
        if (p === "B") return {
            x: n.x - h,
            y: n.y + 14
        }; // high bits
        return {
            x: n.x + h + 8,
            y: n.y
        };
    }
    if (n.kind === "slice") {
        if (p === "in") return {
            x: n.x - 32,
            y: n.y
        };
        return {
            x: n.x + 32,
            y: n.y
        };
    }
    if (n.kind === "pin") {
        // a chip's leg: wire lands on the left, value leaves right
        // (both directions — the chip symbol decides which edge it sits on)
        const h = 28;
        if (p === "in") return {
            x: n.x - h,
            y: n.y
        };
        return {
            x: n.x + h,
            y: n.y
        };
    }
    return {
        x: n.x,
        y: n.y
    };
}
function path(a, b) {
    const dx = Math.max(40, Math.abs(b.x - a.x) * 0.5);
    return `M ${a.x} ${a.y} C ${a.x + dx} ${a.y}, ${b.x - dx} ${b.y}, ${b.x} ${b.y}`;
}
function pathMid(a, b) {
    const dx = Math.max(40, Math.abs(b.x - a.x) * 0.5);
    return {
        x: (a.x + 3 * (a.x + dx) + 3 * (b.x - dx) + b.x) / 8,
        y: (a.y + b.y) / 2
    };
}
function fmt(v) {
    if (!v) return "";
    if (v.valueType === "string") return `"${v.value}"`;
    if (v.valueType === "list") return `[${(v.items ?? []).map(fmt).join(", ")}]`;
    if (typeof v.value === "number") return Number.isInteger(v.value) ? String(v.value) : String(parseFloat(v.value.toFixed(4)));
    return String(v.value);
}
const poly = (sides, r, rot = -Math.PI / 2)=>Array.from({
        length: sides
    }, (_, i)=>{
        const a = rot + i * 2 * Math.PI / sides;
        return `${(r * Math.cos(a)).toFixed(1)},${(r * Math.sin(a)).toFixed(1)}`;
    }).join(" ");
const star = (points, outer, inner, rot = -Math.PI / 2)=>Array.from({
        length: points * 2
    }, (_, i)=>{
        const r = i % 2 === 0 ? outer : inner;
        const a = rot + i * Math.PI / points;
        return `${(r * Math.cos(a)).toFixed(1)},${(r * Math.sin(a)).toFixed(1)}`;
    }).join(" ");
const diamond = (r)=>`0,${-r} ${r},0 0,${r} ${-r},0`;
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/src/shape-computer/screen.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

// Virtual display subsystem — the machine's screen (BASELINE §14).
//
// A FIXED-RESOLUTION framebuffer: 64×64 pixels, one palette index (0..15)
// per pixel, 0 = background. This module is pure data + math — no React, no
// DOM — so the screen is fully testable headlessly and renderable from any
// view (the COMPUTER tab's canvas; the program editor knows nothing about
// it). Programs never touch this buffer directly: they emit GfxCmds through
// `gfx` nodes (evaluator validates them), and the Runtime rasterizes the
// commands after the tick via applyGfxCmds().
//
// Rasterizer conventions (classic, and verified in smoke [12]):
// - coordinates are integers; out-of-bounds pixels are CLIPPED silently
//   (drawing partially off-screen draws the visible part)
// - rect/circle with w/h/r < 1 draws nothing; r = 0 is the center pixel
// - commands apply in order (painter's algorithm — later overwrites earlier)
// - the pen color applies to commands emitted after the pen command, even
//   within the same tick
__turbopack_context__.s([
    "DEFAULT_PEN",
    ()=>DEFAULT_PEN,
    "FONT",
    ()=>FONT,
    "GLYPH_ADVANCE",
    ()=>GLYPH_ADVANCE,
    "GLYPH_H",
    ()=>GLYPH_H,
    "GLYPH_W",
    ()=>GLYPH_W,
    "PALETTE",
    ()=>PALETTE,
    "PALETTE_RGB",
    ()=>PALETTE_RGB,
    "SCREEN_H",
    ()=>SCREEN_H,
    "SCREEN_N",
    ()=>SCREEN_N,
    "SCREEN_W",
    ()=>SCREEN_W,
    "applyGfxCmds",
    ()=>applyGfxCmds,
    "newScreen",
    ()=>newScreen,
    "pxAt",
    ()=>pxAt,
    "screenInk",
    ()=>screenInk
]);
const SCREEN_W = 64;
const SCREEN_H = 64;
const SCREEN_N = SCREEN_W * SCREEN_H;
const DEFAULT_PEN = 7;
const PALETTE = [
    "#000000",
    "#1D2B53",
    "#7E2553",
    "#008751",
    "#AB5236",
    "#5F574F",
    "#C2C3C7",
    "#FFF1E8",
    "#FF004D",
    "#FFA300",
    "#FFEC27",
    "#00E436",
    "#29ADFF",
    "#83769C",
    "#FF77A8",
    "#FFCCAA"
];
const PALETTE_RGB = PALETTE.map(_c = (hex)=>[
        parseInt(hex.slice(1, 3), 16),
        parseInt(hex.slice(3, 5), 16),
        parseInt(hex.slice(5, 7), 16)
    ]);
_c1 = PALETTE_RGB;
function newScreen() {
    return new Uint8Array(SCREEN_N);
}
function pxAt(fb, x, y) {
    if (x < 0 || y < 0 || x >= SCREEN_W || y >= SCREEN_H) return 0;
    return fb[y * SCREEN_W + x];
}
function setPx(fb, x, y, color) {
    if (x < 0 || y < 0 || x >= SCREEN_W || y >= SCREEN_H) return; // clip
    fb[y * SCREEN_W + x] = color;
}
function fillRect(fb, x, y, w, h, color) {
    for(let yy = y; yy < y + h; yy++)for(let xx = x; xx < x + w; xx++)setPx(fb, xx, yy, color);
}
// Bresenham line, all octants
function drawLine(fb, x1, y1, x2, y2, color) {
    let x = x1, y = y1;
    const dx = Math.abs(x2 - x1), sx = x < x2 ? 1 : -1;
    const dy = -Math.abs(y2 - y1), sy = y < y2 ? 1 : -1;
    let err = dx + dy;
    for(;;){
        setPx(fb, x, y, color);
        if (x === x2 && y === y2) break;
        const e2 = 2 * err;
        if (e2 >= dy) {
            err += dy;
            x += sx;
        }
        if (e2 <= dx) {
            err += dx;
            y += sy;
        }
    }
}
// midpoint circle outline, 8-way symmetric
function drawCircle(fb, cx, cy, r, color) {
    if (r < 0) return;
    if (r === 0) {
        setPx(fb, cx, cy, color);
        return;
    }
    let x = r, y = 0, err = 0;
    while(x >= y){
        setPx(fb, cx + x, cy + y, color);
        setPx(fb, cx - x, cy + y, color);
        setPx(fb, cx + x, cy - y, color);
        setPx(fb, cx - x, cy - y, color);
        setPx(fb, cx + y, cy + x, color);
        setPx(fb, cx - y, cy + x, color);
        setPx(fb, cx + y, cy - x, color);
        setPx(fb, cx - y, cy - x, color);
        y++;
        err += 1 + 2 * y;
        if (2 * (err - x) + 1 > 0) {
            x--;
            err += 1 - 2 * x;
        }
    }
}
// ---- 5×7 pixel font: A–Z, 0–9, punctuation; rows top→bottom, 5 bits per
// row (MSB = leftmost pixel). Lowercase maps to uppercase; unknown chars
// render blank but still advance the cursor. 6px advance (5 + 1 space).
const F = (rows)=>rows;
_c2 = F;
const FONT = {
    " ": F([
        0,
        0,
        0,
        0,
        0,
        0,
        0
    ]),
    A: F([
        0x0e,
        0x11,
        0x11,
        0x1f,
        0x11,
        0x11,
        0x11
    ]),
    B: F([
        0x1e,
        0x11,
        0x11,
        0x1e,
        0x11,
        0x11,
        0x1e
    ]),
    C: F([
        0x0e,
        0x11,
        0x10,
        0x10,
        0x10,
        0x11,
        0x0e
    ]),
    D: F([
        0x1c,
        0x12,
        0x11,
        0x11,
        0x11,
        0x12,
        0x1c
    ]),
    E: F([
        0x1f,
        0x10,
        0x10,
        0x1e,
        0x10,
        0x10,
        0x1f
    ]),
    F: F([
        0x1f,
        0x10,
        0x10,
        0x1e,
        0x10,
        0x10,
        0x10
    ]),
    G: F([
        0x0e,
        0x11,
        0x10,
        0x17,
        0x11,
        0x11,
        0x0f
    ]),
    H: F([
        0x11,
        0x11,
        0x11,
        0x1f,
        0x11,
        0x11,
        0x11
    ]),
    I: F([
        0x0e,
        0x04,
        0x04,
        0x04,
        0x04,
        0x04,
        0x0e
    ]),
    J: F([
        0x07,
        0x02,
        0x02,
        0x02,
        0x02,
        0x12,
        0x0c
    ]),
    K: F([
        0x11,
        0x12,
        0x14,
        0x18,
        0x14,
        0x12,
        0x11
    ]),
    L: F([
        0x10,
        0x10,
        0x10,
        0x10,
        0x10,
        0x10,
        0x1f
    ]),
    M: F([
        0x11,
        0x1b,
        0x15,
        0x15,
        0x11,
        0x11,
        0x11
    ]),
    N: F([
        0x11,
        0x11,
        0x19,
        0x15,
        0x13,
        0x11,
        0x11
    ]),
    O: F([
        0x0e,
        0x11,
        0x11,
        0x11,
        0x11,
        0x11,
        0x0e
    ]),
    P: F([
        0x1e,
        0x11,
        0x11,
        0x1e,
        0x10,
        0x10,
        0x10
    ]),
    Q: F([
        0x0e,
        0x11,
        0x11,
        0x11,
        0x15,
        0x12,
        0x0d
    ]),
    R: F([
        0x1e,
        0x11,
        0x11,
        0x1e,
        0x14,
        0x12,
        0x11
    ]),
    S: F([
        0x0f,
        0x10,
        0x10,
        0x0e,
        0x01,
        0x01,
        0x1e
    ]),
    T: F([
        0x1f,
        0x04,
        0x04,
        0x04,
        0x04,
        0x04,
        0x04
    ]),
    U: F([
        0x11,
        0x11,
        0x11,
        0x11,
        0x11,
        0x11,
        0x0e
    ]),
    V: F([
        0x11,
        0x11,
        0x11,
        0x11,
        0x11,
        0x0a,
        0x04
    ]),
    W: F([
        0x11,
        0x11,
        0x11,
        0x15,
        0x15,
        0x1b,
        0x11
    ]),
    X: F([
        0x11,
        0x11,
        0x0a,
        0x04,
        0x0a,
        0x11,
        0x11
    ]),
    Y: F([
        0x11,
        0x11,
        0x0a,
        0x04,
        0x04,
        0x04,
        0x04
    ]),
    Z: F([
        0x1f,
        0x01,
        0x02,
        0x04,
        0x08,
        0x10,
        0x1f
    ]),
    "0": F([
        0x0e,
        0x11,
        0x13,
        0x15,
        0x19,
        0x11,
        0x0e
    ]),
    "1": F([
        0x04,
        0x0c,
        0x04,
        0x04,
        0x04,
        0x04,
        0x0e
    ]),
    "2": F([
        0x0e,
        0x11,
        0x01,
        0x02,
        0x04,
        0x08,
        0x1f
    ]),
    "3": F([
        0x1f,
        0x02,
        0x04,
        0x02,
        0x01,
        0x11,
        0x0e
    ]),
    "4": F([
        0x02,
        0x06,
        0x0a,
        0x12,
        0x1f,
        0x02,
        0x02
    ]),
    "5": F([
        0x1f,
        0x10,
        0x1e,
        0x01,
        0x01,
        0x11,
        0x0e
    ]),
    "6": F([
        0x06,
        0x08,
        0x10,
        0x1e,
        0x11,
        0x11,
        0x0e
    ]),
    "7": F([
        0x1f,
        0x01,
        0x02,
        0x04,
        0x08,
        0x08,
        0x08
    ]),
    "8": F([
        0x0e,
        0x11,
        0x11,
        0x0e,
        0x11,
        0x11,
        0x0e
    ]),
    "9": F([
        0x0e,
        0x11,
        0x11,
        0x0f,
        0x01,
        0x02,
        0x0c
    ]),
    "!": F([
        0x04,
        0x04,
        0x04,
        0x04,
        0x04,
        0x00,
        0x04
    ]),
    "?": F([
        0x0e,
        0x11,
        0x01,
        0x02,
        0x04,
        0x00,
        0x04
    ]),
    ".": F([
        0,
        0,
        0,
        0,
        0,
        0x0c,
        0x0c
    ]),
    ",": F([
        0,
        0,
        0,
        0,
        0x0c,
        0x04,
        0x08
    ]),
    ":": F([
        0,
        0x0c,
        0x0c,
        0,
        0x0c,
        0x0c,
        0
    ]),
    "+": F([
        0,
        0x04,
        0x04,
        0x1f,
        0x04,
        0x04,
        0
    ]),
    "-": F([
        0,
        0,
        0,
        0x1f,
        0,
        0,
        0
    ]),
    "*": F([
        0,
        0x11,
        0x0a,
        0x04,
        0x0a,
        0x11,
        0
    ]),
    "/": F([
        0x01,
        0x01,
        0x02,
        0x04,
        0x08,
        0x10,
        0x10
    ]),
    "=": F([
        0,
        0,
        0x1f,
        0,
        0x1f,
        0,
        0
    ]),
    "<": F([
        0x02,
        0x04,
        0x08,
        0x10,
        0x08,
        0x04,
        0x02
    ]),
    ">": F([
        0x08,
        0x04,
        0x02,
        0x01,
        0x02,
        0x04,
        0x08
    ])
};
const GLYPH_W = 5;
const GLYPH_H = 7;
const GLYPH_ADVANCE = 6; // 5 px + 1 space
function drawText(fb, x, y, s, color) {
    let cx = x;
    for (const chRaw of s){
        const rows = FONT[chRaw.toUpperCase()];
        if (rows) {
            for(let ry = 0; ry < GLYPH_H; ry++){
                const bits = rows[ry] ?? 0;
                for(let rx = 0; rx < GLYPH_W; rx++){
                    if (bits & 1 << GLYPH_W - 1 - rx) setPx(fb, cx + rx, y + ry, color);
                }
            }
        }
        cx += GLYPH_ADVANCE;
    }
}
function applyGfxCmds(fb, cmds, pen) {
    let c = pen;
    for (const cmd of cmds){
        switch(cmd.op){
            case "cls":
                fb.fill(0);
                break;
            case "pen":
                c = cmd.color;
                break;
            case "px":
                setPx(fb, cmd.x, cmd.y, c);
                break;
            case "rect":
                fillRect(fb, cmd.x, cmd.y, cmd.w, cmd.h, c);
                break;
            case "line":
                drawLine(fb, cmd.x1, cmd.y1, cmd.x2, cmd.y2, c);
                break;
            case "circle":
                drawCircle(fb, cmd.cx, cmd.cy, cmd.r, c);
                break;
            case "text":
                drawText(fb, cmd.x, cmd.y, cmd.s, c);
                break;
        }
    }
    return c;
}
function screenInk(fb) {
    let n = 0;
    for(let i = 0; i < fb.length; i++)if (fb[i] !== 0) n++;
    return n;
}
var _c, _c1, _c2;
__turbopack_context__.k.register(_c, "PALETTE_RGB$PALETTE.map");
__turbopack_context__.k.register(_c1, "PALETTE_RGB");
__turbopack_context__.k.register(_c2, "F");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
]);

//# sourceMappingURL=src_shape-computer_c73dc50c._.js.map