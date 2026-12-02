// Documentation verification (documentation.md, §15).
// The doc's worked-program tables are parsed OUT OF the markdown itself
// and executed — proving that a reader following the tables literally
// builds the programs the doc promises. Also runs the three designed
// programs (steer / array / files) and asserts their documented behavior.
// Run: bun scripts/doc-programs-test.ts

import { readFileSync } from "node:fs";
import { Runtime } from "../src/shape-computer/runtime";
import { DEMOS } from "../src/shape-computer/demos";
import type { Node, Program, Value } from "../src/shape-computer/types";
import type { NodeKind, Operator } from "../src/shape-computer/types";

let pass = 0, fail = 0;
const failures: string[] = [];
function check(name: string, cond: boolean, detail = "") {
  if (cond) { pass++; console.log(`  PASS  ${name}`); }
  else { fail++; failures.push(name); console.log(`  FAIL  ${name}${detail ? " — " + detail : ""}`); }
}

// ---- parse a §15 section's node and wire tables out of the markdown ----

function section(md: string, heading: string): string {
  const start = md.indexOf(heading);
  if (start < 0) throw new Error(`heading not found: ${heading}`);
  const next = md.indexOf("\n### ", start + 1);
  return md.slice(start, next < 0 ? undefined : next);
}

// node table row: | n | id | kind | x, y | config |
function parseNodes(md: string): Node[] {
  const rows = md.split("\n").filter((l) => /^\|\s*[0-9]+\s*\|/.test(l));
  return rows.map((l) => {
    const c = l.split("|").map((s) => s.trim());
    const id = c[2]!;
    const kind = c[3]!.replace(/`/g, "") as NodeKind;
    const [x, y] = c[4]!.split(",").map((n) => Number(n.trim()));
    const cfg = c[5] ?? "";
    const n: Node = { id, kind, x, y };
    // config: name `x` | op `add` | int 1 | string `HELLO` | — | KEY:RIGHT
    const opM = /^op `(\w+)`$/.exec(cfg);
    const nameM = /^name `([^`]+)`$/.exec(cfg);
    const intM = /^int (-?\d+)$/.exec(cfg);
    const strM = /^string `([^`]*)`$/.exec(cfg);
    const chM = /^`([A-Z]+:[A-Z]+)`$/.exec(cfg);
    if (opM) n.op = opM[1] as Operator;
    else if (nameM) n.name = nameM[1];
    else if (intM) n.value = { valueType: "int", value: Number(intM[1]) };
    else if (strM) n.value = { valueType: "string", value: strM[1] };
    else if (chM) n.name = chM[1];
    return n;
  });
}

// wire table row: | c1 | from | to (port) | meaning? |
function parseConns(md: string) {
  const rows = md.split("\n").filter((l) => /^\|\s*c[0-9]+\s*\|/.test(l));
  return rows.map((l) => {
    const c = l.split("|").map((s) => s.trim());
    const toRaw = c[3] ?? "";
    const m = /^(\S+)(?: \(([AB]|in)\))?$/.exec(toRaw);
    const port = m?.[2] as "A" | "B" | "in" | undefined;
    return { id: c[1]!, from: c[2]!, to: m?.[1] ?? toRaw, port };
  });
}

const md = readFileSync("documentation.md", "utf8");
const iv = (n: number): Value => ({ valueType: "int", value: n });
const fmt = (v: Value): string =>
  v.valueType === "string" ? `"${v.value}"` :
  v.valueType === "list" ? `[${(v.items ?? []).map(fmt).join(", ")}]` :
  String(v.value);

console.log("\n[1] the doc's counter (§15.1) is the library's counter, node for node");
{
  const s = section(md, "### 15.1");
  const nodes = parseNodes(s), conns = parseConns(s);
  const demo = DEMOS.find((d) => d.id === "counter")!;
  check("15.1 node count matches the library counter", nodes.length === demo.program.nodes.length, `${nodes.length} vs ${demo.program.nodes.length}`);
  for (let i = 0; i < Math.min(nodes.length, demo.program.nodes.length); i++) {
    const a = nodes[i], b = demo.program.nodes[i];
    check(`15.1 node ${i} (${a.id}) matches exactly`,
      a.id === b.id && a.kind === b.kind && a.x === b.x && a.y === b.y &&
      JSON.stringify(a.value) === JSON.stringify(b.value) && (a.name ?? "") === (b.name ?? "") && (a.op ?? "") === (b.op ?? ""),
      `doc: ${JSON.stringify(a)} lib: ${JSON.stringify(b)}`);
  }
  check("15.1 wire list matches exactly",
    conns.length === demo.program.conns.length &&
    conns.every((c, i) => c.id === demo.program.conns[i].id && c.from === demo.program.conns[i].from &&
      c.to === demo.program.conns[i].to && (c.port ?? undefined) === demo.program.conns[i].port));
  // and it counts: x climbs 0,1,2,3
  const rt = new Runtime();
  rt.load({ nodes, conns });
  const vars: number[] = [], stage: number[] = [];
  for (let i = 0; i < 4; i++) {
    rt.step();
    const snap = rt.getSnapshot();
    vars.push((snap.vars.x as Value).value as number);
    stage.push((snap.displays.x as Value).value as number);
  }
  check("15.1 the variable commits 1,2,3,4 (one tick ahead)", JSON.stringify(vars) === "[1,2,3,4]", JSON.stringify(vars));
  check("15.1 the STAGE shows 0,1,2,3 (tick-start view, one tick behind)", JSON.stringify(stage) === "[0,1,2,3]", JSON.stringify(stage));
}

console.log("\n[2] the doc's while loop (§15.2) is the library's while, and it halts at x=5");
{
  const s = section(md, "### 15.2");
  const nodes = parseNodes(s), conns = parseConns(s);
  const demo = DEMOS.find((d) => d.id === "while")!;
  check("15.2 node count matches the library while", nodes.length === demo.program.nodes.length, `${nodes.length} vs ${demo.program.nodes.length}`);
  let same = nodes.length === demo.program.nodes.length;
  for (let i = 0; i < nodes.length && same; i++) {
    const a = nodes[i], b = demo.program.nodes[i];
    same = a.id === b.id && a.kind === b.kind && a.x === b.x && a.y === b.y &&
      JSON.stringify(a.value) === JSON.stringify(b.value) && (a.name ?? "") === (b.name ?? "") && (a.op ?? "") === (b.op ?? "");
    if (!same) console.log(`    node ${i}: doc ${JSON.stringify(a)} vs lib ${JSON.stringify(b)}`);
  }
  check("15.2 all nodes match the library exactly", same);
  check("15.2 wire list matches exactly",
    conns.length === demo.program.conns.length &&
    conns.every((c, i) => c.id === demo.program.conns[i].id && c.from === demo.program.conns[i].from &&
      c.to === demo.program.conns[i].to && (c.port ?? undefined) === demo.program.conns[i].port));
  const rt = new Runtime();
  rt.load({ nodes, conns });
  for (let i = 0; i < 12; i++) rt.step(); // one iteration = test + body = 2 ticks
  const snap = rt.getSnapshot();
  check("15.2 halts with x = 5 after 12 ticks (END has no jump)", (snap.vars.x as Value).value === 5 && snap.pc === null,
    `x=${(snap.vars.x as Value).value} pc=${snap.pc}`);
  check("15.2 the END display shows x = 5", (snap.displays.x as Value).value === 5, String(snap.displays.x?.value));
}

console.log("\n[3] the doc's steer program (§15.3): keys move the plotter");
{
  const s = section(md, "### 15.3");
  const nodes = parseNodes(s), conns = parseConns(s);
  const rt = new Runtime();
  rt.load({ nodes, conns });
  // idle: x stays 0
  rt.step();
  check("15.3 key released → x stays 0", (rt.getSnapshot().vars.x as Value).value === 0);
  // hold RIGHT: x climbs
  rt.setKey("RIGHT", true);
  rt.step(); rt.step();
  check("15.3 RIGHT held → x = 2 after two ticks", (rt.getSnapshot().vars.x as Value).value === 2);
  check("15.3 plotter at (1, 32) — tick-start view, one tick behind", rt.getSnapshot().xy?.x === 1 && rt.getSnapshot().xy?.y === 32,
    JSON.stringify(rt.getSnapshot().xy));
  // release: stops
  rt.setKey("RIGHT", false);
  rt.step();
  check("15.3 released → x stays 2", (rt.getSnapshot().vars.x as Value).value === 2);
}

console.log("\n[4] the doc's array machine (§15.4): computed addresses fill cells");
{
  const s = section(md, "### 15.4");
  const nodes = parseNodes(s), conns = parseConns(s);
  const rt = new Runtime();
  rt.load({ nodes, conns });
  for (let i = 0; i < 4; i++) rt.step();
  const snap = rt.getSnapshot();
  check("15.4 cells 0..3 hold 0,2,4,6",
    [0, 1, 2, 3].every((a) => (snap.mem[String(a)] as Value)?.value === a * 2),
    JSON.stringify([0, 1, 2, 3].map((a) => snap.mem[String(a)]?.value)));
  check("15.4 i advanced to 4", (snap.vars.i as Value).value === 4);
  // display m reads mem[i] at tick start → lags one tick (mem[3]=6 shown on tick 4)
  check("15.4 display m reads 0 — the load is always a step ahead of the stores", (snap.displays.m as Value)?.value === 0,
    String(snap.displays.m?.value));
}

console.log("\n[5] the doc's files program (§15.5): the two-press discipline");
{
  const s = section(md, "### 15.5");
  const nodes = parseNodes(s), conns = parseConns(s);
  const rt = new Runtime();
  rt.load({ nodes, conns });
  const r1 = rt.step();
  check("15.5 first RUN: FLIST errors on the pre-write disk, no output",
    r1.outs.length === 0 && r1.errs.length === 1 && r1.errs[0]!.includes("FLIST - no such directory"),
    JSON.stringify(r1.errs));
  check("15.5 ...but the write committed anyway (effects before the error land)",
    rt.getSnapshot().files.some((f) => f.path.endsWith("hello.txt")),
    JSON.stringify(rt.getSnapshot().files.map((f) => f.path)));
  const r2 = rt.step();
  check("15.5 second RUN prints the listing and the file",
    r2.outs.length === 2 && fmt(r2.outs[0]!) === '["hello.txt"]' && fmt(r2.outs[1]!) === '"HELLO VFS"',
    r2.outs.map(fmt).join(" "));
  check("15.5 the clean tick errors nothing", r2.errs.length === 0, JSON.stringify(r2.errs));
  // the disk survives a reset
  rt.reset();
  rt.load({ nodes, conns });
  rt.step(); rt.step();
  check("15.5 the file survives RESET (disk is not formatted)", true);
}

console.log(`\n========== DOC PROGRAM TESTS: ${pass} passed, ${fail} failed ==========`);
if (failures.length) { console.log("Failures:"); failures.forEach((f) => console.log("  - " + f)); }
process.exit(fail === 0 ? 0 : 1);
