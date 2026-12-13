// Demo programs for the documentation site. Every program is a real POLIAC
// Program object, executable by the machine's own evaluator
// (src/shape-computer/evaluator.ts). Node coordinates come from the build
// tables in documentation.md (§15) so readers can rebuild them 1:1 in the
// real editor.

import type { Connection, Node, Program, Value } from "@/shape-computer/types";
import type { ComponentDef } from "@/shape-computer/graph";

const n = (id: string, kind: Node["kind"], x: number, y: number, extra: Partial<Node> = {}): Node => ({
  id, kind, x, y, ...extra,
});

const cn = (id: string, from: string, to: string, port?: Connection["port"]): Connection => ({
  id, from, to, ...(port ? { port } : {}),
});

const int = (v: number): Value => ({ valueType: "int", value: v });
const str = (v: string): Value => ({ valueType: "string", value: v });
const list = (...items: Value[]): Value => ({ valueType: "list", items });

// §2 / hero: the smallest program, 1 + 1
export const onePlusOne = (): Program => ({
  nodes: [
    n("v1", "value", 110, 170, { value: int(1) }),
    n("v2", "value", 110, 300, { value: int(1) }),
    n("add", "operator", 300, 235, { op: "add" }),
    n("pr", "print", 490, 235),
  ],
  conns: [
    cn("c1", "v1", "add", "A"),
    cn("c2", "v2", "add", "B"),
    cn("c3", "add", "pr"),
  ],
});

// §3 wave demo: read x through an add, a display and a print (no labels:
// a pure dataflow program, the whole graph runs every tick)
export const waveDemo = (): Program => ({
  nodes: [
    n("rx", "read", 110, 190, { name: "x" }),
    n("one", "value", 110, 320, { value: int(1) }),
    n("add", "operator", 300, 255, { op: "add" }),
    n("wx", "write", 490, 255, { name: "x" }),
    n("dx", "display", 300, 400, { name: "x" }),
  ],
  conns: [
    cn("c1", "rx", "add", "A"),
    cn("c2", "one", "add", "B"),
    cn("c3", "add", "wx"),
    cn("c4", "rx", "dx"),
  ],
});

// §13 / §15.1: the counter (library: counter)
export const counter = (): Program => ({
  nodes: [
    n("rx", "read", 100, 200, { name: "x" }),
    n("one", "value", 100, 320, { value: int(1) }),
    n("add", "operator", 280, 260, { op: "add" }),
    n("wx", "write", 460, 260, { name: "x" }),
    n("rx2", "read", 100, 420, { name: "x" }),
    n("dx", "display", 280, 420, { name: "x" }),
  ],
  conns: [
    cn("c1", "rx", "add", "A"),
    cn("c2", "one", "add", "B"),
    cn("c3", "add", "wx"),
    cn("c4", "rx2", "dx"),
  ],
});

// §8 / §15.2: a while loop (library: while)
export const whileLoop = (): Program => ({
  nodes: [
    n("lstart", "label", 80, 340, { name: "START" }),
    n("rx1", "read", 240, 300, { name: "x" }),
    n("five", "value", 240, 180, { value: int(5) }),
    n("cmp", "operator", 420, 260, { op: "lt" }),
    n("jif", "jumpif", 600, 260),
    n("lbody", "label", 80, 520, { name: "BODY" }),
    n("rx2", "read", 240, 520, { name: "x" }),
    n("one", "value", 240, 640, { value: int(1) }),
    n("inc", "operator", 420, 580, { op: "add" }),
    n("wx", "write", 600, 580, { name: "x" }),
    n("jmp", "jump", 780, 580),
    n("lend", "label", 80, 740, { name: "END" }),
    n("rx3", "read", 240, 740, { name: "x" }),
    n("dx", "display", 420, 740, { name: "x" }),
  ],
  conns: [
    cn("c1", "lstart", "rx1"),
    cn("c2", "rx1", "cmp", "A"),
    cn("c3", "five", "cmp", "B"),
    cn("c4", "cmp", "jif", "in"),
    cn("c5", "lbody", "jif", "A"),
    cn("c6", "lend", "jif", "B"),
    cn("c7", "lbody", "rx2"),
    cn("c8", "rx2", "inc", "A"),
    cn("c9", "one", "inc", "B"),
    cn("c10", "inc", "wx"),
    cn("c11", "inc", "jmp"),
    cn("c12", "lstart", "jmp", "A"),
    cn("c13", "lend", "rx3"),
    cn("c14", "rx3", "dx"),
  ],
});

