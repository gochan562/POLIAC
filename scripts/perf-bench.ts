// Performance benchmarks for the execution engine (no assertions, prints a
// table). Reproducible: deterministic synthetic circuits, fixed sizes, warmup
// before each timed run.
//
//   bun scripts/perf-bench.ts            # 1k, 3k, 5k, 10k
//   bun scripts/perf-bench.ts 1000 5000  # a subset
//
// What is measured, separately:
//   compile      one cold compileGraph() — expansion, adjacency, cycle check
//   evaluate     evaluated ticks on a warm graph, no Runtime, no snapshot;
//                full and quiet event modes are measured separately
//   step         Runtime.step() — injects, state view, evaluate, ff commit,
//                snapshot publication (maps + 4KB screen + fs walk); full
//                and quiet event modes are measured separately
//   render       SSR proxy for the editor canvas (one NodeSvg + path per
//                top-level node/wire) — the element tree rebuilt per snapshot
//   events       Result.evs length; projection of the RUN/STEP event replay
//   fixed cost   a tiny active region inside a huge program (per-tick O(N))
//   alloc        the same event objects evaluate() pushes, allocated alone
//   MAX          ticks/s of the real clock loop (headless, 400ms windows)
//
// The render number is not a browser measurement: it builds and serializes
// the same element tree React reconciles on every snapshot, so it tracks the
// work the browser repeats per tick (same order, not the same constant).

import { compileGraph } from "../src/shape-computer/graph";
import { evaluate } from "../src/shape-computer/evaluator";
import { Runtime } from "../src/shape-computer/runtime";
import { NodeSvg } from "../src/shape-computer/NodeSvg";
import type { Connection, Node, Program, Value } from "../src/shape-computer/types";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

const IV = (v: number): Value => ({ valueType: "int", value: v });
const ZERO: Value = IV(0);

let uid = 0;
const id = (p: string) => `${p}${++uid}`;
const node = (kind: Node["kind"], extra: Partial<Node> = {}): Node => ({
    id: id(kind + "_"), kind, x: 0, y: 0, ...extra,
});
const wire = (from: string, to: string, extra: Partial<Connection> = {}): Connection => ({
    id: id("c_"), from, to, ...extra,
});

// ---- circuit generators -------------------------------------------------

// A deep left chain: v0 + one + one + … → print. n nodes, 3 wires/operator.
function chain(n: number): Program {
    const nodes: Node[] = [
        node("value", { value: IV(1) }),
        node("value", { value: IV(1) }),
        node("print"),
    ];
    const conns: Connection[] = [];
    let prev = nodes[0].id;
    const one = nodes[1].id;
    while (nodes.length < n) {
        const op = node("operator", { op: "add" });
        nodes.push(op);
        conns.push(wire(prev, op.id, { port: "A" }));
        conns.push(wire(one, op.id, { port: "B" }));
        prev = op.id;
    }
    conns.push(wire(prev, nodes[2].id));
    return { nodes, conns };
}

// A wide fan-out: one source feeds n/2 independent operators, each with a
// constant on B. Delivery count is high, dependency depth is 1.
function fanout(n: number): Program {
    const src = node("value", { value: IV(1) });
    const one = node("value", { value: IV(1) });
    const nodes: Node[] = [src, one];
    const conns: Connection[] = [];
    while (nodes.length < n) {
        const op = node("operator", { op: "add" });
        nodes.push(op);
        conns.push(wire(src.id, op.id, { port: "A" }));
        conns.push(wire(one.id, op.id, { port: "B" }));
    }
    return { nodes, conns };
}

// Stateful: n/2 DFFs, each D = NOT(Q), clock tied high. Every tick captures
// every flip-flop (ffNext + ff commit) — the tick-boundary state path.
function stateful(n: number): Program {
    const clk = node("value", { value: IV(1) });
    const nodes: Node[] = [clk];
    const conns: Connection[] = [];
    while (nodes.length < n - 1) {
        const dff = node("dff");
        const not = node("gate", { op: "not" });
        nodes.push(dff, not);
        conns.push(wire(not.id, dff.id, { port: "A" }));
        conns.push(wire(clk.id, dff.id, { port: "B" }));
        conns.push(wire(dff.id, not.id, { port: "in" }));
    }
    return { nodes, conns };
}

