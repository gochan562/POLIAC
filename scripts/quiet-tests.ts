// Differential tests for quiet evaluation (P2).
//
// Quiet mode omits the bulky visual node/connection/produce event log, but
// must not change outputs, errors, produced values, state transitions, or
// memory commits. Run: bun scripts/quiet-tests.ts

import { evaluate } from "../src/shape-computer/evaluator";
import { Runtime } from "../src/shape-computer/runtime";
import type { ComponentDef } from "../src/shape-computer/graph";
import type { Connection, Node, Program, Result, Value } from "../src/shape-computer/types";

let pass = 0;
let fail = 0;
const failures: string[] = [];

function check(name: string, cond: boolean, detail = ""): void {
  if (cond) {
    pass++;
    console.log(`  PASS  ${name}`);
  } else {
    fail++;
    failures.push(`${name}${detail ? ` — ${detail}` : ""}`);
    console.log(`  FAIL  ${name}${detail ? ` — ${detail}` : ""}`);
  }
}

const iv = (value: number): Value => ({ valueType: "int", value });
const node = (id: string, kind: Node["kind"], extra: Partial<Node> = {}): Node =>
  ({ id, kind, x: 0, y: 0, ...extra });
const value = (id: string, v: number): Node => node(id, "value", { value: iv(v) });
const wire = (id: string, from: string, to: string, extra: Partial<Connection> = {}): Connection =>
  ({ id, from, to, ...extra });

const visualEvent = (e: Result["evs"][number]): boolean =>
  e.type === "node" || e.type === "conn" || e.type === "produce";

function hasVisualEvents(result: Result): boolean {
  return result.evs.some(visualEvent);
}

// The event log is deliberately excluded: quiet and full modes differ only
// in that optional visual channel. Every other result field must match.
function semanticResult(result: Result): string {
  const { evs: _events, ...semantic } = result;
  return JSON.stringify(semantic);
}

function machineState(rt: Runtime): string {
  const s = rt.getSnapshot();
  return JSON.stringify({
    tickCount: s.tickCount,
    vars: s.vars,
    mem: s.mem,
    displays: s.displays,
    ffs: s.ffs,
    xy: s.xy,
    pc: s.pc,
    screen: Array.from(s.screen),
    pen: s.pen,
    files: s.files,
  });
}

function differential(name: string, program: Program, ticks = 1): void {
  const full = new Runtime();
  const quiet = new Runtime();
  full.load(program);
  quiet.load(program);

  for (let tick = 1; tick <= ticks; tick++) {
    const fullResult = full.step();
    const quietResult = quiet.step("quiet");
    check(
      `${name}: quiet result matches full (tick ${tick})`,
      semanticResult(fullResult) === semanticResult(quietResult),
      `full=${semanticResult(fullResult)} quiet=${semanticResult(quietResult)}`,
    );
    check(
      `${name}: quiet state matches full (tick ${tick})`,
      machineState(full) === machineState(quiet),
      `full=${machineState(full)} quiet=${machineState(quiet)}`,
    );
    check(
      `${name}: quiet omits visual events (tick ${tick})`,
      !hasVisualEvents(quietResult),
      JSON.stringify(quietResult.evs),
    );
  }
}

console.log("\n[1] direct evaluator: the event channel is optional, results are not");
{
  const program: Program = {
    nodes: [value("a", 1), value("b", 0), node("g", "gate", { op: "and" }), node("p", "print")],
    conns: [
      wire("wa", "a", "g", { port: "A" }),
      wire("wb", "b", "g", { port: "B" }),
      wire("wp", "g", "p"),
    ],
  };
  const full = evaluate(program);
  const quiet = evaluate(program, new Map(), undefined, undefined, { events: "quiet" });
  check("default evaluation keeps the full visual log", hasVisualEvents(full));
  check("quiet evaluation omits node/connection/produce events", !hasVisualEvents(quiet));
  check("quiet and full semantic results are identical", semanticResult(full) === semanticResult(quiet));
  check("quiet still returns the output", quiet.outs[0]?.value === 0, JSON.stringify(quiet.outs));
  check("quiet still returns produced values", quiet.produced.g?.value === 0, JSON.stringify(quiet.produced));
}

