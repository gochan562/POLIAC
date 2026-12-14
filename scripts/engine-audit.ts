// Engine audit repros: minimal circuits for the execution semantics that
// the diagnosis suspects. READ-ONLY harness (imports app modules).
//
//   bun scripts/engine-audit.ts
//
// Each case prints PASS/FAIL against the documented semantics so a fix can
// be verified later. These are not part of the main suite yet.

import { Runtime } from "../src/shape-computer/runtime";
import { evaluate } from "../src/shape-computer/evaluator";
import type { Program, Value, Node, Connection } from "../src/shape-computer/types";
import type { ComponentDef } from "../src/shape-computer/graph";

let pass = 0, fail = 0;
const failures: string[] = [];
function check(name: string, cond: boolean, detail = "") {
    if (cond) { pass++; console.log(`  PASS  ${name}`); }
    else { fail++; failures.push(`${name}${detail ? ` — ${detail}` : ""}`); console.log(`  FAIL  ${name}${detail ? ` — ${detail}` : ""}`); }
}
const IV = (v: number): Value => ({ valueType: "int", value: v });
const SV = (v: string): Value => ({ valueType: "string", value: v });
const fmt = (vs?: Value[]) => (vs ?? []).map((v) => `${v.valueType}:${v.value}`).join(", ") || "(none)";

// ---- 1. `read` INSIDE a component gets the runtime's variable value? ------
// Before P3, Runtime built `injects` from the TOP-LEVEL node list while the
// evaluator saw component contents under `${inst}§` ids. P3 now resolves the
// injection targets over the expanded flat graph, so the chip source receives
// the same tick-start variable as a top-level source.
{
    const inner: Node[] = [
        { id: "r", kind: "read", x: 0, y: 0, name: "x" },
        { id: "p", kind: "pin", x: 0, y: 0, dir: "out", name: "Y" },
    ];
    const innerConns: Connection[] = [{ id: "w", from: "r", to: "p", port: "in" }];
    const def: ComponentDef = { id: "chip_read", name: "CHIPREAD", nodes: inner, conns: innerConns };

    // seed the variable with a normal top-level program first
    const seed: Program = {
        nodes: [
            { id: "v", kind: "value", x: 0, y: 0, value: IV(7) },
            { id: "wr", kind: "write", x: 0, y: 0, name: "x" },
        ],
        conns: [{ id: "c1", from: "v", to: "wr", port: "in" }],
    };
    const chipProg: Program = {
        nodes: [
            { id: "inst", kind: "comp", x: 0, y: 0, ref: "chip_read" },
            { id: "pr", kind: "print", x: 0, y: 0 },
        ],
        conns: [{ id: "c2", from: "inst", to: "pr", port: "in", fromPort: "Y" }],
        components: [def],
    };
    const rt = new Runtime();
    rt.load(seed);
    rt.step();                       // x := 7
    rt.load(chipProg);
    const r = rt.step();
    check("chip-internal `read` sees the variable (expect 7)", fmt(r.outs) === "int:7", `got ${fmt(r.outs)} errs=${r.errs.join("; ")}`);

    // A pure evaluate() still has no runtime injection unless the caller
    // supplies the expanded node id; this preserves the documented pure-
    // evaluation boundary while Runtime now supplies that flat id.
    const inj = new Map<string, Value>();
    const pure = evaluate(chipProg, new Map([["x", IV(7)]]), undefined, undefined, { injects: inj });
    check("pure evaluate without a flat chip injection still has no value", fmt(pure.outs) !== "int:7", `got ${fmt(pure.outs)}`);
}