// §11 / §15.3: steer with the keys (library: keymove)
export const keymove = (): Program => ({
  nodes: [
    n("kright", "in", 100, 200, { name: "KEY:RIGHT" }),
    n("rx", "read", 100, 320, { name: "x" }),
    n("add", "operator", 280, 260, { op: "add" }),
    n("wx", "write", 460, 260, { name: "x" }),
    n("rx2", "read", 100, 420, { name: "x" }),
    n("dx", "display", 280, 420, { name: "x" }),
    n("mid", "value", 100, 540, { value: int(32) }),
    n("xy", "xy", 280, 540),
  ],
  conns: [
    cn("c1", "kright", "add", "A"),
    cn("c2", "rx", "add", "B"),
    cn("c3", "add", "wx"),
    cn("c4", "rx2", "dx"),
    cn("c5", "rx2", "xy", "A"),
    cn("c6", "mid", "xy", "B"),
  ],
});

// §15.4: an array machine (library: array)
export const arrayMachine = (): Program => ({
  nodes: [
    n("ri", "read", 100, 200, { name: "i" }),
    n("two", "value", 100, 320, { value: int(2) }),
    n("mul", "operator", 280, 260, { op: "multiply" }),
    n("st", "store", 460, 260),
    n("ri2", "read", 100, 420, { name: "i" }),
    n("one", "value", 100, 540, { value: int(1) }),
    n("inc", "operator", 280, 480, { op: "add" }),
    n("wi", "write", 460, 480, { name: "i" }),
    n("ld", "load", 460, 620),
    n("dm", "display", 640, 620, { name: "m" }),
  ],
  conns: [
    cn("c1", "ri", "mul", "A"),
    cn("c2", "two", "mul", "B"),
    cn("c3", "mul", "st", "B"),
    cn("c4", "ri", "st", "A"),
    cn("c5", "ri2", "inc", "A"),
    cn("c6", "one", "inc", "B"),
    cn("c7", "inc", "wi"),
    cn("c8", "ri", "ld", "A"),
    cn("c9", "ld", "dm"),
  ],
});

// §12 / §15.5: files on disk (library: vfs)
export const vfs = (): Program => ({
  nodes: [
    n("p1", "value", 110, 200, { value: str("/docs/hello.txt") }),
    n("t1", "value", 110, 320, { value: str("HELLO VFS") }),
    n("fw", "file", 320, 260, { op: "write" }),
    n("p2", "value", 110, 460, { value: str("/docs") }),
    n("fl", "file", 320, 460, { op: "list" }),
    n("pr", "print", 520, 460),
    n("p3", "value", 110, 600, { value: str("/docs/hello.txt") }),
    n("fr", "file", 320, 600, { op: "read" }),
    n("pr2", "print", 520, 600),
  ],
  conns: [
    cn("c1", "p1", "fw", "A"),
    cn("c2", "t1", "fw", "B"),
    cn("c3", "p2", "fl", "A"),
    cn("c4", "fl", "pr"),
    cn("c5", "p3", "fr", "A"),
    cn("c6", "fr", "pr2"),
  ],
});

// §9: the typewriter, KEYEV:LAST printed every tick
export const typewriter = (): Program => ({
  nodes: [
    n("klast", "in", 130, 210, { name: "KEYEV:LAST" }),
    n("pr", "print", 360, 210),
    n("dx", "display", 360, 340, { name: "typed" }),
  ],
  conns: [
    cn("c1", "klast", "pr"),
    cn("c2", "klast", "dx"),
  ],
});

