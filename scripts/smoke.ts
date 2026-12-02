// Baseline smoke test for the POLIAC evaluator + runtime.
// READ-ONLY harness: imports the application modules, does not modify them.
// (Runtime call sites updated for the runtime-boundary refactor: load() +
// step()/getSnapshot() instead of the old tick(prog) — assertions unchanged.)
// Run: bun scripts/smoke.ts

import { evaluate, fmt, COLOR } from "../src/shape-computer/evaluator";
import { Runtime } from "../src/shape-computer/runtime";
import { DEMOS } from "../src/shape-computer/demos";
import { compileMinsky, countdownProgram, countupProgram, halveProgram, multiplyProgram } from "../src/shape-computer/minsky";
import { FILE_OPS, GFX_OPS, OPERATORS, inputsOf, isSink, isSource, noInput, parseChannel, waitingFor } from "../src/shape-computer/isa";
import { applyGfxCmds, DEFAULT_PEN, newScreen, pxAt, screenInk, SCREEN_N } from "../src/shape-computer/screen";
import { CLICKS_MAX, codeToKeyName, InputState, KEY_EVENTS_MAX, MOUSE_NOPOS } from "../src/shape-computer/input";
import { InputCapture, clientToScreen } from "../src/shape-computer/input-capture";
import type { GfxOp, Node, NodeKind, Operator, Program, Value } from "../src/shape-computer/types";

let pass = 0, fail = 0;
const failures: string[] = [];
function check(name: string, cond: boolean, detail = "") {
  if (cond) { pass++; console.log(`  PASS  ${name}`); }
  else { fail++; failures.push(name + (detail ? ` — ${detail}` : "")); console.log(`  FAIL  ${name}${detail ? " — " + detail : ""}`); }
}
const fmtV = (v: Value | undefined) => (v === undefined ? "undefined" : fmt(v));

// ---------- 1. Demos evaluate without unexpected errors ----------
// NOTE: pure evaluate() requires every input to be seeded. Demos containing
// read/key nodes only work through Runtime.tick(), which injects state values.
console.log("\n[1] Demos — single tick via Runtime.tick() (injection path)");
for (const d of DEMOS) {
  const rtD = new Runtime();
  rtD.load(d.program);
  const r = rtD.step();
  check(`demo "${d.id}" ticks cleanly`, r.errs.length === 0, `errs: ${r.errs.join(" | ")}`);
  console.log(`        outs=[${r.outs.map(fmtV).join(", ")}] writes=[${r.writes.map((w) => `${w.name}:=${fmtV(w.value)}`).join(", ")}] errs=[${r.errs.join(" | ")}]`);
}
// Pure evaluate() on a read/key demo without injection -> "waiting" errors (documented semantics)
const counterEarly = evaluate(DEMOS.find((d) => d.id === "counter")!.program);
check("pure evaluate() w/o Runtime injection reports waiting-inputs", counterEarly.errs.some((e) => e.includes("waiting")), counterEarly.errs.join("|"));

// ---------- 2. Arithmetic & typing semantics ----------
console.log("\n[2] Operator semantics");
const prog = (nodes: Program["nodes"], conns: Program["conns"]) => ({ nodes, conns });
const nid = (i: number) => `n${i}`;
function expr(op: string, a: Value, b: Value) {
  return prog(
    [
      { id: nid(0), kind: "value", x: 0, y: 0, value: a },
      { id: nid(1), kind: "value", x: 0, y: 60, value: b },
      { id: nid(2), kind: "operator", x: 100, y: 30, op: op as never },
      { id: nid(3), kind: "print", x: 200, y: 30 },
    ],
    [
      { id: "c0", from: nid(0), to: nid(2), port: "A" },
      { id: "c1", from: nid(1), to: nid(2), port: "B" },
      { id: "c2", from: nid(2), to: nid(3) },
    ],
  );
}
const iv = (n: number): Value => ({ valueType: "int", value: n });
const nv = (n: number): Value => ({ valueType: "number", value: n });
const sv = (s: string): Value => ({ valueType: "string", value: s });
const lv = (items: Value[]): Value => ({ valueType: "list", items });

const addII = evaluate(expr("add", iv(1), iv(1)));
check("add 1+1 = int 2", addII.outs[0]?.valueType === "int" && addII.outs[0]?.value === 2, fmtV(addII.outs[0]));
const addIN = evaluate(expr("add", iv(1), nv(0.5)));
check("add int+number = number 1.5", addIN.outs[0]?.valueType === "number" && addIN.outs[0]?.value === 1.5, fmtV(addIN.outs[0]));
const addSS = evaluate(expr("add", sv("AB"), sv("CD")));
check("add str+str = concat 'ABCD'", addSS.outs[0]?.valueType === "string" && addSS.outs[0]?.value === "ABCD", fmtV(addSS.outs[0]));
const addSI = evaluate(expr("add", sv("A"), iv(1)));
check("add str+int = TYPE MISMATCH error", addSI.errs.length === 1 && addSI.errs[0].includes("TYPE MISMATCH"), addSI.errs.join("|"));
const divZ = evaluate(expr("divide", iv(1), iv(0)));
check("divide by 0 = error", divZ.errs.some((e) => e.includes("DIVIDE BY ZERO")), divZ.errs.join("|"));
const divC = evaluate(expr("divide", iv(7), iv(2)));
check("7/2 int/int = number 3.5 (int only when exact)", divC.outs[0]?.valueType === "number" && divC.outs[0]?.value === 3.5, fmtV(divC.outs[0]));
const divC2 = evaluate(expr("divide", iv(8), iv(2)));
check("8/2 int/int exact = int 4", divC2.outs[0]?.valueType === "int" && divC2.outs[0]?.value === 4, fmtV(divC2.outs[0]));
const divF = evaluate(expr("divide", iv(7), nv(2)));
check("7/2.0 = number 3.5", divF.outs[0]?.valueType === "number" && divF.outs[0]?.value === 3.5, fmtV(divF.outs[0]));
const lt = evaluate(expr("lt", iv(1), iv(2)));
check("lt 1<2 = 1", lt.outs[0]?.value === 1, fmtV(lt.outs[0]));
const gt = evaluate(expr("gt", iv(1), iv(2)));
check("gt 1>2 = 0", gt.outs[0]?.value === 0, fmtV(gt.outs[0]));
const eq = evaluate(expr("eq", iv(2), iv(2)));
check("eq 2=2 = 1", eq.outs[0]?.value === 1, fmtV(eq.outs[0]));
const eqS = evaluate(expr("eq", sv("a"), sv("a")));
check("eq 'a'='a' = TYPE MISMATCH (comparisons are numeric-only)", eqS.errs.length === 1 && eqS.errs[0].includes("TYPE MISMATCH"), eqS.errs.join("|"));
const neqT = evaluate(expr("neq", iv(2), iv(3)));
check("neq 2≠3 = 1", neqT.outs[0]?.value === 1, fmtV(neqT.outs[0]));
const neqF = evaluate(expr("neq", iv(2), iv(2)));
check("neq 2≠2 = 0", neqF.outs[0]?.value === 0, fmtV(neqF.outs[0]));
const neqN = evaluate(expr("neq", nv(2.5), nv(2.5)));
check("neq 2.5≠2.5 = 0 (numbers compare by value)", neqN.outs[0]?.value === 0, fmtV(neqN.outs[0]));
const neqS = evaluate(expr("neq", sv("a"), sv("b")));
check("neq 'a'≠'b' = TYPE MISMATCH (numeric-only, like every comparison)", neqS.errs.length === 1 && neqS.errs[0].includes("TYPE MISMATCH"), neqS.errs.join("|"));

// list concat
const la: Value = { valueType: "list", items: [iv(1)] };
const lb: Value = { valueType: "list", items: [iv(2), iv(3)] };
const addLL = evaluate(expr("add", la, lb));
check("add list+list = concat len 3", addLL.outs[0]?.valueType === "list" && addLL.outs[0]?.items?.length === 3, fmtV(addLL.outs[0]));

// ---------- 3. IF node ----------
console.log("\n[3] IF node semantics");
function ifProg(cond: Value, a: Value, b: Value) {
  return prog(
    [
      { id: "c", kind: "value", x: 0, y: -40, value: cond },
      { id: "a", kind: "value", x: 0, y: 20, value: a },
      { id: "b", kind: "value", x: 0, y: 80, value: b },
      { id: "i", kind: "if", x: 120, y: 20 },
      { id: "o", kind: "print", x: 240, y: 20 },
    ],
    [
      { id: "c0", from: "c", to: "i" },
      { id: "c1", from: "a", to: "i", port: "A" },
      { id: "c2", from: "b", to: "i", port: "B" },
      { id: "c3", from: "i", to: "o" },
    ],
  );
}
const ifT = evaluate(ifProg(iv(1), iv(10), iv(20)));
check("IF cond=1 selects A", ifT.outs[0]?.value === 10, fmtV(ifT.outs[0]));
const ifF = evaluate(ifProg(iv(0), iv(10), iv(20)));
check("IF cond=0 selects B", ifF.outs[0]?.value === 20, fmtV(ifF.outs[0]));
// truthiness: any NONZERO numeric condition is true (preserved semantics)
const ifT2 = evaluate(ifProg(iv(2), iv(10), iv(20)));
check("IF cond=2 (nonzero) selects A", ifT2.outs[0]?.value === 10, fmtV(ifT2.outs[0]));
const ifTN = evaluate(ifProg(nv(-1.5), iv(10), iv(20)));
check("IF cond=-1.5 (nonzero number) selects A", ifTN.outs[0]?.value === 10, fmtV(ifTN.outs[0]));
const ifTZ = evaluate(ifProg(nv(0), iv(10), iv(20)));
check("IF cond=0.0 selects B", ifTZ.outs[0]?.value === 20, fmtV(ifTZ.outs[0]));
// invalid conditions: non-numeric conditions are runtime errors and abort
// the tick (defined 2026-11-29, §11 — previously a silent fall-to-B)
const ifS = evaluate(ifProg(sv("x"), iv(10), iv(20)));
check("IF cond=string = invalid condition error (tick aborted, no output)",
  ifS.errs.length === 1 && ifS.errs[0].includes("IF") && ifS.errs[0].includes("invalid condition") && ifS.outs.length === 0, ifS.errs.join("|"));
const ifL = evaluate(ifProg(lv([iv(1)]), iv(10), iv(20)));
check("IF cond=list = invalid condition error", ifL.errs.some((e) => e.includes("IF") && e.includes("invalid condition")), ifL.errs.join("|"));
const ifWait = evaluate(prog(
  [
    { id: "c", kind: "value", x: 0, y: -40, value: iv(1) },
    { id: "a", kind: "value", x: 0, y: 20, value: iv(10) },
    { id: "i", kind: "if", x: 120, y: 20 },
  ],
  [
    { id: "c0", from: "c", to: "i" },
    { id: "c1", from: "a", to: "i", port: "A" },
  ],
));
check("IF missing B reported (waiting)", ifWait.errs.some((e) => e.includes("IF") && e.includes("waiting")), ifWait.errs.join("|"));

// ---------- 4. Error paths ----------
console.log("\n[4] Error paths");
const cycle: Program = prog(
  [
    { id: "a", kind: "value", x: 0, y: 0, value: iv(1) },
    { id: "p", kind: "operator", x: 100, y: 0, op: "add" },
    { id: "q", kind: "operator", x: 200, y: 0, op: "add" },
  ],
  [
    { id: "c0", from: "a", to: "p", port: "A" },
    { id: "c1", from: "p", to: "q", port: "A" },
    { id: "c2", from: "q", to: "p", port: "B" }, // cycle p->q->p
  ],
);
const rc = evaluate(cycle);
check("cycle detected", rc.errs.some((e) => e.includes("CIRCULAR DEPENDENCY")), rc.errs.join("|"));
check("cycle aborts evaluation (no outs)", rc.outs.length === 0);
const missing = evaluate(prog(
  [
    { id: "a", kind: "value", x: 0, y: 0, value: iv(1) },
    { id: "p", kind: "operator", x: 100, y: 0, op: "add" },
  ],
  [{ id: "c0", from: "a", to: "p", port: "A" }],
));
check("missing B port reported", missing.errs.some((e) => e.includes("ADD") && e.includes("waiting")), missing.errs.join("|"));
const printNoIn = evaluate(prog([{ id: "o", kind: "print", x: 0, y: 0 }], []));
check("print w/o input reported", printNoIn.errs.some((e) => e.includes("PRINT")), printNoIn.errs.join("|"));

// ---------- 5. Runtime state machine (ticks) ----------
console.log("\n[5] Runtime — ticks, state, keys");
const counterDemo = DEMOS.find((d) => d.id === "counter")!;
const rt = new Runtime();
rt.load(counterDemo.program);
for (let t = 0; t < 5; t++) rt.step();
check("counter state x=5 after 5 ticks", rt.readVar("x").value === 5, `x=${fmtV(rt.readVar("x"))}`);
check("tickCount=5", rt.getSnapshot().tickCount === 5);
rt.reset();
check("reset clears state", rt.readVar("x").value === 0 && rt.getSnapshot().tickCount === 0);

// bounce: x increments each tick until > 5, then resets to 0
const bounceDemo = DEMOS.find((d) => d.id === "bounce")!;
const rt2 = new Runtime();
rt2.load(bounceDemo.program);
const trace: number[] = [];
for (let t = 0; t < 9; t++) { rt2.step(); trace.push(Number(rt2.readVar("x").value)); }
console.log(`        bounce trace: [${trace.join(", ")}]`);
check("bounce resets after exceeding 5", JSON.stringify(trace) === JSON.stringify([1, 2, 3, 4, 5, 6, 0, 1, 2]), trace.join(","));

// keymove: RIGHT adds 1 per tick while held
const keymove = DEMOS.find((d) => d.id === "keymove")!;
const rt3 = new Runtime();
rt3.load(keymove.program);
for (let t = 0; t < 3; t++) rt3.step(); // idle 3 ticks
check("keymove idle x stays 0", rt3.readVar("x").value === 0, `x=${fmtV(rt3.readVar("x"))}`);
rt3.setKey("RIGHT", true);
for (let t = 0; t < 4; t++) rt3.step();
check("keymove RIGHT held 4 ticks: x=4", rt3.readVar("x").value === 4, `x=${fmtV(rt3.readVar("x"))}`);
rt3.setKey("RIGHT", false); rt3.setKey("LEFT", true);
for (let t = 0; t < 2; t++) rt3.step();
check("keymove LEFT held 2 ticks: x=2", rt3.readVar("x").value === 2, `x=${fmtV(rt3.readVar("x"))}`);

// move demo: xy position follows keys
const moveDemo = DEMOS.find((d) => d.id === "move")!;
const rt4 = new Runtime();
rt4.load(moveDemo.program);
rt4.step();
check("move demo xy after 1 tick = (0,0)", rt4.getSnapshot().xy?.x === 0 && rt4.getSnapshot().xy?.y === 0, JSON.stringify(rt4.getSnapshot().xy));
rt4.setKey("RIGHT", true); rt4.step(); rt4.setKey("RIGHT", false);
rt4.setKey("DOWN", true); rt4.step(); rt4.setKey("DOWN", false);
rt4.step();
check("move demo xy = (1,1) after RIGHT+DOWN", rt4.getSnapshot().xy?.x === 1 && rt4.getSnapshot().xy?.y === 1, JSON.stringify(rt4.getSnapshot().xy));
rt4.setKey("UP", true); rt4.step(); rt4.setKey("UP", false);
check("UP decrements state y (canvas coords, +y down)", rt4.readVar("y").value === 0, `y=${fmtV(rt4.readVar("y"))}`);
check("xy readout lags one tick (reads see tick-start snapshot)", rt4.getSnapshot().xy?.x === 1 && rt4.getSnapshot().xy?.y === 1, JSON.stringify(rt4.getSnapshot().xy));
rt4.step();
check("xy catches up on next tick", rt4.getSnapshot().xy?.x === 1 && rt4.getSnapshot().xy?.y === 0, JSON.stringify(rt4.getSnapshot().xy));

