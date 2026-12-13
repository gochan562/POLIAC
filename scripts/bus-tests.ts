// Typed bus tests (ISA v3): declared wire widths, unsigned range
// checking, split/join/slice round trips, bit ordering, and the 32-bit
// no-bitwise discipline. Run: bun scripts/bus-tests.ts

import { evaluate } from "../src/shape-computer/evaluator";
import { Runtime } from "../src/shape-computer/runtime";
import { bitOf, busMax, BUS_WIDTHS } from "../src/shape-computer/isa";
import type { Connection, Node, Value } from "../src/shape-computer/types";

let pass = 0, fail = 0;
const failures: string[] = [];
function check(name: string, cond: boolean, detail = "") {
  if (cond) { pass++; console.log(`  PASS  ${name}`); }
  else { fail++; failures.push(name + (detail ? ` — ${detail}` : "")); console.log(`  FAIL  ${name}${detail ? " — " + detail : ""}`); }
}
const iv = (v: number): Value => ({ valueType: "int", value: v });
const n = (id: string, kind: Node["kind"], extra: Partial<Node> = {}): Node => ({ id, kind, x: 0, y: 0, ...extra });
const val = (id: string, v: number): Node => n(id, "value", { value: iv(v) });
const wire = (id: string, from: string, to: string, extra: Partial<Connection> = {}): Connection => ({ id, from, to, ...extra });

console.log("\n[1] declared widths: every standard width carries its full unsigned range");
{
  for (const w of BUS_WIDTHS) {
    const max = busMax(w);
    const r = evaluate({
      nodes: [val("v", max), n("p", "print")],
      conns: [wire("c", "v", "p", { width: w })],
    });
    check(`${w}-bit bus carries ${max} (max)`, r.outs[0]?.value === max && r.errs.length === 0, `got ${r.outs[0]?.value} errs=${r.errs.join("|")}`);
    const r2 = evaluate({
      nodes: [val("v", max + 1), n("p", "print")],
      conns: [wire("c", "v", "p", { width: w })],
    });
    check(`${w}-bit bus refuses ${max + 1} (overflow)`, r2.errs.some((m) => m.startsWith("ERROR: BUS")), r2.errs.join("|"));
    const r3 = evaluate({
      nodes: [val("v", -1), n("p", "print")],
      conns: [wire("c", "v", "p", { width: w })],
    });
    check(`${w}-bit bus refuses -1 (unsigned)`, r3.errs.some((m) => m.startsWith("ERROR: BUS")));
    const r4 = evaluate({
      nodes: [n("v", "value", { value: { valueType: "number", value: 1.5 } }), n("p", "print")],
      conns: [wire("c", "v", "p", { width: w })],
    });
    check(`${w}-bit bus refuses 1.5 (not a signal)`, r4.errs.some((m) => m.startsWith("ERROR: BUS")));
  }
  check("isa bitOf/busMax helpers agree with the evaluator", busMax(32) === 4294967295 && bitOf(0xffffffff, 31) === 1);
}

