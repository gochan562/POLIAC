module.exports = [
"[project]/src/components/docs/canvas.tsx [app-ssr] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "NodeCanvas",
    ()=>NodeCanvas,
    "useTickWave",
    ()=>useTickWave,
    "viewBoxFor",
    ()=>viewBoxFor
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/ssr/react-jsx-dev-runtime.js [app-ssr] (ecmascript)");
// NodeCanvas: a faithful, read-only replica of the machine's editor canvas
// (src/shape-computer/Machine.tsx). Same shapes, same colors, same port
// geometry, same wire curves. The docs use it for every diagram, and the
// interactive Runner renders its live ticks through it, so what a reader
// sees here is exactly what the machine draws.
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/ssr/react.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/shape-computer/evaluator.ts [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$isa$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/shape-computer/isa.ts [app-ssr] (ecmascript)");
"use client";
;
;
;
;
const FILL = "#0d1626";
const DARK = "#08131f";
const GRID = "#1a2433";
const LABEL = {
    fontSize: 11,
    fontWeight: 600
};
const LABEL_SM = {
    fontSize: 8,
    fontWeight: 700,
    letterSpacing: "0.15em"
};
// effective value of a node for rendering: what the machine would draw
// (produced value of this tick wins, else the node's own constant)
const eff = (n1, produced)=>produced?.[n1.id] ?? n1.value;
const opLabel = (op)=>{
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
// stroke color per kind (mirrors Machine.tsx)const strokeOf = (n: Node): string =>
n.kind === "value" ? n.value ? __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"][n.value.valueType] : __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].op : n.kind === "read" ? __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].read : n.kind === "write" ? __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].write : n.kind === "load" ? __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].load : n.kind === "store" ? __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].store : n.kind === "file" ? __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].file : n.kind === "in" ? __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].in : n.kind === "if" ? __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].if : n.kind === "label" ? __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].label : n.kind === "jump" ? __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].jump : n.kind === "jumpif" ? __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].jumpif : n.kind === "display" ? __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].display : n.kind === "xy" ? __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].xy : n.kind === "gfx" ? __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].gfx : n.kind === "gate" ? __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].gate : n.kind === "dff" ? __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].dff : n.kind === "reg" ? __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].reg : n.kind === "mux" ? __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].mux : n.kind === "demux" ? __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].demux : n.kind === "split" ? __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].split : n.kind === "join" ? __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].join : n.kind === "slice" ? __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].slice : n.kind === "pin" ? __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].pin : n.kind === "comp" ? __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].comp : __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].op;
// port geometry with render-time values (value circles resize with data)
const portOf = (n1, p, v, defs)=>{
    if (n1.kind === "value" || n1.kind === "read") {
        const r = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["dia"])(v ?? n1.value) / 2;
        return p === "out" ? {
            x: n1.x + r,
            y: n1.y
        } : {
            x: n1.x,
            y: n1.y
        };
    }
    if (n1.kind === "in") {
        return p === "out" ? {
            x: n1.x + 20,
            y: n1.y
        } : {
            x: n1.x,
            y: n1.y
        };
    }
    if (n1.kind === "operator") {
        if (p === "A") return {
            x: n1.x,
            y: n1.y - 28
        };
        if (p === "B") return {
            x: n1.x,
            y: n1.y + 28
        };
        return {
            x: n1.x + 28,
            y: n1.y
        };
    }
    if (n1.kind === "if") {
        if (p === "in") return {
            x: n1.x - 32,
            y: n1.y
        };
        if (p === "A") return {
            x: n1.x,
            y: n1.y - 32
        };
        if (p === "B") return {
            x: n1.x,
            y: n1.y + 32
        };
        return {
            x: n1.x + 32,
            y: n1.y
        };
    }
    if (n1.kind === "xy") {
        if (p === "A") return {
            x: n1.x,
            y: n1.y - 28
        };
        if (p === "B") return {
            x: n1.x,
            y: n1.y + 28
        };
        return {
            x: n1.x,
            y: n1.y
        };
    }
    if (n1.kind === "load") {
        if (p === "A") return {
            x: n1.x - 32,
            y: n1.y
        };
        return {
            x: n1.x + 32,
            y: n1.y
        };
    }
    if (n1.kind === "store") {
        if (p === "A") return {
            x: n1.x,
            y: n1.y - 32
        };
        if (p === "B") return {
            x: n1.x,
            y: n1.y + 32
        };
        return {
            x: n1.x,
            y: n1.y
        };
    }
    if (n1.kind === "file") {
        if (p === "A") return {
            x: n1.x - 36,
            y: n1.y
        };
        if (p === "B") return {
            x: n1.x,
            y: n1.y - 36
        };
        return {
            x: n1.x + 36,
            y: n1.y
        };
    }
    if (n1.kind === "label") {
        return p === "out" ? {
            x: n1.x + 38,
            y: n1.y
        } : {
            x: n1.x,
            y: n1.y
        };
    }
    if (n1.kind === "jump") {
        if (p === "in") return {
            x: n1.x - 38,
            y: n1.y
        };
        if (p === "A") return {
            x: n1.x,
            y: n1.y - 24
        };
        return {
            x: n1.x,
            y: n1.y
        };
    }
    if (n1.kind === "jumpif") {
        if (p === "in") return {
            x: n1.x - 32,
            y: n1.y
        };
        if (p === "A") return {
            x: n1.x,
            y: n1.y - 32
        };
        if (p === "B") return {
            x: n1.x,
            y: n1.y + 32
        };
        return {
            x: n1.x,
            y: n1.y
        };
    }
    if (n1.kind === "gfx") {
        const h = 34;
        if (p === "A") return {
            x: n1.x,
            y: n1.y - h
        };
        if (p === "B") return {
            x: n1.x,
            y: n1.y + h
        };
        if (p === "C") return {
            x: n1.x - h,
            y: n1.y - h * 0.66
        };
        if (p === "in") return {
            x: n1.x - h,
            y: n1.y + h * 0.66
        };
        return {
            x: n1.x + h,
            y: n1.y
        };
    }
    // ---- hardware primitives (ISA v3), same geometry as the machine ----
    if (n1.kind === "gate") {
        const h = 24;
        if (n1.op === "not") return p === "in" ? {
            x: n1.x - h,
            y: n1.y
        } : {
            x: n1.x + h,
            y: n1.y
        };
        if (p === "A") return {
            x: n1.x,
            y: n1.y - h
        };
        if (p === "B") return {
            x: n1.x,
            y: n1.y + h
        };
        return {
            x: n1.x + h,
            y: n1.y
        };
    }
    if (n1.kind === "dff" || n1.kind === "reg") {
        const w = 40;
        if (p === "A") return {
            x: n1.x - w,
            y: n1.y - 12
        };
        if (p === "B") return {
            x: n1.x - w,
            y: n1.y + 12
        };
        if (p === "nQ") return {
            x: n1.x + w,
            y: n1.y + 12
        };
        return {
            x: n1.x + w,
            y: n1.y - 12
        };
    }
    if (n1.kind === "mux") {
        const h = 28;
        if (p === "in") return {
            x: n1.x - h,
            y: n1.y
        };
        if (p === "A") return {
            x: n1.x,
            y: n1.y - h
        };
        if (p === "B") return {
            x: n1.x,
            y: n1.y + h
        };
        return {
            x: n1.x + h,
            y: n1.y
        };
    }
    if (n1.kind === "demux") {
        const h = 28;
        if (p === "in") return {
            x: n1.x - h,
            y: n1.y
        };
        if (p === "A") return {
            x: n1.x,
            y: n1.y - h
        };
        if (p === "Y1") return {
            x: n1.x + h,
            y: n1.y + 14
        };
        return {
            x: n1.x + h,
            y: n1.y - 14
        };
    }
    if (n1.kind === "split") {
        if (p === "in") return {
            x: n1.x - 32,
            y: n1.y
        };
        const w = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$isa$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["isBusWidth"])(n1.width) ? n1.width : 1;
        const i = /^b\d+$/.test(p) ? Number(p.slice(1)) : 0;
        return {
            x: n1.x + 32,
            y: n1.y + (i - (w - 1) / 2) * 12
        };
    }
    if (n1.kind === "join") {
        if (p === "A") return {
            x: n1.x - 28,
            y: n1.y - 14
        };
        if (p === "B") return {
            x: n1.x - 28,
            y: n1.y + 14
        };
        return {
            x: n1.x + 36,
            y: n1.y
        };
    }
    if (n1.kind === "slice") {
        return p === "in" ? {
            x: n1.x - 32,
            y: n1.y
        } : {
            x: n1.x + 32,
            y: n1.y
        };
    }
    if (n1.kind === "pin") {
        return p === "in" ? {
            x: n1.x - 28,
            y: n1.y
        } : {
            x: n1.x + 28,
            y: n1.y
        };
    }
    if (n1.kind === "comp") {
        const def = defs?.find((d)=>d.id === n1.ref);
        const ins = (def?.nodes ?? []).filter((m)=>m.kind === "pin" && m.dir === "in");
        const outs = (def?.nodes ?? []).filter((m)=>m.kind === "pin" && m.dir === "out");
        const on = p === "in" ? ins : outs;
        const i = Math.max(0, on.findIndex((m)=>m.name === p));
        return {
            x: n1.x + (p === "in" ? -54 : 54),
            y: n1.y + (i - (Math.max(on.length, 1) - 1) / 2) * 22
        };
    }
    // print / write / display
    if (p === "in") return {
        x: n1.x - 32,
        y: n1.y
    };
    return {
        x: n1.x,
        y: n1.y
    };
};
function viewBoxFor(nodes, produced) {
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    const grow = (x, y)=>{
        minX = Math.min(minX, x);
        minY = Math.min(minY, y);
        maxX = Math.max(maxX, x);
        maxY = Math.max(maxY, y);
    };
    for (const n1 of nodes){
        const v = eff(n1, produced);
        const r = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["dia"])(v) / 2;
        const kinds = {
            big: n1.kind === "value" || n1.kind === "read",
            square: n1.kind === "store" || n1.kind === "xy",
            wide: n1.kind === "label" || n1.kind === "jump" || n1.kind === "load" || n1.kind === "display" || n1.kind === "file" || n1.kind === "print" || n1.kind === "write" || n1.kind === "gfx" || n1.kind === "operator" || n1.kind === "if" || n1.kind === "jumpif"
        };
        if (kinds.big) {
            grow(n1.x - r, n1.y - r);
            grow(n1.x + r + 8, n1.y + r);
        } else if (n1.kind === "in") {
            grow(n1.x - 22, n1.y - 22);
            grow(n1.x + 30, n1.y + 22);
        } else if (kinds.square) {
            grow(n1.x - 34, n1.y - 34);
            grow(n1.x + 34, n1.y + 34);
        } else if (n1.kind === "file") {
            grow(n1.x - 42, n1.y - 40);
            grow(n1.x + 42, n1.y + 40);
        } else if (n1.kind === "label") {
            grow(n1.x - 44, n1.y - 30);
            grow(n1.x + 42, n1.y + 16);
        } else if (n1.kind === "jump") {
            grow(n1.x - 40, n1.y - 26);
            grow(n1.x + 40, n1.y + 18);
        } else if (n1.kind === "gfx") {
            grow(n1.x - 36, n1.y - 36);
            grow(n1.x + 36, n1.y + 36);
        } else if (n1.kind === "gate") {
            grow(n1.x - 32, n1.y - 32);
            grow(n1.x + 32, n1.y + 32);
        } else if (n1.kind === "dff" || n1.kind === "reg") {
            grow(n1.x - 48, n1.y - 34);
            grow(n1.x + 48, n1.y + 34);
        } else if (n1.kind === "mux" || n1.kind === "demux") {
            grow(n1.x - 40, n1.y - 36);
            grow(n1.x + 40, n1.y + 36);
        } else if (n1.kind === "split") {
            const bw = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$isa$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["isBusWidth"])(n1.width) ? n1.width : 1;
            const half = Math.max(48, bw * 12 + 12) / 2;
            grow(n1.x - 38, n1.y - half - 6);
            grow(n1.x + 38, n1.y + half + 6);
        } else if (n1.kind === "join") {
            grow(n1.x - 38, n1.y - 34);
            grow(n1.x + 42, n1.y + 34);
        } else if (n1.kind === "slice" || n1.kind === "pin") {
            grow(n1.x - 36, n1.y - 26);
            grow(n1.x + 36, n1.y + 26);
        } else if (n1.kind === "comp") {
            grow(n1.x - 58, n1.y - 70);
            grow(n1.x + 58, n1.y + 70);
        } else {
            grow(n1.x - 46, n1.y - 40);
            grow(n1.x + 46, n1.y + 40);
        }
        // compute nodes may grow a produced bubble to the right
        if (n1.kind === "operator" || n1.kind === "if" || n1.kind === "gate" || n1.kind === "mux" || n1.kind === "join") {
            const h = n1.kind === "operator" ? 28 : n1.kind === "gate" ? 24 : n1.kind === "join" ? 36 : n1.kind === "mux" ? 46 : 32;
            if (produced?.[n1.id]) grow(n1.x + h + 18 + (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["dia"])(produced[n1.id]) / 2 + 4, n1.y);
        }
    }
    if (!nodes.length) return "0 0 400 200";
    return `${Math.round(minX - 30)} ${Math.round(minY - 34)} ${Math.round(maxX - minX + 148)} ${Math.round(maxY - minY + 62)}`;
}
function NodeCanvas({ uid, nodes, conns, defs, activeNodes, activeConns, produced, displays, xyPos, hotPorts, portLabels, regions, entryLabel, maxWidth, className }) {
    const nodeById = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useMemo"])(()=>new Map(nodes.map((n1)=>[
                n1.id,
                n1
            ])), [
        nodes
    ]);
    const vb = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useMemo"])(()=>viewBoxFor(nodes, produced), [
        nodes,
        produced
    ]);
    const gid = `pd-grid-${uid}`;
    const mk = `pd-arr-${uid}`;
    const mka = `pd-arr-a-${uid}`;
    const isHot = (n1, p)=>hotPorts?.has(`${n1.id}:${p}`) ?? false;
    const portCircle = (n1, p, color, key)=>{
        // portOf returns absolute coords; this circle renders inside the node's
        // translated group, so subtract the node origin (mirrors Machine.tsx)
        const pos = portOf(n1, p, eff(n1, produced), defs);
        const lx = pos.x - n1.x;
        const ly = pos.y - n1.y;
        const hot = p !== "out" && isHot(n1, p);
        return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("g", {
            children: [
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("circle", {
                    cx: lx,
                    cy: ly,
                    r: hot ? 7.5 : 6,
                    fill: DARK,
                    stroke: hot ? "#ffffff" : color,
                    strokeWidth: 1.5
                }, void 0, false, {
                    fileName: "[project]/src/components/docs/canvas.tsx",
                    lineNumber: 282,
                    columnNumber: 9
                }, this),
                portLabels && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("text", {
                    x: lx + (p === "out" ? 10 : p === "A" ? 0 : p === "B" ? 0 : -11),
                    y: ly + (p === "A" ? -9 : p === "B" ? 15 : 3),
                    textAnchor: "middle",
                    fontSize: 6.5,
                    fill: color,
                    opacity: 0.85,
                    children: p === "out" ? "out" : p
                }, void 0, false, {
                    fileName: "[project]/src/components/docs/canvas.tsx",
                    lineNumber: 284,
                    columnNumber: 11
                }, this)
            ]
        }, key ?? p, true, {
            fileName: "[project]/src/components/docs/canvas.tsx",
            lineNumber: 281,
            columnNumber: 7
        }, this);
    };
    const renderNode = (n1)=>{
        const v = eff(n1, produced);
        const pv = produced?.[n1.id];
        const stroke = strokeOf(n1);
        const act = activeNodes?.has(n1.id) ?? false;
        const halo = act ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("circle", {
            r: 40,
            fill: "none",
            stroke: stroke,
            strokeWidth: "0.6",
            opacity: "0.5",
            className: "pd-halo"
        }, void 0, false, {
            fileName: "[project]/src/components/docs/canvas.tsx",
            lineNumber: 299,
            columnNumber: 24
        }, this) : null;
        const body = (()=>{
            switch(n1.kind){
                case "value":
                    {
                        const r = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["dia"])(v ?? n1.value) / 2;
                        return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Fragment"], {
                            children: [
                                halo,
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("circle", {
                                    r: r,
                                    fill: stroke,
                                    stroke: stroke,
                                    strokeWidth: "1",
                                    opacity: "0.95"
                                }, void 0, false, {
                                    fileName: "[project]/src/components/docs/canvas.tsx",
                                    lineNumber: 308,
                                    columnNumber: 15
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("text", {
                                    textAnchor: "middle",
                                    dy: "0.35em",
                                    style: LABEL,
                                    fill: DARK,
                                    children: (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["fmt"])(v ?? n1.value)
                                }, void 0, false, {
                                    fileName: "[project]/src/components/docs/canvas.tsx",
                                    lineNumber: 309,
                                    columnNumber: 15
                                }, this),
                                portCircle(n1, "out", stroke)
                            ]
                        }, void 0, true);
                    }
                case "read":
                    {
                        const cv = v ?? n1.value;
                        const r = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["dia"])(cv) / 2;
                        return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Fragment"], {
                            children: [
                                halo,
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("circle", {
                                    r: r,
                                    fill: stroke,
                                    stroke: stroke,
                                    strokeWidth: "1",
                                    opacity: "0.95"
                                }, void 0, false, {
                                    fileName: "[project]/src/components/docs/canvas.tsx",
                                    lineNumber: 320,
                                    columnNumber: 15
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("text", {
                                    textAnchor: "middle",
                                    dy: "-0.1em",
                                    style: LABEL_SM,
                                    fill: DARK,
                                    children: n1.name ?? "_"
                                }, void 0, false, {
                                    fileName: "[project]/src/components/docs/canvas.tsx",
                                    lineNumber: 321,
                                    columnNumber: 15
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("text", {
                                    textAnchor: "middle",
                                    dy: "1em",
                                    style: LABEL,
                                    fill: DARK,
                                    children: (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["fmt"])(cv)
                                }, void 0, false, {
                                    fileName: "[project]/src/components/docs/canvas.tsx",
                                    lineNumber: 322,
                                    columnNumber: 15
                                }, this),
                                portCircle(n1, "out", stroke)
                            ]
                        }, void 0, true);
                    }
                case "in":
                    {
                        const hot = act;
                        return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Fragment"], {
                            children: [
                                halo,
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("circle", {
                                    r: 20,
                                    fill: hot ? stroke : FILL,
                                    stroke: stroke,
                                    strokeWidth: "1.5",
                                    opacity: hot ? 0.95 : 0.6
                                }, void 0, false, {
                                    fileName: "[project]/src/components/docs/canvas.tsx",
                                    lineNumber: 332,
                                    columnNumber: 15
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("text", {
                                    textAnchor: "middle",
                                    dy: "-0.1em",
                                    style: LABEL_SM,
                                    fill: hot ? DARK : stroke,
                                    children: (n1.name ?? "?").slice(0, 10)
                                }, void 0, false, {
                                    fileName: "[project]/src/components/docs/canvas.tsx",
                                    lineNumber: 333,
                                    columnNumber: 15
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("text", {
                                    textAnchor: "middle",
                                    dy: "1em",
                                    style: LABEL,
                                    fill: hot ? DARK : stroke,
                                    children: hot ? "1" : "0"
                                }, void 0, false, {
                                    fileName: "[project]/src/components/docs/canvas.tsx",
                                    lineNumber: 334,
                                    columnNumber: 15
                                }, this),
                                portCircle(n1, "out", stroke)
                            ]
                        }, void 0, true);
                    }
                case "label":
                    {
                        return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Fragment"], {
                            children: [
                                halo,
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("rect", {
                                    x: -42,
                                    y: -14,
                                    width: 84,
                                    height: 28,
                                    rx: "2",
                                    fill: FILL,
                                    stroke: stroke,
                                    strokeWidth: "1.25"
                                }, void 0, false, {
                                    fileName: "[project]/src/components/docs/canvas.tsx",
                                    lineNumber: 343,
                                    columnNumber: 15
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("text", {
                                    textAnchor: "middle",
                                    dy: "0.35em",
                                    style: LABEL_SM,
                                    fill: stroke,
                                    children: [
                                        "⚑ ",
                                        n1.name ?? "?"
                                    ]
                                }, void 0, true, {
                                    fileName: "[project]/src/components/docs/canvas.tsx",
                                    lineNumber: 344,
                                    columnNumber: 15
                                }, this),
                                entryLabel === n1.name && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("text", {
                                    textAnchor: "middle",
                                    y: -22,
                                    style: LABEL_SM,
                                    fill: stroke,
                                    children: "entry"
                                }, void 0, false, {
                                    fileName: "[project]/src/components/docs/canvas.tsx",
                                    lineNumber: 346,
                                    columnNumber: 17
                                }, this),
                                portCircle(n1, "out", stroke)
                            ]
                        }, void 0, true);
                    }
                case "jump":
                    {
                        return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Fragment"], {
                            children: [
                                halo,
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("rect", {
                                    x: -38,
                                    y: -16,
                                    width: 76,
                                    height: 32,
                                    rx: "1",
                                    fill: FILL,
                                    stroke: stroke,
                                    strokeWidth: "1.25"
                                }, void 0, false, {
                                    fileName: "[project]/src/components/docs/canvas.tsx",
                                    lineNumber: 356,
                                    columnNumber: 15
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("text", {
                                    textAnchor: "middle",
                                    dy: "-0.15em",
                                    style: LABEL_SM,
                                    fill: stroke,
                                    children: "JUMP"
                                }, void 0, false, {
                                    fileName: "[project]/src/components/docs/canvas.tsx",
                                    lineNumber: 357,
                                    columnNumber: 15
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("text", {
                                    textAnchor: "middle",
                                    dy: "1em",
                                    style: LABEL,
                                    fill: stroke,
                                    children: "↪"
                                }, void 0, false, {
                                    fileName: "[project]/src/components/docs/canvas.tsx",
                                    lineNumber: 358,
                                    columnNumber: 15
                                }, this),
                                portCircle(n1, "in", stroke),
                                portCircle(n1, "A", stroke)
                            ]
                        }, void 0, true);
                    }
                case "jumpif":
                    {
                        return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Fragment"], {
                            children: [
                                halo,
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("polygon", {
                                    points: (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["diamond"])(32),
                                    fill: FILL,
                                    stroke: stroke,
                                    strokeWidth: "1.25"
                                }, void 0, false, {
                                    fileName: "[project]/src/components/docs/canvas.tsx",
                                    lineNumber: 368,
                                    columnNumber: 15
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("text", {
                                    textAnchor: "middle",
                                    dy: "0.35em",
                                    style: LABEL_SM,
                                    fill: stroke,
                                    children: "JIF"
                                }, void 0, false, {
                                    fileName: "[project]/src/components/docs/canvas.tsx",
                                    lineNumber: 369,
                                    columnNumber: 15
                                }, this),
                                portCircle(n1, "in", stroke),
                                portCircle(n1, "A", stroke),
                                portCircle(n1, "B", stroke)
                            ]
                        }, void 0, true);
                    }
                case "if":
                    {
                        return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Fragment"], {
                            children: [
                                halo,
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("polygon", {
                                    points: (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["diamond"])(32),
                                    fill: FILL,
                                    stroke: stroke,
                                    strokeWidth: "1.25"
                                }, void 0, false, {
                                    fileName: "[project]/src/components/docs/canvas.tsx",
                                    lineNumber: 380,
                                    columnNumber: 15
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("text", {
                                    textAnchor: "middle",
                                    dy: "0.35em",
                                    style: LABEL_SM,
                                    fill: stroke,
                                    children: "IF"
                                }, void 0, false, {
                                    fileName: "[project]/src/components/docs/canvas.tsx",
                                    lineNumber: 381,
                                    columnNumber: 15
                                }, this),
                                pv && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("g", {
                                    transform: "translate(50, 0)",
                                    className: "pd-produced",
                                    children: [
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("circle", {
                                            r: (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["dia"])(pv) / 2,
                                            fill: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"][pv.valueType],
                                            stroke: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"][pv.valueType]
                                        }, void 0, false, {
                                            fileName: "[project]/src/components/docs/canvas.tsx",
                                            lineNumber: 384,
                                            columnNumber: 19
                                        }, this),
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("text", {
                                            textAnchor: "middle",
                                            dy: "0.35em",
                                            style: LABEL,
                                            fill: DARK,
                                            children: (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["fmt"])(pv)
                                        }, void 0, false, {
                                            fileName: "[project]/src/components/docs/canvas.tsx",
                                            lineNumber: 385,
                                            columnNumber: 19
                                        }, this)
                                    ]
                                }, void 0, true, {
                                    fileName: "[project]/src/components/docs/canvas.tsx",
                                    lineNumber: 383,
                                    columnNumber: 17
                                }, this),
                                portCircle(n1, "in", stroke),
                                portCircle(n1, "A", stroke),
                                portCircle(n1, "B", stroke),
                                portCircle(n1, "out", stroke)
                            ]
                        }, void 0, true);
                    }
                case "operator":
                    {
                        const h = 28;
                        let pts = "";
                        if (n1.op === "add" || n1.op === "sub") pts = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["poly"])(4, h);
                        else if (n1.op === "multiply") pts = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["poly"])(5, h);
                        else if (n1.op === "divide") pts = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["star"])(5, h * 1.15, h * 0.5);
                        else pts = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["poly"])(3, h * 1.15);
                        return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Fragment"], {
                            children: [
                                halo,
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("polygon", {
                                    points: pts,
                                    fill: FILL,
                                    stroke: stroke,
                                    strokeWidth: "1.25"
                                }, void 0, false, {
                                    fileName: "[project]/src/components/docs/canvas.tsx",
                                    lineNumber: 405,
                                    columnNumber: 15
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("text", {
                                    textAnchor: "middle",
                                    dy: "0.35em",
                                    style: LABEL,
                                    fill: stroke,
                                    children: opLabel(n1.op)
                                }, void 0, false, {
                                    fileName: "[project]/src/components/docs/canvas.tsx",
                                    lineNumber: 406,
                                    columnNumber: 15
                                }, this),
                                pv && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("g", {
                                    transform: `translate(${h + 18}, 0)`,
                                    className: "pd-produced",
                                    children: [
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("circle", {
                                            r: (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["dia"])(pv) / 2,
                                            fill: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"][pv.valueType],
                                            stroke: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"][pv.valueType]
                                        }, void 0, false, {
                                            fileName: "[project]/src/components/docs/canvas.tsx",
                                            lineNumber: 409,
                                            columnNumber: 19
                                        }, this),
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("text", {
                                            textAnchor: "middle",
                                            dy: "0.35em",
                                            style: LABEL,
                                            fill: DARK,
                                            children: (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["fmt"])(pv)
                                        }, void 0, false, {
                                            fileName: "[project]/src/components/docs/canvas.tsx",
                                            lineNumber: 410,
                                            columnNumber: 19
                                        }, this)
                                    ]
                                }, void 0, true, {
                                    fileName: "[project]/src/components/docs/canvas.tsx",
                                    lineNumber: 408,
                                    columnNumber: 17
                                }, this),
                                portCircle(n1, "A", stroke),
                                portCircle(n1, "B", stroke),
                                portCircle(n1, "out", stroke)
                            ]
                        }, void 0, true);
                    }
                case "gfx":
                    {
                        const pts = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["poly"])(6, 34);
                        return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Fragment"], {
                            children: [
                                halo,
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("polygon", {
                                    points: pts,
                                    fill: FILL,
                                    stroke: stroke,
                                    strokeWidth: "1.25"
                                }, void 0, false, {
                                    fileName: "[project]/src/components/docs/canvas.tsx",
                                    lineNumber: 424,
                                    columnNumber: 15
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("text", {
                                    textAnchor: "middle",
                                    dy: "0.35em",
                                    style: LABEL_SM,
                                    fill: stroke,
                                    children: (n1.op ?? "").toUpperCase()
                                }, void 0, false, {
                                    fileName: "[project]/src/components/docs/canvas.tsx",
                                    lineNumber: 425,
                                    columnNumber: 15
                                }, this),
                                (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$isa$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["inputsOf"])(n1).map((pp)=>portCircle(n1, pp.port, stroke, pp.port))
                            ]
                        }, void 0, true);
                    }
                case "write":
                    {
                        return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Fragment"], {
                            children: [
                                halo,
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("polygon", {
                                    points: (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["poly"])(5, 32),
                                    fill: FILL,
                                    stroke: stroke,
                                    strokeWidth: "1.25"
                                }, void 0, false, {
                                    fileName: "[project]/src/components/docs/canvas.tsx",
                                    lineNumber: 434,
                                    columnNumber: 15
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("text", {
                                    textAnchor: "middle",
                                    dy: "-0.1em",
                                    style: LABEL_SM,
                                    fill: stroke,
                                    children: "WRITE"
                                }, void 0, false, {
                                    fileName: "[project]/src/components/docs/canvas.tsx",
                                    lineNumber: 435,
                                    columnNumber: 15
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("text", {
                                    textAnchor: "middle",
                                    dy: "1em",
                                    style: LABEL,
                                    fill: stroke,
                                    children: n1.name ?? "_"
                                }, void 0, false, {
                                    fileName: "[project]/src/components/docs/canvas.tsx",
                                    lineNumber: 436,
                                    columnNumber: 15
                                }, this),
                                portCircle(n1, "in", stroke)
                            ]
                        }, void 0, true);
                    }
                case "load":
                    {
                        return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Fragment"], {
                            children: [
                                halo,
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("rect", {
                                    x: -35,
                                    y: -16,
                                    width: 70,
                                    height: 32,
                                    rx: "1",
                                    fill: FILL,
                                    stroke: stroke,
                                    strokeWidth: "1"
                                }, void 0, false, {
                                    fileName: "[project]/src/components/docs/canvas.tsx",
                                    lineNumber: 445,
                                    columnNumber: 15
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("text", {
                                    textAnchor: "middle",
                                    dy: "-0.15em",
                                    style: LABEL_SM,
                                    fill: stroke,
                                    children: "LOAD"
                                }, void 0, false, {
                                    fileName: "[project]/src/components/docs/canvas.tsx",
                                    lineNumber: 446,
                                    columnNumber: 15
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("text", {
                                    textAnchor: "middle",
                                    dy: "1em",
                                    style: LABEL,
                                    fill: stroke,
                                    children: pv ? (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["fmt"])(pv) : "@?"
                                }, void 0, false, {
                                    fileName: "[project]/src/components/docs/canvas.tsx",
                                    lineNumber: 447,
                                    columnNumber: 15
                                }, this),
                                portCircle(n1, "A", stroke),
                                portCircle(n1, "out", stroke)
                            ]
                        }, void 0, true);
                    }
                case "store":
                    {
                        return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Fragment"], {
                            children: [
                                halo,
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("rect", {
                                    x: -32,
                                    y: -32,
                                    width: 64,
                                    height: 64,
                                    rx: "1",
                                    fill: FILL,
                                    stroke: stroke,
                                    strokeWidth: "1.25"
                                }, void 0, false, {
                                    fileName: "[project]/src/components/docs/canvas.tsx",
                                    lineNumber: 457,
                                    columnNumber: 15
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("text", {
                                    textAnchor: "middle",
                                    dy: "-0.1em",
                                    style: LABEL_SM,
                                    fill: stroke,
                                    children: "STORE"
                                }, void 0, false, {
                                    fileName: "[project]/src/components/docs/canvas.tsx",
                                    lineNumber: 458,
                                    columnNumber: 15
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("text", {
                                    textAnchor: "middle",
                                    dy: "1em",
                                    style: LABEL,
                                    fill: stroke,
                                    children: "A▼B"
                                }, void 0, false, {
                                    fileName: "[project]/src/components/docs/canvas.tsx",
                                    lineNumber: 459,
                                    columnNumber: 15
                                }, this),
                                portCircle(n1, "A", stroke),
                                portCircle(n1, "B", stroke)
                            ]
                        }, void 0, true);
                    }
                case "file":
                    {
                        const two = n1.op === "write" || n1.op === "rename";
                        return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Fragment"], {
                            children: [
                                halo,
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("rect", {
                                    x: -42,
                                    y: -36,
                                    width: 84,
                                    height: 72,
                                    rx: "1",
                                    fill: FILL,
                                    stroke: stroke,
                                    strokeWidth: "1"
                                }, void 0, false, {
                                    fileName: "[project]/src/components/docs/canvas.tsx",
                                    lineNumber: 470,
                                    columnNumber: 15
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("text", {
                                    textAnchor: "middle",
                                    dy: "-1.2em",
                                    style: LABEL_SM,
                                    fill: stroke,
                                    children: `F${(n1.op ?? "").toUpperCase()}`
                                }, void 0, false, {
                                    fileName: "[project]/src/components/docs/canvas.tsx",
                                    lineNumber: 471,
                                    columnNumber: 15
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("text", {
                                    textAnchor: "middle",
                                    dy: "1.2em",
                                    style: LABEL,
                                    fill: stroke,
                                    children: pv ? (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["fmt"])(pv) : "…"
                                }, void 0, false, {
                                    fileName: "[project]/src/components/docs/canvas.tsx",
                                    lineNumber: 472,
                                    columnNumber: 15
                                }, this),
                                portCircle(n1, "A", stroke),
                                two && portCircle(n1, "B", stroke),
                                portCircle(n1, "out", stroke)
                            ]
                        }, void 0, true);
                    }
                case "display":
                    {
                        const cv = displays?.[n1.name ?? "_"];
                        return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Fragment"], {
                            children: [
                                halo,
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("rect", {
                                    x: -35,
                                    y: -16,
                                    width: 70,
                                    height: 32,
                                    rx: "1",
                                    fill: FILL,
                                    stroke: stroke,
                                    strokeWidth: "1"
                                }, void 0, false, {
                                    fileName: "[project]/src/components/docs/canvas.tsx",
                                    lineNumber: 484,
                                    columnNumber: 15
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("text", {
                                    textAnchor: "middle",
                                    dy: "-0.15em",
                                    style: LABEL_SM,
                                    fill: stroke,
                                    children: "DISP"
                                }, void 0, false, {
                                    fileName: "[project]/src/components/docs/canvas.tsx",
                                    lineNumber: 485,
                                    columnNumber: 15
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("text", {
                                    textAnchor: "middle",
                                    dy: "1em",
                                    style: LABEL,
                                    fill: stroke,
                                    children: cv !== undefined ? (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["fmt"])(cv) : "-"
                                }, void 0, false, {
                                    fileName: "[project]/src/components/docs/canvas.tsx",
                                    lineNumber: 486,
                                    columnNumber: 15
                                }, this),
                                portCircle(n1, "in", stroke)
                            ]
                        }, void 0, true);
                    }
                case "xy":
                    {
                        return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Fragment"], {
                            children: [
                                halo,
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("rect", {
                                    x: -32,
                                    y: -32,
                                    width: 64,
                                    height: 64,
                                    rx: "1",
                                    fill: FILL,
                                    stroke: stroke,
                                    strokeWidth: "1.25"
                                }, void 0, false, {
                                    fileName: "[project]/src/components/docs/canvas.tsx",
                                    lineNumber: 495,
                                    columnNumber: 15
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("text", {
                                    textAnchor: "middle",
                                    dy: "-0.1em",
                                    style: LABEL_SM,
                                    fill: stroke,
                                    children: "XY"
                                }, void 0, false, {
                                    fileName: "[project]/src/components/docs/canvas.tsx",
                                    lineNumber: 496,
                                    columnNumber: 15
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("text", {
                                    textAnchor: "middle",
                                    dy: "1em",
                                    style: LABEL,
                                    fill: stroke,
                                    children: xyPos ? `${Math.round(xyPos.x)},${Math.round(xyPos.y)}` : ""
                                }, void 0, false, {
                                    fileName: "[project]/src/components/docs/canvas.tsx",
                                    lineNumber: 497,
                                    columnNumber: 15
                                }, this),
                                portCircle(n1, "A", stroke),
                                portCircle(n1, "B", stroke)
                            ]
                        }, void 0, true);
                    }
                case "print":
                    {
                        const pts = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["poly"])(6, 35.2, 0);
                        return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Fragment"], {
                            children: [
                                halo,
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("polygon", {
                                    points: pts,
                                    fill: FILL,
                                    stroke: stroke,
                                    strokeWidth: "1.25"
                                }, void 0, false, {
                                    fileName: "[project]/src/components/docs/canvas.tsx",
                                    lineNumber: 510,
                                    columnNumber: 15
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("text", {
                                    textAnchor: "middle",
                                    dy: "-0.15em",
                                    style: LABEL_SM,
                                    fill: stroke,
                                    children: "PRINT"
                                }, void 0, false, {
                                    fileName: "[project]/src/components/docs/canvas.tsx",
                                    lineNumber: 511,
                                    columnNumber: 15
                                }, this),
                                pv && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("text", {
                                    textAnchor: "middle",
                                    dy: "1.1em",
                                    style: LABEL,
                                    fill: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"][pv.valueType],
                                    children: (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["fmt"])(pv)
                                }, void 0, false, {
                                    fileName: "[project]/src/components/docs/canvas.tsx",
                                    lineNumber: 512,
                                    columnNumber: 22
                                }, this),
                                portCircle(n1, "in", stroke)
                            ]
                        }, void 0, true);
                    }
                default:
                    return null;
            }
        })();
        return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("g", {
            transform: `translate(${n1.x},${n1.y})`,
            children: body
        }, n1.id, false, {
            fileName: "[project]/src/components/docs/canvas.tsx",
            lineNumber: 523,
            columnNumber: 7
        }, this);
    };
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("svg", {
        viewBox: vb,
        className: `pd-svg ${className ?? ""}`,
        style: maxWidth ? {
            maxWidth
        } : undefined,
        role: "img",
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("defs", {
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("pattern", {
                        id: gid,
                        width: "24",
                        height: "24",
                        patternUnits: "userSpaceOnUse",
                        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("circle", {
                            cx: "0.5",
                            cy: "0.5",
                            r: "0.6",
                            fill: GRID
                        }, void 0, false, {
                            fileName: "[project]/src/components/docs/canvas.tsx",
                            lineNumber: 533,
                            columnNumber: 11
                        }, this)
                    }, void 0, false, {
                        fileName: "[project]/src/components/docs/canvas.tsx",
                        lineNumber: 532,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("marker", {
                        id: mk,
                        markerWidth: "6",
                        markerHeight: "6",
                        refX: "5",
                        refY: "3",
                        orient: "auto",
                        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("path", {
                            d: "M0,0 L6,3 L0,6 z",
                            fill: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].conn
                        }, void 0, false, {
                            fileName: "[project]/src/components/docs/canvas.tsx",
                            lineNumber: 536,
                            columnNumber: 11
                        }, this)
                    }, void 0, false, {
                        fileName: "[project]/src/components/docs/canvas.tsx",
                        lineNumber: 535,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("marker", {
                        id: mka,
                        markerWidth: "6",
                        markerHeight: "6",
                        refX: "5",
                        refY: "3",
                        orient: "auto",
                        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("path", {
                            d: "M0,0 L6,3 L0,6 z",
                            fill: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].connActive
                        }, void 0, false, {
                            fileName: "[project]/src/components/docs/canvas.tsx",
                            lineNumber: 539,
                            columnNumber: 11
                        }, this)
                    }, void 0, false, {
                        fileName: "[project]/src/components/docs/canvas.tsx",
                        lineNumber: 538,
                        columnNumber: 9
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/src/components/docs/canvas.tsx",
                lineNumber: 531,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("rect", {
                width: "100%",
                height: "100%",
                fill: `url(#${gid})`
            }, void 0, false, {
                fileName: "[project]/src/components/docs/canvas.tsx",
                lineNumber: 542,
                columnNumber: 7
            }, this),
            regions?.map((r, i)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("g", {
                    children: [
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("rect", {
                            x: r.x,
                            y: r.y,
                            width: r.w,
                            height: r.h,
                            rx: "4",
                            fill: r.active ? `${r.color}14` : "transparent",
                            stroke: r.color,
                            strokeOpacity: r.active ? 0.9 : 0.35,
                            strokeWidth: r.active ? 1.5 : 1,
                            strokeDasharray: "5 4"
                        }, void 0, false, {
                            fileName: "[project]/src/components/docs/canvas.tsx",
                            lineNumber: 545,
                            columnNumber: 11
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("text", {
                            x: r.x + 6,
                            y: r.y - 7,
                            style: LABEL_SM,
                            fill: r.color,
                            opacity: r.active ? 1 : 0.6,
                            children: [
                                r.label,
                                r.active ? " · here" : ""
                            ]
                        }, void 0, true, {
                            fileName: "[project]/src/components/docs/canvas.tsx",
                            lineNumber: 549,
                            columnNumber: 11
                        }, this)
                    ]
                }, i, true, {
                    fileName: "[project]/src/components/docs/canvas.tsx",
                    lineNumber: 544,
                    columnNumber: 9
                }, this)),
            conns.map((c)=>{
                const f = nodeById.get(c.from);
                const t = nodeById.get(c.to);
                if (!f || !t) return null;
                const a = portOf(f, "out", eff(f, produced));
                const b = portOf(t, c.port ?? "in", eff(t, produced));
                const active = activeConns?.has(c.id) ?? false;
                return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("path", {
                    d: (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["path"])(a, b),
                    fill: "none",
                    stroke: active ? __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].connActive : __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].conn,
                    strokeWidth: active ? 1.5 : 1,
                    markerEnd: active ? `url(#${mka})` : `url(#${mk})`
                }, c.id, false, {
                    fileName: "[project]/src/components/docs/canvas.tsx",
                    lineNumber: 562,
                    columnNumber: 11
                }, this);
            }),
            nodes.map(renderNode)
        ]
    }, void 0, true, {
        fileName: "[project]/src/components/docs/canvas.tsx",
        lineNumber: 530,
        columnNumber: 5
    }, this);
}
function useTickWave(program, evaluate, periodMs = 3200) {
    const result = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useMemo"])(()=>evaluate(program), [
        program,
        evaluate
    ]);
    const evs = result.evs.filter((e)=>e.type === "node" || e.type === "conn" || e.type === "produce");
    const [stage, setStage] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(0);
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useEffect"])(()=>{
        const total = evs.length + Math.round(periodMs / 180);
        const iv = setInterval(()=>{
            setStage((s)=>(s + 1) % total);
        }, 180);
        return ()=>clearInterval(iv);
    }, [
        evs.length,
        periodMs
    ]);
    const activeNodes = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useMemo"])(()=>{
        const s = new Set();
        let i = 0;
        for (const e of evs){
            if (i++ > stage) break;
            if (e.type === "node" && e.id) s.add(e.id);
        }
        return s;
    }, [
        evs,
        stage
    ]);
    const activeConns = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useMemo"])(()=>{
        const s = new Set();
        let i = 0;
        for (const e of evs){
            if (i++ > stage) break;
            if (e.type === "conn" && e.id) s.add(e.id);
        }
        return s;
    }, [
        evs,
        stage
    ]);
    const produced = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useMemo"])(()=>{
        const out = {};
        let i = 0;
        for (const e of evs){
            if (i++ > stage) break;
            if (e.type === "produce" && e.id) out[e.id] = result.produced[e.id];
        }
        return out;
    }, [
        evs,
        stage,
        result
    ]);
    return {
        activeNodes,
        activeConns,
        produced,
        done: stage >= evs.length
    };
}
}),
"[project]/src/components/docs/runner.tsx [app-ssr] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "Runner",
    ()=>Runner
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/ssr/react-jsx-dev-runtime.js [app-ssr] (ecmascript)");
// Runner: a small, self-contained POLIAC machine for the docs. It executes
// the REAL evaluator (src/shape-computer/evaluator.ts) with the same commit
// discipline as the machine's Runtime (runtime.ts): reads snapshot at tick
// start, writes/stores/disk/display/gfx/xy commit after the wave, jumps
// move the control location, a flow program with no jump halts.
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/ssr/react.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/shape-computer/evaluator.ts [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$isa$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/shape-computer/isa.ts [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$fs$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/shape-computer/fs.ts [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$screen$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/shape-computer/screen.ts [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$docs$2f$canvas$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/components/docs/canvas.tsx [app-ssr] (ecmascript)");
"use client";
;
;
;
;
;
;
;
const freshState = (fs)=>({
        mem: new Map(),
        pc: undefined,
        fs: fs ? (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$fs$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["cloneFs"])(fs) : (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$fs$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["newFs"])(),
        fb: (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$screen$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["newScreen"])(),
        pen: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$screen$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["DEFAULT_PEN"],
        displays: {},
        xy: null,
        trail: [],
        ticks: 0,
        epoch: typeof performance !== "undefined" ? performance.now() : 0,
        lastStepAt: null,
        outs: [],
        errs: [],
        log: []
    });
const SPEEDS = [
    {
        label: "×1",
        ms: 200
    },
    {
        label: "×4",
        ms: 50
    },
    {
        label: "×12",
        ms: 16
    }
];
const PC_COLOR = "#f43f5e";
function Runner({ uid, title, program, initialMem, initialFs, entryLabel, keys, keypad, stage = true, plot, screen, disk, log, note }) {
    const st = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useRef"])(freshState(initialFs));
    const [, force] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(0);
    const rerender = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useCallback"])(()=>force((v)=>v + 1), []);
    // input hardware: level (held) + edges (pressed since the previous tick)
    const held = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useRef"])(new Set());
    const pressed = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useRef"])([]);
    const [heldView, setHeldView] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(new Set());
    const [looping, setLooping] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(false);
    const [speed, setSpeed] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(SPEEDS[0].ms);
    const [anim, setAnim] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(null);
    // seed initial memory once
    const seeded = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useRef"])(false);
    if (!seeded.current) {
        seeded.current = true;
        if (initialMem) for (const [k, v] of initialMem)st.current.mem.set(k, v);
    }
    const flow = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useMemo"])(()=>program.nodes.some((n)=>n.kind === "label"), [
        program
    ]);
    const pressKey = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useCallback"])((ch, on)=>{
        if (on) {
            if (!held.current.has(ch)) {
                held.current.add(ch);
                pressed.current.push(ch);
            }
        } else {
            held.current.delete(ch);
        }
        setHeldView(new Set(held.current));
    }, []);
    const readInput = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useCallback"])((name, drained)=>{
        const ch = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$isa$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["parseChannel"])(name);
        if (!ch) return {
            valueType: "int",
            value: 0
        };
        if (ch.dev === "KEY") return {
            valueType: "int",
            value: held.current.has(ch.ch) ? 1 : 0
        };
        if (ch.dev === "KEYEV") {
            if (ch.ch === "LAST") {
                const last = drained.length ? drained[drained.length - 1] : "";
                return {
                    valueType: "string",
                    value: last
                };
            }
            return {
                valueType: "int",
                value: drained.includes(ch.ch) ? 1 : 0
            };
        }
        // MOUSE has no live hardware on the docs page; TIME is injected below
        return {
            valueType: "int",
            value: 0
        };
    }, []);
    const tick = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useCallback"])(()=>{
        const s = st.current;
        const now = typeof performance !== "undefined" ? performance.now() : Date.now();
        const time = {
            ticks: s.ticks,
            ms: Math.max(0, Math.round(now - s.epoch)),
            sec: Math.max(0, (now - s.epoch) / 1000),
            dt: s.lastStepAt === null ? 0 : Math.max(0, Math.round(now - s.lastStepAt))
        };
        s.lastStepAt = now;
        // edge events drain on EVERY executed tick (halted ticks included)
        const drained = pressed.current;
        pressed.current = [];
        // halted flow program: the clock keeps ticking, nothing executes
        if (flow && s.pc === null) {
            s.ticks++;
            s.log = [
                {
                    n: s.ticks,
                    text: "halted · nothing executes",
                    err: false
                },
                ...s.log
            ].slice(0, 10);
            rerender();
            return;
        }
        // inject (mirror runtime.inject): read/in seed from tick-start state
        const injected = program.nodes.map((n)=>{
            if (n.kind === "read") {
                return {
                    ...n,
                    value: s.mem.get(n.name ?? "_") ?? {
                        valueType: "int",
                        value: 0
                    }
                };
            }
            if (n.kind === "in") {
                const ch = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$isa$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["parseChannel"])(n.name ?? "");
                if (ch?.dev === "TIME") {
                    if (ch.ch === "TICKS") return {
                        ...n,
                        value: {
                            valueType: "int",
                            value: time.ticks
                        }
                    };
                    if (ch.ch === "MS") return {
                        ...n,
                        value: {
                            valueType: "int",
                            value: time.ms
                        }
                    };
                    if (ch.ch === "SEC") return {
                        ...n,
                        value: {
                            valueType: "number",
                            value: Math.round(time.sec * 100) / 100
                        }
                    };
                    if (ch.ch === "DT") return {
                        ...n,
                        value: {
                            valueType: "int",
                            value: time.dt
                        }
                    };
                    return {
                        ...n,
                        value: {
                            valueType: "int",
                            value: 0
                        }
                    };
                }
                return {
                    ...n,
                    value: readInput(n.name ?? "", drained)
                };
            }
            return n;
        });
        const r = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["evaluate"])({
            nodes: injected,
            conns: program.conns
        }, s.mem, flow ? s.pc ?? undefined : undefined, s.fs);
        // commit (mirror runtime.step)
        for (const w of r.writes)s.mem.set(w.name, w.value);
        for (const sto of r.stores)s.mem.set(sto.addr, sto.value);
        for (const f of r.fsops)(0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$fs$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["applyFsOp"])(s.fs, f);
        for (const d of r.displays)s.displays[d.name] = d.value;
        if (r.xy) {
            s.xy = r.xy;
            s.trail = [
                ...s.trail,
                r.xy
            ].slice(-300);
        }
        if (r.gfx.length) s.pen = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$screen$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["applyGfxCmds"])(s.fb, r.gfx, s.pen);
        if (flow) s.pc = r.pc !== undefined ? r.pc : r.errs.length ? s.pc : null;
        s.ticks++;
        s.outs = r.outs;
        s.errs = r.errs;
        // tick log
        const parts = [];
        if (r.outs.length) parts.push(`print ${r.outs.map(__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["fmt"]).join(" ")}`);
        for (const w of r.writes)parts.push(`${w.name} := ${(0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["fmt"])(w.value)}`);
        for (const sto of r.stores){
            parts.push(`@${typeof sto.addr === "string" ? sto.addr : `[${sto.addr}]`} := ${(0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["fmt"])(sto.value)}`);
        }
        for (const d of r.displays)parts.push(`display ${d.name} = ${(0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["fmt"])(d.value)}`);
        if (r.pc) parts.push(`→ ${r.pc}`);
        if (!parts.length && !r.errs.length) parts.push("(no effects)");
        s.log = [
            {
                n: s.ticks,
                text: parts.join(" · "),
                err: r.errs.length > 0
            },
            ...s.log
        ].slice(0, 10);
        // animate the wave from the real evaluation events
        const evs = r.evs;
        const stepMs = Math.min(70, Math.max(26, Math.round(480 / Math.max(1, evs.length))));
        const nodes = new Set();
        const conns = new Set();
        const produced = {};
        let i = 0;
        setAnim({
            nodes: new Set(),
            conns: new Set(),
            produced: {}
        });
        const advance = ()=>{
            if (i >= evs.length) return;
            const e = evs[i++];
            if (e.type === "node" || e.type === "produce") nodes.add(e.id);
            if (e.type === "conn") conns.add(e.id);
            if (e.type === "produce") produced[e.id] = e.value;
            setAnim({
                nodes: new Set(nodes),
                conns: new Set(conns),
                produced: {
                    ...produced
                }
            });
            if (i < evs.length) setTimeout(advance, stepMs);
        };
        if (evs.length) setTimeout(advance, 30);
        rerender();
    }, [
        program,
        flow,
        readInput,
        rerender
    ]);
    const reset = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useCallback"])(()=>{
        st.current = freshState(initialFs);
        if (initialMem) for (const [k, v] of initialMem)st.current.mem.set(k, v);
        setAnim(null);
        setLooping(false);
        rerender();
    }, [
        initialFs,
        initialMem,
        rerender
    ]);
    // LOOP: fixed cadence per speed
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useEffect"])(()=>{
        if (!looping) return;
        const iv = setInterval(tick, speed);
        return ()=>clearInterval(iv);
    }, [
        looping,
        speed,
        tick
    ]);
    const s = st.current;
    // the canvas shows the machine's injected view: read/in nodes carry their
    // current tick-start values, exactly like the editor's live readouts.
    // Recomputed every render on purpose: the machine state lives in a ref.
    const viewNodes = program.nodes.map((n)=>{
        if (n.kind === "read") {
            return {
                ...n,
                value: s.mem.get(n.name ?? "_") ?? {
                    valueType: "int",
                    value: 0
                }
            };
        }
        if (n.kind === "in") {
            const ch = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$isa$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["parseChannel"])(n.name ?? "");
            if (ch?.dev === "TIME") return {
                ...n,
                value: {
                    valueType: "int",
                    value: s.ticks
                }
            };
            return {
                ...n,
                value: readInput(n.name ?? "", [])
            };
        }
        return n;
    });
    const vars = [
        ...s.mem.entries()
    ].filter(([k])=>typeof k === "string");
    const cells = [
        ...s.mem.entries()
    ].filter(([k])=>typeof k === "number");
    const displayNodes = program.nodes.filter((n)=>n.kind === "display");
    const diskRows = disk ? (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$fs$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["fsWalk"])(s.fs) : [];
    const location = flow ? s.pc === null ? "HALTED" : s.pc ?? "START" : null;
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("figure", {
        className: "pd-fig",
        id: `runner-${uid}`,
        children: [
            title && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "pd-fig-bar",
                style: {
                    borderBottom: "1px solid var(--p-line)"
                },
                children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                    className: "pd-stage-sub",
                    style: {
                        margin: 0
                    },
                    children: title
                }, void 0, false, {
                    fileName: "[project]/src/components/docs/runner.tsx",
                    lineNumber: 269,
                    columnNumber: 11
                }, this)
            }, void 0, false, {
                fileName: "[project]/src/components/docs/runner.tsx",
                lineNumber: 268,
                columnNumber: 9
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "pd-runner",
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: "pd-runner-main",
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                className: "pd-runner-canvas",
                                children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$docs$2f$canvas$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["NodeCanvas"], {
                                    uid: uid,
                                    nodes: viewNodes,
                                    conns: program.conns,
                                    activeNodes: anim?.nodes,
                                    activeConns: anim?.conns,
                                    produced: anim?.produced,
                                    displays: s.displays,
                                    xyPos: s.xy,
                                    entryLabel: entryLabel
                                }, void 0, false, {
                                    fileName: "[project]/src/components/docs/runner.tsx",
                                    lineNumber: 275,
                                    columnNumber: 13
                                }, this)
                            }, void 0, false, {
                                fileName: "[project]/src/components/docs/runner.tsx",
                                lineNumber: 274,
                                columnNumber: 11
                            }, this),
                            (stage || plot || screen || disk) && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                style: {
                                    display: "flex",
                                    flexWrap: "wrap"
                                },
                                children: [
                                    screen && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                        className: "pd-stage",
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                className: "pd-stage-sub",
                                                children: "SCREEN 64×64"
                                            }, void 0, false, {
                                                fileName: "[project]/src/components/docs/runner.tsx",
                                                lineNumber: 291,
                                                columnNumber: 19
                                            }, this),
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("canvas", {
                                                width: 64,
                                                height: 64,
                                                className: "pd-screen-cv",
                                                style: {
                                                    width: 132,
                                                    height: 132,
                                                    maxWidth: "none"
                                                },
                                                ref: (el)=>{
                                                    if (!el) return;
                                                    const ctx = el.getContext("2d");
                                                    if (!ctx) return;
                                                    const img = ctx.createImageData(64, 64);
                                                    for(let i = 0; i < 64 * 64; i++){
                                                        const [r, g, b] = __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$screen$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["PALETTE_RGB"][s.fb[i]] ?? [
                                                            0,
                                                            0,
                                                            0
                                                        ];
                                                        img.data[i * 4] = r;
                                                        img.data[i * 4 + 1] = g;
                                                        img.data[i * 4 + 2] = b;
                                                        img.data[i * 4 + 3] = 255;
                                                    }
                                                    ctx.putImageData(img, 0, 0);
                                                }
                                            }, void 0, false, {
                                                fileName: "[project]/src/components/docs/runner.tsx",
                                                lineNumber: 292,
                                                columnNumber: 19
                                            }, this)
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/src/components/docs/runner.tsx",
                                        lineNumber: 290,
                                        columnNumber: 17
                                    }, this),
                                    plot && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                        className: "pd-stage",
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                className: "pd-stage-sub",
                                                children: "XY PLOTTER"
                                            }, void 0, false, {
                                                fileName: "[project]/src/components/docs/runner.tsx",
                                                lineNumber: 315,
                                                columnNumber: 19
                                            }, this),
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                className: "pd-xy-pad",
                                                children: s.trail.map((p, i)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                        className: "pd-xy-dot",
                                                        style: {
                                                            left: `${p.x / 64 * 100}%`,
                                                            top: `${p.y / 64 * 100}%`,
                                                            opacity: 0.25 + 0.75 * (i / Math.max(1, s.trail.length - 1))
                                                        }
                                                    }, i, false, {
                                                        fileName: "[project]/src/components/docs/runner.tsx",
                                                        lineNumber: 318,
                                                        columnNumber: 23
                                                    }, this))
                                            }, void 0, false, {
                                                fileName: "[project]/src/components/docs/runner.tsx",
                                                lineNumber: 316,
                                                columnNumber: 19
                                            }, this),
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                className: "pd-stage-row",
                                                style: {
                                                    marginTop: 6
                                                },
                                                children: [
                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                        className: "pd-stage-k",
                                                        children: "POS"
                                                    }, void 0, false, {
                                                        fileName: "[project]/src/components/docs/runner.tsx",
                                                        lineNumber: 326,
                                                        columnNumber: 21
                                                    }, this),
                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                        className: "pd-stage-v",
                                                        children: s.xy ? `${Math.round(s.xy.x)},${Math.round(s.xy.y)}` : "-"
                                                    }, void 0, false, {
                                                        fileName: "[project]/src/components/docs/runner.tsx",
                                                        lineNumber: 327,
                                                        columnNumber: 21
                                                    }, this)
                                                ]
                                            }, void 0, true, {
                                                fileName: "[project]/src/components/docs/runner.tsx",
                                                lineNumber: 325,
                                                columnNumber: 19
                                            }, this)
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/src/components/docs/runner.tsx",
                                        lineNumber: 314,
                                        columnNumber: 17
                                    }, this),
                                    disk && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                        className: "pd-disk",
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                className: "pd-stage-sub",
                                                children: "DISK"
                                            }, void 0, false, {
                                                fileName: "[project]/src/components/docs/runner.tsx",
                                                lineNumber: 333,
                                                columnNumber: 19
                                            }, this),
                                            diskRows.length === 0 && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                className: "pd-stage-empty",
                                                children: "(empty)"
                                            }, void 0, false, {
                                                fileName: "[project]/src/components/docs/runner.tsx",
                                                lineNumber: 334,
                                                columnNumber: 45
                                            }, this),
                                            diskRows.map((e)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                    className: `pd-disk-row ${e.type === "dir" ? "is-dir" : e.binary ? "is-bin" : ""}`,
                                                    children: [
                                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                            children: e.type === "dir" ? "▸" : "·"
                                                        }, void 0, false, {
                                                            fileName: "[project]/src/components/docs/runner.tsx",
                                                            lineNumber: 337,
                                                            columnNumber: 23
                                                        }, this),
                                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                            className: "pd-disk-path",
                                                            children: [
                                                                "/",
                                                                e.path
                                                            ]
                                                        }, void 0, true, {
                                                            fileName: "[project]/src/components/docs/runner.tsx",
                                                            lineNumber: 338,
                                                            columnNumber: 23
                                                        }, this),
                                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                            className: "pd-disk-meta",
                                                            children: e.type === "file" ? `${e.bytes}B` : ""
                                                        }, void 0, false, {
                                                            fileName: "[project]/src/components/docs/runner.tsx",
                                                            lineNumber: 339,
                                                            columnNumber: 23
                                                        }, this)
                                                    ]
                                                }, e.path, true, {
                                                    fileName: "[project]/src/components/docs/runner.tsx",
                                                    lineNumber: 336,
                                                    columnNumber: 21
                                                }, this))
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/src/components/docs/runner.tsx",
                                        lineNumber: 332,
                                        columnNumber: 17
                                    }, this),
                                    stage && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                        className: "pd-stage",
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                className: "pd-stage-sub",
                                                children: "STAGE"
                                            }, void 0, false, {
                                                fileName: "[project]/src/components/docs/runner.tsx",
                                                lineNumber: 346,
                                                columnNumber: 19
                                            }, this),
                                            location !== null && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Fragment"], {
                                                children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                    className: "pd-stage-row",
                                                    children: [
                                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                            className: "pd-stage-k",
                                                            children: "PC"
                                                        }, void 0, false, {
                                                            fileName: "[project]/src/components/docs/runner.tsx",
                                                            lineNumber: 350,
                                                            columnNumber: 25
                                                        }, this),
                                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                            className: "pd-stage-v",
                                                            style: {
                                                                color: s.pc === null ? "var(--p-warn)" : PC_COLOR
                                                            },
                                                            children: location
                                                        }, void 0, false, {
                                                            fileName: "[project]/src/components/docs/runner.tsx",
                                                            lineNumber: 351,
                                                            columnNumber: 25
                                                        }, this)
                                                    ]
                                                }, void 0, true, {
                                                    fileName: "[project]/src/components/docs/runner.tsx",
                                                    lineNumber: 349,
                                                    columnNumber: 23
                                                }, this)
                                            }, void 0, false),
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                className: "pd-stage-row",
                                                children: [
                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                        className: "pd-stage-k",
                                                        children: "TICKS"
                                                    }, void 0, false, {
                                                        fileName: "[project]/src/components/docs/runner.tsx",
                                                        lineNumber: 356,
                                                        columnNumber: 21
                                                    }, this),
                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                        className: "pd-stage-v",
                                                        children: s.ticks
                                                    }, void 0, false, {
                                                        fileName: "[project]/src/components/docs/runner.tsx",
                                                        lineNumber: 357,
                                                        columnNumber: 21
                                                    }, this)
                                                ]
                                            }, void 0, true, {
                                                fileName: "[project]/src/components/docs/runner.tsx",
                                                lineNumber: 355,
                                                columnNumber: 19
                                            }, this),
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                className: "pd-stage-sub",
                                                children: "VARIABLES"
                                            }, void 0, false, {
                                                fileName: "[project]/src/components/docs/runner.tsx",
                                                lineNumber: 359,
                                                columnNumber: 19
                                            }, this),
                                            vars.length === 0 && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                className: "pd-stage-empty",
                                                children: "none"
                                            }, void 0, false, {
                                                fileName: "[project]/src/components/docs/runner.tsx",
                                                lineNumber: 360,
                                                columnNumber: 41
                                            }, this),
                                            vars.map(([k, v])=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                    className: "pd-stage-row",
                                                    children: [
                                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                            className: "pd-stage-k",
                                                            children: k
                                                        }, void 0, false, {
                                                            fileName: "[project]/src/components/docs/runner.tsx",
                                                            lineNumber: 363,
                                                            columnNumber: 23
                                                        }, this),
                                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                            className: "pd-stage-v",
                                                            children: (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["fmt"])(v)
                                                        }, void 0, false, {
                                                            fileName: "[project]/src/components/docs/runner.tsx",
                                                            lineNumber: 364,
                                                            columnNumber: 23
                                                        }, this)
                                                    ]
                                                }, k, true, {
                                                    fileName: "[project]/src/components/docs/runner.tsx",
                                                    lineNumber: 362,
                                                    columnNumber: 21
                                                }, this)),
                                            cells.length > 0 && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Fragment"], {
                                                children: [
                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                        className: "pd-stage-sub",
                                                        children: "MEMORY"
                                                    }, void 0, false, {
                                                        fileName: "[project]/src/components/docs/runner.tsx",
                                                        lineNumber: 369,
                                                        columnNumber: 23
                                                    }, this),
                                                    cells.slice(0, 8).map(([k, v])=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                            className: "pd-stage-row",
                                                            children: [
                                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                                    className: "pd-stage-k",
                                                                    children: [
                                                                        "[",
                                                                        k,
                                                                        "]"
                                                                    ]
                                                                }, void 0, true, {
                                                                    fileName: "[project]/src/components/docs/runner.tsx",
                                                                    lineNumber: 372,
                                                                    columnNumber: 27
                                                                }, this),
                                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                                    className: "pd-stage-v",
                                                                    children: (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["fmt"])(v)
                                                                }, void 0, false, {
                                                                    fileName: "[project]/src/components/docs/runner.tsx",
                                                                    lineNumber: 373,
                                                                    columnNumber: 27
                                                                }, this)
                                                            ]
                                                        }, k, true, {
                                                            fileName: "[project]/src/components/docs/runner.tsx",
                                                            lineNumber: 371,
                                                            columnNumber: 25
                                                        }, this)),
                                                    cells.length > 8 && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                        className: "pd-stage-empty",
                                                        children: [
                                                            "+",
                                                            cells.length - 8,
                                                            " more"
                                                        ]
                                                    }, void 0, true, {
                                                        fileName: "[project]/src/components/docs/runner.tsx",
                                                        lineNumber: 376,
                                                        columnNumber: 44
                                                    }, this)
                                                ]
                                            }, void 0, true),
                                            displayNodes.length > 0 && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Fragment"], {
                                                children: [
                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                        className: "pd-stage-sub",
                                                        children: "DISPLAY"
                                                    }, void 0, false, {
                                                        fileName: "[project]/src/components/docs/runner.tsx",
                                                        lineNumber: 381,
                                                        columnNumber: 23
                                                    }, this),
                                                    displayNodes.map((d)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                            className: "pd-stage-row",
                                                            children: [
                                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                                    className: "pd-stage-k",
                                                                    children: d.name
                                                                }, void 0, false, {
                                                                    fileName: "[project]/src/components/docs/runner.tsx",
                                                                    lineNumber: 384,
                                                                    columnNumber: 27
                                                                }, this),
                                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                                    className: "pd-stage-v",
                                                                    children: s.displays[d.name ?? "_"] !== undefined ? (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["fmt"])(s.displays[d.name ?? "_"]) : "-"
                                                                }, void 0, false, {
                                                                    fileName: "[project]/src/components/docs/runner.tsx",
                                                                    lineNumber: 385,
                                                                    columnNumber: 27
                                                                }, this)
                                                            ]
                                                        }, d.id, true, {
                                                            fileName: "[project]/src/components/docs/runner.tsx",
                                                            lineNumber: 383,
                                                            columnNumber: 25
                                                        }, this))
                                                ]
                                            }, void 0, true)
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/src/components/docs/runner.tsx",
                                        lineNumber: 345,
                                        columnNumber: 17
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/src/components/docs/runner.tsx",
                                lineNumber: 288,
                                columnNumber: 13
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/src/components/docs/runner.tsx",
                        lineNumber: 273,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: "pd-fig-bar",
                        style: {
                            borderTop: "1px solid var(--p-line)"
                        },
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                type: "button",
                                className: "pd-btn pd-btn-go",
                                onClick: tick,
                                children: "RUN"
                            }, void 0, false, {
                                fileName: "[project]/src/components/docs/runner.tsx",
                                lineNumber: 399,
                                columnNumber: 11
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                type: "button",
                                className: `pd-btn pd-btn-go ${looping ? "is-on" : ""}`,
                                onClick: ()=>setLooping((v)=>!v),
                                children: looping ? "STOP" : "LOOP"
                            }, void 0, false, {
                                fileName: "[project]/src/components/docs/runner.tsx",
                                lineNumber: 400,
                                columnNumber: 11
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                className: "pd-speed",
                                children: SPEEDS.map((sp)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                        type: "button",
                                        className: `pd-btn ${speed === sp.ms ? "is-on" : ""}`,
                                        onClick: ()=>setSpeed(sp.ms),
                                        children: sp.label
                                    }, sp.label, false, {
                                        fileName: "[project]/src/components/docs/runner.tsx",
                                        lineNumber: 409,
                                        columnNumber: 15
                                    }, this))
                            }, void 0, false, {
                                fileName: "[project]/src/components/docs/runner.tsx",
                                lineNumber: 407,
                                columnNumber: 11
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                type: "button",
                                className: "pd-btn pd-btn-warn",
                                onClick: reset,
                                children: "RESET"
                            }, void 0, false, {
                                fileName: "[project]/src/components/docs/runner.tsx",
                                lineNumber: 416,
                                columnNumber: 11
                            }, this),
                            note && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                className: "pd-pad-hint",
                                children: note
                            }, void 0, false, {
                                fileName: "[project]/src/components/docs/runner.tsx",
                                lineNumber: 417,
                                columnNumber: 20
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/src/components/docs/runner.tsx",
                        lineNumber: 398,
                        columnNumber: 9
                    }, this),
                    keys && keypad && keypad.length > 0 && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: "pd-fig-bar",
                        style: {
                            borderTop: "none"
                        },
                        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                            className: "pd-pad",
                            children: [
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                    className: "pd-stage-sub",
                                    style: {
                                        margin: 0,
                                        marginRight: 6
                                    },
                                    children: "KEYS"
                                }, void 0, false, {
                                    fileName: "[project]/src/components/docs/runner.tsx",
                                    lineNumber: 423,
                                    columnNumber: 15
                                }, this),
                                keypad.map((k)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                        type: "button",
                                        className: `pd-key ${heldView.has(k) ? "is-hold" : ""}`,
                                        onPointerDown: (e)=>{
                                            e.preventDefault();
                                            pressKey(k, true);
                                        },
                                        onPointerUp: ()=>pressKey(k, false),
                                        onPointerLeave: ()=>pressKey(k, false),
                                        onPointerCancel: ()=>pressKey(k, false),
                                        children: k === "SPACE" ? "␣" : k
                                    }, k, false, {
                                        fileName: "[project]/src/components/docs/runner.tsx",
                                        lineNumber: 425,
                                        columnNumber: 17
                                    }, this)),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                    className: "pd-pad-hint",
                                    children: "press and hold, then LOOP"
                                }, void 0, false, {
                                    fileName: "[project]/src/components/docs/runner.tsx",
                                    lineNumber: 437,
                                    columnNumber: 15
                                }, this)
                            ]
                        }, void 0, true, {
                            fileName: "[project]/src/components/docs/runner.tsx",
                            lineNumber: 422,
                            columnNumber: 13
                        }, this)
                    }, void 0, false, {
                        fileName: "[project]/src/components/docs/runner.tsx",
                        lineNumber: 421,
                        columnNumber: 11
                    }, this),
                    log && s.log.length > 0 && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: "pd-log",
                        children: s.log.map((row, i)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                className: `pd-log-row ${row.err ? "is-err" : ""}`,
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                        className: "pd-log-n",
                                        children: [
                                            "#",
                                            row.n
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/src/components/docs/runner.tsx",
                                        lineNumber: 446,
                                        columnNumber: 17
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                        children: row.text
                                    }, void 0, false, {
                                        fileName: "[project]/src/components/docs/runner.tsx",
                                        lineNumber: 447,
                                        columnNumber: 17
                                    }, this)
                                ]
                            }, `${row.n}-${i}`, true, {
                                fileName: "[project]/src/components/docs/runner.tsx",
                                lineNumber: 445,
                                columnNumber: 15
                            }, this))
                    }, void 0, false, {
                        fileName: "[project]/src/components/docs/runner.tsx",
                        lineNumber: 443,
                        columnNumber: 11
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: "pd-term",
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                className: "pd-term-prompt",
                                children: "OUT"
                            }, void 0, false, {
                                fileName: "[project]/src/components/docs/runner.tsx",
                                lineNumber: 454,
                                columnNumber: 11
                            }, this),
                            s.outs.length === 0 && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                className: "pd-term-empty",
                                children: "nothing printed yet"
                            }, void 0, false, {
                                fileName: "[project]/src/components/docs/runner.tsx",
                                lineNumber: 455,
                                columnNumber: 35
                            }, this),
                            s.outs.map((v, i)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                    className: "pd-term-val",
                                    children: (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["fmt"])(v)
                                }, i, false, {
                                    fileName: "[project]/src/components/docs/runner.tsx",
                                    lineNumber: 457,
                                    columnNumber: 13
                                }, this))
                        ]
                    }, void 0, true, {
                        fileName: "[project]/src/components/docs/runner.tsx",
                        lineNumber: 453,
                        columnNumber: 9
                    }, this),
                    s.errs.length > 0 && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: "pd-term",
                        style: {
                            borderTop: "none"
                        },
                        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                            className: "pd-term-err",
                            children: s.errs[0]
                        }, void 0, false, {
                            fileName: "[project]/src/components/docs/runner.tsx",
                            lineNumber: 462,
                            columnNumber: 13
                        }, this)
                    }, void 0, false, {
                        fileName: "[project]/src/components/docs/runner.tsx",
                        lineNumber: 461,
                        columnNumber: 11
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/src/components/docs/runner.tsx",
                lineNumber: 272,
                columnNumber: 7
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/src/components/docs/runner.tsx",
        lineNumber: 266,
        columnNumber: 5
    }, this);
}
}),
"[project]/src/components/docs/programs.ts [app-ssr] (ecmascript)", ((__turbopack_context__) => {
"use strict";

// Demo programs for the documentation site. Every program is a real POLIAC
// Program object, executable by the machine's own evaluator
// (src/shape-computer/evaluator.ts). Node coordinates come from the build
// tables in documentation.md (§15) so readers can rebuild them 1:1 in the
// real editor.
__turbopack_context__.s([
    "GALLERY",
    ()=>GALLERY,
    "arrayMachine",
    ()=>arrayMachine,
    "arrayPattern",
    ()=>arrayPattern,
    "counter",
    ()=>counter,
    "cyclic",
    ()=>cyclic,
    "keymove",
    ()=>keymove,
    "onePlusOne",
    ()=>onePlusOne,
    "typewriter",
    ()=>typewriter,
    "vfs",
    ()=>vfs,
    "waveDemo",
    ()=>waveDemo,
    "whileLoop",
    ()=>whileLoop
]);
const n = (id, kind, x, y, extra = {})=>({
        id,
        kind,
        x,
        y,
        ...extra
    });
const cn = (id, from, to, port)=>({
        id,
        from,
        to,
        ...port ? {
            port
        } : {}
    });
const int = (v)=>({
        valueType: "int",
        value: v
    });
const str = (v)=>({
        valueType: "string",
        value: v
    });
const list = (...items)=>({
        valueType: "list",
        items
    });
const onePlusOne = ()=>({
        nodes: [
            n("v1", "value", 110, 170, {
                value: int(1)
            }),
            n("v2", "value", 110, 300, {
                value: int(1)
            }),
            n("add", "operator", 300, 235, {
                op: "add"
            }),
            n("pr", "print", 490, 235)
        ],
        conns: [
            cn("c1", "v1", "add", "A"),
            cn("c2", "v2", "add", "B"),
            cn("c3", "add", "pr")
        ]
    });
const waveDemo = ()=>({
        nodes: [
            n("rx", "read", 110, 190, {
                name: "x"
            }),
            n("one", "value", 110, 320, {
                value: int(1)
            }),
            n("add", "operator", 300, 255, {
                op: "add"
            }),
            n("wx", "write", 490, 255, {
                name: "x"
            }),
            n("dx", "display", 300, 400, {
                name: "x"
            })
        ],
        conns: [
            cn("c1", "rx", "add", "A"),
            cn("c2", "one", "add", "B"),
            cn("c3", "add", "wx"),
            cn("c4", "rx", "dx")
        ]
    });
const counter = ()=>({
        nodes: [
            n("rx", "read", 100, 200, {
                name: "x"
            }),
            n("one", "value", 100, 320, {
                value: int(1)
            }),
            n("add", "operator", 280, 260, {
                op: "add"
            }),
            n("wx", "write", 460, 260, {
                name: "x"
            }),
            n("rx2", "read", 100, 420, {
                name: "x"
            }),
            n("dx", "display", 280, 420, {
                name: "x"
            })
        ],
        conns: [
            cn("c1", "rx", "add", "A"),
            cn("c2", "one", "add", "B"),
            cn("c3", "add", "wx"),
            cn("c4", "rx2", "dx")
        ]
    });
const whileLoop = ()=>({
        nodes: [
            n("lstart", "label", 80, 340, {
                name: "START"
            }),
            n("rx1", "read", 240, 300, {
                name: "x"
            }),
            n("five", "value", 240, 180, {
                value: int(5)
            }),
            n("cmp", "operator", 420, 260, {
                op: "lt"
            }),
            n("jif", "jumpif", 600, 260),
            n("lbody", "label", 80, 520, {
                name: "BODY"
            }),
            n("rx2", "read", 240, 520, {
                name: "x"
            }),
            n("one", "value", 240, 640, {
                value: int(1)
            }),
            n("inc", "operator", 420, 580, {
                op: "add"
            }),
            n("wx", "write", 600, 580, {
                name: "x"
            }),
            n("jmp", "jump", 780, 580),
            n("lend", "label", 80, 740, {
                name: "END"
            }),
            n("rx3", "read", 240, 740, {
                name: "x"
            }),
            n("dx", "display", 420, 740, {
                name: "x"
            })
        ],
        conns: [
            cn("c1", "lstart", "rx1"),
            cn("c2", "rx1", "cmp", "A"),
            cn("c3", "five", "cmp", "B"),
            cn("c4", "cmp", "jif", "in"),
            cn("c5", "lbody", "jif", "A"),
            cn("c6", "lend", "jif", "B"),
            cn("c7", "lbody", "rx2"),
            cn("c8", "rx2", "inc", "A"),
            cn("c9", "one", "inc", "B"),
            cn("c10", "inc", "wx"),
            cn("c11", "inc", "jmp"),
            cn("c12", "lstart", "jmp", "A"),
            cn("c13", "lend", "rx3"),
            cn("c14", "rx3", "dx")
        ]
    });
const keymove = ()=>({
        nodes: [
            n("kright", "in", 100, 200, {
                name: "KEY:RIGHT"
            }),
            n("rx", "read", 100, 320, {
                name: "x"
            }),
            n("add", "operator", 280, 260, {
                op: "add"
            }),
            n("wx", "write", 460, 260, {
                name: "x"
            }),
            n("rx2", "read", 100, 420, {
                name: "x"
            }),
            n("dx", "display", 280, 420, {
                name: "x"
            }),
            n("mid", "value", 100, 540, {
                value: int(32)
            }),
            n("xy", "xy", 280, 540)
        ],
        conns: [
            cn("c1", "kright", "add", "A"),
            cn("c2", "rx", "add", "B"),
            cn("c3", "add", "wx"),
            cn("c4", "rx2", "dx"),
            cn("c5", "rx2", "xy", "A"),
            cn("c6", "mid", "xy", "B")
        ]
    });
const arrayMachine = ()=>({
        nodes: [
            n("ri", "read", 100, 200, {
                name: "i"
            }),
            n("two", "value", 100, 320, {
                value: int(2)
            }),
            n("mul", "operator", 280, 260, {
                op: "multiply"
            }),
            n("st", "store", 460, 260),
            n("ri2", "read", 100, 420, {
                name: "i"
            }),
            n("one", "value", 100, 540, {
                value: int(1)
            }),
            n("inc", "operator", 280, 480, {
                op: "add"
            }),
            n("wi", "write", 460, 480, {
                name: "i"
            }),
            n("ld", "load", 460, 620),
            n("dm", "display", 640, 620, {
                name: "m"
            })
        ],
        conns: [
            cn("c1", "ri", "mul", "A"),
            cn("c2", "two", "mul", "B"),
            cn("c3", "mul", "st", "B"),
            cn("c4", "ri", "st", "A"),
            cn("c5", "ri2", "inc", "A"),
            cn("c6", "one", "inc", "B"),
            cn("c7", "inc", "wi"),
            cn("c8", "ri", "ld", "A"),
            cn("c9", "ld", "dm")
        ]
    });
const vfs = ()=>({
        nodes: [
            n("p1", "value", 110, 200, {
                value: str("/docs/hello.txt")
            }),
            n("t1", "value", 110, 320, {
                value: str("HELLO VFS")
            }),
            n("fw", "file", 320, 260, {
                op: "write"
            }),
            n("p2", "value", 110, 460, {
                value: str("/docs")
            }),
            n("fl", "file", 320, 460, {
                op: "list"
            }),
            n("pr", "print", 520, 460),
            n("p3", "value", 110, 600, {
                value: str("/docs/hello.txt")
            }),
            n("fr", "file", 320, 600, {
                op: "read"
            }),
            n("pr2", "print", 520, 600)
        ],
        conns: [
            cn("c1", "p1", "fw", "A"),
            cn("c2", "t1", "fw", "B"),
            cn("c3", "p2", "fl", "A"),
            cn("c4", "fl", "pr"),
            cn("c5", "p3", "fr", "A"),
            cn("c6", "fr", "pr2")
        ]
    });
const typewriter = ()=>({
        nodes: [
            n("klast", "in", 130, 210, {
                name: "KEYEV:LAST"
            }),
            n("pr", "print", 360, 210),
            n("dx", "display", 360, 340, {
                name: "typed"
            })
        ],
        conns: [
            cn("c1", "klast", "pr"),
            cn("c2", "klast", "dx")
        ]
    });
const arrayPattern = ()=>({
        nodes: [
            n("i", "value", 110, 200, {
                value: int(3)
            }),
            n("ld", "load", 330, 200),
            n("out", "print", 530, 200)
        ],
        conns: [
            cn("c1", "i", "ld", "A"),
            cn("c2", "ld", "out")
        ]
    });
const cyclic = ()=>({
        nodes: [
            n("a", "value", 120, 210, {
                value: int(1)
            }),
            n("b", "operator", 320, 210, {
                op: "add"
            }),
            n("c", "operator", 520, 210, {
                op: "add"
            })
        ],
        conns: [
            cn("c1", "a", "b", "A"),
            cn("c2", "b", "c", "A"),
            cn("c3", "c", "b", "B")
        ]
    });
const g = (kind, name, group, ports, behavior, node = {}, config, note)=>({
        kind,
        name,
        group,
        ports,
        behavior,
        config,
        note,
        node: {
            id: `g_${kind}${config ? `_${config}` : ""}`,
            kind,
            x: 170,
            y: 70,
            ...node
        }
    });
const GALLERY = [
    // SOURCES
    g("value", "value", "SOURCES", "none, one output", "Seeds its configured constant every tick. The bottom of every dataflow.", {
        value: int(3)
    }, "any constant: int, number, string, list", "Circle size follows the value's magnitude. Edit by double-clicking."),
    g("read", "read", "SOURCES", "none, one output", "Produces a variable's value as it was at tick start. Unwritten names read int 0.", {
        name: "x"
    }, "variable name"),
    g("in", "in", "SOURCES", "none, one output", "Produces the current value of one hardware channel. Unknown channels read 0, never error.", {
        name: "KEY:RIGHT"
    }, "channel DEV:CHANNEL"),
    g("label", "label", "SOURCES", "none, one output", "Produces its own name as a string. Marks where execution is; the first label is the entry.", {
        name: "LOOP"
    }, "region name"),
    // COMPUTE
    g("operator", "operator", "COMPUTE", "A, B, one output", "Fires when both operands arrive and outputs the result. Shape encodes the op: square + and -, pentagon ×, star ÷, triangle comparisons.", {
        op: "add"
    }, "op: add sub multiply divide lt gt eq neq"),
    g("if", "if", "COMPUTE", "in, A, B, one output", "Outputs A when the condition is a non-zero number, B when it is zero.", {}, "no config", "The condition must be numeric. For control flow use jumpif."),
    g("load", "load", "COMPUTE", "A, one output", "Reads the value at the address on A, as of tick start. Int addresses a memory cell, a string names a variable.", {}, "no config"),
    g("file", "file", "COMPUTE", "A (path), B (data), one output", "Performs one disk operation and outputs its result.", {
        op: "write"
    }, "op: read write delete rename mkdir list exists"),
    // SINKS
    g("write", "write", "SINKS", "in", "Schedules a variable to hold the value, committed after the tick. Last write in a tick wins.", {
        name: "x"
    }, "variable name"),
    g("store", "store", "SINKS", "A (address), B (value)", "Writes to the computed address: int ≥ 0 memory cell, string variable.", {}, "no config"),
    g("print", "print", "SINKS", "in", "Appends the value to the OUTPUT strip of the current tick.", {}, "no config"),
    g("display", "display", "SINKS", "in", "Shows the value on the STAGE under its name and keeps it there across ticks.", {
        name: "x"
    }, "register name"),
    g("xy", "xy", "SINKS", "A (x), B (y)", "Moves the plotter to (x, y); the COMPUTER tab draws its trail. Position persists.", {}, "no config"),
    g("gfx", "gfx", "SINKS", "per op", "Emits one drawing command for the 64×64 screen, rasterized after the tick.", {
        op: "rect"
    }, "op: cls pen px rect line circle text"),
    // CONTROL
    g("jump", "jump", "CONTROL", "in (activation), A (target)", "Next tick, execution continues at the target label's region.", {}, "no config"),
    g("jumpif", "jumpif", "CONTROL", "in (condition), A (true), B (false, optional)", "Jumps to A on a non-zero condition, to B on zero. A missing B with a zero condition halts the program.", {}, "no config")
];
}),
];

//# sourceMappingURL=src_components_docs_0a11fcfd._.js.map