// codeToKeyName (§15: the vocabulary grew from arrows+space to the full
// keyboard — the deep dive lives in section [13])
check("codeToKeyName keeps arrows+space and now maps letters too",
  codeToKeyName("ArrowLeft") === "LEFT" && codeToKeyName("Space") === "SPACE" && codeToKeyName("KeyA") === "A");

// ---------- 6. Write-then-read ordering within one tick ----------
console.log("\n[6] Write-then-read ordering within one tick");
// counter demo: read x -> +1 -> write x || second read x (rx2) in same tick still sees old value (writes commit after evaluation)
const rt5 = new Runtime();
rt5.load(counterDemo.program);
const r5 = rt5.step();
check("write recorded in result events", r5.writes.some((w) => w.name === "x" && w.value.value === 1));
check("simultaneous read in same tick sees OLD value", r5.displays.some((w) => w.name === "x" && w.value.value === 0), `displays: ${r5.displays.map((d) => `${d.name}=${fmtV(d.value)}`).join(",")}`);

// ---------- 7. List node pass-through ----------
console.log("\n[7] List node");
const listDemo = evaluate(DEMOS.find((d) => d.id === "list")!.program);
check("list demo prints [1, 2, 3]", listDemo.outs[0]?.valueType === "list" && fmtV(listDemo.outs[0]) === "[1, 2, 3]", fmtV(listDemo.outs[0]));

// ---------- 8. Memory: load/store (addressable memory) ----------
console.log("\n[8] Memory — store/load, persistence across ticks");
// store program: mem[addr] := val
const storeAt = (addr: Value, val: Value) => prog(
  [
    { id: "a", kind: "value", x: 0, y: 0, value: addr },
    { id: "v", kind: "value", x: 0, y: 60, value: val },
    { id: "s", kind: "store", x: 120, y: 30 },
  ],
  [
    { id: "c0", from: "a", to: "s", port: "A" },
    { id: "c1", from: "v", to: "s", port: "B" },
  ],
);
// load program: print mem[addr]
const loadAt = (addr: Value) => prog(
  [
    { id: "a", kind: "value", x: 0, y: 0, value: addr },
    { id: "l", kind: "load", x: 120, y: 0 },
    { id: "o", kind: "print", x: 240, y: 0 },
  ],
  [
    { id: "c0", from: "a", to: "l", port: "A" },
    { id: "c1", from: "l", to: "o" },
  ],
);

// create: store commits after the tick and surfaces in the snapshot
const rtM = new Runtime();
rtM.load(storeAt(iv(0), iv(42)));
const rM0 = rtM.step();
check("store emits a store event (create)", rM0.stores.some((s) => s.addr === 0 && s.value.value === 42));
check("store commits to memory", rtM.readMem(0).value === 42, `mem[0]=${fmtV(rtM.readMem(0))}`);
check("memory surfaces in the snapshot (keyed by address)", rtM.getSnapshot().mem["0"]?.value === 42);

// read: load reads the stored value back on the next tick
rtM.load(loadAt(iv(0)));
const rM1 = rtM.step();
check("load reads the stored value on the next tick (read)", rM1.outs[0]?.value === 42, fmtV(rM1.outs[0]));

// uninitialized memory: predictable default, NOT an error
const rtN = new Runtime();
rtN.load(loadAt(iv(9)));
const rN = rtN.step();
check("uninitialized load returns int 0 (no error)", rN.errs.length === 0 && rN.outs[0]?.valueType === "int" && rN.outs[0]?.value === 0, fmtV(rN.outs[0]));

// pure evaluate() takes an explicit memory view (headless path)
const memP = evaluate(loadAt(iv(7)), new Map([[7, sv("SEVEN")]]));
check("pure evaluate(prog, mem) loads from the given view", memP.outs[0]?.value === "SEVEN", fmtV(memP.outs[0]));

// update: store overwrites an existing cell (modify existing value)
const rtU = new Runtime();
rtU.load(storeAt(iv(5), iv(42))); rtU.step();
check("create: mem[5]=42", rtU.readMem(5).value === 42);
rtU.load(storeAt(iv(5), iv(43))); rtU.step();
check("update: store overwrites mem[5]=43", rtU.readMem(5).value === 43, `mem[5]=${fmtV(rtU.readMem(5))}`);

// preserve: values survive ticks without stores
rtU.load(loadAt(iv(5)));
for (let t = 0; t < 3; t++) rtU.step();
check("preserve: mem[5] unchanged across idle ticks (and tickCount advances)",
  rtU.readMem(5).value === 43 && rtU.getSnapshot().tickCount === 5,
  `mem[5]=${fmtV(rtU.readMem(5))} ticks=${rtU.getSnapshot().tickCount}`);

// reset clears memory with the rest of the machine state
rtU.reset();
check("reset clears memory", rtU.readMem(5).value === 0 && Object.keys(rtU.getSnapshot().mem).length === 0);

// same-tick ordering: store + load of one address in a tick -> load sees the OLD value
const rtLag = new Runtime();
rtLag.load(storeAt(iv(4), iv(10))); rtLag.step(); // mem[4]=10
const bothProg = prog(
  [
    { id: "a", kind: "value", x: 0, y: 0, value: iv(4) },
    { id: "v", kind: "value", x: 0, y: 60, value: iv(99) },
    { id: "s", kind: "store", x: 120, y: 30 },
    { id: "a2", kind: "value", x: 0, y: 140, value: iv(4) },
    { id: "l", kind: "load", x: 120, y: 140 },
    { id: "o", kind: "print", x: 240, y: 140 },
  ],
  [
    { id: "c0", from: "a", to: "s", port: "A" },
    { id: "c1", from: "v", to: "s", port: "B" },
    { id: "c2", from: "a2", to: "l", port: "A" },
    { id: "c3", from: "l", to: "o" },
  ],
);
rtLag.load(bothProg);
const rLag = rtLag.step();
check("same-tick load sees the tick-start value (stores commit after evaluation)", rLag.outs[0]?.value === 10, fmtV(rLag.outs[0]));
check("the same-tick store still commits", rtLag.readMem(4).value === 99);

// two stores to one address in a tick: the last one in the tick wins
const rtW = new Runtime();
rtW.load(prog(
  [
    { id: "a", kind: "value", x: 0, y: 0, value: iv(6) },
    { id: "v1", kind: "value", x: 0, y: 60, value: iv(1) },
    { id: "s1", kind: "store", x: 120, y: 30 },
    { id: "v2", kind: "value", x: 0, y: 180, value: iv(2) },
    { id: "s2", kind: "store", x: 120, y: 150 },
  ],
  [
    { id: "c0", from: "a", to: "s1", port: "A" },
    { id: "c1", from: "v1", to: "s1", port: "B" },
    { id: "c2", from: "a", to: "s2", port: "A" },
    { id: "c3", from: "v2", to: "s2", port: "B" },
  ],
));
rtW.step();
check("two stores to one address in a tick: last store wins", rtW.readMem(6).value === 2, `mem[6]=${fmtV(rtW.readMem(6))}`);

// invalid access: bad addresses are runtime errors (abort the tick, nothing
// commits). §20: a STRING address is now VALID — it addresses a named
// variable (the read/write face of the same state space); only negative,
// fractional and list addresses are invalid.
for (const [label, bad] of [["negative int", iv(-1)], ["fractional number", nv(1.5)], ["list", lv([iv(1)])]] as [string, Value][]) {
  const r = evaluate(storeAt(bad, iv(1)));
  check(`invalid store address (${label}) errors`, r.errs.some((e) => e.includes("STORE") && e.includes("invalid address")), r.errs.join("|"));
  check(`invalid store address (${label}) commits nothing`, r.stores.length === 0);
}
const rBadL = evaluate(loadAt(lv([iv(1)])));
check("invalid load address errors (list address)", rBadL.errs.some((e) => e.includes("LOAD") && e.includes("invalid address")), rBadL.errs.join("|"));
const rtBad = new Runtime();
rtBad.load(storeAt(iv(0), iv(1))); rtBad.step(); // mem[0]=1
rtBad.load(storeAt(iv(-2), iv(5)));
const rBad2 = rtBad.step();
check("runtime: invalid store aborts the tick without committing", rBad2.errs.length === 1 && rtBad.readMem(0).value === 1 && rtBad.getSnapshot().mem["-2"] === undefined, rBad2.errs.join("|"));

// integer-valued "number" addresses are valid (2.0 -> address 2)
const rtA = new Runtime();
rtA.load(storeAt(nv(2), iv(9))); rtA.step();
check("integer-valued number is a valid address (2.0 -> mem[2])", rtA.readMem(2).value === 9, `mem[2]=${fmtV(rtA.readMem(2))}`);

// missing inputs are reported like every other node
const rLoadNoIn = evaluate(prog([{ id: "l", kind: "load", x: 0, y: 0 }], []));
check("load w/o address reported", rLoadNoIn.errs.some((e) => e.includes("LOAD") && e.includes("waiting")), rLoadNoIn.errs.join("|"));
const rStoreHalf = evaluate(prog(
  [
    { id: "a", kind: "value", x: 0, y: 0, value: iv(0) },
    { id: "s", kind: "store", x: 120, y: 0 },
  ],
  [{ id: "c0", from: "a", to: "s", port: "A" }],
));
check("store missing value input reported", rStoreHalf.errs.some((e) => e.includes("STORE") && e.includes("waiting")), rStoreHalf.errs.join("|"));

// all value types store and round-trip
const rtT = new Runtime();
rtT.load(storeAt(iv(0), iv(7))); rtT.step();
rtT.load(storeAt(iv(1), nv(2.5))); rtT.step();
rtT.load(storeAt(iv(2), sv("HI"))); rtT.step();
rtT.load(storeAt(iv(3), lv([iv(1), iv(2)]))); rtT.step();
const types = [0, 1, 2, 3].map((a) => rtT.readMem(a).valueType);
check("all value types store (int/number/string/list)", JSON.stringify(types) === JSON.stringify(["int", "number", "string", "list"]), types.join(","));
rtT.load(loadAt(iv(2)));
check("string value round-trips through memory", rtT.step().outs[0]?.value === "HI");
rtT.load(loadAt(iv(3)));
const rList = rtT.step();
check("list value round-trips (items intact)", rList.outs[0]?.valueType === "list" && rList.outs[0]?.items?.length === 2, fmtV(rList.outs[0]));

// named variables and memory are separate spaces
const rtDsp = new Runtime();
rtDsp.load(prog(
  [
    { id: "v", kind: "value", x: 0, y: 0, value: iv(5) },
    { id: "w", kind: "write", name: "0", x: 120, y: 0 },
    { id: "a", kind: "value", x: 0, y: 100, value: iv(0) },
    { id: "v2", kind: "value", x: 0, y: 160, value: iv(7) },
    { id: "s", kind: "store", x: 120, y: 130 },
  ],
  [
    { id: "c0", from: "v", to: "w" },
    { id: "c1", from: "a", to: "s", port: "A" },
    { id: "c2", from: "v2", to: "s", port: "B" },
  ],
));
rtDsp.step();
check("named variables and memory are separate spaces", rtDsp.readVar("0").value === 5 && rtDsp.readMem(0).value === 7,
  `var "0"=${fmtV(rtDsp.readVar("0"))} mem[0]=${fmtV(rtDsp.readMem(0))}`);

// ram demo: counter through addressable memory + typed cell
const ramDemo = DEMOS.find((d) => d.id === "ram")!;
const rtR = new Runtime();
rtR.load(ramDemo.program);
for (let t = 0; t < 5; t++) rtR.step();
check("ram demo: mem[0] counts 1..5 across ticks", rtR.readMem(0).value === 5, `mem[0]=${fmtV(rtR.readMem(0))}`);
check("ram demo: mem[3] holds the string 'RAM' (typed cell)", rtR.readMem(3).valueType === "string" && rtR.readMem(3).value === "RAM", fmtV(rtR.readMem(3)));
check("ram demo: display lags the stored value by one tick", rtR.getSnapshot().displays.m0?.value === 4, `m0=${fmtV(rtR.getSnapshot().displays.m0)}`);
rtR.reset();
check("ram demo: reset clears both cells", Object.keys(rtR.getSnapshot().mem).length === 0);

// ---------- 9. Conditional branching ----------
console.log("\n[9] Conditional branching — runtime conditions, paths, ticks");
const setX = (n: number) => prog(
  [
    { id: "v", kind: "value", x: 0, y: 0, value: iv(n) },
    { id: "w", kind: "write", name: "x", x: 120, y: 0 },
  ],
  [{ id: "c0", from: "v", to: "w" }],
);

// all four comparisons drive branches on a RUNTIME value (x seeded via state)
const branchOn = (op: string, bVal: Value, xSeed: number) => {
  const rt = new Runtime();
  rt.load(setX(xSeed));
  rt.step();
  rt.load(prog(
    [
      { id: "rx", kind: "read", name: "x", x: 0, y: 0 },
      { id: "k", kind: "value", x: 0, y: 80, value: bVal },
      { id: "cmp", kind: "operator", x: 140, y: 40, op: op as never },
      { id: "a", kind: "value", x: 140, y: 140, value: sv("A") },
      { id: "b", kind: "value", x: 140, y: 220, value: sv("B") },
      { id: "ifx", kind: "if", x: 300, y: 100 },
      { id: "o", kind: "print", x: 440, y: 100 },
    ],
    [
      { id: "c0", from: "rx", to: "cmp", port: "A" },
      { id: "c1", from: "k", to: "cmp", port: "B" },
      { id: "c2", from: "cmp", to: "ifx" },
      { id: "c3", from: "a", to: "ifx", port: "A" },
      { id: "c4", from: "b", to: "ifx", port: "B" },
      { id: "c5", from: "ifx", to: "o" },
    ],
  ));
  return rt.step();
};
check("branch on runtime value: eq(x=2, 2) takes the true path (A)", branchOn("eq", iv(2), 2).outs[0]?.value === "A");
check("branch on runtime value: eq(x=2, 5) takes the false path (B)", branchOn("eq", iv(5), 2).outs[0]?.value === "B");
check("branch on runtime value: neq(x=2, 5) takes the true path (A)", branchOn("neq", iv(5), 2).outs[0]?.value === "A");
check("branch on runtime value: neq(x=2, 2) takes the false path (B)", branchOn("neq", iv(2), 2).outs[0]?.value === "B");
check("branch on runtime value: lt(x=2, 5) takes the true path (A)", branchOn("lt", iv(5), 2).outs[0]?.value === "A");
check("branch on runtime value: gt(x=2, 5) takes the false path (B)", branchOn("gt", iv(5), 2).outs[0]?.value === "B");

