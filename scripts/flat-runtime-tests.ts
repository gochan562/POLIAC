// P3 regression tests: compiled metadata and flat runtime injection.
//
// Runtime read/in sources are resolved over the component-expanded graph,
// so sources inside chips receive the same runtime values as top-level
// sources. Run: bun scripts/flat-runtime-tests.ts

import { decode, encode } from "../src/shape-computer/scs";
import { getCompiled, type ComponentDef } from "../src/shape-computer/graph";
import { Runtime } from "../src/shape-computer/runtime";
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

const readChip = (id: string, variable: string): ComponentDef => ({
  id,
  name: id.toUpperCase(),
  nodes: [
    node("r", "read", { name: variable }),
    node("y", "pin", { dir: "out", name: "Y" }),
  ],
  conns: [wire("ry", "r", "y", { port: "in" })],
});

const inChip = (id: string, channel: string): ComponentDef => ({
  id,
  name: id.toUpperCase(),
  nodes: [
    node("i", "in", { name: channel }),
    node("y", "pin", { dir: "out", name: "Y" }),
  ],
  conns: [wire("iy", "i", "y", { port: "in" })],
});

function seedProgram(entries: Record<string, number>): Program {
  const nodes: Node[] = [];
  const conns: Connection[] = [];
  for (const [name, v] of Object.entries(entries)) {
    const source = value(`seed_${name}`, v);
    const write = node(`write_${name}`, "write", { name });
    nodes.push(source, write);
    conns.push(wire(`seed_wire_${name}`, source.id, write.id, { port: "in" }));
  }
  return { nodes, conns };
}

function seedRuntime(entries: Record<string, number>): Runtime {
  const rt = new Runtime();
  rt.load(seedProgram(entries));
  rt.step();
  return rt;
}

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

const hasVisualEvents = (result: Result): boolean =>
  result.evs.some((e) => e.type === "node" || e.type === "conn" || e.type === "produce");

console.log("\n[1] compiled metadata covers the expanded flat graph");
{
  const readDef = readChip("read_def", "x");
  const inDef = inChip("in_def", "KEY:A");
  const program: Program = {
    nodes: [
      node("top_read", "read", { name: "x" }),
      node("top_in", "in", { name: "KEY:B" }),
      node("read_inst", "comp", { ref: readDef.id }),
      node("in_inst", "comp", { ref: inDef.id }),
    ],
    conns: [],
    components: [readDef, inDef],
  };
  const compiled = getCompiled(program);
  const injectionIds = compiled.injections.map((t) => t.id).sort();
  check("compiled metadata lists top-level and chip injection targets",
    JSON.stringify(injectionIds) === JSON.stringify(["in_inst§i", "read_inst§r", "top_in", "top_read"]),
    JSON.stringify(injectionIds));
  check("chip read injection keeps the variable name",
    compiled.injections.find((t) => t.id === "read_inst§r")?.name === "x");
  check("chip input injection keeps the hardware channel",
    compiled.injections.find((t) => t.id === "in_inst§i")?.name === "KEY:A");
  check("compiled source metadata includes expanded chip sources",
    compiled.sources.some((s) => s.id === "read_inst§r" && s.kind === "read") &&
    compiled.sources.some((s) => s.id === "in_inst§i" && s.kind === "in"));
  check("the compile cache returns the same graph for the same Program identity",
    getCompiled(program) === compiled);

  const edited: Program = {
    ...program,
    nodes: [...program.nodes, node("new_read", "read", { name: "z" })],
  };
  const editedCompiled = getCompiled(edited);
  check("a new Program identity compiles fresh metadata",
    editedCompiled !== compiled && editedCompiled.injections.some((t) => t.id === "new_read") &&
    !compiled.injections.some((t) => t.id === "new_read"));
}

console.log("\n[2] read inside a chip receives the runtime variable");
{
  const def = readChip("reader", "x");
  const program: Program = {
    nodes: [node("inst", "comp", { ref: def.id }), node("p", "print")],
    conns: [wire("out", "inst", "p", { fromPort: "Y" })],
    components: [def],
  };
  const rt = seedRuntime({ x: 7 });
  rt.load(program);
  const result = rt.step();
  check("chip read prints the runtime variable", result.outs[0]?.value === 7, JSON.stringify(result.outs));
  check("chip read has no errors", result.errs.length === 0, result.errs.join("|"));
}

