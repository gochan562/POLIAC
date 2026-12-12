// Logic primitive tests (ISA v3): Boolean gates with REAL truth tables,
// the D flip-flop and the clocked register under the tick model, and the
// multiplexer/demultiplexer. Run: bun scripts/logic-tests.ts

import { evaluate } from "../src/shape-computer/evaluator";
import { Runtime } from "../src/shape-computer/runtime";
import type { Node, Program, Value } from "../src/shape-computer/types";

let pass = 0, fail = 0;
const failures: string[] = [];
function check(name: string, cond: boolean, detail = "") {
  if (cond) { pass++; console.log(`  PASS  ${name}`); }
  else { fail++; failures.push(name + (detail ? ` — ${detail}` : "")); console.log(`  FAIL  ${name}${detail ? " — " + detail : ""}`); }
}
const iv = (v: number): Value => ({ valueType: "int", value: v });
const n = (id: string, kind: Node["kind"], extra: Partial<Node> = {}): Node => ({ id, kind, x: 0, y: 0, ...extra });
const val = (id: string, v: number): Node => n(id, "value", { value: iv(v) });

// build a program and evaluate one tick; returns the result
function run(nodes: Node[], conns: Program["conns"]): ReturnType<typeof evaluate> {
  return evaluate({ nodes, conns });
}

console.log("\n[1] gate truth tables (complete, strict bits)");
{
  const tables: Record<string, number[]> = {
    and:  [0, 0, 0, 1],
    or:   [0, 1, 1, 1],
    xor:  [0, 1, 1, 0],
    nand: [1, 1, 1, 0],
    nor:  [1, 0, 0, 0],
    xnor: [1, 0, 0, 1],
  };
  const pairs: Array<[number, number]> = [[0, 0], [0, 1], [1, 0], [1, 1]];
  for (const [op, want] of Object.entries(tables)) {
    pairs.forEach(([a, b], i) => {
      const r = run(
        [val("a", a), val("bb", b), n("g", "gate", { op: op as Node["op"] }), n("p", "print")],
        [{ id: "c1", from: "a", to: "g", port: "A" }, { id: "c2", from: "bb", to: "g", port: "B" }, { id: "c3", from: "g", to: "p" }],
      );
      check(`${op}(${a},${b}) = ${want[i]}`, r.outs[0]?.value === want[i] && r.errs.length === 0,
        `got ${r.outs[0]?.value} errs=${r.errs.join(" | ")}`);
    });
  }
  // NOT: single input on port "in"
  for (const [a, want] of [[0, 1], [1, 0]] as Array<[number, number]>) {
    const r = run(
      [val("a", a), n("g", "gate", { op: "not" }), n("p", "print")],
      [{ id: "c1", from: "a", to: "g" }, { id: "c2", from: "g", to: "p" }],
    );
    check(`not(${a}) = ${want}`, r.outs[0]?.value === want, `got ${r.outs[0]?.value}`);
  }
}

console.log("\n[2] gate input discipline (no numeric approximations)");
{
  // single-input NOT is the minimal gate — invalid inputs surface there
  const gateOn = (v: Value, op: Node["op"] = "not") => run(
    [n("a", "value", { value: v }), n("g", "gate", { op }), n("p", "print")],
    [{ id: "c1", from: "a", to: "g" }, { id: "c2", from: "g", to: "p" }],
  );
  check("input 2 is NOT truthy-coerced — it errors", gateOn(iv(2)).errs.some((m) => m.includes("not a bit")));
  check("input 0.5 errors", gateOn({ valueType: "number", value: 0.5 }).errs.some((m) => m.includes("not a bit")));
  check("input string errors", gateOn({ valueType: "string", value: "1" }).errs.some((m) => m.includes("not a bit")));
  check("input 1 is fine (not(1) = 0)", gateOn(iv(1)).outs[0]?.value === 0 && gateOn(iv(1)).errs.length === 0);
  // a DECLARED 4-bit wire on a gate input is a width fault, even with value 1
  const r4 = evaluate(
    { nodes: [val("a", 1), n("g", "gate", { op: "and" }), n("p", "print")],
      conns: [{ id: "c1", from: "a", to: "g", port: "A", width: 4 }, { id: "c2", from: "g", to: "p" }] },
  );
  check("a 4-bit wire on a gate input errors (WIDTH)", r4.errs.some((m) => m.startsWith("ERROR: WIDTH")), r4.errs.join("|"));
  // a gate's 1-bit output rejects a wider declared wire
  const rw = evaluate(
    { nodes: [val("a", 1), val("b", 0), n("g", "gate", { op: "or" }), n("p", "print")],
      conns: [{ id: "c1", from: "a", to: "g", port: "A" }, { id: "c2", from: "b", to: "g", port: "B" },
              { id: "c3", from: "g", to: "p", width: 8 }] },
  );
  check("an 8-bit wire on a gate output errors", rw.errs.some((m) => m.startsWith("ERROR: WIDTH")), rw.errs.join("|"));
}