// ---- 2. write/store INSIDE a component (ids are prefixed, names are not) --
{
    const inner: Node[] = [
        { id: "v", kind: "value", x: 0, y: 0, value: IV(3) },
        { id: "wr", kind: "write", x: 0, y: 0, name: "y" },
        { id: "p", kind: "pin", x: 0, y: 0, dir: "in", name: "A" },
    ];
    const innerConns: Connection[] = [{ id: "w", from: "v", to: "wr", port: "in" }];
    const def: ComponentDef = { id: "chip_write", name: "CHIPWRITE", nodes: inner, conns: innerConns };
    const prog: Program = {
        nodes: [{ id: "inst", kind: "comp", x: 0, y: 0, ref: "chip_write" }],
        conns: [],
        components: [def],
    };
    const rt = new Runtime();
    rt.load(prog);
    const r = rt.step();
    check("chip-internal `write` commits (y = 3)", rt.readVar("y").value === 3 && r.writes.length === 1, `y=${rt.readVar("y").value} writes=${r.writes.length}`);
}

// ---- 3. DFF discipline: Q reads tick-start, capture at the boundary -------
// D = NOT(Q), clock tied high → Q alternates 0, 1, 0, 1 …
{
    const prog: Program = {
        nodes: [
            { id: "c", kind: "value", x: 0, y: 0, value: IV(1) },
            { id: "d", kind: "dff", x: 0, y: 0 },
            { id: "n", kind: "gate", x: 0, y: 0, op: "not" },
            { id: "p", kind: "print", x: 0, y: 0 },
        ],
        conns: [
            { id: "w1", from: "n", to: "d", port: "A" },
            { id: "w2", from: "c", to: "d", port: "B" },
            { id: "w3", from: "d", to: "n", port: "in" },
            { id: "w4", from: "d", to: "p", port: "in" },
        ],
    };
    const rt = new Runtime();
    rt.load(prog);
    const seen: number[] = [];
    for (let i = 0; i < 4; i++) seen.push(rt.step().outs[0]?.value as number);
    check("DFF D=NOT(Q) alternates Q 0,1,0,1", JSON.stringify(seen) === "[0,1,0,1]", `got ${JSON.stringify(seen)}`);
}

// ---- 4. cross-coupled DFFs (canonical clocked feedback), deterministic ----
{
    const prog: Program = {
        nodes: [
            { id: "c", kind: "value", x: 0, y: 0, value: IV(1) },
            { id: "a", kind: "dff", x: 0, y: 0 },
            { id: "b", kind: "dff", x: 0, y: 0 },
            { id: "na", kind: "gate", x: 0, y: 0, op: "not" },
            { id: "nb", kind: "gate", x: 0, y: 0, op: "not" },
            { id: "pa", kind: "print", x: 0, y: 0 },
            { id: "pb", kind: "print", x: 0, y: 0 },
        ],
        conns: [
            { id: "wa1", from: "nb", to: "a", port: "A" },
            { id: "wa2", from: "c", to: "a", port: "B" },
            { id: "wb1", from: "na", to: "b", port: "A" },
            { id: "wb2", from: "c", to: "b", port: "B" },
            { id: "wa3", from: "a", to: "na", port: "in" },
            { id: "wb3", from: "b", to: "nb", port: "in" },
            { id: "wa4", from: "a", to: "pa", port: "in" },
            { id: "wb4", from: "b", to: "pb", port: "in" },
        ],
    };
    const rt = new Runtime();
    rt.load(prog);
    const a: number[] = [], b: number[] = [];
    for (let i = 0; i < 4; i++) { const r = rt.step(); a.push(r.outs[0]?.value as number); b.push(r.outs[1]?.value as number); }
    const again = new Runtime(); again.load(prog);
    const a2: number[] = [], b2: number[] = [];
    for (let i = 0; i < 4; i++) { const r = again.step(); a2.push(r.outs[0]?.value as number); b2.push(r.outs[1]?.value as number); }
    check("cross-coupled DFFs are deterministic across runtimes", JSON.stringify([a, b]) === JSON.stringify([a2, b2]), `${JSON.stringify([a, b])} vs ${JSON.stringify([a2, b2])}`);
}