console.log("\n[2] logic gates");
{
  differential("logic gate", {
    nodes: [value("a", 1), value("b", 0), node("g", "gate", { op: "and" }), node("p", "print")],
    conns: [
      wire("wa", "a", "g", { port: "A" }),
      wire("wb", "b", "g", { port: "B" }),
      wire("wp", "g", "p"),
    ],
  });
}

console.log("\n[3] typed buses");
{
  differential("bus split", {
    nodes: [value("v", 0b10110010), node("s", "split", { width: 8 }), node("p", "print")],
    conns: [
      wire("wv", "v", "s", { width: 8 }),
      wire("wp", "s", "p", { fromPort: "b7" }),
    ],
  });
  differential("bus overflow error", {
    nodes: [value("v", 256), node("p", "print")],
    conns: [wire("wv", "v", "p", { width: 8 })],
  });
}

console.log("\n[4] DFF and REG state transitions");
{
  differential("DFF feedback", {
    nodes: [
      value("clk", 1),
      node("dff", "dff"),
      node("not", "gate", { op: "not" }),
      node("p", "print"),
    ],
    conns: [
      wire("wd", "not", "dff", { port: "A" }),
      wire("wc", "clk", "dff", { port: "B" }),
      wire("wq", "dff", "not"),
      wire("wp", "dff", "p"),
    ],
  }, 4);

  differential("REG capture", {
    nodes: [
      value("data", 200),
      value("load", 1),
      node("reg", "reg", { width: 8 }),
      node("p", "print"),
    ],
    conns: [
      wire("wd", "data", "reg", { port: "A", width: 8 }),
      wire("wl", "load", "reg", { port: "B" }),
      wire("wq", "reg", "p"),
    ],
  }, 3);
}

console.log("\n[5] chips");
{
  const notChip: ComponentDef = {
    id: "notchip",
    name: "NOT1",
    nodes: [
      node("a", "pin", { dir: "in", name: "A" }),
      node("y", "pin", { dir: "out", name: "Y" }),
      node("g", "gate", { op: "not" }),
    ],
    conns: [
      wire("i1", "a", "g"),
      wire("i2", "g", "y", { port: "in" }),
    ],
  };
  differential("NOT chip", {
    nodes: [value("v", 1), node("inst", "comp", { ref: notChip.id }), node("p", "print")],
    conns: [
      wire("wv", "v", "inst", { port: "A" }),
      wire("wp", "inst", "p", { fromPort: "Y" }),
    ],
    components: [notChip],
  });
}

console.log("\n[6] errors, writes, and memory updates");
{
  differential("invalid gate input", {
    nodes: [value("a", 2), value("b", 1), node("g", "gate", { op: "and" }), node("p", "print")],
    conns: [
      wire("wa", "a", "g", { port: "A" }),
      wire("wb", "b", "g", { port: "B" }),
      wire("wp", "g", "p"),
    ],
  });

  differential("write and memory store", {
    nodes: [
      value("written", 5),
      value("address", 4),
      value("stored", 9),
      node("write", "write", { name: "x" }),
      node("store", "store"),
      node("load", "load"),
      node("p", "print"),
    ],
    conns: [
      wire("ww", "written", "write"),
      wire("wa", "address", "store", { port: "A" }),
      wire("ws", "stored", "store", { port: "B" }),
      wire("wl", "address", "load", { port: "A" }),
      wire("wp", "load", "p"),
    ],
  }, 2);
}

console.log("\n[7] the LOOP clock path selects quiet evaluation");
{
  const rt = new Runtime();
  rt.load({
    nodes: [value("v", 1), node("p", "print")],
    conns: [wire("c", "v", "p")],
  });
  rt.start(0, "quiet");
  await new Promise((resolve) => setTimeout(resolve, 40));
  rt.pause();
  const result = rt.getSnapshot().last;
  check("quiet LOOP executed at least one tick", rt.getSnapshot().tickCount > 0);
  check("quiet LOOP did not generate visual events", !!result && !hasVisualEvents(result), JSON.stringify(result?.evs));
  check("quiet LOOP still produced its output", result?.outs[0]?.value === 1, JSON.stringify(result?.outs));
}

console.log(`\nquiet evaluation: ${pass} passed, ${fail} failed`);
if (fail) {
  console.log("failures:");
  for (const f of failures) console.log(`  - ${f}`);
  process.exit(1);
}