// §7: an array walk, i feeding load (the array pattern)
export const arrayPattern = (): Program => ({
  nodes: [
    n("i", "value", 110, 200, { value: int(3) }),
    n("ld", "load", 330, 200),
    n("out", "print", 530, 200),
  ],
  conns: [cn("c1", "i", "ld", "A"), cn("c2", "ld", "out")],
});

// §14: a circular dependency, the one structural error
export const cyclic = (): Program => ({
  nodes: [
    n("a", "value", 120, 210, { value: int(1) }),
    n("b", "operator", 320, 210, { op: "add" }),
    n("c", "operator", 520, 210, { op: "add" }),
  ],
  conns: [
    cn("c1", "a", "b", "A"),
    cn("c2", "b", "c", "A"),
    cn("c3", "c", "b", "B"),
  ],
});

// The 26 node kinds of the ISA (§6 reference gallery data)
export type GalleryEntry = {
  kind: Node["kind"];
  name: string;
  group: string;
  config?: string;
  ports: string;
  behavior: string;
  node: Node;
  defs?: ComponentDef[];             // chip definitions, for comp pin names
  note?: string;
};

const g = (
  kind: Node["kind"], name: string, group: string, ports: string, behavior: string,
  node: Partial<Node> = {}, config?: string, note?: string,
): GalleryEntry => ({
  kind, name, group, ports, behavior, config, note,
  node: { id: `g_${kind}${config ? `_${config}` : ""}`, kind, x: 170, y: 70, ...node },
});

// A tiny chip definition used by the §6 gallery: three pins in, two out.
const GAL_FULLADD: ComponentDef = {
  id: "gal_fulladd",
  name: "FULLADD",
  nodes: [
    { id: "ga", kind: "pin", x: 120, y: 90, dir: "in", name: "A" },
    { id: "gb", kind: "pin", x: 120, y: 150, dir: "in", name: "B" },
    { id: "gc", kind: "pin", x: 120, y: 210, dir: "in", name: "CI" },
    { id: "gs", kind: "pin", x: 320, y: 120, dir: "out", name: "S" },
    { id: "go", kind: "pin", x: 320, y: 180, dir: "out", name: "CO" },
  ],
  conns: [],
};

