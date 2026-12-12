// .pol format test suite (BASELINE §21).
// Covers: encode/decode round trips (all demos + hand-built edge cases),
// byte-level stability, exact position/connection preservation, invalid
// and unsupported files, the built-in application files on disk, and the
// manifest schema. Run: bun scripts/scs-tests.ts

import { readFileSync, existsSync } from "node:fs";
import { decode, encode, FORMAT_MAGIC, KIND_CODES, OP_CODES, ScsError, crc32, type ProgramMeta, type ScsFile } from "../src/shape-computer/scs";
import { OPERATORS, FILE_OPS, GATE_OPS, GFX_OPS } from "../src/shape-computer/isa";
import { DEMOS } from "../src/shape-computer/demos";
import type { Node, Program, Value } from "../src/shape-computer/types";

let pass = 0, fail = 0;
const failures: string[] = [];
function check(name: string, cond: boolean, detail = "") {
  if (cond) { pass++; console.log(`  PASS  ${name}`); }
  else { fail++; failures.push(name + (detail ? ` — ${detail}` : "")); console.log(`  FAIL  ${name}${detail ? " — " + detail : ""}`); }
}

// deep equality treating absent and undefined-valued keys as the same
// (the decoder canonicalizes `name: ""` / no value / no op to absent)
function deepEqual(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (typeof a !== "object" || typeof b !== "object" || a === null || b === null) return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  const ka = Object.keys(a as object).filter((k) => (a as Record<string, unknown>)[k] !== undefined);
  const kb = Object.keys(b as object).filter((k) => (b as Record<string, unknown>)[k] !== undefined);
  if (ka.length !== kb.length || !ka.every((k) => kb.includes(k))) return false;
  return ka.every((k) => deepEqual((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k]));
}
const eq = (name: string, a: unknown, b: unknown) =>
  check(name, deepEqual(a, b), `got ${JSON.stringify(a)?.slice(0, 90)} want ${JSON.stringify(b)?.slice(0, 90)}`);

const META: ProgramMeta = { title: "TEST", desc: "test program", created: 1764547200000 };
const iv = (v: number): Value => ({ valueType: "int", value: v });
const nv = (v: number): Value => ({ valueType: "number", value: v });
const sv = (v: string): Value => ({ valueType: "string", value: v });
const lv = (items: Value[]): Value => ({ valueType: "list", items });
const node = (id: string, kind: Node["kind"], x: number, y: number, extra: Partial<Node> = {}): Node => ({ id, kind, x, y, ...extra });

console.log("\n[1] format tables pinned to the ISA");
check(`KIND_CODES covers all 26 ISA kinds (16 v1 + 10 v2)`, KIND_CODES.length === 26 &&
  ["value","operator","print","read","write","in","load","store","file","if","label","jump","jumpif","display","xy","gfx",
   "gate","dff","reg","mux","demux","split","join","slice","pin","comp"].every((k) => KIND_CODES.includes(k)));
check("the v1 kind table is UNCHANGED in order (v1 files decode identically)",
  JSON.stringify(KIND_CODES.slice(0, 16)) === JSON.stringify(["value","operator","print","read","write","in","load","store","file","if","label","jump","jumpif","display","xy","gfx"]));
check(`OP_CODES.operator pinned to isa.OPERATORS`, JSON.stringify(OP_CODES.operator) === JSON.stringify(OPERATORS));
check(`OP_CODES.file pinned to isa.FILE_OPS`, JSON.stringify(OP_CODES.file) === JSON.stringify(FILE_OPS));
check(`OP_CODES.gfx pinned to isa.GFX_OPS`, JSON.stringify(OP_CODES.gfx) === JSON.stringify(GFX_OPS));
check(`OP_CODES.gate pinned to isa.GATE_OPS`, JSON.stringify(OP_CODES.gate) === JSON.stringify(GATE_OPS));
check(`crc32 known vector ("123456789" → 0xCBF43926)`, crc32(new TextEncoder().encode("123456789")) === 0xcbf43926);

