// Hierarchy tests (ISA v3): encapsulation, expansion, multiple instances,
// independent instance state, nested chips, recursion guards, and the two
// library demos' actual behavior. Run: bun scripts/component-tests.ts

import { evaluate } from "../src/shape-computer/evaluator";
import { expandProgram } from "../src/shape-computer/graph";
import { encapsulate } from "../src/shape-computer/components";
import { Runtime } from "../src/shape-computer/runtime";
import { decode, encode } from "../src/shape-computer/scs";
import { RIPPLE8, BANK4 } from "../src/shape-computer/hardware-demos";
import type { Connection, Node, Program } from "../src/shape-computer/types";

let pass = 0, fail = 0;
const failures: string[] = [];
function check(name: string, cond: boolean, detail = "") {
  if (cond) { pass++; console.log(`  PASS  ${name}`); }
  else { fail++; failures.push(name + (detail ? ` — ${detail}` : "")); console.log(`  FAIL  ${name}${detail ? " — " + detail : ""}`); }
}
const iv = (v: number) => ({ valueType: "int" as const, value: v });
const n = (id: string, kind: Node["kind"], extra: Partial<Node> = {}): Node => ({ id, kind, x: 0, y: 0, ...extra });
const val = (id: string, v: number): Node => n(id, "value", { value: iv(v) });
const META = { title: "T", desc: "", created: 1 };

// a tiny chip: pin A → NOT → pin Y
const notChip = () => ({
  id: "notchip", name: "NOT1",
  nodes: [
    n("a", "pin", { dir: "in", name: "A" }),
    n("y", "pin", { dir: "out", name: "Y" }),
    n("g", "gate", { op: "not" }),
  ],
  conns: [
    { id: "i1", from: "a", to: "g" },
    { id: "i2", from: "g", to: "y", port: "in" },
  ],
});

console.log("\n[1] expansion: pins carry values across the boundary");
{
  const p: Program = {
    nodes: [val("v", 1), n("inst", "comp", { ref: "notchip" }), n("p", "print")],
    conns: [
      { id: "c1", from: "v", to: "inst", port: "A" },
      { id: "c2", from: "inst", to: "p", fromPort: "Y" },
    ],
    components: [notChip()],
  };
  const e = expandProgram(p);
  check("expansion produces no error", e.error === null, JSON.stringify(e.error));
  check("the pin legs survive as real nodes", e.program.nodes.some((x) => x.id === "inst§a") && e.program.nodes.some((x) => x.id === "inst§y"));
  const r = evaluate(p);
  check("NOT chip inverts its input (1 → 0)", r.outs[0]?.value === 0 && r.errs.length === 0, r.errs.join("|"));
}

console.log("\n[2] multiple instances of one definition");
{
  const p: Program = {
    nodes: [val("v", 0), n("i1", "comp", { ref: "notchip" }), n("i2", "comp", { ref: "notchip" }), n("p", "print")],
    conns: [
      { id: "c1", from: "v", to: "i1", port: "A" },
      { id: "c2", from: "i1", to: "i2", fromPort: "Y", port: "A" },
      { id: "c3", from: "i2", to: "p", fromPort: "Y" },
    ],
    components: [notChip()],
  };
  const r = evaluate(p);
  check("NOT → NOT restores the original bit (0 → 0)", r.outs[0]?.value === 0 && r.errs.length === 0, r.errs.join("|"));
  const e = expandProgram(p);
  const ids = new Set(e.program.conns.map((c) => c.id));
  check("expanded wire ids are unique per instance", ids.size === e.program.conns.length);
}

console.log("\n[3] encapsulation: selection → definition + instance, behavior preserved");
{
  // original: 1 → AND(1,1) → print
  const original: Program = {
    nodes: [val("a", 1), val("b", 1), n("g", "gate", { op: "and" }), n("p", "print")],
    conns: [
      { id: "c1", from: "a", to: "g", port: "A" },
      { id: "c2", from: "b", to: "g", port: "B" },
      { id: "c3", from: "g", to: "p" },
    ],
  };
  const before = evaluate(original).outs[0]?.value;
  const r = encapsulate(original, new Set(["g"]), "AND2");
  check("encapsulate succeeds", !("error" in r), JSON.stringify(r));
  if (!("error" in r)) {
    const after = evaluate(r.program).outs[0]?.value;
    check("encapsulation preserves the result (1 AND 1 = 1)", after === before && after === 1, `before=${before} after=${after}`);
    check("the selection became one instance", r.program.nodes.some((x) => x.kind === "comp"));
    check("the definition has exactly two input legs and one output leg",
      r.def.nodes.filter((x) => x.kind === "pin" && x.dir === "in").length === 2 &&
      r.def.nodes.filter((x) => x.kind === "pin" && x.dir === "out").length === 1);
    check("no instance shares the original gate's id space", !r.program.nodes.some((x) => x.id === "g"));
    // a second placement of the same chip also works
    const p2: Program = {
      nodes: [...r.program.nodes, n("i2", "comp", { ref: r.def.id })],
      conns: [...r.program.conns,
        { id: "d1", from: "a", to: "i2", port: "IN1" },
        { id: "d2", from: "b", to: "i2", port: "IN2" }],
      components: r.program.components,
    };
    check("the chip can be instantiated a second time", evaluate(p2).errs.length === 0, evaluate(p2).errs.join("|"));
  }
  // control flow may not be encapsulated
  const cf: Program = {
    nodes: [n("l", "label", { name: "S" }), n("j", "jump")],
    conns: [],
  };
  const rcf = encapsulate(cf, new Set(["l"]), "BAD");
  check("labels cannot be encapsulated (control flow stays top-level)", "error" in rcf);
}