// chained comparisons as the condition: neq(eq(x=2, 2), 0) → true path
const rtC9 = new Runtime();
rtC9.load(setX(2)); rtC9.step();
rtC9.load(prog(
  [
    { id: "rx", kind: "read", name: "x", x: 0, y: 0 },
    { id: "two", kind: "value", x: 0, y: 80, value: iv(2) },
    { id: "e", kind: "operator", x: 140, y: 40, op: "eq" },
    { id: "z", kind: "value", x: 140, y: 120, value: iv(0) },
    { id: "n", kind: "operator", x: 280, y: 80, op: "neq" },
    { id: "a", kind: "value", x: 280, y: 200, value: sv("A") },
    { id: "b", kind: "value", x: 280, y: 280, value: sv("B") },
    { id: "ifx", kind: "if", x: 440, y: 160 },
    { id: "o", kind: "print", x: 580, y: 160 },
  ],
  [
    { id: "c0", from: "rx", to: "e", port: "A" },
    { id: "c1", from: "two", to: "e", port: "B" },
    { id: "c2", from: "e", to: "n", port: "A" },
    { id: "c3", from: "z", to: "n", port: "B" },
    { id: "c4", from: "n", to: "ifx" },
    { id: "c5", from: "a", to: "ifx", port: "A" },
    { id: "c6", from: "b", to: "ifx", port: "B" },
    { id: "c7", from: "ifx", to: "o" },
  ],
));
check("chained comparisons drive the branch (neq(eq(x=2,2), 0) → true path)", rtC9.step().outs[0]?.value === "A");

// branch on a MEMORY value: neq(mem[0], 5) with mem[0]=5 → false path
const rtM9 = new Runtime();
rtM9.load(storeAt(iv(0), iv(5))); rtM9.step(); // mem[0] = 5
rtM9.load(prog(
  [
    { id: "a", kind: "value", x: 0, y: 0, value: iv(0) },
    { id: "l", kind: "load", x: 120, y: 0 },
    { id: "k", kind: "value", x: 0, y: 100, value: iv(5) },
    { id: "cmp", kind: "operator", x: 240, y: 50, op: "neq" },
    { id: "ca", kind: "value", x: 240, y: 160, value: sv("CHANGED") },
    { id: "cb", kind: "value", x: 240, y: 240, value: sv("SAME") },
    { id: "ifx", kind: "if", x: 400, y: 120 },
    { id: "o", kind: "print", x: 540, y: 120 },
  ],
  [
    { id: "c0", from: "a", to: "l", port: "A" },
    { id: "c1", from: "l", to: "cmp", port: "A" },
    { id: "c2", from: "k", to: "cmp", port: "B" },
    { id: "c3", from: "cmp", to: "ifx" },
    { id: "c4", from: "ca", to: "ifx", port: "A" },
    { id: "c5", from: "cb", to: "ifx", port: "B" },
    { id: "c6", from: "ifx", to: "o" },
  ],
));
check("branch on a memory value: neq(mem[0]=5, 5) takes the false path (SAME)", rtM9.step().outs[0]?.value === "SAME");

// branching across ticks: x counts up, the label flips when x crosses 3
// (the condition reads tick-start state, so the label lags x by one tick)
const branchProg = prog(
  [
    { id: "rx", kind: "read", name: "x", x: 0, y: 0 },
    { id: "one", kind: "value", x: 0, y: 80, value: iv(1) },
    { id: "inc", kind: "operator", x: 140, y: 40, op: "add" },
    { id: "wx", kind: "write", name: "x", x: 280, y: 40 },
    { id: "rx2", kind: "read", name: "x", x: 0, y: 180 },
    { id: "three", kind: "value", x: 0, y: 260, value: iv(3) },
    { id: "cmp", kind: "operator", x: 140, y: 220, op: "gt" },
    { id: "low", kind: "value", x: 140, y: 340, value: sv("LOW") },
    { id: "high", kind: "value", x: 140, y: 420, value: sv("HIGH") },
    { id: "ifx", kind: "if", x: 300, y: 260 },
    { id: "dl", kind: "display", name: "label", x: 440, y: 260 },
  ],
  [
    { id: "c0", from: "rx", to: "inc", port: "A" },
    { id: "c1", from: "one", to: "inc", port: "B" },
    { id: "c2", from: "inc", to: "wx" },
    { id: "c3", from: "rx2", to: "cmp", port: "A" },
    { id: "c4", from: "three", to: "cmp", port: "B" },
    { id: "c5", from: "cmp", to: "ifx" },
    { id: "c6", from: "high", to: "ifx", port: "A" },
    { id: "c7", from: "low", to: "ifx", port: "B" },
    { id: "c8", from: "ifx", to: "dl" },
  ],
);
const rtBall = new Runtime();
rtBall.load(branchProg);
const labels: string[] = [];
for (let t = 0; t < 5; t++) {
  rtBall.step();
  labels.push(String(rtBall.getSnapshot().displays.label?.value));
}
console.log(`        branch labels: [${labels.join(", ")}] (x = 0..4 at tick start)`);
check("branch across ticks: LOW while x<=3, flips to HIGH after (gt on runtime value)",
  JSON.stringify(labels) === JSON.stringify(["LOW", "LOW", "LOW", "LOW", "HIGH"]), labels.join(","));
check("the counter kept ticking alongside the branch", rtBall.readVar("x").value === 5, `x=${fmtV(rtBall.readVar("x"))}`);

// nested conditions: outer if picks between an inner if's result and a
// constant — B0 (x<=1) -> A1 (1<x<=3) -> A2 (x>3), all on runtime values
const nestedProg = prog(
  [
    { id: "rx", kind: "read", name: "x", x: 0, y: 0 },
    { id: "one", kind: "value", x: 0, y: 80, value: iv(1) },
    { id: "inc", kind: "operator", x: 130, y: 40, op: "add" },
    { id: "wx", kind: "write", name: "x", x: 260, y: 40 },
    { id: "rx2", kind: "read", name: "x", x: 0, y: 200 },
    { id: "one2", kind: "value", x: 0, y: 280, value: iv(1) },
    { id: "c1op", kind: "operator", x: 130, y: 240, op: "gt" },
    { id: "rx3", kind: "read", name: "x", x: 0, y: 380 },
    { id: "three", kind: "value", x: 0, y: 460, value: iv(3) },
    { id: "c2op", kind: "operator", x: 130, y: 420, op: "gt" },
    { id: "vB", kind: "value", x: 130, y: 540, value: sv("B0") },
    { id: "vA1", kind: "value", x: 300, y: 420, value: sv("A1") },
    { id: "vA2", kind: "value", x: 300, y: 500, value: sv("A2") },
    { id: "inner", kind: "if", x: 450, y: 460 },
    { id: "outer", kind: "if", x: 620, y: 350 },
    { id: "dl", kind: "display", name: "pick", x: 780, y: 350 },
  ],
  [
    { id: "c0", from: "rx", to: "inc", port: "A" },
    { id: "c1", from: "one", to: "inc", port: "B" },
    { id: "c2", from: "inc", to: "wx" },
    { id: "c3", from: "rx2", to: "c1op", port: "A" },
    { id: "c4", from: "one2", to: "c1op", port: "B" },
    { id: "c5", from: "rx3", to: "c2op", port: "A" },
    { id: "c6", from: "three", to: "c2op", port: "B" },
    { id: "c7", from: "c2op", to: "inner" },
    { id: "c8", from: "vA2", to: "inner", port: "A" },
    { id: "c9", from: "vA1", to: "inner", port: "B" },
    { id: "c10", from: "c1op", to: "outer" },
    { id: "c11", from: "inner", to: "outer", port: "A" },
    { id: "c12", from: "vB", to: "outer", port: "B" },
    { id: "c13", from: "outer", to: "dl" },
  ],
);
const rtNest = new Runtime();
rtNest.load(nestedProg);
const picks: string[] = [];
for (let t = 0; t < 5; t++) {
  rtNest.step();
  picks.push(String(rtNest.getSnapshot().displays.pick?.value));
}
console.log(`        nested picks: [${picks.join(", ")}] (x = 0..4 at tick start)`);
check("nested conditions: B0 (x<=1) -> A1 (1<x<=3) -> A2 (x>3), same tick nesting",
  JSON.stringify(picks) === JSON.stringify(["B0", "B0", "A1", "A1", "A2"]), picks.join(","));

// key input as a branch condition (int 1/0 injected per tick)
const rtK = new Runtime();
rtK.load(prog(
  [
    { id: "k", kind: "in", name: "KEY:RIGHT", x: 0, y: 0 },
    { id: "a", kind: "value", x: 0, y: 80, value: iv(1) },
    { id: "b", kind: "value", x: 0, y: 160, value: iv(0) },
    { id: "ifx", kind: "if", x: 120, y: 80 },
    { id: "w", kind: "write", name: "x", x: 240, y: 80 },
  ],
  [
    { id: "c0", from: "k", to: "ifx" },
    { id: "c1", from: "a", to: "ifx", port: "A" },
    { id: "c2", from: "b", to: "ifx", port: "B" },
    { id: "c3", from: "ifx", to: "w" },
  ],
));
rtK.step();
check("key condition idle takes the false path (x stays 0)", rtK.readVar("x").value === 0, `x=${fmtV(rtK.readVar("x"))}`);
rtK.setKey("RIGHT", true); rtK.step();
check("key condition RIGHT takes the true path (x=1)", rtK.readVar("x").value === 1, `x=${fmtV(rtK.readVar("x"))}`);
rtK.setKey("RIGHT", false); rtK.step();
check("key released returns to the false path (x=0)", rtK.readVar("x").value === 0, `x=${fmtV(rtK.readVar("x"))}`);

// invalid condition at the runtime level: tick aborts, nothing branches
const rtI9 = new Runtime();
rtI9.load(setX(2)); rtI9.step(); // x = 2
rtI9.load(prog(
  [
    { id: "s", kind: "value", x: 0, y: 0, value: sv("yes") },
    { id: "a", kind: "value", x: 0, y: 80, value: iv(10) },
    { id: "b", kind: "value", x: 0, y: 160, value: iv(20) },
    { id: "ifx", kind: "if", x: 120, y: 80 },
    { id: "o", kind: "print", x: 240, y: 80 },
  ],
  [
    { id: "c0", from: "s", to: "ifx" },
    { id: "c1", from: "a", to: "ifx", port: "A" },
    { id: "c2", from: "b", to: "ifx", port: "B" },
    { id: "c3", from: "ifx", to: "o" },
  ],
));
const rI9 = rtI9.step();
check("runtime: string condition errors the tick (no branch output)",
  rI9.errs.some((e) => e.includes("IF") && e.includes("invalid condition")) && rI9.outs.length === 0, rI9.errs.join("|"));
check("runtime: state survives the aborted tick (x=2)", rtI9.readVar("x").value === 2, `x=${fmtV(rtI9.readVar("x"))}`);

// ---------- 10. Program control flow: jumps, backward execution, loops ----------
console.log("\n[10] Control flow — labels, jumps, loops, halting (§12)");

// forward jump: the entry jumps over region M to Z; M never runs
const fwdProg = prog(
  [
    { id: "la", kind: "label", name: "A", x: 0, y: 0 },
    { id: "j", kind: "jump", x: 160, y: 0 },
    { id: "lm", kind: "label", name: "M", x: 0, y: 120 },
    { id: "v99", kind: "value", x: 160, y: 120, value: iv(99) },
    { id: "wx", kind: "write", name: "x", x: 320, y: 120 },
    { id: "lz", kind: "label", name: "Z", x: 0, y: 240 },
    { id: "vs", kind: "value", x: 160, y: 240, value: sv("DONE") },
    { id: "o", kind: "print", x: 320, y: 240 },
  ],
  [
    { id: "c0", from: "la", to: "j" },
    { id: "c1", from: "lz", to: "j", port: "A" },
    { id: "c2", from: "lm", to: "v99" },
    { id: "c3", from: "v99", to: "wx" },
    { id: "c4", from: "lz", to: "vs" },
    { id: "c5", from: "vs", to: "o" },
  ],
);
const rtF = new Runtime();
rtF.load(fwdProg);
const rF1 = rtF.step();
check("forward jump: the entry region jumps to Z (pc=Z)", rtF.getSnapshot().pc === "Z", `pc=${rtF.getSnapshot().pc}`);
check("forward jump: the skipped region never runs (x stays 0)", rtF.readVar("x").value === 0, `x=${fmtV(rtF.readVar("x"))}`);
check("forward jump: the skipped region is SILENT (no waiting errors)", rF1.errs.length === 0, rF1.errs.join("|"));
const rF2 = rtF.step();
check("the target region runs on the next tick (prints DONE)", rF2.outs[0]?.value === "DONE", fmtV(rF2.outs[0]));
check("a region without a jump halts the program (pc=null)", rtF.getSnapshot().pc === null, `pc=${rtF.getSnapshot().pc}`);

// backward jump: unconditional jump back to the region's own label = a loop
const backProg = prog(
  [
    { id: "ls", kind: "label", name: "S", x: 0, y: 0 },
    { id: "rx", kind: "read", name: "x", x: 160, y: 0 },
    { id: "one", kind: "value", x: 160, y: 120, value: iv(1) },
    { id: "inc", kind: "operator", x: 320, y: 60, op: "add" },
    { id: "wx", kind: "write", name: "x", x: 480, y: 60 },
    { id: "jmp", kind: "jump", x: 480, y: 180 },
  ],
  [
    { id: "c0", from: "ls", to: "rx" },
    { id: "c1", from: "rx", to: "inc", port: "A" },
    { id: "c2", from: "one", to: "inc", port: "B" },
    { id: "c3", from: "inc", to: "wx" },
    { id: "c4", from: "inc", to: "jmp" },
    { id: "c5", from: "ls", to: "jmp", port: "A" },
  ],
);
const rtBk = new Runtime();
rtBk.load(backProg);
const bk: number[] = [];
for (let t = 0; t < 3; t++) { rtBk.step(); bk.push(Number(rtBk.readVar("x").value)); }
console.log(`        backward-jump x: [${bk.join(", ")}], pc stays ${rtBk.getSnapshot().pc}`);
check("backward jump: unconditional jump back loops the region (x=1,2,3)", JSON.stringify(bk) === JSON.stringify([1, 2, 3]), bk.join(","));
check("backward jump: the program never halts (pc stays S)", rtBk.getSnapshot().pc === "S", `pc=${rtBk.getSnapshot().pc}`);

// conditional loop: the `while` demo (test region + body region + backward jump)
const whileDemo = DEMOS.find((d) => d.id === "while")!;
const rtWhile = new Runtime();
rtWhile.load(whileDemo.program);
const pcTrace: Array<string | null> = [];
for (let t = 0; t < 12; t++) { rtWhile.step(); pcTrace.push(rtWhile.getSnapshot().pc); }
console.log(`        while pc: [${pcTrace.join(", ")}]`);
check("conditional loop: entry=START, alternates START/BODY, forward exit to END, halt",
  JSON.stringify(pcTrace) === JSON.stringify(["BODY", "START", "BODY", "START", "BODY", "START", "BODY", "START", "BODY", "START", "END", null]), pcTrace.join(","));
check("conditional loop ran exactly 5 iterations (x=5)", rtWhile.readVar("x").value === 5, `x=${fmtV(rtWhile.readVar("x"))}`);
check("the exit region displayed the final value", rtWhile.getSnapshot().displays.x?.value === 5, fmtV(rtWhile.getSnapshot().displays.x));