console.log("\n[2] round trip every demo program (the whole library)");
for (const d of DEMOS) {
  const bytes = encode(d.program, { title: d.name, desc: "", created: META.created });
  const back = decode(bytes);
  eq(`demo "${d.id}": nodes round trip exactly`, back.program.nodes, d.program.nodes);
  eq(`demo "${d.id}": conns round trip exactly (ids, endpoints, ports)`, back.program.conns, d.program.conns);
  eq(`demo "${d.id}": metadata round trip`, back.meta, { title: d.name, desc: "", created: META.created });
  const again = encode(back.program, back.meta);
  check(`demo "${d.id}": re-encode of the decode is byte-identical (canonical)`,
    bytes.length === again.length && bytes.every((b, i) => b === again[i]));
}
check("every one of the 26 node kinds appears in the demo library (top level or inside a chip)",
  KIND_CODES.every((k) => DEMOS.some((d) =>
    d.program.nodes.some((n) => n.kind === k) ||
    (d.program.components ?? []).some((def) => def.nodes.some((n) => n.kind === k)))),
  KIND_CODES.filter((k) => !DEMOS.some((d) =>
    d.program.nodes.some((n) => n.kind === k) ||
    (d.program.components ?? []).some((def) => def.nodes.some((n) => n.kind === k)))).join(","));

console.log("\n[3] edge cases: positions, ports, values");
{
  // exact f64 position round trip — including non-integer coordinates
  const xs = [0, 1, 123.4567890123, -42.75, 1e10 + 0.5, 65536.125];
  const p: Program = { nodes: xs.map((x, i) => node(`n${i}`, "value", x, -x, { value: iv(i) })), conns: [] };
  const back = decode(encode(p, META));
  eq("non-integer positions round trip bit-exactly", back.program.nodes.map((n) => n.x), xs);
  eq("negative mirrored positions round trip", back.program.nodes.map((n) => n.y), xs.map((x) => -x));

  // every port form + absent port
  const pc: Program = {
    nodes: [node("a", "value", 0, 0, { value: iv(1) }), node("b", "value", 0, 40, { value: iv(2) }), node("op", "operator", 100, 0, { op: "add" })],
    conns: [
      { id: "cA", from: "a", to: "op", port: "A" },
      { id: "cB", from: "b", to: "op", port: "B" },
      { id: "cC", from: "a", to: "op", port: "C" },
      { id: "cI", from: "a", to: "op", port: "in" },
      { id: "cN", from: "b", to: "op" }, // absent port
    ],
  };
  eq("all port references (A/B/C/in/absent) round trip", decode(encode(pc, META)).program.conns, pc.conns);

  // values of every type, nested lists, unicode, empty string, big ints
  const vals: Value[] = [iv(0), iv(-17), iv(2 ** 40 + 7), nv(3.141592653589793), nv(-0.5), sv(""), sv("HELLO"), sv("日本語 — §20 ✓"), lv([]), lv([iv(1), nv(2.5), sv("x")]), lv([lv([lv([iv(9)])]), iv(1)])];
  const pv: Program = { nodes: vals.map((v, i) => node(`v${i}`, "value", i * 60, 0, { value: v })), conns: [] };
  eq("every value type round trips (nested lists, unicode, empty string, 2^40)", decode(encode(pv, META)).program.nodes.map((n) => n.value), vals);

  // every op on every op-carrying kind
  const ops: Node[] = [
    ...OPERATORS.map((op, i) => node(`o${i}`, "operator", i * 60, 0, { op })),
    ...FILE_OPS.map((op, i) => node(`f${i}`, "file", i * 60, 100, { op })),
    ...GFX_OPS.map((op, i) => node(`g${i}`, "gfx", i * 60, 200, { op })),
  ];
  const pop: Program = { nodes: ops, conns: [] };
  eq("every operator/file/gfx op round trips", decode(encode(pop, META)).program.nodes, ops);

  // names: absent, short, and the in-channel form
  const np: Program = { nodes: [node("r", "read", 0, 0, { name: "x" }), node("i", "in", 0, 60, { name: "KEY:RIGHT" }), node("l", "label", 0, 120, { name: "LOOP" }), node("v", "value", 0, 180, { value: iv(1) })], conns: [] };
  eq("node names (absent → canonical) round trip", decode(encode(np, META)).program.nodes, np.nodes);

  // determinism: same input, same bytes — twice
  const b1 = encode(pc, META), b2 = encode(pc, META);
  check("encoding is deterministic (same bytes twice)", b1.length === b2.length && b1.every((b, i) => b === b2[i]));
  check("magic + version are where the spec says (pure-v1 program → version 1)",
    String.fromCharCode(...Array.from(b1.slice(0, 4))) === FORMAT_MAGIC && new DataView(b1.buffer, b1.byteOffset).getUint16(4, true) === 1);
  // a program using v2 features gets version 2
  const v2p: Program = {
    nodes: [node("a", "gate", 0, 0, { op: "and" }), node("v", "value", 0, 40, { value: iv(1) }), node("p", "print", 200, 0)],
    conns: [{ id: "c1", from: "v", to: "a", port: "A" }, { id: "c2", from: "a", to: "p", width: 1 }],
  };
  check("a v2-feature program is written as version 2",
    new DataView(encode(v2p, META).buffer).getUint16(4, true) === 2);
  // compactness: the binary beats JSON of the same program
  const json = new TextEncoder().encode(JSON.stringify({ program: pc, meta: META }));
  check("binary is more compact than plain JSON for the same program", b1.length < json.length, `scs=${b1.length}B json=${json.length}B`);
}

