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
const eff = (n, produced)=>produced?.[n.id] ?? n.value;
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
// stroke color per kind (mirrors Machine.tsx)
const strokeOf = (n)=>n.kind === "value" ? n.value ? __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"][n.value.valueType] : __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].op : n.kind === "read" ? __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].read : n.kind === "write" ? __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].write : n.kind === "load" ? __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].load : n.kind === "store" ? __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].store : n.kind === "file" ? __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].file : n.kind === "in" ? __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].in : n.kind === "if" ? __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].if : n.kind === "label" ? __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].label : n.kind === "jump" ? __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].jump : n.kind === "jumpif" ? __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].jumpif : n.kind === "display" ? __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].display : n.kind === "xy" ? __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].xy : n.kind === "gfx" ? __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].gfx : n.kind === "gate" ? __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].gate : n.kind === "dff" ? __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].dff : n.kind === "reg" ? __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].reg : n.kind === "mux" ? __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].mux : n.kind === "demux" ? __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].demux : n.kind === "split" ? __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].split : n.kind === "join" ? __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].join : n.kind === "slice" ? __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].slice : n.kind === "pin" ? __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].pin : n.kind === "comp" ? __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].comp : __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].op;
// port geometry with render-time values (value circles resize with data)
const portOf = (n, p, v, defs)=>{
    if (n.kind === "value" || n.kind === "read") {
        const r = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["dia"])(v ?? n.value) / 2;
        return p === "out" ? {
            x: n.x + r,
            y: n.y
        } : {
            x: n.x,
            y: n.y
        };
    }
    if (n.kind === "in") {
        return p === "out" ? {
            x: n.x + 20,
            y: n.y
        } : {
            x: n.x,
            y: n.y
        };
    }
    if (n.kind === "operator") {
        if (p === "A") return {
            x: n.x,
            y: n.y - 28
        };
        if (p === "B") return {
            x: n.x,
            y: n.y + 28
        };
        return {
            x: n.x + 28,
            y: n.y
        };
    }
    if (n.kind === "if") {
        if (p === "in") return {
            x: n.x - 32,
            y: n.y
        };
        if (p === "A") return {
            x: n.x,
            y: n.y - 32
        };
        if (p === "B") return {
            x: n.x,
            y: n.y + 32
        };
        return {
            x: n.x + 32,
            y: n.y
        };
    }
    if (n.kind === "xy") {
        if (p === "A") return {
            x: n.x,
            y: n.y - 28
        };
        if (p === "B") return {
            x: n.x,
            y: n.y + 28
        };
        return {
            x: n.x,
            y: n.y
        };
    }
    if (n.kind === "load") {
        if (p === "A") return {
            x: n.x - 32,
            y: n.y
        };
        return {
            x: n.x + 32,
            y: n.y
        };
    }
    if (n.kind === "store") {
        if (p === "A") return {
            x: n.x,
            y: n.y - 32
        };
        if (p === "B") return {
            x: n.x,
            y: n.y + 32
        };
        return {
            x: n.x,
            y: n.y
        };
    }
    if (n.kind === "file") {
        if (p === "A") return {
            x: n.x - 36,
            y: n.y
        };
        if (p === "B") return {
            x: n.x,
            y: n.y - 36
        };
        return {
            x: n.x + 36,
            y: n.y
        };
    }
    if (n.kind === "label") {
        return p === "out" ? {
            x: n.x + 38,
            y: n.y
        } : {
            x: n.x,
            y: n.y
        };
    }
    if (n.kind === "jump") {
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
        if (p === "in") return {
            x: n.x - 32,
            y: n.y
        };
        if (p === "A") return {
            x: n.x,
            y: n.y - 32
        };
        if (p === "B") return {
            x: n.x,
            y: n.y + 32
        };
        return {
            x: n.x,
            y: n.y
        };
    }
    if (n.kind === "gfx") {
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
    // ---- hardware primitives (ISA v3), same geometry as the machine ----
    if (n.kind === "gate") {
        const h = 24;
        if (n.op === "not") return p === "in" ? {
            x: n.x - h,
            y: n.y
        } : {
            x: n.x + h,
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
    if (n.kind === "dff" || n.kind === "reg") {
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
        };
    }
    if (n.kind === "mux") {
        const h = 28;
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
    if (n.kind === "demux") {
        const h = 28;
        if (p === "in") return {
            x: n.x - h,
            y: n.y
        };
        if (p === "A") return {
            x: n.x,
            y: n.y - h
        };
        if (p === "Y1") return {
            x: n.x + h,
            y: n.y + 14
        };
        return {
            x: n.x + h,
            y: n.y - 14
        };
    }
    if (n.kind === "split") {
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
        if (p === "A") return {
            x: n.x - 28,
            y: n.y - 14
        };
        if (p === "B") return {
            x: n.x - 28,
            y: n.y + 14
        };
        return {
            x: n.x + 36,
            y: n.y
        };
    }
    if (n.kind === "slice") {
        return p === "in" ? {
            x: n.x - 32,
            y: n.y
        } : {
            x: n.x + 32,
            y: n.y
        };
    }
    if (n.kind === "pin") {
        return p === "in" ? {
            x: n.x - 28,
            y: n.y
        } : {
            x: n.x + 28,
            y: n.y
        };
    }
    if (n.kind === "comp") {
        const def = defs?.find((d)=>d.id === n.ref);
        const ins = (def?.nodes ?? []).filter((m)=>m.kind === "pin" && m.dir === "in");
        const outs = (def?.nodes ?? []).filter((m)=>m.kind === "pin" && m.dir === "out");
        const on = p === "in" ? ins : outs;
        const i = Math.max(0, on.findIndex((m)=>m.name === p));
        return {
            x: n.x + (p === "in" ? -54 : 54),
            y: n.y + (i - (Math.max(on.length, 1) - 1) / 2) * 22
        };
    }
    // print / write / display
    if (p === "in") return {
        x: n.x - 32,
        y: n.y
    };
    return {
        x: n.x,
        y: n.y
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
    for (const n of nodes){
        const v = eff(n, produced);
        const r = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["dia"])(v) / 2;
        const kinds = {
            big: n.kind === "value" || n.kind === "read",
            square: n.kind === "store" || n.kind === "xy",
            wide: n.kind === "label" || n.kind === "jump" || n.kind === "load" || n.kind === "display" || n.kind === "file" || n.kind === "print" || n.kind === "write" || n.kind === "gfx" || n.kind === "operator" || n.kind === "if" || n.kind === "jumpif"
        };
        if (kinds.big) {
            grow(n.x - r, n.y - r);
            grow(n.x + r + 8, n.y + r);
        } else if (n.kind === "in") {
            grow(n.x - 22, n.y - 22);
            grow(n.x + 30, n.y + 22);
        } else if (kinds.square) {
            grow(n.x - 34, n.y - 34);
            grow(n.x + 34, n.y + 34);
        } else if (n.kind === "file") {
            grow(n.x - 42, n.y - 40);
            grow(n.x + 42, n.y + 40);
        } else if (n.kind === "label") {
            grow(n.x - 44, n.y - 30);
            grow(n.x + 42, n.y + 16);
        } else if (n.kind === "jump") {
            grow(n.x - 40, n.y - 26);
            grow(n.x + 40, n.y + 18);
        } else if (n.kind === "gfx") {
            grow(n.x - 36, n.y - 36);
            grow(n.x + 36, n.y + 36);
        } else if (n.kind === "gate") {
            grow(n.x - 32, n.y - 32);
            grow(n.x + 32, n.y + 32);
        } else if (n.kind === "dff" || n.kind === "reg") {
            grow(n.x - 48, n.y - 34);
            grow(n.x + 48, n.y + 34);
        } else if (n.kind === "mux" || n.kind === "demux") {
            grow(n.x - 40, n.y - 36);
            grow(n.x + 40, n.y + 36);
        } else if (n.kind === "split") {
            const bw = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$isa$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["isBusWidth"])(n.width) ? n.width : 1;
            const half = Math.max(48, bw * 12 + 12) / 2;
            grow(n.x - 38, n.y - half - 6);
            grow(n.x + 38, n.y + half + 6);
        } else if (n.kind === "join") {
            grow(n.x - 38, n.y - 34);
            grow(n.x + 42, n.y + 34);
        } else if (n.kind === "slice" || n.kind === "pin") {
            grow(n.x - 36, n.y - 26);
            grow(n.x + 36, n.y + 26);
        } else if (n.kind === "comp") {
            grow(n.x - 58, n.y - 70);
            grow(n.x + 58, n.y + 70);
        } else {
            grow(n.x - 46, n.y - 40);
            grow(n.x + 46, n.y + 40);
        }
        // compute nodes may grow a produced bubble to the right
        if (n.kind === "operator" || n.kind === "if" || n.kind === "gate" || n.kind === "mux" || n.kind === "join") {
            const h = n.kind === "operator" ? 28 : n.kind === "gate" ? 24 : n.kind === "join" ? 36 : n.kind === "mux" ? 46 : 32;
            if (produced?.[n.id]) grow(n.x + h + 18 + (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["dia"])(produced[n.id]) / 2 + 4, n.y);
        }
    }
    if (!nodes.length) return "0 0 400 200";
    return `${Math.round(minX - 30)} ${Math.round(minY - 34)} ${Math.round(maxX - minX + 148)} ${Math.round(maxY - minY + 62)}`;
}
function NodeCanvas({ uid, nodes, conns, defs, activeNodes, activeConns, produced, displays, xyPos, hotPorts, portLabels, regions, entryLabel, maxWidth, className }) {
    const nodeById = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useMemo"])(()=>new Map(nodes.map((n)=>[
                n.id,
                n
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
    const isHot = (n, p)=>hotPorts?.has(`${n.id}:${p}`) ?? false;
    const portCircle = (n, p, color, key)=>{
        // portOf returns absolute coords; this circle renders inside the node's
        // translated group, so subtract the node origin (mirrors Machine.tsx)
        const pos = portOf(n, p, eff(n, produced), defs);
        const lx = pos.x - n.x;
        const ly = pos.y - n.y;
        const hot = p !== "out" && isHot(n, p);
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
                    lineNumber: 283,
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
                    lineNumber: 285,
                    columnNumber: 11
                }, this)
            ]
        }, key ?? p, true, {
            fileName: "[project]/src/components/docs/canvas.tsx",
            lineNumber: 282,
            columnNumber: 7
        }, this);
    };
    const renderNode = (n)=>{
        const v = eff(n, produced);
        const pv = produced?.[n.id];
        const stroke = strokeOf(n);
        const act = activeNodes?.has(n.id) ?? false;
        const halo = act ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("circle", {
            r: 40,
            fill: "none",
            stroke: stroke,
            strokeWidth: "0.6",
            opacity: "0.5",
            className: "pd-halo"
        }, void 0, false, {
            fileName: "[project]/src/components/docs/canvas.tsx",
            lineNumber: 300,
            columnNumber: 24
        }, this) : null;
        const body = (()=>{
            switch(n.kind){
                case "value":
                    {
                        const r = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["dia"])(v ?? n.value) / 2;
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
                                    lineNumber: 309,
                                    columnNumber: 15
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("text", {
                                    textAnchor: "middle",
                                    dy: "0.35em",
                                    style: LABEL,
                                    fill: DARK,
                                    children: (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["fmt"])(v ?? n.value)
                                }, void 0, false, {
                                    fileName: "[project]/src/components/docs/canvas.tsx",
                                    lineNumber: 310,
                                    columnNumber: 15
                                }, this),
                                portCircle(n, "out", stroke)
                            ]
                        }, void 0, true);
                    }
                case "read":
                    {
                        const cv = v ?? n.value;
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
                                    lineNumber: 321,
                                    columnNumber: 15
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("text", {
                                    textAnchor: "middle",
                                    dy: "-0.1em",
                                    style: LABEL_SM,
                                    fill: DARK,
                                    children: n.name ?? "_"
                                }, void 0, false, {
                                    fileName: "[project]/src/components/docs/canvas.tsx",
                                    lineNumber: 322,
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
                                    lineNumber: 323,
                                    columnNumber: 15
                                }, this),
                                portCircle(n, "out", stroke)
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
                                    lineNumber: 333,
                                    columnNumber: 15
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("text", {
                                    textAnchor: "middle",
                                    dy: "-0.1em",
                                    style: LABEL_SM,
                                    fill: hot ? DARK : stroke,
                                    children: (n.name ?? "?").slice(0, 10)
                                }, void 0, false, {
                                    fileName: "[project]/src/components/docs/canvas.tsx",
                                    lineNumber: 334,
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
                                    lineNumber: 335,
                                    columnNumber: 15
                                }, this),
                                portCircle(n, "out", stroke)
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
                                    lineNumber: 344,
                                    columnNumber: 15
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("text", {
                                    textAnchor: "middle",
                                    dy: "0.35em",
                                    style: LABEL_SM,
                                    fill: stroke,
                                    children: [
                                        "⚑ ",
                                        n.name ?? "?"
                                    ]
                                }, void 0, true, {
                                    fileName: "[project]/src/components/docs/canvas.tsx",
                                    lineNumber: 345,
                                    columnNumber: 15
                                }, this),
                                entryLabel === n.name && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("text", {
                                    textAnchor: "middle",
                                    y: -22,
                                    style: LABEL_SM,
                                    fill: stroke,
                                    children: "entry"
                                }, void 0, false, {
                                    fileName: "[project]/src/components/docs/canvas.tsx",
                                    lineNumber: 347,
                                    columnNumber: 17
                                }, this),
                                portCircle(n, "out", stroke)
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
                                    lineNumber: 357,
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
                                    lineNumber: 358,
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
                                    lineNumber: 359,
                                    columnNumber: 15
                                }, this),
                                portCircle(n, "in", stroke),
                                portCircle(n, "A", stroke)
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
                                    lineNumber: 369,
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
                                    lineNumber: 370,
                                    columnNumber: 15
                                }, this),
                                portCircle(n, "in", stroke),
                                portCircle(n, "A", stroke),
                                portCircle(n, "B", stroke)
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
                                    lineNumber: 381,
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
                                    lineNumber: 382,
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
                                            lineNumber: 385,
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
                                            lineNumber: 386,
                                            columnNumber: 19
                                        }, this)
                                    ]
                                }, void 0, true, {
                                    fileName: "[project]/src/components/docs/canvas.tsx",
                                    lineNumber: 384,
                                    columnNumber: 17
                                }, this),
                                portCircle(n, "in", stroke),
                                portCircle(n, "A", stroke),
                                portCircle(n, "B", stroke),
                                portCircle(n, "out", stroke)
                            ]
                        }, void 0, true);
                    }
                case "operator":
                    {
                        const h = 28;
                        let pts = "";
                        if (n.op === "add" || n.op === "sub") pts = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["poly"])(4, h);
                        else if (n.op === "multiply") pts = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["poly"])(5, h);
                        else if (n.op === "divide") pts = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["star"])(5, h * 1.15, h * 0.5);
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
                                    lineNumber: 406,
                                    columnNumber: 15
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("text", {
                                    textAnchor: "middle",
                                    dy: "0.35em",
                                    style: LABEL,
                                    fill: stroke,
                                    children: opLabel(n.op)
                                }, void 0, false, {
                                    fileName: "[project]/src/components/docs/canvas.tsx",
                                    lineNumber: 407,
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
                                            lineNumber: 410,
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
                                            lineNumber: 411,
                                            columnNumber: 19
                                        }, this)
                                    ]
                                }, void 0, true, {
                                    fileName: "[project]/src/components/docs/canvas.tsx",
                                    lineNumber: 409,
                                    columnNumber: 17
                                }, this),
                                portCircle(n, "A", stroke),
                                portCircle(n, "B", stroke),
                                portCircle(n, "out", stroke)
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
                                    lineNumber: 425,
                                    columnNumber: 15
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("text", {
                                    textAnchor: "middle",
                                    dy: "0.35em",
                                    style: LABEL_SM,
                                    fill: stroke,
                                    children: (n.op ?? "").toUpperCase()
                                }, void 0, false, {
                                    fileName: "[project]/src/components/docs/canvas.tsx",
                                    lineNumber: 426,
                                    columnNumber: 15
                                }, this),
                                (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$isa$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["inputsOf"])(n).map((pp)=>portCircle(n, pp.port, stroke, pp.port))
                            ]
                        }, void 0, true);
                    }
                // ---- hardware primitives (ISA v3): real gates, stateful parts,
                // typed buses and chip instances — drawn exactly like the machine
                case "gate":
                    {
                        const h = 22;
                        const pts = n.op === "not" ? (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["poly"])(3, h * 1.3) : (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["poly"])(6, h);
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
                                    lineNumber: 439,
                                    columnNumber: 15
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("text", {
                                    textAnchor: "middle",
                                    dy: "0.35em",
                                    style: LABEL_SM,
                                    fill: stroke,
                                    children: (n.op ?? "and").toUpperCase()
                                }, void 0, false, {
                                    fileName: "[project]/src/components/docs/canvas.tsx",
                                    lineNumber: 440,
                                    columnNumber: 15
                                }, this),
                                pv && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("g", {
                                    transform: `translate(${h + 16}, 0)`,
                                    className: "pd-produced",
                                    children: [
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("circle", {
                                            r: "12",
                                            fill: pv.value === 1 ? stroke : GRID,
                                            stroke: stroke,
                                            strokeWidth: "1"
                                        }, void 0, false, {
                                            fileName: "[project]/src/components/docs/canvas.tsx",
                                            lineNumber: 443,
                                            columnNumber: 19
                                        }, this),
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("text", {
                                            textAnchor: "middle",
                                            dy: "0.35em",
                                            style: LABEL,
                                            fill: pv.value === 1 ? DARK : stroke,
                                            children: (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["fmt"])(pv)
                                        }, void 0, false, {
                                            fileName: "[project]/src/components/docs/canvas.tsx",
                                            lineNumber: 444,
                                            columnNumber: 19
                                        }, this)
                                    ]
                                }, void 0, true, {
                                    fileName: "[project]/src/components/docs/canvas.tsx",
                                    lineNumber: 442,
                                    columnNumber: 17
                                }, this),
                                (n.op === "not" ? [
                                    "in"
                                ] : [
                                    "A",
                                    "B"
                                ]).map((pp)=>portCircle(n, pp, stroke)),
                                portCircle(n, "out", stroke)
                            ]
                        }, void 0, true);
                    }
                case "dff":
                case "reg":
                    {
                        const w = 84, h = 48;
                        return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Fragment"], {
                            children: [
                                halo,
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("rect", {
                                    x: -w / 2,
                                    y: -h / 2,
                                    width: w,
                                    height: h,
                                    rx: "2",
                                    fill: FILL,
                                    stroke: stroke,
                                    strokeWidth: "1.25"
                                }, void 0, false, {
                                    fileName: "[project]/src/components/docs/canvas.tsx",
                                    lineNumber: 458,
                                    columnNumber: 15
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("text", {
                                    textAnchor: "middle",
                                    dy: "-0.15em",
                                    style: LABEL_SM,
                                    fill: stroke,
                                    children: n.kind === "dff" ? "DFF" : `REG${n.width ?? 1}`
                                }, void 0, false, {
                                    fileName: "[project]/src/components/docs/canvas.tsx",
                                    lineNumber: 459,
                                    columnNumber: 15
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("text", {
                                    textAnchor: "middle",
                                    dy: "1.05em",
                                    style: LABEL,
                                    fill: stroke,
                                    children: pv ? (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["fmt"])(pv) : n.kind === "dff" ? "Q/nQ" : "bus"
                                }, void 0, false, {
                                    fileName: "[project]/src/components/docs/canvas.tsx",
                                    lineNumber: 462,
                                    columnNumber: 15
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("text", {
                                    x: -w / 2 + 5,
                                    y: -2,
                                    style: LABEL_SM,
                                    fill: stroke,
                                    opacity: "0.7",
                                    children: n.kind === "dff" ? "D" : "data"
                                }, void 0, false, {
                                    fileName: "[project]/src/components/docs/canvas.tsx",
                                    lineNumber: 463,
                                    columnNumber: 15
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("text", {
                                    x: -w / 2 + 5,
                                    y: h / 2 - 4,
                                    style: LABEL_SM,
                                    fill: stroke,
                                    opacity: "0.7",
                                    children: n.kind === "dff" ? "clk" : "load"
                                }, void 0, false, {
                                    fileName: "[project]/src/components/docs/canvas.tsx",
                                    lineNumber: 464,
                                    columnNumber: 15
                                }, this),
                                portCircle(n, "A", stroke),
                                portCircle(n, "B", stroke),
                                portCircle(n, "Q", stroke),
                                n.kind === "dff" && portCircle(n, "nQ", stroke)
                            ]
                        }, void 0, true);
                    }
                case "mux":
                    {
                        return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Fragment"], {
                            children: [
                                halo,
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("polygon", {
                                    points: "-28,-26 28,-12 28,12 -28,26",
                                    fill: FILL,
                                    stroke: stroke,
                                    strokeWidth: "1.25"
                                }, void 0, false, {
                                    fileName: "[project]/src/components/docs/canvas.tsx",
                                    lineNumber: 476,
                                    columnNumber: 15
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("text", {
                                    textAnchor: "middle",
                                    dy: "0.35em",
                                    style: LABEL_SM,
                                    fill: stroke,
                                    children: "MUX"
                                }, void 0, false, {
                                    fileName: "[project]/src/components/docs/canvas.tsx",
                                    lineNumber: 477,
                                    columnNumber: 15
                                }, this),
                                pv && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("g", {
                                    transform: "translate(46, 0)",
                                    className: "pd-produced",
                                    children: [
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("circle", {
                                            r: (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["dia"])(pv) / 2,
                                            fill: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"][pv.valueType],
                                            stroke: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"][pv.valueType],
                                            strokeWidth: "1"
                                        }, void 0, false, {
                                            fileName: "[project]/src/components/docs/canvas.tsx",
                                            lineNumber: 480,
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
                                            lineNumber: 481,
                                            columnNumber: 19
                                        }, this)
                                    ]
                                }, void 0, true, {
                                    fileName: "[project]/src/components/docs/canvas.tsx",
                                    lineNumber: 479,
                                    columnNumber: 17
                                }, this),
                                [
                                    "in",
                                    "A",
                                    "B",
                                    "out"
                                ].map((pp)=>portCircle(n, pp, stroke))
                            ]
                        }, void 0, true);
                    }
                case "demux":
                    {
                        return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Fragment"], {
                            children: [
                                halo,
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("polygon", {
                                    points: "-28,-12 28,-26 28,26 -28,12",
                                    fill: FILL,
                                    stroke: stroke,
                                    strokeWidth: "1.25"
                                }, void 0, false, {
                                    fileName: "[project]/src/components/docs/canvas.tsx",
                                    lineNumber: 492,
                                    columnNumber: 15
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("text", {
                                    textAnchor: "middle",
                                    dy: "0.35em",
                                    style: LABEL_SM,
                                    fill: stroke,
                                    children: "DEMUX"
                                }, void 0, false, {
                                    fileName: "[project]/src/components/docs/canvas.tsx",
                                    lineNumber: 493,
                                    columnNumber: 15
                                }, this),
                                [
                                    "in",
                                    "A",
                                    "Y0",
                                    "Y1"
                                ].map((pp)=>portCircle(n, pp, stroke))
                            ]
                        }, void 0, true);
                    }
                case "split":
                    {
                        const bw = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$isa$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["isBusWidth"])(n.width) ? n.width : 1;
                        const sh = Math.max(48, bw * 12 + 12);
                        return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Fragment"], {
                            children: [
                                halo,
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("rect", {
                                    x: -26,
                                    y: -sh / 2,
                                    width: 52,
                                    height: sh,
                                    rx: "2",
                                    fill: FILL,
                                    stroke: stroke,
                                    strokeWidth: "1.25"
                                }, void 0, false, {
                                    fileName: "[project]/src/components/docs/canvas.tsx",
                                    lineNumber: 504,
                                    columnNumber: 15
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("text", {
                                    textAnchor: "middle",
                                    dy: "-0.1em",
                                    style: LABEL_SM,
                                    fill: stroke,
                                    children: "SPLIT"
                                }, void 0, false, {
                                    fileName: "[project]/src/components/docs/canvas.tsx",
                                    lineNumber: 505,
                                    columnNumber: 15
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("text", {
                                    textAnchor: "middle",
                                    dy: "1em",
                                    style: LABEL,
                                    fill: stroke,
                                    children: `×${bw}`
                                }, void 0, false, {
                                    fileName: "[project]/src/components/docs/canvas.tsx",
                                    lineNumber: 506,
                                    columnNumber: 15
                                }, this),
                                portCircle(n, "in", stroke),
                                Array.from({
                                    length: bw
                                }, (_, i)=>portCircle(n, `b${i}`, stroke, `b${i}`))
                            ]
                        }, void 0, true);
                    }
                case "join":
                    {
                        return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Fragment"], {
                            children: [
                                halo,
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("rect", {
                                    x: -30,
                                    y: -26,
                                    width: 60,
                                    height: 52,
                                    rx: "2",
                                    fill: FILL,
                                    stroke: stroke,
                                    strokeWidth: "1.25"
                                }, void 0, false, {
                                    fileName: "[project]/src/components/docs/canvas.tsx",
                                    lineNumber: 516,
                                    columnNumber: 15
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("text", {
                                    textAnchor: "middle",
                                    dy: "-0.1em",
                                    style: LABEL_SM,
                                    fill: stroke,
                                    children: "JOIN"
                                }, void 0, false, {
                                    fileName: "[project]/src/components/docs/canvas.tsx",
                                    lineNumber: 517,
                                    columnNumber: 15
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("text", {
                                    textAnchor: "middle",
                                    dy: "1em",
                                    style: LABEL,
                                    fill: stroke,
                                    children: pv ? (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["fmt"])(pv) : "⨝"
                                }, void 0, false, {
                                    fileName: "[project]/src/components/docs/canvas.tsx",
                                    lineNumber: 518,
                                    columnNumber: 15
                                }, this),
                                [
                                    "A",
                                    "B",
                                    "out"
                                ].map((pp)=>portCircle(n, pp, stroke))
                            ]
                        }, void 0, true);
                    }
                case "slice":
                    {
                        const hi = (n.index ?? 0) + (n.width ?? 1) - 1;
                        return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Fragment"], {
                            children: [
                                halo,
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("rect", {
                                    x: -30,
                                    y: -22,
                                    width: 60,
                                    height: 44,
                                    rx: "2",
                                    fill: FILL,
                                    stroke: stroke,
                                    strokeWidth: "1.25"
                                }, void 0, false, {
                                    fileName: "[project]/src/components/docs/canvas.tsx",
                                    lineNumber: 528,
                                    columnNumber: 15
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("text", {
                                    textAnchor: "middle",
                                    dy: "-0.1em",
                                    style: LABEL_SM,
                                    fill: stroke,
                                    children: "TAP"
                                }, void 0, false, {
                                    fileName: "[project]/src/components/docs/canvas.tsx",
                                    lineNumber: 529,
                                    columnNumber: 15
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("text", {
                                    textAnchor: "middle",
                                    dy: "1em",
                                    style: LABEL,
                                    fill: stroke,
                                    children: `[${n.index ?? 0}:${hi}]`
                                }, void 0, false, {
                                    fileName: "[project]/src/components/docs/canvas.tsx",
                                    lineNumber: 530,
                                    columnNumber: 15
                                }, this),
                                portCircle(n, "in", stroke),
                                portCircle(n, "out", stroke)
                            ]
                        }, void 0, true);
                    }
                case "pin":
                    {
                        return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Fragment"], {
                            children: [
                                halo,
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("rect", {
                                    x: -26,
                                    y: -14,
                                    width: 52,
                                    height: 28,
                                    rx: "2",
                                    fill: FILL,
                                    stroke: stroke,
                                    strokeWidth: "1.25",
                                    strokeDasharray: n.dir === "out" ? "5 3" : undefined
                                }, void 0, false, {
                                    fileName: "[project]/src/components/docs/canvas.tsx",
                                    lineNumber: 540,
                                    columnNumber: 15
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("text", {
                                    textAnchor: "middle",
                                    dy: "0.35em",
                                    style: LABEL_SM,
                                    fill: stroke,
                                    children: (n.name ?? "?").slice(0, 7)
                                }, void 0, false, {
                                    fileName: "[project]/src/components/docs/canvas.tsx",
                                    lineNumber: 542,
                                    columnNumber: 15
                                }, this),
                                portCircle(n, "in", stroke),
                                portCircle(n, "out", stroke)
                            ]
                        }, void 0, true);
                    }
                case "comp":
                    {
                        const def = defs?.find((d)=>d.id === n.ref);
                        const ins = (def?.nodes ?? []).filter((m)=>m.kind === "pin" && m.dir === "in");
                        const outs = (def?.nodes ?? []).filter((m)=>m.kind === "pin" && m.dir === "out");
                        const rows = Math.max(ins.length, outs.length, 1);
                        const ch = Math.max(56, rows * 22 + 16);
                        const cw = 108;
                        const leg = (i, count, side)=>({
                                x: side * (cw / 2),
                                y: (i - (count - 1) / 2) * 22
                            });
                        return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Fragment"], {
                            children: [
                                halo,
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("rect", {
                                    x: -cw / 2,
                                    y: -ch / 2,
                                    width: cw,
                                    height: ch,
                                    rx: "3",
                                    fill: FILL,
                                    stroke: stroke,
                                    strokeWidth: "1.5"
                                }, void 0, false, {
                                    fileName: "[project]/src/components/docs/canvas.tsx",
                                    lineNumber: 562,
                                    columnNumber: 15
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("text", {
                                    textAnchor: "middle",
                                    dy: "-0.1em",
                                    style: LABEL_SM,
                                    fill: stroke,
                                    children: (def?.name ?? n.ref ?? "?").slice(0, 12)
                                }, void 0, false, {
                                    fileName: "[project]/src/components/docs/canvas.tsx",
                                    lineNumber: 563,
                                    columnNumber: 15
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("text", {
                                    textAnchor: "middle",
                                    dy: "1em",
                                    style: LABEL,
                                    fill: stroke,
                                    opacity: "0.7",
                                    children: "chip"
                                }, void 0, false, {
                                    fileName: "[project]/src/components/docs/canvas.tsx",
                                    lineNumber: 564,
                                    columnNumber: 15
                                }, this),
                                ins.map((m, i)=>{
                                    const pp = leg(i, ins.length, -1);
                                    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("circle", {
                                        cx: pp.x,
                                        cy: pp.y,
                                        r: "5.5",
                                        fill: DARK,
                                        stroke: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].pin,
                                        strokeWidth: "1.25"
                                    }, m.id, false, {
                                        fileName: "[project]/src/components/docs/canvas.tsx",
                                        lineNumber: 567,
                                        columnNumber: 24
                                    }, this);
                                }),
                                outs.map((m, i)=>{
                                    const pp = leg(i, outs.length, 1);
                                    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("circle", {
                                        cx: pp.x,
                                        cy: pp.y,
                                        r: "5.5",
                                        fill: DARK,
                                        stroke: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].pin,
                                        strokeWidth: "1.25"
                                    }, m.id, false, {
                                        fileName: "[project]/src/components/docs/canvas.tsx",
                                        lineNumber: 571,
                                        columnNumber: 24
                                    }, this);
                                })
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
                                    lineNumber: 580,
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
                                    lineNumber: 581,
                                    columnNumber: 15
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("text", {
                                    textAnchor: "middle",
                                    dy: "1em",
                                    style: LABEL,
                                    fill: stroke,
                                    children: n.name ?? "_"
                                }, void 0, false, {
                                    fileName: "[project]/src/components/docs/canvas.tsx",
                                    lineNumber: 582,
                                    columnNumber: 15
                                }, this),
                                portCircle(n, "in", stroke)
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
                                    lineNumber: 591,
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
                                    lineNumber: 592,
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
                                    lineNumber: 593,
                                    columnNumber: 15
                                }, this),
                                portCircle(n, "A", stroke),
                                portCircle(n, "out", stroke)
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
                                    lineNumber: 603,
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
                                    lineNumber: 604,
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
                                    lineNumber: 605,
                                    columnNumber: 15
                                }, this),
                                portCircle(n, "A", stroke),
                                portCircle(n, "B", stroke)
                            ]
                        }, void 0, true);
                    }
                case "file":
                    {
                        const two = n.op === "write" || n.op === "rename";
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
                                    lineNumber: 616,
                                    columnNumber: 15
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("text", {
                                    textAnchor: "middle",
                                    dy: "-1.2em",
                                    style: LABEL_SM,
                                    fill: stroke,
                                    children: `F${(n.op ?? "").toUpperCase()}`
                                }, void 0, false, {
                                    fileName: "[project]/src/components/docs/canvas.tsx",
                                    lineNumber: 617,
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
                                    lineNumber: 618,
                                    columnNumber: 15
                                }, this),
                                portCircle(n, "A", stroke),
                                two && portCircle(n, "B", stroke),
                                portCircle(n, "out", stroke)
                            ]
                        }, void 0, true);
                    }
                case "display":
                    {
                        const cv = displays?.[n.name ?? "_"];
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
                                    lineNumber: 630,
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
                                    lineNumber: 631,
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
                                    lineNumber: 632,
                                    columnNumber: 15
                                }, this),
                                portCircle(n, "in", stroke)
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
                                    lineNumber: 641,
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
                                    lineNumber: 642,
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
                                    lineNumber: 643,
                                    columnNumber: 15
                                }, this),
                                portCircle(n, "A", stroke),
                                portCircle(n, "B", stroke)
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
                                    lineNumber: 656,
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
                                    lineNumber: 657,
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
                                    lineNumber: 658,
                                    columnNumber: 22
                                }, this),
                                portCircle(n, "in", stroke)
                            ]
                        }, void 0, true);
                    }
                default:
                    return null;
            }
        })();
        return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("g", {
            transform: `translate(${n.x},${n.y})`,
            children: body
        }, n.id, false, {
            fileName: "[project]/src/components/docs/canvas.tsx",
            lineNumber: 669,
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
                            lineNumber: 679,
                            columnNumber: 11
                        }, this)
                    }, void 0, false, {
                        fileName: "[project]/src/components/docs/canvas.tsx",
                        lineNumber: 678,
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
                            lineNumber: 682,
                            columnNumber: 11
                        }, this)
                    }, void 0, false, {
                        fileName: "[project]/src/components/docs/canvas.tsx",
                        lineNumber: 681,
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
                            lineNumber: 685,
                            columnNumber: 11
                        }, this)
                    }, void 0, false, {
                        fileName: "[project]/src/components/docs/canvas.tsx",
                        lineNumber: 684,
                        columnNumber: 9
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/src/components/docs/canvas.tsx",
                lineNumber: 677,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("rect", {
                width: "100%",
                height: "100%",
                fill: `url(#${gid})`
            }, void 0, false, {
                fileName: "[project]/src/components/docs/canvas.tsx",
                lineNumber: 688,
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
                            lineNumber: 691,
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
                            lineNumber: 695,
                            columnNumber: 11
                        }, this)
                    ]
                }, i, true, {
                    fileName: "[project]/src/components/docs/canvas.tsx",
                    lineNumber: 690,
                    columnNumber: 9
                }, this)),
            conns.map((c)=>{
                const f = nodeById.get(c.from);
                const t = nodeById.get(c.to);
                if (!f || !t) return null;
                const a = portOf(f, c.fromPort ?? "out", eff(f, produced), defs);
                const b = portOf(t, c.port ?? "in", eff(t, produced));
                const active = activeConns?.has(c.id) ?? false;
                // a declared width is a real bus: one thicker wire carrying an
                // unsigned N-bit integer, labelled with its width
                const bus = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$isa$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["isBusWidth"])(c.width) ? c.width : 0;
                const mid = bus ? (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["pathMid"])(a, b) : null;
                return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("g", {
                    children: [
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("path", {
                            d: (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["path"])(a, b),
                            fill: "none",
                            stroke: active ? __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].connActive : __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].conn,
                            strokeWidth: bus ? active ? 3.2 : 2.6 : active ? 1.5 : 1,
                            markerEnd: active ? `url(#${mka})` : `url(#${mk})`
                        }, void 0, false, {
                            fileName: "[project]/src/components/docs/canvas.tsx",
                            lineNumber: 713,
                            columnNumber: 13
                        }, this),
                        mid && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("text", {
                            x: mid.x,
                            y: mid.y - 4,
                            textAnchor: "middle",
                            fontSize: 9,
                            fill: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$shape$2d$computer$2f$evaluator$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["COLOR"].split,
                            opacity: 0.9,
                            children: [
                                "×",
                                bus
                            ]
                        }, void 0, true, {
                            fileName: "[project]/src/components/docs/canvas.tsx",
                            lineNumber: 718,
                            columnNumber: 15
                        }, this)
                    ]
                }, c.id, true, {
                    fileName: "[project]/src/components/docs/canvas.tsx",
                    lineNumber: 712,
                    columnNumber: 11
                }, this);
            }),
            nodes.map(renderNode)
        ]
    }, void 0, true, {
        fileName: "[project]/src/components/docs/canvas.tsx",
        lineNumber: 676,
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
];

//# sourceMappingURL=src_components_docs_canvas_tsx_fc087bbd._.js.map