// ---- 5. partial-tick commit policy: writes before an error land ----------
// Documented: an error aborts the tick, but writes/stores already emitted
// in that tick still commit (runtime commits r.writes unconditionally).
{
    const prog: Program = {
        nodes: [
            { id: "v", kind: "value", x: 0, y: 0, value: IV(5) },
            { id: "wr", kind: "write", x: 0, y: 0, name: "z" },
            { id: "d", kind: "value", x: 0, y: 0, value: IV(1) },
            { id: "z", kind: "value", x: 0, y: 0, value: IV(0) },
            { id: "div", kind: "operator", x: 0, y: 0, op: "divide" },
        ],
        conns: [
            { id: "c1", from: "v", to: "wr", port: "in" },
            { id: "c2", from: "d", to: "div", port: "A" },
            { id: "c3", from: "z", to: "div", port: "B" },
        ],
    };
    const rt = new Runtime();
    rt.load(prog);
    const r = rt.step();
    check("divide-by-zero errors", r.errs.some((e) => e.includes("DIVIDE BY ZERO")), r.errs.join("; "));
    check("write before the error still commits (documented policy)", rt.readVar("z").value === 5, `z=${rt.readVar("z").value}`);
}

// ---- 6. halting vs erroring control flow --------------------------------
// A region with no jump halts; an erroring region retries (keeps pc).
{
    const prog: Program = {
        nodes: [
            { id: "L", kind: "label", x: 0, y: 0, name: "TOP" },
            { id: "v", kind: "value", x: 0, y: 0, value: IV(1) },
            { id: "d", kind: "value", x: 0, y: 0, value: IV(0) },
            { id: "div", kind: "operator", x: 0, y: 0, op: "divide" },
        ],
        conns: [
            { id: "c1", from: "L", to: "div", port: "in" },
            { id: "c2", from: "v", to: "div", port: "A" },
            { id: "c3", from: "d", to: "div", port: "B" },
        ],
    };
    // divide has only A/B/in? `ready` will decide; this case only documents
    // that errors keep the machine retrying rather than halting.
    const rt = new Runtime();
    rt.load(prog);
    rt.step();
    const pc1 = rt.getSnapshot().pc;
    rt.step();
    const pc2 = rt.getSnapshot().pc;
    check("erroring region keeps its pc (retries next tick)", pc1 === "TOP" && pc2 === "TOP", `pc ${pc1} -> ${pc2}`);
}

// ---- 7. events are produced even when nothing consumes them -------------
// LOOP/MAX still builds the full node/conn/produce event log every tick,
// which is what the debug replay then plays out at >=16ms per event.
{
    const prog: Program = {
        nodes: [
            { id: "v", kind: "value", x: 0, y: 0, value: IV(1) },
            { id: "p", kind: "print", x: 0, y: 0 },
        ],
        conns: [{ id: "c", from: "v", to: "p", port: "in" }],
    };
    const r = evaluate(prog);
    check("2-node tick still emits node+conn+out events (3)", r.evs.length === 3, `got ${r.evs.length}`);
}

// ---- 8. read/in injects map is rebuilt for every top-level node ----------
// step() walks the whole top-level node list each tick even when the program
// has no read/in nodes; measure the cost at 10k nodes.
{
    const nodes: Node[] = [];
    const conns: Connection[] = [];
    const one: Node = { id: "one", kind: "value", x: 0, y: 0, value: IV(1) };
    nodes.push(one);
    let prev = one.id;
    for (let i = 0; i < 10000; i++) {
        const op: Node = { id: `op${i}`, kind: "operator", x: 0, y: 0, op: "add" };
        nodes.push(op);
        conns.push({ id: `a${i}`, from: prev, to: op.id, port: "A" });
        conns.push({ id: `b${i}`, from: one.id, to: op.id, port: "B" });
        prev = op.id;
    }
    const rt = new Runtime();
    rt.load({ nodes, conns });
    rt.step();
    const t0 = performance.now();
    for (let i = 0; i < 20; i++) rt.step();
    const per = (performance.now() - t0) / 20;
    console.log(`  INFO  10k-node step (no read/in): ${per.toFixed(2)} ms/tick (includes snapshot publish)`);
    check("10k-node tick completes under 100ms", per < 100, `${per.toFixed(1)}ms`);
}