console.log("\n[4] invalid and unsupported files are rejected (never a partial load)");
{
  const good = encode(DEMOS[0]!.program, META);
  const mustThrow = (name: string, bytes: Uint8Array, want: string) => {
    try { decode(bytes); check(name, false, "decode succeeded — should have thrown"); }
    catch (e) { check(name, e instanceof ScsError && e.message.includes(want), String((e as Error).message)); }
  };
  mustThrow("random bytes are not SCS files", new Uint8Array(64), "not an SCS file");
  mustThrow("too short", good.slice(0, 10), "too short");
  {
    const bad = new Uint8Array(good); bad.set([0x53, 0x43, 0x53, 0x51], 0); // "SCSQ"
    mustThrow("bad magic", bad, "bad magic");
  }
  {
    const bad = new Uint8Array(good); new DataView(bad.buffer).setUint16(4, 3, true);
    mustThrow("future version (v3) rejected with a clear message", bad, "unsupported format version 3");
  }
  {
    const bad = new Uint8Array(good); new DataView(bad.buffer).setUint16(4, 0, true);
    mustThrow("version 0 rejected", bad, "unsupported format version 0");
  }
  {
    const bad = new Uint8Array(good); new DataView(bad.buffer).setUint16(6, 1, true);
    mustThrow("reserved flag bits rejected", bad, "unknown flags");
  }
  {
    const bad = new Uint8Array(good); bad[bad.length - 5] ^= 0xff; // flip a payload byte
    mustThrow("flipped byte → CRC mismatch", bad, "CRC mismatch");
  }
  mustThrow("truncated payload (CRC kept) fails", good.slice(0, good.length - 5), "CRC mismatch");
  {
    const bad = new Uint8Array(good.length + 4);
    bad.set(good);
    const dv = new DataView(bad.buffer);
    dv.setUint32(bad.length - 4, crc32(bad, 4, bad.length - 4), true); // re-CRC with garbage appended
    bad[good.length - 4] = 0x41; // one trailing byte inside the new payload
    const fixed = new Uint8Array(bad);
    new DataView(fixed.buffer).setUint32(fixed.length - 4, crc32(fixed, 4, fixed.length - 4), true);
    mustThrow("trailing bytes after the program rejected", fixed, "trailing bytes");
  }
  {
    // a structurally invalid graph: conn to a node that does not exist
    const bad: Program = { nodes: [node("a", "value", 0, 0, { value: iv(1) })], conns: [{ id: "c", from: "a", to: "ghost", port: "A" }] };
    try { encode(bad, META); check("encode refuses dangling connections", false, "encode succeeded"); }
    catch (e) { check("encode refuses dangling connections", e instanceof ScsError && e.message.includes("unknown node"), String(e)); }
    const dup: Program = { nodes: [node("a", "value", 0, 0), node("a", "value", 10, 10)], conns: [] };
    try { encode(dup, META); check("encode refuses duplicate node ids", false, "encode succeeded"); }
    catch (e) { check("encode refuses duplicate node ids", e instanceof ScsError && e.message.includes("duplicate"), String(e)); }
  }
  {
    // hand-built malformed payloads: valid magic/version/CRC, broken body
    const craft = (payload: number[]) => {
      const w = new Uint8Array(8 + payload.length + 4);
      for (let i = 0; i < 4; i++) w[i] = FORMAT_MAGIC.charCodeAt(i);
      new DataView(w.buffer).setUint16(4, 1, true);
      new DataView(w.buffer).setUint16(6, 0, true);
      w.set(payload, 8);
      new DataView(w.buffer).setUint32(w.length - 4, crc32(w, 4, w.length - 4), true);
      return w;
    };
    const vstr = (s: string) => { const b = new TextEncoder().encode(s); return [b.length, ...b]; }; // 1-byte len varint
    // title, desc, created, nodeCount=1, then a bad kind code (26 = beyond the table)
    mustThrow("unknown node kind code rejected", craft([...vstr("T"), ...vstr(""), ...f64(0), 1, ...vstr("n"), 26]), "unknown node kind code");
    // a v2-only kind in a v1 file is refused, not silently accepted
    mustThrow("v2 kind code in a v1 file rejected", craft([...vstr("T"), ...vstr(""), ...f64(0), 1, ...vstr("n"), 16]), "requires format v2");
    // op on a kind that cannot carry one: kind 0 (value) with op code 0
    mustThrow("op on a non-op kind rejected", craft([...vstr("T"), ...vstr(""), ...f64(0), 1, ...vstr("n"), 0, ...f64(0), ...f64(0), 0, ...vstr(""), 0, 0]), "cannot carry an op");
    // unknown op code for operator (kind 1, op code 8)
    mustThrow("unknown op code rejected", craft([...vstr("T"), ...vstr(""), ...f64(0), 1, ...vstr("n"), 1, ...f64(0), ...f64(0), 8, ...vstr(""), 0, 0]), "unknown op code");
    // unknown value type code (node with hasValue=1, type 9)
    mustThrow("unknown value type code rejected", craft([...vstr("T"), ...vstr(""), ...f64(0), 1, ...vstr("n"), 0, ...f64(0), ...f64(0), 255, ...vstr(""), 1, 9]), "unknown value type code");
    // unknown port code on a conn
    mustThrow("unknown port code rejected", craft([...vstr("T"), ...vstr(""), ...f64(0), 1, ...vstr("n"), 0, ...f64(0), ...f64(0), 255, ...vstr(""), 0, 1, ...vstr("c"), ...vstr("n"), ...vstr("n"), 7]), "unknown port code");
    // malformed UTF-8 in a node id (0xC3 0x28 is invalid)
    mustThrow("malformed UTF-8 rejected", craft([...vstr("T"), ...vstr(""), ...f64(0), 1, 2, 0xc3, 0x28, 0, ...f64(0), ...f64(0), 255, 0, 0]), "malformed UTF-8");
    // implausible list length: count far beyond remaining bytes
    mustThrow("implausible list length rejected", craft([...vstr("T"), ...vstr(""), ...f64(0), 1, ...vstr("n"), 0, ...f64(0), ...f64(0), 255, ...vstr(""), 1, 3, 0x81, 0xff, 0xff, 0x7f, 0, 0, 0, 0, 0, 0, 0, 0]), "implausible list length");
    // dangling conn on decode (encode refuses it, so craft it)
    mustThrow("dangling connection endpoints rejected on decode", craft([...vstr("T"), ...vstr(""), ...f64(0), 1, ...vstr("n"), 0, ...f64(0), ...f64(0), 255, ...vstr(""), 0, 1, ...vstr("c"), ...vstr("n"), ...vstr("ghost"), 0]), "unknown node");
  }
}