console.log("\n[3] in inside a chip receives the runtime hardware value");
{
  const def = inChip("key_reader", "KEY:A");
  const program: Program = {
    nodes: [node("inst", "comp", { ref: def.id }), node("p", "print")],
    conns: [wire("out", "inst", "p", { fromPort: "Y" })],
    components: [def],
  };
  const rt = new Runtime();
  rt.load(program);
  rt.setKey("A", true);
  const result = rt.step();
  check("chip input reads a held key", result.outs[0]?.value === 1, JSON.stringify(result.outs));
  check("chip input has no errors", result.errs.length === 0, result.errs.join("|"));
}

console.log("\n[4] nested chips receive runtime values");
{
  const innerRead = readChip("inner_read", "x");
  const outerRead: ComponentDef = {
    id: "outer_read",
    name: "OUTER_READ",
    nodes: [
      node("child", "comp", { ref: innerRead.id }),
      node("y", "pin", { dir: "out", name: "Y" }),
    ],
    conns: [wire("child_to_y", "child", "y", { port: "in", fromPort: "Y" })],
  };
  const readProgram: Program = {
    nodes: [node("outer", "comp", { ref: outerRead.id }), node("p", "print")],
    conns: [wire("out", "outer", "p", { fromPort: "Y" })],
    components: [innerRead, outerRead],
  };
  const rt = seedRuntime({ x: 5 });
  rt.load(readProgram);
  const readResult = rt.step();
  check("nested chip read prints the runtime variable",
    readResult.outs[0]?.value === 5 && readResult.errs.length === 0,
    `${JSON.stringify(readResult.outs)} ${readResult.errs.join("|")}`);

  const innerIn = inChip("inner_in", "KEY:B");
  const outerIn: ComponentDef = {
    id: "outer_in",
    name: "OUTER_IN",
    nodes: [
      node("child", "comp", { ref: innerIn.id }),
      node("y", "pin", { dir: "out", name: "Y" }),
    ],
    conns: [wire("child_to_y", "child", "y", { port: "in", fromPort: "Y" })],
  };
  const inProgram: Program = {
    nodes: [node("outer", "comp", { ref: outerIn.id }), node("p", "print")],
    conns: [wire("out", "outer", "p", { fromPort: "Y" })],
    components: [innerIn, outerIn],
  };
  const inputRt = new Runtime();
  inputRt.load(inProgram);
  inputRt.setKey("B", true);
  const inResult = inputRt.step();
  check("nested chip input reads the held key",
    inResult.outs[0]?.value === 1 && inResult.errs.length === 0,
    `${JSON.stringify(inResult.outs)} ${inResult.errs.join("|")}`);
}

console.log("\n[5] multiple chip instances resolve different runtime variables");
{
  const readX = readChip("read_x", "x");
  const readY = readChip("read_y", "y");
  const program: Program = {
    nodes: [
      node("inst_x", "comp", { ref: readX.id }),
      node("inst_y", "comp", { ref: readY.id }),
      node("px", "print"),
      node("py", "print"),
    ],
    conns: [
      wire("out_x", "inst_x", "px", { fromPort: "Y" }),
      wire("out_y", "inst_y", "py", { fromPort: "Y" }),
    ],
    components: [readX, readY],
  };
  const rt = seedRuntime({ x: 7, y: 9 });
  rt.load(program);
  const result = rt.step();
  const values = result.outs.map((v) => v.value);
  check("two chip instances read x=7 and y=9",
    values.includes(7) && values.includes(9), JSON.stringify(values));
  check("multiple chip injections have no errors", result.errs.length === 0, result.errs.join("|"));
}

console.log("\n[6] existing top-level injection behavior is unchanged");
{
  const program: Program = {
    nodes: [
      node("r", "read", { name: "x" }),
      node("i", "in", { name: "KEY:A" }),
      node("pr", "print"),
      node("pi", "print"),
    ],
    conns: [
      wire("wr", "r", "pr", { port: "in" }),
      wire("wi", "i", "pi", { port: "in" }),
    ],
  };
  const rt = seedRuntime({ x: 4 });
  rt.load(program);
  rt.setKey("A", true);
  const result = rt.step();
  const values = result.outs.map((v) => v.value);
  check("top-level read still receives the variable", values.includes(4), JSON.stringify(values));
  check("top-level input still receives the hardware value", values.includes(1), JSON.stringify(values));
}