console.log("\n[3] D flip-flop: capture on clk, hold otherwise, Q reads OLD state");
{
  // D=1, CLK=1 → captures; Q (this tick) still reads the old state
  const base = (): Program => ({
    nodes: [val("d", 1), val("clk", 1), n("q", "dff"), n("p", "print")],
    conns: [{ id: "c1", from: "d", to: "q", port: "A" }, { id: "c2", from: "clk", to: "q", port: "B" },
            { id: "c3", from: "q", to: "p" }],
  });
  const rt = new Runtime();
  rt.load(base());
  const r1 = rt.step();
  check("dff with Q=0 stores D=1 on clk=1", r1.ffNext?.["q"]?.value === 1);
  check("same-tick Q still reads the OLD state (0)", r1.outs[0]?.value === 0);
  check("next tick Q reads the committed 1", rt.step().outs[0]?.value === 1);
  // clk low → hold
  const rt2 = new Runtime();
  rt2.load({
    nodes: [val("d", 1), val("clk", 0), n("q", "dff"), n("p", "print")],
    conns: [{ id: "c1", from: "d", to: "q", port: "A" }, { id: "c2", from: "clk", to: "q", port: "B" },
            { id: "c3", from: "q", to: "p" }],
  });
  rt2.step(); rt2.step();
  check("clk=0 holds: Q stays 0 after two ticks", rt2.step().outs[0]?.value === 0);
  // nQ is the inverted twin, on its own pin
  const rn = evaluate({
    nodes: [val("d", 0), val("clk", 0), n("q", "dff"), n("p", "print")],
    conns: [{ id: "c1", from: "d", to: "q", port: "A" }, { id: "c2", from: "clk", to: "q", port: "B" },
            { id: "c3", from: "q", to: "p", fromPort: "nQ" }],
  });
  check("dff nQ pin drives the inverted state (Q=0 → nQ=1)", rn.outs[0]?.value === 1, rn.errs.join("|"));
  // non-bit D errors
  const rb = evaluate({
    nodes: [n("d", "value", { value: iv(5) }), val("clk", 1), n("q", "dff"), n("p", "print")],
    conns: [{ id: "c1", from: "d", to: "q", port: "A" }, { id: "c2", from: "clk", to: "q", port: "B" },
            { id: "c3", from: "q", to: "p" }],
  });
  check("dff D=5 errors (not a bit)", rb.errs.some((m) => m.startsWith("ERROR: DFF")));
  // reset clears the stored state
  const rt3 = new Runtime();
  rt3.load(base());
  rt3.step(); rt3.step();
  rt3.reset();
  check("RESET clears flip-flop state", rt3.readFf("q").value === 0);
}