// Chips: one definition of `defSize` nodes instantiated to reach n flat
// nodes. Each instance is IN pin → add chain → OUT pin, fed a shared value.
function chips(n: number, defSize = 50): Program {
    const inner: Node[] = [];
    const innerConns: Connection[] = [];
    const inPin = { id: "in", kind: "pin" as const, x: 0, y: 0, dir: "in" as const, name: "A" };
    const outPin = { id: "out", kind: "pin" as const, x: 0, y: 0, dir: "out" as const, name: "Y" };
    const one = { id: "one", kind: "value" as const, x: 0, y: 0, value: IV(1) };
    inner.push(inPin, one);
    let prev = "in";
    for (let i = 0; i < defSize - 3; i++) {
        const op = { id: `op${i}`, kind: "operator" as const, x: 0, y: 0, op: "add" as const };
        inner.push(op);
        innerConns.push({ id: `ia${i}`, from: prev, to: op.id, port: "A" as const });
        innerConns.push({ id: `ib${i}`, from: "one", to: op.id, port: "B" as const });
        prev = op.id;
    }
    inner.push(outPin);
    innerConns.push({ id: "io", from: prev, to: "out", port: "in" as const });
    const def = { id: "bench_adder", name: "ADDER", nodes: inner, conns: innerConns };

    const nodes: Node[] = [node("value", { value: IV(1) })];
    const conns: Connection[] = [];
    const instances = Math.max(1, Math.floor((n - 1) / defSize));
    for (let i = 0; i < instances; i++) {
        const inst = node("comp", { ref: def.id });
        nodes.push(inst);
        conns.push(wire(nodes[0].id, inst.id, { port: "A" }));
    }
    return { nodes, conns, components: [def] };
}

// ---- measurement helpers ------------------------------------------------

const now = () => performance.now();
function ms(fn: () => void, reps = 1): number {
    fn(); // warmup
    const t0 = now();
    for (let i = 0; i < reps; i++) fn();
    return (now() - t0) / reps;
}

const SIZES = process.argv.slice(2).map(Number).filter((x) => x > 0);
const sizes = SIZES.length ? SIZES : [1000, 3000, 5000, 10000];

type Row = {
    name: string;
    n: number;
    compile: number;
    evalFullMs: number;
    evalQuietMs: number;
    stepFullMs: number;
    stepQuietMs: number;
    events: number;
    quietEvents: number;
    replayS: number;
};
const rows: Row[] = [];

for (const n of sizes) {
    // --- compile (cold) ---
    let compile = 0;
    for (const [name, make] of [
        ["chain", chain],
        ["fanout", fanout],
        ["stateful", stateful],
        ["chips", chips],
    ] as const) {
        const prog = make(n);
        const t0 = now();
        compileGraph(prog);
        compile = now() - t0;
        const g = compileGraph(prog); // second object, same shape: not cached
        const flat = g.nodes.length;

        // --- bare evaluate on a warm graph: full visual log vs quiet ---
        const reps = n >= 10000 ? 10 : n >= 5000 ? 15 : 25;
        const evalFullMs = ms(() => {
            evaluate(prog, new Map(), undefined, undefined, { injects: new Map(), ff: new Map(), events: "full" });
        }, reps);
        const evalQuietMs = ms(() => {
            evaluate(prog, new Map(), undefined, undefined, { injects: new Map(), ff: new Map(), events: "quiet" });
        }, reps);
        const r = evaluate(prog, new Map(), undefined, undefined, { injects: new Map(), ff: new Map(), events: "full" });
        const quietResult = evaluate(prog, new Map(), undefined, undefined, { injects: new Map(), ff: new Map(), events: "quiet" });

        // --- Runtime.step (injects + view + evaluate + commit + snapshot) ---
        const rtFull = new Runtime();
        const rtQuiet = new Runtime();
        rtFull.load(prog);
        rtQuiet.load(prog);
        const stepFullMs = ms(() => { rtFull.step(); }, Math.max(5, Math.floor(reps / 2)));
        const stepQuietMs = ms(() => { rtQuiet.step("quiet"); }, Math.max(5, Math.floor(reps / 2)));

        const frame = Math.max(16, Math.min(180, 900 / Math.max(1, r.evs.length)));
        rows.push({
            name, n, compile: round(compile),
            evalFullMs: round(evalFullMs), evalQuietMs: round(evalQuietMs),
            stepFullMs: round(stepFullMs), stepQuietMs: round(stepQuietMs),
            events: r.evs.length, quietEvents: quietResult.evs.length,
            replayS: round((r.evs.length * frame) / 1000),
        });
        if (flat !== prog.nodes.length) {
            console.log(`  [${name} ${n}] flat nodes ${flat} (from ${prog.nodes.length} top-level)`);
        }
    }
}

function round(x: number): number { return Math.round(x * 100) / 100; }

console.log("\n=== POLIAC engine benchmarks (ms unless noted) ===");
console.log("shape      nodes  compile  eval-F  eval-Q  step-F  step-Q  events-F events-Q  replay");
for (const r of rows) {
    console.log(
        `${r.name.padEnd(9)} ${String(r.n).padStart(6)} ${String(r.compile).padStart(8)} ` +
        `${String(r.evalFullMs).padStart(7)} ${String(r.evalQuietMs).padStart(7)} ` +
        `${String(r.stepFullMs).padStart(7)} ${String(r.stepQuietMs).padStart(7)} ` +
        `${String(r.events).padStart(8)} ${String(r.quietEvents).padStart(8)} ` +
        `${String(r.replayS + "s").padStart(7)}`,
    );
}