console.log("\n[5] built-in application files on disk (public/pol)");
{
  const manifestPath = "public/pol/manifest.json";
  check("manifest.json exists", existsSync(manifestPath));
  if (existsSync(manifestPath)) {
    const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
    check("manifest has version and apps", manifest.version === 1 && Array.isArray(manifest.apps) && manifest.apps.length === DEMOS.length, `apps=${manifest.apps?.length}`);
    const cats = new Set(manifest.apps.map((a: { cat: string }) => a.cat));
    check("manifest covers all five categories",
      ["getting-started", "simulations", "games", "applications", "operating-systems"].every((c) => cats.has(c)), [...cats].join(","));
    const ids = new Set<string>();
    for (const app of manifest.apps as Array<{ id: string; name: string; desc: string; cat: string; file: string }>) {
      ids.add(app.id);
      check(`manifest entry "${app.id}" is complete (name/desc/cat/file)`,
        !!app.name && !!app.desc && !!app.cat && !!app.file);
      const path = `public/pol/${app.file}`;
      if (!existsSync(path)) { check(`file ${app.file} exists`, false, path); continue; }
      const bytes = new Uint8Array(readFileSync(path));
      let f: ScsFile | null = null;
      try { f = decode(bytes); } catch (e) { check(`file ${app.file} decodes`, false, String(e)); continue; }
      const demo = DEMOS.find((d) => d.id === app.id);
      check(`file ${app.file} decodes`, !!f && !!demo);
      if (f && demo) {
        eq(`"${app.id}": the .pol file is the demo program (nodes)`, f.program.nodes, demo.program.nodes);
        eq(`"${app.id}": the .pol file is the demo program (conns)`, f.program.conns, demo.program.conns);
        check(`"${app.id}": file metadata matches the manifest`,
          f.meta.title === app.name && f.meta.desc === app.desc, `title="${f.meta.title}" desc="${f.meta.desc}"`);
      }
    }
    check("every demo has a manifest entry", ids.size === DEMOS.length && DEMOS.every((d) => ids.has(d.id)));
    // save → reopen → save again: the on-disk bytes survive a full cycle
    const first = manifest.apps[0] as { file: string };
    const bytes = new Uint8Array(readFileSync(`public/pol/${first.file}`));
    const round = encode(decode(bytes).program, decode(bytes).meta);
    check(`"${first.file}": save → reopen → re-save is byte-identical`,
      bytes.length === round.length && bytes.every((b, i) => b === round[i]));
  }
}