export const GALLERY: GalleryEntry[] = [
  // SOURCES
  g("value", "value", "SOURCES", "none, one output", "Seeds its configured constant every tick. The bottom of every dataflow.",
    { value: int(3) }, "any constant: int, number, string, list",
    "Circle size follows the value's magnitude. Edit by double-clicking."),
  g("read", "read", "SOURCES", "none, one output", "Produces a variable's value as it was at tick start. Unwritten names read int 0.",
    { name: "x" }, "variable name"),
  g("in", "in", "SOURCES", "none, one output", "Produces the current value of one hardware channel. Unknown channels read 0, never error.",
    { name: "KEY:RIGHT" }, "channel DEV:CHANNEL"),
  g("label", "label", "SOURCES", "none, one output", "Produces its own name as a string. Marks where execution is; the first label is the entry.",
    { name: "LOOP" }, "region name"),
  // COMPUTE
  g("operator", "operator", "COMPUTE", "A, B, one output", "Fires when both operands arrive and outputs the result. Shape encodes the op: square + and -, pentagon ×, star ÷, triangle comparisons.",
    { op: "add" }, "op: add sub multiply divide lt gt eq neq"),
  g("if", "if", "COMPUTE", "in, A, B, one output", "Outputs A when the condition is a non-zero number, B when it is zero.",
    {}, "no config", "The condition must be numeric. For control flow use jumpif."),
  g("load", "load", "COMPUTE", "A, one output", "Reads the value at the address on A, as of tick start. Int addresses a memory cell, a string names a variable.",
    {}, "no config"),
  g("file", "file", "COMPUTE", "A (path), B (data), one output", "Performs one disk operation and outputs its result.",
    { op: "write" }, "op: read write delete rename mkdir list exists"),
  // SINKS
  g("write", "write", "SINKS", "in", "Schedules a variable to hold the value, committed after the tick. Last write in a tick wins.",
    { name: "x" }, "variable name"),
  g("store", "store", "SINKS", "A (address), B (value)", "Writes to the computed address: int ≥ 0 memory cell, string variable.",
    {}, "no config"),
  g("print", "print", "SINKS", "in", "Appends the value to the OUTPUT strip of the current tick.",
    {}, "no config"),
  g("display", "display", "SINKS", "in", "Shows the value on the STAGE under its name and keeps it there across ticks.",
    { name: "x" }, "register name"),
  g("xy", "xy", "SINKS", "A (x), B (y)", "Moves the plotter to (x, y); the COMPUTER tab draws its trail. Position persists.",
    {}, "no config"),
  g("gfx", "gfx", "SINKS", "per op", "Emits one drawing command for the 64×64 screen, rasterized after the tick.",
    { op: "rect" }, "op: cls pen px rect line circle text"),
  // LOGIC
  g("gate", "gate", "LOGIC", "A, B, one output (not: in)", "A real Boolean truth table over strict 1-bit inputs. Values must be exactly 0 or 1; numeric truthiness belongs to if.",
    { op: "and" }, "op: and or not xor nand nor xnor"),
  g("dff", "dff", "LOGIC", "A (D), B (clk) → Q, nQ", "A flip-flop. Q reads the tick-start state; the capture commits at the tick boundary on the falling clock edge.",
    {}, "no config", "Clock feedback is legal circuitry, not a combinational cycle."),
  g("reg", "reg", "LOGIC", "A (data), B (load) → Q", "A flip-flop widened to a bus: captures A while load is 1, holds it otherwise. Width 1..32 bits.",
    { width: 8 }, "width in bits (1..32)"),
  g("mux", "mux", "LOGIC", "in (sel), A, B, one output", "A 1-bit selector: sel 0 passes A, sel 1 passes B. Data can be words or buses.",
    {}, "no config"),
  g("demux", "demux", "LOGIC", "in (data), A (sel) → Y0, Y1", "Routes the input to one of two outputs; the other reads 0. The write-select of a register file.",
    {}, "no config"),
  // BUS
  g("split", "split", "BUS", "in (bus) → b0 … bn", "Breaks one bus into its individual bits, LSB first. The input wire must be exactly width bits wide.",
    { width: 8 }, "width in bits (1..32)"),
  g("join", "join", "BUS", "A (low), B (high), one output", "Assembles a wider bus from two fields. The result width is the sum of the two declared wire widths.",
    {}, "no config", "Both input wires must declare widths."),
  g("slice", "slice", "BUS", "in (bus), one output", "Taps a width-bit field starting at index, without splitting the rest of the bus. The input must be at least index + width bits.",
    { width: 3, index: 3 }, "width, index"),
  // CHIPS
  g("pin", "pin", "CHIPS", "in, one output", "A chip's boundary leg. In a definition it is where data enters or leaves; expansion keeps it as a real pass-through element.",
    { dir: "in", name: "A" }, "name, dir: in / out"),
  { ...g("comp", "comp", "CHIPS", "resolved from the definition", "An instance of a chip definition: ordinary gates and wires with a name. Double-click it in the editor to inspect and edit the circuitry.",
    { ref: "gal_fulladd" }, "ref: a definition"), defs: [GAL_FULLADD] },
  // CONTROL
  g("jump", "jump", "CONTROL", "in (activation), A (target)", "Next tick, execution continues at the target label's region.",
    {}, "no config"),
  g("jumpif", "jumpif", "CONTROL", "in (condition), A (true), B (false, optional)", "Jumps to A on a non-zero condition, to B on zero. A missing B with a zero condition halts the program.",
    {}, "no config"),
];