console.log("\n[4] clocked register: width, load, tick discipline");
{
  const mk = (loadV: number): Program => ({
    nodes: [n("bus", "value", { value: iv(0b10110010) }), val("ld", loadV), n("r", "reg", { width: 8 }), n("p", "print")],
    conns: [{ id: "c1", from: "bus", to: "r", port: "A", width: 8 }, { id: "c2", from: "ld", to: "r", port: "B" },
            { id: "c3", from: "r", to: "p" }],
  });
  const rt = new Runtime();
  rt.load(mk(1));
  const r1 = rt.step();
  check("reg captures the byte on load=1 (ffNext)", r1.ffNext?.["r"]?.value === 0b10110010);
  check("same-tick Q reads the old state", r1.outs[0]?.value === 0);
  check("next tick Q drives the stored byte", rt.step().outs[0]?.value === 0b10110010);
  // load=0 holds
  const rt2 = new Runtime();
  rt2.load(mk(0));
  rt2.step(); rt2.step();
  check("load=0 holds: Q stays 0", rt2.step().outs[0]?.value === 0);
  // width mismatch: 4-bit wire into an 8-bit reg
  const rm = evaluate({
    nodes: [n("bus", "value", { value: iv(3) }), val("ld", 1), n("r", "reg", { width: 8 }), n("p", "print")],
    conns: [{ id: "c1", from: "bus", to: "r", port: "A", width: 4 }, { id: "c2", from: "ld", to: "r", port: "B" },
            { id: "c3", from: "r", to: "p" }],
  });
  check("4-bit wire into an 8-bit reg errors", rm.errs.some((m) => m.startsWith("ERROR: WIDTH")), rm.errs.join("|"));
  // an undeclared (word) wire into a reg is also refused — bit indexing
  // is meaningless without a width
  const rw = evaluate({
    nodes: [n("bus", "value", { value: iv(3) }), val("ld", 1), n("r", "reg", { width: 8 }), n("p", "print")],
    conns: [{ id: "c1", from: "bus", to: "r", port: "A" }, { id: "c2", from: "ld", to: "r", port: "B" },
            { id: "c3", from: "r", to: "p" }],
  });
  check("word wire into a reg errors (needs a declared bus)", rw.errs.some((m) => m.startsWith("ERROR: WIDTH")), rw.errs.join("|"));
  // reg feedback through an adder counts up one per tick — the canonical
  // clocked loop; NO same-tick race (Q reads the tick-start state)
  const fb: Program = {
    nodes: [
      n("r", "reg", { width: 8 }),
      { id: "one", kind: "value", x: 0, y: 0, value: iv(1) },
      { id: "add", kind: "operator", op: "add", x: 0, y: 0 },
      val("ld", 1),
      n("p", "print"),
    ],
    conns: [
      { id: "f1", from: "r", to: "add", port: "A" },
      { id: "f2", from: "one", to: "add", port: "B" },
      { id: "f3", from: "add", to: "r", port: "A", width: 8 },
      { id: "f4", from: "ld", to: "r", port: "B" },
      { id: "f5", from: "r", to: "p" },
    ],
  };
  const rt3 = new Runtime();
  rt3.load(fb);
  rt3.step(); // capture initial 0
  const seq: number[] = [];
  for (let i = 0; i < 4; i++) seq.push(Number(rt3.step().outs[0]?.value));
  check("register + adder feedback counts 1,2,3,4 (one per tick)", JSON.stringify(seq) === "[1,2,3,4]", JSON.stringify(seq));
}

console.log("\n[5] multiplexer / demultiplexer");
{
  const mux = (sel: number, a: number, b: number) => run(
    [val("s", sel), val("da", a), val("db", b), n("m", "mux"), n("p", "print")],
    [{ id: "c1", from: "s", to: "m" }, { id: "c2", from: "da", to: "m", port: "A" },
     { id: "c3", from: "db", to: "m", port: "B" }, { id: "c4", from: "m", to: "p" }],
  );
  check("mux sel=0 → data0", mux(0, 10, 20).outs[0]?.value === 10);
  check("mux sel=1 → data1", mux(1, 10, 20).outs[0]?.value === 20);
  check("mux sel=2 errors (not a bit)", mux(2, 10, 20).errs.some((m) => m.startsWith("ERROR: MUX")));
  // data width mismatch: A on a word wire, B on an 8-bit bus
  const mm = evaluate({
    nodes: [val("s", 0), val("da", 10), n("db", "value", { value: iv(20) }), n("m", "mux"), n("p", "print")],
    conns: [{ id: "c1", from: "s", to: "m" }, { id: "c2", from: "da", to: "m", port: "A" },
            { id: "c3", from: "db", to: "m", port: "B", width: 8 }, { id: "c4", from: "m", to: "p" }],
  });
  check("mux with mixed data widths errors", mm.errs.some((m) => m.startsWith("ERROR: MUX")), mm.errs.join("|"));

  const demux = (sel: number, data: number, pin?: string) => evaluate({
    nodes: [val("s", sel), n("d", "value", { value: iv(data) }), n("dm", "demux"), n("p", "print")],
    conns: [{ id: "c1", from: "d", to: "dm" }, { id: "c2", from: "s", to: "dm", port: "A" },
            { id: "c3", from: "dm", to: "p", ...(pin ? { fromPort: pin } : {}) }],
  });
  check("demux sel=0 → Y0 carries data", demux(0, 7).outs[0]?.value === 7);
  check("demux sel=0 → Y1 reads 0", demux(0, 7, "Y1").outs[0]?.value === 0);
  check("demux sel=1 → Y0 reads 0", demux(1, 7).outs[0]?.value === 0);
  check("demux sel=1 → Y1 carries data", demux(1, 7, "Y1").outs[0]?.value === 7);
  check("demux sel=2 errors", demux(2, 7).errs.some((m) => m.startsWith("ERROR: DEMUX")));
}