function f64(v: number): number[] {
  const d = new DataView(new ArrayBuffer(8));
  d.setFloat64(0, v, true);
  return Array.from(new Uint8Array(d.buffer));
}

console.log("\n[6] v2 features: buses, logic, chips — round trips and malformed inputs");
{
  // every v2 kind with its config
  const hwNodes: Node[] = [
    node("g1", "gate", 0, 0, { op: "and" }),
    node("g2", "gate", 60, 0, { op: "not" }),
    node("q", "dff", 120, 0),
    node("r", "reg", 180, 0, { width: 8 }),
    node("m", "mux", 240, 0),
    node("dm", "demux", 300, 0),
    node("sp", "split", 360, 0, { width: 8 }),
    node("j", "join", 420, 0),
    node("sl", "slice", 480, 0, { width: 4, index: 4 }),
    node("pi", "pin", 540, 0, { dir: "in", name: "A" }),
    node("po", "pin", 600, 0, { dir: "out", name: "SUM" }),
  ];
  const hw: Program = {
    nodes: [
      ...hwNodes,
      node("inst", "comp", 700, 0, { ref: "chipX" }),
      node("v1", "value", 0, 120, { value: iv(5) }),
      node("v2", "value", 0, 180, { value: iv(3) }),
    ],
    conns: [
      { id: "c1", from: "v1", to: "g1", port: "A" },
      { id: "c2", from: "v2", to: "g1", port: "B" },
      { id: "c3", from: "g1", to: "po", port: "in", fromPort: "out", width: 1 },
      { id: "c4", from: "v1", to: "r", port: "A", width: 8 },
      { id: "c5", from: "inst", to: "po", port: "in", fromPort: "SUM" },
      { id: "c6", from: "v2", to: "inst", port: "A" },
      { id: "c7", from: "v1", to: "inst", port: "IN1", width: 4 },
    ],
    components: [{
      id: "chipX", name: "XOR2",
      nodes: [
        node("a", "pin", 0, 0, { dir: "in", name: "A" }),
        node("b", "pin", 0, 60, { dir: "in", name: "B" }),
        node("x", "gate", 160, 30, { op: "xor" }),
        node("s", "pin", 300, 30, { dir: "out", name: "SUM" }),
      ],
      conns: [
        { id: "i1", from: "a", to: "x", port: "A" },
        { id: "i2", from: "b", to: "x", port: "B" },
        { id: "i3", from: "x", to: "s", port: "in" },
      ],
    }],
  };
  const back = decode(encode(hw, META));
  eq("v2 nodes round trip (kinds, ops, widths, index, dir, ref)", back.program.nodes, hw.nodes);
  eq("v2 connections round trip (named pins, fromPort, bus width)", back.program.conns, hw.conns);
  eq("component definition round trips (nodes + conns + id + name)", back.program.components, hw.components);
  const again = encode(back.program, back.meta);
  check("v2 re-encode is byte-identical", again.every((b, i) => b === encode(hw, META)[i]) && again.length === encode(hw, META).length);
  check("v2 decode is accepted (FORMAT_VERSION = 2 files read)", new DataView(encode(hw, META).buffer).getUint16(4, true) === 2);

  // malformed widths and invalid component refs must throw, never discard
  const badWidth: Program = {
    nodes: [node("r", "reg", 0, 0, { width: 33 }), node("p", "print", 100, 0)],
    conns: [],
  };
  try { encode(badWidth, META); check("encode refuses width 33", false, "no throw"); }
  catch (e) { check("encode refuses width 33", e instanceof ScsError && /invalid width/.test((e as Error).message), String(e)); }
  const badConnWidth: Program = {
    nodes: [node("a", "value", 0, 0, { value: iv(1) }), node("p", "print", 100, 0)],
    conns: [{ id: "c", from: "a", to: "p", width: 99 }],
  };
  try { encode(badConnWidth, META); check("encode refuses bus width 99 on a wire", false, "no throw"); }
  catch (e) { check("encode refuses bus width 99 on a wire", e instanceof ScsError && /invalid bus width/.test((e as Error).message), String(e)); }
  const badRef: Program = {
    nodes: [node("inst", "comp", 0, 0, { ref: "ghost" })],
    conns: [],
  };
  try { encode(badRef, META); check("encode refuses an unknown component reference", false, "no throw"); }
  catch (e) { check("encode refuses an unknown component reference", e instanceof ScsError && /unknown component/.test((e as Error).message), String(e)); }
  // an invalid reference must also be rejected when it arrives from disk
  const forged = encode(hw, META);
  const text = new TextEncoder().encode("chipX");
  const ghostBytes = new Uint8Array(forged);
  // flip one byte of the ref inside the file (CRC re-fixes it, so the
  // structural validator — not the CRC — is what catches it)
  const idx = ghostBytes.findIndex((_, i) => ghostBytes.slice(i, i + 5).every((b, j) => b === text[j]));
  check("the reference 'chipX' really is in the file", idx >= 0);
  if (idx >= 0) {
    ghostBytes[idx] = 0x63; // chipX → shipX? (ASCII: c→c? set to 's' = 0x73)
    ghostBytes[idx] = 0x73; // 's' — now the ref is "shipX", a missing definition
    new DataView(ghostBytes.buffer).setUint32(ghostBytes.length - 4, crc32(ghostBytes, 4, ghostBytes.length - 4), true);
    try { decode(ghostBytes); check("decode refuses a dangling component reference", false, "no throw"); }
    catch (e) { check("decode refuses a dangling component reference", e instanceof ScsError && /unknown component/.test((e as Error).message), String(e)); }
  }
}

console.log(`\n========== SCS FORMAT TESTS: ${pass} passed, ${fail} failed ==========`);
if (failures.length) { console.log("Failures:"); failures.forEach((f) => console.log("  - " + f)); }
process.exit(fail === 0 ? 0 : 1);