// termination: after the halt, ticks are safe no-ops
const wTicks = rtWhile.getSnapshot().tickCount;
const haltedSteps = [rtWhile.step(), rtWhile.step(), rtWhile.step()];
check("terminated program: further ticks are no-ops (empty results, no errors)",
  haltedSteps.every((r) => r.outs.length === 0 && r.errs.length === 0 && r.writes.length === 0 && r.evs.length === 0));
check("terminated program: state stays frozen (x=5, pc halted)", rtWhile.readVar("x").value === 5 && rtWhile.getSnapshot().pc === null, `x=${fmtV(rtWhile.readVar("x"))} pc=${rtWhile.getSnapshot().pc}`);
check("terminated program: the clock keeps counting", rtWhile.getSnapshot().tickCount === wTicks + 3, `ticks=${rtWhile.getSnapshot().tickCount}`);

// a single-region conditional loop driven by neq; absent B on false = halt
const rtNq = new Runtime();
rtNq.load(prog(
  [
    { id: "ls", kind: "label", name: "S", x: 0, y: 0 },
    { id: "rx", kind: "read", name: "x", x: 160, y: 0 },
    { id: "one", kind: "value", x: 160, y: 120, value: iv(1) },
    { id: "inc", kind: "operator", x: 320, y: 60, op: "add" },
    { id: "wx", kind: "write", name: "x", x: 480, y: 60 },
    { id: "three", kind: "value", x: 160, y: 240, value: iv(3) },
    { id: "cmp", kind: "operator", x: 320, y: 180, op: "neq" },
    { id: "j", kind: "jumpif", x: 480, y: 180 },
  ],
  [
    { id: "c0", from: "ls", to: "rx" },
    { id: "c1", from: "rx", to: "inc", port: "A" },
    { id: "c2", from: "one", to: "inc", port: "B" },
    { id: "c3", from: "inc", to: "wx" },
    { id: "c4", from: "rx", to: "cmp", port: "A" },
    { id: "c5", from: "three", to: "cmp", port: "B" },
    { id: "c6", from: "cmp", to: "j" },
    { id: "c7", from: "ls", to: "j", port: "A" },
  ],
));
for (let t = 0; t < 3; t++) rtNq.step();
check("neq-driven conditional loop stays in the region while x != 3 (pc=S, x=3)",
  rtNq.getSnapshot().pc === "S" && rtNq.readVar("x").value === 3, `x=${fmtV(rtNq.readVar("x"))} pc=${rtNq.getSnapshot().pc}`);
const rNq4 = rtNq.step();
check("absent B on a false condition halts cleanly (x=4, pc=null, no error)",
  rNq4.errs.length === 0 && rtNq.getSnapshot().pc === null && rtNq.readVar("x").value === 4,
  `x=${fmtV(rtNq.readVar("x"))} pc=${rtNq.getSnapshot().pc} ${rNq4.errs.join("|")}`);

// jumpif integrates with the conditional system: same truthiness, same errors
const jifHalt = (condValue: Value) => prog(
  [
    { id: "ls", kind: "label", name: "S", x: 0, y: 0 },
    { id: "c", kind: "value", x: 160, y: 0, value: condValue },
    { id: "j", kind: "jumpif", x: 320, y: 0 },
  ],
  [
    { id: "c0", from: "ls", to: "c" },
    { id: "c1", from: "c", to: "j" },
    { id: "c2", from: "ls", to: "j", port: "A" },
  ],
);
const rtT2 = new Runtime();
rtT2.load(jifHalt(iv(2))); rtT2.step();
check("jumpif truthiness matches if: nonzero (2) jumps to the region's own label", rtT2.getSnapshot().pc === "S", `pc=${rtT2.getSnapshot().pc}`);
const rtT0 = new Runtime();
rtT0.load(jifHalt(nv(0))); const rT0 = rtT0.step();
check("jumpif cond=0.0 with absent B halts without errors", rT0.errs.length === 0 && rtT0.getSnapshot().pc === null, `pc=${rtT0.getSnapshot().pc}`);
const rJifCond = evaluate(jifHalt(sv("x")));
check("jumpif non-numeric condition = invalid condition error (the if policy)",
  rJifCond.errs.some((e) => e.includes("JUMPIF") && e.includes("invalid condition")), rJifCond.errs.join("|"));

// invalid jump targets: error + abort, pc never corrupted
const badTarget = (target: Value) => prog(
  [
    { id: "ls", kind: "label", name: "S", x: 0, y: 0 },
    { id: "t", kind: "value", x: 160, y: 120, value: target },
    { id: "j", kind: "jump", x: 320, y: 0 },
  ],
  [
    { id: "c0", from: "ls", to: "j" },
    { id: "c1", from: "t", to: "j", port: "A" },
  ],
);
const rGhost = evaluate(badTarget(sv("GHOST")));
check("unknown jump target errors", rGhost.errs.some((e) => e.includes("JUMP") && e.includes('unknown target "GHOST"')), rGhost.errs.join("|"));
check("an invalid target never sets pc", rGhost.pc === undefined);
check("non-string jump target errors (need label name string)", evaluate(badTarget(iv(5))).errs.some((e) => e.includes("JUMP") && e.includes("invalid target")), "");
check("list jump target errors", evaluate(badTarget(lv([iv(1)]))).errs.some((e) => e.includes("JUMP") && e.includes("invalid target")), "");

// runtime level: an invalid target errors every tick, pc is never corrupted
const rtG = new Runtime();
rtG.load(prog(
  [
    { id: "ls", kind: "label", name: "S", x: 0, y: 0 },
    { id: "rx", kind: "read", name: "x", x: 160, y: 0 },
    { id: "one", kind: "value", x: 160, y: 120, value: iv(1) },
    { id: "inc", kind: "operator", x: 320, y: 60, op: "add" },
    { id: "wx", kind: "write", name: "x", x: 480, y: 60 },
    { id: "jmp", kind: "jump", x: 480, y: 180 },
    { id: "gh", kind: "value", x: 320, y: 300, value: sv("GHOST") },
  ],
  [
    { id: "c0", from: "ls", to: "rx" },
    { id: "c1", from: "rx", to: "inc", port: "A" },
    { id: "c2", from: "one", to: "inc", port: "B" },
    { id: "c3", from: "inc", to: "wx" },
    { id: "c4", from: "inc", to: "jmp" },
    { id: "c5", from: "gh", to: "jmp", port: "A" },
  ],
));
const rG1 = rtG.step();
const rG2 = rtG.step();
check("runtime: invalid target errors every tick, pc never corrupted (stays S)",
  rG1.errs.some((e) => e.includes("unknown target")) && rG2.errs.some((e) => e.includes("unknown target")) && rtG.getSnapshot().pc === "S",
  `pc=${rtG.getSnapshot().pc} errs=${rG2.errs.join("|")}`);
check("runtime: partial commits still land on erroring ticks (x keeps counting)", rtG.readVar("x").value === 2, `x=${fmtV(rtG.readVar("x"))}`);

const rJifA = evaluate(prog(
  [
    { id: "ls", kind: "label", name: "S", x: 0, y: 0 },
    { id: "c", kind: "value", x: 160, y: 0, value: iv(1) },
    { id: "t", kind: "value", x: 160, y: 120, value: iv(9) },
    { id: "j", kind: "jumpif", x: 320, y: 60 },
  ],
  [
    { id: "c0", from: "ls", to: "c" },
    { id: "c1", from: "c", to: "j" },
    { id: "c2", from: "t", to: "j", port: "A" },
  ],
));
check("jumpif with an invalid taken target errors (and never sets pc)",
  rJifA.errs.some((e) => e.includes("JUMPIF") && e.includes("invalid target")) && rJifA.pc === undefined, rJifA.errs.join("|"));

// targets are runtime VALUES: a plain string constant, and a memory cell
const rtD = new Runtime();
rtD.load(prog(
  [
    { id: "la", kind: "label", name: "A", x: 0, y: 0 },
    { id: "j", kind: "jump", x: 160, y: 0 },
    { id: "tz", kind: "value", x: 160, y: 120, value: sv("Z") },
    { id: "lz", kind: "label", name: "Z", x: 0, y: 240 },
    { id: "vz", kind: "value", x: 160, y: 360, value: sv("ARRIVED") },
    { id: "o", kind: "print", x: 320, y: 360 },
  ],
  [
    { id: "c0", from: "la", to: "j" },
    { id: "c1", from: "tz", to: "j", port: "A" },
    { id: "c2", from: "lz", to: "vz" },
    { id: "c3", from: "vz", to: "o" },
  ],
));
rtD.step();
check("dynamic target: a plain string constant is a valid jump target", rtD.getSnapshot().pc === "Z", `pc=${rtD.getSnapshot().pc}`);
check("the dynamic-target region runs on the next tick", rtD.step().outs[0]?.value === "ARRIVED");

const rtDM = new Runtime();
rtDM.load(storeAt(iv(0), sv("Z"))); rtDM.step(); // mem[0] = "Z"
rtDM.load(prog(
  [
    { id: "la", kind: "label", name: "A", x: 0, y: 0 },
    { id: "a0", kind: "value", x: 0, y: 120, value: iv(0) },
    { id: "l", kind: "load", x: 160, y: 120 },
    { id: "j", kind: "jump", x: 320, y: 60 },
    { id: "lz", kind: "label", name: "Z", x: 0, y: 240 },
    { id: "vz", kind: "value", x: 160, y: 240, value: sv("FROMMEM") },
    { id: "o", kind: "print", x: 320, y: 240 },
  ],
  [
    { id: "c0", from: "la", to: "j" },
    { id: "c1", from: "a0", to: "l", port: "A" },
    { id: "c2", from: "l", to: "j", port: "A" },
    { id: "c3", from: "lz", to: "vz" },
    { id: "c4", from: "vz", to: "o" },
  ],
));
const rDM1 = rtDM.step();
check("jump target loaded from memory (mem[0]=\"Z\")", rtDM.getSnapshot().pc === "Z" && rDM1.errs.length === 0, `pc=${rtDM.getSnapshot().pc} ${rDM1.errs.join("|")}`);
check("the memory-targeted region runs on the next tick", rtDM.step().outs[0]?.value === "FROMMEM");

// entry + explicit pc semantics (pure evaluate)
const twoRegion = prog(
  [
    { id: "la", kind: "label", name: "A", x: 0, y: 0 },
    { id: "va", kind: "value", x: 160, y: 0, value: sv("FROM_A") },
    { id: "oa", kind: "print", x: 320, y: 0 },
    { id: "lb", kind: "label", name: "B", x: 0, y: 120 },
    { id: "vb", kind: "value", x: 160, y: 120, value: sv("FROM_B") },
    { id: "ob", kind: "print", x: 320, y: 120 },
  ],
  [
    { id: "c0", from: "la", to: "va" },
    { id: "c1", from: "va", to: "oa" },
    { id: "c2", from: "lb", to: "vb" },
    { id: "c3", from: "vb", to: "ob" },
  ],
);
check("entry = the FIRST label in the program", evaluate(twoRegion).outs[0]?.value === "FROM_A", fmtV(evaluate(twoRegion).outs[0]));
check("an explicit pc starts at that region (pure evaluate)", evaluate(twoRegion, new Map(), "B").outs[0]?.value === "FROM_B");
const ghostPc = evaluate(twoRegion, new Map(), "GHOST");
check("an unknown pc executes NOTHING (no errors, freeze)", ghostPc.outs.length === 0 && ghostPc.errs.length === 0, ghostPc.errs.join("|"));

// skipped regions are silent; the same region jumped TO surfaces its errors
const silentSkip = prog(
  [
    { id: "la", kind: "label", name: "A", x: 0, y: 0 },
    { id: "j", kind: "jump", x: 160, y: 0 },
    { id: "lz", kind: "label", name: "Z", x: 0, y: 240 },
    { id: "vz", kind: "value", x: 160, y: 240, value: sv("Z!") },
    { id: "oz", kind: "print", x: 320, y: 240 },
    { id: "lm", kind: "label", name: "M", x: 0, y: 400 },
    { id: "dead", kind: "operator", x: 160, y: 400, op: "add" },
  ],
  [
    { id: "c0", from: "la", to: "j" },
    { id: "c1", from: "lz", to: "j", port: "A" },
    { id: "c2", from: "lz", to: "vz" },
    { id: "c3", from: "vz", to: "oz" },
    { id: "c4", from: "lm", to: "dead" },
  ],
);
const rSS = evaluate(silentSkip);
check("a skipped region with missing inputs is silent (no waiting errors)", rSS.errs.length === 0, rSS.errs.join("|"));
const rM = evaluate(silentSkip, new Map(), "M");
check("the same region jumped TO surfaces its missing-input error", rM.errs.some((e) => e.includes("ADD") && e.includes("waiting")), rM.errs.join("|"));

// two jumps in one tick: the last to fire wins (deterministic BFS order)
const twoJumps = prog(
  [
    { id: "la", kind: "label", name: "A", x: 0, y: 0 },
    { id: "j1", kind: "jump", x: 160, y: 0 },
    { id: "j2", kind: "jump", x: 160, y: 120 },
    { id: "lb", kind: "label", name: "B", x: 0, y: 240 },
    { id: "lc", kind: "label", name: "C", x: 0, y: 360 },
  ],
  [
    { id: "c0", from: "la", to: "j1" },
    { id: "c1", from: "la", to: "j2" },
    { id: "c2", from: "lb", to: "j1", port: "A" },
    { id: "c3", from: "lc", to: "j2", port: "A" },
  ],
);
check("two jumps in one tick: the last one to fire wins", evaluate(twoJumps).pc === "C", `pc=${evaluate(twoJumps).pc}`);

// duplicate label names are structural errors
const rDup = evaluate(prog(
  [
    { id: "l1", kind: "label", name: "X", x: 0, y: 0 },
    { id: "l2", kind: "label", name: "X", x: 0, y: 120 },
    { id: "v", kind: "value", x: 160, y: 0, value: iv(1) },
    { id: "o", kind: "print", x: 320, y: 0 },
  ],
  [
    { id: "c0", from: "l1", to: "v" },
    { id: "c1", from: "v", to: "o" },
  ],
));
check("duplicate label names are a structural error", rDup.errs.some((e) => e.includes("LABEL") && e.includes("duplicate")), rDup.errs.join("|"));
check("duplicate labels abort before any evaluation (no outs)", rDup.outs.length === 0);

// reset re-arms the flow program from the entry
rtWhile.reset();
check("reset re-arms the pc from the entry (START) and clears state",
  rtWhile.getSnapshot().pc === "START" && rtWhile.readVar("x").value === 0 && rtWhile.getSnapshot().tickCount === 0,
  `pc=${rtWhile.getSnapshot().pc} x=${fmtV(rtWhile.readVar("x"))}`);
for (let t = 0; t < 12; t++) rtWhile.step();
check("the program restarts from scratch after reset (x=5, halted again)",
  rtWhile.readVar("x").value === 5 && rtWhile.getSnapshot().pc === null, `x=${fmtV(rtWhile.readVar("x"))} pc=${rtWhile.getSnapshot().pc}`);

// ---------- 11. Turing completeness: the 2-counter Minsky machine (§13) ----------
console.log("\n[11] Minsky 2-counter machine — the TC construction (§13)");

