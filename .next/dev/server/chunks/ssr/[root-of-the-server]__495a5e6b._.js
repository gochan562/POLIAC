module.exports = [
"[externals]/next/dist/compiled/next-server/app-page-turbo.runtime.dev.js [external] (next/dist/compiled/next-server/app-page-turbo.runtime.dev.js, cjs)", ((__turbopack_context__, module, exports) => {

const mod = __turbopack_context__.x("next/dist/compiled/next-server/app-page-turbo.runtime.dev.js", () => require("next/dist/compiled/next-server/app-page-turbo.runtime.dev.js"));

module.exports = mod;
}),
"[project]/src/shape-computer/isa.ts [app-ssr] (ecmascript)", ((__turbopack_context__) => {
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
}),
"[project]/src/shape-computer/graph.ts [app-ssr] (ecmascript)", ((__turbopack_context__) => {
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
}),
"[project]/src/shape-computer/fs.ts [app-ssr] (ecmascript)", ((__turbopack_context__) => {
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
}),
"[project]/src/shape-computer/evaluator.ts [app-ssr] (ecmascript)", ((__turbopack_context__) => {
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
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$isa$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/shape-computer/isa.ts [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$graph$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/shape-computer/graph.ts [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$fs$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/shape-computer/fs.ts [app-ssr] (ecmascript)");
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
        if (c.width !== undefined && c.width !== natW) return `ERROR: WIDTH - ${(0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$isa$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["nodeName"])(t)} output is ${natW} bit${natW === 1 ? "" : "s"} (wire declares ${c.width})`;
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
function evaluate(p, mem = new Map(), pc, fs = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$fs$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["newFs"])(), env = {}) {
    const evs = [];
    const outs = [];
    const errs = [];
    const produced = {};
    const writes = [];
    const stores = [];
    const fsops = [];
    let fsWork = null; // private evolving copy (lazily cloned)
    const work = ()=>fsWork ??= (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$fs$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["cloneFs"])(fs);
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
    const g = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$graph$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["getCompiled"])(p);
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
                value: (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$isa$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["asBit"])(qv) === 1 ? 0 : 1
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
        if (snode && (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$isa$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["outPinsOf"])(snode)[0] === pin) return valAt[srcId];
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
                    if (!(0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$isa$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["isBusWidth"])(bw)) {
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
                    if (!Number.isInteger(nv) || nv < 0 || nv > (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$isa$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["busMax"])(bw)) {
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
                const wr = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$isa$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["inWidthReq"])(t, p);
                if (wr) {
                    const declared = c.width;
                    const ok = declared === undefined ? !wr.strict : declared === wr.bits;
                    if (!ok) {
                        const got = declared === undefined ? "no declared width" : `${declared} bit${declared === 1 ? "" : "s"}`;
                        const m = `ERROR: WIDTH - ${(0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$isa$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["nodeName"])(t)} input needs a ${wr.bits}-bit wire (got ${got})`;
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
                if ((0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$isa$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["ready"])(t, ps)) {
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
                if ((0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$isa$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["ready"])(t, ps)) {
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
                if ((0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$isa$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["ready"])(t, ps)) {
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
                if ((0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$isa$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["ready"])(t, ps)) {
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
                if ((0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$isa$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["ready"])(t, ps)) {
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
                if (fop && (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$isa$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["ready"])(t, ps)) {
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
                        const r = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$fs$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["fsReadFile"])(fs, path);
                        if (!r.ok) return fail(fsErrMsg("read", r.err));
                        emit((0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$fs$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["decodeFile"])(r.value));
                    } else if (fop === "exists") {
                        // never errors on a missing path — that IS the answer
                        emit({
                            valueType: "int",
                            value: (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$fs$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["fsExists"])(fs, path) ? 1 : 0
                        });
                    } else if (fop === "list") {
                        const r = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$fs$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["fsListDir"])(fs, path);
                        if (!r.ok) return fail(fsErrMsg("list", r.err));
                        emit({
                            valueType: "list",
                            items: r.value.map((n)=>({
                                    valueType: "string",
                                    value: n
                                }))
                        });
                    } else if (fop === "write") {
                        const d = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$fs$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["encodeValue"])(ps.B);
                        if (!d.ok) return fail(d.msg);
                        const r = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$fs$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["fsWriteFile"])(work(), path, d.data, d.binary);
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
                        const r = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$fs$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["fsDelete"])(work(), path);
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
                        const r = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$fs$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["fsRename"])(work(), path, to);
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
                        const r = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$fs$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["fsMkdir"])(work(), path);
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
                if (gop && (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$isa$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["ready"])(t, ps)) {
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
                if ((0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$isa$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["ready"])(t, ps)) {
                    const op = t.op ?? "and";
                    const a = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$isa$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["asBit"])(ps[op === "not" ? "in" : "A"]);
                    const bb = op === "not" ? 0 : (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$isa$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["asBit"])(ps.B);
                    if (a === null || bb === null) {
                        return fail(`ERROR: ${(0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$isa$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["nodeName"])(t)} - input is not a bit (need int 0 or 1)`, t.id);
                    }
                    const b = bb;
                    const werr = checkOutWidths(t, (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$isa$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["staticOutWidth"])(t), "out", out(t.id));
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
                if ((0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$isa$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["ready"])(t, ps)) {
                    const d = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$isa$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["asBit"])(ps.A), clk = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$isa$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["asBit"])(ps.B);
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
                if ((0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$isa$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["ready"])(t, ps)) {
                    const w = t.width ?? 1;
                    if (!(0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$isa$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["isBusWidth"])(w)) return fail(`ERROR: REG - invalid width ${t.width ?? "?"} (need 1..${__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$isa$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["MAX_BUS"]})`, t.id);
                    if (!num(ps.A)) return fail("ERROR: REG - data is not a bus value (need an unsigned integer)", t.id);
                    const load = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$isa$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["asBit"])(ps.B);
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
                if ((0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$isa$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["ready"])(t, ps)) {
                    const sel = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$isa$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["asBit"])(ps.in);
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
                if ((0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$isa$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["ready"])(t, ps)) {
                    const sel = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$isa$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["asBit"])(ps.A);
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
                if (!(0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$isa$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["isBusWidth"])(w)) return fail(`ERROR: SPLIT - invalid width ${t.width ?? "?"} (need 1..${__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$isa$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["MAX_BUS"]})`, t.id);
                const v = num(ports[t.id].in) ? asNum(ports[t.id].in) : NaN;
                if (!Number.isInteger(v) || v < 0 || v > (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$isa$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["busMax"])(w)) {
                    return fail("ERROR: SPLIT - input is not a bus value (need an unsigned integer)", t.id);
                }
                for(let i = 0; i < w; i++){
                    const werr = checkOutWidths(t, 1, `b${i}`, out(t.id));
                    if (werr) return fail(werr, t.id);
                }
                for(let i = 0; i < w; i++){
                    const bv = {
                        valueType: "int",
                        value: (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$isa$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["bitOf"])(v, i)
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
                if ((0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$isa$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["ready"])(t, ps)) {
                    const wA = portW[t.id]?.A ?? 0, wB = portW[t.id]?.B ?? 0;
                    if (!wA || !wB) {
                        return fail("ERROR: JOIN - both input wires need declared widths (set WIDTH on the wires)", t.id);
                    }
                    if (wA + wB > __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$isa$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["MAX_BUS"]) {
                        return fail(`ERROR: JOIN - result would be ${wA + wB} bits wide (max ${__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$isa$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["MAX_BUS"]})`, t.id);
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
                if (!(0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$isa$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["isBusWidth"])(w) || !Number.isInteger(i0) || i0 < 0 || i0 + w > __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$isa$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["MAX_BUS"]) {
                    return fail(`ERROR: SLICE - invalid width/index (width 1..${__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$isa$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["MAX_BUS"]}, index ≥ 0, index+width ≤ ${__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$isa$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["MAX_BUS"]})`, t.id);
                }
                const wv = portW[t.id]?.in ?? 0;
                if (wv && wv < i0 + w) {
                    return fail(`ERROR: SLICE - bus too narrow (needs ${i0 + w} bits, wire is ${wv})`, t.id);
                }
                if (!wv) {
                    return fail(`ERROR: SLICE - input needs a declared bus of ${i0 + w}+ bits (word wires have no bits to tap)`, t.id);
                }
                const v = num(ports[t.id].in) ? asNum(ports[t.id].in) : NaN;
                if (!Number.isInteger(v) || v < 0 || v > (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$isa$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["busMax"])(wv)) {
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
        if ((0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$isa$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["isSource"])(n)) continue;
        if (done[n.id]) continue;
        if ((0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$isa$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["inputsOf"])(n).length === 0) continue; // nothing declared to wait for
        // sinks with a single `in` (write/print/display) and load report
        // "no input"/"waiting" distinctly (legacy shapes preserved);
        // everything else: the uniform waiting-for-N-inputs form
        const m = n.kind === "write" || n.kind === "print" || n.kind === "display" ? (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$isa$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["noInput"])(n) : (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$isa$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["waitingFor"])(n, ps);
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
        const w = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$isa$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["isBusWidth"])(n.width) ? n.width : 1;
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
}),
"[project]/src/shape-computer/NodeSvg.tsx [app-ssr] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "NodeSvg",
    ()=>NodeSvg,
    "inputPorts",
    ()=>inputPorts,
    "strokeFor",
    ()=>strokeFor
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/ssr/react-jsx-dev-runtime.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/shape-computer/evaluator.ts [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$isa$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/shape-computer/isa.ts [app-ssr] (ecmascript)");
"use client";
;
;
;
function inputPorts(n) {
    return (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$isa$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["inputsOf"])(n).map((p)=>({
            port: p.port,
            ...(0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["port"])(n, p.port)
        }));
}
// default shown for unset variables (matches the runtime's readVar default)
const ZERO_VALUE = {
    valueType: "int",
    value: 0
};
function strokeFor(n, pv) {
    const v = pv ?? n.value;
    return n.kind === "value" ? v ? __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"][v.valueType] : __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].op : n.kind in __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"] ? __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"][n.kind] : __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].op;
}
function NodeSvg({ n, isSel, isAct, pv, snap, defs, highlightPort, onStartDrag, onStartConn, onEdit }) {
    const stroke = strokeFor(n, pv);
    const v = pv ?? n.value;
    const hp = (portName)=>`mc-port ${highlightPort?.id === n.id && highlightPort.port === portName ? "is-hot" : ""}`;
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("g", {
        transform: `translate(${n.x},${n.y})`,
        className: `mc-node ${isSel ? "is-sel" : ""} ${isAct ? "is-active" : ""}`,
        children: [
            isAct && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("circle", {
                r: 40,
                fill: "none",
                stroke: stroke,
                strokeWidth: "0.6",
                opacity: "0.5",
                className: "mc-halo"
            }, void 0, false, {
                fileName: "[project]/src/shape-computer/NodeSvg.tsx",
                lineNumber: 55,
                columnNumber: 17
            }, this),
            n.kind === "value" && (()=>{
                const r = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["dia"])(v) / 2;
                return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Fragment"], {
                    children: [
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("circle", {
                            r: r,
                            fill: stroke,
                            stroke: isSel ? "#fff" : stroke,
                            strokeWidth: isSel ? 2 : 1,
                            opacity: "0.95",
                            onMouseDown: (e)=>onStartDrag(n.id, e),
                            onDoubleClick: ()=>onEdit(n.id)
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/NodeSvg.tsx",
                            lineNumber: 61,
                            columnNumber: 13
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("text", {
                            textAnchor: "middle",
                            dy: "0.35em",
                            className: "mc-label",
                            fill: "#08131f",
                            children: (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["fmt"])(v)
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/NodeSvg.tsx",
                            lineNumber: 64,
                            columnNumber: 13
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("circle", {
                            cx: r,
                            cy: 0,
                            r: "6",
                            fill: "#08131f",
                            stroke: stroke,
                            strokeWidth: "1.5",
                            className: "mc-port",
                            onMouseDown: (e)=>onStartConn(n.id, e)
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/NodeSvg.tsx",
                            lineNumber: 65,
                            columnNumber: 13
                        }, this)
                    ]
                }, void 0, true);
            })(),
            n.kind === "read" && (()=>{
                const cv = snap.vars[n.name ?? "_"] ?? ZERO_VALUE;
                const r = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["dia"])(cv) / 2;
                return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Fragment"], {
                    children: [
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("circle", {
                            r: r,
                            fill: stroke,
                            stroke: isSel ? "#fff" : stroke,
                            strokeWidth: isSel ? 2 : 1,
                            opacity: "0.95",
                            onMouseDown: (e)=>onStartDrag(n.id, e),
                            onDoubleClick: ()=>onEdit(n.id)
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/NodeSvg.tsx",
                            lineNumber: 75,
                            columnNumber: 13
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("text", {
                            textAnchor: "middle",
                            dy: "-0.1em",
                            className: "mc-label-sm",
                            fill: "#08131f",
                            children: n.name ?? "_"
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/NodeSvg.tsx",
                            lineNumber: 78,
                            columnNumber: 13
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("text", {
                            textAnchor: "middle",
                            dy: "1em",
                            className: "mc-label",
                            fill: "#08131f",
                            children: (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["fmt"])(cv)
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/NodeSvg.tsx",
                            lineNumber: 79,
                            columnNumber: 13
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("circle", {
                            cx: r,
                            cy: 0,
                            r: "6",
                            fill: "#08131f",
                            stroke: stroke,
                            strokeWidth: "1.5",
                            className: "mc-port",
                            onMouseDown: (e)=>onStartConn(n.id, e)
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/NodeSvg.tsx",
                            lineNumber: 80,
                            columnNumber: 13
                        }, this)
                    ]
                }, void 0, true);
            })(),
            n.kind === "in" && (()=>{
                const ch = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$isa$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["parseChannel"])(n.name ?? "") ?? {
                    dev: "",
                    ch: ""
                };
                let val = "—";
                let hot = false;
                if (ch.dev === "KEY") {
                    hot = snap.keys.includes(ch.ch);
                    val = hot ? "1" : "0";
                } else if (ch.dev === "KEYEV") {
                    const it = snap.inputTick;
                    const fired = it ? ch.ch === "LAST" ? it.lastKey !== "" : it.downs.includes(ch.ch) : false;
                    val = ch.ch === "LAST" ? it?.lastKey || "—" : fired ? "1" : "0";
                    hot = fired;
                } else if (ch.dev === "MOUSE") {
                    const m = snap.mouse;
                    if (ch.ch === "X") val = String(m.x);
                    else if (ch.ch === "Y") val = String(m.y);
                    else if (ch.ch === "L" || ch.ch === "M" || ch.ch === "R") {
                        const idx = ch.ch === "L" ? 0 : ch.ch === "M" ? 1 : 2;
                        hot = m.buttons.includes(idx);
                        val = hot ? "1" : "0";
                    } else if (ch.ch === "CLK") {
                        hot = (snap.inputTick?.clicks ?? 0) > 0;
                        val = String(snap.inputTick?.clicks ?? 0);
                    }
                } else if (ch.dev === "TIME") {
                    const tm = snap.time;
                    if (tm) {
                        if (ch.ch === "TICKS") val = String(tm.ticks);
                        else if (ch.ch === "MS") {
                            val = String(tm.ms);
                            hot = true;
                        } else if (ch.ch === "SEC") {
                            val = String(Math.round(tm.sec * 100) / 100);
                            hot = true;
                        } else if (ch.ch === "DT") val = String(tm.dt);
                    }
                }
                const r = 20;
                return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Fragment"], {
                    children: [
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("circle", {
                            r: r,
                            fill: hot ? stroke : "#0d1626",
                            stroke: isSel ? "#fff" : stroke,
                            strokeWidth: isSel ? 2 : 1.5,
                            opacity: hot ? 0.95 : 0.6,
                            onMouseDown: (e)=>onStartDrag(n.id, e),
                            onDoubleClick: ()=>onEdit(n.id)
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/NodeSvg.tsx",
                            lineNumber: 121,
                            columnNumber: 13
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("text", {
                            textAnchor: "middle",
                            dy: "-0.1em",
                            className: "mc-label-sm",
                            fill: hot ? "#08131f" : stroke,
                            children: (n.name ?? "?").slice(0, 10)
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/NodeSvg.tsx",
                            lineNumber: 124,
                            columnNumber: 13
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("text", {
                            textAnchor: "middle",
                            dy: "1em",
                            className: "mc-label",
                            fill: hot ? "#08131f" : stroke,
                            children: val
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/NodeSvg.tsx",
                            lineNumber: 125,
                            columnNumber: 13
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("circle", {
                            cx: r,
                            cy: 0,
                            r: "6",
                            fill: "#08131f",
                            stroke: stroke,
                            strokeWidth: "1.5",
                            className: "mc-port",
                            onMouseDown: (e)=>onStartConn(n.id, e)
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/NodeSvg.tsx",
                            lineNumber: 126,
                            columnNumber: 13
                        }, this)
                    ]
                }, void 0, true);
            })(),
            n.kind === "operator" && (()=>{
                const h = 28;
                let pts = "", lab = opLabel(n.op);
                if (n.op === "add") pts = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["poly"])(4, h);
                else if (n.op === "sub") pts = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["poly"])(4, h);
                else if (n.op === "multiply") pts = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["poly"])(5, h);
                else if (n.op === "divide") pts = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["star"])(5, h * 1.15, h * 0.5);
                else pts = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["poly"])(3, h * 1.15);
                const aP = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["port"])(n, "A"), bP = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["port"])(n, "B"), oP = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["port"])(n, "out");
                return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Fragment"], {
                    children: [
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("polygon", {
                            points: pts,
                            fill: "#0d1626",
                            stroke: isSel ? "#fff" : __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].op,
                            strokeWidth: isSel ? 2 : 1.25,
                            onMouseDown: (e)=>onStartDrag(n.id, e),
                            onDoubleClick: ()=>onEdit(n.id)
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/NodeSvg.tsx",
                            lineNumber: 142,
                            columnNumber: 13
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("text", {
                            textAnchor: "middle",
                            dy: "0.35em",
                            className: "mc-label",
                            fill: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].op,
                            children: lab
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/NodeSvg.tsx",
                            lineNumber: 145,
                            columnNumber: 13
                        }, this),
                        pv && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("g", {
                            transform: `translate(${h + 18}, 0)`,
                            children: [
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("circle", {
                                    r: (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["dia"])(pv) / 2,
                                    fill: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"][pv.valueType],
                                    stroke: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"][pv.valueType],
                                    strokeWidth: "1",
                                    opacity: "0.95",
                                    className: "mc-produced"
                                }, void 0, false, {
                                    fileName: "[project]/src/shape-computer/NodeSvg.tsx",
                                    lineNumber: 148,
                                    columnNumber: 17
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("text", {
                                    textAnchor: "middle",
                                    dy: "0.35em",
                                    className: "mc-label",
                                    fill: "#08131f",
                                    children: (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["fmt"])(pv)
                                }, void 0, false, {
                                    fileName: "[project]/src/shape-computer/NodeSvg.tsx",
                                    lineNumber: 149,
                                    columnNumber: 17
                                }, this)
                            ]
                        }, void 0, true, {
                            fileName: "[project]/src/shape-computer/NodeSvg.tsx",
                            lineNumber: 147,
                            columnNumber: 15
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("circle", {
                            cx: aP.x - n.x,
                            cy: aP.y - n.y,
                            r: "6",
                            fill: "#08131f",
                            stroke: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].op,
                            strokeWidth: "1.5",
                            className: hp("A"),
                            onMouseDown: (e)=>e.stopPropagation()
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/NodeSvg.tsx",
                            lineNumber: 152,
                            columnNumber: 13
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("circle", {
                            cx: bP.x - n.x,
                            cy: bP.y - n.y,
                            r: "6",
                            fill: "#08131f",
                            stroke: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].op,
                            strokeWidth: "1.5",
                            className: hp("B"),
                            onMouseDown: (e)=>e.stopPropagation()
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/NodeSvg.tsx",
                            lineNumber: 153,
                            columnNumber: 13
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("circle", {
                            cx: oP.x - n.x,
                            cy: oP.y - n.y,
                            r: "6",
                            fill: "#08131f",
                            stroke: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].op,
                            strokeWidth: "1.5",
                            className: "mc-port",
                            onMouseDown: (e)=>onStartConn(n.id, e)
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/NodeSvg.tsx",
                            lineNumber: 154,
                            columnNumber: 13
                        }, this)
                    ]
                }, void 0, true);
            })(),
            n.kind === "if" && (()=>{
                const h = 32;
                const pts = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["diamond"])(h);
                const iP = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["port"])(n, "in"), aP = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["port"])(n, "A"), bP = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["port"])(n, "B"), oP = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["port"])(n, "out");
                return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Fragment"], {
                    children: [
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("polygon", {
                            points: pts,
                            fill: "#0d1626",
                            stroke: isSel ? "#fff" : __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].if,
                            strokeWidth: isSel ? 2 : 1.25,
                            onMouseDown: (e)=>onStartDrag(n.id, e)
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/NodeSvg.tsx",
                            lineNumber: 165,
                            columnNumber: 13
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("text", {
                            textAnchor: "middle",
                            dy: "0.35em",
                            className: "mc-label-sm",
                            fill: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].if,
                            children: "IF"
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/NodeSvg.tsx",
                            lineNumber: 167,
                            columnNumber: 13
                        }, this),
                        pv && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("g", {
                            transform: `translate(${h + 18}, 0)`,
                            children: [
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("circle", {
                                    r: (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["dia"])(pv) / 2,
                                    fill: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"][pv.valueType],
                                    stroke: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"][pv.valueType],
                                    strokeWidth: "1",
                                    opacity: "0.95",
                                    className: "mc-produced"
                                }, void 0, false, {
                                    fileName: "[project]/src/shape-computer/NodeSvg.tsx",
                                    lineNumber: 170,
                                    columnNumber: 17
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("text", {
                                    textAnchor: "middle",
                                    dy: "0.35em",
                                    className: "mc-label",
                                    fill: "#08131f",
                                    children: (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["fmt"])(pv)
                                }, void 0, false, {
                                    fileName: "[project]/src/shape-computer/NodeSvg.tsx",
                                    lineNumber: 171,
                                    columnNumber: 17
                                }, this)
                            ]
                        }, void 0, true, {
                            fileName: "[project]/src/shape-computer/NodeSvg.tsx",
                            lineNumber: 169,
                            columnNumber: 15
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("circle", {
                            cx: iP.x - n.x,
                            cy: iP.y - n.y,
                            r: "6",
                            fill: "#08131f",
                            stroke: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].if,
                            strokeWidth: "1.5",
                            className: hp("in"),
                            onMouseDown: (e)=>e.stopPropagation()
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/NodeSvg.tsx",
                            lineNumber: 174,
                            columnNumber: 13
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("circle", {
                            cx: aP.x - n.x,
                            cy: aP.y - n.y,
                            r: "6",
                            fill: "#08131f",
                            stroke: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].if,
                            strokeWidth: "1.5",
                            className: hp("A"),
                            onMouseDown: (e)=>e.stopPropagation()
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/NodeSvg.tsx",
                            lineNumber: 175,
                            columnNumber: 13
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("circle", {
                            cx: bP.x - n.x,
                            cy: bP.y - n.y,
                            r: "6",
                            fill: "#08131f",
                            stroke: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].if,
                            strokeWidth: "1.5",
                            className: hp("B"),
                            onMouseDown: (e)=>e.stopPropagation()
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/NodeSvg.tsx",
                            lineNumber: 176,
                            columnNumber: 13
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("circle", {
                            cx: oP.x - n.x,
                            cy: oP.y - n.y,
                            r: "6",
                            fill: "#08131f",
                            stroke: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].if,
                            strokeWidth: "1.5",
                            className: "mc-port",
                            onMouseDown: (e)=>onStartConn(n.id, e)
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/NodeSvg.tsx",
                            lineNumber: 177,
                            columnNumber: 13
                        }, this)
                    ]
                }, void 0, true);
            })(),
            n.kind === "label" && (()=>{
                const w = 84, h = 28;
                const oP = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["port"])(n, "out");
                const isEntry = false; // entry marker is the canvas's concern (first label)
                void isEntry;
                return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Fragment"], {
                    children: [
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("rect", {
                            x: -w / 2,
                            y: -h / 2,
                            width: w,
                            height: h,
                            rx: "2",
                            fill: "#0d1626",
                            stroke: isSel ? "#fff" : __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].label,
                            strokeWidth: isSel ? 2 : 1.25,
                            onMouseDown: (e)=>onStartDrag(n.id, e),
                            onDoubleClick: ()=>onEdit(n.id)
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/NodeSvg.tsx",
                            lineNumber: 189,
                            columnNumber: 13
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("text", {
                            textAnchor: "middle",
                            dy: "0.35em",
                            className: "mc-label-sm",
                            fill: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].label,
                            children: [
                                "⚑ ",
                                n.name ?? "?"
                            ]
                        }, void 0, true, {
                            fileName: "[project]/src/shape-computer/NodeSvg.tsx",
                            lineNumber: 192,
                            columnNumber: 13
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("circle", {
                            cx: oP.x - n.x,
                            cy: oP.y - n.y,
                            r: "6",
                            fill: "#08131f",
                            stroke: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].label,
                            strokeWidth: "1.5",
                            className: "mc-port",
                            onMouseDown: (e)=>onStartConn(n.id, e)
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/NodeSvg.tsx",
                            lineNumber: 193,
                            columnNumber: 13
                        }, this)
                    ]
                }, void 0, true);
            })(),
            n.kind === "jump" && (()=>{
                const w = 76, h = 32;
                const iP = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["port"])(n, "in"), aP = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["port"])(n, "A");
                return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Fragment"], {
                    children: [
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("rect", {
                            x: -w / 2,
                            y: -h / 2,
                            width: w,
                            height: h,
                            rx: "1",
                            fill: "#0d1626",
                            stroke: isSel ? "#fff" : __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].jump,
                            strokeWidth: isSel ? 2 : 1.25,
                            onMouseDown: (e)=>onStartDrag(n.id, e)
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/NodeSvg.tsx",
                            lineNumber: 203,
                            columnNumber: 13
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("text", {
                            textAnchor: "middle",
                            dy: "-0.15em",
                            className: "mc-label-sm",
                            fill: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].jump,
                            children: "JUMP"
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/NodeSvg.tsx",
                            lineNumber: 205,
                            columnNumber: 13
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("text", {
                            textAnchor: "middle",
                            dy: "1em",
                            className: "mc-label",
                            fill: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].jump,
                            children: "↪"
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/NodeSvg.tsx",
                            lineNumber: 206,
                            columnNumber: 13
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("circle", {
                            cx: iP.x - n.x,
                            cy: iP.y - n.y,
                            r: "6",
                            fill: "#08131f",
                            stroke: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].jump,
                            strokeWidth: "1.5",
                            className: hp("in"),
                            onMouseDown: (e)=>e.stopPropagation()
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/NodeSvg.tsx",
                            lineNumber: 207,
                            columnNumber: 13
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("circle", {
                            cx: aP.x - n.x,
                            cy: aP.y - n.y,
                            r: "6",
                            fill: "#08131f",
                            stroke: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].jump,
                            strokeWidth: "1.5",
                            className: hp("A"),
                            onMouseDown: (e)=>e.stopPropagation()
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/NodeSvg.tsx",
                            lineNumber: 208,
                            columnNumber: 13
                        }, this)
                    ]
                }, void 0, true);
            })(),
            n.kind === "jumpif" && (()=>{
                const h = 32;
                const pts = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["diamond"])(h);
                const iP = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["port"])(n, "in"), aP = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["port"])(n, "A"), bP = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["port"])(n, "B");
                return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Fragment"], {
                    children: [
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("polygon", {
                            points: pts,
                            fill: "#0d1626",
                            stroke: isSel ? "#fff" : __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].jumpif,
                            strokeWidth: isSel ? 2 : 1.25,
                            onMouseDown: (e)=>onStartDrag(n.id, e)
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/NodeSvg.tsx",
                            lineNumber: 219,
                            columnNumber: 13
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("text", {
                            textAnchor: "middle",
                            dy: "0.35em",
                            className: "mc-label-sm",
                            fill: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].jumpif,
                            children: "JIF"
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/NodeSvg.tsx",
                            lineNumber: 221,
                            columnNumber: 13
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("circle", {
                            cx: iP.x - n.x,
                            cy: iP.y - n.y,
                            r: "6",
                            fill: "#08131f",
                            stroke: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].jumpif,
                            strokeWidth: "1.5",
                            className: hp("in"),
                            onMouseDown: (e)=>e.stopPropagation()
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/NodeSvg.tsx",
                            lineNumber: 222,
                            columnNumber: 13
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("circle", {
                            cx: aP.x - n.x,
                            cy: aP.y - n.y,
                            r: "6",
                            fill: "#08131f",
                            stroke: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].jumpif,
                            strokeWidth: "1.5",
                            className: hp("A"),
                            onMouseDown: (e)=>e.stopPropagation()
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/NodeSvg.tsx",
                            lineNumber: 223,
                            columnNumber: 13
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("circle", {
                            cx: bP.x - n.x,
                            cy: bP.y - n.y,
                            r: "6",
                            fill: "#08131f",
                            stroke: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].jumpif,
                            strokeWidth: "1.5",
                            className: hp("B"),
                            onMouseDown: (e)=>e.stopPropagation()
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/NodeSvg.tsx",
                            lineNumber: 224,
                            columnNumber: 13
                        }, this)
                    ]
                }, void 0, true);
            })(),
            n.kind === "gfx" && (()=>{
                const h = 34;
                const pts = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["poly"])(6, h);
                const ip = inputPorts(n);
                return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Fragment"], {
                    children: [
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("polygon", {
                            points: pts,
                            fill: "#0d1626",
                            stroke: isSel ? "#fff" : __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].gfx,
                            strokeWidth: isSel ? 2 : 1.25,
                            onMouseDown: (e)=>onStartDrag(n.id, e),
                            onDoubleClick: ()=>onEdit(n.id)
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/NodeSvg.tsx",
                            lineNumber: 235,
                            columnNumber: 13
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("text", {
                            textAnchor: "middle",
                            dy: "0.35em",
                            className: "mc-label-sm",
                            fill: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].gfx,
                            children: (n.op ?? "").toUpperCase()
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/NodeSvg.tsx",
                            lineNumber: 238,
                            columnNumber: 13
                        }, this),
                        ip.map((pp)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("circle", {
                                cx: pp.x - n.x,
                                cy: pp.y - n.y,
                                r: "6",
                                fill: "#08131f",
                                stroke: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].gfx,
                                strokeWidth: "1.5",
                                className: hp(pp.port),
                                onMouseDown: (e)=>e.stopPropagation()
                            }, pp.port, false, {
                                fileName: "[project]/src/shape-computer/NodeSvg.tsx",
                                lineNumber: 242,
                                columnNumber: 15
                            }, this))
                    ]
                }, void 0, true);
            })(),
            n.kind === "write" && (()=>{
                const h = 32;
                const pts = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["poly"])(5, h);
                const iP = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["port"])(n, "in");
                return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Fragment"], {
                    children: [
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("polygon", {
                            points: pts,
                            fill: "#0d1626",
                            stroke: isSel ? "#fff" : __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].write,
                            strokeWidth: isSel ? 2 : 1.25,
                            onMouseDown: (e)=>onStartDrag(n.id, e),
                            onDoubleClick: ()=>onEdit(n.id)
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/NodeSvg.tsx",
                            lineNumber: 256,
                            columnNumber: 13
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("text", {
                            textAnchor: "middle",
                            dy: "-0.1em",
                            className: "mc-label-sm",
                            fill: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].write,
                            children: "WRITE"
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/NodeSvg.tsx",
                            lineNumber: 259,
                            columnNumber: 13
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("text", {
                            textAnchor: "middle",
                            dy: "1em",
                            className: "mc-label",
                            fill: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].write,
                            children: n.name ?? "_"
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/NodeSvg.tsx",
                            lineNumber: 260,
                            columnNumber: 13
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("circle", {
                            cx: iP.x - n.x,
                            cy: iP.y - n.y,
                            r: "6",
                            fill: "#08131f",
                            stroke: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].write,
                            strokeWidth: "1.5",
                            className: hp("in"),
                            onMouseDown: (e)=>e.stopPropagation()
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/NodeSvg.tsx",
                            lineNumber: 261,
                            columnNumber: 13
                        }, this)
                    ]
                }, void 0, true);
            })(),
            n.kind === "load" && (()=>{
                const w = 70, h = 32;
                const aP = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["port"])(n, "A"), oP = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["port"])(n, "out");
                return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Fragment"], {
                    children: [
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("rect", {
                            x: -w / 2,
                            y: -h / 2,
                            width: w,
                            height: h,
                            rx: "1",
                            fill: "#0d1626",
                            stroke: isSel ? "#fff" : __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].load,
                            strokeWidth: isSel ? 1.5 : 1,
                            onMouseDown: (e)=>onStartDrag(n.id, e)
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/NodeSvg.tsx",
                            lineNumber: 271,
                            columnNumber: 13
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("text", {
                            textAnchor: "middle",
                            dy: "-0.15em",
                            className: "mc-label-sm",
                            fill: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].load,
                            children: "LOAD"
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/NodeSvg.tsx",
                            lineNumber: 273,
                            columnNumber: 13
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("text", {
                            textAnchor: "middle",
                            dy: "1em",
                            className: "mc-label",
                            fill: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].load,
                            children: pv ? (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["fmt"])(pv) : "@?"
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/NodeSvg.tsx",
                            lineNumber: 274,
                            columnNumber: 13
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("circle", {
                            cx: aP.x - n.x,
                            cy: aP.y - n.y,
                            r: "6",
                            fill: "#08131f",
                            stroke: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].load,
                            strokeWidth: "1.5",
                            className: hp("A"),
                            onMouseDown: (e)=>e.stopPropagation()
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/NodeSvg.tsx",
                            lineNumber: 275,
                            columnNumber: 13
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("circle", {
                            cx: oP.x - n.x,
                            cy: oP.y - n.y,
                            r: "6",
                            fill: "#08131f",
                            stroke: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].load,
                            strokeWidth: "1.5",
                            className: "mc-port",
                            onMouseDown: (e)=>onStartConn(n.id, e)
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/NodeSvg.tsx",
                            lineNumber: 276,
                            columnNumber: 13
                        }, this)
                    ]
                }, void 0, true);
            })(),
            n.kind === "store" && (()=>{
                const h = 32;
                const aP = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["port"])(n, "A"), bP = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["port"])(n, "B");
                return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Fragment"], {
                    children: [
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("rect", {
                            x: -h,
                            y: -h,
                            width: h * 2,
                            height: h * 2,
                            rx: "1",
                            fill: "#0d1626",
                            stroke: isSel ? "#fff" : __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].store,
                            strokeWidth: isSel ? 1.5 : 1.25,
                            onMouseDown: (e)=>onStartDrag(n.id, e)
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/NodeSvg.tsx",
                            lineNumber: 286,
                            columnNumber: 13
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("text", {
                            textAnchor: "middle",
                            dy: "-0.1em",
                            className: "mc-label-sm",
                            fill: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].store,
                            children: "STORE"
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/NodeSvg.tsx",
                            lineNumber: 288,
                            columnNumber: 13
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("text", {
                            textAnchor: "middle",
                            dy: "1em",
                            className: "mc-label",
                            fill: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].store,
                            children: "A▼B"
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/NodeSvg.tsx",
                            lineNumber: 289,
                            columnNumber: 13
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("circle", {
                            cx: aP.x - n.x,
                            cy: aP.y - n.y,
                            r: "6",
                            fill: "#08131f",
                            stroke: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].store,
                            strokeWidth: "1.5",
                            className: hp("A"),
                            onMouseDown: (e)=>e.stopPropagation()
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/NodeSvg.tsx",
                            lineNumber: 290,
                            columnNumber: 13
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("circle", {
                            cx: bP.x - n.x,
                            cy: bP.y - n.y,
                            r: "6",
                            fill: "#08131f",
                            stroke: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].store,
                            strokeWidth: "1.5",
                            className: hp("B"),
                            onMouseDown: (e)=>e.stopPropagation()
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/NodeSvg.tsx",
                            lineNumber: 291,
                            columnNumber: 13
                        }, this)
                    ]
                }, void 0, true);
            })(),
            n.kind === "file" && (()=>{
                const w = 84, h = 72;
                const aP = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["port"])(n, "A"), oP = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["port"])(n, "out");
                const two = n.op === "write" || n.op === "rename";
                const bP = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["port"])(n, "B");
                return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Fragment"], {
                    children: [
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("rect", {
                            x: -w / 2,
                            y: -h / 2,
                            width: w,
                            height: h,
                            rx: "1",
                            fill: "#0d1626",
                            stroke: isSel ? "#fff" : __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].file,
                            strokeWidth: isSel ? 1.5 : 1,
                            onMouseDown: (e)=>onStartDrag(n.id, e),
                            onDoubleClick: ()=>onEdit(n.id)
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/NodeSvg.tsx",
                            lineNumber: 303,
                            columnNumber: 13
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("text", {
                            textAnchor: "middle",
                            dy: "-1.2em",
                            className: "mc-label-sm",
                            fill: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].file,
                            children: `F${(n.op ?? "").toUpperCase()}`
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/NodeSvg.tsx",
                            lineNumber: 306,
                            columnNumber: 13
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("text", {
                            textAnchor: "middle",
                            dy: "1.2em",
                            className: "mc-label",
                            fill: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].file,
                            children: pv ? (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["fmt"])(pv) : "…"
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/NodeSvg.tsx",
                            lineNumber: 307,
                            columnNumber: 13
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("circle", {
                            cx: aP.x - n.x,
                            cy: aP.y - n.y,
                            r: "6",
                            fill: "#08131f",
                            stroke: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].file,
                            strokeWidth: "1.5",
                            className: hp("A"),
                            onMouseDown: (e)=>e.stopPropagation()
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/NodeSvg.tsx",
                            lineNumber: 308,
                            columnNumber: 13
                        }, this),
                        two && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("circle", {
                            cx: bP.x - n.x,
                            cy: bP.y - n.y,
                            r: "6",
                            fill: "#08131f",
                            stroke: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].file,
                            strokeWidth: "1.5",
                            className: hp("B"),
                            onMouseDown: (e)=>e.stopPropagation()
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/NodeSvg.tsx",
                            lineNumber: 309,
                            columnNumber: 21
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("circle", {
                            cx: oP.x - n.x,
                            cy: oP.y - n.y,
                            r: "6",
                            fill: "#08131f",
                            stroke: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].file,
                            strokeWidth: "1.5",
                            className: "mc-port",
                            onMouseDown: (e)=>onStartConn(n.id, e)
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/NodeSvg.tsx",
                            lineNumber: 310,
                            columnNumber: 13
                        }, this)
                    ]
                }, void 0, true);
            })(),
            n.kind === "display" && (()=>{
                const w = 70, h = 32;
                const iP = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["port"])(n, "in");
                const cv = snap.displays[n.name ?? "_"];
                return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Fragment"], {
                    children: [
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("rect", {
                            x: -w / 2,
                            y: -h / 2,
                            width: w,
                            height: h,
                            rx: "1",
                            fill: "#0d1626",
                            stroke: isSel ? "#fff" : __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].display,
                            strokeWidth: isSel ? 1.5 : 1,
                            onMouseDown: (e)=>onStartDrag(n.id, e),
                            onDoubleClick: ()=>onEdit(n.id)
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/NodeSvg.tsx",
                            lineNumber: 321,
                            columnNumber: 13
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("text", {
                            textAnchor: "middle",
                            dy: "-0.15em",
                            className: "mc-label-sm",
                            fill: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].display,
                            children: "DISP"
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/NodeSvg.tsx",
                            lineNumber: 324,
                            columnNumber: 13
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("text", {
                            textAnchor: "middle",
                            dy: "1em",
                            className: "mc-label",
                            fill: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].display,
                            children: cv ? (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["fmt"])(cv) : "—"
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/NodeSvg.tsx",
                            lineNumber: 325,
                            columnNumber: 13
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("circle", {
                            cx: iP.x - n.x,
                            cy: iP.y - n.y,
                            r: "6",
                            fill: "#08131f",
                            stroke: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].display,
                            strokeWidth: "1.5",
                            className: hp("in"),
                            onMouseDown: (e)=>e.stopPropagation()
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/NodeSvg.tsx",
                            lineNumber: 326,
                            columnNumber: 13
                        }, this)
                    ]
                }, void 0, true);
            })(),
            n.kind === "xy" && (()=>{
                const h = 32;
                const aP = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["port"])(n, "A"), bP = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["port"])(n, "B");
                const xyPos = snap.xy;
                return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Fragment"], {
                    children: [
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("rect", {
                            x: -h,
                            y: -h,
                            width: h * 2,
                            height: h * 2,
                            rx: "1",
                            fill: "#0d1626",
                            stroke: isSel ? "#fff" : __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].xy,
                            strokeWidth: isSel ? 1.5 : 1.25,
                            onMouseDown: (e)=>onStartDrag(n.id, e)
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/NodeSvg.tsx",
                            lineNumber: 337,
                            columnNumber: 13
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("text", {
                            textAnchor: "middle",
                            dy: "-0.1em",
                            className: "mc-label-sm",
                            fill: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].xy,
                            children: "XY"
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/NodeSvg.tsx",
                            lineNumber: 339,
                            columnNumber: 13
                        }, this),
                        xyPos && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("text", {
                            textAnchor: "middle",
                            dy: "1em",
                            className: "mc-label",
                            fill: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].xy,
                            children: [
                                Math.round(xyPos.x),
                                ",",
                                Math.round(xyPos.y)
                            ]
                        }, void 0, true, {
                            fileName: "[project]/src/shape-computer/NodeSvg.tsx",
                            lineNumber: 340,
                            columnNumber: 23
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("circle", {
                            cx: aP.x - n.x,
                            cy: aP.y - n.y,
                            r: "6",
                            fill: "#08131f",
                            stroke: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].xy,
                            strokeWidth: "1.5",
                            className: hp("A"),
                            onMouseDown: (e)=>e.stopPropagation()
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/NodeSvg.tsx",
                            lineNumber: 341,
                            columnNumber: 13
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("circle", {
                            cx: bP.x - n.x,
                            cy: bP.y - n.y,
                            r: "6",
                            fill: "#08131f",
                            stroke: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].xy,
                            strokeWidth: "1.5",
                            className: hp("B"),
                            onMouseDown: (e)=>e.stopPropagation()
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/NodeSvg.tsx",
                            lineNumber: 342,
                            columnNumber: 13
                        }, this)
                    ]
                }, void 0, true);
            })(),
            n.kind === "print" && (()=>{
                const h = 32;
                const pts = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["poly"])(6, h * 1.1, 0);
                const iP = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["port"])(n, "in");
                return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Fragment"], {
                    children: [
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("polygon", {
                            points: pts,
                            fill: "#0d1626",
                            stroke: isSel ? "#fff" : __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].op,
                            strokeWidth: isSel ? 2 : 1.25,
                            onMouseDown: (e)=>onStartDrag(n.id, e)
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/NodeSvg.tsx",
                            lineNumber: 353,
                            columnNumber: 13
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("text", {
                            textAnchor: "middle",
                            dy: "-0.15em",
                            className: "mc-label-sm",
                            fill: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].op,
                            children: "PRINT"
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/NodeSvg.tsx",
                            lineNumber: 355,
                            columnNumber: 13
                        }, this),
                        pv && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("text", {
                            textAnchor: "middle",
                            dy: "1.1em",
                            className: "mc-label",
                            fill: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"][pv.valueType],
                            children: (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["fmt"])(pv)
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/NodeSvg.tsx",
                            lineNumber: 356,
                            columnNumber: 20
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("circle", {
                            cx: iP.x - n.x,
                            cy: iP.y - n.y,
                            r: "6",
                            fill: "#08131f",
                            stroke: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].op,
                            strokeWidth: "1.5",
                            className: hp("in"),
                            onMouseDown: (e)=>e.stopPropagation()
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/NodeSvg.tsx",
                            lineNumber: 357,
                            columnNumber: 13
                        }, this)
                    ]
                }, void 0, true);
            })(),
            n.kind === "gate" && (()=>{
                const h = 22;
                const pts = n.op === "not" ? (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["poly"])(3, h * 1.3) : (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["poly"])(6, h);
                const iP = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["port"])(n, "in"), aP = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["port"])(n, "A"), bP = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["port"])(n, "B"), oP = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["port"])(n, "out");
                return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Fragment"], {
                    children: [
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("polygon", {
                            points: pts,
                            fill: "#0d1626",
                            stroke: isSel ? "#fff" : __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].gate,
                            strokeWidth: isSel ? 2 : 1.25,
                            onMouseDown: (e)=>onStartDrag(n.id, e),
                            onDoubleClick: ()=>onEdit(n.id)
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/NodeSvg.tsx",
                            lineNumber: 369,
                            columnNumber: 13
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("text", {
                            textAnchor: "middle",
                            dy: "0.35em",
                            className: "mc-label-sm",
                            fill: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].gate,
                            children: (n.op ?? "and").toUpperCase()
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/NodeSvg.tsx",
                            lineNumber: 372,
                            columnNumber: 13
                        }, this),
                        pv && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("g", {
                            transform: `translate(${h + 16}, 0)`,
                            children: [
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("circle", {
                                    r: "12",
                                    fill: pv.value === 1 ? __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].gate : "#1a2433",
                                    stroke: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].gate,
                                    strokeWidth: "1",
                                    className: "mc-produced"
                                }, void 0, false, {
                                    fileName: "[project]/src/shape-computer/NodeSvg.tsx",
                                    lineNumber: 375,
                                    columnNumber: 17
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("text", {
                                    textAnchor: "middle",
                                    dy: "0.35em",
                                    className: "mc-label",
                                    fill: pv.value === 1 ? "#08131f" : __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].gate,
                                    children: (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["fmt"])(pv)
                                }, void 0, false, {
                                    fileName: "[project]/src/shape-computer/NodeSvg.tsx",
                                    lineNumber: 376,
                                    columnNumber: 17
                                }, this)
                            ]
                        }, void 0, true, {
                            fileName: "[project]/src/shape-computer/NodeSvg.tsx",
                            lineNumber: 374,
                            columnNumber: 15
                        }, this),
                        n.op === "not" ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("circle", {
                            cx: iP.x - n.x,
                            cy: iP.y - n.y,
                            r: "6",
                            fill: "#08131f",
                            stroke: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].gate,
                            strokeWidth: "1.5",
                            className: hp("in"),
                            onMouseDown: (e)=>e.stopPropagation()
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/NodeSvg.tsx",
                            lineNumber: 380,
                            columnNumber: 17
                        }, this) : /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Fragment"], {
                            children: [
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("circle", {
                                    cx: aP.x - n.x,
                                    cy: aP.y - n.y,
                                    r: "6",
                                    fill: "#08131f",
                                    stroke: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].gate,
                                    strokeWidth: "1.5",
                                    className: hp("A"),
                                    onMouseDown: (e)=>e.stopPropagation()
                                }, void 0, false, {
                                    fileName: "[project]/src/shape-computer/NodeSvg.tsx",
                                    lineNumber: 382,
                                    columnNumber: 17
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("circle", {
                                    cx: bP.x - n.x,
                                    cy: bP.y - n.y,
                                    r: "6",
                                    fill: "#08131f",
                                    stroke: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].gate,
                                    strokeWidth: "1.5",
                                    className: hp("B"),
                                    onMouseDown: (e)=>e.stopPropagation()
                                }, void 0, false, {
                                    fileName: "[project]/src/shape-computer/NodeSvg.tsx",
                                    lineNumber: 383,
                                    columnNumber: 17
                                }, this)
                            ]
                        }, void 0, true),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("circle", {
                            cx: oP.x - n.x,
                            cy: oP.y - n.y,
                            r: "6",
                            fill: "#08131f",
                            stroke: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].gate,
                            strokeWidth: "1.5",
                            className: "mc-port",
                            onMouseDown: (e)=>onStartConn(n.id, e)
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/NodeSvg.tsx",
                            lineNumber: 385,
                            columnNumber: 13
                        }, this)
                    ]
                }, void 0, true);
            })(),
            (n.kind === "dff" || n.kind === "reg") && (()=>{
                const w = 84, h = 48;
                const aP = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["port"])(n, "A"), bP = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["port"])(n, "B"), qP = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["port"])(n, "Q"), nqP = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["port"])(n, "nQ");
                const ffv = snap.ffs[n.id];
                const shown = ffv ?? n.value;
                return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Fragment"], {
                    children: [
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("rect", {
                            x: -w / 2,
                            y: -h / 2,
                            width: w,
                            height: h,
                            rx: "2",
                            fill: "#0d1626",
                            stroke: isSel ? "#fff" : stroke,
                            strokeWidth: isSel ? 2 : 1.25,
                            onMouseDown: (e)=>onStartDrag(n.id, e),
                            onDoubleClick: ()=>onEdit(n.id)
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/NodeSvg.tsx",
                            lineNumber: 397,
                            columnNumber: 13
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("text", {
                            textAnchor: "middle",
                            dy: "-0.15em",
                            className: "mc-label-sm",
                            fill: stroke,
                            children: n.kind === "dff" ? "DFF" : `REG${n.width ?? 1}`
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/NodeSvg.tsx",
                            lineNumber: 400,
                            columnNumber: 13
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("text", {
                            textAnchor: "middle",
                            dy: "1.05em",
                            className: "mc-label",
                            fill: stroke,
                            children: shown !== undefined ? (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["fmt"])(shown) : "?"
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/NodeSvg.tsx",
                            lineNumber: 401,
                            columnNumber: 13
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("text", {
                            x: -w / 2 + 5,
                            y: -2,
                            className: "mc-label-sm",
                            fill: stroke,
                            opacity: "0.7",
                            children: n.kind === "dff" ? "D" : "data"
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/NodeSvg.tsx",
                            lineNumber: 402,
                            columnNumber: 13
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("text", {
                            x: -w / 2 + 5,
                            y: h / 2 - 4,
                            className: "mc-label-sm",
                            fill: stroke,
                            opacity: "0.7",
                            children: n.kind === "dff" ? "clk" : "load"
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/NodeSvg.tsx",
                            lineNumber: 403,
                            columnNumber: 13
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("circle", {
                            cx: aP.x - n.x,
                            cy: aP.y - n.y,
                            r: "6",
                            fill: "#08131f",
                            stroke: stroke,
                            strokeWidth: "1.5",
                            className: hp("A"),
                            onMouseDown: (e)=>e.stopPropagation()
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/NodeSvg.tsx",
                            lineNumber: 404,
                            columnNumber: 13
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("circle", {
                            cx: bP.x - n.x,
                            cy: bP.y - n.y,
                            r: "6",
                            fill: "#08131f",
                            stroke: stroke,
                            strokeWidth: "1.5",
                            className: hp("B"),
                            onMouseDown: (e)=>e.stopPropagation()
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/NodeSvg.tsx",
                            lineNumber: 405,
                            columnNumber: 13
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("circle", {
                            cx: qP.x - n.x,
                            cy: qP.y - n.y,
                            r: "6",
                            fill: "#08131f",
                            stroke: stroke,
                            strokeWidth: "1.5",
                            className: "mc-port",
                            onMouseDown: (e)=>onStartConn(n.id, e, "Q")
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/NodeSvg.tsx",
                            lineNumber: 406,
                            columnNumber: 13
                        }, this),
                        n.kind === "dff" && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("circle", {
                            cx: nqP.x - n.x,
                            cy: nqP.y - n.y,
                            r: "6",
                            fill: "#08131f",
                            stroke: stroke,
                            strokeWidth: "1.5",
                            className: "mc-port",
                            onMouseDown: (e)=>onStartConn(n.id, e, "nQ")
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/NodeSvg.tsx",
                            lineNumber: 408,
                            columnNumber: 15
                        }, this)
                    ]
                }, void 0, true);
            })(),
            n.kind === "mux" && (()=>{
                const pts = "-28,-26 28,-12 28,12 -28,26";
                const iP = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["port"])(n, "in"), aP = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["port"])(n, "A"), bP = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["port"])(n, "B"), oP = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["port"])(n, "out");
                return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Fragment"], {
                    children: [
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("polygon", {
                            points: pts,
                            fill: "#0d1626",
                            stroke: isSel ? "#fff" : __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].mux,
                            strokeWidth: isSel ? 2 : 1.25,
                            onMouseDown: (e)=>onStartDrag(n.id, e),
                            onDoubleClick: ()=>onEdit(n.id)
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/NodeSvg.tsx",
                            lineNumber: 419,
                            columnNumber: 13
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("text", {
                            textAnchor: "middle",
                            dy: "0.35em",
                            className: "mc-label-sm",
                            fill: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].mux,
                            children: "MUX"
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/NodeSvg.tsx",
                            lineNumber: 422,
                            columnNumber: 13
                        }, this),
                        pv && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("g", {
                            transform: `translate(46, 0)`,
                            children: [
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("circle", {
                                    r: (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["dia"])(pv) / 2,
                                    fill: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"][pv.valueType],
                                    stroke: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"][pv.valueType],
                                    strokeWidth: "1",
                                    opacity: "0.95",
                                    className: "mc-produced"
                                }, void 0, false, {
                                    fileName: "[project]/src/shape-computer/NodeSvg.tsx",
                                    lineNumber: 425,
                                    columnNumber: 17
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("text", {
                                    textAnchor: "middle",
                                    dy: "0.35em",
                                    className: "mc-label",
                                    fill: "#08131f",
                                    children: (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["fmt"])(pv)
                                }, void 0, false, {
                                    fileName: "[project]/src/shape-computer/NodeSvg.tsx",
                                    lineNumber: 426,
                                    columnNumber: 17
                                }, this)
                            ]
                        }, void 0, true, {
                            fileName: "[project]/src/shape-computer/NodeSvg.tsx",
                            lineNumber: 424,
                            columnNumber: 15
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("circle", {
                            cx: iP.x - n.x,
                            cy: iP.y - n.y,
                            r: "6",
                            fill: "#08131f",
                            stroke: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].mux,
                            strokeWidth: "1.5",
                            className: hp("in"),
                            onMouseDown: (e)=>e.stopPropagation()
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/NodeSvg.tsx",
                            lineNumber: 429,
                            columnNumber: 13
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("circle", {
                            cx: aP.x - n.x,
                            cy: aP.y - n.y,
                            r: "6",
                            fill: "#08131f",
                            stroke: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].mux,
                            strokeWidth: "1.5",
                            className: hp("A"),
                            onMouseDown: (e)=>e.stopPropagation()
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/NodeSvg.tsx",
                            lineNumber: 430,
                            columnNumber: 13
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("circle", {
                            cx: bP.x - n.x,
                            cy: bP.y - n.y,
                            r: "6",
                            fill: "#08131f",
                            stroke: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].mux,
                            strokeWidth: "1.5",
                            className: hp("B"),
                            onMouseDown: (e)=>e.stopPropagation()
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/NodeSvg.tsx",
                            lineNumber: 431,
                            columnNumber: 13
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("circle", {
                            cx: oP.x - n.x,
                            cy: oP.y - n.y,
                            r: "6",
                            fill: "#08131f",
                            stroke: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].mux,
                            strokeWidth: "1.5",
                            className: "mc-port",
                            onMouseDown: (e)=>onStartConn(n.id, e)
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/NodeSvg.tsx",
                            lineNumber: 432,
                            columnNumber: 13
                        }, this)
                    ]
                }, void 0, true);
            })(),
            n.kind === "demux" && (()=>{
                const pts = "-28,-12 28,-26 28,26 -28,12";
                const iP = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["port"])(n, "in"), aP = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["port"])(n, "A"), y0 = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["port"])(n, "Y0"), y1 = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["port"])(n, "Y1");
                return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Fragment"], {
                    children: [
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("polygon", {
                            points: pts,
                            fill: "#0d1626",
                            stroke: isSel ? "#fff" : __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].demux,
                            strokeWidth: isSel ? 2 : 1.25,
                            onMouseDown: (e)=>onStartDrag(n.id, e),
                            onDoubleClick: ()=>onEdit(n.id)
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/NodeSvg.tsx",
                            lineNumber: 442,
                            columnNumber: 13
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("text", {
                            textAnchor: "middle",
                            dy: "0.35em",
                            className: "mc-label-sm",
                            fill: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].demux,
                            children: "DEMUX"
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/NodeSvg.tsx",
                            lineNumber: 445,
                            columnNumber: 13
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("circle", {
                            cx: iP.x - n.x,
                            cy: iP.y - n.y,
                            r: "6",
                            fill: "#08131f",
                            stroke: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].demux,
                            strokeWidth: "1.5",
                            className: hp("in"),
                            onMouseDown: (e)=>e.stopPropagation()
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/NodeSvg.tsx",
                            lineNumber: 446,
                            columnNumber: 13
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("circle", {
                            cx: aP.x - n.x,
                            cy: aP.y - n.y,
                            r: "6",
                            fill: "#08131f",
                            stroke: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].demux,
                            strokeWidth: "1.5",
                            className: hp("A"),
                            onMouseDown: (e)=>e.stopPropagation()
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/NodeSvg.tsx",
                            lineNumber: 447,
                            columnNumber: 13
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("circle", {
                            cx: y0.x - n.x,
                            cy: y0.y - n.y,
                            r: "6",
                            fill: "#08131f",
                            stroke: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].demux,
                            strokeWidth: "1.5",
                            className: "mc-port",
                            onMouseDown: (e)=>onStartConn(n.id, e, "Y0")
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/NodeSvg.tsx",
                            lineNumber: 448,
                            columnNumber: 13
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("circle", {
                            cx: y1.x - n.x,
                            cy: y1.y - n.y,
                            r: "6",
                            fill: "#08131f",
                            stroke: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].demux,
                            strokeWidth: "1.5",
                            className: "mc-port",
                            onMouseDown: (e)=>onStartConn(n.id, e, "Y1")
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/NodeSvg.tsx",
                            lineNumber: 449,
                            columnNumber: 13
                        }, this)
                    ]
                }, void 0, true);
            })(),
            n.kind === "split" && (()=>{
                const w = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$isa$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["isBusWidth"])(n.width) ? n.width : 1;
                const iP = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["port"])(n, "in");
                const h = Math.max(48, w * 12 + 12);
                return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Fragment"], {
                    children: [
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("rect", {
                            x: -26,
                            y: -h / 2,
                            width: 52,
                            height: h,
                            rx: "2",
                            fill: "#0d1626",
                            stroke: isSel ? "#fff" : __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].split,
                            strokeWidth: isSel ? 2 : 1.25,
                            onMouseDown: (e)=>onStartDrag(n.id, e),
                            onDoubleClick: ()=>onEdit(n.id)
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/NodeSvg.tsx",
                            lineNumber: 460,
                            columnNumber: 13
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("text", {
                            textAnchor: "middle",
                            dy: "-0.1em",
                            className: "mc-label-sm",
                            fill: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].split,
                            children: "SPLIT"
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/NodeSvg.tsx",
                            lineNumber: 463,
                            columnNumber: 13
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("text", {
                            textAnchor: "middle",
                            dy: "1em",
                            className: "mc-label",
                            fill: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].split,
                            children: `×${w}`
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/NodeSvg.tsx",
                            lineNumber: 464,
                            columnNumber: 13
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("circle", {
                            cx: iP.x - n.x,
                            cy: iP.y - n.y,
                            r: "6",
                            fill: "#08131f",
                            stroke: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].split,
                            strokeWidth: "1.5",
                            className: hp("in"),
                            onMouseDown: (e)=>e.stopPropagation()
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/NodeSvg.tsx",
                            lineNumber: 465,
                            columnNumber: 13
                        }, this),
                        Array.from({
                            length: w
                        }, (_, i)=>{
                            const pp = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["port"])(n, `b${i}`);
                            return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("circle", {
                                cx: pp.x - n.x,
                                cy: pp.y - n.y,
                                r: "4.5",
                                fill: "#08131f",
                                stroke: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].split,
                                strokeWidth: "1.25",
                                className: "mc-port",
                                onMouseDown: (e)=>onStartConn(n.id, e, `b${i}`)
                            }, i, false, {
                                fileName: "[project]/src/shape-computer/NodeSvg.tsx",
                                lineNumber: 468,
                                columnNumber: 22
                            }, this);
                        })
                    ]
                }, void 0, true);
            })(),
            n.kind === "join" && (()=>{
                const iP = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["port"])(n, "A"), bP = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["port"])(n, "B"), oP = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["port"])(n, "out");
                return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Fragment"], {
                    children: [
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("rect", {
                            x: -30,
                            y: -26,
                            width: 60,
                            height: 52,
                            rx: "2",
                            fill: "#0d1626",
                            stroke: isSel ? "#fff" : __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].join,
                            strokeWidth: isSel ? 2 : 1.25,
                            onMouseDown: (e)=>onStartDrag(n.id, e),
                            onDoubleClick: ()=>onEdit(n.id)
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/NodeSvg.tsx",
                            lineNumber: 479,
                            columnNumber: 13
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("text", {
                            textAnchor: "middle",
                            dy: "-0.1em",
                            className: "mc-label-sm",
                            fill: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].join,
                            children: "JOIN"
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/NodeSvg.tsx",
                            lineNumber: 482,
                            columnNumber: 13
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("text", {
                            textAnchor: "middle",
                            dy: "1em",
                            className: "mc-label",
                            fill: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].join,
                            children: pv ? (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["fmt"])(pv) : "⨝"
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/NodeSvg.tsx",
                            lineNumber: 483,
                            columnNumber: 13
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("circle", {
                            cx: iP.x - n.x,
                            cy: iP.y - n.y,
                            r: "6",
                            fill: "#08131f",
                            stroke: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].join,
                            strokeWidth: "1.5",
                            className: hp("A"),
                            onMouseDown: (e)=>e.stopPropagation()
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/NodeSvg.tsx",
                            lineNumber: 484,
                            columnNumber: 13
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("circle", {
                            cx: bP.x - n.x,
                            cy: bP.y - n.y,
                            r: "6",
                            fill: "#08131f",
                            stroke: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].join,
                            strokeWidth: "1.5",
                            className: hp("B"),
                            onMouseDown: (e)=>e.stopPropagation()
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/NodeSvg.tsx",
                            lineNumber: 485,
                            columnNumber: 13
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("circle", {
                            cx: oP.x - n.x,
                            cy: oP.y - n.y,
                            r: "6",
                            fill: "#08131f",
                            stroke: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].join,
                            strokeWidth: "1.5",
                            className: "mc-port",
                            onMouseDown: (e)=>onStartConn(n.id, e)
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/NodeSvg.tsx",
                            lineNumber: 486,
                            columnNumber: 13
                        }, this)
                    ]
                }, void 0, true);
            })(),
            n.kind === "slice" && (()=>{
                const iP = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["port"])(n, "in"), oP = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["port"])(n, "out");
                const hi = (n.index ?? 0) + (n.width ?? 1) - 1;
                return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Fragment"], {
                    children: [
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("rect", {
                            x: -30,
                            y: -22,
                            width: 60,
                            height: 44,
                            rx: "2",
                            fill: "#0d1626",
                            stroke: isSel ? "#fff" : __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].slice,
                            strokeWidth: isSel ? 2 : 1.25,
                            onMouseDown: (e)=>onStartDrag(n.id, e),
                            onDoubleClick: ()=>onEdit(n.id)
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/NodeSvg.tsx",
                            lineNumber: 496,
                            columnNumber: 13
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("text", {
                            textAnchor: "middle",
                            dy: "-0.1em",
                            className: "mc-label-sm",
                            fill: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].slice,
                            children: "TAP"
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/NodeSvg.tsx",
                            lineNumber: 499,
                            columnNumber: 13
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("text", {
                            textAnchor: "middle",
                            dy: "1em",
                            className: "mc-label",
                            fill: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].slice,
                            children: `[${n.index ?? 0}:${hi}]`
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/NodeSvg.tsx",
                            lineNumber: 500,
                            columnNumber: 13
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("circle", {
                            cx: iP.x - n.x,
                            cy: iP.y - n.y,
                            r: "6",
                            fill: "#08131f",
                            stroke: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].slice,
                            strokeWidth: "1.5",
                            className: hp("in"),
                            onMouseDown: (e)=>e.stopPropagation()
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/NodeSvg.tsx",
                            lineNumber: 501,
                            columnNumber: 13
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("circle", {
                            cx: oP.x - n.x,
                            cy: oP.y - n.y,
                            r: "6",
                            fill: "#08131f",
                            stroke: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].slice,
                            strokeWidth: "1.5",
                            className: "mc-port",
                            onMouseDown: (e)=>onStartConn(n.id, e)
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/NodeSvg.tsx",
                            lineNumber: 502,
                            columnNumber: 13
                        }, this)
                    ]
                }, void 0, true);
            })(),
            n.kind === "pin" && (()=>{
                const iP = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["port"])(n, "in"), oP = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["port"])(n, "out");
                return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Fragment"], {
                    children: [
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("rect", {
                            x: -26,
                            y: -14,
                            width: 52,
                            height: 28,
                            rx: "2",
                            fill: "#0d1626",
                            stroke: isSel ? "#fff" : __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].pin,
                            strokeWidth: isSel ? 2 : 1.25,
                            strokeDasharray: n.dir === "out" ? "5 3" : undefined,
                            onMouseDown: (e)=>onStartDrag(n.id, e),
                            onDoubleClick: ()=>onEdit(n.id)
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/NodeSvg.tsx",
                            lineNumber: 511,
                            columnNumber: 13
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("text", {
                            textAnchor: "middle",
                            dy: "0.35em",
                            className: "mc-label-sm",
                            fill: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].pin,
                            children: (n.name ?? "?").slice(0, 7)
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/NodeSvg.tsx",
                            lineNumber: 515,
                            columnNumber: 13
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("circle", {
                            cx: iP.x - n.x,
                            cy: iP.y - n.y,
                            r: "6",
                            fill: "#08131f",
                            stroke: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].pin,
                            strokeWidth: "1.5",
                            className: hp("in"),
                            onMouseDown: (e)=>e.stopPropagation()
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/NodeSvg.tsx",
                            lineNumber: 516,
                            columnNumber: 13
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("circle", {
                            cx: oP.x - n.x,
                            cy: oP.y - n.y,
                            r: "6",
                            fill: "#08131f",
                            stroke: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].pin,
                            strokeWidth: "1.5",
                            className: "mc-port",
                            onMouseDown: (e)=>onStartConn(n.id, e)
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/NodeSvg.tsx",
                            lineNumber: 517,
                            columnNumber: 13
                        }, this)
                    ]
                }, void 0, true);
            })(),
            n.kind === "comp" && (()=>{
                const def = (defs ?? []).find((d)=>d.id === n.ref);
                const inPins = (def?.nodes ?? []).filter((m)=>m.kind === "pin" && m.dir === "in");
                const outPins = (def?.nodes ?? []).filter((m)=>m.kind === "pin" && m.dir === "out");
                const rows = Math.max(inPins.length, outPins.length, 1);
                const h = Math.max(56, rows * 22 + 16);
                const w = 108;
                const pinPos = (i, count, side)=>({
                        x: side * (w / 2),
                        y: (i - (count - 1) / 2) * 22
                    });
                return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Fragment"], {
                    children: [
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("rect", {
                            x: -w / 2,
                            y: -h / 2,
                            width: w,
                            height: h,
                            rx: "3",
                            fill: "#0d1626",
                            stroke: isSel ? "#fff" : __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].comp,
                            strokeWidth: isSel ? 2 : 1.5,
                            onMouseDown: (e)=>onStartDrag(n.id, e),
                            onDoubleClick: ()=>onEdit(n.id)
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/NodeSvg.tsx",
                            lineNumber: 535,
                            columnNumber: 13
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("text", {
                            textAnchor: "middle",
                            dy: "-0.1em",
                            className: "mc-label-sm",
                            fill: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].comp,
                            children: (def?.name ?? n.ref ?? "?").slice(0, 12)
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/NodeSvg.tsx",
                            lineNumber: 538,
                            columnNumber: 13
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("text", {
                            textAnchor: "middle",
                            dy: "1em",
                            className: "mc-label",
                            fill: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].comp,
                            opacity: "0.7",
                            children: "chip"
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/NodeSvg.tsx",
                            lineNumber: 539,
                            columnNumber: 13
                        }, this),
                        inPins.map((m, i)=>{
                            const pp = pinPos(i, inPins.length, -1);
                            return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("circle", {
                                cx: pp.x,
                                cy: pp.y,
                                r: "5.5",
                                fill: "#08131f",
                                stroke: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].pin,
                                strokeWidth: "1.25",
                                className: hp(m.name ?? ""),
                                onMouseDown: (e)=>e.stopPropagation()
                            }, m.id, false, {
                                fileName: "[project]/src/shape-computer/NodeSvg.tsx",
                                lineNumber: 542,
                                columnNumber: 22
                            }, this);
                        }),
                        outPins.map((m, i)=>{
                            const pp = pinPos(i, outPins.length, 1);
                            return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("circle", {
                                cx: pp.x,
                                cy: pp.y,
                                r: "5.5",
                                fill: "#08131f",
                                stroke: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].pin,
                                strokeWidth: "1.25",
                                className: "mc-port",
                                onMouseDown: (e)=>onStartConn(n.id, e, m.name ?? "")
                            }, m.id, false, {
                                fileName: "[project]/src/shape-computer/NodeSvg.tsx",
                                lineNumber: 548,
                                columnNumber: 22
                            }, this);
                        })
                    ]
                }, void 0, true);
            })()
        ]
    }, void 0, true, {
        fileName: "[project]/src/shape-computer/NodeSvg.tsx",
        lineNumber: 54,
        columnNumber: 5
    }, this);
}
function opLabel(op) {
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
}),
"[project]/src/shape-computer/EditNode.tsx [app-ssr] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "EditNode",
    ()=>EditNode
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/ssr/react-jsx-dev-runtime.js [app-ssr] (ecmascript)");
// The EDIT modal for a single node — shared by the PROGRAM editor and the
// chip editor. All mutations come in as callbacks; the modal itself is
// stateless (it edits the parent program through those callbacks).
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/shape-computer/evaluator.ts [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$isa$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/shape-computer/isa.ts [app-ssr] (ecmascript)");
"use client";
;
;
;
function EditNode({ editing, defName, onClose, setName, setValue, setOp, setWidth, setIndex, setDir, onOpenChip }) {
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
        className: "mc-edit",
        onMouseDown: onClose,
        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("form", {
            className: "mc-edit-form",
            onMouseDown: (e)=>e.stopPropagation(),
            onSubmit: (e)=>{
                e.preventDefault();
                onClose();
            },
            children: [
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                    className: "mc-edit-hdr",
                    children: [
                        "EDIT ",
                        editing.kind.toUpperCase()
                    ]
                }, void 0, true, {
                    fileName: "[project]/src/shape-computer/EditNode.tsx",
                    lineNumber: 30,
                    columnNumber: 9
                }, this),
                (editing.kind === "read" || editing.kind === "write" || editing.kind === "in" || editing.kind === "display" || editing.kind === "label") && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                    className: "mc-edit-row",
                    children: [
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("label", {
                            children: editing.kind === "in" ? "CHANNEL" : "NAME"
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/EditNode.tsx",
                            lineNumber: 35,
                            columnNumber: 13
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                            autoFocus: true,
                            className: "mc-edit-input",
                            type: "text",
                            defaultValue: editing.name ?? "",
                            onKeyDown: (e)=>{
                                if (e.key === "Enter") {
                                    e.preventDefault();
                                    e.target.blur();
                                    onClose();
                                }
                            },
                            onChange: (e)=>setName(editing.id, e.target.value.toUpperCase())
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/EditNode.tsx",
                            lineNumber: 36,
                            columnNumber: 13
                        }, this),
                        editing.kind === "in" && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                            className: "mc-edit-hint",
                            children: [
                                "DEV:CHANNEL — ",
                                __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$isa$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["INPUT_DEVICES"].map((d)=>`${d.dev} (${d.channels})`).join(" · ")
                            ]
                        }, void 0, true, {
                            fileName: "[project]/src/shape-computer/EditNode.tsx",
                            lineNumber: 42,
                            columnNumber: 15
                        }, this),
                        editing.kind === "label" && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                            className: "mc-edit-hint",
                            children: "jump / jumpif targets are strings matching this name"
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/EditNode.tsx",
                            lineNumber: 47,
                            columnNumber: 15
                        }, this)
                    ]
                }, void 0, true, {
                    fileName: "[project]/src/shape-computer/EditNode.tsx",
                    lineNumber: 34,
                    columnNumber: 11
                }, this),
                (editing.kind === "operator" || editing.kind === "file" || editing.kind === "gfx") && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                    className: "mc-edit-row",
                    children: [
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("label", {
                            children: "OP"
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/EditNode.tsx",
                            lineNumber: 56,
                            columnNumber: 13
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                            className: "mc-edit-types",
                            children: (editing.kind === "operator" ? __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$isa$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["OPERATORS"] : editing.kind === "file" ? __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$isa$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["FILE_OPS"] : __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$isa$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["GFX_OPS"]).map((o)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                    type: "button",
                                    className: `mc-edit-type ${editing.op === o ? "is-on" : ""}`,
                                    style: {
                                        borderColor: editing.op === o ? editing.kind === "operator" ? __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].op : editing.kind === "file" ? __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].file : __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].gfx : undefined
                                    },
                                    onClick: ()=>setOp(editing.id, o),
                                    children: o
                                }, o, false, {
                                    fileName: "[project]/src/shape-computer/EditNode.tsx",
                                    lineNumber: 59,
                                    columnNumber: 17
                                }, this))
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/EditNode.tsx",
                            lineNumber: 57,
                            columnNumber: 13
                        }, this)
                    ]
                }, void 0, true, {
                    fileName: "[project]/src/shape-computer/EditNode.tsx",
                    lineNumber: 55,
                    columnNumber: 11
                }, this),
                editing.kind === "value" && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Fragment"], {
                    children: [
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                            className: "mc-edit-row",
                            children: [
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("label", {
                                    children: "TYPE"
                                }, void 0, false, {
                                    fileName: "[project]/src/shape-computer/EditNode.tsx",
                                    lineNumber: 70,
                                    columnNumber: 15
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                    className: "mc-edit-types",
                                    children: [
                                        "int",
                                        "number",
                                        "string",
                                        "list"
                                    ].map((t)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                            type: "button",
                                            className: `mc-edit-type ${editing.value?.valueType === t ? "is-on" : ""}`,
                                            style: {
                                                borderColor: editing.value?.valueType === t ? __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"][t] : undefined
                                            },
                                            onClick: ()=>{
                                                if (t === "list") setValue(editing.id, {
                                                    valueType: "list",
                                                    items: editing.value?.valueType === "list" ? editing.value.items : [
                                                        {
                                                            valueType: "int",
                                                            value: 1
                                                        }
                                                    ]
                                                });
                                                else if (t === "string") setValue(editing.id, {
                                                    valueType: "string",
                                                    value: String(editing.value?.value ?? "x")
                                                });
                                                else setValue(editing.id, {
                                                    valueType: t,
                                                    value: t === "int" ? Math.round(Number(editing.value?.value ?? 0)) : Number(editing.value?.value ?? 0)
                                                });
                                            },
                                            children: t
                                        }, t, false, {
                                            fileName: "[project]/src/shape-computer/EditNode.tsx",
                                            lineNumber: 73,
                                            columnNumber: 19
                                        }, this))
                                }, void 0, false, {
                                    fileName: "[project]/src/shape-computer/EditNode.tsx",
                                    lineNumber: 71,
                                    columnNumber: 15
                                }, this)
                            ]
                        }, void 0, true, {
                            fileName: "[project]/src/shape-computer/EditNode.tsx",
                            lineNumber: 69,
                            columnNumber: 13
                        }, this),
                        editing.value?.valueType === "list" ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                            className: "mc-edit-row",
                            children: [
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("label", {
                                    children: "ITEMS (comma-sep)"
                                }, void 0, false, {
                                    fileName: "[project]/src/shape-computer/EditNode.tsx",
                                    lineNumber: 84,
                                    columnNumber: 17
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                                    autoFocus: true,
                                    className: "mc-edit-input",
                                    defaultValue: (editing.value.items ?? []).map((i)=>i.valueType === "string" ? `"${i.value}"` : String(i.value)).join(","),
                                    onKeyDown: (e)=>{
                                        if (e.key === "Enter") {
                                            e.preventDefault();
                                            e.target.blur();
                                            onClose();
                                        }
                                    },
                                    onChange: (e)=>{
                                        const raw = e.target.value.split(",").map((s)=>s.trim()).filter(Boolean);
                                        const items = raw.map((s)=>{
                                            if (s.startsWith('"') && s.endsWith('"')) return {
                                                valueType: "string",
                                                value: s.slice(1, -1)
                                            };
                                            const n = Number(s);
                                            if (!isNaN(n)) return {
                                                valueType: Number.isInteger(n) ? "int" : "number",
                                                value: n
                                            };
                                            return {
                                                valueType: "string",
                                                value: s
                                            };
                                        });
                                        setValue(editing.id, {
                                            valueType: "list",
                                            items
                                        });
                                    }
                                }, void 0, false, {
                                    fileName: "[project]/src/shape-computer/EditNode.tsx",
                                    lineNumber: 85,
                                    columnNumber: 17
                                }, this)
                            ]
                        }, void 0, true, {
                            fileName: "[project]/src/shape-computer/EditNode.tsx",
                            lineNumber: 83,
                            columnNumber: 15
                        }, this) : /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                            className: "mc-edit-row",
                            children: [
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("label", {
                                    children: "VALUE"
                                }, void 0, false, {
                                    fileName: "[project]/src/shape-computer/EditNode.tsx",
                                    lineNumber: 102,
                                    columnNumber: 17
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                                    autoFocus: true,
                                    className: "mc-edit-input",
                                    type: editing.value?.valueType === "string" ? "text" : "number",
                                    defaultValue: String(editing.value?.value ?? ""),
                                    onKeyDown: (e)=>{
                                        if (e.key === "Enter") {
                                            e.preventDefault();
                                            e.target.blur();
                                            onClose();
                                        }
                                    },
                                    onChange: (e)=>{
                                        const t = editing.value?.valueType ?? "int";
                                        if (t === "string") setValue(editing.id, {
                                            valueType: "string",
                                            value: e.target.value
                                        });
                                        else {
                                            const n = Number(e.target.value);
                                            setValue(editing.id, {
                                                valueType: t,
                                                value: t === "int" ? Math.round(n) : n
                                            });
                                        }
                                    }
                                }, void 0, false, {
                                    fileName: "[project]/src/shape-computer/EditNode.tsx",
                                    lineNumber: 103,
                                    columnNumber: 17
                                }, this)
                            ]
                        }, void 0, true, {
                            fileName: "[project]/src/shape-computer/EditNode.tsx",
                            lineNumber: 101,
                            columnNumber: 15
                        }, this)
                    ]
                }, void 0, true),
                editing.kind === "gate" && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                    className: "mc-edit-row",
                    children: [
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("label", {
                            children: "OP"
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/EditNode.tsx",
                            lineNumber: 120,
                            columnNumber: 13
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                            className: "mc-edit-types",
                            children: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$isa$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["GATE_OPS"].map((o)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                    type: "button",
                                    className: `mc-edit-type ${editing.op === o ? "is-on" : ""}`,
                                    style: {
                                        borderColor: editing.op === o ? __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].gate : undefined
                                    },
                                    onClick: ()=>setOp(editing.id, o),
                                    children: o
                                }, o, false, {
                                    fileName: "[project]/src/shape-computer/EditNode.tsx",
                                    lineNumber: 123,
                                    columnNumber: 17
                                }, this))
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/EditNode.tsx",
                            lineNumber: 121,
                            columnNumber: 13
                        }, this)
                    ]
                }, void 0, true, {
                    fileName: "[project]/src/shape-computer/EditNode.tsx",
                    lineNumber: 119,
                    columnNumber: 11
                }, this),
                (editing.kind === "reg" || editing.kind === "split" || editing.kind === "slice") && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                    className: "mc-edit-row",
                    children: [
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("label", {
                            children: "WIDTH"
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/EditNode.tsx",
                            lineNumber: 132,
                            columnNumber: 13
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                            className: "mc-edit-types",
                            children: [
                                __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$isa$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["BUS_WIDTHS"].map((w)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                        type: "button",
                                        className: `mc-edit-type ${editing.width === w ? "is-on" : ""}`,
                                        style: {
                                            borderColor: editing.width === w ? __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].split : undefined
                                        },
                                        onClick: ()=>setWidth(editing.id, w),
                                        children: [
                                            w,
                                            "b"
                                        ]
                                    }, w, true, {
                                        fileName: "[project]/src/shape-computer/EditNode.tsx",
                                        lineNumber: 135,
                                        columnNumber: 17
                                    }, this)),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                                    className: "mc-edit-input mc-edit-bits",
                                    type: "number",
                                    min: 1,
                                    max: 32,
                                    title: "custom width in bits (1..32)",
                                    placeholder: "n",
                                    value: editing.width ?? "",
                                    onChange: (e)=>{
                                        const raw = e.target.value;
                                        if (raw === "") return;
                                        const w = Math.round(Number(raw));
                                        if ((0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$isa$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["isBusWidth"])(w)) setWidth(editing.id, w);
                                    }
                                }, void 0, false, {
                                    fileName: "[project]/src/shape-computer/EditNode.tsx",
                                    lineNumber: 141,
                                    columnNumber: 15
                                }, this)
                            ]
                        }, void 0, true, {
                            fileName: "[project]/src/shape-computer/EditNode.tsx",
                            lineNumber: 133,
                            columnNumber: 13
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                            className: "mc-edit-hint",
                            children: "the declared signal width in bits (unsigned)"
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/EditNode.tsx",
                            lineNumber: 152,
                            columnNumber: 13
                        }, this)
                    ]
                }, void 0, true, {
                    fileName: "[project]/src/shape-computer/EditNode.tsx",
                    lineNumber: 131,
                    columnNumber: 11
                }, this),
                editing.kind === "slice" && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                    className: "mc-edit-row",
                    children: [
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("label", {
                            children: "INDEX"
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/EditNode.tsx",
                            lineNumber: 157,
                            columnNumber: 13
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                            className: "mc-edit-input",
                            type: "number",
                            min: 0,
                            max: 31,
                            defaultValue: String(editing.index ?? 0),
                            onChange: (e)=>setIndex(editing.id, Math.max(0, Math.min(31, Math.round(Number(e.target.value) || 0))))
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/EditNode.tsx",
                            lineNumber: 158,
                            columnNumber: 13
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                            className: "mc-edit-hint",
                            children: "taps bits [index … index+width) of the bus"
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/EditNode.tsx",
                            lineNumber: 161,
                            columnNumber: 13
                        }, this)
                    ]
                }, void 0, true, {
                    fileName: "[project]/src/shape-computer/EditNode.tsx",
                    lineNumber: 156,
                    columnNumber: 11
                }, this),
                editing.kind === "pin" && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Fragment"], {
                    children: [
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                            className: "mc-edit-row",
                            children: [
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("label", {
                                    children: "PIN NAME"
                                }, void 0, false, {
                                    fileName: "[project]/src/shape-computer/EditNode.tsx",
                                    lineNumber: 167,
                                    columnNumber: 15
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                                    autoFocus: true,
                                    className: "mc-edit-input",
                                    type: "text",
                                    defaultValue: editing.name ?? "",
                                    onKeyDown: (e)=>{
                                        if (e.key === "Enter") {
                                            e.preventDefault();
                                            e.target.blur();
                                            onClose();
                                        }
                                    },
                                    onChange: (e)=>setName(editing.id, e.target.value.toUpperCase())
                                }, void 0, false, {
                                    fileName: "[project]/src/shape-computer/EditNode.tsx",
                                    lineNumber: 168,
                                    columnNumber: 15
                                }, this)
                            ]
                        }, void 0, true, {
                            fileName: "[project]/src/shape-computer/EditNode.tsx",
                            lineNumber: 166,
                            columnNumber: 13
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                            className: "mc-edit-row",
                            children: [
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("label", {
                                    children: "DIR"
                                }, void 0, false, {
                                    fileName: "[project]/src/shape-computer/EditNode.tsx",
                                    lineNumber: 174,
                                    columnNumber: 15
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                    className: "mc-edit-types",
                                    children: [
                                        "in",
                                        "out"
                                    ].map((d)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                            type: "button",
                                            className: `mc-edit-type ${editing.dir === d ? "is-on" : ""}`,
                                            style: {
                                                borderColor: editing.dir === d ? __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].pin : undefined
                                            },
                                            onClick: ()=>setDir(editing.id, d),
                                            children: d === "in" ? "IN (input)" : "OUT (output)"
                                        }, d, false, {
                                            fileName: "[project]/src/shape-computer/EditNode.tsx",
                                            lineNumber: 177,
                                            columnNumber: 19
                                        }, this))
                                }, void 0, false, {
                                    fileName: "[project]/src/shape-computer/EditNode.tsx",
                                    lineNumber: 175,
                                    columnNumber: 15
                                }, this)
                            ]
                        }, void 0, true, {
                            fileName: "[project]/src/shape-computer/EditNode.tsx",
                            lineNumber: 173,
                            columnNumber: 13
                        }, this)
                    ]
                }, void 0, true),
                editing.kind === "comp" && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                    className: "mc-edit-row",
                    children: [
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("label", {
                            children: "COMPONENT"
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/EditNode.tsx",
                            lineNumber: 190,
                            columnNumber: 13
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                            className: "mc-edit-hint",
                            children: defName ?? editing.ref ?? "unknown component"
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/EditNode.tsx",
                            lineNumber: 191,
                            columnNumber: 13
                        }, this),
                        onOpenChip && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                            type: "button",
                            className: "mc-btn mc-btn-go",
                            onClick: ()=>{
                                onClose();
                                onOpenChip(editing.id);
                            },
                            children: "OPEN CHIP"
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/EditNode.tsx",
                            lineNumber: 193,
                            columnNumber: 15
                        }, this)
                    ]
                }, void 0, true, {
                    fileName: "[project]/src/shape-computer/EditNode.tsx",
                    lineNumber: 189,
                    columnNumber: 11
                }, this),
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                    className: "mc-edit-foot",
                    children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                        type: "button",
                        className: "mc-btn mc-btn-ghost",
                        onClick: onClose,
                        children: "CLOSE"
                    }, void 0, false, {
                        fileName: "[project]/src/shape-computer/EditNode.tsx",
                        lineNumber: 199,
                        columnNumber: 11
                    }, this)
                }, void 0, false, {
                    fileName: "[project]/src/shape-computer/EditNode.tsx",
                    lineNumber: 198,
                    columnNumber: 9
                }, this)
            ]
        }, void 0, true, {
            fileName: "[project]/src/shape-computer/EditNode.tsx",
            lineNumber: 29,
            columnNumber: 7
        }, this)
    }, void 0, false, {
        fileName: "[project]/src/shape-computer/EditNode.tsx",
        lineNumber: 28,
        columnNumber: 5
    }, this);
}
}),
"[project]/src/shape-computer/ChipEditor.tsx [app-ssr] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "ChipEditor",
    ()=>ChipEditor
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/ssr/react-jsx-dev-runtime.js [app-ssr] (ecmascript)");
// The chip inspector/editor: open a component instance and see its REAL
// internal circuitry — every gate, every wire, editable. Encapsulation
// never hides anything permanently; this is the whole point of chips
// being reusable circuits rather than opaque functions.
//
// All mutations go through `updateDef`, which lives in Machine.tsx and
// propagates pin renames to every instance's wires. The same NodeSvg
// renders here as on the main canvas, so the chip looks exactly like the
// sub-circuit it came from.
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/ssr/react.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/shape-computer/evaluator.ts [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$isa$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/shape-computer/isa.ts [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$NodeSvg$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/shape-computer/NodeSvg.tsx [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$EditNode$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/shape-computer/EditNode.tsx [app-ssr] (ecmascript)");
"use client";
;
;
;
;
;
;
// the mini palette for building inside a chip (no control flow — that is
// top-level only). Other chips in the program can also be placed here:
// nesting is real circuitry, and the list excludes this chip and every
// chip that (transitively) contains it, so a cycle can never be built.)
const CHIP_PAL = [
    {
        label: "VALUE",
        make: (x, y)=>({
                id: (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["uid"])("n"),
                kind: "value",
                x,
                y,
                value: {
                    valueType: "int",
                    value: 1
                }
            })
    },
    {
        label: "AND",
        make: (x, y)=>({
                id: (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["uid"])("n"),
                kind: "gate",
                x,
                y,
                op: "and"
            })
    },
    {
        label: "OR",
        make: (x, y)=>({
                id: (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["uid"])("n"),
                kind: "gate",
                x,
                y,
                op: "or"
            })
    },
    {
        label: "NOT",
        make: (x, y)=>({
                id: (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["uid"])("n"),
                kind: "gate",
                x,
                y,
                op: "not"
            })
    },
    {
        label: "XOR",
        make: (x, y)=>({
                id: (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["uid"])("n"),
                kind: "gate",
                x,
                y,
                op: "xor"
            })
    },
    {
        label: "NAND",
        make: (x, y)=>({
                id: (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["uid"])("n"),
                kind: "gate",
                x,
                y,
                op: "nand"
            })
    },
    {
        label: "DFF",
        make: (x, y)=>({
                id: (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["uid"])("n"),
                kind: "dff",
                x,
                y
            })
    },
    {
        label: "MUX",
        make: (x, y)=>({
                id: (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["uid"])("n"),
                kind: "mux",
                x,
                y
            })
    },
    {
        label: "DEMUX",
        make: (x, y)=>({
                id: (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["uid"])("n"),
                kind: "demux",
                x,
                y
            })
    },
    {
        label: "REG8",
        make: (x, y)=>({
                id: (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["uid"])("n"),
                kind: "reg",
                x,
                y,
                width: 8
            })
    },
    {
        label: "SPLIT8",
        make: (x, y)=>({
                id: (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["uid"])("n"),
                kind: "split",
                x,
                y,
                width: 8
            })
    },
    {
        label: "TAP",
        make: (x, y)=>({
                id: (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["uid"])("n"),
                kind: "slice",
                x,
                y,
                width: 1,
                index: 0
            })
    },
    {
        label: "JOIN",
        make: (x, y)=>({
                id: (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["uid"])("n"),
                kind: "join",
                x,
                y
            })
    },
    {
        label: "ADD",
        make: (x, y)=>({
                id: (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["uid"])("n"),
                kind: "operator",
                x,
                y,
                op: "add"
            })
    },
    {
        label: "READ",
        make: (x, y)=>({
                id: (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["uid"])("n"),
                kind: "read",
                x,
                y,
                name: "x"
            })
    },
    {
        label: "WRITE",
        make: (x, y)=>({
                id: (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["uid"])("n"),
                kind: "write",
                x,
                y,
                name: "x"
            })
    },
    {
        label: "PRINT",
        make: (x, y)=>({
                id: (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["uid"])("n"),
                kind: "print",
                x,
                y
            })
    },
    {
        label: "PIN.IN",
        make: (x, y)=>({
                id: (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["uid"])("n"),
                kind: "pin",
                x,
                y,
                dir: "in",
                name: "IN"
            })
    },
    {
        label: "PIN.OUT",
        make: (x, y)=>({
                id: (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["uid"])("n"),
                kind: "pin",
                x,
                y,
                dir: "out",
                name: "OUT"
            })
    }
];
function ChipEditor({ def, defs, snap, produced, activeNodes, activeConns, prefix, updateDef, onDelete, onClose }) {
    const [sel, setSel] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(null);
    const [editId, setEditId] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(null);
    const [dragConn, setDragConn] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(null);
    const [highlightPort, setHighlightPort] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(null);
    const [view, setView] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])({
        x: 40,
        y: 40,
        zoom: 1
    });
    const [palChoice, setPalChoice] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])("AND");
    const svgRef = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useRef"])(null);
    const viewRef = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useRef"])(view);
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useEffect"])(()=>{
        viewRef.current = view;
    }, [
        view
    ]);
    const toCanvas = (cx, cy)=>{
        const r = svgRef.current?.getBoundingClientRect();
        const v = viewRef.current;
        return {
            x: (cx - (r?.left ?? 0) - v.x) / v.zoom,
            y: (cy - (r?.top ?? 0) - v.y) / v.zoom
        };
    };
    const byId = new Map(def.nodes.map((n)=>[
            n.id,
            n
        ]));
    // chips that can legally be placed inside THIS one: never itself, and
    // never a chip that already contains this one (directly or through a
    // chain) — that would close a recursive definition
    const references = (id, target, seen = new Set())=>{
        if (id === target) return true;
        if (seen.has(id)) return false;
        seen.add(id);
        const d = defs.find((x)=>x.id === id);
        return (d?.nodes ?? []).some((n)=>n.kind === "comp" && n.ref ? references(n.ref, target, seen) : false);
    };
    const placeable = defs.filter((d)=>d.id !== def.id && !references(d.id, def.id));
    const portOn = (node, portName)=>{
        if (node.kind === "comp") {
            const d = defs.find((x)=>x.id === node.ref);
            const ins = (d?.nodes ?? []).filter((m)=>m.kind === "pin" && m.dir === "in");
            const outs = (d?.nodes ?? []).filter((m)=>m.kind === "pin" && m.dir === "out");
            const isIn = ins.some((m)=>(m.name ?? "") === portName);
            const list = isIn ? ins : outs;
            const i = list.findIndex((m)=>(m.name ?? "") === portName);
            return {
                x: node.x + (isIn ? -54 : 54),
                y: node.y + (i - (list.length - 1) / 2) * 22
            };
        }
        return (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["port"])(node, portName);
    };
    const dropPorts = [];
    for (const n of def.nodes){
        if (n.kind === "comp") {
            const d = defs.find((x)=>x.id === n.ref);
            const ins = (d?.nodes ?? []).filter((m)=>m.kind === "pin" && m.dir === "in");
            ins.forEach((m, i)=>dropPorts.push({
                    id: n.id,
                    port: m.name ?? "",
                    x: n.x - 54,
                    y: n.y + (i - (ins.length - 1) / 2) * 22
                }));
            continue;
        }
        for (const pp of (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$NodeSvg$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["inputPorts"])(n))dropPorts.push({
            id: n.id,
            port: pp.port,
            x: pp.x,
            y: pp.y
        });
    }
    const startNodeDrag = (id, e)=>{
        if (e.button !== 0) return;
        e.stopPropagation();
        setSel(id);
        const n = byId.get(id);
        if (!n) return;
        const p = toCanvas(e.clientX, e.clientY);
        const ox = p.x - n.x, oy = p.y - n.y;
        const move = (ev)=>{
            const cp = toCanvas(ev.clientX, ev.clientY);
            updateDef({
                ...def,
                nodes: def.nodes.map((m)=>m.id === id ? {
                        ...m,
                        x: cp.x - ox,
                        y: cp.y - oy
                    } : m)
            });
        };
        const up = ()=>{
            window.removeEventListener("mousemove", move);
            window.removeEventListener("mouseup", up);
        };
        window.addEventListener("mousemove", move);
        window.addEventListener("mouseup", up);
    };
    const startConn = (id, e, fromPort)=>{
        if (e.button !== 0) return;
        e.stopPropagation();
        const p = toCanvas(e.clientX, e.clientY);
        setDragConn({
            from: id,
            fromPort,
            x: p.x,
            y: p.y
        });
        const nearRef = {
            id: "",
            port: ""
        };
        const move = (ev)=>{
            const cp = toCanvas(ev.clientX, ev.clientY);
            setDragConn((d)=>d ? {
                    ...d,
                    x: cp.x,
                    y: cp.y
                } : d);
            let near = null;
            let best = 24 * 24;
            for (const pp of dropPorts){
                if (pp.id === id) continue;
                const dx = pp.x - cp.x, dy = pp.y - cp.y;
                const d2 = dx * dx + dy * dy;
                if (d2 < best) {
                    best = d2;
                    near = {
                        id: pp.id,
                        port: pp.port
                    };
                }
            }
            nearRef.id = near?.id ?? "";
            nearRef.port = near?.port ?? "";
            setHighlightPort(near);
        };
        const up = ()=>{
            window.removeEventListener("mousemove", move);
            window.removeEventListener("mouseup", up);
            setDragConn(null);
            setHighlightPort(null);
            if (nearRef.id) {
                const target = nearRef.id, portArg = nearRef.port;
                const filtered = def.conns.filter((c)=>c.to === target && portArg !== "in" ? c.port !== portArg : true);
                const c = {
                    id: (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["uid"])("c"),
                    from: id,
                    to: target,
                    port: portArg === "in" ? undefined : portArg,
                    fromPort
                };
                updateDef({
                    ...def,
                    conns: [
                        ...filtered,
                        c
                    ]
                });
            }
        };
        window.addEventListener("mousemove", move);
        window.addEventListener("mouseup", up);
    };
    const delNode = (id)=>{
        updateDef({
            ...def,
            nodes: def.nodes.filter((n)=>n.id !== id),
            conns: def.conns.filter((c)=>c.from !== id && c.to !== id)
        });
        if (sel === id) setSel(null);
    };
    const delConn = (id)=>{
        updateDef({
            ...def,
            conns: def.conns.filter((c)=>c.id !== id)
        });
        if (sel === id) setSel(null);
    };
    const onCanvasMouseDown = (e)=>{
        if (e.button !== 0) return;
        const tgt = e.target;
        if (tgt.tagName !== "svg" && tgt.id !== "mc-bg-chip") return;
        setSel(null);
        let lastX = e.clientX, lastY = e.clientY;
        const move = (ev)=>{
            const dx = ev.clientX - lastX, dy = ev.clientY - lastY;
            lastX = ev.clientX;
            lastY = ev.clientY;
            const v = viewRef.current;
            setView({
                ...v,
                x: v.x + dx,
                y: v.y + dy
            });
        };
        const up = ()=>{
            window.removeEventListener("mousemove", move);
            window.removeEventListener("mouseup", up);
        };
        window.addEventListener("mousemove", move);
        window.addEventListener("mouseup", up);
    };
    const onWheel = (e)=>{
        const rect = svgRef.current?.getBoundingClientRect();
        if (!rect) return;
        const mx = e.clientX - rect.left, my = e.clientY - rect.top;
        const v = viewRef.current;
        const cx = (mx - v.x) / v.zoom, cy = (my - v.y) / v.zoom;
        const nz = Math.max(0.4, Math.min(3, v.zoom * (e.deltaY < 0 ? 1.1 : 1 / 1.1)));
        setView({
            zoom: nz,
            x: mx - cx * nz,
            y: my - cy * nz
        });
    };
    const editing = editId ? byId.get(editId) : undefined;
    // a selected wire opens the same width inspector the main canvas has —
    // bus widths are part of the circuitry, so they must be editable here
    const selConn = sel ? def.conns.find((c)=>c.id === sel) : undefined;
    const setConnWidth = (id, width)=>updateDef({
            ...def,
            conns: def.conns.map((c)=>{
                if (c.id !== id) return c;
                if (width === undefined) {
                    const { width: _drop, ...rest } = c;
                    return rest;
                }
                return {
                    ...c,
                    width
                };
            })
        });
    const setName = (id, name)=>updateDef({
            ...def,
            nodes: def.nodes.map((n)=>n.id === id ? {
                    ...n,
                    name
                } : n)
        });
    const setValue = (id, value)=>updateDef({
            ...def,
            nodes: def.nodes.map((n)=>n.id === id ? {
                    ...n,
                    value
                } : n)
        });
    const setOp = (id, op)=>updateDef({
            ...def,
            nodes: def.nodes.map((n)=>n.id === id ? {
                    ...n,
                    op
                } : n)
        });
    const setWidth = (id, width)=>updateDef({
            ...def,
            nodes: def.nodes.map((n)=>n.id === id ? {
                    ...n,
                    width
                } : n)
        });
    const setIndex = (id, index)=>updateDef({
            ...def,
            nodes: def.nodes.map((n)=>n.id === id ? {
                    ...n,
                    index
                } : n)
        });
    const setDir = (id, dir)=>updateDef({
            ...def,
            nodes: def.nodes.map((n)=>n.id === id ? {
                    ...n,
                    dir
                } : n)
        });
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
        className: "mc-lib",
        onMouseDown: onClose,
        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
            className: "mc-lib-panel mc-chip-panel",
            onMouseDown: (e)=>e.stopPropagation(),
            children: [
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                    className: "mc-lib-hdr",
                    children: [
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                            children: "CHIP:"
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/ChipEditor.tsx",
                            lineNumber: 236,
                            columnNumber: 11
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                            className: "mc-chip-name-input",
                            type: "text",
                            value: def.name,
                            maxLength: 16,
                            title: "chip name (the palette label)",
                            onChange: (e)=>updateDef({
                                    ...def,
                                    name: e.target.value
                                })
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/ChipEditor.tsx",
                            lineNumber: 237,
                            columnNumber: 11
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                            className: "mc-chip-hint",
                            children: [
                                def.nodes.length,
                                " nodes · ",
                                def.conns.length,
                                " wires · edits update every instance"
                            ]
                        }, void 0, true, {
                            fileName: "[project]/src/shape-computer/ChipEditor.tsx",
                            lineNumber: 240,
                            columnNumber: 11
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                            className: "mc-lib-close",
                            onClick: onClose,
                            title: "close chip",
                            children: "×"
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/ChipEditor.tsx",
                            lineNumber: 241,
                            columnNumber: 11
                        }, this)
                    ]
                }, void 0, true, {
                    fileName: "[project]/src/shape-computer/ChipEditor.tsx",
                    lineNumber: 235,
                    columnNumber: 9
                }, this),
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                    className: "mc-chip-tools",
                    children: [
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("select", {
                            value: palChoice,
                            onChange: (e)=>setPalChoice(e.target.value),
                            className: "mc-chip-select",
                            children: [
                                CHIP_PAL.map((p)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("option", {
                                        value: p.label,
                                        children: p.label
                                    }, p.label, false, {
                                        fileName: "[project]/src/shape-computer/ChipEditor.tsx",
                                        lineNumber: 245,
                                        columnNumber: 34
                                    }, this)),
                                placeable.length > 0 && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("optgroup", {
                                    label: "CHIPS",
                                    children: placeable.map((d)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("option", {
                                            value: `chip:${d.id}`,
                                            children: [
                                                "CHIP: ",
                                                d.name
                                            ]
                                        }, d.id, true, {
                                            fileName: "[project]/src/shape-computer/ChipEditor.tsx",
                                            lineNumber: 248,
                                            columnNumber: 39
                                        }, this))
                                }, void 0, false, {
                                    fileName: "[project]/src/shape-computer/ChipEditor.tsx",
                                    lineNumber: 247,
                                    columnNumber: 15
                                }, this)
                            ]
                        }, void 0, true, {
                            fileName: "[project]/src/shape-computer/ChipEditor.tsx",
                            lineNumber: 244,
                            columnNumber: 11
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                            className: "mc-btn mc-btn-ghost",
                            onClick: ()=>{
                                if (palChoice.startsWith("chip:")) {
                                    const d = placeable.find((x)=>`chip:${x.id}` === palChoice);
                                    if (!d) return;
                                    updateDef({
                                        ...def,
                                        nodes: [
                                            ...def.nodes,
                                            {
                                                id: (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["uid"])("n"),
                                                kind: "comp",
                                                x: 160,
                                                y: 160,
                                                ref: d.id
                                            }
                                        ]
                                    });
                                    return;
                                }
                                const p = CHIP_PAL.find((q)=>q.label === palChoice);
                                updateDef({
                                    ...def,
                                    nodes: [
                                        ...def.nodes,
                                        p.make(160, 160)
                                    ]
                                });
                            },
                            children: "ADD"
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/ChipEditor.tsx",
                            lineNumber: 252,
                            columnNumber: 11
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                            className: "mc-btn mc-btn-warn",
                            disabled: !sel,
                            onClick: ()=>{
                                if (!sel) return;
                                if (byId.has(sel)) delNode(sel);
                                else delConn(sel);
                            },
                            children: "DELETE"
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/ChipEditor.tsx",
                            lineNumber: 262,
                            columnNumber: 11
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                            className: "mc-btn mc-btn-warn",
                            onClick: onDelete,
                            title: "remove this chip definition and every instance of it",
                            children: "DISCARD"
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/ChipEditor.tsx",
                            lineNumber: 268,
                            columnNumber: 11
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                            className: "mc-chip-hint",
                            children: "drag to move · drag from an out pin to wire · double-click to edit"
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/ChipEditor.tsx",
                            lineNumber: 270,
                            columnNumber: 11
                        }, this)
                    ]
                }, void 0, true, {
                    fileName: "[project]/src/shape-computer/ChipEditor.tsx",
                    lineNumber: 243,
                    columnNumber: 9
                }, this),
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("svg", {
                    ref: svgRef,
                    className: "mc-chip-canvas",
                    onMouseDown: onCanvasMouseDown,
                    onWheel: onWheel,
                    children: [
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("defs", {
                            children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("pattern", {
                                id: "mc-chip-grid",
                                width: "24",
                                height: "24",
                                patternUnits: "userSpaceOnUse",
                                children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("circle", {
                                    cx: "0.5",
                                    cy: "0.5",
                                    r: "0.6",
                                    fill: "#1a2433"
                                }, void 0, false, {
                                    fileName: "[project]/src/shape-computer/ChipEditor.tsx",
                                    lineNumber: 275,
                                    columnNumber: 15
                                }, this)
                            }, void 0, false, {
                                fileName: "[project]/src/shape-computer/ChipEditor.tsx",
                                lineNumber: 274,
                                columnNumber: 13
                            }, this)
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/ChipEditor.tsx",
                            lineNumber: 273,
                            columnNumber: 11
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("rect", {
                            id: "mc-bg-chip",
                            width: "100%",
                            height: "100%",
                            fill: "url(#mc-chip-grid)"
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/ChipEditor.tsx",
                            lineNumber: 278,
                            columnNumber: 11
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("g", {
                            transform: `translate(${view.x}, ${view.y}) scale(${view.zoom})`,
                            children: [
                                def.conns.map((c)=>{
                                    const f = byId.get(c.from), t = byId.get(c.to);
                                    if (!f || !t) return null;
                                    const a = portOn(f, c.fromPort ?? "out"), b = portOn(t, c.port ?? "in");
                                    const active = prefix ? activeConns.has(`${c.id}§in`) || activeConns.has(c.id) : false;
                                    const w = c.width;
                                    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("g", {
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("path", {
                                                d: (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["path"])(a, b),
                                                fill: "none",
                                                stroke: active ? __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].connActive : __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].conn,
                                                strokeWidth: w !== undefined && w > 1 ? Math.min(9, 1.5 + w * 0.24) : 1.25,
                                                className: `mc-conn ${sel === c.id ? "is-sel" : ""}`,
                                                onClick: (e)=>{
                                                    e.stopPropagation();
                                                    setSel(c.id);
                                                }
                                            }, void 0, false, {
                                                fileName: "[project]/src/shape-computer/ChipEditor.tsx",
                                                lineNumber: 288,
                                                columnNumber: 19
                                            }, this),
                                            w !== undefined && w > 1 && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("text", {
                                                x: (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["pathMid"])(a, b).x,
                                                y: (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["pathMid"])(a, b).y - 5,
                                                textAnchor: "middle",
                                                className: "mc-label-sm",
                                                fill: "#7fa0c0",
                                                children: [
                                                    "×",
                                                    w
                                                ]
                                            }, void 0, true, {
                                                fileName: "[project]/src/shape-computer/ChipEditor.tsx",
                                                lineNumber: 294,
                                                columnNumber: 21
                                            }, this)
                                        ]
                                    }, c.id, true, {
                                        fileName: "[project]/src/shape-computer/ChipEditor.tsx",
                                        lineNumber: 287,
                                        columnNumber: 17
                                    }, this);
                                }),
                                dragConn && (()=>{
                                    const f = byId.get(dragConn.from);
                                    if (!f) return null;
                                    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("path", {
                                        d: (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["path"])(portOn(f, dragConn.fromPort ?? "out"), {
                                            x: dragConn.x,
                                            y: dragConn.y
                                        }),
                                        fill: "none",
                                        stroke: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].connActive,
                                        strokeWidth: "1.5",
                                        strokeDasharray: "4 3"
                                    }, void 0, false, {
                                        fileName: "[project]/src/shape-computer/ChipEditor.tsx",
                                        lineNumber: 302,
                                        columnNumber: 22
                                    }, this);
                                })(),
                                def.nodes.map((n)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$NodeSvg$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["NodeSvg"], {
                                        n: n,
                                        isSel: sel === n.id,
                                        isAct: prefix ? activeNodes.has(`${prefix}${n.id}`) : false,
                                        pv: prefix ? produced[`${prefix}${n.id}`] : undefined,
                                        snap: snap,
                                        defs: defs,
                                        highlightPort: highlightPort,
                                        onStartDrag: startNodeDrag,
                                        onStartConn: startConn,
                                        onEdit: (id)=>setEditId(id)
                                    }, n.id, false, {
                                        fileName: "[project]/src/shape-computer/ChipEditor.tsx",
                                        lineNumber: 306,
                                        columnNumber: 15
                                    }, this))
                            ]
                        }, void 0, true, {
                            fileName: "[project]/src/shape-computer/ChipEditor.tsx",
                            lineNumber: 279,
                            columnNumber: 11
                        }, this)
                    ]
                }, void 0, true, {
                    fileName: "[project]/src/shape-computer/ChipEditor.tsx",
                    lineNumber: 272,
                    columnNumber: 9
                }, this),
                selConn && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                    className: "mc-edit",
                    onMouseDown: ()=>setSel(null),
                    children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("form", {
                        className: "mc-edit-form",
                        onMouseDown: (e)=>e.stopPropagation(),
                        onSubmit: (e)=>{
                            e.preventDefault();
                            setSel(null);
                        },
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                className: "mc-edit-hdr",
                                children: "WIRE"
                            }, void 0, false, {
                                fileName: "[project]/src/shape-computer/ChipEditor.tsx",
                                lineNumber: 323,
                                columnNumber: 15
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                className: "mc-edit-row",
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("label", {
                                        children: "WIDTH"
                                    }, void 0, false, {
                                        fileName: "[project]/src/shape-computer/ChipEditor.tsx",
                                        lineNumber: 325,
                                        columnNumber: 17
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                        className: "mc-edit-types",
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                                type: "button",
                                                className: `mc-edit-type ${selConn.width === undefined ? "is-on" : ""}`,
                                                style: {
                                                    borderColor: selConn.width === undefined ? __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].op : undefined
                                                },
                                                onClick: ()=>setConnWidth(selConn.id, undefined),
                                                children: "word"
                                            }, void 0, false, {
                                                fileName: "[project]/src/shape-computer/ChipEditor.tsx",
                                                lineNumber: 327,
                                                columnNumber: 19
                                            }, this),
                                            __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$isa$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["BUS_WIDTHS"].map((w)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                                    type: "button",
                                                    className: `mc-edit-type ${selConn.width === w ? "is-on" : ""}`,
                                                    style: {
                                                        borderColor: selConn.width === w ? __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].split : undefined
                                                    },
                                                    onClick: ()=>setConnWidth(selConn.id, w),
                                                    children: [
                                                        w,
                                                        "b"
                                                    ]
                                                }, w, true, {
                                                    fileName: "[project]/src/shape-computer/ChipEditor.tsx",
                                                    lineNumber: 331,
                                                    columnNumber: 21
                                                }, this)),
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                                                className: "mc-edit-input mc-edit-bits",
                                                type: "number",
                                                min: 1,
                                                max: 32,
                                                title: "custom width in bits (1..32)",
                                                placeholder: "n",
                                                value: selConn.width ?? "",
                                                onChange: (e)=>{
                                                    const raw = e.target.value;
                                                    if (raw === "") {
                                                        setConnWidth(selConn.id, undefined);
                                                        return;
                                                    }
                                                    const w = Math.round(Number(raw));
                                                    if ((0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$isa$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["isBusWidth"])(w)) setConnWidth(selConn.id, w);
                                                }
                                            }, void 0, false, {
                                                fileName: "[project]/src/shape-computer/ChipEditor.tsx",
                                                lineNumber: 335,
                                                columnNumber: 19
                                            }, this)
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/src/shape-computer/ChipEditor.tsx",
                                        lineNumber: 326,
                                        columnNumber: 17
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                        className: "mc-edit-hint",
                                        children: "word = legacy untyped wire (any value). A declared width is a bus: unsigned integers only, range-checked end to end."
                                    }, void 0, false, {
                                        fileName: "[project]/src/shape-computer/ChipEditor.tsx",
                                        lineNumber: 345,
                                        columnNumber: 17
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/src/shape-computer/ChipEditor.tsx",
                                lineNumber: 324,
                                columnNumber: 15
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                className: "mc-edit-foot",
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                        type: "button",
                                        className: "mc-btn mc-btn-warn",
                                        onClick: ()=>{
                                            delConn(selConn.id);
                                            setSel(null);
                                        },
                                        children: "DELETE"
                                    }, void 0, false, {
                                        fileName: "[project]/src/shape-computer/ChipEditor.tsx",
                                        lineNumber: 351,
                                        columnNumber: 17
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                        type: "button",
                                        className: "mc-btn",
                                        onClick: ()=>setSel(null),
                                        children: "CLOSE"
                                    }, void 0, false, {
                                        fileName: "[project]/src/shape-computer/ChipEditor.tsx",
                                        lineNumber: 352,
                                        columnNumber: 17
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/src/shape-computer/ChipEditor.tsx",
                                lineNumber: 350,
                                columnNumber: 15
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/src/shape-computer/ChipEditor.tsx",
                        lineNumber: 321,
                        columnNumber: 13
                    }, this)
                }, void 0, false, {
                    fileName: "[project]/src/shape-computer/ChipEditor.tsx",
                    lineNumber: 320,
                    columnNumber: 11
                }, this),
                editing && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$EditNode$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["EditNode"], {
                    editing: editing,
                    onClose: ()=>setEditId(null),
                    setName: setName,
                    setValue: setValue,
                    setOp: setOp,
                    setWidth: setWidth,
                    setIndex: setIndex,
                    setDir: setDir
                }, void 0, false, {
                    fileName: "[project]/src/shape-computer/ChipEditor.tsx",
                    lineNumber: 358,
                    columnNumber: 11
                }, this)
            ]
        }, void 0, true, {
            fileName: "[project]/src/shape-computer/ChipEditor.tsx",
            lineNumber: 234,
            columnNumber: 7
        }, this)
    }, void 0, false, {
        fileName: "[project]/src/shape-computer/ChipEditor.tsx",
        lineNumber: 233,
        columnNumber: 5
    }, this);
}
}),
"[project]/src/shape-computer/components.ts [app-ssr] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "defOf",
    ()=>defOf,
    "defRefs",
    ()=>defRefs,
    "encapsulate",
    ()=>encapsulate,
    "pinsOf",
    ()=>pinsOf
]);
// Reusable components ("chips") — creation and inspection helpers.
//
// A component is a REAL circuit, not a function: `encapsulate` lifts a
// selected sub-circuit (nodes + their internal wires) into a definition,
// gives it boundary legs (pin nodes) for every wire that crossed the
// selection, and leaves a chip instance on the canvas wired exactly
// where the sub-circuit used to be. The definition stays ordinary
// inspectable circuitry — open any instance to see (and edit) the gates.
//
// Semantics live elsewhere: expansion into the executable graph is in
// graph.ts, evaluation in evaluator.ts. This module is pure data surgery
// so it is trivially testable headless (see scripts/component-tests.ts).
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/shape-computer/evaluator.ts [app-ssr] (ecmascript)");
;
const CONTROL_KINDS = new Set([
    "label",
    "jump",
    "jumpif"
]);
function encapsulate(p, ids, name) {
    const inside = new Set(p.nodes.filter((n)=>ids.has(n.id)).map((n)=>n.id));
    if (!inside.size) return {
        error: "no nodes selected"
    };
    const nodes = p.nodes.filter((n)=>inside.has(n.id));
    for (const n of nodes){
        if (CONTROL_KINDS.has(n.kind)) return {
            error: `a chip cannot contain ${n.kind} (control flow is top-level only)`
        };
        if (n.kind === "pin") return {
            error: "boundary legs belong to chip definitions, not to new selections"
        };
    }
    // any definition referenced by an instance in the selection becomes
    // part of the new chip — nested chips are legal; self-recursion is not
    const refs = new Set(nodes.filter((n)=>n.kind === "comp").map((n)=>n.ref ?? ""));
    const defId = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["uid"])("chip");
    if (refs.has(defId)) return {
        error: "recursive component definition"
    };
    const xs = nodes.map((n)=>n.x), ys = nodes.map((n)=>n.y);
    const minX = Math.min(...xs), maxX = Math.max(...xs);
    const minY = Math.min(...ys), maxY = Math.max(...ys);
    const cx = (minX + maxX) / 2, cy = (minY + maxY) / 2;
    // wires crossing the boundary → one pin per crossing wire
    const inConns = p.conns.filter((c)=>inside.has(c.to) && !inside.has(c.from));
    const outConns = p.conns.filter((c)=>inside.has(c.from) && !inside.has(c.to));
    const internal = p.conns.filter((c)=>inside.has(c.from) && inside.has(c.to));
    const defNodes = nodes.map((n)=>({
            ...n
        }));
    const defConns = internal.map((c)=>({
            ...c
        }));
    const inPins = new Map(); // conn id → pin name
    const outPins = new Map();
    const usedNames = new Set();
    const fresh = (base)=>{
        let i = 0, nm = base;
        while(usedNames.has(nm))nm = `${base}${++i}`;
        usedNames.add(nm);
        return nm;
    };
    inConns.forEach((c, i)=>{
        const pinName = fresh(`IN${i + 1}`);
        const pin = {
            id: (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["uid"])("pin"),
            kind: "pin",
            dir: "in",
            name: pinName,
            x: minX - 70,
            y: minY + i * 44
        };
        inPins.set(c.id, pinName);
        defNodes.push(pin);
        // inside the chip the leg drives exactly what the outer wire did
        defConns.push({
            id: (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["uid"])("c"),
            from: pin.id,
            to: c.to,
            port: c.port,
            width: c.width
        });
    });
    outConns.forEach((c, i)=>{
        const pinName = fresh(`OUT${i + 1}`);
        const pin = {
            id: (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["uid"])("pin"),
            kind: "pin",
            dir: "out",
            name: pinName,
            x: maxX + 70,
            y: minY + i * 44
        };
        outPins.set(c.id, pinName);
        defNodes.push(pin);
        // inside the chip the producer feeds the leg (leg port = "in")
        defConns.push({
            id: (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["uid"])("c"),
            from: c.from,
            to: pin.id,
            port: "in",
            width: c.width
        });
    });
    const def = {
        id: defId,
        name: name.trim() || "CHIP",
        nodes: defNodes,
        conns: defConns
    };
    const instance = {
        id: (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["uid"])("n"),
        kind: "comp",
        ref: defId,
        x: cx,
        y: cy
    };
    const keptNodes = p.nodes.filter((n)=>!inside.has(n.id));
    const keptConns = p.conns.filter((c)=>!(inside.has(c.from) && inside.has(c.to))).filter((c)=>!(inside.has(c.to) && !inside.has(c.from))).filter((c)=>!(inside.has(c.from) && !inside.has(c.to)));
    const rewired = [
        ...keptConns,
        ...inConns.map((c)=>({
                ...c,
                to: instance.id,
                port: inPins.get(c.id)
            })),
        ...outConns.map((c)=>({
                ...c,
                from: instance.id,
                fromPort: outPins.get(c.id)
            }))
    ];
    return {
        program: {
            nodes: [
                ...keptNodes,
                instance
            ],
            conns: rewired,
            components: [
                ...p.components ?? [],
                def
            ]
        },
        def,
        instanceId: instance.id
    };
}
function pinsOf(def) {
    const ins = [], outs = [];
    for (const n of def?.nodes ?? []){
        if (n.kind !== "pin") continue;
        (n.dir === "out" ? outs : ins).push(n);
    }
    return {
        ins,
        outs
    };
}
function defOf(p, instance) {
    return (p.components ?? []).find((d)=>d.id === instance.ref);
}
function defRefs(p, def) {
    const seen = new Set();
    const visit = (d)=>{
        for (const n of d.nodes){
            if (n.kind !== "comp" || !n.ref) continue;
            if (seen.has(n.ref)) continue;
            seen.add(n.ref);
            const next = (p.components ?? []).find((x)=>x.id === n.ref);
            if (next) visit(next);
        }
    };
    visit(def);
    return seen;
}
}),
"[project]/src/shape-computer/scs.ts [app-ssr] (ecmascript)", ((__turbopack_context__) => {
"use strict";

// The .pol format — POLIAC Serialized program (BASELINE §21).
//
// (Historical note: the on-wire binary magic is "SCSP" and the internal
// module is still scs.ts; the user-facing file extension is .pol and the
// product is POLIAC. The format itself is unchanged.)
//
// A compact, versioned BINARY serialization of the complete editable 2D
// node program: node kinds and unique ids, node configuration (values,
// ops, names), EXACT canvas positions (f64, bit-preserving), connections
// with port references, program metadata, and a trailing CRC32. Spec:
// docs/SCS-FORMAT.md.
//
// Design rules:
//   - PURE module: no DOM, no React, no runtime imports — the format is
//     independent of the editor's internals. It runs in bun (tests, the
//     build script) and in the browser (open/export/save) alike.
//   - The code tables below are the FORMAT's own frozen enums. They are
//     pinned to the current ISA (isa.ts) by tests, not by imports — a new
//     node kind or op added to the ISA without bumping this format fails
//     the pinning test loudly instead of silently corrupting files.
//   - Forward migration: readers accept only their own version and below,
//     reject unknown flags and trailing bytes. Future changes bump
//     FORMAT_VERSION; v1 files stay readable forever.
//   - Deterministic: encode(program, meta) is a pure function — the same
//     program and metadata always produce the same bytes (no hidden
//     timestamps), so rebuilds are byte-stable and files diff cleanly.
//   - No screenshots, no flattened graphs: the decoded result is the
//     editable { nodes, conns } program, 1:1.
//
// Layout (little-endian, "varint" = unsigned LEB128):
//   [0..4)   magic "SCSP"
//   [4..6)   u16 format version (1)
//   [6..8)   u16 flags (0 — any set bit is reserved and rejected)
//   [8..)    payload:
//              meta:    title(str), desc(str), created(f64 epoch ms)
//              nodes:   varint count, then per node:
//                         id(str), kind(u8), x(f64), y(f64),
//                         op(u8 — index into the kind's op table, 0xFF = none),
//                         name(str — "" canonicalizes "absent"),
//                         hasValue(u8) + value(type u8 + payload)
//              conns:   varint count, then per conn:
//                         id(str), from(str), to(str),
//                         port(u8 — 0=A 1=B 2=C 3=in, 0xFF = none)
//   [end-4)  u32 crc32 over bytes [4, end-4)
//
// Value payloads: int → f64 (stored rounded, the evaluator's int
// semantics — JS ints ARE doubles, so the host range is the file range);
// number → f64; string → str; list → varint count + items.
__turbopack_context__.s([
    "FORMAT_MAGIC",
    ()=>FORMAT_MAGIC,
    "FORMAT_VERSION",
    ()=>FORMAT_VERSION,
    "KIND_CODES",
    ()=>KIND_CODES,
    "OP_CODES",
    ()=>OP_CODES,
    "PORT_CODES",
    ()=>PORT_CODES,
    "ScsError",
    ()=>ScsError,
    "VALUE_CODES",
    ()=>VALUE_CODES,
    "crc32",
    ()=>crc32,
    "decode",
    ()=>decode,
    "encode",
    ()=>encode
]);
const FORMAT_MAGIC = "SCSP";
const FORMAT_VERSION = 2;
// v1 is still fully readable forever, and the encoder EMITS v1 bytes
// whenever the program uses only v1 features — existing .pol files stay
// byte-identical. New kinds, declared bus widths, named pins, or chip
// definitions select v2 automatically.
const V1_KIND_COUNT = 16;
const MAX_BUS_WIDTH = 32; // the format's own rule, pinned to the ISA by tests
const KIND_CODES = [
    "value",
    "operator",
    "print",
    "read",
    "write",
    "in",
    "load",
    "store",
    "file",
    "if",
    "label",
    "jump",
    "jumpif",
    "display",
    "xy",
    "gfx",
    // v2 (ISA v3) — appended, never reordered
    "gate",
    "dff",
    "reg",
    "mux",
    "demux",
    "split",
    "join",
    "slice",
    "pin",
    "comp"
];
const OP_CODES = {
    operator: [
        "add",
        "sub",
        "multiply",
        "divide",
        "lt",
        "gt",
        "eq",
        "neq"
    ],
    file: [
        "read",
        "write",
        "delete",
        "rename",
        "mkdir",
        "list",
        "exists"
    ],
    gfx: [
        "cls",
        "pen",
        "px",
        "rect",
        "line",
        "circle",
        "text"
    ],
    gate: [
        "and",
        "or",
        "not",
        "xor",
        "nand",
        "nor",
        "xnor"
    ]
};
const VALUE_CODES = [
    "int",
    "number",
    "string",
    "list"
];
const PORT_CODES = [
    "A",
    "B",
    "C",
    "in"
];
const NO_CODE = 0xff;
// v2 only: the port is a NAMED pin (a component's leg) — a string follows
const NAMED_PORT = 0xfe;
// The kinds that may carry an op at all (isa.ts roles; enforced on decode).
const OP_KINDS = new Set([
    "operator",
    "file",
    "gfx",
    "gate"
]);
// Sanity bounds — a decoder must never trust counts in the file.
const MAX_DEPTH = 64; // nested list values
class ScsError extends Error {
    constructor(msg){
        super(`ERROR: SCS - ${msg}`);
        this.name = "ScsError";
    }
}
;
// ---- low-level encoding helpers ----
class Writer {
    buf = [];
    // Uint8Array<ArrayBuffer>: a fresh full buffer — a valid BlobPart for
    // the browser download path (TS 5.7 ArrayBuffer generics)
    bytes() {
        return new Uint8Array(this.buf);
    }
    get length() {
        return this.buf.length;
    }
    raw(...b) {
        for (const x of b)this.buf.push(x);
    }
    u8(v) {
        this.buf.push(v & 0xff);
    }
    u16(v) {
        this.buf.push(v & 0xff, v >>> 8 & 0xff);
    }
    u32(v) {
        this.buf.push(v & 0xff, v >>> 8 & 0xff, v >>> 16 & 0xff, v >>> 24 & 0xff);
    }
    f64(v) {
        const tmp = new DataView(new ArrayBuffer(8));
        tmp.setFloat64(0, v, true); // exact bit round-trip of every JS number
        for(let i = 0; i < 8; i++)this.buf.push(tmp.getUint8(i));
    }
    varint(v) {
        if (!Number.isInteger(v) || v < 0) throw new ScsError(`varint out of range (${v})`);
        let x = v;
        while(x >= 0x80){
            this.buf.push(x & 0x7f | 0x80);
            x = Math.floor(x / 128);
        }
        this.buf.push(x);
    }
    str(s) {
        const b = new TextEncoder().encode(s);
        this.varint(b.length);
        for (const x of b)this.buf.push(x);
    }
}
// ---- low-level decoding helpers (strict: every read is bounds-checked) ----
class Reader {
    buf;
    end;
    pos;
    // start: first payload byte (after magic+version+flags); end:
    // exclusive — the CRC trailer is never parsed as payload
    constructor(buf, start, end){
        this.buf = buf;
        this.end = end;
        this.pos = start;
    }
    get offset() {
        return this.pos;
    }
    take(n) {
        if (this.pos + n > this.end) throw new ScsError("truncated file");
        const p = this.pos;
        this.pos += n;
        return p;
    }
    u8() {
        return this.buf[this.take(1)];
    }
    u16() {
        const p = this.take(2);
        return this.buf[p] | this.buf[p + 1] << 8;
    }
    u32() {
        const p = this.take(4);
        return (this.buf[p] | this.buf[p + 1] << 8 | this.buf[p + 2] << 16 | this.buf[p + 3] << 24) >>> 0;
    }
    f64() {
        const p = this.take(8);
        return new DataView(this.buf.buffer, this.buf.byteOffset + p, 8).getFloat64(0, true);
    }
    varint() {
        let v = 0, shift = 0;
        for(;;){
            const b = this.u8();
            v += (b & 0x7f) * Math.pow(2, shift); // exact for large varints
            if ((b & 0x80) === 0) return v;
            shift += 7;
            if (shift > 35) throw new ScsError("malformed varint (too long)");
        }
    }
    str() {
        const len = this.varint();
        if (len > this.end - this.pos) throw new ScsError("implausible string length");
        const p = this.take(len);
        // fatal: invalid UTF-8 is a malformed file, not silent mojibake
        try {
            return new TextDecoder("utf-8", {
                fatal: true
            }).decode(this.buf.subarray(p, p + len));
        } catch  {
            throw new ScsError("malformed UTF-8 string");
        }
    }
    done() {
        return this.pos === this.end;
    }
    rest() {
        return this.end - this.pos;
    }
}
// ---- CRC32 (IEEE, reflected, table-based) ----
const CRC_TABLE = (()=>{
    const t = new Uint32Array(256);
    for(let n = 0; n < 256; n++){
        let c = n;
        for(let k = 0; k < 8; k++)c = c & 1 ? 0xedb88320 ^ c >>> 1 : c >>> 1;
        t[n] = c >>> 0;
    }
    return t;
})();
function crc32(b, from = 0, to = b.length) {
    let c = 0xffffffff;
    for(let i = from; i < to; i++)c = CRC_TABLE[(c ^ b[i]) & 0xff] ^ c >>> 8;
    return (c ^ 0xffffffff) >>> 0;
}
// ---- value codec ----
function encodeValue(w, v, depth) {
    const t = VALUE_CODES.indexOf(v.valueType);
    if (t < 0) throw new ScsError(`unknown value type "${v.valueType}"`);
    w.u8(t);
    switch(v.valueType){
        case "int":
            w.f64(Math.round(Number(v.value ?? 0)));
            return;
        case "number":
            w.f64(Number(v.value ?? 0));
            return;
        case "string":
            w.str(String(v.value ?? ""));
            return;
        case "list":
            {
                if (depth >= MAX_DEPTH) throw new ScsError(`list nesting deeper than ${MAX_DEPTH}`);
                const items = v.items ?? [];
                w.varint(items.length);
                for (const item of items)encodeValue(w, item, depth + 1);
                return;
            }
    }
}
function decodeValue(r, depth) {
    const t = r.u8();
    if (t >= VALUE_CODES.length) throw new ScsError(`unknown value type code ${t}`);
    switch(VALUE_CODES[t]){
        case "int":
            return {
                valueType: "int",
                value: Math.round(r.f64())
            };
        case "number":
            return {
                valueType: "number",
                value: r.f64()
            };
        case "string":
            return {
                valueType: "string",
                value: r.str()
            };
        case "list":
            {
                if (depth >= MAX_DEPTH) throw new ScsError(`list nesting deeper than ${MAX_DEPTH}`);
                const count = r.varint();
                // every item costs at least 1 byte (its type code) — a count
                // larger than the remaining bytes cannot be a valid file
                if (count > r.rest()) throw new ScsError("implausible list length");
                const items = [];
                for(let i = 0; i < count; i++)items.push(decodeValue(r, depth + 1));
                return {
                    valueType: "list",
                    items
                };
            }
    }
}
// ---- node / connection codec ----
function encodeNode(w, n, v2) {
    const kind = KIND_CODES.indexOf(n.kind);
    if (kind < 0) throw new ScsError(`unknown node kind "${n.kind}"`);
    if (!v2 && kind >= V1_KIND_COUNT) throw new ScsError(`kind "${n.kind}" requires format v2`);
    w.str(n.id);
    w.u8(kind);
    w.f64(n.x);
    w.f64(n.y);
    // op: only op-carrying kinds may set one; the code is the index into
    // the kind's frozen table
    if (n.op !== undefined) {
        if (!OP_KINDS.has(n.kind)) throw new ScsError(`node "${n.id}" (${n.kind}) cannot carry an op`);
        const table = OP_CODES[n.kind];
        const code = table.indexOf(n.op);
        if (code < 0) throw new ScsError(`unknown op "${n.op}" for kind ${n.kind}`);
        w.u8(code);
    } else {
        w.u8(NO_CODE);
    }
    w.str(n.name ?? ""); // "" canonicalizes "absent" on decode
    if (n.value !== undefined) {
        w.u8(1);
        encodeValue(w, n.value, 0);
    } else {
        w.u8(0);
    }
    if (!v2) return;
    // ---- v2 node extensions (ISA v3): width, tap index, pin dir, ref ----
    if (n.width !== undefined && (!Number.isInteger(n.width) || n.width < 1 || n.width > MAX_BUS_WIDTH)) throw new ScsError(`node "${n.id}" has invalid width ${n.width} (need 1..${MAX_BUS_WIDTH})`);
    w.u8(n.width ?? 0);
    if (n.index !== undefined) {
        if (!Number.isInteger(n.index) || n.index < 0 || n.index > MAX_BUS_WIDTH - 1) throw new ScsError(`node "${n.id}" has invalid tap index ${n.index}`);
        w.u8(1);
        w.varint(n.index);
    } else w.u8(0);
    if (n.dir !== undefined && n.dir !== "in" && n.dir !== "out") throw new ScsError(`node "${n.id}" has invalid pin direction "${n.dir}"`);
    w.u8(n.dir === "in" ? 0 : n.dir === "out" ? 1 : NO_CODE);
    if (n.ref !== undefined) {
        w.u8(1);
        w.str(n.ref);
    } else w.u8(0);
}
function decodeNode(r, v2) {
    const id = r.str();
    if (id === "") throw new ScsError("node id cannot be empty");
    const kindCode = r.u8();
    if (kindCode >= KIND_CODES.length) throw new ScsError(`unknown node kind code ${kindCode} (newer format?)`);
    if (!v2 && kindCode >= V1_KIND_COUNT) throw new ScsError(`node kind code ${kindCode} requires format v2`);
    // the frozen tables are strings; the pinning tests guarantee they
    // match the ISA unions, so the cast is safe and keeps the format
    // decoupled from the editor's types
    const kind = KIND_CODES[kindCode];
    const x = r.f64();
    const y = r.f64();
    const n = {
        id,
        kind,
        x,
        y
    };
    const opCode = r.u8();
    if (opCode !== NO_CODE) {
        if (!OP_KINDS.has(kind)) throw new ScsError(`node "${id}" (${kind}) cannot carry an op`);
        const table = OP_CODES[kind];
        if (opCode >= table.length) throw new ScsError(`unknown op code ${opCode} for kind ${kind}`);
        n.op = table[opCode];
    }
    const name = r.str();
    if (name !== "") n.name = name; // canonical: absent = ""
    if (r.u8() === 1) n.value = decodeValue(r, 0);
    if (!v2) return n;
    const width = r.u8();
    if (width !== 0) {
        if (width > MAX_BUS_WIDTH) throw new ScsError(`node "${id}" has invalid width ${width}`);
        n.width = width;
    }
    if (r.u8() === 1) {
        const i = r.varint();
        if (i > MAX_BUS_WIDTH - 1) throw new ScsError(`node "${id}" has invalid tap index ${i}`);
        n.index = i;
    }
    const dir = r.u8();
    if (dir === 0) n.dir = "in";
    else if (dir === 1) n.dir = "out";
    else if (dir !== NO_CODE) throw new ScsError(`node "${id}" has invalid pin direction code ${dir}`);
    if (r.u8() === 1) n.ref = r.str();
    return n;
}
function encodeConn(w, c, v2) {
    w.str(c.id);
    w.str(c.from);
    w.str(c.to);
    if (c.port !== undefined && !PORT_CODES.includes(c.port)) {
        // a NAMED pin (a component's leg): v2 only, string form
        if (!v2) throw new ScsError(`unknown port "${c.port}"`);
        if (c.port === "") throw new ScsError(`connection "${c.id}" has an empty pin name`);
        w.u8(NAMED_PORT);
        w.str(c.port);
    } else {
        const code = c.port === undefined ? NO_CODE : PORT_CODES.indexOf(c.port);
        w.u8(code);
    }
    if (!v2) return;
    // ---- v2 connection extensions: source pin + declared bus width ----
    if (c.fromPort !== undefined) {
        if (c.fromPort === "") throw new ScsError(`connection "${c.id}" has an empty source pin name`);
        w.u8(1);
        w.str(c.fromPort);
    } else w.u8(0);
    if (c.width !== undefined && (!Number.isInteger(c.width) || c.width < 1 || c.width > MAX_BUS_WIDTH)) throw new ScsError(`connection "${c.id}" has invalid bus width ${c.width} (need 1..${MAX_BUS_WIDTH})`);
    w.u8(c.width ?? 0);
}
function decodeConn(r, v2) {
    const id = r.str();
    const from = r.str();
    const to = r.str();
    const code = r.u8();
    const c = {
        id,
        from,
        to
    };
    if (code === NAMED_PORT) {
        if (!v2) throw new ScsError(`unknown port code ${code}`);
        const p = r.str();
        if (p === "") throw new ScsError(`connection "${id}" has an empty pin name`);
        c.port = p;
    } else if (code !== NO_CODE) {
        if (code >= PORT_CODES.length) throw new ScsError(`unknown port code ${code}`);
        c.port = PORT_CODES[code];
    }
    if (!v2) return c;
    if (r.u8() === 1) {
        const fp = r.str();
        if (fp === "") throw new ScsError(`connection "${id}" has an empty source pin name`);
        c.fromPort = fp;
    }
    const w = r.u8();
    if (w !== 0) {
        if (w > MAX_BUS_WIDTH) throw new ScsError(`connection "${id}" has invalid bus width ${w}`);
        c.width = w;
    }
    return c;
}
// ---- the public API ----
// Structural preconditions shared by the encoder: unique ids, dangling
// references, finite positions. Also validates v2 component references
// (a chip instance may only point at a definition present in the file).
function validateStructure(program, components) {
    const nodeIds = new Set();
    for (const n of program.nodes){
        if (n.id === "") throw new ScsError("node id cannot be empty");
        if (nodeIds.has(n.id)) throw new ScsError(`duplicate node id "${n.id}"`);
        nodeIds.add(n.id);
        if (!Number.isFinite(n.x) || !Number.isFinite(n.y)) throw new ScsError(`node "${n.id}" has a non-finite position`);
    }
    const connIds = new Set();
    for (const c of program.conns){
        if (connIds.has(c.id)) throw new ScsError(`duplicate connection id "${c.id}"`);
        connIds.add(c.id);
        if (!nodeIds.has(c.from)) throw new ScsError(`connection "${c.id}" references unknown node "${c.from}"`);
        if (!nodeIds.has(c.to)) throw new ScsError(`connection "${c.id}" references unknown node "${c.to}"`);
    }
    const defIds = new Set();
    for (const d of components){
        if (d.id === "") throw new ScsError("component id cannot be empty");
        if (defIds.has(d.id)) throw new ScsError(`duplicate component id "${d.id}"`);
        defIds.add(d.id);
        const innerIds = new Set();
        for (const n of d.nodes){
            if (n.id === "") throw new ScsError("node id cannot be empty");
            if (innerIds.has(n.id)) throw new ScsError(`duplicate node id "${n.id}" inside component "${d.name}"`);
            innerIds.add(n.id);
        }
        for (const c of d.conns){
            if (!innerIds.has(c.from)) throw new ScsError(`connection "${c.id}" references unknown node "${c.from}" inside component "${d.name}"`);
            if (!innerIds.has(c.to)) throw new ScsError(`connection "${c.id}" references unknown node "${c.to}" inside component "${d.name}"`);
        }
    }
    // every comp instance must point at a definition in this file
    for (const n of program.nodes){
        if (n.kind === "comp" && !defIds.has(n.ref ?? "")) throw new ScsError(`instance "${n.id}" references unknown component "${n.ref ?? "?"}"`);
    }
    for (const d of components){
        for (const n of d.nodes){
            if (n.kind === "comp" && !defIds.has(n.ref ?? "")) throw new ScsError(`instance "${n.id}" inside "${d.name}" references unknown component "${n.ref ?? "?"}"`);
        }
    }
}
// A program needs v2 iff it uses ANY ISA-v3 feature: a new kind, a
// declared bus width, a named pin, or a component definition. Pure-v1
// programs emit byte-identical v1 files, so the whole existing library
// is untouched by the format upgrade.
function needsV2(program) {
    if ((program.components?.length ?? 0) > 0) return true;
    for (const n of program.nodes){
        if (KIND_CODES.indexOf(n.kind) >= V1_KIND_COUNT) return true;
        if (n.width !== undefined || n.index !== undefined || n.dir !== undefined || n.ref !== undefined) return true;
    }
    for (const c of program.conns){
        if (c.fromPort !== undefined || c.width !== undefined) return true;
        if (c.port !== undefined && !PORT_CODES.includes(c.port)) return true;
    }
    return false;
}
function encode(program, meta) {
    const v2 = needsV2(program);
    validateStructure(program, program.components ?? []);
    const w = new Writer();
    for (const ch of FORMAT_MAGIC)w.raw(ch.charCodeAt(0));
    w.u16(v2 ? 2 : 1);
    w.u16(0); // flags — none defined
    w.str(meta.title);
    w.str(meta.desc);
    w.f64(meta.created);
    w.varint(program.nodes.length);
    for (const n of program.nodes)encodeNode(w, n, v2);
    w.varint(program.conns.length);
    for (const c of program.conns)encodeConn(w, c, v2);
    if (v2) {
        // ---- component definitions (chips): full circuits, ids kept ----
        const defs = program.components ?? [];
        w.varint(defs.length);
        for (const d of defs){
            w.str(d.id);
            w.str(d.name);
            w.varint(d.nodes.length);
            for (const n of d.nodes)encodeNode(w, n, true);
            w.varint(d.conns.length);
            for (const c of d.conns)encodeConn(w, c, true);
        }
    }
    const bytes = w.bytes();
    // CRC over version..payload (everything after the magic)
    const crc = crc32(bytes, 4);
    const out = new Uint8Array(bytes.length + 4);
    out.set(bytes);
    new DataView(out.buffer).setUint32(out.length - 4, crc, true);
    return out;
}
function decode(bytes) {
    if (bytes.length < 16) throw new ScsError("not an SCS file (too short)");
    const magic = String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3]);
    if (magic !== FORMAT_MAGIC) throw new ScsError("not an SCS file (bad magic)");
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const version = dv.getUint16(4, true);
    if (version === 0 || version > FORMAT_VERSION) throw new ScsError(`unsupported format version ${version} (this reader supports v1 and v2)`);
    const v2 = version >= 2;
    const flags = dv.getUint16(6, true);
    if (flags !== 0) throw new ScsError(`unknown flags 0x${flags.toString(16)} (newer format?)`);
    const stored = dv.getUint32(bytes.length - 4, true);
    const actual = crc32(bytes, 4, bytes.length - 4);
    if (stored !== actual) throw new ScsError("corrupted file (CRC mismatch)");
    const r = new Reader(bytes, 8, bytes.length - 4); // payload: [8, CRC)
    const meta = {
        title: r.str(),
        desc: r.str(),
        created: r.f64()
    };
    const nodeCount = r.varint();
    if (nodeCount > r.rest()) throw new ScsError("implausible node count");
    const nodes = [];
    const nodeIds = new Set();
    for(let i = 0; i < nodeCount; i++){
        const n = decodeNode(r, v2);
        if (nodeIds.has(n.id)) throw new ScsError(`duplicate node id "${n.id}"`);
        nodeIds.add(n.id);
        nodes.push(n);
    }
    const connCount = r.varint();
    if (connCount > r.rest()) throw new ScsError("implausible connection count");
    const conns = [];
    const connIds = new Set();
    for(let i = 0; i < connCount; i++){
        const c = decodeConn(r, v2);
        if (connIds.has(c.id)) throw new ScsError(`duplicate connection id "${c.id}"`);
        connIds.add(c.id);
        if (!nodeIds.has(c.from)) throw new ScsError(`connection "${c.id}" references unknown node "${c.from}"`);
        if (!nodeIds.has(c.to)) throw new ScsError(`connection "${c.id}" references unknown node "${c.to}"`);
        conns.push(c);
    }
    const components = [];
    if (v2) {
        const defCount = r.varint();
        if (defCount > r.rest()) throw new ScsError("implausible component count");
        for(let i = 0; i < defCount; i++){
            const id = r.str();
            const name = r.str();
            const innerNodes = [];
            const innerCount = r.varint();
            if (innerCount > r.rest()) throw new ScsError("implausible node count");
            for(let j = 0; j < innerCount; j++)innerNodes.push(decodeNode(r, true));
            const innerConns = [];
            const icc = r.varint();
            if (icc > r.rest()) throw new ScsError("implausible connection count");
            for(let j = 0; j < icc; j++)innerConns.push(decodeConn(r, true));
            components.push({
                id,
                name,
                nodes: innerNodes,
                conns: innerConns
            });
        }
    }
    if (!r.done()) throw new ScsError("trailing bytes after the program (newer format?)");
    const program = components.length ? {
        nodes,
        conns,
        components
    } : {
        nodes,
        conns
    };
    validateStructure(program, components);
    return {
        program,
        meta
    };
}
}),
"[project]/src/shape-computer/apps.ts [app-ssr] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "APP_CATEGORIES",
    ()=>APP_CATEGORIES,
    "LIB_URL",
    ()=>LIB_URL,
    "fetchApp",
    ()=>fetchApp,
    "fetchManifest",
    ()=>fetchManifest
]);
// Application library discovery (BASELINE §21).
//
// The built-in applications live as .pol files under public/pol/ with a
// manifest describing them (name, description, category, file path,
// optional thumbnail). This module is DISCOVERY ONLY: it knows how to
// fetch and hand back decoded programs, and nothing about the editor, the
// runtime or storage. The files themselves are built from demos.ts (the
// authored source of the library) by scripts/build-scs.ts.
//
// User-created programs are a separate world (store.ts / IndexedDB) —
// built-ins are never mixed into it, and never writable.
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$scs$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/shape-computer/scs.ts [app-ssr] (ecmascript)");
;
const APP_CATEGORIES = [
    {
        key: "getting-started",
        label: "GETTING STARTED",
        hint: "first programs: constants, state, flow"
    },
    {
        key: "simulations",
        label: "SIMULATIONS",
        hint: "systems that evolve over time"
    },
    {
        key: "games",
        label: "GAMES",
        hint: "interactive — steer, chase, score"
    },
    {
        key: "applications",
        label: "APPLICATIONS",
        hint: "tools: paint, type, keep books"
    },
    {
        key: "operating-systems",
        label: "OPERATING SYSTEMS",
        hint: "machine-level: the disk, register machines"
    }
];
// The library root — static files served by Next.js from public/.
// next.config.ts sets `basePath: "/POLIAC"` for every environment (dev
// included), so the public files are always served under that prefix.
const BASE_PATH = "/POLIAC";
const LIB_URL = `${BASE_PATH}/pol`;
const MANIFEST_URL = `${LIB_URL}/manifest.json`;
async function fetchManifest() {
    const res = await fetch(MANIFEST_URL);
    if (!res.ok) throw new Error(`ERROR: LIBRARY - manifest unavailable (HTTP ${res.status})`);
    const m = await res.json();
    if (!m || !Array.isArray(m.apps)) throw new Error("ERROR: LIBRARY - malformed manifest");
    return m;
}
async function fetchApp(a) {
    const res = await fetch(`${LIB_URL}/${a.file}`);
    if (!res.ok) throw new Error(`ERROR: LIBRARY - "${a.file}" unavailable (HTTP ${res.status})`);
    return (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$scs$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["decode"])(new Uint8Array(await res.arrayBuffer()));
}
}),
"[project]/src/shape-computer/store.ts [app-ssr] (ecmascript)", ((__turbopack_context__) => {
"use strict";

// Local program storage — user-created programs in IndexedDB (§21).
//
// STORAGE ONLY: it knows nothing about the editor, the runtime or the
// library. Programs are stored as their native .pol BYTES — what you save
// is exactly what you export, and reopening decodes through the same
// format validation as a file from disk. Built-in examples never enter
// this store: they live under public/pol/ and are read-only.
//
// Record shape (one object store, key = id):
//   { id, name, createdAt, updatedAt, bytes }   bytes = Uint8Array (.pol)
__turbopack_context__.s([
    "deleteProgram",
    ()=>deleteProgram,
    "getProgram",
    ()=>getProgram,
    "listPrograms",
    ()=>listPrograms,
    "saveProgram",
    ()=>saveProgram
]);
const DB_NAME = "poliac";
const STORE = "programs";
const DB_VERSION = 1;
let dbPromise = null;
function openDb() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve, reject)=>{
        if (typeof indexedDB === "undefined") {
            reject(new Error("ERROR: STORAGE - IndexedDB unavailable in this browser/context"));
            return;
        }
        const req = indexedDB.open(DB_NAME, DB_VERSION);
        req.onupgradeneeded = ()=>{
            // v1: the single object store — the whole schema
            if (!req.result.objectStoreNames.contains(STORE)) {
                req.result.createObjectStore(STORE, {
                    keyPath: "id"
                });
            }
        };
        req.onsuccess = ()=>resolve(req.result);
        req.onerror = ()=>reject(new Error(`ERROR: STORAGE - cannot open (${req.error?.message ?? "unknown"})`));
    });
    return dbPromise;
}
function tx(mode, fn) {
    return openDb().then((db)=>new Promise((resolve, reject)=>{
            const t = db.transaction(STORE, mode);
            const req = fn(t.objectStore(STORE));
            req.onsuccess = ()=>resolve(req.result);
            req.onerror = ()=>reject(new Error(`ERROR: STORAGE - ${req.error?.message ?? "request failed"}`));
        }));
}
async function listPrograms() {
    const all = await tx("readonly", (s)=>s.getAll());
    return all.sort((a, b)=>b.updatedAt - a.updatedAt);
}
async function getProgram(id) {
    return tx("readonly", (s)=>s.get(id));
}
async function saveProgram(name, bytes, existing) {
    const now = Date.now();
    const record = {
        id: existing?.id ?? crypto.randomUUID(),
        name,
        createdAt: existing?.createdAt ?? now,
        updatedAt: now,
        bytes
    };
    await tx("readwrite", (s)=>s.put(record));
    return record;
}
async function deleteProgram(id) {
    await tx("readwrite", (s)=>s.delete(id));
}
}),
"[project]/src/shape-computer/screen.ts [app-ssr] (ecmascript)", ((__turbopack_context__) => {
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
const PALETTE_RGB = PALETTE.map((hex)=>[
        parseInt(hex.slice(1, 3), 16),
        parseInt(hex.slice(3, 5), 16),
        parseInt(hex.slice(5, 7), 16)
    ]);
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
}),
"[project]/src/shape-computer/input.ts [app-ssr] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "BTN_LEFT",
    ()=>BTN_LEFT,
    "BTN_MIDDLE",
    ()=>BTN_MIDDLE,
    "BTN_RIGHT",
    ()=>BTN_RIGHT,
    "BUTTON_COUNT",
    ()=>BUTTON_COUNT,
    "CLICKS_MAX",
    ()=>CLICKS_MAX,
    "InputState",
    ()=>InputState,
    "KEY_EVENTS_MAX",
    ()=>KEY_EVENTS_MAX,
    "MOUSE_NAMES",
    ()=>MOUSE_NAMES,
    "MOUSE_NOPOS",
    ()=>MOUSE_NOPOS,
    "codeToKeyName",
    ()=>codeToKeyName
]);
// Virtual input subsystem — the machine's keyboard + mouse (BASELINE §15).
//
// Pure data + event bookkeeping — no React, no DOM — so input is fully
// testable headlessly, exactly like screen.ts. The Runtime owns ONE
// InputState as its input hardware; the DOM side (input-capture.ts) is a
// separate, gateable translator that feeds this state. Programs never touch
// the state directly: they read it through injected source nodes (`key`,
// `keyev`, `mouse`) evaluated by the Runtime each tick.
//
// Model (a game-console style controller):
// - LEVEL state: which keys are held, where the mouse is, which buttons are
//   held. Read by `key` / `mouse` nodes on every tick.
// - EDGE events: key-down/up edges and mouse clicks, kept in small bounded
//   FIFO queues (hardware input latches — overflow drops the OLDEST event).
//   The Runtime drains both queues at tick START; `keyev` / `mouse CLK`
//   nodes see "what happened since the previous tick". Events that arrive
//   while the clock is paused accumulate and are seen by the next tick.
// - Mouse coordinates are SCREEN coordinates (0..63, the framebuffer's
//   space); the capture translates canvas pixels. (-1,-1) = never moved.
// ---- key naming: DOM KeyboardEvent.code -> VM key name ----
// Arrow keys and SPACE keep their historical names (LEFT/RIGHT/UP/DOWN/
// SPACE — the pre-§15 vocabulary); everything else joins the same flat
// uppercase namespace. Unknown codes are ignored (null).
const KEY_NAMES = {
    ArrowLeft: "LEFT",
    ArrowRight: "RIGHT",
    ArrowUp: "UP",
    ArrowDown: "DOWN",
    Space: "SPACE",
    Enter: "ENTER",
    Escape: "ESC",
    Tab: "TAB",
    Backspace: "BACKSPACE",
    Delete: "DEL",
    Insert: "INS",
    Home: "HOME",
    End: "END",
    PageUp: "PGUP",
    PageDown: "PGDN",
    ShiftLeft: "LSHIFT",
    ShiftRight: "RSHIFT",
    ControlLeft: "LCTRL",
    ControlRight: "RCTRL",
    AltLeft: "LALT",
    AltRight: "RALT",
    Semicolon: ";",
    Equal: "=",
    Comma: ",",
    Minus: "-",
    Period: ".",
    Slash: "/",
    Backquote: "`",
    BracketLeft: "[",
    BracketRight: "]",
    Backslash: "\\",
    Quote: "'",
    NumpadEnter: "ENTER",
    NumpadDivide: "NUM/",
    NumpadMultiply: "NUM*",
    NumpadSubtract: "NUM-",
    NumpadAdd: "NUM+",
    NumpadDecimal: "NUM."
};
for(let i = 0; i < 26; i++)KEY_NAMES[`Key${String.fromCharCode(65 + i)}`] = String.fromCharCode(65 + i);
for(let i = 0; i <= 9; i++)KEY_NAMES[`Digit${i}`] = String(i);
for(let i = 1; i <= 12; i++)KEY_NAMES[`F${i}`] = `F${i}`;
for(let i = 0; i <= 9; i++)KEY_NAMES[`Numpad${i}`] = `NUM${i}`;
function codeToKeyName(code) {
    return KEY_NAMES[code] ?? null;
}
const KEY_EVENTS_MAX = 32;
const CLICKS_MAX = 32;
const BTN_LEFT = 0;
const BTN_MIDDLE = 1;
const BTN_RIGHT = 2;
const BUTTON_COUNT = 3;
const MOUSE_NAMES = [
    "X",
    "Y",
    "L",
    "M",
    "R",
    "CLK"
];
const MOUSE_NOPOS = -1;
class InputState {
    // level state
    held = new Set();
    mouseX = MOUSE_NOPOS;
    mouseY = MOUSE_NOPOS;
    over = false;
    buttons = new Set();
    // edge events (bounded FIFO, oldest dropped on overflow)
    keyEvents = [];
    clicks = [];
    seq = 0;
    // ---- keyboard ----
    // Returns true when state changed (the caller decides whether that is
    // observable). Duplicate presses (browser key REPEAT) are no-ops that
    // emit no event.
    pressKey(key) {
        if (this.held.has(key)) return false;
        this.held.add(key);
        this.pushKeyEv(key, true);
        return true;
    }
    releaseKey(key) {
        if (!this.held.has(key)) return false;
        this.held.delete(key);
        this.pushKeyEv(key, false);
        return true;
    }
    keyHeld(key) {
        return this.held.has(key);
    }
    // ---- mouse ----
    // (x, y) are screen coordinates; (-1,-1) = the "never moved" reset value.
    setMouse(x, y, over = true) {
        const next = {
            x: Math.round(x),
            y: Math.round(y),
            over
        };
        if (next.x === this.mouseX && next.y === this.mouseY && next.over === this.over) return false;
        this.mouseX = next.x;
        this.mouseY = next.y;
        this.over = over;
        return true;
    }
    // pointer entered / left the canvas — position is kept (the last known
    // coordinates stay readable), only the presence flag flips.
    setMouseOver(over) {
        if (this.over === over) return false;
        this.over = over;
        return true;
    }
    // A click is a PRESS edge, latched at the press position (the live X/Y
    // could already have moved on by the time the tick reads it).
    pressButton(btn) {
        if (this.buttons.has(btn)) return false;
        this.buttons.add(btn);
        this.pushClick(this.mouseX, this.mouseY, btn);
        return true;
    }
    releaseButton(btn) {
        if (!this.buttons.has(btn)) return false;
        this.buttons.delete(btn);
        return true;
    }
    buttonHeld(btn) {
        return this.buttons.has(btn);
    }
    // ---- lifecycle ----
    // Focus loss / tab switch: the keyup stream is gone, so held keys and
    // buttons are dropped. Held keys emit up events first — event readers
    // see a consistent stream, not a vanishing key. Returns whether anything
    // was held (the caller decides if that is observable).
    releaseAll() {
        const changed = this.held.size > 0 || this.buttons.size > 0 || this.over;
        for (const k of [
            ...this.held
        ]){
            this.held.delete(k);
            this.pushKeyEv(k, false);
        }
        this.buttons.clear();
        this.over = false;
        return changed;
    }
    // Drain the edge queues — called by the Runtime at tick START. Each
    // executed tick consumes exactly the events that arrived since the
    // previous tick; the returned sets are what this tick's `keyev`/`CLK`
    // reads resolve against.
    drainTick() {
        const events = this.keyEvents;
        const clicks = this.clicks;
        this.keyEvents = [];
        this.clicks = [];
        const downs = new Set();
        for (const e of events)if (e.down) downs.add(e.key);
        return {
            events,
            clicks,
            downs
        };
    }
    // Full power-cycle (Runtime.reset): level state, queues and the mouse
    // all return to the never-touched machine.
    reset() {
        this.held.clear();
        this.buttons.clear();
        this.keyEvents = [];
        this.clicks = [];
        this.mouseX = MOUSE_NOPOS;
        this.mouseY = MOUSE_NOPOS;
        this.over = false;
        this.seq = 0;
    }
    // ---- program-facing reads (used by Runtime.inject) ----
    // `key` node: 1 while the named key is held.
    keyLevel(name) {
        return this.held.has(name) ? 1 : 0;
    }
    // `keyev` node: 1 when the named key fired a down event since the last
    // tick; the special name "LAST" yields the NAME of the most recent key
    // pressed this tick (a string, "" when nothing was pressed).
    keyEdge(name, t) {
        return t.downs.has(name) ? 1 : 0;
    }
    lastKeyPressed(t) {
        let last = null;
        for (const e of t.events)if (e.down && (!last || e.seq > last.seq)) last = e;
        return last ? last.key : "";
    }
    // `mouse` node reads: X/Y position, L/M/R button levels, CLK = 1 when
    // any click landed since the last tick.
    mouseRead(name, t) {
        switch(name){
            case "X":
                return this.mouseX;
            case "Y":
                return this.mouseY;
            case "L":
                return this.buttonHeld(BTN_LEFT) ? 1 : 0;
            case "M":
                return this.buttonHeld(BTN_MIDDLE) ? 1 : 0;
            case "R":
                return this.buttonHeld(BTN_RIGHT) ? 1 : 0;
            case "CLK":
                return t.clicks.length > 0 ? 1 : 0;
            default:
                return 0;
        }
    }
    // ---- internals ----
    pushKeyEv(key, down) {
        if (this.keyEvents.length >= KEY_EVENTS_MAX) this.keyEvents.shift(); // drop oldest
        this.keyEvents.push({
            key,
            down,
            seq: this.seq++
        });
    }
    pushClick(x, y, btn) {
        if (this.clicks.length >= CLICKS_MAX) this.clicks.shift(); // drop oldest
        this.clicks.push({
            x,
            y,
            btn,
            seq: this.seq++
        });
    }
}
}),
"[project]/src/shape-computer/runtime.ts [app-ssr] (ecmascript)", ((__turbopack_context__) => {
"use strict";

// persistent state / input hardware / tick clock — headless execution engine.
//
// The Runtime owns the loaded program, ALL execution state (variables,
// memory cells, input hardware, display registers, xy, tick counter) and the
// auto-tick clock — plus the virtual disk (§17), which is persistent
// STORAGE, not execution state: it survives resets, program swaps and runs,
// and only formatFs() wipes it.
//
// Variables and memory cells are ONE state space (§20): a string address
// names a variable, a non-negative integer addresses a cell. read/write
// and load/store are its two access forms.
//
// Time hardware (§18): the machine has a wall-clock epoch (restarts at
// reset) — `in` nodes on TIME channels read TICKS (ticks completed before
// this one), MS (int ms since the epoch), SEC (fractional seconds) and DT
// (ms since the previous executed tick) through the same inject() path as
// read: `in` is THE hardware input node (§20), and its name is
// "DEV:CHANNEL" (KEY, KEYEV, MOUSE, TIME).
//
// Clock (§18): rate-driven cycles chained with setTimeout (never a stacked
// interval — a slow cycle cannot overlap the next). rate = ms per tick;
// rate 0 = MAX: each cycle runs as many ticks as fit in WORK_BUDGET_MS of
// synchronous work, then yields the event loop — long-running programs
// cannot block the host. Notifications are coalesced to one publication per
// cycle so thousands of ticks per second cannot hammer subscribers. It knows nothing about React or the DOM: a UI attaches
// through the observer side (subscribe/getSnapshot) and drives it
// exclusively through the command side (load/step/start/pause/reset/setKey/
// setMouse/pressMouse...). Tick semantics are unchanged from the previous
// implementation: one tick = one full evaluation of the program graph;
// read/in/load values are injected from the tick-start snapshot and commit
// after evaluation. Input (§15): the Runtime owns ONE InputState — held
// keys, mouse level state and the bounded edge-event queues; each executed
// tick DRAINS the queues at tick start, so `in` KEYEV/MOUSE-CLK reads see
// "what happened since the previous tick".
__turbopack_context__.s([
    "Runtime",
    ()=>Runtime,
    "WORK_BUDGET_MS",
    ()=>WORK_BUDGET_MS
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/shape-computer/evaluator.ts [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$isa$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/shape-computer/isa.ts [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$fs$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/shape-computer/fs.ts [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$screen$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/shape-computer/screen.ts [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$input$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/shape-computer/input.ts [app-ssr] (ecmascript)");
;
;
;
;
;
const ZERO = {
    valueType: "int",
    value: 0
};
const EMPTY = {
    nodes: [],
    conns: []
};
// Control flow (§12): label names are the jump-target namespace, and the
// entry point is the FIRST label in the program.
const labelName = (n)=>n.kind === "label" ? n.name ?? "" : "";
const entryOf = (p)=>{
    const first = p.nodes.find((n)=>n.kind === "label");
    return first ? labelName(first) : null;
};
const hasLabelName = (p, name)=>p.nodes.some((n)=>n.kind === "label" && labelName(n) === name);
const WORK_BUDGET_MS = 8;
class Runtime {
    // ---- internal execution state (never touched directly by the UI) ----
    prog = EMPTY;
    state = new Map();
    mem = new Map();
    // input hardware (§15): held keys / mouse level state + the bounded
    // edge-event queues. Output state like `displays`/xy: persists across
    // load, cleared by reset(). The DOM never reaches in — it goes through
    // setKey/setMouse/pressMouse..., and programs read through inject().
    input = new __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$input$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["InputState"]();
    displayMap = new Map();
    xyPos = null;
    // virtual display (§14): the framebuffer + the current pen. Output state
    // like `displays`/xy: persists across load (live edits keep the picture),
    // cleared by reset(). Programs reach it ONLY through gfx commands.
    fb = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$screen$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["newScreen"])();
    pen = __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$screen$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["DEFAULT_PEN"];
    // virtual disk (§17): the machine's persistent storage. NOT volatile
    // execution state — it survives program runs, load() (program swaps)
    // and reset() (a reboot does not format the disk). Programs reach it
    // ONLY through file nodes; the UI reads the snapshot listing.
    fsRoot = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$fs$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["newFs"])();
    pc = null;
    ticks = 0;
    status = "idle";
    lastResult = null;
    lastTickInput = null;
    // ---- clock (§18) ----
    // rate in ms per tick; 0 = MAX (budget-batched continuous execution).
    // One pending setTimeout handle at a time (chained cycles, no stacking).
    rate = 200;
    timer = null;
    inCycle = false;
    batching = false;
    cycleMs = 0;
    cycleTicks = 0;
    // ---- time hardware (§18) ----
    epoch = performance.now();
    lastStepAt = null;
    tickTime = null;
    // stateful logic parts (ISA v3): dff/reg stored state, keyed by node
    // id. The same tick-boundary discipline as variables: a part's Q
    // output reads the tick-START value; captures commit after the tick,
    // so a Q fed back through wires updates one tick later — a real
    // clocked register, never a same-tick race. Component instances get
    // unique expanded ids, so two instances of one chip never share state.
    ff = new Map();
    listeners = new Set();
    snap = {
        status: "idle",
        tickCount: 0,
        vars: {},
        mem: {},
        displays: {},
        ffs: {},
        keys: [],
        xy: null,
        pc: null,
        screen: (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$screen$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["newScreen"])(),
        pen: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$screen$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["DEFAULT_PEN"],
        last: null,
        mouse: {
            x: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$input$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["MOUSE_NOPOS"],
            y: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$input$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["MOUSE_NOPOS"],
            over: false,
            buttons: []
        },
        inputTick: null,
        files: [],
        time: null,
        clock: {
            rate: 200,
            budget: WORK_BUDGET_MS,
            cycleMs: 0,
            cycleTicks: 0
        }
    };
    // ---- observation ----
    // Stable arrow-function properties so they can be passed unbound,
    // e.g. useSyncExternalStore(rt.subscribe, rt.getSnapshot).
    subscribe = (listener)=>{
        this.listeners.add(listener);
        return ()=>{
            this.listeners.delete(listener);
        };
    };
    getSnapshot = ()=>this.snap;
    notify() {
        // inside a clock cycle (§18) notifications are coalesced: the cycle
        // publishes ONE snapshot at its end, so MAX mode's thousands of
        // ticks per second cannot hammer subscribers (React re-renders)
        if (this.batching) return;
        this.snap = this.buildSnap();
        for (const l of [
            ...this.listeners
        ])l();
    }
    buildSnap() {
        const vars = {};
        for (const [k, v] of this.state)vars[k] = v;
        const mem = {};
        for (const [k, v] of this.mem)mem[String(k)] = v;
        const displays = {};
        for (const [k, v] of this.displayMap)displays[k] = v;
        const ffs = {};
        for (const [k, v] of this.ff)ffs[k] = v;
        return {
            status: this.status,
            tickCount: this.ticks,
            vars,
            mem,
            displays,
            ffs,
            keys: [
                ...this.input.held
            ].sort(),
            mouse: {
                x: this.input.mouseX,
                y: this.input.mouseY,
                over: this.input.over,
                buttons: [
                    ...this.input.buttons
                ].sort((a, b)=>a - b)
            },
            inputTick: this.lastTickInput ? {
                downs: [
                    ...this.lastTickInput.downs
                ].sort(),
                lastKey: this.input.lastKeyPressed(this.lastTickInput),
                clicks: this.lastTickInput.clicks.length
            } : null,
            xy: this.xyPos,
            pc: this.pc,
            // fresh copy per publish: subscribers can never mutate the
            // live framebuffer through the snapshot (4KB/tick — cheap)
            screen: Uint8Array.from(this.fb),
            pen: this.pen,
            // §17: read-only disk listing (plain data, freshly walked)
            files: (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$fs$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["fsWalk"])(this.fsRoot),
            // §18: the last executed tick's time reads (programs' view)
            time: this.tickTime,
            // §18: clock observability — rate, budget, last cycle's work
            clock: {
                rate: this.rate,
                budget: WORK_BUDGET_MS,
                cycleMs: Math.round(this.cycleMs * 10) / 10,
                cycleTicks: this.cycleTicks
            },
            last: this.lastResult
        };
    }
    // ---- program ----
    // Install the program the clock/step executes. The program itself is not
    // part of the observable snapshot (observers see its effects through
    // ticks) and execution state is preserved — swapping the program mid-run
    // is a live edit, not a reset. The control location survives while it
    // still names an existing label (live edits do not restart the program);
    // otherwise it re-arms from the entry — the first label of the installed
    // program. A pc change IS observable state, so only then does load
    // notify; plain live edits stay silent.
    load(prog) {
        this.prog = prog;
        const next = this.pc !== null && hasLabelName(prog, this.pc) ? this.pc : entryOf(prog);
        if (next === this.pc) return;
        this.pc = next;
        this.notify();
    }
    // ---- clock (§18) ----
    // Begin continuous execution at the given rate. rate = ms per tick
    // (timed mode: exactly one tick per cycle, cadence = rate); rate 0 =
    // MAX (each cycle runs as many ticks as fit in WORK_BUDGET_MS, then
    // yields). Idempotent: calling while already running keeps the current
    // clock (use setRate to change speed live). Default = the configured
    // rate (constructor default 200 = the legacy UI cadence).
    start(rateMs = this.rate) {
        if (this.timer !== null) return;
        this.rate = Math.max(0, rateMs);
        this.status = "running";
        this.timer = setTimeout(()=>this.cycle(), this.rate > 0 ? this.rate : 0);
        this.notify();
    }
    // Change the execution speed (ms per tick; 0 = MAX). While running, the
    // pending cycle is rescheduled at the new cadence immediately (a cycle
    // in progress just reads the new rate when it reschedules itself). Also
    // works while idle — it sets the speed the next start() uses.
    setRate(rateMs) {
        this.rate = Math.max(0, rateMs);
        if (this.timer !== null && !this.inCycle) {
            clearTimeout(this.timer);
            this.timer = setTimeout(()=>this.cycle(), this.rate > 0 ? this.rate : 0);
        }
        this.notify();
    }
    // Stop auto-ticking. All execution state (variables, displays, keys,
    // xy, tick counter) is preserved. No-op when not running.
    pause() {
        if (this.timer === null) return;
        clearTimeout(this.timer);
        this.timer = null;
        this.status = "paused";
        this.notify();
    }
    // Resume continuous execution after pause() at the configured rate —
    // convenience alias for start() (which is already a resume).
    resume() {
        if (this.status !== "paused") return;
        this.start();
    }
    // One scheduling cycle: execute tick(s) under the budget, then publish
    // one coalesced snapshot and schedule the next cycle. setTimeout-chained
    // (never a stacked interval): a slow cycle simply delays the next one —
    // cycles can never overlap. MAX mode batches ticks until the budget is
    // spent; a single tick may exceed the budget (ticks are atomic), so the
    // bound is budget + one tick, and the cycle still yields after it.
    cycle() {
        this.inCycle = true;
        this.batching = true;
        const t0 = performance.now();
        try {
            if (this.status !== "running") {
                this.timer = null;
                return;
            } // lost a race with pause()
            if (this.rate > 0) {
                this.step();
                this.cycleTicks = 1;
            } else {
                let n = 0;
                do {
                    this.step();
                    n++;
                }while (performance.now() - t0 < WORK_BUDGET_MS)
                this.cycleTicks = n;
            }
            this.cycleMs = performance.now() - t0;
        } catch (e) {
            // ticks are not expected to throw (errors flow through r.errs);
            // if one ever does, stop the clock loudly instead of stalling it
            this.timer = null;
            this.status = "paused";
            console.error("clock cycle failed — machine paused", e);
        } finally{
            this.batching = false;
            this.inCycle = false;
        }
        // the single per-cycle publication (MAX mode: one per batch)
        this.snap = this.buildSnap();
        for (const l of [
            ...this.listeners
        ])l();
        if (this.status !== "running" || this.timer === null) return;
        this.timer = setTimeout(()=>this.cycle(), this.rate > 0 ? this.rate : 0);
    }
    // Clear execution state: variables, memory, displays, keys, mouse, xy,
    // tick counter, the screen and the last tick result. An active clock keeps
    // running (RESET during LOOP continues ticking on a cleared machine —
    // preserved behavior); call pause() first for a full stop.
    // The virtual disk is NOT cleared (§17): a reboot does not format the
    // disk — files persist across resets; formatFs() is the only wipe.
    reset() {
        this.state.clear();
        this.mem.clear();
        this.input.reset(); // input hardware power-cycle: held keys, mouse, events
        this.displayMap.clear();
        this.xyPos = null;
        this.fb.fill(0); // screen off
        this.pen = __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$screen$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["DEFAULT_PEN"]; // pen back to near-white
        this.lastTickInput = null; // the input record of a previous life is gone
        this.pc = entryOf(this.prog); // flow programs restart from the entry
        this.ticks = 0;
        this.lastResult = null;
        this.ff.clear(); // flip-flops and registers power on cleared
        // §18: power-cycle the clock hardware — the epoch restarts (MS/SEC
        // read from zero again) and DT has no previous tick to measure from.
        // An active clock keeps running (preserved behavior).
        this.epoch = performance.now();
        this.lastStepAt = null;
        this.tickTime = null;
        if (this.timer === null) this.status = "idle";
        this.notify();
    }
    // Chips expand into their gates at evaluation time, so a tick can emit
    // events for every internal node of every placed instance. The editor
    // only draws the instance (its internals live in the chip view), so
    // those events are collapsed onto the instance id and de-duplicated:
    // one flash per chip per tick instead of hundreds of invisible ones.
    // Boundary outputs are still surfaced through `produced` and `outs`.
    compactEvents(evs) {
        if (!evs.some((e)=>"id" in e && e.id?.includes("§"))) return evs;
        const out = [];
        const seen = new Set();
        const push = (e, key)=>{
            if (seen.has(key)) return;
            seen.add(key);
            out.push(e);
        };
        for (const e of evs){
            if (e.type === "node" || e.type === "conn") {
                if (e.id.includes("§")) {
                    const top = e.id.split("§")[0];
                    push({
                        type: "node",
                        id: top
                    }, `n:${top}`);
                } else push(e, `${e.type}:${e.id}`);
                continue;
            }
            if (e.type === "produce") {
                if (e.id.includes("§")) continue; // internals have no bubble
                push(e, `p:${e.id}`);
                continue;
            }
            if (e.type === "err") {
                if (e.id?.includes("§")) {
                    const top = e.id.split("§")[0];
                    push({
                        ...e,
                        id: top
                    }, `e:${top}:${e.msg}`);
                } else push(e, `e:${e.id ?? ""}:${e.msg}`);
                continue;
            }
            out.push(e);
        }
        return out;
    }
    // Execute exactly one tick of the loaded program and return its
    // result. Works in any status; a running clock keeps its schedule.
    step() {
        // time hardware (§18): stamp this tick's origin BEFORE evaluation —
        // `time` nodes read the values as of tick start (the same
        // between-ticks discipline as read/load: state exists at tick
        // boundaries). DT = ms since the previous executed tick (halted
        // ticks count — they are executed ticks).
        const now = performance.now();
        this.tickTime = {
            ticks: this.ticks,
            ms: Math.max(0, Math.round(now - this.epoch)),
            sec: Math.max(0, (now - this.epoch) / 1000),
            dt: this.lastStepAt === null ? 0 : Math.max(0, Math.round(now - this.lastStepAt))
        };
        this.lastStepAt = now;
        // input hardware (§15): this tick consumes the key/mouse edge
        // events that arrived since the previous tick — the drain happens
        // for EVERY executed tick (halted ticks included), so the queues
        // can never grow stale behind a paused machine's next live tick
        const tickInput = this.input.drainTick();
        this.lastTickInput = tickInput; // §15: publish what this tick consumed
        const flow = this.prog.nodes.some((n)=>n.kind === "label");
        let r;
        if (flow && this.pc === null) {
            // program halted: a region ended without jumping. The clock
            // keeps ticking but nothing executes — no state changes, no
            // errors (RESET re-arms from the entry)
            r = {
                evs: [],
                outs: [],
                errs: [],
                produced: {},
                writes: [],
                stores: [],
                fsops: [],
                displays: [],
                gfx: [],
                xy: null
            };
        } else {
            // The state view is a copy: loads see the tick-start snapshot.
            // ONE address space (§20): number keys are memory cells,
            // string keys are variables. The disk root is passed
            // read-only: reads see the tick-start disk; mutations come
            // back as r.fsops and commit below. read/in values are passed
            // as an injects map (node id → tick-start value) instead of
            // rebuilding the program each tick — the compiled graph cache
            // in graph.ts stays warm across ticks.
            const view = new Map([
                ...this.mem,
                ...this.state
            ]);
            const injects = new Map();
            for (const n of this.prog.nodes){
                if (n.kind === "read") injects.set(n.id, this.readVar(n.name ?? "_"));
                else if (n.kind === "in") injects.set(n.id, this.readInput(n.name ?? "", tickInput));
            }
            r = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["evaluate"])(this.prog, view, flow ? this.pc : undefined, this.fsRoot, {
                injects,
                ff: this.ff
            });
            r.evs = this.compactEvents(r.evs);
        }
        // commit writes/stores after evaluation — same-tick reads/loads see
        // the old value. Stores route by address type: an integer address
        // commits a memory cell, a string address commits a variable — the
        // same map read/write use
        for (const w of r.writes)this.state.set(w.name, w.value);
        for (const s of r.stores){
            if (typeof s.addr === "number") this.mem.set(s.addr, s.value);
            else this.state.set(s.addr, s.value);
        }
        // stateful logic (ISA v3): commit the tick's flip-flop/register
        // captures — Q reads the OLD state during a tick, the capture lands
        // here at the boundary (the register discipline)
        if (r.ffNext) for (const [id, v] of Object.entries(r.ffNext))this.ff.set(id, v);
        // filesystem mutations (§17): replay in acceptance order on the
        // live disk. Infallible by construction — the evaluator validated
        // every op against an identical evolving clone — but an internal
        // invariant break surfaces loudly instead of corrupting silently.
        for (const f of r.fsops){
            const res = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$fs$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["applyFsOp"])(this.fsRoot, f);
            if (!res.ok) r.errs.push(`ERROR: FS COMMIT - ${res.err.code} "${res.err.path}"`);
        }
        for (const d of r.displays)this.displayMap.set(d.name, d.value);
        if (r.xy) this.xyPos = r.xy;
        // display commands (§14): rasterize into the framebuffer after the
        // tick, in emission order — a pen command takes effect for commands
        // emitted after it (partial commands from an aborted tick land, the
        // same policy as writes/stores)
        if (r.gfx.length) this.pen = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$screen$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["applyGfxCmds"])(this.fb, r.gfx, this.pen);
        // Control location (§12): the last jump taken this tick wins; an
        // invalid target never lands in r.pc. No jump on a clean tick =
        // halt; no jump on an erroring tick keeps the location (the
        // region retries next tick, like legacy programs erroring every tick).
        if (flow) this.pc = r.pc !== undefined ? r.pc : r.errs.length ? this.pc : null;
        this.ticks++;
        this.lastResult = r;
        this.notify();
        return r;
    }
    // ---- input (§15) ----
    // All commands route into the InputState hardware: a key change is BOTH
    // level state (held set — `key` nodes) and an edge event (queue —
    // `keyev` nodes see it on the next executed tick). Duplicate presses /
    // releases change nothing and notify nobody.
    setKey(name, on) {
        const changed = on ? this.input.pressKey(name) : this.input.releaseKey(name);
        if (changed) this.notify();
    }
    // mouse level state: (x, y) are screen coordinates (0..63)
    setMouse(x, y, over = true) {
        if (this.input.setMouse(x, y, over)) this.notify();
    }
    setMouseOver(over) {
        if (this.input.setMouseOver(over)) this.notify();
    }
    // button press = click edge event (latched at the press position);
    // release clears the level state only
    pressMouse(btn) {
        if (this.input.pressButton(btn)) this.notify();
    }
    releaseMouse(btn) {
        if (this.input.releaseButton(btn)) this.notify();
    }
    // focus loss / tab switch: held keys + buttons drop (their keyup stream
    // is gone); held keys emit up events so event readers stay consistent
    releaseAllInputs() {
        if (this.input.releaseAll()) this.notify();
    }
    // ---- read-only convenience accessors (headless use / tests) ----
    // stored state of one flip-flop/register (by node id); int 0 when
    // never captured — the same default its Q output seeds with
    readFf(nodeId) {
        return this.ff.get(nodeId) ?? ZERO;
    }
    readVar(name) {
        return this.state.get(name) ?? ZERO;
    }
    // value at a memory address; int 0 when never stored (same default as readVar)
    readMem(addr) {
        return this.mem.get(addr) ?? ZERO;
    }
    isKey(name) {
        return this.input.keyHeld(name);
    }
    // wipe the virtual disk (§17) — the ONLY wipe; reset() reboots but the
    // disk persists across resets and program swaps by design
    formatFs() {
        this.fsRoot = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$fs$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["newFs"])();
        this.notify();
    }
    // Resolve one `in` channel (§20): name = "DEV:CHANNEL", uppercased —
    // the one node behind which every input device lives.
    readInput(name, t) {
        const ch = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$isa$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["parseChannel"])(name);
        if (!ch) return {
            valueType: "int",
            value: 0
        }; // no DEV: prefix
        if (ch.dev === "KEY") return {
            valueType: "int",
            value: this.input.keyLevel(ch.ch)
        };
        if (ch.dev === "KEYEV") {
            // "LAST" is the typing-friendly read: the NAME of the most
            // recent key pressed this tick (string, "" when none);
            // any other channel = "was this key pressed this tick?" (1/0)
            if (ch.ch === "LAST") return {
                valueType: "string",
                value: this.input.lastKeyPressed(t)
            };
            return {
                valueType: "int",
                value: this.input.keyEdge(ch.ch, t)
            };
        }
        if (ch.dev === "MOUSE") return {
            valueType: "int",
            value: this.input.mouseRead(ch.ch, t)
        };
        if (ch.dev === "TIME") {
            const tm = this.tickTime ?? {
                ticks: this.ticks,
                ms: 0,
                sec: 0,
                dt: 0
            };
            if (ch.ch === "TICKS") return {
                valueType: "int",
                value: tm.ticks
            };
            if (ch.ch === "MS") return {
                valueType: "int",
                value: tm.ms
            };
            if (ch.ch === "SEC") return {
                valueType: "number",
                value: tm.sec
            };
            if (ch.ch === "DT") return {
                valueType: "int",
                value: tm.dt
            };
            return {
                valueType: "int",
                value: 0
            };
        }
        return {
            valueType: "int",
            value: 0
        }; // unknown device — lenient
    }
}
}),
"[project]/src/shape-computer/useRuntime.tsx [app-ssr] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "RuntimeProvider",
    ()=>RuntimeProvider,
    "useRuntime",
    ()=>useRuntime
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/ssr/react-jsx-dev-runtime.js [app-ssr] (ecmascript)");
// React binding for the headless Runtime (see runtime.ts).
//
// ONE Runtime instance for the whole app, owned by <RuntimeProvider> above
// every view. The PROGRAM editor and the COMPUTER console attach to the
// SAME machine through useRuntime(): commands go to `rt`, rendering comes
// from `snap` — nobody reaches into the runtime's internals. A running LOOP
// keeps ticking through tab switches, and the Computer tab renders the same
// live state (screen included, §14) the editor produces.
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/ssr/react.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$runtime$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/shape-computer/runtime.ts [app-ssr] (ecmascript)");
"use client";
;
;
;
const RuntimeCtx = /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["createContext"])(null);
function RuntimeProvider({ children }) {
    // lazy initializer: the instance is created once and never replaced
    // (useState as the one-time-allocation idiom, not as changing state)
    const [rt] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(()=>new __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$runtime$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Runtime"]());
    // stop the clock when the whole machine goes away
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useEffect"])(()=>()=>rt.pause(), [
        rt
    ]);
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(RuntimeCtx.Provider, {
        value: rt,
        children: children
    }, void 0, false, {
        fileName: "[project]/src/shape-computer/useRuntime.tsx",
        lineNumber: 24,
        columnNumber: 10
    }, this);
}
function useRuntime() {
    const rt = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useContext"])(RuntimeCtx);
    if (!rt) throw new Error("useRuntime: no RuntimeProvider above this view");
    const snap = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useSyncExternalStore"])(rt.subscribe, rt.getSnapshot, rt.getSnapshot);
    return {
        rt,
        snap
    };
}
}),
"[project]/src/shape-computer/Machine.tsx [app-ssr] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "Machine",
    ()=>Machine
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/ssr/react-jsx-dev-runtime.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/ssr/react.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/shape-computer/evaluator.ts [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$isa$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/shape-computer/isa.ts [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$NodeSvg$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/shape-computer/NodeSvg.tsx [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$EditNode$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/shape-computer/EditNode.tsx [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$ChipEditor$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/shape-computer/ChipEditor.tsx [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$components$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/shape-computer/components.ts [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$scs$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/shape-computer/scs.ts [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$apps$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/shape-computer/apps.ts [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$store$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/shape-computer/store.ts [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$useRuntime$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/shape-computer/useRuntime.tsx [app-ssr] (ecmascript)");
"use client";
;
;
;
;
;
;
;
;
;
;
;
;
// §18 continuous-execution speeds (ms per tick). 0 = MAX: each scheduling
// cycle runs as many ticks as fit in the runtime's work budget, then
// yields the event loop — continuous, non-blocking.
const SPEEDS = [
    {
        label: "×1",
        ms: 200,
        title: "200 ms per tick"
    },
    {
        label: "×4",
        ms: 50,
        title: "50 ms per tick"
    },
    {
        label: "×12",
        ms: 16,
        title: "16 ms per tick (~60 fps)"
    },
    {
        label: "MAX",
        ms: 0,
        title: "as fast as the budget allows"
    }
];
// The instruction set (§20), grouped by role — mirrors isa.ts, the
// single source of truth. Sources → state → compute → control →
// input → output → devices.
const PAL = [
    // values: constants of every type (list is a type, not a node kind)
    {
        kind: "value",
        label: "INT",
        glyph: "○",
        val: {
            valueType: "int",
            value: 5
        },
        group: "VALUES"
    },
    {
        kind: "value",
        label: "NUM",
        glyph: "○",
        val: {
            valueType: "number",
            value: 3.14
        },
        group: "VALUES"
    },
    {
        kind: "value",
        label: "STR",
        glyph: "○",
        val: {
            valueType: "string",
            value: "x"
        },
        group: "VALUES"
    },
    {
        kind: "value",
        label: "LIST",
        glyph: "○",
        val: {
            valueType: "list",
            items: [
                {
                    valueType: "int",
                    value: 1
                },
                {
                    valueType: "int",
                    value: 2
                },
                {
                    valueType: "int",
                    value: 3
                }
            ]
        },
        group: "VALUES"
    },
    // state: ONE address space — names (read/write) and computed addresses
    // (load/store: int → cell, string → variable)
    {
        kind: "read",
        label: "READ",
        glyph: "◍",
        name: "x",
        group: "STATE"
    },
    {
        kind: "write",
        label: "WRITE",
        glyph: "▣",
        name: "x",
        group: "STATE"
    },
    {
        kind: "load",
        label: "LOAD",
        glyph: "▤",
        group: "STATE"
    },
    {
        kind: "store",
        label: "STORE",
        glyph: "▥",
        group: "STATE"
    },
    // compute: the ALU + the value mux
    {
        kind: "operator",
        label: "ADD",
        glyph: "□",
        op: "add",
        group: "COMPUTE"
    },
    {
        kind: "operator",
        label: "SUB",
        glyph: "□",
        op: "sub",
        group: "COMPUTE"
    },
    {
        kind: "operator",
        label: "MUL",
        glyph: "⬟",
        op: "multiply",
        group: "COMPUTE"
    },
    {
        kind: "operator",
        label: "DIV",
        glyph: "★",
        op: "divide",
        group: "COMPUTE"
    },
    {
        kind: "operator",
        label: "LT",
        glyph: "△",
        op: "lt",
        group: "COMPUTE"
    },
    {
        kind: "operator",
        label: "GT",
        glyph: "△",
        op: "gt",
        group: "COMPUTE"
    },
    {
        kind: "operator",
        label: "EQ",
        glyph: "△",
        op: "eq",
        group: "COMPUTE"
    },
    {
        kind: "operator",
        label: "NEQ",
        glyph: "△",
        op: "neq",
        group: "COMPUTE"
    },
    {
        kind: "if",
        label: "IF",
        glyph: "◇",
        group: "COMPUTE"
    },
    // logic: real 1-bit Boolean parts (ISA v3) — truth tables, not arithmetic
    {
        kind: "gate",
        label: "AND",
        glyph: "∧",
        op: "and",
        group: "LOGIC"
    },
    {
        kind: "gate",
        label: "OR",
        glyph: "∨",
        op: "or",
        group: "LOGIC"
    },
    {
        kind: "gate",
        label: "NOT",
        glyph: "¬",
        op: "not",
        group: "LOGIC"
    },
    {
        kind: "gate",
        label: "XOR",
        glyph: "⊕",
        op: "xor",
        group: "LOGIC"
    },
    {
        kind: "gate",
        label: "NAND",
        glyph: "⊼",
        op: "nand",
        group: "LOGIC"
    },
    {
        kind: "gate",
        label: "NOR",
        glyph: "⊽",
        op: "nor",
        group: "LOGIC"
    },
    {
        kind: "gate",
        label: "XNOR",
        glyph: "⊙",
        op: "xnor",
        group: "LOGIC"
    },
    // stateful logic: state updates commit at the tick boundary — a part's
    // Q reads its tick-start state, so clocked feedback is legal circuitry
    {
        kind: "dff",
        label: "DFF",
        glyph: "◷",
        group: "LOGIC"
    },
    {
        kind: "reg",
        label: "REG8",
        glyph: "▥",
        width: 8,
        group: "LOGIC"
    },
    {
        kind: "mux",
        label: "MUX",
        glyph: "≻",
        group: "LOGIC"
    },
    {
        kind: "demux",
        label: "DEMUX",
        glyph: "≺",
        group: "LOGIC"
    },
    // control: regions + the program counter
    {
        kind: "label",
        label: "LABEL",
        glyph: "⚑",
        name: "START",
        group: "CONTROL"
    },
    {
        kind: "jump",
        label: "JUMP",
        glyph: "↪",
        group: "CONTROL"
    },
    {
        kind: "jumpif",
        label: "JUMPIF",
        glyph: "⇄",
        group: "CONTROL"
    },
    // input: THE hardware input node — "DEV:CHANNEL" (KEY, KEYEV, MOUSE, TIME)
    {
        kind: "in",
        label: "IN",
        glyph: "◉",
        name: "KEY:RIGHT",
        group: "INPUT"
    },
    // output: console, registers, plotter
    {
        kind: "print",
        label: "PRINT",
        glyph: "⬢",
        group: "OUTPUT"
    },
    {
        kind: "display",
        label: "DISP",
        glyph: "▭",
        name: "out",
        group: "OUTPUT"
    },
    {
        kind: "xy",
        label: "XY",
        glyph: "▣",
        group: "OUTPUT"
    },
    // virtual display commands (§14) — the VM's display interface
    {
        kind: "gfx",
        label: "CLS",
        glyph: "▦",
        op: "cls",
        group: "SCREEN"
    },
    {
        kind: "gfx",
        label: "PEN",
        glyph: "◧",
        op: "pen",
        group: "SCREEN"
    },
    {
        kind: "gfx",
        label: "PX",
        glyph: "▪",
        op: "px",
        group: "SCREEN"
    },
    {
        kind: "gfx",
        label: "RECT",
        glyph: "▬",
        op: "rect",
        group: "SCREEN"
    },
    {
        kind: "gfx",
        label: "LINE",
        glyph: "╱",
        op: "line",
        group: "SCREEN"
    },
    {
        kind: "gfx",
        label: "CIRC",
        glyph: "◯",
        op: "circle",
        group: "SCREEN"
    },
    {
        kind: "gfx",
        label: "TEXT",
        glyph: "▉",
        op: "text",
        group: "SCREEN"
    },
    // virtual filesystem ops (§17) — the VM's disk interface
    {
        kind: "file",
        label: "FREAD",
        glyph: "◪",
        op: "read",
        group: "DISK"
    },
    {
        kind: "file",
        label: "FWRITE",
        glyph: "▩",
        op: "write",
        group: "DISK"
    },
    {
        kind: "file",
        label: "FDEL",
        glyph: "⊟",
        op: "delete",
        group: "DISK"
    },
    {
        kind: "file",
        label: "FREN",
        glyph: "⇉",
        op: "rename",
        group: "DISK"
    },
    {
        kind: "file",
        label: "FMKDIR",
        glyph: "◫",
        op: "mkdir",
        group: "DISK"
    },
    {
        kind: "file",
        label: "FLIST",
        glyph: "☰",
        op: "list",
        group: "DISK"
    },
    {
        kind: "file",
        label: "FEXISTS",
        glyph: "◌",
        op: "exists",
        group: "DISK"
    },
    // typed buses (ISA v3): one connection carries a whole multi-bit word;
    // split/join/slice are the explicit breakout, merger and tap parts
    {
        kind: "split",
        label: "SPLIT8",
        glyph: "⋔",
        width: 8,
        group: "BUS"
    },
    {
        kind: "split",
        label: "SPLIT16",
        glyph: "⋔",
        width: 16,
        group: "BUS"
    },
    {
        kind: "join",
        label: "JOIN",
        glyph: "⨝",
        group: "BUS"
    },
    {
        kind: "slice",
        label: "BIT0",
        glyph: "⌷",
        width: 1,
        index: 0,
        group: "BUS"
    },
    {
        kind: "slice",
        label: "NIB HI",
        glyph: "⌷",
        width: 4,
        index: 4,
        group: "BUS"
    },
    {
        kind: "slice",
        label: "NIB LO",
        glyph: "⌷",
        width: 4,
        index: 0,
        group: "BUS"
    },
    // chips (ISA v3): reusable components + their boundary legs
    {
        kind: "pin",
        label: "PIN.IN",
        glyph: "⊣",
        dir: "in",
        name: "IN",
        group: "CHIPS"
    },
    {
        kind: "pin",
        label: "PIN.OUT",
        glyph: "⊢",
        dir: "out",
        name: "OUT",
        group: "CHIPS"
    }
];
// palette sections in order (the sidebar renders one header per group)
const PAL_GROUPS = [
    "VALUES",
    "STATE",
    "COMPUTE",
    "LOGIC",
    "CONTROL",
    "INPUT",
    "OUTPUT",
    "SCREEN",
    "DISK",
    "BUS",
    "CHIPS"
];
function opLabel(op) {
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
function busStroke(w) {
    if (w === undefined) return 1.25;
    return Math.min(9, 1.5 + w * 0.24);
}
// The chip symbol: definitions from the current program appear as
// placeable palette entries next to PIN.IN/PIN.OUT.
function chipPalEntries(defs) {
    return (defs ?? []).map((d)=>({
            kind: "comp",
            label: d.name.toUpperCase().slice(0, 10),
            glyph: "▩",
            ref: d.id,
            group: "CHIPS"
        }));
}
// default shown for unset variables (matches the runtime's readVar default)
const ZERO_VALUE = {
    valueType: "int",
    value: 0
};
function Machine({ active }) {
    const [prog, setProg] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])({
        nodes: [],
        conns: []
    });
    const [sel, setSel] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(null);
    const [editId, setEditId] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(null);
    const [activeNodes, setActiveNodes] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(new Set());
    const [activeConns, setActiveConns] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(new Set());
    const [produced, setProduced] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])({});
    const [outs, setOuts] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])([]);
    const [errs, setErrs] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])([]);
    const [running, setRunning] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(false);
    // §22 debug mode: RUN is now an animated, pausable, non-destructive
    // execution path — distinct from LOOP (the high-speed non-animated
    // continuous clock). While `debugging` is true, a setTimeout chain
    // steps the runtime one tick at a time and animates each tick's events
    // (nodes/conns lighting up, produced values appearing) at a slow,
    // inspectable cadence. Pause stops the chain but keeps every bit of
    // machine state; resume picks up exactly where it left off; RESET
    // (or CLR) is the only thing that wipes state. A finite flow program
    // auto-pauses when it halts (pc === null), so it plays once and stops.
    const [debugging, setDebugging] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(false);
    const [dragConn, setDragConn] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(null);
    const [highlightPort, setHighlightPort] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(null);
    // continuous-execution speed (§18): ms per tick; 0 = MAX (budget-batched)
    const [speed, setSpeed] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(200);
    const [view, setView] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])({
        x: 0,
        y: 0,
        zoom: 1
    });
    const viewRef = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useRef"])(view);
    viewRef.current = view;
    // §21 — the native file world. `file` tracks where the program on the
    // canvas came from: "new" (unsaved), "builtin" (library app, read-only —
    // saving one goes through SAVE AS), "user" (in MY PROGRAMS, id set) or
    // "file" (opened from disk, not in local storage). The library panel
    // lazily loads the manifest (public/pol/manifest.json) and the saved
    // programs (IndexedDB) on first open.
    const [file, setFile] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])({
        source: "new",
        name: "UNTITLED",
        desc: ""
    });
    // §21 the library root: public/pol/manifest.json (renamed from public/scs/ —
    // the file extension is .pol, the on-disk directory mirrors it).
    const [libOpen, setLibOpen] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(false);
    const [manifest, setManifest] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(null);
    const [libErr, setLibErr] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(null);
    const [saved, setSaved] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(null);
    const [saveAsOpen, setSaveAsOpen] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(false);
    const [saveAsName, setSaveAsName] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])("");
    const fileInputRef = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useRef"])(null);
    // chips (ISA v3): shift-click builds a selection for encapsulation;
    // chipOpen = the component definition currently being inspected/edited
    const [multi, setMulti] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(new Set());
    const [chipOpen, setChipOpen] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(null);
    const [chipDialog, setChipDialog] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(false);
    const [chipName, setChipName] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])("");
    const timer = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useRef"])(null);
    const svgRef = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useRef"])(null);
    // execution engine — commands go to `rt`, observation comes from `snap`;
    // this component never touches the runtime's internal execution state
    const { rt, snap } = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$useRuntime$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useRuntime"])();
    // derived once here (before the handler/effect block) so every closure and
    // useEffect dependency below sees an initialized value — `looping` is read
    // by the RUN/STEP/LOOP handlers and the editor-shortcut effect deps.
    const looping = snap.status === "running";
    // tick index whose result was last mirrored into presentation state
    const loopAppliedTick = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useRef"])(null);
    const addNode = (p, x, y)=>{
        const n = {
            id: (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["uid"])("n"),
            kind: p.kind,
            x,
            y,
            value: p.val,
            op: p.op,
            name: p.name
        };
        if (p.width !== undefined) n.width = p.width;
        if (p.index !== undefined) n.index = p.index;
        if (p.dir) n.dir = p.dir;
        if (p.ref) n.ref = p.ref;
        if (p.kind === "label" && n.name) {
            // label names must be unique — auto-number instead of colliding
            const names = new Set(prog.nodes.filter((q)=>q.kind === "label").map((q)=>q.name ?? ""));
            if (names.has(n.name)) {
                let i = 2;
                while(names.has(`${n.name}${i}`))i++;
                n.name = `${n.name}${i}`;
            }
        }
        setProg((s)=>({
                ...s,
                nodes: [
                    ...s.nodes,
                    n
                ]
            }));
        setSel(n.id);
    };
    const moveNode = (id, x, y)=>setProg((s)=>({
                ...s,
                nodes: s.nodes.map((n)=>n.id === id ? {
                        ...n,
                        x,
                        y
                    } : n)
            }));
    const delNode = (id)=>setProg((s)=>({
                nodes: s.nodes.filter((n)=>n.id !== id),
                conns: s.conns.filter((c)=>c.from !== id && c.to !== id),
                // keep every chip definition: deleting an instance must not
                // invalidate the other instances (or the palette)
                components: s.components
            }));
    const delConn = (id)=>setProg((s)=>({
                ...s,
                conns: s.conns.filter((c)=>c.id !== id)
            }));
    const link = (from, to, portArg, fromPort)=>setProg((s)=>{
            const filtered = s.conns.filter((c)=>c.to === to ? portArg ? c.port !== portArg : false : true);
            if (filtered.some((c)=>c.from === from && c.to === to && c.port === portArg && c.fromPort === fromPort)) return s;
            const c = {
                id: (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["uid"])("c"),
                from,
                to,
                port: portArg,
                fromPort
            };
            return {
                ...s,
                conns: [
                    ...filtered,
                    c
                ]
            };
        });
    const clear = ()=>{
        if (!prog.nodes.length) return;
        if (!confirm("CLEAR machine?")) return;
        stopAnim();
        rt.pause();
        rt.reset();
        setProg({
            nodes: [],
            conns: []
        });
        setOuts([]);
        setErrs([]);
        setActiveNodes(new Set());
        setActiveConns(new Set());
        setProduced({});
        setSel(null);
        setView({
            x: 0,
            y: 0,
            zoom: 1
        });
        setFile({
            source: "new",
            name: "UNTITLED",
            desc: ""
        });
    };
    // §21: load a decoded program onto the canvas. Node ids, positions and
    // connections are kept EXACTLY as stored (no re-iding) — save/reopen
    // round trips are lossless and everything stays inspectable/editable.
    const loadProgram = (program)=>{
        stopAnim();
        rt.pause();
        rt.reset();
        // components travel with the program: a canvas full of chip
        // instances is useless without the definitions they refer to
        setProg({
            nodes: program.nodes,
            conns: program.conns,
            components: program.components
        });
        setOuts([]);
        setErrs([]);
        setActiveNodes(new Set());
        setActiveConns(new Set());
        setProduced({});
        setSel(null);
        setView({
            x: 0,
            y: 0,
            zoom: 1
        });
    };
    const reportErr = (e)=>setErrs([
            e instanceof Error ? e.message : String(e)
        ]);
    // ---- §21 file operations (serialize / storage / transfer) ----
    // the .pol bytes of the current canvas — SAVE, SAVE AS and EXPORT all
    // serialize the same live program (what you save is what you export)
    const currentBytes = ()=>(0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$scs$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["encode"])(prog, {
            title: file.name,
            desc: file.desc,
            created: file.created ?? Date.now()
        });
    const refreshSaved = async ()=>{
        try {
            setSaved(await (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$store$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["listPrograms"])());
            setLibErr(null);
        } catch (e) {
            setLibErr(e instanceof Error ? e.message : String(e));
        }
    };
    const openLibrary = async ()=>{
        setLibOpen(true);
        if (!manifest) {
            try {
                setManifest(await (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$apps$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["fetchManifest"])());
                setLibErr(null);
            } catch (e) {
                setLibErr(e instanceof Error ? e.message : String(e));
            }
        }
        void refreshSaved();
    };
    // select a built-in app: fetch its .pol, decode, load, mark read-only
    const openApp = async (a)=>{
        try {
            const f = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$apps$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["fetchApp"])(a);
            loadProgram(f.program);
            setFile({
                source: "builtin",
                name: f.meta.title || a.name,
                desc: f.meta.desc,
                created: f.meta.created
            });
            setLibOpen(false);
        } catch (e) {
            reportErr(e);
        }
    };
    // reopen one of MY PROGRAMS from IndexedDB
    const openStored = async (s)=>{
        try {
            const f = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$scs$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["decode"])(s.bytes);
            loadProgram(f.program);
            setFile({
                source: "user",
                id: s.id,
                name: s.name,
                desc: f.meta.desc,
                created: f.meta.created
            });
            setLibOpen(false);
        } catch (e) {
            reportErr(new Error(`stored program "${s.name}" failed to decode — ${e instanceof Error ? e.message : String(e)}`));
        }
    };
    // OPEN: import a .pol file from disk into the editor
    const onOpenFile = async (e)=>{
        const input = e.target;
        const f0 = input.files?.[0];
        input.value = ""; // allow opening the same file twice in a row
        if (!f0) return;
        try {
            const f = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$scs$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["decode"])(new Uint8Array(await f0.arrayBuffer()));
            loadProgram(f.program);
            setFile({
                source: "file",
                name: f.meta.title || f0.name.replace(/\.pol$/i, ""),
                desc: f.meta.desc,
                created: f.meta.created
            });
        } catch (err) {
            reportErr(err);
        }
    };
    // SAVE: update the stored record in place; anything else (new, builtin,
    // opened from disk) goes through SAVE AS — built-ins are never written
    const doSave = async ()=>{
        if (file.source === "user" && file.id) {
            try {
                const existing = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$store$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["getProgram"])(file.id);
                if (existing) {
                    await (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$store$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["saveProgram"])(file.name, currentBytes(), existing);
                    await refreshSaved();
                    setErrs([]);
                    return;
                }
            } catch (e) {
                reportErr(e);
                return;
            }
        }
        setSaveAsName(file.name === "UNTITLED" ? "" : file.name);
        setSaveAsOpen(true);
    };
    const doSaveAs = async (name)=>{
        const clean = name.trim();
        if (!clean) return;
        try {
            const rec = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$store$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["saveProgram"])(clean, currentBytes());
            setFile({
                source: "user",
                id: rec.id,
                name: clean,
                desc: file.desc,
                created: rec.createdAt
            });
            await refreshSaved();
            setSaveAsOpen(false);
            setErrs([]);
        } catch (e) {
            reportErr(e);
        }
    };
    // EXPORT: download the current program as a .pol file
    const doExport = ()=>{
        const bytes = currentBytes();
        const url = URL.createObjectURL(new Blob([
            bytes
        ], {
            type: "application/octet-stream"
        }));
        const a = document.createElement("a");
        a.href = url;
        a.download = `${(file.name === "UNTITLED" ? "program" : file.name).replace(/[^\w.-]+/g, "_")}.pol`;
        a.click();
        URL.revokeObjectURL(url);
    };
    const delStored = async (id)=>{
        try {
            await (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$store$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["deleteProgram"])(id);
            await refreshSaved();
        } catch (e) {
            reportErr(e);
        }
    };
    const setValue = (id, v)=>setProg((s)=>({
                ...s,
                nodes: s.nodes.map((n)=>n.id === id ? {
                        ...n,
                        value: v
                    } : n)
            }));
    const setName = (id, name)=>setProg((s)=>({
                ...s,
                nodes: s.nodes.map((n)=>n.id === id ? {
                        ...n,
                        name
                    } : n)
            }));
    // §20: op becomes editable (operator/file/gfx/gate) — a node's op is a
    // config of its KIND, and the modal picks from the isa.ts vocabulary
    const setOp = (id, op)=>setProg((s)=>({
                ...s,
                nodes: s.nodes.map((n)=>n.id === id ? {
                        ...n,
                        op
                    } : n)
            }));
    // ISA v3 configs: declared bus width (reg/split/slice), the tap's bit
    // index (slice), a pin's boundary side (pin)
    const setWidth = (id, width)=>setProg((s)=>({
                ...s,
                nodes: s.nodes.map((n)=>n.id === id ? {
                        ...n,
                        width
                    } : n)
            }));
    const setIndex = (id, index)=>setProg((s)=>({
                ...s,
                nodes: s.nodes.map((n)=>n.id === id ? {
                        ...n,
                        index
                    } : n)
            }));
    const setDir = (id, dir)=>setProg((s)=>({
                ...s,
                nodes: s.nodes.map((n)=>n.id === id ? {
                        ...n,
                        dir
                    } : n)
            }));
    // wire config: declare (or clear) a bus width on a connection. An
    // undeclared key is REMOVED, not undefined-valued (canonical round trips)
    const setConnWidth = (id, width)=>setProg((s)=>({
                ...s,
                conns: s.conns.map((c)=>{
                    if (c.id !== id) return c;
                    if (width === undefined) {
                        const { width: _drop, ...rest } = c;
                        return rest;
                    }
                    return {
                        ...c,
                        width
                    };
                })
            }));
    // §22 debug mode — the animated, pausable execution path. RUN no longer
    // advances a single tick and stops; it toggles a continuous, slow,
    // inspectable animation. Each cycle: step the runtime one tick, then
    // replay that tick's events across a few frames so the graph lights up
    // the way the old single-tick RUN did. The machine is never reset by
    // RUN — pause keeps every variable/display/the screen, and resume (or
    // STEP) continues from the exact same state.
    const DEBUG_FRAME_MS = 180; // per-event animation cadence (legacy RUN pace)
    // Hardware ticks (chips, buses) emit far more events than a scalar
    // program, so a fixed cadence would make one tick take minutes. Target a
    // roughly constant tick playback (~0.9 s) while keeping small ticks at
    // the legacy pace: the machine never feels stuck behind its highlight
    // animation, and STEP stays responsive on large graphs.
    const debugFrameMs = (events)=>Math.max(16, Math.min(DEBUG_FRAME_MS, 900 / Math.max(1, events)));
    const startDebug = ()=>{
        if (timer.current) clearTimeout(timer.current);
        if (snap.status === "running") rt.pause(); // LOOP and debug are mutually exclusive
        // §22 don't clear highlights on RUN/resume — keep the last tick's active
        // nodes/conns lit until the first new tick overwrites them (smooth resume).
        setOuts([]);
        setErrs([]);
        setDebugging(true);
        // the chain: step, then animate this tick's events, then schedule the next
        const cycle = ()=>{
            const r = rt.step();
            // a flow program that has halted produces no events and sets pc=null —
            // stop the chain so a finite program plays once and parks, rather than
            // spinning on empty ticks. (Non-flow programs have no halt; they keep
            // re-evaluating, which is fine — the user can pause.)
            const flow = prog.nodes.some((n)=>n.kind === "label");
            if (flow && rt.getSnapshot().pc === null && r.evs.length === 0 && r.errs.length === 0) {
                setDebugging(false);
                // §22 keep the last working tick's highlights lit on auto-halt —
                // halt is a pause, not a reset.
                return;
            }
            let i = 0;
            const frame = debugFrameMs(r.evs.length);
            const aN = new Set(), aC = new Set();
            const prod = {};
            const playEvents = ()=>{
                if (i >= r.evs.length) {
                    // tick fully replayed — carry its outputs forward and queue the next tick
                    if (r.errs.length) setErrs(r.errs);
                    timer.current = setTimeout(cycle, 60);
                    return;
                }
                const e = r.evs[i++];
                if (e.type === "node") {
                    aN.add(e.id);
                    setActiveNodes(new Set(aN));
                } else if (e.type === "conn") {
                    aC.add(e.id);
                    setActiveConns(new Set(aC));
                } else if (e.type === "jump") {
                    aN.add(e.id);
                    setActiveNodes(new Set(aN));
                } else if (e.type === "produce") {
                    prod[e.id] = e.value;
                    setProduced({
                        ...prod
                    });
                } else if (e.type === "out") setOuts((p)=>[
                        ...p,
                        e.value
                    ]);
                else if (e.type === "err") {
                    setErrs((p)=>[
                            ...p,
                            e.msg
                        ]);
                    if (e.id) setActiveNodes(new Set([
                        e.id
                    ]));
                }
                timer.current = setTimeout(playEvents, frame);
            };
            timer.current = setTimeout(playEvents, 40);
        };
        cycle();
    };
    const stopDebug = ()=>{
        if (timer.current) clearTimeout(timer.current);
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
    const stopAnim = ()=>{
        if (timer.current) clearTimeout(timer.current);
        setDebugging(false);
        setRunning(false);
        setActiveNodes(new Set());
        setActiveConns(new Set());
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
    const stepOnce = ()=>{
        if (timer.current) clearTimeout(timer.current);
        if (snap.status === "running") rt.pause();
        setDebugging(false); // STEP is a one-shot, not the chain
        // §22 don't clear highlights — keep the previous tick's active nodes/conns
        // lit; the new tick's events overwrite them as they animate (and if the
        // new tick is halted/empty, the last working highlights remain).
        // carry produced forward from the last executed tick — never blank it
        const seed = snap.last?.produced ?? {};
        setProduced({
            ...seed
        });
        setOuts([]);
        setErrs([]);
        const r = rt.step();
        let i = 0;
        const frame = debugFrameMs(r.evs.length);
        const aN = new Set(), aC = new Set();
        const prod = {
            ...seed
        };
        const playEvents = ()=>{
            if (i >= r.evs.length) {
                setRunning(false);
                if (r.errs.length) setErrs(r.errs);
                return;
            }
            const e = r.evs[i++];
            if (e.type === "node") {
                aN.add(e.id);
                setActiveNodes(new Set(aN));
            } else if (e.type === "conn") {
                aC.add(e.id);
                setActiveConns(new Set(aC));
            } else if (e.type === "jump") {
                aN.add(e.id);
                setActiveNodes(new Set(aN));
            } else if (e.type === "produce") {
                prod[e.id] = e.value;
                setProduced({
                    ...prod
                });
            } else if (e.type === "out") setOuts((p)=>[
                    ...p,
                    e.value
                ]);
            else if (e.type === "err") {
                setErrs((p)=>[
                        ...p,
                        e.msg
                    ]);
                if (e.id) setActiveNodes(new Set([
                    e.id
                ]));
            }
            timer.current = setTimeout(playEvents, frame);
        };
        setRunning(true);
        timer.current = setTimeout(playEvents, 30);
    };
    // legacy single-tick RUN (Ctrl+Enter) — kept as a one-tick nudge so the
    // editor shortcut still advances exactly one tick when nothing is running.
    const run = ()=>{
        if (!debugging && !looping) stepOnce();
    };
    const startLoop = ()=>{
        stopAnim(); // RUN/STEP and LOOP are mutually exclusive — LOOP takes over
        setActiveNodes(new Set());
        setActiveConns(new Set());
        setOuts([]);
        setErrs([]);
        rt.start(speed);
        // swallow the status-change notification so highlights from a previous
        // RUN don't flash before the clock's first tick lands
        loopAppliedTick.current = rt.getSnapshot().tickCount;
    };
    const stopLoop = ()=>{
        rt.pause();
        // LOOP is live running, not debugging — on pause it does NOT keep the
        // last tick's connections highlighted (unlike debug RUN→PAUSE / STEP).
        // Clear so the canvas goes quiet when LOOP stops.
        setActiveNodes(new Set());
        setActiveConns(new Set());
    };
    // §18 speed control: ms per tick (0 = MAX). Live while LOOP runs; also
    // selects the cadence the next LOOP starts at.
    const changeSpeed = (ms)=>{
        setSpeed(ms);
        if (snap.status === "running") rt.setRate(ms);
    };
    const reset = ()=>{
        stopAnim();
        rt.reset();
        setOuts([]);
        setErrs([]);
        setActiveNodes(new Set());
        setActiveConns(new Set());
        setProduced({});
    };
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useEffect"])(()=>()=>{
            if (timer.current) clearTimeout(timer.current);
        }, []);
    // §22 if LOOP somehow restarts while a debug chain is mid-flight (e.g. the
    // observer effect flips status), drop the chain — LOOP owns the clock then.
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useEffect"])(()=>{
        if (snap.status === "running" && debugging) {
            stopAnim();
        }
    }, [
        snap.status
    ]); // debugging read here is intentional; deps cover the trigger
    // wheel zoom (non-passive listener so preventDefault works)
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useEffect"])(()=>{
        const svg = svgRef.current;
        if (!svg) return;
        const onWheel = (e)=>{
            e.preventDefault();
            const rect = svg.getBoundingClientRect();
            if (!rect) return;
            const mx = e.clientX - rect.left, my = e.clientY - rect.top;
            const v = viewRef.current;
            const cx = (mx - v.x) / v.zoom, cy = (my - v.y) / v.zoom;
            const factor = e.deltaY < 0 ? 1.1 : 1 / 1.1;
            const newZoom = Math.max(0.25, Math.min(4, v.zoom * factor));
            setView({
                zoom: newZoom,
                x: mx - cx * newZoom,
                y: my - cy * newZoom
            });
        };
        svg.addEventListener("wheel", onWheel, {
            passive: false
        });
        return ()=>svg.removeEventListener("wheel", onWheel);
    }, []);
    // keep the runtime's program in sync with the editor: the runtime owns
    // the clock, so edits made while LOOP runs take effect on the next tick
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useEffect"])(()=>{
        rt.load(prog);
    }, [
        rt,
        prog
    ]);
    // observe the runtime: while the clock is running, mirror each tick's
    // result into presentation state. LOOP highlights the working
    // connections/nodes each tick (live feedback, like the original behavior),
    // BUT stopLoop clears them on STOP — LOOP is live running, not debugging,
    // so the highlights do not persist after the clock stops (unlike debug
    // RUN→PAUSE / STEP, which keep the last tick lit).
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useEffect"])(()=>{
        if (snap.status !== "running") {
            loopAppliedTick.current = null;
            return;
        }
        if (loopAppliedTick.current === snap.tickCount) return;
        loopAppliedTick.current = snap.tickCount;
        const r = snap.last;
        const aN = new Set();
        const aC = new Set();
        for (const e of r?.evs ?? []){
            if (e.type === "node" || e.type === "jump") aN.add(e.id);
            if (e.type === "conn") aC.add(e.id);
        }
        setActiveNodes(aN);
        setActiveConns(aC);
        setProduced({
            ...r?.produced ?? {}
        });
        // mirror the tick's printed values (the strip = the most recent
        // executed tick's outputs — same surface the RUN path produces).
        // Without this, print nodes were invisible while LOOP ran.
        setOuts(r?.outs ?? []);
        setErrs(r?.errs ?? []);
    }, [
        snap
    ]);
    // editor keyboard shortcuts — EDITOR-ONLY (§15): the window listeners are
    // attached exactly while this tab is active, and they never route keys
    // into the VM's input hardware. Machine input (full keyboard + mouse) is
    // captured by the COMPUTER console's InputCapture instead, so typing on
    // the PROGRAM tab can only ever hit the editor, and vice versa.
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useEffect"])(()=>{
        if (!active) return; // hidden tab: no editor shortcuts either way
        const onKey = (e)=>{
            const t = e.target;
            const inField = t.tagName === "INPUT" || t.tagName === "TEXTAREA";
            if ((e.key === "Delete" || e.key === "Backspace") && !inField) {
                if (sel) {
                    e.preventDefault();
                    if (prog.nodes.some((n)=>n.id === sel)) delNode(sel);
                    else delConn(sel);
                }
                return;
            }
            if (e.key === "Escape") {
                setSel(null);
                return;
            }
            if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
                e.preventDefault();
                run();
                return;
            }
        };
        window.addEventListener("keydown", onKey);
        return ()=>{
            window.removeEventListener("keydown", onKey);
        };
    }, [
        active,
        sel,
        prog,
        debugging,
        looping
    ]);
    const toCanvas = (cx, cy)=>{
        const r = svgRef.current?.getBoundingClientRect();
        const v = viewRef.current;
        return {
            x: (cx - (r?.left ?? 0) - v.x) / v.zoom,
            y: (cy - (r?.top ?? 0) - v.y) / v.zoom
        };
    };
    const startNodeDrag = (id, e)=>{
        if (e.button !== 0) return;
        e.stopPropagation();
        if (e.shiftKey) {
            // multi-select for encapsulation (CHIP)
            setMulti((m)=>{
                const next = new Set(m);
                if (next.has(id)) next.delete(id);
                else next.add(id);
                return next;
            });
            return;
        }
        setSel(id);
        const n = nodeById.get(id);
        if (!n) return;
        const p = toCanvas(e.clientX, e.clientY);
        const ox = p.x - n.x, oy = p.y - n.y;
        const move = (ev)=>{
            const cp = toCanvas(ev.clientX, ev.clientY);
            moveNode(id, cp.x - ox, cp.y - oy);
        };
        const up = ()=>{
            window.removeEventListener("mousemove", move);
            window.removeEventListener("mouseup", up);
        };
        window.addEventListener("mousemove", move);
        window.addEventListener("mouseup", up);
    };
    const startConn = (id, e, fromPort)=>{
        if (e.button !== 0) return;
        e.stopPropagation();
        const p = toCanvas(e.clientX, e.clientY);
        setDragConn({
            from: id,
            fromPort,
            x: p.x,
            y: p.y
        });
        const nearRef = {
            id: "",
            port: ""
        };
        const move = (ev)=>{
            const cp = toCanvas(ev.clientX, ev.clientY);
            setDragConn((d)=>d ? {
                    ...d,
                    x: cp.x,
                    y: cp.y
                } : d);
            // nearest-port hit test over the precomputed port list — squared
            // distance, no sqrt, no per-move graph walk (and unlike the old
            // last-match loop it snaps to the CLOSEST port)
            let near = null;
            let best = 24 * 24;
            for (const pp of dropPorts){
                if (pp.id === id) continue;
                const dx = pp.x - cp.x, dy = pp.y - cp.y;
                const d2 = dx * dx + dy * dy;
                if (d2 < best) {
                    best = d2;
                    near = {
                        id: pp.id,
                        port: pp.port
                    };
                }
            }
            if (near) {
                nearRef.id = near.id;
                nearRef.port = near.port;
                setHighlightPort(near);
            } else {
                nearRef.id = "";
                nearRef.port = "";
                setHighlightPort(null);
            }
        };
        const up = ()=>{
            window.removeEventListener("mousemove", move);
            window.removeEventListener("mouseup", up);
            setDragConn(null);
            if (nearRef.id) {
                link(id, nearRef.id, nearRef.port === "in" ? undefined : nearRef.port, fromPort);
            }
            setHighlightPort(null);
        };
        window.addEventListener("mousemove", move);
        window.addEventListener("mouseup", up);
    };
    // background pan: drag on empty canvas pans the view
    const onCanvasMouseDown = (e)=>{
        if (e.button !== 0) return;
        const tgt = e.target;
        if (tgt.tagName !== "svg" && tgt.id !== "mc-bg") return;
        setSel(null);
        let lastX = e.clientX, lastY = e.clientY;
        const move = (ev)=>{
            const dx = ev.clientX - lastX, dy = ev.clientY - lastY;
            lastX = ev.clientX;
            lastY = ev.clientY;
            const v = viewRef.current;
            setView({
                ...v,
                x: v.x + dx,
                y: v.y + dy
            });
        };
        const up = ()=>{
            window.removeEventListener("mousemove", move);
            window.removeEventListener("mouseup", up);
        };
        window.addEventListener("mousemove", move);
        window.addEventListener("mouseup", up);
    };
    const editing = prog.nodes.find((n)=>n.id === editId);
    // a selected CONNECTION opens the wire inspector (width / delete)
    const selConn = sel ? prog.conns.find((c)=>c.id === sel) : null;
    // the palette, plus one placeable entry per component definition
    const pal = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useMemo"])(()=>[
            ...PAL,
            ...chipPalEntries(prog.components)
        ], [
        prog.components
    ]);
    // double-click: a chip instance opens its internal circuitry (that is
    // the point of chips); anything else opens the usual edit modal
    const onNodeEdit = (id)=>{
        const n = nodeById.get(id);
        if (n?.kind === "comp" && n.ref) {
            setChipOpen(n.ref);
            return;
        }
        setEditId(id);
    };
    // the definition currently open in the chip inspector (if any), plus
    // the instance whose live values we mirror (the first on canvas)
    const chipDef = (prog.components ?? []).find((d)=>d.id === chipOpen);
    const chipPrefix = chipDef ? (prog.nodes.find((n)=>n.kind === "comp" && n.ref === chipDef.id)?.id ?? "") + "§" : undefined;
    // a chip edit lands in the definition AND propagates to every instance:
    // pin renames are carried onto each instance's wires so nothing dangles
    const updateDef = (next)=>{
        setProg((s)=>{
            const prev = (s.components ?? []).find((d)=>d.id === next.id);
            if (!prev) return s;
            // pins removed or flipped cannot keep their outside wires: a wire to
            // a pin that no longer exists would dangle, so it is pruned (the
            // definition edit is the authoritative side of the boundary)
            const gone = prev.nodes.filter((o)=>o.kind === "pin" && !next.nodes.some((m)=>m.id === o.id && m.kind === "pin"));
            const flipped = next.nodes.filter((m)=>{
                if (m.kind !== "pin") return false;
                const o = prev.nodes.find((x)=>x.id === m.id);
                return !!o && o.kind === "pin" && o.dir !== m.dir;
            });
            const stale = [
                ...gone,
                ...flipped
            ];
            const renames = new Map();
            for (const m of next.nodes){
                if (m.kind !== "pin") continue;
                const old = prev.nodes.find((o)=>o.id === m.id);
                if (old && (old.name ?? "") !== (m.name ?? "")) renames.set(old.name ?? "", m.name ?? "");
            }
            const instances = new Set(s.nodes.filter((n)=>n.kind === "comp" && n.ref === next.id).map((n)=>n.id));
            const conns = s.conns.filter((c)=>{
                if (!instances.has(c.to) && !instances.has(c.from)) return true;
                for (const pin of stale){
                    if (pin.dir === "in" && instances.has(c.to) && c.port === (pin.name ?? "")) return false;
                    if (pin.dir === "out" && instances.has(c.from) && (c.fromPort ?? "out") === (pin.name ?? "")) return false;
                }
                return true;
            }).map((c)=>{
                if (instances.has(c.to) && renames.has(c.port ?? "")) return {
                    ...c,
                    port: renames.get(c.port ?? "")
                };
                if (instances.has(c.from) && renames.has(c.fromPort ?? "")) return {
                    ...c,
                    fromPort: renames.get(c.fromPort ?? "")
                };
                return c;
            });
            return {
                ...s,
                components: (s.components ?? []).map((d)=>d.id === next.id ? next : d),
                conns
            };
        });
    };
    // discard a definition and every placed instance of it. A chip that is
    // itself used inside another definition cannot be discarded (that would
    // leave a dangling reference) — remove it from the outer chip first.
    const deleteDef = (id)=>{
        const def = (prog.components ?? []).find((d)=>d.id === id);
        if (!def) return;
        const users = (prog.components ?? []).filter((d)=>d.id !== id && d.nodes.some((n)=>n.kind === "comp" && n.ref === id));
        if (users.length) {
            setErrs([
                `ERROR: CHIP - "${def.name}" is used inside ${users.map((d)=>`"${d.name}"`).join(", ")} (remove it there first)`
            ]);
            return;
        }
        if (!confirm(`Discard chip "${def.name}" and every placed instance?`)) return;
        setProg((s)=>{
            const inst = new Set(s.nodes.filter((n)=>n.kind === "comp" && n.ref === id).map((n)=>n.id));
            return {
                ...s,
                nodes: s.nodes.filter((n)=>!inst.has(n.id)),
                conns: s.conns.filter((c)=>!inst.has(c.from) && !inst.has(c.to)),
                components: (s.components ?? []).filter((d)=>d.id !== id)
            };
        });
        setChipOpen(null);
        setErrs([]);
    };
    // encapsulate the current selection (shift-click multi-select, or the
    // single selected node) into a reusable chip + one placed instance
    const doEncapsulate = ()=>{
        const ids = multi.size ? multi : sel && prog.nodes.some((n)=>n.id === sel) ? new Set([
            sel
        ]) : new Set();
        const r = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$components$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["encapsulate"])(prog, ids, chipName.trim() || "CHIP");
        if ("error" in r) {
            setErrs([
                r.error
            ]);
            return;
        }
        setProg(r.program);
        setSel(r.instanceId);
        setMulti(new Set());
        setChipDialog(false);
        setChipOpen(r.def.id);
        setErrs([]);
    };
    // ---- derived graph data (large-graph rendering) ----
    // Computed once per program change — never re-derived during pan,
    // zoom, selection or highlight updates. The naive version looked up
    // both endpoints of EVERY connection with nodes.find() on every render
    // (O(N·C) per frame) and re-walked all nodes × ports on every mouse
    // move of a wire drag.
    const nodeById = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useMemo"])(()=>new Map(prog.nodes.map((n)=>[
                n.id,
                n
            ])), [
        prog.nodes
    ]);
    // port position on ANY node — isa.ts geometry, plus chip instances
    // whose pin geometry comes from their component definition's leg nodes
    const portOn = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useMemo"])(()=>{
        const defs = new Map((prog.components ?? []).map((d)=>[
                d.id,
                d
            ]));
        return (node, portName)=>{
            if (node.kind === "comp") {
                const def = defs.get(node.ref ?? "");
                const ins = (def?.nodes ?? []).filter((m)=>m.kind === "pin" && m.dir === "in");
                const outs = (def?.nodes ?? []).filter((m)=>m.kind === "pin" && m.dir === "out");
                const isIn = ins.some((m)=>(m.name ?? "") === portName);
                const list = isIn ? ins : outs;
                const i = list.findIndex((m)=>(m.name ?? "") === portName);
                return {
                    x: node.x + (isIn ? -54 : 54),
                    y: node.y + (i - (list.length - 1) / 2) * 22
                };
            }
            return (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["port"])(node, portName);
        };
    }, [
        prog.components
    ]);
    const connGeo = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useMemo"])(()=>prog.conns.map((c)=>{
            const f = nodeById.get(c.from);
            const t = nodeById.get(c.to);
            if (!f || !t) return null;
            const a = portOn(f, c.fromPort ?? "out"), b = portOn(t, c.port ?? "in");
            return {
                c,
                d: (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["path"])(a, b),
                mid: (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["pathMid"])(a, b)
            };
        }).filter((x)=>x !== null), [
        prog.conns,
        nodeById,
        portOn
    ]);
    // every droppable input port, precomputed for wire-drag hit testing
    // (the drag handler reads the snapshot taken when the drag started —
    // wire dragging never moves nodes, so it cannot go stale)
    const dropPorts = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useMemo"])(()=>{
        const list = [];
        for (const n of prog.nodes){
            if (n.kind === "comp") {
                const def = (prog.components ?? []).find((d)=>d.id === n.ref);
                const ins = (def?.nodes ?? []).filter((m)=>m.kind === "pin" && m.dir === "in");
                ins.forEach((m, i)=>{
                    list.push({
                        id: n.id,
                        port: m.name ?? "",
                        x: n.x - 54,
                        y: n.y + (i - (ins.length - 1) / 2) * 22
                    });
                });
                continue;
            }
            for (const pp of (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$NodeSvg$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["inputPorts"])(n))list.push({
                id: n.id,
                port: pp.port,
                x: pp.x,
                y: pp.y
            });
        }
        return list;
    }, [
        prog.nodes,
        prog.components
    ]);
    const stateSnap = snap.vars;
    const memSnap = Object.entries(snap.mem).map(([k, v])=>({
            addr: Number(k),
            value: v
        })).sort((a, b)=>a.addr - b.addr);
    const displaySnap = Object.entries(snap.displays).map(([name, value])=>({
            name,
            value
        }));
    const xyPos = snap.xy;
    const heldKeys = snap.keys;
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
        className: "mc",
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("header", {
                className: "mc-bar",
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                        className: "mc-title",
                        children: "POLIAC"
                    }, void 0, false, {
                        fileName: "[project]/src/shape-computer/Machine.tsx",
                        lineNumber: 913,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                        className: "mc-meta",
                        children: "v0.2 · .pol"
                    }, void 0, false, {
                        fileName: "[project]/src/shape-computer/Machine.tsx",
                        lineNumber: 914,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: "mc-file",
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                className: "mc-btn mc-btn-ghost",
                                onClick: ()=>void openLibrary(),
                                title: "application library + my programs",
                                children: "LIBRARY"
                            }, void 0, false, {
                                fileName: "[project]/src/shape-computer/Machine.tsx",
                                lineNumber: 921,
                                columnNumber: 11
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                className: "mc-btn mc-btn-ghost",
                                onClick: ()=>fileInputRef.current?.click(),
                                title: "open a .pol file from disk",
                                children: "OPEN"
                            }, void 0, false, {
                                fileName: "[project]/src/shape-computer/Machine.tsx",
                                lineNumber: 922,
                                columnNumber: 11
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                className: "mc-btn mc-btn-ghost",
                                onClick: ()=>void doSave(),
                                title: file.source === "user" ? `update "${file.name}" in MY PROGRAMS` : "save to MY PROGRAMS (will ask for a name)",
                                children: "SAVE"
                            }, void 0, false, {
                                fileName: "[project]/src/shape-computer/Machine.tsx",
                                lineNumber: 923,
                                columnNumber: 11
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                className: "mc-btn mc-btn-ghost",
                                onClick: ()=>{
                                    setSaveAsName(file.name === "UNTITLED" ? "" : file.name);
                                    setSaveAsOpen(true);
                                },
                                title: "save under a new name in MY PROGRAMS",
                                children: "SAVE AS"
                            }, void 0, false, {
                                fileName: "[project]/src/shape-computer/Machine.tsx",
                                lineNumber: 924,
                                columnNumber: 11
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                className: "mc-btn mc-btn-ghost",
                                onClick: doExport,
                                title: "export the current program as a .pol file",
                                children: "EXPORT"
                            }, void 0, false, {
                                fileName: "[project]/src/shape-computer/Machine.tsx",
                                lineNumber: 925,
                                columnNumber: 11
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                className: "mc-file-name",
                                title: file.source === "user" ? `${file.name} — saved in MY PROGRAMS` : file.source === "builtin" ? `${file.name} — built-in library program (read-only; SAVE AS keeps your own copy)` : file.source === "file" ? `${file.name} — opened from disk (not in MY PROGRAMS)` : "unsaved program",
                                children: [
                                    file.source === "user" ? "◆" : file.source === "builtin" ? "▣" : file.source === "file" ? "▤" : "○",
                                    " ",
                                    file.name
                                ]
                            }, void 0, true, {
                                fileName: "[project]/src/shape-computer/Machine.tsx",
                                lineNumber: 926,
                                columnNumber: 11
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                                ref: fileInputRef,
                                type: "file",
                                accept: ".pol,application/octet-stream",
                                className: "mc-file-input",
                                onChange: (e)=>void onOpenFile(e)
                            }, void 0, false, {
                                fileName: "[project]/src/shape-computer/Machine.tsx",
                                lineNumber: 932,
                                columnNumber: 11
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/src/shape-computer/Machine.tsx",
                        lineNumber: 920,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: "mc-ctl",
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                className: "mc-btn mc-btn-warn",
                                onClick: clear,
                                disabled: running || debugging || looping,
                                children: "CLR"
                            }, void 0, false, {
                                fileName: "[project]/src/shape-computer/Machine.tsx",
                                lineNumber: 937,
                                columnNumber: 11
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                className: "mc-btn mc-btn-warn",
                                onClick: reset,
                                disabled: running,
                                children: "RESET"
                            }, void 0, false, {
                                fileName: "[project]/src/shape-computer/Machine.tsx",
                                lineNumber: 938,
                                columnNumber: 11
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                className: `mc-btn ${debugging ? "mc-btn-warn" : "mc-btn-ghost"} ${debugging ? "is-on" : ""}`,
                                onClick: ()=>debugging ? stopDebug() : startDebug(),
                                disabled: running || looping,
                                title: debugging ? "pause animated execution (state is kept — resume or STEP continues from here)" : "RUN: animated debug execution — step tick by tick with live highlights; press to pause/resume; never resets",
                                children: running ? "…" : debugging ? "PAUSE" : "RUN"
                            }, void 0, false, {
                                fileName: "[project]/src/shape-computer/Machine.tsx",
                                lineNumber: 945,
                                columnNumber: 11
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                className: "mc-btn mc-btn-ghost",
                                onClick: stepOnce,
                                disabled: running || debugging || looping,
                                title: "STEP: execute exactly one tick and animate it (no reset)",
                                children: "STEP"
                            }, void 0, false, {
                                fileName: "[project]/src/shape-computer/Machine.tsx",
                                lineNumber: 950,
                                columnNumber: 11
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                className: "mc-btn mc-btn-ghost",
                                onClick: ()=>{
                                    setChipName("");
                                    setChipDialog(true);
                                },
                                disabled: running || debugging || multi.size === 0 && !(sel && prog.nodes.some((n)=>n.id === sel)),
                                title: "encapsulate the selected nodes into a reusable chip (shift-click to select multiple)",
                                children: "CHIP"
                            }, void 0, false, {
                                fileName: "[project]/src/shape-computer/Machine.tsx",
                                lineNumber: 954,
                                columnNumber: 11
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                className: "mc-speed",
                                title: "LOOP speed — ms per tick (MAX: budget-batched)",
                                children: SPEEDS.map((s)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                        type: "button",
                                        className: `mc-speed-btn ${speed === s.ms ? "is-on" : ""}`,
                                        style: speed === s.ms ? {
                                            borderColor: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].in,
                                            color: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].in
                                        } : undefined,
                                        onClick: ()=>changeSpeed(s.ms),
                                        title: `${s.title}${looping ? " · live" : ""}`,
                                        children: s.label
                                    }, s.label, false, {
                                        fileName: "[project]/src/shape-computer/Machine.tsx",
                                        lineNumber: 962,
                                        columnNumber: 15
                                    }, this))
                            }, void 0, false, {
                                fileName: "[project]/src/shape-computer/Machine.tsx",
                                lineNumber: 960,
                                columnNumber: 11
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                className: `mc-btn mc-btn-go ${looping ? "is-on" : ""}`,
                                onClick: ()=>looping ? stopLoop() : startLoop(),
                                disabled: running || debugging,
                                children: looping ? "STOP" : "LOOP"
                            }, void 0, false, {
                                fileName: "[project]/src/shape-computer/Machine.tsx",
                                lineNumber: 966,
                                columnNumber: 11
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/src/shape-computer/Machine.tsx",
                        lineNumber: 936,
                        columnNumber: 9
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/src/shape-computer/Machine.tsx",
                lineNumber: 912,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "mc-main",
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("aside", {
                        className: "mc-side",
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                className: "mc-side-hdr",
                                children: "INSTRUCTIONS"
                            }, void 0, false, {
                                fileName: "[project]/src/shape-computer/Machine.tsx",
                                lineNumber: 972,
                                columnNumber: 11
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                className: "mc-inst-scroll",
                                children: PAL_GROUPS.map((g)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                        className: "mc-inst-group",
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                className: "mc-inst-group-hdr",
                                                children: g
                                            }, void 0, false, {
                                                fileName: "[project]/src/shape-computer/Machine.tsx",
                                                lineNumber: 978,
                                                columnNumber: 17
                                            }, this),
                                            pal.filter((p)=>p.group === g).map((p)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                                    className: "mc-inst",
                                                    draggable: true,
                                                    onDragStart: (e)=>{
                                                        e.dataTransfer.setData("mc", JSON.stringify(p));
                                                        e.dataTransfer.effectAllowed = "copy";
                                                    },
                                                    onDoubleClick: ()=>addNode(p, 280, 240),
                                                    title: p.label,
                                                    children: [
                                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                            className: "mc-inst-glyph",
                                                            children: p.glyph
                                                        }, void 0, false, {
                                                            fileName: "[project]/src/shape-computer/Machine.tsx",
                                                            lineNumber: 988,
                                                            columnNumber: 21
                                                        }, this),
                                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                            className: "mc-inst-label",
                                                            children: p.label
                                                        }, void 0, false, {
                                                            fileName: "[project]/src/shape-computer/Machine.tsx",
                                                            lineNumber: 989,
                                                            columnNumber: 21
                                                        }, this)
                                                    ]
                                                }, p.label, true, {
                                                    fileName: "[project]/src/shape-computer/Machine.tsx",
                                                    lineNumber: 980,
                                                    columnNumber: 19
                                                }, this))
                                        ]
                                    }, g, true, {
                                        fileName: "[project]/src/shape-computer/Machine.tsx",
                                        lineNumber: 977,
                                        columnNumber: 15
                                    }, this))
                            }, void 0, false, {
                                fileName: "[project]/src/shape-computer/Machine.tsx",
                                lineNumber: 975,
                                columnNumber: 11
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                className: "mc-side-foot",
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                        className: "mc-leg",
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("i", {
                                                style: {
                                                    background: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].int
                                                }
                                            }, void 0, false, {
                                                fileName: "[project]/src/shape-computer/Machine.tsx",
                                                lineNumber: 996,
                                                columnNumber: 37
                                            }, this),
                                            " INT"
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/src/shape-computer/Machine.tsx",
                                        lineNumber: 996,
                                        columnNumber: 13
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                        className: "mc-leg",
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("i", {
                                                style: {
                                                    background: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].number
                                                }
                                            }, void 0, false, {
                                                fileName: "[project]/src/shape-computer/Machine.tsx",
                                                lineNumber: 997,
                                                columnNumber: 37
                                            }, this),
                                            " NUM"
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/src/shape-computer/Machine.tsx",
                                        lineNumber: 997,
                                        columnNumber: 13
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                        className: "mc-leg",
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("i", {
                                                style: {
                                                    background: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].string
                                                }
                                            }, void 0, false, {
                                                fileName: "[project]/src/shape-computer/Machine.tsx",
                                                lineNumber: 998,
                                                columnNumber: 37
                                            }, this),
                                            " STR"
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/src/shape-computer/Machine.tsx",
                                        lineNumber: 998,
                                        columnNumber: 13
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                        className: "mc-leg",
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("i", {
                                                style: {
                                                    background: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].list
                                                }
                                            }, void 0, false, {
                                                fileName: "[project]/src/shape-computer/Machine.tsx",
                                                lineNumber: 999,
                                                columnNumber: 37
                                            }, this),
                                            " LIST"
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/src/shape-computer/Machine.tsx",
                                        lineNumber: 999,
                                        columnNumber: 13
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                        className: "mc-leg",
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("i", {
                                                style: {
                                                    background: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].read
                                                }
                                            }, void 0, false, {
                                                fileName: "[project]/src/shape-computer/Machine.tsx",
                                                lineNumber: 1000,
                                                columnNumber: 37
                                            }, this),
                                            " READ"
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/src/shape-computer/Machine.tsx",
                                        lineNumber: 1000,
                                        columnNumber: 13
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                        className: "mc-leg",
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("i", {
                                                style: {
                                                    background: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].write
                                                }
                                            }, void 0, false, {
                                                fileName: "[project]/src/shape-computer/Machine.tsx",
                                                lineNumber: 1001,
                                                columnNumber: 37
                                            }, this),
                                            " WRITE"
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/src/shape-computer/Machine.tsx",
                                        lineNumber: 1001,
                                        columnNumber: 13
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                        className: "mc-leg",
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("i", {
                                                style: {
                                                    background: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].load
                                                }
                                            }, void 0, false, {
                                                fileName: "[project]/src/shape-computer/Machine.tsx",
                                                lineNumber: 1002,
                                                columnNumber: 37
                                            }, this),
                                            " LOAD"
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/src/shape-computer/Machine.tsx",
                                        lineNumber: 1002,
                                        columnNumber: 13
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                        className: "mc-leg",
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("i", {
                                                style: {
                                                    background: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].store
                                                }
                                            }, void 0, false, {
                                                fileName: "[project]/src/shape-computer/Machine.tsx",
                                                lineNumber: 1003,
                                                columnNumber: 37
                                            }, this),
                                            " STORE"
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/src/shape-computer/Machine.tsx",
                                        lineNumber: 1003,
                                        columnNumber: 13
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                        className: "mc-leg",
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("i", {
                                                style: {
                                                    background: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].in
                                                }
                                            }, void 0, false, {
                                                fileName: "[project]/src/shape-computer/Machine.tsx",
                                                lineNumber: 1004,
                                                columnNumber: 37
                                            }, this),
                                            " IN"
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/src/shape-computer/Machine.tsx",
                                        lineNumber: 1004,
                                        columnNumber: 13
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                        className: "mc-leg",
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("i", {
                                                style: {
                                                    background: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].file
                                                }
                                            }, void 0, false, {
                                                fileName: "[project]/src/shape-computer/Machine.tsx",
                                                lineNumber: 1005,
                                                columnNumber: 37
                                            }, this),
                                            " FILE"
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/src/shape-computer/Machine.tsx",
                                        lineNumber: 1005,
                                        columnNumber: 13
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                        className: "mc-leg",
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("i", {
                                                style: {
                                                    background: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].if
                                                }
                                            }, void 0, false, {
                                                fileName: "[project]/src/shape-computer/Machine.tsx",
                                                lineNumber: 1006,
                                                columnNumber: 37
                                            }, this),
                                            " IF"
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/src/shape-computer/Machine.tsx",
                                        lineNumber: 1006,
                                        columnNumber: 13
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                        className: "mc-leg",
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("i", {
                                                style: {
                                                    background: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].label
                                                }
                                            }, void 0, false, {
                                                fileName: "[project]/src/shape-computer/Machine.tsx",
                                                lineNumber: 1007,
                                                columnNumber: 37
                                            }, this),
                                            " LABEL"
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/src/shape-computer/Machine.tsx",
                                        lineNumber: 1007,
                                        columnNumber: 13
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                        className: "mc-leg",
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("i", {
                                                style: {
                                                    background: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].jump
                                                }
                                            }, void 0, false, {
                                                fileName: "[project]/src/shape-computer/Machine.tsx",
                                                lineNumber: 1008,
                                                columnNumber: 37
                                            }, this),
                                            " JUMP"
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/src/shape-computer/Machine.tsx",
                                        lineNumber: 1008,
                                        columnNumber: 13
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                        className: "mc-leg",
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("i", {
                                                style: {
                                                    background: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].jumpif
                                                }
                                            }, void 0, false, {
                                                fileName: "[project]/src/shape-computer/Machine.tsx",
                                                lineNumber: 1009,
                                                columnNumber: 37
                                            }, this),
                                            " JUMPIF"
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/src/shape-computer/Machine.tsx",
                                        lineNumber: 1009,
                                        columnNumber: 13
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                        className: "mc-leg",
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("i", {
                                                style: {
                                                    background: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].display
                                                }
                                            }, void 0, false, {
                                                fileName: "[project]/src/shape-computer/Machine.tsx",
                                                lineNumber: 1010,
                                                columnNumber: 37
                                            }, this),
                                            " DISP"
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/src/shape-computer/Machine.tsx",
                                        lineNumber: 1010,
                                        columnNumber: 13
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                        className: "mc-leg",
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("i", {
                                                style: {
                                                    background: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].xy
                                                }
                                            }, void 0, false, {
                                                fileName: "[project]/src/shape-computer/Machine.tsx",
                                                lineNumber: 1011,
                                                columnNumber: 37
                                            }, this),
                                            " XY"
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/src/shape-computer/Machine.tsx",
                                        lineNumber: 1011,
                                        columnNumber: 13
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/src/shape-computer/Machine.tsx",
                                lineNumber: 995,
                                columnNumber: 11
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/src/shape-computer/Machine.tsx",
                        lineNumber: 971,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: "mc-canvas-wrap",
                        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("svg", {
                            ref: svgRef,
                            className: "mc-canvas",
                            onMouseDown: onCanvasMouseDown,
                            onDragOver: (e)=>{
                                e.preventDefault();
                                e.dataTransfer.dropEffect = "copy";
                            },
                            onDrop: (e)=>{
                                e.preventDefault();
                                const raw = e.dataTransfer.getData("mc");
                                if (!raw) return;
                                const p = JSON.parse(raw);
                                const pos = toCanvas(e.clientX, e.clientY);
                                addNode(p, pos.x, pos.y);
                            },
                            children: [
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("defs", {
                                    children: [
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("pattern", {
                                            id: "mc-grid",
                                            width: "24",
                                            height: "24",
                                            patternUnits: "userSpaceOnUse",
                                            children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("circle", {
                                                cx: "0.5",
                                                cy: "0.5",
                                                r: "0.6",
                                                fill: "#1a2433"
                                            }, void 0, false, {
                                                fileName: "[project]/src/shape-computer/Machine.tsx",
                                                lineNumber: 1032,
                                                columnNumber: 17
                                            }, this)
                                        }, void 0, false, {
                                            fileName: "[project]/src/shape-computer/Machine.tsx",
                                            lineNumber: 1031,
                                            columnNumber: 15
                                        }, this),
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("marker", {
                                            id: "mc-arr",
                                            markerWidth: "6",
                                            markerHeight: "6",
                                            refX: "5",
                                            refY: "3",
                                            orient: "auto",
                                            children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("path", {
                                                d: "M0,0 L6,3 L0,6 z",
                                                fill: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].conn
                                            }, void 0, false, {
                                                fileName: "[project]/src/shape-computer/Machine.tsx",
                                                lineNumber: 1035,
                                                columnNumber: 17
                                            }, this)
                                        }, void 0, false, {
                                            fileName: "[project]/src/shape-computer/Machine.tsx",
                                            lineNumber: 1034,
                                            columnNumber: 15
                                        }, this),
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("marker", {
                                            id: "mc-arr-a",
                                            markerWidth: "6",
                                            markerHeight: "6",
                                            refX: "5",
                                            refY: "3",
                                            orient: "auto",
                                            children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("path", {
                                                d: "M0,0 L6,3 L0,6 z",
                                                fill: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].connActive
                                            }, void 0, false, {
                                                fileName: "[project]/src/shape-computer/Machine.tsx",
                                                lineNumber: 1038,
                                                columnNumber: 17
                                            }, this)
                                        }, void 0, false, {
                                            fileName: "[project]/src/shape-computer/Machine.tsx",
                                            lineNumber: 1037,
                                            columnNumber: 15
                                        }, this)
                                    ]
                                }, void 0, true, {
                                    fileName: "[project]/src/shape-computer/Machine.tsx",
                                    lineNumber: 1030,
                                    columnNumber: 13
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("rect", {
                                    id: "mc-bg",
                                    width: "100%",
                                    height: "100%",
                                    fill: "url(#mc-grid)"
                                }, void 0, false, {
                                    fileName: "[project]/src/shape-computer/Machine.tsx",
                                    lineNumber: 1041,
                                    columnNumber: 13
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("g", {
                                    transform: `translate(${view.x}, ${view.y}) scale(${view.zoom})`,
                                    children: [
                                        connGeo.map(({ c, d, mid })=>{
                                            const active = activeConns.has(c.id);
                                            const w = c.width;
                                            const bus = w !== undefined && w > 1;
                                            return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("g", {
                                                children: [
                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("path", {
                                                        d: d,
                                                        className: `mc-conn ${active ? "is-active" : ""} ${sel === c.id ? "is-sel" : ""}`,
                                                        fill: "none",
                                                        stroke: active ? __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].connActive : bus ? __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].split : __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].conn,
                                                        strokeWidth: active ? Math.max(2, busStroke(w)) : busStroke(w),
                                                        markerEnd: active ? "url(#mc-arr-a)" : "url(#mc-arr)",
                                                        onClick: (e)=>{
                                                            e.stopPropagation();
                                                            setSel(c.id);
                                                        }
                                                    }, void 0, false, {
                                                        fileName: "[project]/src/shape-computer/Machine.tsx",
                                                        lineNumber: 1053,
                                                        columnNumber: 21
                                                    }, this),
                                                    bus && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("text", {
                                                        x: mid.x,
                                                        y: mid.y - 5,
                                                        textAnchor: "middle",
                                                        className: "mc-label-sm",
                                                        fill: active ? __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].connActive : "#7fa0c0",
                                                        children: [
                                                            "×",
                                                            w
                                                        ]
                                                    }, void 0, true, {
                                                        fileName: "[project]/src/shape-computer/Machine.tsx",
                                                        lineNumber: 1063,
                                                        columnNumber: 23
                                                    }, this)
                                                ]
                                            }, c.id, true, {
                                                fileName: "[project]/src/shape-computer/Machine.tsx",
                                                lineNumber: 1052,
                                                columnNumber: 19
                                            }, this);
                                        }),
                                        dragConn && (()=>{
                                            const f = nodeById.get(dragConn.from);
                                            if (!f) return null;
                                            const a = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["port"])(f, dragConn.fromPort ?? "out");
                                            return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("path", {
                                                d: (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["path"])(a, {
                                                    x: dragConn.x,
                                                    y: dragConn.y
                                                }),
                                                fill: "none",
                                                stroke: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].connActive,
                                                strokeWidth: "1.5",
                                                strokeDasharray: "4 3"
                                            }, void 0, false, {
                                                fileName: "[project]/src/shape-computer/Machine.tsx",
                                                lineNumber: 1075,
                                                columnNumber: 24
                                            }, this);
                                        })(),
                                        prog.nodes.map((n)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$NodeSvg$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["NodeSvg"], {
                                                n: n,
                                                isSel: sel === n.id || multi.has(n.id),
                                                isAct: activeNodes.has(n.id),
                                                pv: produced[n.id],
                                                snap: snap,
                                                defs: prog.components,
                                                highlightPort: highlightPort,
                                                onStartDrag: startNodeDrag,
                                                onStartConn: startConn,
                                                onEdit: onNodeEdit
                                            }, n.id, false, {
                                                fileName: "[project]/src/shape-computer/Machine.tsx",
                                                lineNumber: 1080,
                                                columnNumber: 17
                                            }, this))
                                    ]
                                }, void 0, true, {
                                    fileName: "[project]/src/shape-computer/Machine.tsx",
                                    lineNumber: 1043,
                                    columnNumber: 13
                                }, this)
                            ]
                        }, void 0, true, {
                            fileName: "[project]/src/shape-computer/Machine.tsx",
                            lineNumber: 1016,
                            columnNumber: 11
                        }, this)
                    }, void 0, false, {
                        fileName: "[project]/src/shape-computer/Machine.tsx",
                        lineNumber: 1015,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("aside", {
                        className: "mc-stage",
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                className: "mc-stage-hdr",
                                children: "STAGE"
                            }, void 0, false, {
                                fileName: "[project]/src/shape-computer/Machine.tsx",
                                lineNumber: 1096,
                                columnNumber: 11
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                className: "mc-stage-sec",
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                        className: "mc-stage-sub",
                                        children: "LOCATION"
                                    }, void 0, false, {
                                        fileName: "[project]/src/shape-computer/Machine.tsx",
                                        lineNumber: 1098,
                                        columnNumber: 13
                                    }, this),
                                    prog.nodes.some((n)=>n.kind === "label") ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                        className: "mc-stage-row",
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                className: "mc-stage-k",
                                                children: "PC"
                                            }, void 0, false, {
                                                fileName: "[project]/src/shape-computer/Machine.tsx",
                                                lineNumber: 1102,
                                                columnNumber: 19
                                            }, this),
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                className: "mc-stage-v",
                                                style: {
                                                    color: snap.pc ? __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].jump : __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].label
                                                },
                                                children: snap.pc || "HALTED"
                                            }, void 0, false, {
                                                fileName: "[project]/src/shape-computer/Machine.tsx",
                                                lineNumber: 1103,
                                                columnNumber: 19
                                            }, this)
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/src/shape-computer/Machine.tsx",
                                        lineNumber: 1101,
                                        columnNumber: 17
                                    }, this) : /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                        className: "mc-stage-empty",
                                        children: "—"
                                    }, void 0, false, {
                                        fileName: "[project]/src/shape-computer/Machine.tsx",
                                        lineNumber: 1106,
                                        columnNumber: 17
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/src/shape-computer/Machine.tsx",
                                lineNumber: 1097,
                                columnNumber: 11
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                className: "mc-stage-sec",
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                        className: "mc-stage-sub",
                                        children: "CLOCK"
                                    }, void 0, false, {
                                        fileName: "[project]/src/shape-computer/Machine.tsx",
                                        lineNumber: 1109,
                                        columnNumber: 13
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                        className: "mc-stage-row",
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                className: "mc-stage-k",
                                                children: "RATE"
                                            }, void 0, false, {
                                                fileName: "[project]/src/shape-computer/Machine.tsx",
                                                lineNumber: 1111,
                                                columnNumber: 15
                                            }, this),
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                className: "mc-stage-v",
                                                style: {
                                                    color: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].in
                                                },
                                                children: snap.clock.rate === 0 ? "MAX" : `${snap.clock.rate}ms/tick`
                                            }, void 0, false, {
                                                fileName: "[project]/src/shape-computer/Machine.tsx",
                                                lineNumber: 1112,
                                                columnNumber: 15
                                            }, this)
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/src/shape-computer/Machine.tsx",
                                        lineNumber: 1110,
                                        columnNumber: 13
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                        className: "mc-stage-row",
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                className: "mc-stage-k",
                                                children: "CYCLE"
                                            }, void 0, false, {
                                                fileName: "[project]/src/shape-computer/Machine.tsx",
                                                lineNumber: 1117,
                                                columnNumber: 15
                                            }, this),
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                className: "mc-stage-v",
                                                style: {
                                                    color: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].in
                                                },
                                                children: [
                                                    snap.clock.cycleTicks,
                                                    "t · ",
                                                    snap.clock.cycleMs,
                                                    "ms / ",
                                                    snap.clock.budget,
                                                    "ms"
                                                ]
                                            }, void 0, true, {
                                                fileName: "[project]/src/shape-computer/Machine.tsx",
                                                lineNumber: 1118,
                                                columnNumber: 15
                                            }, this)
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/src/shape-computer/Machine.tsx",
                                        lineNumber: 1116,
                                        columnNumber: 13
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/src/shape-computer/Machine.tsx",
                                lineNumber: 1108,
                                columnNumber: 11
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                className: "mc-stage-sec",
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                        className: "mc-stage-sub",
                                        children: "STATE"
                                    }, void 0, false, {
                                        fileName: "[project]/src/shape-computer/Machine.tsx",
                                        lineNumber: 1124,
                                        columnNumber: 13
                                    }, this),
                                    Object.keys(stateSnap).length === 0 ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                        className: "mc-stage-empty",
                                        children: "—"
                                    }, void 0, false, {
                                        fileName: "[project]/src/shape-computer/Machine.tsx",
                                        lineNumber: 1126,
                                        columnNumber: 17
                                    }, this) : Object.entries(stateSnap).map(([k, v])=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                            className: "mc-stage-row",
                                            children: [
                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                    className: "mc-stage-k",
                                                    children: k
                                                }, void 0, false, {
                                                    fileName: "[project]/src/shape-computer/Machine.tsx",
                                                    lineNumber: 1129,
                                                    columnNumber: 21
                                                }, this),
                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                    className: "mc-stage-v",
                                                    style: {
                                                        color: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"][v.valueType]
                                                    },
                                                    children: (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["fmt"])(v)
                                                }, void 0, false, {
                                                    fileName: "[project]/src/shape-computer/Machine.tsx",
                                                    lineNumber: 1130,
                                                    columnNumber: 21
                                                }, this)
                                            ]
                                        }, k, true, {
                                            fileName: "[project]/src/shape-computer/Machine.tsx",
                                            lineNumber: 1128,
                                            columnNumber: 19
                                        }, this))
                                ]
                            }, void 0, true, {
                                fileName: "[project]/src/shape-computer/Machine.tsx",
                                lineNumber: 1123,
                                columnNumber: 11
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                className: "mc-stage-sec",
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                        className: "mc-stage-sub",
                                        children: "MEMORY"
                                    }, void 0, false, {
                                        fileName: "[project]/src/shape-computer/Machine.tsx",
                                        lineNumber: 1135,
                                        columnNumber: 13
                                    }, this),
                                    memSnap.length === 0 ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                        className: "mc-stage-empty",
                                        children: "—"
                                    }, void 0, false, {
                                        fileName: "[project]/src/shape-computer/Machine.tsx",
                                        lineNumber: 1137,
                                        columnNumber: 17
                                    }, this) : memSnap.map(({ addr, value })=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                            className: "mc-stage-row",
                                            children: [
                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                    className: "mc-stage-k",
                                                    children: [
                                                        "[",
                                                        addr,
                                                        "]"
                                                    ]
                                                }, void 0, true, {
                                                    fileName: "[project]/src/shape-computer/Machine.tsx",
                                                    lineNumber: 1140,
                                                    columnNumber: 21
                                                }, this),
                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                    className: "mc-stage-v",
                                                    style: {
                                                        color: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"][value.valueType]
                                                    },
                                                    children: (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["fmt"])(value)
                                                }, void 0, false, {
                                                    fileName: "[project]/src/shape-computer/Machine.tsx",
                                                    lineNumber: 1141,
                                                    columnNumber: 21
                                                }, this)
                                            ]
                                        }, addr, true, {
                                            fileName: "[project]/src/shape-computer/Machine.tsx",
                                            lineNumber: 1139,
                                            columnNumber: 19
                                        }, this))
                                ]
                            }, void 0, true, {
                                fileName: "[project]/src/shape-computer/Machine.tsx",
                                lineNumber: 1134,
                                columnNumber: 11
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                className: "mc-stage-sec",
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                        className: "mc-stage-sub",
                                        children: "FILES"
                                    }, void 0, false, {
                                        fileName: "[project]/src/shape-computer/Machine.tsx",
                                        lineNumber: 1146,
                                        columnNumber: 13
                                    }, this),
                                    snap.files.length === 0 ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                        className: "mc-stage-empty",
                                        children: "—"
                                    }, void 0, false, {
                                        fileName: "[project]/src/shape-computer/Machine.tsx",
                                        lineNumber: 1148,
                                        columnNumber: 17
                                    }, this) : snap.files.slice(0, 14).map((f)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                            className: "mc-stage-row",
                                            children: [
                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                    className: "mc-stage-k",
                                                    children: f.path
                                                }, void 0, false, {
                                                    fileName: "[project]/src/shape-computer/Machine.tsx",
                                                    lineNumber: 1151,
                                                    columnNumber: 21
                                                }, this),
                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                    className: "mc-stage-v",
                                                    style: {
                                                        color: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].file
                                                    },
                                                    children: f.type === "dir" ? "DIR" : `${f.bytes}B${f.binary ? " BIN" : " TXT"}`
                                                }, void 0, false, {
                                                    fileName: "[project]/src/shape-computer/Machine.tsx",
                                                    lineNumber: 1152,
                                                    columnNumber: 21
                                                }, this)
                                            ]
                                        }, f.path, true, {
                                            fileName: "[project]/src/shape-computer/Machine.tsx",
                                            lineNumber: 1150,
                                            columnNumber: 19
                                        }, this)),
                                    snap.files.length > 14 && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                        className: "mc-stage-empty",
                                        children: [
                                            "+",
                                            snap.files.length - 14,
                                            " more"
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/src/shape-computer/Machine.tsx",
                                        lineNumber: 1158,
                                        columnNumber: 15
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/src/shape-computer/Machine.tsx",
                                lineNumber: 1145,
                                columnNumber: 11
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                className: "mc-stage-sec",
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                        className: "mc-stage-sub",
                                        children: "DISPLAY"
                                    }, void 0, false, {
                                        fileName: "[project]/src/shape-computer/Machine.tsx",
                                        lineNumber: 1162,
                                        columnNumber: 13
                                    }, this),
                                    displaySnap.length === 0 ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                        className: "mc-stage-empty",
                                        children: "—"
                                    }, void 0, false, {
                                        fileName: "[project]/src/shape-computer/Machine.tsx",
                                        lineNumber: 1164,
                                        columnNumber: 17
                                    }, this) : displaySnap.map(({ name, value })=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                            className: "mc-stage-row",
                                            children: [
                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                    className: "mc-stage-k",
                                                    children: name
                                                }, void 0, false, {
                                                    fileName: "[project]/src/shape-computer/Machine.tsx",
                                                    lineNumber: 1167,
                                                    columnNumber: 21
                                                }, this),
                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                    className: "mc-stage-v",
                                                    style: {
                                                        color: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"][value.valueType]
                                                    },
                                                    children: (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["fmt"])(value)
                                                }, void 0, false, {
                                                    fileName: "[project]/src/shape-computer/Machine.tsx",
                                                    lineNumber: 1168,
                                                    columnNumber: 21
                                                }, this)
                                            ]
                                        }, name, true, {
                                            fileName: "[project]/src/shape-computer/Machine.tsx",
                                            lineNumber: 1166,
                                            columnNumber: 19
                                        }, this))
                                ]
                            }, void 0, true, {
                                fileName: "[project]/src/shape-computer/Machine.tsx",
                                lineNumber: 1161,
                                columnNumber: 11
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                className: "mc-stage-sec",
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                        className: "mc-stage-sub",
                                        children: "XY"
                                    }, void 0, false, {
                                        fileName: "[project]/src/shape-computer/Machine.tsx",
                                        lineNumber: 1173,
                                        columnNumber: 13
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                        className: "mc-xy-pad",
                                        children: xyPos ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                            className: "mc-xy-dot",
                                            style: {
                                                left: `${Math.max(0, Math.min(100, (xyPos.x + 50) / 100 * 100))}%`,
                                                top: `${Math.max(0, Math.min(100, (xyPos.y + 50) / 100 * 100))}%`
                                            }
                                        }, void 0, false, {
                                            fileName: "[project]/src/shape-computer/Machine.tsx",
                                            lineNumber: 1176,
                                            columnNumber: 17
                                        }, this) : /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                            className: "mc-stage-empty",
                                            children: "—"
                                        }, void 0, false, {
                                            fileName: "[project]/src/shape-computer/Machine.tsx",
                                            lineNumber: 1180,
                                            columnNumber: 19
                                        }, this)
                                    }, void 0, false, {
                                        fileName: "[project]/src/shape-computer/Machine.tsx",
                                        lineNumber: 1174,
                                        columnNumber: 13
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/src/shape-computer/Machine.tsx",
                                lineNumber: 1172,
                                columnNumber: 11
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                className: "mc-stage-sec",
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                        className: "mc-stage-sub",
                                        children: "KEYS"
                                    }, void 0, false, {
                                        fileName: "[project]/src/shape-computer/Machine.tsx",
                                        lineNumber: 1184,
                                        columnNumber: 13
                                    }, this),
                                    heldKeys.length === 0 ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                        className: "mc-stage-empty",
                                        children: "—"
                                    }, void 0, false, {
                                        fileName: "[project]/src/shape-computer/Machine.tsx",
                                        lineNumber: 1186,
                                        columnNumber: 17
                                    }, this) : heldKeys.map((k)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                            className: "mc-stage-row",
                                            children: [
                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                    className: "mc-stage-k",
                                                    children: k
                                                }, void 0, false, {
                                                    fileName: "[project]/src/shape-computer/Machine.tsx",
                                                    lineNumber: 1189,
                                                    columnNumber: 21
                                                }, this),
                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                    className: "mc-stage-v",
                                                    style: {
                                                        color: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].in
                                                    },
                                                    children: "1"
                                                }, void 0, false, {
                                                    fileName: "[project]/src/shape-computer/Machine.tsx",
                                                    lineNumber: 1190,
                                                    columnNumber: 21
                                                }, this)
                                            ]
                                        }, k, true, {
                                            fileName: "[project]/src/shape-computer/Machine.tsx",
                                            lineNumber: 1188,
                                            columnNumber: 19
                                        }, this))
                                ]
                            }, void 0, true, {
                                fileName: "[project]/src/shape-computer/Machine.tsx",
                                lineNumber: 1183,
                                columnNumber: 11
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/src/shape-computer/Machine.tsx",
                        lineNumber: 1095,
                        columnNumber: 9
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/src/shape-computer/Machine.tsx",
                lineNumber: 970,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("footer", {
                className: "mc-out",
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                        className: "mc-out-prompt",
                        children: "OUTPUT>"
                    }, void 0, false, {
                        fileName: "[project]/src/shape-computer/Machine.tsx",
                        lineNumber: 1198,
                        columnNumber: 9
                    }, this),
                    outs.length === 0 && errs.length === 0 && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                        className: "mc-out-empty",
                        children: running ? "executing…" : debugging ? `debug · tick ${snap.tickCount}` : looping ? `tick #${snap.tickCount}` : "—"
                    }, void 0, false, {
                        fileName: "[project]/src/shape-computer/Machine.tsx",
                        lineNumber: 1199,
                        columnNumber: 52
                    }, this),
                    outs.map((o, i)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                            className: "mc-out-val",
                            style: {
                                color: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"][o.valueType]
                            },
                            children: (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["fmt"])(o)
                        }, i, false, {
                            fileName: "[project]/src/shape-computer/Machine.tsx",
                            lineNumber: 1201,
                            columnNumber: 11
                        }, this)),
                    errs.map((m, i)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                            className: "mc-out-err",
                            children: m
                        }, i, false, {
                            fileName: "[project]/src/shape-computer/Machine.tsx",
                            lineNumber: 1204,
                            columnNumber: 11
                        }, this)),
                    looping && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                        className: "mc-out-empty",
                        children: [
                            "| tick ",
                            snap.tickCount
                        ]
                    }, void 0, true, {
                        fileName: "[project]/src/shape-computer/Machine.tsx",
                        lineNumber: 1206,
                        columnNumber: 21
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/src/shape-computer/Machine.tsx",
                lineNumber: 1197,
                columnNumber: 7
            }, this),
            libOpen && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "mc-lib",
                onMouseDown: ()=>setLibOpen(false),
                children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                    className: "mc-lib-panel",
                    onMouseDown: (e)=>e.stopPropagation(),
                    children: [
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                            className: "mc-lib-hdr",
                            children: [
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                    children: "LIBRARY"
                                }, void 0, false, {
                                    fileName: "[project]/src/shape-computer/Machine.tsx",
                                    lineNumber: 1216,
                                    columnNumber: 15
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                    className: "mc-lib-close",
                                    onClick: ()=>setLibOpen(false),
                                    title: "close",
                                    children: "×"
                                }, void 0, false, {
                                    fileName: "[project]/src/shape-computer/Machine.tsx",
                                    lineNumber: 1217,
                                    columnNumber: 15
                                }, this)
                            ]
                        }, void 0, true, {
                            fileName: "[project]/src/shape-computer/Machine.tsx",
                            lineNumber: 1215,
                            columnNumber: 13
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                            className: "mc-lib-scroll",
                            children: [
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                    className: "mc-lib-cat",
                                    children: "MY PROGRAMS"
                                }, void 0, false, {
                                    fileName: "[project]/src/shape-computer/Machine.tsx",
                                    lineNumber: 1220,
                                    columnNumber: 15
                                }, this),
                                libErr && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                    className: "mc-lib-err",
                                    children: libErr
                                }, void 0, false, {
                                    fileName: "[project]/src/shape-computer/Machine.tsx",
                                    lineNumber: 1221,
                                    columnNumber: 26
                                }, this),
                                saved === null && !libErr && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                    className: "mc-lib-empty",
                                    children: "…"
                                }, void 0, false, {
                                    fileName: "[project]/src/shape-computer/Machine.tsx",
                                    lineNumber: 1222,
                                    columnNumber: 45
                                }, this),
                                saved?.length === 0 && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                    className: "mc-lib-empty",
                                    children: "nothing saved yet — SAVE / SAVE AS stores the current program here (browser storage)"
                                }, void 0, false, {
                                    fileName: "[project]/src/shape-computer/Machine.tsx",
                                    lineNumber: 1224,
                                    columnNumber: 17
                                }, this),
                                saved?.map((s)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                        className: "mc-lib-row",
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                                className: "mc-lib-open",
                                                onClick: ()=>void openStored(s),
                                                title: "load into the editor (editable)",
                                                children: [
                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                        className: "mc-lib-name",
                                                        children: s.name
                                                    }, void 0, false, {
                                                        fileName: "[project]/src/shape-computer/Machine.tsx",
                                                        lineNumber: 1229,
                                                        columnNumber: 21
                                                    }, this),
                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                        className: "mc-lib-desc",
                                                        children: [
                                                            new Date(s.updatedAt).toLocaleString(),
                                                            " · ",
                                                            s.bytes.length,
                                                            " B"
                                                        ]
                                                    }, void 0, true, {
                                                        fileName: "[project]/src/shape-computer/Machine.tsx",
                                                        lineNumber: 1230,
                                                        columnNumber: 21
                                                    }, this)
                                                ]
                                            }, void 0, true, {
                                                fileName: "[project]/src/shape-computer/Machine.tsx",
                                                lineNumber: 1228,
                                                columnNumber: 19
                                            }, this),
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                                className: "mc-lib-del",
                                                onClick: ()=>void delStored(s.id),
                                                title: "delete this program",
                                                children: "×"
                                            }, void 0, false, {
                                                fileName: "[project]/src/shape-computer/Machine.tsx",
                                                lineNumber: 1232,
                                                columnNumber: 19
                                            }, this)
                                        ]
                                    }, s.id, true, {
                                        fileName: "[project]/src/shape-computer/Machine.tsx",
                                        lineNumber: 1227,
                                        columnNumber: 17
                                    }, this)),
                                __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$apps$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["APP_CATEGORIES"].map((c)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                        className: "mc-lib-group",
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                className: "mc-lib-cat",
                                                title: c.hint,
                                                children: c.label
                                            }, void 0, false, {
                                                fileName: "[project]/src/shape-computer/Machine.tsx",
                                                lineNumber: 1237,
                                                columnNumber: 19
                                            }, this),
                                            manifest === null && !libErr && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                className: "mc-lib-empty",
                                                children: "…"
                                            }, void 0, false, {
                                                fileName: "[project]/src/shape-computer/Machine.tsx",
                                                lineNumber: 1238,
                                                columnNumber: 52
                                            }, this),
                                            manifest?.apps.filter((a)=>a.cat === c.key).map((a)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                                    className: "mc-lib-open",
                                                    onClick: ()=>void openApp(a),
                                                    title: "load into the editor (editable)",
                                                    children: [
                                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                            className: "mc-lib-name",
                                                            children: a.name
                                                        }, void 0, false, {
                                                            fileName: "[project]/src/shape-computer/Machine.tsx",
                                                            lineNumber: 1241,
                                                            columnNumber: 23
                                                        }, this),
                                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                            className: "mc-lib-desc",
                                                            children: a.desc
                                                        }, void 0, false, {
                                                            fileName: "[project]/src/shape-computer/Machine.tsx",
                                                            lineNumber: 1242,
                                                            columnNumber: 23
                                                        }, this)
                                                    ]
                                                }, a.id, true, {
                                                    fileName: "[project]/src/shape-computer/Machine.tsx",
                                                    lineNumber: 1240,
                                                    columnNumber: 21
                                                }, this))
                                        ]
                                    }, c.key, true, {
                                        fileName: "[project]/src/shape-computer/Machine.tsx",
                                        lineNumber: 1236,
                                        columnNumber: 17
                                    }, this))
                            ]
                        }, void 0, true, {
                            fileName: "[project]/src/shape-computer/Machine.tsx",
                            lineNumber: 1219,
                            columnNumber: 13
                        }, this)
                    ]
                }, void 0, true, {
                    fileName: "[project]/src/shape-computer/Machine.tsx",
                    lineNumber: 1214,
                    columnNumber: 11
                }, this)
            }, void 0, false, {
                fileName: "[project]/src/shape-computer/Machine.tsx",
                lineNumber: 1213,
                columnNumber: 9
            }, this),
            saveAsOpen && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "mc-edit",
                onMouseDown: ()=>setSaveAsOpen(false),
                children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("form", {
                    className: "mc-edit-form",
                    onMouseDown: (e)=>e.stopPropagation(),
                    onSubmit: (e)=>{
                        e.preventDefault();
                        void doSaveAs(saveAsName);
                    },
                    children: [
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                            className: "mc-edit-hdr",
                            children: "SAVE AS"
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/Machine.tsx",
                            lineNumber: 1257,
                            columnNumber: 13
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                            className: "mc-edit-row",
                            children: [
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("label", {
                                    children: "NAME"
                                }, void 0, false, {
                                    fileName: "[project]/src/shape-computer/Machine.tsx",
                                    lineNumber: 1259,
                                    columnNumber: 15
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                                    autoFocus: true,
                                    className: "mc-edit-input",
                                    type: "text",
                                    value: saveAsName,
                                    onChange: (e)=>setSaveAsName(e.target.value),
                                    onKeyDown: (e)=>{
                                        if (e.key === "Enter") {
                                            e.preventDefault();
                                            void doSaveAs(saveAsName);
                                        }
                                    },
                                    placeholder: "MY PROGRAM",
                                    maxLength: 64
                                }, void 0, false, {
                                    fileName: "[project]/src/shape-computer/Machine.tsx",
                                    lineNumber: 1260,
                                    columnNumber: 15
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                    className: "mc-edit-hint",
                                    children: "stores the program in MY PROGRAMS (this browser) — export it as a .pol file anytime"
                                }, void 0, false, {
                                    fileName: "[project]/src/shape-computer/Machine.tsx",
                                    lineNumber: 1264,
                                    columnNumber: 15
                                }, this)
                            ]
                        }, void 0, true, {
                            fileName: "[project]/src/shape-computer/Machine.tsx",
                            lineNumber: 1258,
                            columnNumber: 13
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                            className: "mc-edit-foot",
                            children: [
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                    type: "submit",
                                    className: "mc-btn mc-btn-go",
                                    disabled: !saveAsName.trim(),
                                    children: "SAVE"
                                }, void 0, false, {
                                    fileName: "[project]/src/shape-computer/Machine.tsx",
                                    lineNumber: 1267,
                                    columnNumber: 15
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                    type: "button",
                                    className: "mc-btn",
                                    onClick: ()=>setSaveAsOpen(false),
                                    children: "CANCEL"
                                }, void 0, false, {
                                    fileName: "[project]/src/shape-computer/Machine.tsx",
                                    lineNumber: 1268,
                                    columnNumber: 15
                                }, this)
                            ]
                        }, void 0, true, {
                            fileName: "[project]/src/shape-computer/Machine.tsx",
                            lineNumber: 1266,
                            columnNumber: 13
                        }, this)
                    ]
                }, void 0, true, {
                    fileName: "[project]/src/shape-computer/Machine.tsx",
                    lineNumber: 1255,
                    columnNumber: 11
                }, this)
            }, void 0, false, {
                fileName: "[project]/src/shape-computer/Machine.tsx",
                lineNumber: 1254,
                columnNumber: 9
            }, this),
            editing && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$EditNode$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["EditNode"], {
                editing: editing,
                defName: editing.kind === "comp" ? (prog.components ?? []).find((d)=>d.id === editing.ref)?.name : undefined,
                onClose: ()=>setEditId(null),
                setName: setName,
                setValue: setValue,
                setOp: setOp,
                setWidth: setWidth,
                setIndex: setIndex,
                setDir: setDir,
                onOpenChip: (id)=>{
                    const n = nodeById.get(id);
                    if (n?.ref) setChipOpen(n.ref);
                }
            }, void 0, false, {
                fileName: "[project]/src/shape-computer/Machine.tsx",
                lineNumber: 1275,
                columnNumber: 9
            }, this),
            selConn && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "mc-edit",
                onMouseDown: ()=>setSel(null),
                children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("form", {
                    className: "mc-edit-form",
                    onMouseDown: (e)=>e.stopPropagation(),
                    onSubmit: (e)=>{
                        e.preventDefault();
                        setSel(null);
                    },
                    children: [
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                            className: "mc-edit-hdr",
                            children: "WIRE"
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/Machine.tsx",
                            lineNumber: 1290,
                            columnNumber: 13
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                            className: "mc-edit-row",
                            children: [
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("label", {
                                    children: "WIDTH"
                                }, void 0, false, {
                                    fileName: "[project]/src/shape-computer/Machine.tsx",
                                    lineNumber: 1292,
                                    columnNumber: 15
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                    className: "mc-edit-types",
                                    children: [
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                            type: "button",
                                            className: `mc-edit-type ${selConn.width === undefined ? "is-on" : ""}`,
                                            style: {
                                                borderColor: selConn.width === undefined ? __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].op : undefined
                                            },
                                            onClick: ()=>setConnWidth(selConn.id, undefined),
                                            children: "word"
                                        }, void 0, false, {
                                            fileName: "[project]/src/shape-computer/Machine.tsx",
                                            lineNumber: 1294,
                                            columnNumber: 17
                                        }, this),
                                        __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$isa$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["BUS_WIDTHS"].map((w)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                                type: "button",
                                                className: `mc-edit-type ${selConn.width === w ? "is-on" : ""}`,
                                                style: {
                                                    borderColor: selConn.width === w ? __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].split : undefined
                                                },
                                                onClick: ()=>setConnWidth(selConn.id, w),
                                                children: [
                                                    w,
                                                    "b"
                                                ]
                                            }, w, true, {
                                                fileName: "[project]/src/shape-computer/Machine.tsx",
                                                lineNumber: 1298,
                                                columnNumber: 19
                                            }, this)),
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                                            className: "mc-edit-input mc-edit-bits",
                                            type: "number",
                                            min: 1,
                                            max: 32,
                                            title: "custom width in bits (1..32)",
                                            placeholder: "n",
                                            value: selConn.width ?? "",
                                            onChange: (e)=>{
                                                const raw = e.target.value;
                                                if (raw === "") {
                                                    setConnWidth(selConn.id, undefined);
                                                    return;
                                                }
                                                const w = Math.round(Number(raw));
                                                if ((0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$isa$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["isBusWidth"])(w)) setConnWidth(selConn.id, w);
                                            }
                                        }, void 0, false, {
                                            fileName: "[project]/src/shape-computer/Machine.tsx",
                                            lineNumber: 1304,
                                            columnNumber: 17
                                        }, this)
                                    ]
                                }, void 0, true, {
                                    fileName: "[project]/src/shape-computer/Machine.tsx",
                                    lineNumber: 1293,
                                    columnNumber: 15
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                    className: "mc-edit-hint",
                                    children: "word = legacy untyped wire (any value). A declared width is a bus: unsigned integers only, range-checked end to end, drawn thicker with a ×N label."
                                }, void 0, false, {
                                    fileName: "[project]/src/shape-computer/Machine.tsx",
                                    lineNumber: 1315,
                                    columnNumber: 15
                                }, this)
                            ]
                        }, void 0, true, {
                            fileName: "[project]/src/shape-computer/Machine.tsx",
                            lineNumber: 1291,
                            columnNumber: 13
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                            className: "mc-edit-foot",
                            children: [
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                    type: "button",
                                    className: "mc-btn mc-btn-warn",
                                    onClick: ()=>{
                                        delConn(selConn.id);
                                        setSel(null);
                                    },
                                    children: "DELETE"
                                }, void 0, false, {
                                    fileName: "[project]/src/shape-computer/Machine.tsx",
                                    lineNumber: 1321,
                                    columnNumber: 15
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                    type: "button",
                                    className: "mc-btn",
                                    onClick: ()=>setSel(null),
                                    children: "CLOSE"
                                }, void 0, false, {
                                    fileName: "[project]/src/shape-computer/Machine.tsx",
                                    lineNumber: 1322,
                                    columnNumber: 15
                                }, this)
                            ]
                        }, void 0, true, {
                            fileName: "[project]/src/shape-computer/Machine.tsx",
                            lineNumber: 1320,
                            columnNumber: 13
                        }, this)
                    ]
                }, void 0, true, {
                    fileName: "[project]/src/shape-computer/Machine.tsx",
                    lineNumber: 1288,
                    columnNumber: 11
                }, this)
            }, void 0, false, {
                fileName: "[project]/src/shape-computer/Machine.tsx",
                lineNumber: 1287,
                columnNumber: 9
            }, this),
            chipDialog && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "mc-edit",
                onMouseDown: ()=>setChipDialog(false),
                children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("form", {
                    className: "mc-edit-form",
                    onMouseDown: (e)=>e.stopPropagation(),
                    onSubmit: (e)=>{
                        e.preventDefault();
                        doEncapsulate();
                    },
                    children: [
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                            className: "mc-edit-hdr",
                            children: "MAKE CHIP"
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/Machine.tsx",
                            lineNumber: 1333,
                            columnNumber: 13
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                            className: "mc-edit-row",
                            children: [
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("label", {
                                    children: "NAME"
                                }, void 0, false, {
                                    fileName: "[project]/src/shape-computer/Machine.tsx",
                                    lineNumber: 1335,
                                    columnNumber: 15
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                                    autoFocus: true,
                                    className: "mc-edit-input",
                                    type: "text",
                                    value: chipName,
                                    onChange: (e)=>setChipName(e.target.value),
                                    onKeyDown: (e)=>{
                                        if (e.key === "Enter") {
                                            e.preventDefault();
                                            doEncapsulate();
                                        }
                                    },
                                    placeholder: "FULL ADDER",
                                    maxLength: 16
                                }, void 0, false, {
                                    fileName: "[project]/src/shape-computer/Machine.tsx",
                                    lineNumber: 1336,
                                    columnNumber: 15
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                    className: "mc-edit-hint",
                                    children: [
                                        "the selected ",
                                        multi.size || (sel ? 1 : 0),
                                        " nodes and every wire between them become a reusable component; the wires that crossed the selection become its input/output legs. Open any instance to inspect the circuitry."
                                    ]
                                }, void 0, true, {
                                    fileName: "[project]/src/shape-computer/Machine.tsx",
                                    lineNumber: 1340,
                                    columnNumber: 15
                                }, this)
                            ]
                        }, void 0, true, {
                            fileName: "[project]/src/shape-computer/Machine.tsx",
                            lineNumber: 1334,
                            columnNumber: 13
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                            className: "mc-edit-foot",
                            children: [
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                    type: "submit",
                                    className: "mc-btn mc-btn-go",
                                    children: "ENCAPSULATE"
                                }, void 0, false, {
                                    fileName: "[project]/src/shape-computer/Machine.tsx",
                                    lineNumber: 1347,
                                    columnNumber: 15
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                    type: "button",
                                    className: "mc-btn",
                                    onClick: ()=>setChipDialog(false),
                                    children: "CANCEL"
                                }, void 0, false, {
                                    fileName: "[project]/src/shape-computer/Machine.tsx",
                                    lineNumber: 1348,
                                    columnNumber: 15
                                }, this)
                            ]
                        }, void 0, true, {
                            fileName: "[project]/src/shape-computer/Machine.tsx",
                            lineNumber: 1346,
                            columnNumber: 13
                        }, this)
                    ]
                }, void 0, true, {
                    fileName: "[project]/src/shape-computer/Machine.tsx",
                    lineNumber: 1331,
                    columnNumber: 11
                }, this)
            }, void 0, false, {
                fileName: "[project]/src/shape-computer/Machine.tsx",
                lineNumber: 1330,
                columnNumber: 9
            }, this),
            chipDef && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$ChipEditor$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["ChipEditor"], {
                def: chipDef,
                defs: prog.components ?? [],
                snap: snap,
                produced: produced,
                activeNodes: activeNodes,
                activeConns: activeConns,
                prefix: chipPrefix,
                updateDef: updateDef,
                onDelete: ()=>deleteDef(chipDef.id),
                onClose: ()=>setChipOpen(null)
            }, chipDef.id, false, {
                fileName: "[project]/src/shape-computer/Machine.tsx",
                lineNumber: 1356,
                columnNumber: 9
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/src/shape-computer/Machine.tsx",
        lineNumber: 911,
        columnNumber: 5
    }, this);
}
}),
"[project]/src/shape-computer/ScreenCanvas.tsx [app-ssr] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "Screen",
    ()=>Screen
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/ssr/react-jsx-dev-runtime.js [app-ssr] (ecmascript)");
// The virtual display's canvas renderer (BASELINE §14). Pure presentation:
// takes a framebuffer — W×H palette indices, plain data copied out of the
// Runtime snapshot — and paints it 1:1 into a 64×64 canvas that CSS
// upscales with image-rendering: pixelated. It imports nothing from the
// program editor: the display renders identically wherever it is mounted,
// and nothing here can mutate the VM's screen (it only ever reads `fb`).
//
// The optional `onCanvas` callback (§15) hands the canvas ELEMENT to the
// caller once — the COMPUTER console uses it as the input capture's mouse
// surface (coordinate mapping needs the real canvas rect). The callback is
// read through a ref so a fresh inline arrow per render never re-triggers
// React's ref detach/attach dance.
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/ssr/react.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$screen$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/shape-computer/screen.ts [app-ssr] (ecmascript)");
"use client";
;
;
;
function Screen({ fb, onCanvas }) {
    const cvRef = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useRef"])(null);
    // latest-callback ref: the ref callback below is stable (identity), so it
    // attaches the element exactly once; the prop is kept current in an effect
    // (React 19 lint forbids writing refs during render)
    const onCanvasRef = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useRef"])(onCanvas);
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useEffect"])(()=>{
        onCanvasRef.current = onCanvas;
    }, [
        onCanvas
    ]);
    // stable identity: attaches the element exactly once per mount
    const setCanvas = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useCallback"])((el)=>{
        cvRef.current = el;
        onCanvasRef.current?.(el);
    }, []);
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useEffect"])(()=>{
        const cv = cvRef.current;
        if (!cv) return;
        const ctx = cv.getContext("2d");
        if (!ctx) return;
        const img = ctx.createImageData(__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$screen$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["SCREEN_W"], __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$screen$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["SCREEN_H"]);
        for(let i = 0; i < __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$screen$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["SCREEN_W"] * __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$screen$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["SCREEN_H"]; i++){
            const rgb = __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$screen$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["PALETTE_RGB"][fb[i] ?? 0] ?? __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$screen$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["PALETTE_RGB"][0];
            img.data[i * 4] = rgb[0];
            img.data[i * 4 + 1] = rgb[1];
            img.data[i * 4 + 2] = rgb[2];
            img.data[i * 4 + 3] = 255;
        }
        ctx.putImageData(img, 0, 0);
    }, [
        fb
    ]);
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("canvas", {
        ref: setCanvas,
        width: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$screen$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["SCREEN_W"],
        height: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$screen$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["SCREEN_H"],
        className: "comp-screen-cv",
        "aria-label": "virtual display"
    }, void 0, false, {
        fileName: "[project]/src/shape-computer/ScreenCanvas.tsx",
        lineNumber: 50,
        columnNumber: 5
    }, this);
}
}),
"[project]/src/shape-computer/input-capture.ts [app-ssr] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "InputCapture",
    ()=>InputCapture,
    "clientToScreen",
    ()=>clientToScreen
]);
// Input capture — the DOM side of the virtual input subsystem (BASELINE §15).
//
// ONE job: translate browser keyboard/mouse events into Runtime input calls,
// and ONLY while enabled. The tab shell enables the capture exactly when the
// COMPUTER tab is active, so editor keyboard shortcuts on the PROGRAM tab
// (Ctrl+Enter RUN, Delete, Escape, arrows…) can never reach the virtual
// machine, and input handling stays fully independent of the program editor
// (this module imports the Runtime, never Machine/evaluator UI code).
//
// Event shapes are structural (DomKeyLike / DomMouseLike): real DOM events
// satisfy them after a cast, and headless tests drive the handlers with
// plain objects — no DOM needed to verify the gating policy.
//
// Policy:
// - keydown with meta/ctrl/alt held is IGNORED (browser/editor shortcut, not
//   machine input); keydown targeting a text field is ignored likewise
// - consumed keys are preventDefault()ed (arrows/space must not scroll the
//   page, focused buttons must not eat Enter/Space — the machine gets them)
// - key REPEAT dedup happens in InputState (a held key emits one event)
// - mouse position maps canvas pixels -> screen (0..63) coordinates; the
//   mouseup listener lives on window so releasing outside the canvas still
//   clears the button
// - disabling (tab switch) or window blur RELEASES all held keys/buttons:
//   the keyup stream is lost, and a stuck key is worse than a dropped one
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$input$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/shape-computer/input.ts [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$screen$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/shape-computer/screen.ts [app-ssr] (ecmascript)");
;
;
function clientToScreen(rect, clientX, clientY) {
    if (rect.width <= 0 || rect.height <= 0) return null;
    const x = Math.floor((clientX - rect.left) / rect.width * __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$screen$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["SCREEN_W"]);
    const y = Math.floor((clientY - rect.top) / rect.height * __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$screen$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["SCREEN_H"]);
    return {
        x: Math.max(0, Math.min(__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$screen$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["SCREEN_W"] - 1, x)),
        y: Math.max(0, Math.min(__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$screen$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["SCREEN_H"] - 1, y))
    };
}
const isTextField = (t)=>{
    const el = t;
    if (!el) return false;
    const tag = el.tagName ?? "";
    return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || el.isContentEditable === true;
};
// headless / SSR guard: window listeners only exist where a DOM does. The
// handlers stay callable everywhere (tests drive them with plain objects),
// which is what makes the gating policy testable without a browser.
const hasDOM = ("TURBOPACK compile-time value", "undefined") !== "undefined" && typeof window.addEventListener === "function";
class InputCapture {
    rt;
    enabled = false;
    canvas = null;
    // bound listeners (stable refs so detach removes exactly what attach added)
    onKeyDown = (e)=>this.handleKeyDown(e);
    onKeyUp = (e)=>this.handleKeyUp(e);
    onBlur = ()=>this.handleBlur();
    onWinMouseUp = (e)=>this.handleMouseUp(e);
    onCanvasMove = (e)=>this.handleMouseMove(e);
    onCanvasDown = (e)=>this.handleMouseDown(e);
    onCanvasEnter = ()=>this.handleEnter();
    onCanvasLeave = ()=>this.handleLeave();
    onCanvasMenu = (e)=>this.handleContextMenu(e);
    constructor(rt){
        this.rt = rt;
    }
    // ---- lifecycle ----
    // Enable = attach window listeners; disable = detach + release all input
    // (a tab switch means the machine stops seeing the keyboard, and keys
    // held at that moment must not stay held).
    setEnabled(on) {
        if (on === this.enabled) return;
        this.enabled = on;
        if (on) {
            if ("TURBOPACK compile-time falsy", 0) //TURBOPACK unreachable
            ;
        } else {
            if ("TURBOPACK compile-time falsy", 0) //TURBOPACK unreachable
            ;
            this.rt.releaseAllInputs();
        }
    }
    // Attach the mouse surface (the console's screen canvas). Passing null
    // detaches. Re-binding a new element replaces the old listeners.
    bindCanvas(el) {
        if (el === this.canvas) return;
        if (this.canvas) {
            this.canvas.removeEventListener("mousemove", this.onCanvasMove);
            this.canvas.removeEventListener("mousedown", this.onCanvasDown);
            this.canvas.removeEventListener("mouseenter", this.onCanvasEnter);
            this.canvas.removeEventListener("mouseleave", this.onCanvasLeave);
            this.canvas.removeEventListener("contextmenu", this.onCanvasMenu);
        }
        this.canvas = el;
        if (el) {
            el.addEventListener("mousemove", this.onCanvasMove);
            el.addEventListener("mousedown", this.onCanvasDown);
            el.addEventListener("mouseenter", this.onCanvasEnter);
            el.addEventListener("mouseleave", this.onCanvasLeave);
            el.addEventListener("contextmenu", this.onCanvasMenu);
        }
    }
    // full teardown: detach listeners (window + canvas) and release input
    dispose() {
        this.setEnabled(false);
        this.bindCanvas(null);
    }
    // ---- handlers (structural shapes; also the headless test entry points) ----
    handleKeyDown(e) {
        if (!this.enabled) return;
        if (e.metaKey || e.ctrlKey || e.altKey) return; // shortcut chords stay with the host
        if (isTextField(e.target)) return; // text fields keep their keys
        const name = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$input$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["codeToKeyName"])(e.code);
        if (!name) return; // unmapped keys stay with the host
        e.preventDefault?.(); // the machine consumed this key
        this.rt.setKey(name, true);
    }
    handleKeyUp(e) {
        if (!this.enabled) return;
        const name = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$input$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["codeToKeyName"])(e.code);
        if (!name) return;
        this.rt.setKey(name, false); // releasing a never-pressed key is a no-op
    }
    handleMouseMove(e) {
        if (!this.enabled || !this.canvas) return;
        const p = clientToScreen(this.canvas.getBoundingClientRect(), e.clientX, e.clientY);
        if (p) this.rt.setMouse(p.x, p.y, true);
    }
    handleMouseDown(e) {
        if (!this.enabled || !this.canvas) return;
        e.preventDefault?.(); // no text selection / drag ghost over the console
        const p = clientToScreen(this.canvas.getBoundingClientRect(), e.clientX, e.clientY);
        if (p) this.rt.setMouse(p.x, p.y, true); // latch the press position first
        this.rt.pressMouse(e.button ?? 0);
    }
    handleMouseUp(e) {
        if (!this.enabled) return;
        this.rt.releaseMouse(e.button ?? 0);
    }
    handleEnter() {
        if (!this.enabled) return;
        this.rt.setMouseOver(true);
    }
    handleLeave() {
        if (!this.enabled) return;
        this.rt.setMouseOver(false);
    }
    handleContextMenu(e) {
        if (!this.enabled) return;
        e.preventDefault?.(); // right-click is machine input, not a browser menu
    }
    handleBlur() {
        // focus lost while enabled: the keyup stream is gone — drop holds
        this.rt.releaseAllInputs();
    }
}
}),
"[project]/src/shape-computer/Computer.tsx [app-ssr] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "Computer",
    ()=>Computer
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/ssr/react-jsx-dev-runtime.js [app-ssr] (ecmascript)");
// COMPUTER view — the virtual computer console (BASELINE §14, §15).
//
// Renders the SAME live Runtime the PROGRAM tab edits (shared through
// <RuntimeProvider>): machine status, control location, the virtual display
// framebuffer, and subsystem readouts. This view renders from the snapshot
// only — it never touches the editor's graph, and programs reach the screen
// exclusively through the VM's display interface (gfx commands → the
// runtime's framebuffer), never through React components.
//
// §15 — input: this console IS the machine's input surface. It owns one
// InputCapture bound to the shared Runtime and enables it exactly while
// this tab is the ACTIVE one: keyboard events (window-level) and mouse
// events (over the screen canvas) feed the VM's input hardware while the
// COMPUTER tab is showing, and switching away detaches the capture and
// releases held keys — editor keyboard shortcuts on the PROGRAM tab can
// never reach the virtual machine.
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/ssr/react.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$screen$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/shape-computer/screen.ts [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$useRuntime$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/shape-computer/useRuntime.tsx [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$ScreenCanvas$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/shape-computer/ScreenCanvas.tsx [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$input$2d$capture$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/shape-computer/input-capture.ts [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/shape-computer/evaluator.ts [app-ssr] (ecmascript)");
"use client";
;
;
;
;
;
;
;
const lastOf = (v)=>v && v.length ? (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["fmt"])(v[v.length - 1]) : "—";
const BTN_LABELS = [
    "L",
    "M",
    "R"
];
function Computer({ active }) {
    const { rt, snap } = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$useRuntime$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useRuntime"])();
    const cells = Object.keys(snap.mem).length;
    const pen = __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$screen$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["PALETTE"][snap.pen] ?? "#000000";
    // §17: disk readout — file count (+ directories), total bytes
    const fileEntries = snap.files.filter((f)=>f.type === "file");
    const dirEntries = snap.files.filter((f)=>f.type === "dir");
    const files = fileEntries.length;
    const dirs = dirEntries.length;
    const bytes = fileEntries.reduce((acc, f)=>acc + f.bytes, 0);
    // one capture per console, bound to the shared runtime; created once and
    // never replaced (useState as the one-time-allocation idiom, same as the
    // RuntimeProvider's Runtime)
    const [capture] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(()=>new __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$input$2d$capture$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["InputCapture"](rt));
    // tab focus = input focus: enabled exactly while this tab is showing;
    // disabling (or unmounting) detaches the listeners and releases held
    // keys/buttons (their keyup stream would be lost anyway)
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useEffect"])(()=>{
        capture.setEnabled(active);
        return ()=>{
            capture.setEnabled(false);
        };
    }, [
        capture,
        active
    ]);
    // full teardown if the console ever unmounts
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useEffect"])(()=>()=>capture.dispose(), [
        capture
    ]);
    const btns = snap.mouse.buttons.map((b)=>BTN_LABELS[b] ?? b).join(" ");
    const keyev = snap.inputTick ? snap.inputTick.downs.length ? snap.inputTick.downs.join(" ") : "—" : "—";
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
        className: "comp",
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("header", {
                className: "comp-hdr",
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                        className: "comp-title",
                        children: "COMPUTER"
                    }, void 0, false, {
                        fileName: "[project]/src/shape-computer/Computer.tsx",
                        lineNumber: 66,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                        className: "mc-meta",
                        children: "v0.1 · online"
                    }, void 0, false, {
                        fileName: "[project]/src/shape-computer/Computer.tsx",
                        lineNumber: 67,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                        className: "mc-spacer"
                    }, void 0, false, {
                        fileName: "[project]/src/shape-computer/Computer.tsx",
                        lineNumber: 68,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                        className: "mc-meta",
                        children: "virtual machine console"
                    }, void 0, false, {
                        fileName: "[project]/src/shape-computer/Computer.tsx",
                        lineNumber: 69,
                        columnNumber: 9
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/src/shape-computer/Computer.tsx",
                lineNumber: 65,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "comp-main",
                children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                    className: "comp-panel",
                    children: [
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
                            className: "comp-sec",
                            children: [
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                    className: "comp-sub",
                                    children: "STATUS"
                                }, void 0, false, {
                                    fileName: "[project]/src/shape-computer/Computer.tsx",
                                    lineNumber: 75,
                                    columnNumber: 13
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                    className: "comp-row",
                                    children: [
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                            className: "comp-k",
                                            children: "MACHINE"
                                        }, void 0, false, {
                                            fileName: "[project]/src/shape-computer/Computer.tsx",
                                            lineNumber: 77,
                                            columnNumber: 15
                                        }, this),
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                            className: `comp-v ${snap.status === "running" ? "comp-on" : "comp-dim"}`,
                                            children: snap.status.toUpperCase()
                                        }, void 0, false, {
                                            fileName: "[project]/src/shape-computer/Computer.tsx",
                                            lineNumber: 78,
                                            columnNumber: 15
                                        }, this)
                                    ]
                                }, void 0, true, {
                                    fileName: "[project]/src/shape-computer/Computer.tsx",
                                    lineNumber: 76,
                                    columnNumber: 13
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                    className: "comp-row",
                                    children: [
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                            className: "comp-k",
                                            children: "TICK"
                                        }, void 0, false, {
                                            fileName: "[project]/src/shape-computer/Computer.tsx",
                                            lineNumber: 83,
                                            columnNumber: 15
                                        }, this),
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                            className: "comp-v",
                                            children: snap.tickCount
                                        }, void 0, false, {
                                            fileName: "[project]/src/shape-computer/Computer.tsx",
                                            lineNumber: 84,
                                            columnNumber: 15
                                        }, this)
                                    ]
                                }, void 0, true, {
                                    fileName: "[project]/src/shape-computer/Computer.tsx",
                                    lineNumber: 82,
                                    columnNumber: 13
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                    className: "comp-row",
                                    children: [
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                            className: "comp-k",
                                            children: "RATE"
                                        }, void 0, false, {
                                            fileName: "[project]/src/shape-computer/Computer.tsx",
                                            lineNumber: 87,
                                            columnNumber: 15
                                        }, this),
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                            className: "comp-v",
                                            children: snap.clock.rate === 0 ? `MAX · ${snap.clock.budget}ms budget` : `${snap.clock.rate} ms/tick`
                                        }, void 0, false, {
                                            fileName: "[project]/src/shape-computer/Computer.tsx",
                                            lineNumber: 88,
                                            columnNumber: 15
                                        }, this)
                                    ]
                                }, void 0, true, {
                                    fileName: "[project]/src/shape-computer/Computer.tsx",
                                    lineNumber: 86,
                                    columnNumber: 13
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                    className: "comp-row",
                                    children: [
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                            className: "comp-k",
                                            children: "LOCATION"
                                        }, void 0, false, {
                                            fileName: "[project]/src/shape-computer/Computer.tsx",
                                            lineNumber: 95,
                                            columnNumber: 15
                                        }, this),
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                            className: "comp-v",
                                            children: snap.pc ?? "HALTED"
                                        }, void 0, false, {
                                            fileName: "[project]/src/shape-computer/Computer.tsx",
                                            lineNumber: 96,
                                            columnNumber: 15
                                        }, this)
                                    ]
                                }, void 0, true, {
                                    fileName: "[project]/src/shape-computer/Computer.tsx",
                                    lineNumber: 94,
                                    columnNumber: 13
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                    className: "comp-row",
                                    children: [
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                            className: "comp-k",
                                            children: "PEN"
                                        }, void 0, false, {
                                            fileName: "[project]/src/shape-computer/Computer.tsx",
                                            lineNumber: 99,
                                            columnNumber: 15
                                        }, this),
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                            className: "comp-v",
                                            children: [
                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("i", {
                                                    className: "comp-swatch",
                                                    style: {
                                                        background: pen
                                                    }
                                                }, void 0, false, {
                                                    fileName: "[project]/src/shape-computer/Computer.tsx",
                                                    lineNumber: 101,
                                                    columnNumber: 17
                                                }, this),
                                                snap.pen
                                            ]
                                        }, void 0, true, {
                                            fileName: "[project]/src/shape-computer/Computer.tsx",
                                            lineNumber: 100,
                                            columnNumber: 15
                                        }, this)
                                    ]
                                }, void 0, true, {
                                    fileName: "[project]/src/shape-computer/Computer.tsx",
                                    lineNumber: 98,
                                    columnNumber: 13
                                }, this)
                            ]
                        }, void 0, true, {
                            fileName: "[project]/src/shape-computer/Computer.tsx",
                            lineNumber: 74,
                            columnNumber: 11
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
                            className: "comp-sec",
                            children: [
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                    className: "comp-sub",
                                    children: "SCREEN"
                                }, void 0, false, {
                                    fileName: "[project]/src/shape-computer/Computer.tsx",
                                    lineNumber: 107,
                                    columnNumber: 13
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$ScreenCanvas$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Screen"], {
                                    fb: snap.screen,
                                    onCanvas: (el)=>capture.bindCanvas(el)
                                }, void 0, false, {
                                    fileName: "[project]/src/shape-computer/Computer.tsx",
                                    lineNumber: 108,
                                    columnNumber: 13
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                    className: "comp-screen-cap",
                                    children: "64 × 64 · fixed resolution · 16 colors"
                                }, void 0, false, {
                                    fileName: "[project]/src/shape-computer/Computer.tsx",
                                    lineNumber: 109,
                                    columnNumber: 13
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                    className: "comp-screen-cap",
                                    children: [
                                        "mouse + keys feed the machine",
                                        active ? " · input live" : " · switch here to type"
                                    ]
                                }, void 0, true, {
                                    fileName: "[project]/src/shape-computer/Computer.tsx",
                                    lineNumber: 110,
                                    columnNumber: 13
                                }, this)
                            ]
                        }, void 0, true, {
                            fileName: "[project]/src/shape-computer/Computer.tsx",
                            lineNumber: 106,
                            columnNumber: 11
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
                            className: "comp-sec",
                            children: [
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                    className: "comp-sub",
                                    children: "SUBSYSTEMS"
                                }, void 0, false, {
                                    fileName: "[project]/src/shape-computer/Computer.tsx",
                                    lineNumber: 116,
                                    columnNumber: 13
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                    className: "comp-row",
                                    children: [
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                            className: "comp-k",
                                            children: "CPU"
                                        }, void 0, false, {
                                            fileName: "[project]/src/shape-computer/Computer.tsx",
                                            lineNumber: 118,
                                            columnNumber: 15
                                        }, this),
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                            className: "comp-v",
                                            children: snap.pc ?? "HALTED"
                                        }, void 0, false, {
                                            fileName: "[project]/src/shape-computer/Computer.tsx",
                                            lineNumber: 119,
                                            columnNumber: 15
                                        }, this)
                                    ]
                                }, void 0, true, {
                                    fileName: "[project]/src/shape-computer/Computer.tsx",
                                    lineNumber: 117,
                                    columnNumber: 13
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                    className: "comp-row",
                                    children: [
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                            className: "comp-k",
                                            children: "MEMORY"
                                        }, void 0, false, {
                                            fileName: "[project]/src/shape-computer/Computer.tsx",
                                            lineNumber: 122,
                                            columnNumber: 15
                                        }, this),
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                            className: "comp-v",
                                            children: [
                                                cells,
                                                " ",
                                                cells === 1 ? "cell" : "cells"
                                            ]
                                        }, void 0, true, {
                                            fileName: "[project]/src/shape-computer/Computer.tsx",
                                            lineNumber: 123,
                                            columnNumber: 15
                                        }, this)
                                    ]
                                }, void 0, true, {
                                    fileName: "[project]/src/shape-computer/Computer.tsx",
                                    lineNumber: 121,
                                    columnNumber: 13
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                    className: "comp-row",
                                    children: [
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                            className: "comp-k",
                                            children: "DISK"
                                        }, void 0, false, {
                                            fileName: "[project]/src/shape-computer/Computer.tsx",
                                            lineNumber: 126,
                                            columnNumber: 15
                                        }, this),
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                            className: "comp-v",
                                            children: files === 0 && dirs === 0 ? "—" : `${files} ${files === 1 ? "file" : "files"}` + (dirs ? ` + ${dirs} ${dirs === 1 ? "dir" : "dirs"}` : "") + (bytes ? ` · ${(bytes / 1024).toFixed(1)}K` : "")
                                        }, void 0, false, {
                                            fileName: "[project]/src/shape-computer/Computer.tsx",
                                            lineNumber: 127,
                                            columnNumber: 15
                                        }, this)
                                    ]
                                }, void 0, true, {
                                    fileName: "[project]/src/shape-computer/Computer.tsx",
                                    lineNumber: 125,
                                    columnNumber: 13
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                    className: "comp-row",
                                    children: [
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                            className: "comp-k",
                                            children: "INPUT"
                                        }, void 0, false, {
                                            fileName: "[project]/src/shape-computer/Computer.tsx",
                                            lineNumber: 135,
                                            columnNumber: 15
                                        }, this),
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                            className: "comp-v",
                                            children: snap.keys.length ? snap.keys.join(" ") : "—"
                                        }, void 0, false, {
                                            fileName: "[project]/src/shape-computer/Computer.tsx",
                                            lineNumber: 136,
                                            columnNumber: 15
                                        }, this)
                                    ]
                                }, void 0, true, {
                                    fileName: "[project]/src/shape-computer/Computer.tsx",
                                    lineNumber: 134,
                                    columnNumber: 13
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                    className: "comp-row",
                                    children: [
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                            className: "comp-k",
                                            children: "MOUSE"
                                        }, void 0, false, {
                                            fileName: "[project]/src/shape-computer/Computer.tsx",
                                            lineNumber: 139,
                                            columnNumber: 15
                                        }, this),
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                            className: "comp-v",
                                            children: [
                                                snap.mouse.x,
                                                ",",
                                                snap.mouse.y,
                                                snap.mouse.over ? "" : " · off"
                                            ]
                                        }, void 0, true, {
                                            fileName: "[project]/src/shape-computer/Computer.tsx",
                                            lineNumber: 140,
                                            columnNumber: 15
                                        }, this)
                                    ]
                                }, void 0, true, {
                                    fileName: "[project]/src/shape-computer/Computer.tsx",
                                    lineNumber: 138,
                                    columnNumber: 13
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                    className: "comp-row",
                                    children: [
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                            className: "comp-k",
                                            children: "BTN"
                                        }, void 0, false, {
                                            fileName: "[project]/src/shape-computer/Computer.tsx",
                                            lineNumber: 145,
                                            columnNumber: 15
                                        }, this),
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                            className: "comp-v",
                                            children: btns || "—"
                                        }, void 0, false, {
                                            fileName: "[project]/src/shape-computer/Computer.tsx",
                                            lineNumber: 146,
                                            columnNumber: 15
                                        }, this)
                                    ]
                                }, void 0, true, {
                                    fileName: "[project]/src/shape-computer/Computer.tsx",
                                    lineNumber: 144,
                                    columnNumber: 13
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                    className: "comp-row",
                                    children: [
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                            className: "comp-k",
                                            children: "KEYEV"
                                        }, void 0, false, {
                                            fileName: "[project]/src/shape-computer/Computer.tsx",
                                            lineNumber: 149,
                                            columnNumber: 15
                                        }, this),
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                            className: "comp-v",
                                            children: keyev
                                        }, void 0, false, {
                                            fileName: "[project]/src/shape-computer/Computer.tsx",
                                            lineNumber: 150,
                                            columnNumber: 15
                                        }, this)
                                    ]
                                }, void 0, true, {
                                    fileName: "[project]/src/shape-computer/Computer.tsx",
                                    lineNumber: 148,
                                    columnNumber: 13
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                    className: "comp-row",
                                    children: [
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                            className: "comp-k",
                                            children: "OUTPUT"
                                        }, void 0, false, {
                                            fileName: "[project]/src/shape-computer/Computer.tsx",
                                            lineNumber: 153,
                                            columnNumber: 15
                                        }, this),
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                            className: "comp-v",
                                            children: lastOf(snap.last?.outs)
                                        }, void 0, false, {
                                            fileName: "[project]/src/shape-computer/Computer.tsx",
                                            lineNumber: 154,
                                            columnNumber: 15
                                        }, this)
                                    ]
                                }, void 0, true, {
                                    fileName: "[project]/src/shape-computer/Computer.tsx",
                                    lineNumber: 152,
                                    columnNumber: 13
                                }, this)
                            ]
                        }, void 0, true, {
                            fileName: "[project]/src/shape-computer/Computer.tsx",
                            lineNumber: 115,
                            columnNumber: 11
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
                            className: "comp-sec",
                            children: [
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                    className: "comp-sub",
                                    children: "PLANNED"
                                }, void 0, false, {
                                    fileName: "[project]/src/shape-computer/Computer.tsx",
                                    lineNumber: 159,
                                    columnNumber: 13
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                    className: "comp-plan",
                                    children: "stored-program cpu"
                                }, void 0, false, {
                                    fileName: "[project]/src/shape-computer/Computer.tsx",
                                    lineNumber: 160,
                                    columnNumber: 13
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                    className: "comp-note",
                                    children: "the same machine as the PROGRAM tab — programs draw on the screen only through the VM's display commands (gfx nodes), and read the keyboard/mouse/clock only through the VM's input hardware (in nodes, channels KEY / KEYEV / MOUSE / TIME), never through the interface itself"
                                }, void 0, false, {
                                    fileName: "[project]/src/shape-computer/Computer.tsx",
                                    lineNumber: 161,
                                    columnNumber: 13
                                }, this)
                            ]
                        }, void 0, true, {
                            fileName: "[project]/src/shape-computer/Computer.tsx",
                            lineNumber: 158,
                            columnNumber: 11
                        }, this)
                    ]
                }, void 0, true, {
                    fileName: "[project]/src/shape-computer/Computer.tsx",
                    lineNumber: 73,
                    columnNumber: 9
                }, this)
            }, void 0, false, {
                fileName: "[project]/src/shape-computer/Computer.tsx",
                lineNumber: 72,
                columnNumber: 7
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/src/shape-computer/Computer.tsx",
        lineNumber: 64,
        columnNumber: 5
    }, this);
}
}),
"[project]/src/shape-computer/ShapeComputer.tsx [app-ssr] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "ShapeComputer",
    ()=>ShapeComputer
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/ssr/react-jsx-dev-runtime.js [app-ssr] (ecmascript)");
// App shell for POLIAC: hosts the view tabs (PROGRAM / COMPUTER).
//
// Design notes (architecture record: docs/BASELINE.md):
// - Every view stays MOUNTED while hidden (`.sc-view.is-hidden { display:none }`),
//   so the editor's program graph and the Runtime's live state (variables,
//   displays, held keys, running LOOP) survive tab switches. A running LOOP
//   keeps ticking in the background — switching tabs never resets anything.
// - Each view receives `active` (its tab is the showing one) and gates its
//   GLOBAL listeners on it (§15): the COMPUTER console enables the VM's
//   input capture exactly while active — the editor's keyboard shortcuts
//   (Delete, Ctrl+Enter, arrows) can never become machine input, and no
//   editor shortcut fires while the editor is hidden.
// - Tabs are data-driven: register future computer features as new TABS/VIEWS
//   entries; the shell needs no other changes.
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/ssr/react.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$Machine$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/shape-computer/Machine.tsx [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$Computer$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/shape-computer/Computer.tsx [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$useRuntime$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/shape-computer/useRuntime.tsx [app-ssr] (ecmascript)");
"use client";
;
;
;
;
;
// Registry of views — add a tab id here and a component in VIEWS below.
// Every view receives `active` and decides for itself what visibility means
// (the console turns input capture on; the editor mutes its shortcuts).
const TABS = [
    {
        id: "program",
        label: "PROGRAM",
        glyph: "◈",
        hint: "visual program editor"
    },
    {
        id: "computer",
        label: "COMPUTER",
        glyph: "▦",
        hint: "virtual computer console"
    }
];
const VIEWS = {
    program: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$Machine$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Machine"],
    computer: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$Computer$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Computer"]
};
function ShapeComputer() {
    const [tab, setTab] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])("program");
    const active = TABS.find((t)=>t.id === tab);
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$useRuntime$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["RuntimeProvider"], {
        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
            className: "sc",
            children: [
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("nav", {
                    className: "sc-tabs",
                    role: "tablist",
                    "aria-label": "POLIAC views",
                    children: [
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                            className: "sc-brand",
                            children: [
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("i", {
                                    className: "sc-brand-dot"
                                }, void 0, false, {
                                    fileName: "[project]/src/shape-computer/ShapeComputer.tsx",
                                    lineNumber: 54,
                                    columnNumber: 38
                                }, this),
                                "POLIAC"
                            ]
                        }, void 0, true, {
                            fileName: "[project]/src/shape-computer/ShapeComputer.tsx",
                            lineNumber: 54,
                            columnNumber: 11
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                            className: "sc-tabs-sep"
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/ShapeComputer.tsx",
                            lineNumber: 55,
                            columnNumber: 11
                        }, this),
                        TABS.map((t)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                type: "button",
                                role: "tab",
                                "aria-selected": tab === t.id,
                                className: `sc-tab ${tab === t.id ? "is-on" : ""}`,
                                onClick: ()=>setTab(t.id),
                                title: t.hint,
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                        className: "sc-tab-glyph",
                                        children: t.glyph
                                    }, void 0, false, {
                                        fileName: "[project]/src/shape-computer/ShapeComputer.tsx",
                                        lineNumber: 66,
                                        columnNumber: 15
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                        className: "sc-tab-label",
                                        children: t.label
                                    }, void 0, false, {
                                        fileName: "[project]/src/shape-computer/ShapeComputer.tsx",
                                        lineNumber: 67,
                                        columnNumber: 15
                                    }, this)
                                ]
                            }, t.id, true, {
                                fileName: "[project]/src/shape-computer/ShapeComputer.tsx",
                                lineNumber: 57,
                                columnNumber: 13
                            }, this)),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                            className: "mc-spacer"
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/ShapeComputer.tsx",
                            lineNumber: 70,
                            columnNumber: 11
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                            className: "sc-tabs-meta",
                            children: active ? active.hint : ""
                        }, void 0, false, {
                            fileName: "[project]/src/shape-computer/ShapeComputer.tsx",
                            lineNumber: 71,
                            columnNumber: 11
                        }, this)
                    ]
                }, void 0, true, {
                    fileName: "[project]/src/shape-computer/ShapeComputer.tsx",
                    lineNumber: 53,
                    columnNumber: 9
                }, this),
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                    className: "sc-body",
                    children: TABS.map((t)=>{
                        const View = VIEWS[t.id];
                        const on = tab === t.id;
                        return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
                            role: "tabpanel",
                            "aria-label": t.label,
                            className: `sc-view ${on ? "" : "is-hidden"}`,
                            children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(View, {
                                active: on
                            }, void 0, false, {
                                fileName: "[project]/src/shape-computer/ShapeComputer.tsx",
                                lineNumber: 85,
                                columnNumber: 17
                            }, this)
                        }, t.id, false, {
                            fileName: "[project]/src/shape-computer/ShapeComputer.tsx",
                            lineNumber: 79,
                            columnNumber: 15
                        }, this);
                    })
                }, void 0, false, {
                    fileName: "[project]/src/shape-computer/ShapeComputer.tsx",
                    lineNumber: 74,
                    columnNumber: 9
                }, this)
            ]
        }, void 0, true, {
            fileName: "[project]/src/shape-computer/ShapeComputer.tsx",
            lineNumber: 52,
            columnNumber: 7
        }, this)
    }, void 0, false, {
        fileName: "[project]/src/shape-computer/ShapeComputer.tsx",
        lineNumber: 51,
        columnNumber: 5
    }, this);
}
}),
"[project]/src/app/page.tsx [app-ssr] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "default",
    ()=>Home
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/ssr/react-jsx-dev-runtime.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$ShapeComputer$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/shape-computer/ShapeComputer.tsx [app-ssr] (ecmascript)");
'use client';
;
;
;
function Home() {
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$ShapeComputer$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["ShapeComputer"], {}, void 0, false, {
        fileName: "[project]/src/app/page.tsx",
        lineNumber: 7,
        columnNumber: 10
    }, this);
}
}),
];

//# sourceMappingURL=%5Broot-of-the-server%5D__495a5e6b._.js.map