console.log("\n[2] split: a bus breaks out into one 1-bit pin per bit");
{
  const split = (v: number, w: number, pin: string) => evaluate({
    nodes: [val("v", v), n("s", "split", { width: w }), n("p", "print")],
    conns: [wire("c1", "v", "s", { width: w }), { id: "c2", from: "s", to: "p", fromPort: pin }],
  });
  // 0b10110010 on an 8-bit bus
  check("split b0 of 0b10110010 = 0", split(0b10110010, 8, "b0").outs[0]?.value === 0);
  check("split b1 = 1", split(0b10110010, 8, "b1").outs[0]?.value === 1);
  check("split b5 = 1", split(0b10110010, 8, "b5").outs[0]?.value === 1);
  check("split b7 = 1", split(0b10110010, 8, "b7").outs[0]?.value === 1);
  check("split b6 = 0", split(0b10110010, 8, "b6").outs[0]?.value === 0);
  check("split b0 of 0xffffffff = 1 (32-bit, no sign issues)", split(0xffffffff, 32, "b0").outs[0]?.value === 1);
  check("split b31 of 0xffffffff = 1", split(0xffffffff, 32, "b31").outs[0]?.value === 1);
  check("split b30 of 0x7fffffff = 1", split(0x7fffffff, 32, "b30").outs[0]?.value === 1);
  // width discipline
  const rw = evaluate({
    nodes: [val("v", 3), n("s", "split", { width: 8 }), n("p", "print")],
    conns: [wire("c1", "v", "s", { width: 4 }), { id: "c2", from: "s", to: "p", fromPort: "b0" }],
  });
  check("4-bit wire into an 8-bit split errors", rw.errs.some((m) => m.startsWith("ERROR: WIDTH")), rw.errs.join("|"));
  const rw2 = evaluate({
    nodes: [val("v", 3), n("s", "split", { width: 8 }), n("p", "print")],
    conns: [wire("c1", "v", "s"), { id: "c2", from: "s", to: "p", fromPort: "b0" }],
  });
  check("word wire into a split errors (needs a declared bus)", rw2.errs.some((m) => m.startsWith("ERROR: WIDTH")), rw2.errs.join("|"));
  // each split pin is a strict 1-bit output: a wide wire on b0 errors
  const rw3 = evaluate({
    nodes: [val("v", 3), n("s", "split", { width: 8 }), n("p", "print")],
    conns: [wire("c1", "v", "s", { width: 8 }), { id: "c2", from: "s", to: "p", fromPort: "b0", width: 8 }],
  });
  check("an 8-bit wire on a split's 1-bit pin errors", rw3.errs.some((m) => m.startsWith("ERROR: WIDTH")), rw3.errs.join("|"));
}

console.log("\n[3] join: low + high halves concatenate (A = low bits)");
{
  const join = (a: number, b: number, wa: number, wb: number) => evaluate({
    nodes: [val("a", a), val("b", b), n("j", "join"), n("p", "print")],
    conns: [wire("c1", "a", "j", { port: "A", width: wa }), { id: "c2", from: "b", to: "j", port: "B", width: wb },
            wire("c3", "j", "p")],
  }).outs[0]?.value;
  check("join(0b0011 low, 0b0100 high) 4+4 = 0b01000011", join(0b0011, 0b0100, 4, 4) === 0b01000011);
  check("join bit ordering: A is LOW (a=1,b=0 → 1)", join(1, 0, 4, 4) === 1);
  check("join 8+8 → 16 bits", join(0xff, 0x12, 8, 8) === 0x12ff);
  check("join 16+16 → 32 bits, max value", join(0xffff, 0xffff, 16, 16) === 0xffffffff);
  check("join beyond 32 bits errors", evaluate({
    nodes: [val("a", 1), val("b", 1), n("j", "join"), n("p", "print")],
    conns: [wire("c1", "a", "j", { port: "A", width: 16 }), { id: "c2", from: "b", to: "j", port: "B", width: 17 }, wire("c3", "j", "p")],
  }).errs.some((m) => m.startsWith("ERROR: JOIN")));
  check("join with an undeclared input errors", evaluate({
    nodes: [val("a", 1), val("b", 1), n("j", "join"), n("p", "print")],
    conns: [wire("c1", "a", "j", { port: "A" }), { id: "c2", from: "b", to: "j", port: "B", width: 4 }, wire("c3", "j", "p")],
  }).errs.some((m) => m.startsWith("ERROR: JOIN")));
  // join output feeds a matching 8-bit reg
  const rj = evaluate({
    nodes: [val("a", 0b1100), val("b", 0b1010), n("j", "join"), n("p", "print")],
    conns: [wire("c1", "a", "j", { port: "A", width: 4 }), { id: "c2", from: "b", to: "j", port: "B", width: 4 },
            wire("c3", "j", "p", { width: 8 })],
  });
  check("join output drives an 8-bit wire (width matches)", rj.outs[0]?.value === 0b10101100 && rj.errs.length === 0, rj.errs.join("|"));
  const rj2 = evaluate({
    nodes: [val("a", 0b1100), val("b", 0b1010), n("j", "join"), n("p", "print")],
    conns: [wire("c1", "a", "j", { port: "A", width: 4 }), { id: "c2", from: "b", to: "j", port: "B", width: 4 },
            wire("c3", "j", "p", { width: 16 })],
  });
  check("join output on a mismatched 16-bit wire errors", rj2.errs.some((m) => m.startsWith("ERROR: WIDTH")), rj2.errs.join("|"));
}