// the new `sub` operator (the DECJZ decrement primitive)
const subII = evaluate(expr("sub", iv(5), iv(3)));
check("sub 5−3 = int 2", subII.outs[0]?.valueType === "int" && subII.outs[0]?.value === 2, fmtV(subII.outs[0]));
const subIN = evaluate(expr("sub", iv(5), nv(1.5)));
check("sub int−number = number 3.5 (promotion like add)", subIN.outs[0]?.valueType === "number" && subIN.outs[0]?.value === 3.5, fmtV(subIN.outs[0]));
const subNeg = evaluate(expr("sub", iv(3), iv(5)));
check("sub 3−5 = int −2 (negatives allowed; underflow-guarding is the program's job)", subNeg.outs[0]?.valueType === "int" && subNeg.outs[0]?.value === -2, fmtV(subNeg.outs[0]));
const subS = evaluate(expr("sub", sv("a"), sv("b")));
check("sub 'a'−'b' = TYPE MISMATCH (numeric-only)", subS.errs.length === 1 && subS.errs[0].includes("TYPE MISMATCH"), subS.errs.join("|"));

// unbounded counters: the VM imposes no cap — the host platform is the only limit
const BIG = 2 ** 50;
const addBig = evaluate(expr("add", iv(BIG), iv(1)));
check("counter arithmetic is exact at 2^50 (add: no cap, no clamping, no masking)", addBig.outs[0]?.valueType === "int" && addBig.outs[0]?.value === BIG + 1, fmtV(addBig.outs[0]));
const subBig = evaluate(expr("sub", iv(BIG), iv(1)));
check("counter arithmetic is exact at 2^50 (sub)", subBig.outs[0]?.valueType === "int" && subBig.outs[0]?.value === BIG - 1, fmtV(subBig.outs[0]));
const rtBig = new Runtime();
rtBig.load(compileMinsky({ regs: ["A"], instrs: [
  { label: "I", op: "set", reg: "A", value: BIG, next: "H" },
  { label: "H", op: "halt" },
] }));
rtBig.step();
check("a Minsky counter holds 2^50 exactly (no fixed word size in the VM)", rtBig.readVar("A").value === BIG, fmtV(rtBig.readVar("A")));

// runner: step until the program halts (fails loudly if it never terminates)
const runToHalt = (p: Program, maxTicks = 5000) => {
  const rt = new Runtime();
  rt.load(p);
  let steps = 0, halted = false;
  for (let t = 0; t < maxTicks; t++) {
    rt.step(); steps++;
    if (rt.getSnapshot().pc === null) { halted = true; break; }
  }
  return { rt, steps, halted };
};
const mDemo = (id: string) => DEMOS.find((d) => d.id === id)!;

// countdown: DEC + zero check + backward self-jump on one counter
const rtCd = new Runtime();
rtCd.load(mDemo("countdown").program);
const pcCd: Array<string | null> = [];
for (let t = 0; t < 12; t++) {
  if (rtCd.getSnapshot().pc === null) break;
  rtCd.step();
  pcCd.push(rtCd.getSnapshot().pc);
}
console.log(`        countdown pc: [${pcCd.join(", ")}]`);
check("countdown: the DECJZ loop jumps backward to itself until zero (7 LOOP ticks)",
  JSON.stringify(pcCd) === JSON.stringify(["LOOP", "LOOP", "LOOP", "LOOP", "LOOP", "LOOP", "LOOP", "DONE", null]), pcCd.join(","));
check("countdown: A 6→0, halted, the halt region displayed the final value",
  rtCd.readVar("A").value === 0 && rtCd.getSnapshot().pc === null && rtCd.getSnapshot().displays.A?.value === 0,
  `A=${fmtV(rtCd.readVar("A"))} pc=${rtCd.getSnapshot().pc} disp=${fmtV(rtCd.getSnapshot().displays.A)}`);

// countup: INC loop (transfer B → A) on exactly two counters
const cu = runToHalt(mDemo("countup").program);
check("countup: INC loop transfers B=5 into A (A=5, B=0, halted)",
  cu.halted && cu.rt.readVar("A").value === 5 && cu.rt.readVar("B").value === 0,
  `A=${fmtV(cu.rt.readVar("A"))} B=${fmtV(cu.rt.readVar("B"))}`);

// double: B := 2×A — a nontrivial 2-counter computation
const db = runToHalt(mDemo("double").program);
console.log(`        double: B = 2×A computed in ${db.steps} ticks`);
check("double: B := 2×A on exactly two counters (A=6→0, B=0→12), halted",
  db.halted && db.rt.readVar("B").value === 12 && db.rt.readVar("A").value === 0,
  `A=${fmtV(db.rt.readVar("A"))} B=${fmtV(db.rt.readVar("B"))}`);

// halve: division with remainder — B := A div 2, A := A mod 2
const hv13 = runToHalt(compileMinsky(halveProgram(13)));
check("halve 13: B = 6, A = 1 (div + mod via repeated pairwise subtraction)",
  hv13.halted && hv13.rt.readVar("B").value === 6 && hv13.rt.readVar("A").value === 1,
  `A=${fmtV(hv13.rt.readVar("A"))} B=${fmtV(hv13.rt.readVar("B"))}`);
const hv8 = runToHalt(compileMinsky(halveProgram(8)));
check("halve 8: B = 4, A = 0 (the even path skips the ODD restore entirely)",
  hv8.halted && hv8.rt.readVar("B").value === 4 && hv8.rt.readVar("A").value === 0,
  `A=${fmtV(hv8.rt.readVar("A"))} B=${fmtV(hv8.rt.readVar("B"))}`);

// multiply: the nontrivial showcase — R := A × B by repeated addition
const m67 = runToHalt(mDemo("multiply").program);
console.log(`        multiply: 6×7 = ${fmtV(m67.rt.readVar("R"))} in ${m67.steps} ticks`);
check("multiply 6×7 = 42 (R=42, A restored to 6, B and T back to 0), halted",
  m67.halted && m67.rt.readVar("R").value === 42 && m67.rt.readVar("A").value === 6 &&
  m67.rt.readVar("B").value === 0 && m67.rt.readVar("T").value === 0,
  `R=${fmtV(m67.rt.readVar("R"))} A=${fmtV(m67.rt.readVar("A"))} B=${fmtV(m67.rt.readVar("B"))} T=${fmtV(m67.rt.readVar("T"))}`);
const m0 = runToHalt(compileMinsky(multiplyProgram(0, 5)));
check("multiply 0×5 = 0 (zero multiplicand: the inner loop never runs)", m0.halted && m0.rt.readVar("R").value === 0, `R=${fmtV(m0.rt.readVar("R"))}`);
const m0b = runToHalt(compileMinsky(multiplyProgram(3, 0)));
check("multiply 3×0 = 0 (zero multiplier: the outer loop exits at once)", m0b.halted && m0b.rt.readVar("R").value === 0, `R=${fmtV(m0b.rt.readVar("R"))}`);

// counter growth is not word-limited: a plain INC loop drives A past the
// 16-bit boundary — the same loop runs at any magnitude (a doubling loop
// would grow exponentially but costs O(counter) ticks per doubling, the
// standard price of unary-counter machines)
const bigCount = runToHalt(compileMinsky(countupProgram(70000)), 200000);
console.log(`        count-up: A reached ${fmtV(bigCount.rt.readVar("A"))} in ${bigCount.steps} ticks`);
check("INC loop drives A to 70000, past the 16-bit boundary (no fixed maximum in the VM)",
  bigCount.halted && bigCount.rt.readVar("A").value === 70000, `A=${fmtV(bigCount.rt.readVar("A"))} steps=${bigCount.steps}`);

// termination semantics on a Minsky machine: no-op ticks, frozen state, reset
const tH = m67.rt.getSnapshot().tickCount;
const idle = m67.rt.step();
check("terminated: halted ticks are no-ops (no writes, no errors, clock keeps counting)",
  idle.writes.length === 0 && idle.errs.length === 0 && m67.rt.getSnapshot().tickCount === tH + 1, idle.errs.join("|"));
check("terminated: the counters stay frozen (R=42)", m67.rt.readVar("R").value === 42, `R=${fmtV(m67.rt.readVar("R"))}`);
check("terminated: the halt region's displays survive (R=42)", m67.rt.getSnapshot().displays.R?.value === 42, fmtV(m67.rt.getSnapshot().displays.R));
m67.rt.reset();
check("reset re-arms the machine from the entry (pc=INIT, counters cleared)",
  m67.rt.getSnapshot().pc === "INIT" && m67.rt.readVar("R").value === 0, `pc=${m67.rt.getSnapshot().pc}`);
m67.rt.step();
check("the re-armed program executes again (A=6 after the first instruction)",
  m67.rt.readVar("A").value === 6, `A=${fmtV(m67.rt.readVar("A"))}`);

// invalid jump targets cannot corrupt a running machine: corrupt the
// countdown LOOP's pos-target into a ghost name — every tick errors, the
// pc is never set to a bogus location, and the counter is untouched
const ghostBase = compileMinsky(countdownProgram(6));
const ghostNodes: Node[] = [...ghostBase.nodes, { id: "ghost", kind: "value", x: 0, y: 0, value: sv("GHOST") }];
const ghostConns = ghostBase.conns.filter((c) => !(c.to === "LOOP:jif" && c.port === "B"));
ghostConns.push({ id: "kg", from: "ghost", to: "LOOP:jif", port: "B" });
const rtGm = new Runtime();
rtGm.load({ nodes: ghostNodes, conns: ghostConns });
rtGm.step(); // INIT: A := 6, pc -> LOOP
const rGm = rtGm.step(); // LOOP with the corrupted pos-target
check("invalid target in a Minsky region: errors every tick, pc never corrupted (stays LOOP)",
  rGm.errs.some((e) => e.includes("JUMPIF") && e.includes('unknown target "GHOST"')) && rtGm.getSnapshot().pc === "LOOP",
  `pc=${rtGm.getSnapshot().pc} ${rGm.errs.join("|")}`);
check("the failed jumps leave the counter untouched (A stays 6)", rtGm.readVar("A").value === 6, `A=${fmtV(rtGm.readVar("A"))}`);

// the compiler rejects structurally invalid programs BEFORE any runtime state exists
const throws = (f: () => unknown): boolean => { try { f(); return false; } catch { return true; } };
check("compiler: unknown jump target rejected statically", throws(() => compileMinsky({ regs: ["A"], instrs: [{ label: "X", op: "goto", next: "NOPE" }] })));
check("compiler: duplicate label rejected statically", throws(() => compileMinsky({ regs: ["A"], instrs: [{ label: "X", op: "goto", next: "X" }, { label: "X", op: "halt" }] })));
check("compiler: undeclared register rejected statically", throws(() => compileMinsky({ regs: ["A"], instrs: [{ label: "X", op: "inc", reg: "Q", next: "X" }] })));
check("compiler: negative set value rejected (counters are non-negative)", throws(() => compileMinsky({ regs: ["A"], instrs: [{ label: "X", op: "set", reg: "A", value: -1, next: "X" }] })));

// ---------- 12. Virtual display: gfx commands + framebuffer (§14) ----------
console.log("\n[12] Virtual display — commands, rasterization, live screen (§14)");

// one gfx node + constants wired to its ports; pure evaluate
const gfxEmit = (op: GfxOp, ins: Array<{ port: "A" | "B" | "C" | "in"; v: Value }>) => {
  const nodes: Node[] = [{ id: "g", kind: "gfx", op, x: 0, y: 0 }];
  const conns = ins.map((p, i) => ({
    id: `c${i}`, from: `v${i}`, to: "g", port: p.port === "in" ? undefined : p.port,
  }));
  ins.forEach((p, i) => nodes.push({ id: `v${i}`, kind: "value", x: 0, y: 0, value: p.v }));
  return evaluate(prog(nodes, conns));
};
const cmdStr = (r: ReturnType<typeof evaluate>): string => JSON.stringify(r.gfx);

// command emission — every op emits its command cleanly
const rCls = gfxEmit("cls", [{ port: "in", v: iv(1) }]);
check("cls emits {op:'cls'} from any activation value", rCls.errs.length === 0 && cmdStr(rCls) === `[{"op":"cls"}]`, cmdStr(rCls));
const rPen = gfxEmit("pen", [{ port: "in", v: iv(12) }]);
check("pen emits {op:'pen', color:12}", rPen.errs.length === 0 && cmdStr(rPen) === `[{"op":"pen","color":12}]`, cmdStr(rPen));
const rPx = gfxEmit("px", [{ port: "A", v: iv(3) }, { port: "B", v: iv(4) }]);
check("px emits {op:'px', x:3, y:4} (color is the VM pen, not a port)", rPx.errs.length === 0 && cmdStr(rPx) === `[{"op":"px","x":3,"y":4}]`, cmdStr(rPx));
const rRect = gfxEmit("rect", [{ port: "A", v: iv(10) }, { port: "B", v: iv(26) }, { port: "C", v: iv(44) }, { port: "in", v: iv(24) }]);
check("rect emits {op:'rect', x:10, y:26, w:44, h:24} (ports A/B/C/in)", rRect.errs.length === 0 && cmdStr(rRect) === `[{"op":"rect","x":10,"y":26,"w":44,"h":24}]`, cmdStr(rRect));
const rLine = gfxEmit("line", [{ port: "A", v: iv(6) }, { port: "B", v: iv(12) }, { port: "C", v: iv(57) }, { port: "in", v: iv(60) }]);
check("line emits {op:'line', x1:6, y1:12, x2:57, y2:60}", rLine.errs.length === 0 && cmdStr(rLine) === `[{"op":"line","x1":6,"y1":12,"x2":57,"y2":60}]`, cmdStr(rLine));
const rCirc = gfxEmit("circle", [{ port: "A", v: iv(32) }, { port: "B", v: iv(38) }, { port: "C", v: iv(9) }]);
check("circle emits {op:'circle', cx:32, cy:38, r:9}", rCirc.errs.length === 0 && cmdStr(rCirc) === `[{"op":"circle","cx":32,"cy":38,"r":9}]`, cmdStr(rCirc));
const rText = gfxEmit("text", [{ port: "A", v: iv(3) }, { port: "B", v: iv(4) }, { port: "in", v: sv("HI") }]);
check("text emits {op:'text', x:3, y:4, s:'HI'}", rText.errs.length === 0 && cmdStr(rText) === `[{"op":"text","x":3,"y":4,"s":"HI"}]`, cmdStr(rText));
check("a fired gfx command emits a 'gfx' event on the node (animation wiring)", rCls.evs.some((e) => e.type === "gfx"));

// validation — invalid inputs abort the tick (the standard error policy)
const rBadPen = gfxEmit("pen", [{ port: "in", v: iv(16) }]);
check("pen 16 = invalid color (need int 0..15)", rBadPen.errs.length === 1 && rBadPen.errs[0].includes("GFX PEN") && rBadPen.errs[0].includes("invalid color") && rBadPen.gfx.length === 0, rBadPen.errs.join("|"));
const rBadPen2 = gfxEmit("pen", [{ port: "in", v: nv(2.5) }]);
check("pen 2.5 = invalid color (fractional)", rBadPen2.errs.some((e) => e.includes("invalid color")), rBadPen2.errs.join("|"));
const rBadPx = gfxEmit("px", [{ port: "A", v: nv(2.5) }, { port: "B", v: iv(4) }]);
check("px x=2.5 = invalid coordinate (need integer)", rBadPx.errs.some((e) => e.includes("GFX PX") && e.includes("invalid coordinate")), rBadPx.errs.join("|"));
const rBadPx2 = gfxEmit("px", [{ port: "A", v: sv("x") }, { port: "B", v: iv(4) }]);
check("px x='x' = invalid coordinate (string)", rBadPx2.errs.some((e) => e.includes("invalid coordinate")), rBadPx2.errs.join("|"));
const rBadText = gfxEmit("text", [{ port: "A", v: iv(3) }, { port: "B", v: iv(4) }, { port: "in", v: iv(5) }]);
check("text with a number input errors (need a string value)", rBadText.errs.some((e) => e.includes("GFX TEXT") && e.includes("string")), rBadText.errs.join("|"));
const rWait = evaluate(prog(
  [{ id: "g", kind: "gfx", op: "rect", x: 0, y: 0 }, { id: "v", kind: "value", x: 0, y: 0, value: iv(10) }],
  [{ id: "c", from: "v", to: "g", port: "A" }],
));
check("sweep: a rect with only x wired waits for its 3 other inputs", rWait.errs.some((e) => e.includes("GFX RECT") && e.includes("waiting for 3")), rWait.errs.join("|"));