console.log("\n[4] nested chips + recursion guards");
{
  // outer chip contains an instance of notChip
  const outer = {
    id: "outer", name: "NOTNOT",
    nodes: [
      n("a", "pin", { dir: "in", name: "A" }),
      n("y", "pin", { dir: "out", name: "Y" }),
      n("i1", "comp", { ref: "notchip" }),
      n("i2", "comp", { ref: "notchip" }),
    ],
    conns: [
      { id: "o1", from: "a", to: "i1", port: "A" },
      { id: "o2", from: "i1", to: "i2", fromPort: "Y", port: "A" },
      { id: "o3", from: "i2", to: "y", fromPort: "Y", port: "in" },
    ],
  };
  const p: Program = {
    nodes: [val("v", 0), n("inst", "comp", { ref: "outer" }), n("p", "print")],
    conns: [
      { id: "c1", from: "v", to: "inst", port: "A" },
      { id: "c2", from: "inst", to: "p", fromPort: "Y" },
    ],
    components: [notChip(), outer],
  };
  const r = evaluate(p);
  check("nested NOT → NOT through a chip of chips (0 → 0)", r.outs[0]?.value === 0 && r.errs.length === 0, r.errs.join("|"));
  // the whole hierarchy survives a .pol round trip: definitions, nested
  // references, inner pins and wires
  const back = decode(encode(p, META));
  check("nested chip definitions serialize and reopen",
    (back.program.components?.length ?? 0) === 2 &&
    evaluate(back.program).outs[0]?.value === 0 &&
    evaluate(back.program).errs.length === 0,
    JSON.stringify(back.program.components?.map((d) => d.name)));
  // recursive definition: a chip containing itself
  const rec: Program = {
    nodes: [n("inst", "comp", { ref: "self" })],
    conns: [],
    components: [{ id: "self", name: "SELF", nodes: [n("i", "comp", { ref: "self" })], conns: [] }],
  };
  check("a self-referential chip is an error, not a hang",
    evaluate(rec).errs.some((m) => m.includes("recursive definition")));
  // unknown ref
  const bad: Program = { nodes: [n("inst", "comp", { ref: "ghost" })], conns: [] };
  check("an unknown component ref errors", evaluate(bad).errs.some((m) => m.includes("unknown component")));
}

console.log("\n[5] independent instance state (two REG4 chips never share a DFF)");
{
  // two instances of the same DFF chip, one clocked, one not
  const dffChip = {
    id: "dffchip", name: "BIT",
    nodes: [
      n("d", "pin", { dir: "in", name: "D" }),
      n("l", "pin", { dir: "in", name: "CLK" }),
      n("q", "pin", { dir: "out", name: "Q" }),
      n("f", "dff"),
    ],
    conns: [
      { id: "a", from: "d", to: "f", port: "A" },
      { id: "b", from: "l", to: "f", port: "B" },
      { id: "c", from: "f", to: "q", port: "in", fromPort: "Q" },
    ],
  };
  const rt = new Runtime();
  rt.load({
    nodes: [val("d1", 1), val("l1", 1), val("l0", 0), n("i1", "comp", { ref: "dffchip" }), n("i2", "comp", { ref: "dffchip" })],
    conns: [
      { id: "c1", from: "d1", to: "i1", port: "D" },
      { id: "c2", from: "l1", to: "i1", port: "CLK" },
      { id: "c3", from: "d1", to: "i2", port: "D" },
      { id: "c4", from: "l0", to: "i2", port: "CLK" },
    ],
    components: [dffChip],
  });
  rt.step(); rt.step();
  check("clocked instance stores 1", rt.readFf("i1§f").value === 1, JSON.stringify(rt.getSnapshot().ffs));
  check("unclocked instance of the SAME chip stays 0 (no shared state)", rt.readFf("i2§f").value === 0);
}

console.log("\n[6] RIPPLE8 (the library's 8-bit ripple adder)");
{
  const rt = new Runtime();
  rt.load(RIPPLE8.program);
  rt.step();
  const r = rt.step();
  check("RIPPLE8 evaluates with no errors", r.errs.length === 0, r.errs.slice(0, 3).join("|"));
  check("178 + 63 = 241 on the registered output", r.outs.some((o) => o.value === 241), JSON.stringify(r.outs.map((o) => o.value)));
  check("carry out is 0", r.outs.some((o) => o.value === 0));
  check("eight instances of FULLADD expanded",
    expandProgram(RIPPLE8.program).program.nodes.filter((x) => x.id.startsWith("fa") && x.kind === "gate").length === 8 * 5);
  const bytes = encode(RIPPLE8.program, META);
  const back = decode(bytes);
  check("RIPPLE8 serializes and evaluates identically after reopening",
    evaluate(back.program).errs.length === evaluate(RIPPLE8.program).errs.length);
}