// ---- 9. two instances of a stateful chip must not share state -----------
{
    const inner: Node[] = [
        { id: "id", kind: "pin", x: 0, y: 0, dir: "in", name: "D" },
        { id: "ic", kind: "pin", x: 0, y: 0, dir: "in", name: "CLK" },
        { id: "q", kind: "dff", x: 0, y: 0 },
        { id: "oy", kind: "pin", x: 0, y: 0, dir: "out", name: "Q" },
    ];
    const innerConns: Connection[] = [
        { id: "w1", from: "id", to: "q", port: "A" },
        { id: "w2", from: "ic", to: "q", port: "B" },
        { id: "w3", from: "q", to: "oy", port: "in" },
    ];
    const def: ComponentDef = { id: "chip_dff", name: "DFFCHIP", nodes: inner, conns: innerConns };
    const prog: Program = {
        nodes: [
            { id: "d1", kind: "value", x: 0, y: 0, value: IV(1) },
            { id: "d0", kind: "value", x: 0, y: 0, value: IV(0) },
            { id: "clk", kind: "value", x: 0, y: 0, value: IV(1) },
            { id: "i1", kind: "comp", x: 0, y: 0, ref: "chip_dff" },
            { id: "i2", kind: "comp", x: 0, y: 0, ref: "chip_dff" },
            { id: "p1", kind: "print", x: 0, y: 0 },
            { id: "p2", kind: "print", x: 0, y: 0 },
        ],
        conns: [
            { id: "c1", from: "d1", to: "i1", port: "D" },
            { id: "c2", from: "clk", to: "i1", port: "CLK" },
            { id: "c3", from: "d0", to: "i2", port: "D" },
            { id: "c4", from: "clk", to: "i2", port: "CLK" },
            { id: "c5", from: "i1", to: "p1", port: "in", fromPort: "Q" },
            { id: "c6", from: "i2", to: "p2", port: "in", fromPort: "Q" },
        ],
        components: [def],
    };
    const rt = new Runtime();
    rt.load(prog);
    rt.step();
    const r = rt.step();
    const q1 = r.outs[0]?.value, q2 = r.outs[1]?.value;
    check("two chip instances keep independent DFF state (1 and 0)", q1 === 1 && q2 === 0, `got ${q1} and ${q2}; errs=${r.errs.join("; ")}`);
}

// ---- 10. chip output values reach the instance boundary ----------------
// The output pin's canonical id remains available, and a single-output chip
// also receives the lossless bare-instance alias used by the canvas bubble.
{
    const inner: Node[] = [
        { id: "iv", kind: "value", x: 0, y: 0, value: IV(9) },
        { id: "oy", kind: "pin", x: 0, y: 0, dir: "out", name: "Y" },
    ];
    const def: ComponentDef = { id: "chip_const", name: "CONST", nodes: inner, conns: [{ id: "w", from: "iv", to: "oy", port: "in" }] };
    const prog: Program = {
        nodes: [
            { id: "inst", kind: "comp", x: 0, y: 0, ref: "chip_const" },
            { id: "pr", kind: "print", x: 0, y: 0 },
        ],
        conns: [{ id: "c", from: "inst", to: "pr", port: "in", fromPort: "Y" }],
        components: [def],
    };
    const rt = new Runtime();
    rt.load(prog);
    const r = rt.step();
    const keys = Object.keys(r.produced);
    check("chip output is available at its canonical boundary and instance ids",
        keys.includes("inst§oy") && keys.includes("inst") &&
        r.produced["inst"]?.value === r.produced["inst§oy"]?.value,
        `keys=${JSON.stringify(keys)}`);
}
console.log(`\nengine audit: ${pass} passed, ${fail} failed`);
if (fail) console.log("failures:\n  - " + failures.join("\n  - "));
process.exit(fail === 0 ? 0 : 1);