// rasterization — pure screen.ts, no runtime
const fb = newScreen();
let pen = applyGfxCmds(fb, [{ op: "px", x: 3, y: 4 }], DEFAULT_PEN);
check("px draws with the default pen (7, near-white)", pxAt(fb, 3, 4) === 7, `pxAt=${pxAt(fb, 3, 4)}`);
pen = applyGfxCmds(fb, [{ op: "pen", color: 8 }, { op: "px", x: 5, y: 6 }], pen);
check("a pen command takes effect for commands emitted after it, same tick", pxAt(fb, 5, 6) === 8, `pxAt=${pxAt(fb, 5, 6)}`);
pen = applyGfxCmds(fb, [{ op: "pen", color: 9 }, { op: "px", x: 1, y: 1 }, { op: "pen", color: 10 }, { op: "px", x: 1, y: 1 }], pen);
check("painter's order: a later command overwrites the same pixel", pxAt(fb, 1, 1) === 10, `pxAt=${pxAt(fb, 1, 1)}`);
applyGfxCmds(fb, [{ op: "cls" }], pen);
check("cls clears the whole screen to color 0", screenInk(fb) === 0, `ink=${screenInk(fb)}`);

const fb2 = newScreen();
applyGfxCmds(fb2, [{ op: "pen", color: 11 }, { op: "rect", x: 2, y: 3, w: 4, h: 2 }], DEFAULT_PEN);
check("rect fills w×h: 4×2 = 8 pixels, correct corners",
  pxAt(fb2, 2, 3) === 11 && pxAt(fb2, 5, 4) === 11 && pxAt(fb2, 6, 3) === 0 && screenInk(fb2) === 8, `ink=${screenInk(fb2)}`);
const fb2b = newScreen();
applyGfxCmds(fb2b, [{ op: "pen", color: 11 }, { op: "rect", x: 2, y: 3, w: 0, h: 5 }], DEFAULT_PEN);
check("rect w=0 draws nothing (empty shape, no error)", screenInk(fb2b) === 0, `ink=${screenInk(fb2b)}`);
const fb2c = newScreen();
applyGfxCmds(fb2c, [{ op: "pen", color: 11 }, { op: "rect", x: 62, y: 62, w: 10, h: 10 }, { op: "px", x: 64, y: 0 }, { op: "px", x: -1, y: 0 }], DEFAULT_PEN);
check("clipping: an off-screen rect draws only its visible 2×2 corner; off-screen px is a no-op",
  screenInk(fb2c) === 4 && pxAt(fb2c, 63, 63) === 11 && pxAt(fb2c, 62, 62) === 11, `ink=${screenInk(fb2c)}`);

const fb3 = newScreen();
applyGfxCmds(fb3, [{ op: "pen", color: 7 }, { op: "line", x1: 0, y1: 0, x2: 5, y2: 5 }], DEFAULT_PEN);
check("Bresenham line (0,0)-(5,5): exactly the 6 diagonal pixels",
  [0, 1, 2, 3, 4, 5].every((i) => pxAt(fb3, i, i) === 7) && screenInk(fb3) === 6, `ink=${screenInk(fb3)}`);
applyGfxCmds(fb3, [{ op: "cls" }, { op: "pen", color: 7 }, { op: "line", x1: 5, y1: 0, x2: 0, y2: 5 }], DEFAULT_PEN);
check("Bresenham line (5,0)-(0,5): the anti-diagonal", [0, 1, 2, 3, 4, 5].every((i) => pxAt(fb3, 5 - i, i) === 7) && screenInk(fb3) === 6, `ink=${screenInk(fb3)}`);
applyGfxCmds(fb3, [{ op: "cls" }, { op: "pen", color: 7 }, { op: "line", x1: 2, y1: 7, x2: 9, y2: 7 }], DEFAULT_PEN);
check("horizontal line (2,7)-(9,7): 8 pixels on one row",
  [2, 3, 4, 5, 6, 7, 8, 9].every((x) => pxAt(fb3, x, 7) === 7) && screenInk(fb3) === 8, `ink=${screenInk(fb3)}`);

const fb4 = newScreen();
applyGfxCmds(fb4, [{ op: "pen", color: 12 }, { op: "circle", cx: 32, cy: 32, r: 3 }], DEFAULT_PEN);
check("midpoint circle r=3: the 12-point ring (±3,0),(0,±3),(±2,±1),(±1,±2), center empty",
  pxAt(fb4, 35, 32) === 12 && pxAt(fb4, 32, 35) === 12 && pxAt(fb4, 34, 33) === 12 && pxAt(fb4, 33, 34) === 12 &&
  pxAt(fb4, 32, 32) === 0 && screenInk(fb4) === 12, `ink=${screenInk(fb4)}`);
const fb4b = newScreen();
applyGfxCmds(fb4b, [{ op: "pen", color: 12 }, { op: "circle", cx: 10, cy: 10, r: 0 }], DEFAULT_PEN);
check("circle r=0 = the single center pixel", screenInk(fb4b) === 1 && pxAt(fb4b, 10, 10) === 12, `ink=${screenInk(fb4b)}`);

const fb5 = newScreen();
applyGfxCmds(fb5, [{ op: "pen", color: 7 }, { op: "text", x: 1, y: 1, s: "HI" }], DEFAULT_PEN);
check("text 'HI' at (1,1): H strokes, crossbar, I serifs (5×7 font, 6px advance)",
  pxAt(fb5, 1, 1) === 7 && pxAt(fb5, 5, 3) === 7 && pxAt(fb5, 3, 4) === 7 && pxAt(fb5, 9, 1) === 7 && pxAt(fb5, 9, 7) === 7, "");
const fb5b = newScreen();
applyGfxCmds(fb5b, [{ op: "pen", color: 7 }, { op: "text", x: 1, y: 1, s: "hi" }], DEFAULT_PEN);
check("text is case-insensitive ('hi' renders as HI)", screenInk(fb5b) === screenInk(fb5), `${screenInk(fb5b)} vs ${screenInk(fb5)}`);

// runtime integration — commands commit to the live framebuffer
const hello = DEMOS.find((d) => d.id === "hello")!;
const rtScreen = new Runtime();
rtScreen.load(hello.program);
const rH = rtScreen.step();
check("hello demo: 12 display commands, cls emitted FIRST (clear-then-draw), no errors",
  rH.errs.length === 0 && rH.gfx.length === 12 && rH.gfx[0].op === "cls", `${rH.gfx.length} cmds, first=${rH.gfx[0]?.op} ${rH.errs.join("|")}`);
const sH = rtScreen.getSnapshot();
check("hello demo: every command rendered — rect(blue), circle(green), line(yellow), px(red), text(white)",
  pxAt(sH.screen, 10, 26) === 12 && pxAt(sH.screen, 41, 38) === 11 && pxAt(sH.screen, 6, 12) === 10 &&
  pxAt(sH.screen, 4, 8) === 8 && pxAt(sH.screen, 4, 4) === 7 && screenInk(sH.screen) > 1000, `ink=${screenInk(sH.screen)}`);
check("hello demo: the runtime's pen ends at the last pen command (7)", sH.pen === 7, `pen=${sH.pen}`);
const ink1 = screenInk(rtScreen.getSnapshot().screen);
rtScreen.step();
check("hello demo: redrawing the same scene is idempotent", screenInk(rtScreen.getSnapshot().screen) === ink1, `${screenInk(rtScreen.getSnapshot().screen)} vs ${ink1}`);
rtScreen.reset();
check("reset clears the screen and restores the default pen", screenInk(rtScreen.getSnapshot().screen) === 0 && rtScreen.getSnapshot().pen === DEFAULT_PEN, `ink=${screenInk(rtScreen.getSnapshot().screen)} pen=${rtScreen.getSnapshot().pen}`);
rtScreen.step(); // draw again
rtScreen.load(prog([{ id: "v", kind: "value", x: 0, y: 0, value: iv(1) }], [])); // live edit: gfx-free program
check("load keeps the picture (live edits do not restart the machine)", screenInk(rtScreen.getSnapshot().screen) > 1000, `ink=${screenInk(rtScreen.getSnapshot().screen)}`);

// animated redraw: bouncy is the DVD-logo screensaver (§19) — a flow
// program (INIT arms the velocity once and jumps to MAIN, which bounces
// forever). The 4×4 box reflects off the borders exactly: its EDGE
// touches each wall (origin range 0..60), it never renders off-screen
// (always exactly 16 px of ink), and a corner hit flips the pen color.
const bouncy = DEMOS.find((d) => d.id === "bouncy")!;
const rtBnc = new Runtime();
rtBnc.load(bouncy.program);
rtBnc.step();
check("bouncy tick 1 (INIT): dx=2/dy=3 armed, screen blank, control at MAIN",
  rtBnc.readVar("dx").value === 2 && rtBnc.readVar("dy").value === 3 &&
  screenInk(rtBnc.getSnapshot().screen) === 0 && rtBnc.getSnapshot().pc === "MAIN",
  `dx=${fmtV(rtBnc.readVar("dx"))} dy=${fmtV(rtBnc.readVar("dy"))} pc=${rtBnc.getSnapshot().pc}`);
rtBnc.step();
check("bouncy tick 2: the 4×4 blue box at (2,3)",
  pxAt(rtBnc.getSnapshot().screen, 2, 3) === 12 && screenInk(rtBnc.getSnapshot().screen) === 16,
  `ink=${screenInk(rtBnc.getSnapshot().screen)}`);
let bncInkBad = 0, bncRangeBad = 0;
const bncXW: Record<number, boolean> = {}, bncYW: Record<number, boolean> = {};
for (let t = 0; t < 59; t++) { // ticks 3..61: up to the first corner contact
  rtBnc.step();
  const s = rtBnc.getSnapshot();
  if (screenInk(s.screen) !== 16) bncInkBad++;
  const bx = s.vars.x?.value as number, by = s.vars.y?.value as number;
  if (bx < 0 || bx > 60 || by < 0 || by > 60) bncRangeBad++;
  bncXW[bx] = true; bncYW[by] = true;
}
check("bouncy to the corner: the box never clips (always 16 px) and the origin stays in [0,60]²",
  bncInkBad === 0 && bncRangeBad === 0, `inkBad=${bncInkBad} rangeBad=${bncRangeBad}`);
check("bouncy: the box EDGE touched all four walls (origin hit 0 and 60 on both axes)",
  bncXW[0] && bncXW[60] && bncYW[0] && bncYW[60], `x0=${bncXW[0]} x60=${bncXW[60]} y0=${bncYW[0]} y60=${bncYW[60]}`);
const sC = rtBnc.getSnapshot(); // tick 61: exact corner contact, still blue
check("bouncy tick 61: the box fills the exact screen corner [0..3]×[60..63]",
  pxAt(sC.screen, 0, 60) === 12 && pxAt(sC.screen, 3, 63) === 12 && screenInk(sC.screen) === 16,
  `ink=${screenInk(sC.screen)}`);
rtBnc.step(); // tick 62: the corner is DETECTED — both velocities flip, c toggles
check("bouncy tick 62: corner hit — velocities flipped (dx=2, dy=−3), c toggled to 1",
  rtBnc.readVar("dx").value === 2 && rtBnc.readVar("dy").value === -3 &&
  rtBnc.readVar("c").value === 1 && rtBnc.getSnapshot().pen === 12, // the blue lag frame — state at tick boundaries
  `dx=${fmtV(rtBnc.readVar("dx"))} dy=${fmtV(rtBnc.readVar("dy"))} c=${fmtV(rtBnc.readVar("c"))} pen=${rtBnc.getSnapshot().pen}`);
rtBnc.step(); // tick 63: the new color takes effect
const sG = rtBnc.getSnapshot();
check("bouncy tick 63: the box turned green (pen=11)",
  sG.pen === 11 && pxAt(sG.screen, sG.vars.x?.value as number, sG.vars.y?.value as number) === 11,
  `pen=${sG.pen} px=${pxAt(sG.screen, sG.vars.x?.value as number, sG.vars.y?.value as number)}`);
for (let t = 0; t < 60; t++) rtBnc.step(); // to tick 123: past the second corner
check("bouncy tick 123: the second corner returned the color to blue — the machine never halts (pc=MAIN)",
  rtBnc.readVar("c").value === 0 && rtBnc.getSnapshot().pen === 12 && rtBnc.getSnapshot().pc === "MAIN",
  `c=${fmtV(rtBnc.readVar("c"))} pen=${rtBnc.getSnapshot().pen} pc=${rtBnc.getSnapshot().pc}`);
rtBnc.reset(); // flow programs restart from the entry: INIT re-arms the velocity
rtBnc.step(); rtBnc.step();
check("bouncy after reset: INIT re-arms (dx=2) and the box moves again",
  rtBnc.readVar("dx").value === 2 && rtBnc.readVar("x").value === 2 && rtBnc.getSnapshot().pc === "MAIN",
  `dx=${fmtV(rtBnc.readVar("dx"))} x=${fmtV(rtBnc.readVar("x"))}`);

// partial display commands still land on an erroring tick (the writes policy)
const rtP = new Runtime();
rtP.load(prog(
  [
    { id: "vp", kind: "value", x: 0, y: 0, value: iv(8) },
    { id: "pen", kind: "gfx", op: "pen", x: 160, y: 0 },
    { id: "va", kind: "value", x: 0, y: 120, value: iv(1) },
    { id: "vb", kind: "value", x: 0, y: 240, value: iv(0) },
    { id: "div", kind: "operator", op: "divide", x: 160, y: 180 },
  ],
  [
    { id: "c1", from: "vp", to: "pen" },
    { id: "c2", from: "va", to: "div", port: "A" },
    { id: "c3", from: "vb", to: "div", port: "B" },
  ],
));
const rP = rtP.step();
check("an erroring tick still lands its already-emitted display command (pen 8, divide-by-zero aborts after)",
  rP.errs.some((e) => e.includes("DIVIDE BY ZERO")) && rP.gfx.length === 1 && rP.gfx[0].op === "pen" && rtP.getSnapshot().pen === 8,
  `${rP.errs.join("|")} pen=${rtP.getSnapshot().pen}`);

// snapshot contract: the screen is a fresh copy per publish — subscribers
// cannot reach the VM's live framebuffer through the snapshot
const rtC = new Runtime();
rtC.load(hello.program);
rtC.step();
const snapC = rtC.getSnapshot();
check("snapshot.screen is a full W×H framebuffer copy", snapC.screen.length === SCREEN_N && screenInk(snapC.screen) > 1000, `len=${snapC.screen.length}`);
snapC.screen[0] = 15; // try to corrupt the display through the snapshot
rtC.step();
check("mutating the snapshot's screen does not touch the VM's framebuffer", rtC.getSnapshot().screen[0] === 0 && rtC.getSnapshot().screen !== snapC.screen, `px0=${rtC.getSnapshot().screen[0]}`);