console.log("\n[7] BANK4 (the library's 4×4-bit register file)");
{
  const rt = new Runtime();
  rt.load(BANK4.program);
  rt.step(); rt.step();
  check("BANK4 evaluates with no errors", rt.getSnapshot().last?.errs.length === 0,
    (rt.getSnapshot().last?.errs ?? []).slice(0, 3).join("|"));
  check("write address 0 → R0 holds 9 (read mux on the same address)", rt.step().outs[0]?.value === 9);
  // flip the address to 1 with write enable LOW: nothing may be written,
  // and the read mux must show R1, which is empty
  const p: Program = {
    ...BANK4.program,
    nodes: BANK4.program.nodes.map((x): Node =>
      x.id === "a0" ? { ...x, value: iv(1) } : x.id === "we" ? { ...x, value: iv(0) } : x),
  };
  const rt2 = new Runtime();
  rt2.load(p);
  rt2.step(); rt2.step();
  check("address 1 with we=0 reads R1 = 0 (no accidental write)", rt2.step().outs[0]?.value === 0);
  // now write 12 into R1 at address 1 (write enable high again) and read it back
  const p2: Program = {
    ...p,
    nodes: p.nodes.map((x): Node =>
      x.id === "data" ? { ...x, value: iv(12) } : x.id === "we" ? { ...x, value: iv(1) } : x),
  };
  const rt3 = new Runtime();
  rt3.load(p2);
  rt3.step(); rt3.step();
  check("write address 1 → R1 holds 12", rt3.step().outs[0]?.value === 12);
  const rt4 = new Runtime();
  rt4.load(BANK4.program);
  rt4.step(); rt4.step();
  check("a fresh runtime with the same program is independent (R0 = 9 again)", rt4.step().outs[0]?.value === 9);
}

console.log("\n[8] a bus crosses a chip boundary through its pin legs");
{
  // PASS8: IN pin → OUT pin, no logic. The value is a bus on both wires.
  const passChip = {
    id: "pass8", name: "PASS8",
    nodes: [
      n("a", "pin", { dir: "in", name: "A" }),
      n("y", "pin", { dir: "out", name: "Y" }),
    ],
    conns: [{ id: "i", from: "a", to: "y", port: "in", width: 8 }],
  };
  const p: Program = {
    nodes: [val("v", 200), n("inst", "comp", { ref: "pass8" }), n("p", "print")],
    conns: [
      { id: "c1", from: "v", to: "inst", port: "A", width: 8 },
      { id: "c2", from: "inst", to: "p", fromPort: "Y", width: 8 },
    ],
    components: [passChip],
  };
  const r = evaluate(p);
  check("an 8-bit bus flows through a chip's input and output legs",
    r.outs[0]?.value === 200 && r.errs.length === 0, r.errs.join("|"));
  // and the width discipline still applies across the boundary
  const bad: Program = {
    ...p,
    conns: [
      { id: "c1", from: "v", to: "inst", port: "A", width: 8 },
      { id: "c2", from: "inst", to: "p", fromPort: "Y", width: 4 },
    ],
  };
  check("a width mismatch at a chip leg is refused",
    evaluate(bad).errs.some((m) => m.startsWith("ERROR: BUS")));
}

console.log("\n[9] the runtime collapses chip-internal events onto the instance");
{
  const rt = new Runtime();
  rt.load({
    nodes: [val("v", 1), n("inst", "comp", { ref: "notchip" }), n("p", "print")],
    conns: [
      { id: "c1", from: "v", to: "inst", port: "A" },
      { id: "c2", from: "inst", to: "p", fromPort: "Y" },
    ],
    components: [notChip()],
  });
  const r = rt.step();
  const ids = r.evs.flatMap((e) => ("id" in e && e.id ? [e.id] : []));
  const produceIds = r.evs.flatMap((e) => e.type === "produce" ? [e.id] : []);
  check("only the canonical chip-output boundary id survives compaction",
    ids.filter((id) => id.includes("§")).every((id) => id === "inst§y"), ids.join(","));
  check("the chip instance itself is highlighted", ids.includes("inst"));
  check("the produce log keeps both the canonical boundary and instance alias",
    produceIds.includes("inst§y") && produceIds.includes("inst"), produceIds.join(","));
  check("the collapsed tick still produces the right output", r.outs[0]?.value === 0 && r.errs.length === 0);
}

console.log(`\n========== COMPONENT TESTS: ${pass} passed, ${fail} failed ==========`);
if (failures.length) { console.log("Failures:"); failures.forEach((f) => console.log("  - " + f)); }
process.exit(fail === 0 ? 0 : 1);