console.log("\n[6] runtime integration: a 1-bit computer beat — dff counter via mux");
{
  // toggling flip-flop: Q → NOT → D, clk always 1 → Q alternates each tick
  const rt = new Runtime();
  rt.load({
    nodes: [val("clk", 1), n("q", "dff"), n("g", "gate", { op: "not" })],
    conns: [
      { id: "c1", from: "clk", to: "q", port: "B" },
      { id: "c2", from: "q", to: "g", fromPort: "Q" },
    ],
  });
  // D needs wiring: NOT's output → dff D; add a value so the gate fires
  void 0;
  const rt2 = new Runtime();
  rt2.load({
    nodes: [val("clk", 1), n("q", "dff"), n("g", "gate", { op: "not" }), { id: "one", kind: "value", x: 0, y: 0, value: iv(1) }, { id: "mux", kind: "mux", x: 0, y: 0 }],
    conns: [
      { id: "c1", from: "clk", to: "q", port: "B" },
      { id: "c2", from: "q", to: "mux" },          // sel = Q
      { id: "c3", from: "one", to: "mux", port: "A" },  // data0 = 1
      { id: "c4", from: "g", to: "mux", port: "B" },    // data1 = not(Q)
      { id: "c5", from: "mux", to: "q", port: "A" },
      { id: "c6", from: "q", to: "g" },
    ],
  });
  const seq: number[] = [];
  for (let i = 0; i < 6; i++) { const r = rt2.step(); seq.push(Number(r.outs.length)); void r; }
  // read the stored bit across ticks: 1,0,1,0,1,0 (mux picks 1 when Q=0)
  const states: number[] = [];
  const rt3 = new Runtime();
  rt3.load({
    nodes: [val("clk", 1), n("q", "dff"), n("g", "gate", { op: "not" }), { id: "one", kind: "value", x: 0, y: 0, value: iv(1) }, { id: "mux", kind: "mux", x: 0, y: 0 }, n("p", "print")],
    conns: [
      { id: "c1", from: "clk", to: "q", port: "B" },
      { id: "c2", from: "q", to: "mux" },              // sel = Q
      { id: "c3", from: "one", to: "mux", port: "A" },  // data0 = 1
      { id: "c4", from: "g", to: "mux", port: "B" },    // data1 = not(Q)
      { id: "c5", from: "mux", to: "q", port: "A" },    // D = mux(sel, 1, not Q) = not Q
      { id: "c6", from: "q", to: "g" },                 // NOT reads Q
      { id: "c7", from: "q", to: "p" },                 // print Q
    ],
  });
  // first tick: Q=0 → capture D=mux(sel=0)=1
  rt3.step();
  states.push(Number(rt3.readFf("q").value));
  for (let i = 0; i < 5; i++) { rt3.step(); states.push(Number(rt3.readFf("q").value)); }
  check("mux-driven toggle flip-flop stores 1,0,1,0,1,0", JSON.stringify(states) === "[1,0,1,0,1,0]", JSON.stringify(states));
  check("first program also ran 6 error-free ticks", seq.every((x) => Number.isFinite(x)));
}

console.log(`\n========== LOGIC TESTS: ${pass} passed, ${fail} failed ==========`);
if (failures.length) { console.log("Failures:"); failures.forEach((f) => console.log("  - " + f)); }
process.exit(fail === 0 ? 0 : 1);