// ---------- 13. Virtual input subsystem: keyboard + mouse (§15) ----------
console.log("\n[13] Virtual input — key hardware, events, mouse, capture gating (§15)");

// -- key naming: arrows/space vocabulary kept, full keyboard joins it --
check("key names keep the historical arrow/space vocabulary",
  codeToKeyName("ArrowLeft") === "LEFT" && codeToKeyName("ArrowRight") === "RIGHT" &&
  codeToKeyName("ArrowUp") === "UP" && codeToKeyName("ArrowDown") === "DOWN" && codeToKeyName("Space") === "SPACE");
check("letters and digits map into the same flat namespace",
  codeToKeyName("KeyA") === "A" && codeToKeyName("KeyZ") === "Z" &&
  codeToKeyName("Digit0") === "0" && codeToKeyName("Digit9") === "9");
check("modifiers / functions / punctuation / numpad map",
  codeToKeyName("ShiftLeft") === "LSHIFT" && codeToKeyName("ControlRight") === "RCTRL" &&
  codeToKeyName("Enter") === "ENTER" && codeToKeyName("NumpadEnter") === "ENTER" &&
  codeToKeyName("F5") === "F5" && codeToKeyName("Semicolon") === ";" && codeToKeyName("Numpad3") === "NUM3");
check("unknown codes are ignored (null)", codeToKeyName("MediaPlayPause") === null && codeToKeyName("nope") === null);

// -- InputState: level state + bounded edge queues --
{
  const inp = new InputState();
  check("fresh input hardware: nothing held, mouse nowhere",
    inp.held.size === 0 && inp.mouseX === MOUSE_NOPOS && inp.mouseY === MOUSE_NOPOS && !inp.over && inp.buttons.size === 0);
  check("press adds to held and logs a down event",
    inp.pressKey("A") && inp.held.has("A") && inp.keyEvents.length === 1 && inp.keyEvents[0].down === true);
  check("repeat press is a no-op — one event per edge (browser key repeat dedup)",
    !inp.pressKey("A") && inp.keyEvents.length === 1);
  check("release drops held and logs an up event",
    inp.releaseKey("A") && !inp.held.has("A") && inp.keyEvents.length === 2 && inp.keyEvents[1].down === false);
  check("releasing an unheld key is a no-op", !inp.releaseKey("A") && inp.keyEvents.length === 2);
  check("mouse level state updates and reports the change",
    inp.setMouse(12, 34) && inp.mouseX === 12 && inp.mouseY === 34 && inp.over);
  check("same mouse position reports no change", !inp.setMouse(12, 34));
  check("the over flag flips without losing position",
    inp.setMouseOver(false) && !inp.over && inp.mouseX === 12 && inp.mouseY === 34);
  check("button press latches a click at the press position",
    inp.pressButton(0) && inp.buttons.has(0) && inp.clicks.length === 1 &&
    inp.clicks[0].x === 12 && inp.clicks[0].y === 34 && inp.clicks[0].btn === 0);
  check("button release clears level state, the click stays latched",
    inp.releaseButton(0) && !inp.buttons.has(0) && inp.clicks.length === 1);

  // bounded latches drop the OLDEST entry on overflow
  const inq = new InputState();
  for (let i = 0; i < KEY_EVENTS_MAX + 8; i++) inq.pressKey(`K${i}`);
  check(`the key event latch is bounded (${KEY_EVENTS_MAX}, oldest dropped)`,
    inq.keyEvents.length === KEY_EVENTS_MAX && inq.keyEvents[0].key === "K8");
  const inr = new InputState();
  inr.setMouse(1, 1);
  for (let i = 0; i < CLICKS_MAX + 4; i++) { inr.pressButton(1); inr.releaseButton(1); }
  check(`the click latch is bounded (${CLICKS_MAX})`, inr.clicks.length === CLICKS_MAX);

  // drainTick: events become this tick's edge set, consumed exactly once
  const ind = new InputState();
  ind.pressKey("LEFT"); ind.pressKey("ENTER"); ind.releaseKey("LEFT");
  ind.setMouse(40, 50); ind.pressButton(0);
  const d1 = ind.drainTick();
  check("drain returns the raw events with derived down-edges",
    d1.events.length === 3 && d1.downs.has("LEFT") && d1.downs.has("ENTER") && d1.downs.size === 2);
  check("drain returns the clicks with their latch position",
    d1.clicks.length === 1 && d1.clicks[0].x === 40 && d1.clicks[0].y === 50 && d1.clicks[0].btn === 0);
  check("level state survives the drain (ENTER still held; LEFT was released)", ind.held.has("ENTER") && !ind.held.has("LEFT"));
  const d2 = ind.drainTick();
  check("a second drain is empty — events are consumed by ticks",
    d2.events.length === 0 && d2.clicks.length === 0 && d2.downs.size === 0);

  // releaseAll: focus loss drops holds; event readers see the up edges
  const inx = new InputState();
  inx.pressKey("UP"); inx.pressKey("A"); inx.pressButton(2);
  check("releaseAll reports that it changed something", inx.releaseAll());
  check("releaseAll drops held keys and buttons", inx.held.size === 0 && inx.buttons.size === 0 && !inx.over);
  const d3 = inx.drainTick();
  check("releaseAll emits up events for the keys it dropped (after their downs)",
    d3.events.length === 4 && d3.events.filter((e) => !e.down).length === 2 && d3.downs.size === 2);
  check("releaseAll on an idle machine changes nothing", !inx.releaseAll());

  // reset: total power-cycle
  const inz = new InputState();
  inz.pressKey("Q"); inz.setMouse(9, 9); inz.pressButton(1);
  inz.reset();
  check("reset returns the hardware to never-touched",
    inz.held.size === 0 && inz.mouseX === MOUSE_NOPOS && inz.mouseY === MOUSE_NOPOS &&
    inz.buttons.size === 0 && inz.keyEvents.length === 0 && inz.clicks.length === 0);
}

// -- programs read input during execution: key (level) / keyev (edge) --
{
  const pKA = prog(
    [
      { id: "k", kind: "in", name: "KEY:A", x: 0, y: 0 },
      { id: "o", kind: "print", x: 120, y: 0 },
    ],
    [{ id: "c0", from: "k", to: "o" }],
  );
  const rtKA = new Runtime();
  rtKA.load(pKA);
  rtKA.setKey("A", true);
  check("key node reads the full keyboard (A held → 1)", rtKA.step().outs[0].value === 1);
  rtKA.setKey("A", false);
  check("key node sees the release on the next tick (→ 0)", rtKA.step().outs[0].value === 0);

  const pKE = prog(
    [
      { id: "k", kind: "in", name: "KEYEV:ENTER", x: 0, y: 0 },
      { id: "o", kind: "print", x: 120, y: 0 },
    ],
    [{ id: "c0", from: "k", to: "o" }],
  );
  const rtKE = new Runtime();
  rtKE.load(pKE);
  check("keyev is 0 with no events", rtKE.step().outs[0].value === 0);
  rtKE.setKey("ENTER", true);
  check("keyev is 1 on the tick after the press (down edge)", rtKE.step().outs[0].value === 1);
  check("held is not an edge: no new event → 0", rtKE.step().outs[0].value === 0);
  rtKE.setKey("ENTER", false);
  check("key release is an up edge, not a down (→ 0)", rtKE.step().outs[0].value === 0);
  check("inputTick records what the tick consumed (downs, lastKey, clicks)",
    (() => { const it = rtKE.getSnapshot().inputTick; return it !== null && it.downs.length === 0 && it.lastKey === "" && it.clicks === 0; })());

  // a tap that happened entirely BETWEEN ticks still registers
  const rtTap = new Runtime();
  rtTap.load(pKE);
  rtTap.setKey("ENTER", true); rtTap.setKey("ENTER", false); // press + release before any tick
  const rTap = rtTap.step();
  check("a full tap between ticks still lands as a down edge", rTap.outs[0].value === 1);
  check("...and the level is honestly released (not held)", rtTap.getSnapshot().keys.length === 0);

  // LAST: the most recent key pressed since the previous tick
  const pKL = prog(
    [
      { id: "k", kind: "in", name: "KEYEV:LAST", x: 0, y: 0 },
      { id: "o", kind: "print", x: 120, y: 0 },
    ],
    [{ id: "c0", from: "k", to: "o" }],
  );
  const rtKL = new Runtime();
  rtKL.load(pKL);
  check("keyev LAST is the empty string with no events", fmtV(rtKL.step().outs[0]) === '""');
  rtKL.setKey("F1", true);
  check("keyev LAST names the key pressed since the previous tick", fmtV(rtKL.step().outs[0]) === '"F1"');
  rtKL.setKey("Z", true); rtKL.setKey("X", true);
  check("LAST picks the most recent of several presses", fmtV(rtKL.step().outs[0]) === '"X"');
  rtKL.setKey("X", false);
  check("releases do not become LAST", fmtV(rtKL.step().outs[0]) === '""');

  // halted ticks still consume events (a machine cycle is a machine cycle)
  const rtH = new Runtime();
  rtH.load(prog([{ id: "l", kind: "label", name: "START", x: 0, y: 0 }], []));
  rtH.setKey("Q", true);
  rtH.step(); // executes the label region, then halts (no jump)
  check("the program halts after one tick", rtH.getSnapshot().pc === null);
  rtH.setKey("Z", true);
  rtH.step(); // halted no-op tick — must still drain
  check("halted ticks still drain the input queues",
    (() => { const it = rtH.getSnapshot().inputTick; return it !== null && it.downs.includes("Z"); })());
}

// -- programs read the mouse during execution --
{
  const pMO = prog(
    [
      { id: "mx", kind: "in", name: "MOUSE:X", x: 0, y: 0 },
      { id: "my", kind: "in", name: "MOUSE:Y", x: 0, y: 100 },
      { id: "ml", kind: "in", name: "MOUSE:L", x: 0, y: 200 },
      { id: "mc", kind: "in", name: "MOUSE:CLK", x: 0, y: 300 },
      { id: "ox", kind: "print", x: 200, y: 0 },
      { id: "oy", kind: "print", x: 200, y: 100 },
      { id: "ol", kind: "print", x: 200, y: 200 },
      { id: "oc", kind: "print", x: 200, y: 300 },
    ],
    [
      { id: "c1", from: "mx", to: "ox" },
      { id: "c2", from: "my", to: "oy" },
      { id: "c3", from: "ml", to: "ol" },
      { id: "c4", from: "mc", to: "oc" },
    ],
  );
  const rtMO = new Runtime();
  rtMO.load(pMO);
  const r0 = rtMO.step().outs.map((v) => v.value);
  check("mouse defaults: X/Y = no-position sentinel, buttons/CLK = 0",
    JSON.stringify(r0) === JSON.stringify([-1, -1, 0, 0]), JSON.stringify(r0));
  rtMO.setMouse(10, 20); rtMO.pressMouse(0);
  const r1 = rtMO.step().outs.map((v) => v.value);
  check("mouse position + button level + click readable during execution",
    JSON.stringify(r1) === JSON.stringify([10, 20, 1, 1]), JSON.stringify(r1));
  rtMO.releaseMouse(0);
  const r2 = rtMO.step().outs.map((v) => v.value);
  check("release visible next tick (L=0); the click is consumed exactly once (CLK=0)",
    JSON.stringify(r2) === JSON.stringify([10, 20, 0, 0]), JSON.stringify(r2));
}

// -- the demos: paint (mouse brush) and kbd (key events on screen) --
{
  const paint = DEMOS.find((d) => d.id === "paint")!.program;
  const rtP = new Runtime();
  rtP.load(paint);
  rtP.step();
  check("paint ticks cleanly with no input", rtP.getSnapshot().last?.errs.length === 0);
  check("no input → nothing drawn", screenInk(rtP.getSnapshot().screen) === 0);
  rtP.setMouse(5, 8);
  rtP.step();
  check("hovering without the button draws nothing (w=h=0)", screenInk(rtP.getSnapshot().screen) === 0);
  rtP.pressMouse(0);
  rtP.step();
  check("button held → the brush paints one pixel at the mouse position",
    screenInk(rtP.getSnapshot().screen) === 1 && pxAt(rtP.getSnapshot().screen, 5, 8) === 11,
    `ink=${screenInk(rtP.getSnapshot().screen)} px=${pxAt(rtP.getSnapshot().screen, 5, 8)}`);
  rtP.releaseMouse(0); rtP.setMouse(20, 30);
  rtP.step();
  check("release stops painting; earlier pixels persist (no cls)",
    screenInk(rtP.getSnapshot().screen) === 1 && pxAt(rtP.getSnapshot().screen, 20, 30) === 0);

  const kbd = DEMOS.find((d) => d.id === "kbd")!.program;
  const rtK = new Runtime();
  rtK.load(kbd);
  rtK.step();
  check("kbd ticks cleanly with no events (blank screen)",
    rtK.getSnapshot().last?.errs.length === 0 && screenInk(rtK.getSnapshot().screen) === 0);
  rtK.setKey("G", true);
  rtK.step();
  const fbs = rtK.getSnapshot().screen;
  // glyph "G" row 0 = 0x0e = 0b01110 → pixels at glyph x=1,2,3 (screen 5,6,7)
  check("a key event draws the key name on screen (pen 12)",
    screenInk(fbs) === 18 && pxAt(fbs, 4, 28) === 0 && pxAt(fbs, 5, 28) === 12 &&
    pxAt(fbs, 6, 28) === 12 && pxAt(fbs, 7, 28) === 12 && pxAt(fbs, 8, 28) === 0,
    `ink=${screenInk(fbs)}`);
  rtK.step(); // G still held — no new edge
  check("no further events → cleared on the next tick", screenInk(rtK.getSnapshot().screen) === 0);

  // input state survives load() (live edits keep keyboard + mouse)
  const rtKeep = new Runtime();
  rtKeep.setKey("A", true); rtKeep.setMouse(7, 9);
  rtKeep.load(counterDemo.program);
  check("input state survives load (live edits keep the keyboard + mouse)",
    rtKeep.isKey("A") && rtKeep.getSnapshot().mouse.x === 7 && rtKeep.getSnapshot().mouse.y === 9);
}