// ---- render proxy ------------------------------------------------------
// One NodeSvg per top-level node + one path per wire, rendered to markup —
// exactly the element tree the editor reconciles on every snapshot.
const noop = () => {};
console.log("\n=== editor render proxy (SSR of the canvas element tree) ===");
console.log("nodes   render");
for (const n of sizes) {
    const prog = chain(n);
    const t0 = now();
    renderToStaticMarkup(
        createElement("svg", null,
            ...prog.conns.map((c) => createElement("path", { key: c.id, d: "M0 0L1 1" })),
            ...prog.nodes.map((nd) => createElement(NodeSvg, {
                key: nd.id, n: nd, isSel: false, isAct: false, pv: ZERO,
                onStartDrag: noop, onStartConn: noop, onEdit: noop,
            } as never)),
        ),
    );
    console.log(`${String(n).padStart(5)} ${String(round(now() - t0)).padStart(7)}`);
}

// ---- fixed per-tick overhead: a tiny active region in a huge program ----
// Control flow gates DELIVERY to the active region, but seeding, the final
// missing-input pass and the label index still walk every flat node each
// tick. This program executes ~20 nodes while carrying n-20 inert ones.
function idle(n: number): Program {
    const label = node("label", { name: "TOP" });
    const one = node("value", { value: IV(1) });
    const nodes: Node[] = [label, one];
    const conns: Connection[] = [];
    conns.push(wire(label.id, one.id, { port: "in" }));
    let prev = nodes[1].id;
    for (let i = 0; i < 20; i++) {
        const op = node("operator", { op: "add" });
        nodes.push(op);
        conns.push(wire(prev, op.id, { port: "A" }));
        conns.push(wire(nodes[1].id, op.id, { port: "B" }));
        prev = op.id;
    }
    const print = node("print");
    nodes.push(print);
    conns.push(wire(prev, print.id));
    // self-jump keeps the region re-entering TOP every tick
    const tgt = node("value", { value: { valueType: "string", value: "TOP" } });
    const jump = node("jump");
    nodes.push(tgt, jump);
    conns.push(wire(prev, jump.id, { port: "in" }));
    conns.push(wire(tgt.id, jump.id, { port: "A" }));
    let r = 0;
    while (nodes.length < n) nodes.push(node("label", { name: `IDLE${++r}` }), node("value", { value: IV(0) }));
    return { nodes: nodes.slice(0, n), conns };
}

console.log("\n=== control-flow fixed cost (tiny active region, n total nodes) ===");
console.log("nodes  evaluate   step");
for (const n of sizes) {
    const prog = idle(n);
    const rt = new Runtime();
    rt.load(prog);
    const ev = ms(() => { evaluate(prog, new Map(), "TOP", undefined, { injects: new Map(), ff: new Map() }); }, 20);
    const st = ms(() => { rt.step(); }, 10);
    console.log(`${String(n).padStart(5)} ${String(round(ev)).padStart(9)} ${String(round(st)).padStart(6)}`);
}

// ---- event-log allocation floor -----------------------------------------
console.log("\n=== event-log allocation (same shapes evaluate() pushes) ===");
const N = 50000;
const allocMs = ms(() => {
    const a: Array<{ type: string; id: string; value?: Value }> = [];
    for (let i = 0; i < N; i++) a.push({ type: i % 3 === 0 ? "node" : "conn", id: `n${i}` });
    if (a.length !== N) throw new Error("bad");
}, 10);
console.log(`${N} events: ${round(allocMs)} ms  (a 10k-node chain pushes ~${(50000)} of them per tick)`);

// ---- MAX throughput (clock cycles with batching, one snapshot/cycle) ----
const sleep = (t: number) => new Promise((res) => setTimeout(res, t));
(async () => {
    console.log("\n=== MAX throughput (rate 0, headless, 400ms runs) ===");
    console.log("shape      nodes  mode    ticks  ticks/s");
    for (const n of sizes) {
        for (const [name, make] of [["chain", chain], ["idle", idle]] as const) {
            for (const mode of ["full", "quiet"] as const) {
                const rt = new Runtime();
                rt.load(make(n));
                rt.start(0, mode);
                await sleep(400);
                rt.pause();
                const ticks = rt.getSnapshot().tickCount;
                console.log(`${name.padEnd(9)} ${String(n).padStart(6)} ${mode.padEnd(7)} ${String(ticks).padStart(6)} ${String(Math.round(ticks / 0.4)).padStart(8)}`);
            }
        }
    }
    process.exit(0);
})();