console.log("\n[7] chips and runtime inputs survive save/load");
{
  const readDef = readChip("saved_read", "x");
  const inDef = inChip("saved_in", "KEY:C");
  const program: Program = {
    nodes: [
      node("read_inst", "comp", { ref: readDef.id }),
      node("in_inst", "comp", { ref: inDef.id }),
      node("pr", "print"),
      node("pi", "print"),
    ],
    conns: [
      wire("out_r", "read_inst", "pr", { fromPort: "Y" }),
      wire("out_i", "in_inst", "pi", { fromPort: "Y" }),
    ],
    components: [readDef, inDef],
  };
  const bytes = encode(program, { title: "P3 ROUNDTRIP", desc: "chip runtime inputs", created: 1 });
  const reopened = decode(bytes);
  check("chip program round trips through .pol bytes",
    reopened.program.components?.length === 2 && reopened.program.nodes.length === 4,
    JSON.stringify(reopened.program.components?.map((c) => c.id)));
  check("reopened metadata still contains flat injection targets",
    getCompiled(reopened.program).injections.some((t) => t.id === "read_inst§r") &&
    getCompiled(reopened.program).injections.some((t) => t.id === "in_inst§i"));

  const rt = seedRuntime({ x: 6 });
  rt.load(reopened.program);
  rt.setKey("C", true);
  const result = rt.step();
  const values = result.outs.map((v) => v.value);
  check("reopened chip reads the saved runtime variable", values.includes(6), JSON.stringify(values));
  check("reopened chip reads the saved runtime input", values.includes(1), JSON.stringify(values));
}

console.log("\n[8] normal and quiet evaluation remain identical");
{
  const readDef = readChip("quiet_read", "x");
  const inDef = inChip("quiet_in", "KEY:A");
  const program: Program = {
    nodes: [
      node("read_inst", "comp", { ref: readDef.id }),
      node("in_inst", "comp", { ref: inDef.id }),
      node("pr", "print"),
      node("pi", "print"),
    ],
    conns: [
      wire("out_r", "read_inst", "pr", { fromPort: "Y" }),
      wire("out_i", "in_inst", "pi", { fromPort: "Y" }),
    ],
    components: [readDef, inDef],
  };
  const full = seedRuntime({ x: 8 });
  const quiet = seedRuntime({ x: 8 });
  full.load(program);
  quiet.load(program);
  full.setKey("A", true);
  quiet.setKey("A", true);

  for (let tick = 1; tick <= 2; tick++) {
    const fullResult = full.step();
    const quietResult = quiet.step("quiet");
    check(`normal and quiet results match (tick ${tick})`,
      semanticResult(fullResult) === semanticResult(quietResult),
      `full=${semanticResult(fullResult)} quiet=${semanticResult(quietResult)}`);
    check(`normal and quiet state transitions match (tick ${tick})`,
      machineState(full) === machineState(quiet),
      `full=${machineState(full)} quiet=${machineState(quiet)}`);
  }
  const lastFull = full.getSnapshot().last;
  const lastQuiet = quiet.getSnapshot().last;
  check("normal evaluation retains the visual event log", !!lastFull && hasVisualEvents(lastFull));
  check("quiet evaluation omits the visual event log", !!lastQuiet && !hasVisualEvents(lastQuiet));
}

console.log("\n[9] active-region metadata is precomputed without changing flow semantics");
{
  const program: Program = {
    nodes: [
      node("top", "label", { name: "TOP" }),
      node("r", "read", { name: "x" }),
      value("one", 1),
      node("add", "operator", { op: "add" }),
      node("p", "print"),
      node("idle", "label", { name: "IDLE" }),
      node("missing", "operator", { op: "add" }),
    ],
    conns: [
      wire("c0", "top", "r"),
      wire("c1", "r", "add", { port: "A" }),
      wire("c2", "one", "add", { port: "B" }),
      wire("c3", "add", "p"),
    ],
  };
  const compiled = getCompiled(program);
  const region = compiled.active("top");
  check("compiled graph precomputes labels and flow metadata",
    compiled.hasFlow && compiled.labels.length === 2 && compiled.labelByName.has("TOP"));
  check("active region excludes the inactive label and missing-input node",
    !region.ids.has("idle") && !region.ids.has("missing"),
    [...region.ids].join(","));
  check("active region keeps its source seeds", region.sources.some((s) => s.id === "one"));
  const rt = seedRuntime({ x: 5 });
  rt.load(program);
  const result = rt.step();
  check("the active region still evaluates normally",
    result.outs[0]?.value === 6 && result.errs.length === 0,
    `${JSON.stringify(result.outs)} ${result.errs.join("|")}`);
}

console.log(`\nflat runtime injection: ${pass} passed, ${fail} failed`);
if (fail) {
  console.log("failures:");
  for (const f of failures) console.log(`  - ${f}`);
  process.exit(1);
}