// -- InputCapture: the DOM boundary and the TAB-FOCUS gate --
{
  check("clientToScreen maps canvas pixels to screen space",
    (() => { const p = clientToScreen({ left: 0, top: 0, width: 256, height: 256 }, 128, 64); return p !== null && p.x === 32 && p.y === 16; })());
  check("clientToScreen clamps to the screen",
    (() => { const p = clientToScreen({ left: 0, top: 0, width: 256, height: 256 }, -999, 9999); return p !== null && p.x === 0 && p.y === 63; })());
  check("clientToScreen returns null for a degenerate rect",
    clientToScreen({ left: 0, top: 0, width: 0, height: 0 }, 5, 5) === null);

  const rtC = new Runtime();
  const cap = new InputCapture(rtC);
  // disabled = the PROGRAM tab is showing: nothing may reach the machine
  cap.handleKeyDown({ code: "KeyA" });
  cap.handleKeyUp({ code: "KeyA" });
  cap.handleMouseMove({ clientX: 10, clientY: 10 });
  check("capture disabled (PROGRAM tab): keyboard stays with the host",
    rtC.getSnapshot().keys.length === 0 && !rtC.isKey("A"));

  // enabled = the COMPUTER tab is showing
  cap.setEnabled(true);
  let prevented = 0;
  cap.handleKeyDown({ code: "KeyA", preventDefault: () => { prevented++; } });
  check("capture enabled (COMPUTER tab): keydown reaches the VM and is consumed",
    rtC.isKey("A") && prevented === 1);
  cap.handleKeyUp({ code: "KeyA" });
  check("keyup releases the key", !rtC.isKey("A"));
  cap.handleKeyDown({ code: "Enter", ctrlKey: true, preventDefault: () => { prevented++; } });
  check("editor shortcut chords (ctrl/cmd/alt) are never machine input", !rtC.isKey("ENTER") && prevented === 1);
  cap.handleKeyDown({ code: "KeyB", target: { tagName: "INPUT" }, preventDefault: () => { prevented++; } });
  check("text fields keep their keys", !rtC.isKey("B") && prevented === 1);
  cap.handleKeyDown({ code: "MediaTrackNext", preventDefault: () => { prevented++; } });
  check("unmapped keys are ignored, not consumed", rtC.getSnapshot().keys.length === 0 && prevented === 1);

  // blur: focus lost mid-hold — the key must not stick
  cap.handleKeyDown({ code: "ArrowLeft" });
  check("arrow held before the blur", rtC.isKey("LEFT"));
  cap.handleBlur();
  check("window blur releases held keys (no stuck keys)", !rtC.isKey("LEFT"));

  // the mouse surface: a fake canvas carrying its own rect
  const fakeCanvas = {
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 128, height: 128 }),
    addEventListener: () => {},
    removeEventListener: () => {},
  };
  cap.bindCanvas(fakeCanvas as unknown as HTMLCanvasElement);
  cap.handleMouseMove({ clientX: 64, clientY: 32 });
  check("mousemove maps to screen coordinates through the canvas rect",
    rtC.getSnapshot().mouse.x === 32 && rtC.getSnapshot().mouse.y === 16 && rtC.getSnapshot().mouse.over);
  cap.handleMouseDown({ clientX: 10, clientY: 10, button: 2 });
  const sm = rtC.getSnapshot().mouse;
  check("mousedown sets the press position and holds the button",
    sm.x === 5 && sm.y === 5 && JSON.stringify(sm.buttons) === JSON.stringify([2]));
  cap.handleMouseUp({ button: 2 });
  check("mouseup (window-level, outside canvas included) releases the button",
    rtC.getSnapshot().mouse.buttons.length === 0);
  cap.handleLeave();
  check("mouseleave flags off-canvas but keeps the position",
    !rtC.getSnapshot().mouse.over && rtC.getSnapshot().mouse.x === 5);
  cap.handleEnter();
  check("mouseenter flags over again", rtC.getSnapshot().mouse.over);
  let menu = 0;
  cap.handleContextMenu({ preventDefault: () => { menu++; } });
  check("contextmenu is consumed (right-click belongs to the machine)", menu === 1);

  // tab focus: switching away disables and releases; typing stays with the host
  cap.handleKeyDown({ code: "ArrowUp" });
  check("UP held while the COMPUTER tab shows", rtC.isKey("UP"));
  cap.setEnabled(false); // switch to the PROGRAM tab
  check("switching to PROGRAM releases held keys", !rtC.isKey("UP"));
  cap.handleKeyDown({ code: "ArrowUp" });
  check("editor typing never becomes machine input while disabled", !rtC.isKey("UP"));
  cap.setEnabled(true); // back to the COMPUTER tab
  cap.handleKeyDown({ code: "KeyZ" });
  check("re-enabling resumes capture", rtC.isKey("Z"));
  cap.dispose();

  // a full click through the capture reads as CLK on the next tick
  const rtClk = new Runtime();
  const capClk = new InputCapture(rtClk);
  capClk.setEnabled(true);
  capClk.bindCanvas({
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 256, height: 256 }),
    addEventListener: () => {},
    removeEventListener: () => {},
  } as unknown as HTMLCanvasElement);
  capClk.handleMouseDown({ clientX: 128, clientY: 128, button: 0 });
  capClk.handleMouseUp({ button: 0 });
  rtClk.load(prog(
    [
      { id: "mc", kind: "in", name: "MOUSE:CLK", x: 0, y: 0 },
      { id: "o", kind: "print", x: 160, y: 0 },
    ],
    [{ id: "c0", from: "mc", to: "o" }],
  ));
  check("a full click through the capture reads as CLK=1 on the next tick", rtClk.step().outs[0].value === 1);
  check("the click is consumed exactly once", rtClk.step().outs[0].value === 0);
  capClk.dispose();
}

// ---------- 14. ISA v2 (§20): the `in` node, the unified state space ----------

// the isa.ts surface: every kind is classified (source or has declared
// ports), the op vocabularies cover the unions, and channels parse
{
  const kinds: NodeKind[] = ["value","operator","print","read","write","in","load","store","file","if","label","jump","jumpif","display","xy","gfx"];
  for (const k of kinds) {
    const n = { kind: k, id: "x", x: 0, y: 0 } as Node;
    check(`isa: kind "${k}" is a source or declares input ports`, isSource(n) || inputsOf(n).length > 0);
    check(`isa: kind "${k}" has a color (direct or the COLOR.op fallback)`, !!(((COLOR as Record<string, string>)[k]) ?? COLOR.op));
  }
  check("isa: OPERATORS covers the Operator union", OPERATORS.length === 8 && ["add","sub","multiply","divide","lt","gt","eq","neq"].every((o) => OPERATORS.includes(o as Operator)));
  check("isa: GFX_OPS covers the GfxOp union", GFX_OPS.length === 7);
  check("isa: FILE_OPS covers the FileOp union", FILE_OPS.length === 7);
  check("isa: parseChannel splits DEV:CHANNEL", JSON.stringify(parseChannel("key:right")) === JSON.stringify({dev:"KEY",ch:"RIGHT"}), JSON.stringify(parseChannel("key:right")));
  check("isa: parseChannel rejects a bare name", parseChannel("RIGHT") === null);
  check("isa: read/in/label/value are sources; write/store/print are sinks",
    isSource({kind:"value"} as Node) && isSource({kind:"read"} as Node) && isSource({kind:"in"} as Node) && isSource({kind:"label"} as Node) &&
    isSink({kind:"write"} as Node) && isSink({kind:"store"} as Node) && isSink({kind:"print"} as Node));
  check("isa: jumpif's B port is optional (absent B + false = halt)", !!inputsOf({kind:"jumpif"} as Node).find((p) => p.port === "B" && p.optional));
  check("isa: file write needs B, file read does not", inputsOf({kind:"file", op:"write"} as Node).length === 2 && inputsOf({kind:"file", op:"read"} as Node).length === 1);
}

// `in` channels: one node, every device — level, edge, position, clock
{
  const inOf = (name: string) => prog(
    [
      { id: "i", kind: "in", name, x: 0, y: 0 },
      { id: "o", kind: "print", x: 200, y: 0 },
    ],
    [{ id: "c", from: "i", to: "o" }],
  );
  const rtIn = new Runtime();
  const read = (name: string) => { rtIn.load(inOf(name)); return rtIn.step().outs[0]; };
  check("in: KEY level (held → 1, released → 0)", (rtIn.setKey("RIGHT", true), read("KEY:RIGHT").value === 1) && (rtIn.setKey("RIGHT", false), read("KEY:RIGHT").value === 0));
  rtIn.setKey("ENTER", true); rtIn.setKey("ENTER", false);
  check("in: KEYEV edge (pressed this tick → 1)", read("KEYEV:ENTER").value === 1);
  check("in: KEYEV edge consumed exactly once", read("KEYEV:ENTER").value === 0);
  rtIn.setKey("Q", true); rtIn.setKey("Q", false);
  const lastKey = read("KEYEV:LAST");
  check("in: KEYEV:LAST → the key's name (string)", lastKey.valueType === "string" && lastKey.value === "Q", fmtV(lastKey));
  check("in: unknown device reads 0 (lenient I/O)", read("GAMEPAD:A").value === 0);
  check("in: no DEV: prefix reads 0 (lenient I/O)", read("RIGHT").value === 0);
  rtIn.setMouse(12, 34, true);
  check("in: MOUSE:X / MOUSE:Y coordinates", read("MOUSE:X").value === 12 && read("MOUSE:Y").value === 34);
  rtIn.pressMouse(0);
  // one step drains the click edge: probe CLK before the L level (levels
  // persist, edges do not)
  check("in: MOUSE:CLK click edge", read("MOUSE:CLK").value === 1);
  check("in: MOUSE:L button level", read("MOUSE:L").value === 1);
  rtIn.releaseMouse(0);
  check("in: MOUSE:CLK consumed exactly once", read("MOUSE:CLK").value === 0);
  const rtT = new Runtime();
  rtT.load(inOf("TIME:TICKS"));
  rtT.step(); rtT.step(); rtT.step();
  check("in: TIME:TICKS counts executed ticks", rtT.step().outs[0].value === 3);
  const pure = evaluate(inOf("TIME:MS"));
  check("in: pure evaluate() on an unseeded channel — the source stays silent, the consumer reports (no crash)",
    pure.errs.length === 1 && (pure.errs[0].includes("waiting") || pure.errs[0].includes("no input")), pure.errs.join("|"));
}

// ONE state space: a string address names a variable, an int address a
// cell — read/write and load/store are two faces of the same memory
{
  const rtS = new Runtime();
  rtS.load(prog(
    [
      { id: "vg", kind: "value", x: 0, y: 0, value: sv("GOLD") },
      { id: "st", kind: "store", x: 200, y: 0 },
      { id: "v100", kind: "value", x: 0, y: 100, value: iv(100) },
      { id: "vl", kind: "load", x: 200, y: 200 },
      { id: "vg2", kind: "value", x: 0, y: 200, value: sv("GOLD") },
      { id: "o", kind: "print", x: 400, y: 200 },
    ],
    [
      { id: "c1", from: "vg", to: "st", port: "A" },
      { id: "c2", from: "v100", to: "st", port: "B" },
      { id: "c3", from: "vg2", to: "vl", port: "A" },
      { id: "c4", from: "vl", to: "o" },
    ],
  ));
  rtS.step(); // store GOLD=100; the same-tick load sees tick-start (0)
  check("state: string-addressed store lands in VARIABLES (not cells)", rtS.readVar("GOLD").value === 100 && rtS.getSnapshot().mem["100"] === undefined, `GOLD=${fmtV(rtS.readVar("GOLD"))}`);
  check("state: same-tick load of the store sees the tick-start value (0)", rtS.getSnapshot().last?.outs[0]?.value === 0, fmtV(rtS.getSnapshot().last?.outs[0]));
  rtS.step(); // now the load reads the committed GOLD
  check("state: load by string reads the variable", rtS.getSnapshot().last?.outs[0]?.value === 100, fmtV(rtS.getSnapshot().last?.outs[0]));
  check("state: read node and load(string) agree — one memory", (rtS.readVar("GOLD").value === rtS.getSnapshot().last?.outs[0]?.value));
  const wq = evaluate(prog(
    [
      { id: "vg", kind: "value", x: 0, y: 0, value: sv("GOLD") },
      { id: "vl", kind: "load", x: 200, y: 0 },
      { id: "o", kind: "print", x: 400, y: 0 },
    ],
    [{ id: "c1", from: "vg", to: "vl", port: "A" }, { id: "c2", from: "vl", to: "o" }],
  ), new Map<number | string, Value>([["GOLD", iv(77)]]));
  check("state: pure evaluate() resolves string addresses from the given view", wq.outs[0]?.value === 77, fmtV(wq.outs[0]));
  // write and store at the same string address hit the same cell
  const rtD = new Runtime();
  rtD.load(prog(
    [
      { id: "vw", kind: "value", x: 0, y: 0, value: sv("X") },
      { id: "w", kind: "write", name: "X", x: 200, y: 0 },
      { id: "v9", kind: "value", x: 0, y: 100, value: iv(9) },
      { id: "st", kind: "store", x: 200, y: 100 },
    ],
    [
      { id: "c1", from: "v9", to: "w" },
      { id: "c2", from: "vw", to: "st", port: "A" },
      { id: "c3", from: "v9", to: "st", port: "B" },
    ],
  ));
  rtD.step();
  check("state: write and store at the same string address — both commit (store last wins)", rtD.readVar("X").value === 9, `X=${fmtV(rtD.readVar("X"))}`);
}

// §20 new demos as regression tests: the array walk and the bank
{
  const arr = new Runtime();
  arr.load(DEMOS.find((d) => d.id === "array")!.program);
  let arrErrs = 0;
  for (let t = 0; t < 13; t++) { const r = arr.step(); arrErrs += r.errs.length; }
  const sa = arr.getSnapshot();
  check("demo array: sum of mem[0..4] via computed addresses = 150, halts clean", sa.vars.sum?.value === 150 && sa.vars.i?.value === 5 && sa.pc === null && arrErrs === 0 && sa.displays.SUM?.value === 150, `sum=${fmtV(sa.vars.sum)} i=${fmtV(sa.vars.i)} pc=${sa.pc} errs=${arrErrs} SUM=${fmtV(sa.displays.SUM)}`);
  arr.reset();
  arr.step();
  check("demo array: RESET re-enters INIT (the fill re-runs)", arr.getSnapshot().pc === "LOOP" && arr.readMem(0).value === 10);
  const bank = new Runtime();
  bank.load(DEMOS.find((d) => d.id === "bank")!.program);
  for (let t = 0; t < 5; t++) bank.step();
  const sb = bank.getSnapshot();
  check("demo bank: GOLD compounds 1/tick through string addresses", sb.vars.GOLD?.value === 5, `GOLD=${fmtV(sb.vars.GOLD)}`);
  check("demo bank: read, load(name), load(computed name) all agree", sb.displays.GOLD?.value === 4 && sb.displays.READ?.value === 4 && sb.displays.DYN?.value === 4,
    `load=${fmtV(sb.displays.GOLD)} read=${fmtV(sb.displays.READ)} dyn=${fmtV(sb.displays.DYN)}`);
  check("demo bank: no errors", (bank.step().errs.length === 0));
}

// the error vocabulary is generated from the port table — formats kept
{
  const w1 = waitingFor({ kind: "file", op: "read" } as Node, {});
  check("isa: FREAD waiting message matches the legacy format", w1 === "ERROR: FREAD - waiting for 1 input", w1);
  const w2 = waitingFor({ kind: "if" } as Node, {});
  check("isa: IF waiting message", w2 === "ERROR: IF - waiting for 3 inputs", w2);
  const w3 = waitingFor({ kind: "jump" } as Node, {});
  check("isa: JUMP waiting message keeps the detail suffix", w3 === "ERROR: JUMP - waiting for 2 inputs (activation, target)", w3);
  const n1 = noInput({ kind: "print" } as Node);
  check("isa: PRINT no-input message (normalized spacing)", n1 === "ERROR: PRINT - no input", n1);
}

// ---------- summary ----------
console.log(`\n========== SMOKE TEST: ${pass} passed, ${fail} failed ==========`);
if (failures.length) { console.log("Failures:"); failures.forEach((f) => console.log("  - " + f)); }
process.exit(fail === 0 ? 0 : 1);