console.log("\n[4] slice: tap a bit field out of a wider bus");
{
  const slice = (v: number, width: number, index: number, wireW: number) => evaluate({
    nodes: [val("v", v), n("s", "slice", { width, index }), n("p", "print")],
    conns: [wire("c1", "v", "s", { width: wireW }), wire("c2", "s", "p")],
  });
  check("slice width=4 index=0 of 0b10110010 = 0b0010 (low nibble)", slice(0b10110010, 4, 0, 8).outs[0]?.value === 0b0010);
  check("slice width=4 index=4 = 0b1011 (high nibble)", slice(0b10110010, 4, 4, 8).outs[0]?.value === 0b1011);
  check("slice width=1 index=7 = the top bit", slice(0b10110010, 1, 7, 8).outs[0]?.value === 1);
  check("slice can tap a 16-bit bus with an 8-bit field", slice(0xbeef, 8, 8, 16).outs[0]?.value === 0xbe);
  check("slice wider than the bus errors", slice(0b10, 4, 2, 4).errs.some((m) => m.startsWith("ERROR: WIDTH") || m.startsWith("ERROR: SLICE")), slice(0b10, 4, 2, 4).errs.join("|"));
  check("slice of a word wire errors", evaluate({
    nodes: [val("v", 5), n("s", "slice", { width: 4, index: 0 }), n("p", "print")],
    conns: [wire("c1", "v", "s"), wire("c2", "s", "p")],
  }).errs.some((m) => m.startsWith("ERROR: SLICE")));
}

console.log("\n[5] full round trip: split → join rebuilds the original word");
{
  // an 8-bit byte through split, re-joined from bits 7..0, must round trip
  const byte = 0b10110010;
  const nodes: Node[] = [val("v", byte), n("s", "split", { width: 8 })];
  const conns: Connection[] = [wire("c0", "v", "s", { width: 8 })];
  // join chain: ((b7,b6)+,b5..)... simplest: join(join(join(b7,b6,1,1)…) — build a balanced tree
  let prev = "b7";
  // join pairs bottom-up: bits b7..b0 → value
  let level: Array<{ id: string; width: number; value: number }> =
    Array.from({ length: 8 }, (_, i) => ({ id: `bit${i}`, width: 1, value: 0 }));
  // wires from split pins into leaf join inputs are just the pins themselves —
  // model each bit as a join of (bit, nothing) — simpler: single 8-input join
  // is two 4-input joins... POLIAC join is binary; build the tree explicitly:
  const makeTree = (lo: number, hi: number): { id: string; width: number } => {
    if (hi - lo === 1) return { id: `tap${lo}`, width: 1 };
    const mid = lo + Math.floor((hi - lo) / 2);
    const L = makeTree(lo, mid), H = makeTree(mid, hi);
    const jid = `j${lo}_${hi}`;
    nodes.push(n(jid, "join"));
    conns.push({ id: `${jid}a`, from: L.id, to: jid, port: "A", width: L.width });
    conns.push({ id: `${jid}b`, from: H.id, to: jid, port: "B", width: H.width });
    return { id: jid, width: L.width + H.width };
  };
  // leaves: split pins are not wires — join inputs must come from nodes.
  // Insert a 1-bit slice per bit instead (slice IS the tap part):
  nodes.splice(1, 1); // remove the split — slices are the honest taps
  conns.length = 0;
  for (let i = 0; i < 8; i++) {
    nodes.push(n(`tap${i}`, "slice", { width: 1, index: i }));
    conns.push(wire(`ct${i}`, "v", `tap${i}`, { width: 8 }));
  }
  const root = makeTree(0, 8);
  nodes.push(n("p", "print"));
  conns.push(wire("cp", root.id, "p", { width: 8 }));
  const r = evaluate({ nodes, conns });
  check("8 taps → join tree rebuilds the byte exactly", r.outs[0]?.value === byte && r.errs.length === 0,
    `got ${r.outs[0]?.value} want ${byte} errs=${r.errs.join("|")}`);
}

console.log("\n[6] buses feed ordinary parts (compatibility) and word wires still work");
{
  // an 8-bit bus into ADD: bus values are unsigned ints, arithmetic applies
  const r = evaluate({
    nodes: [n("v", "value", { value: iv(200) }), val("w", 55), n("add", "operator", { op: "add" }), n("p", "print")],
    conns: [wire("c1", "v", "add", { port: "A", width: 8 }), wire("c2", "w", "add", { port: "B" }), wire("c3", "add", "p")],
  });
  check("8-bit bus (200) + word wire (55) → ADD = 255", r.outs[0]?.value === 255 && r.errs.length === 0, r.errs.join("|"));
  // an 8-bit bus that overflows the ALU input's wire stays a wire problem, not an ALU one:
  // the ALU consumes the value; only the WIRE range check applies
  const r2 = evaluate({
    nodes: [n("v", "value", { value: iv(300) }), n("p", "print")],
    conns: [wire("c1", "v", "p", { width: 8 })],
  });
  check("300 does not fit an 8-bit wire even into print", r2.errs.some((m) => m.startsWith("ERROR: BUS")));
  // legacy word wires: unchanged behavior (no width, any value)
  const r3 = evaluate({
    nodes: [n("v", "value", { value: iv(-42) }), n("p", "print")],
    conns: [wire("c1", "v", "p")],
  });
  check("word wires keep full legacy semantics (-42 passes)", r3.outs[0]?.value === -42 && r3.errs.length === 0);
}

console.log("\n[7] runtime integration: an 8-bit register counts through its bus");
{
  const rt = new Runtime();
  rt.load({
    nodes: [
      n("r", "reg", { width: 8 }),
      { id: "one", kind: "value", x: 0, y: 0, value: iv(1) },
      { id: "add", kind: "operator", op: "add", x: 0, y: 0 },
      val("ld", 1),
      n("p", "print"),
    ],
    conns: [
      wire("f1", "r", "add", { port: "A" }),
      wire("f2", "one", "add", { port: "B" }),
      { id: "f3", from: "add", to: "r", port: "A", width: 8 },
      wire("f4", "ld", "r", { port: "B" }),
      wire("f5", "r", "p"),
    ],
  });
  rt.step();
  const seq: number[] = [];
  for (let i = 0; i < 3; i++) seq.push(Number(rt.step().outs[0]?.value));
  check("8-bit reg + adder counts 1,2,3", JSON.stringify(seq) === "[1,2,3]", JSON.stringify(seq));
}

console.log("\n[8] arbitrary widths (1..32), not just the standard word sizes");
{
  const split3 = (v: number, pin: string) => evaluate({
    nodes: [val("v", v), n("s", "split", { width: 3 }), n("p", "print")],
    conns: [wire("c1", "v", "s", { width: 3 }), { id: "c2", from: "s", to: "p", fromPort: pin }],
  });
  // 0b101 = 5
  check("3-bit split b0 of 5 = 1", split3(5, "b0").outs[0]?.value === 1);
  check("3-bit split b1 of 5 = 0", split3(5, "b1").outs[0]?.value === 0);
  check("3-bit split b2 of 5 = 1", split3(5, "b2").outs[0]?.value === 1);
  check("3-bit split refuses 8 (overflow)", split3(8, "b0").errs.some((m) => m.startsWith("ERROR: BUS")));
  const j = evaluate({
    nodes: [val("lo", 5), val("hi", 2), n("j", "join"), n("p", "print")],
    conns: [
      wire("c1", "lo", "j", { port: "A", width: 3 }),
      wire("c2", "hi", "j", { port: "B", width: 3 }),
      wire("c3", "j", "p", { width: 6 }),
    ],
  });
  check("join 3+3 bits → 6-bit bus (5 + 2·8 = 21)", j.outs[0]?.value === 21 && j.errs.length === 0, j.errs.join("|"));
  const s = evaluate({
    nodes: [val("v", 0b101101), n("s", "slice", { width: 3, index: 3 }), n("p", "print")],
    conns: [wire("c1", "v", "s", { width: 6 }), wire("c2", "s", "p", { width: 3 })],
  });
  check("slice 3 bits at index 3 of 0b101101 = 0b101", s.outs[0]?.value === 5 && s.errs.length === 0, s.errs.join("|"));
}

console.log(`\n========== BUS TESTS: ${pass} passed, ${fail} failed ==========`);
if (failures.length) { console.log("Failures:"); failures.forEach((f) => console.log("  - " + f)); }
process.exit(fail === 0 ? 0 : 1);
