// The .pol format — POLIAC Serialized program (BASELINE §21).
//
// (Historical note: the on-wire binary magic is "SCSP" and the internal
// module is still scs.ts; the user-facing file extension is .pol and the
// product is POLIAC. The format itself is unchanged.)
//
// A compact, versioned BINARY serialization of the complete editable 2D
// node program: node kinds and unique ids, node configuration (values,
// ops, names), EXACT canvas positions (f64, bit-preserving), connections
// with port references, program metadata, and a trailing CRC32. Spec:
// docs/SCS-FORMAT.md.
//
// Design rules:
//   - PURE module: no DOM, no React, no runtime imports — the format is
//     independent of the editor's internals. It runs in bun (tests, the
//     build script) and in the browser (open/export/save) alike.
//   - The code tables below are the FORMAT's own frozen enums. They are
//     pinned to the current ISA (isa.ts) by tests, not by imports — a new
//     node kind or op added to the ISA without bumping this format fails
//     the pinning test loudly instead of silently corrupting files.
//   - Forward migration: readers accept only their own version and below,
//     reject unknown flags and trailing bytes. Future changes bump
//     FORMAT_VERSION; v1 files stay readable forever.
//   - Deterministic: encode(program, meta) is a pure function — the same
//     program and metadata always produce the same bytes (no hidden
//     timestamps), so rebuilds are byte-stable and files diff cleanly.
//   - No screenshots, no flattened graphs: the decoded result is the
//     editable { nodes, conns } program, 1:1.
//
// Layout (little-endian, "varint" = unsigned LEB128):
//   [0..4)   magic "SCSP"
//   [4..6)   u16 format version (1)
//   [6..8)   u16 flags (0 — any set bit is reserved and rejected)
//   [8..)    payload:
//              meta:    title(str), desc(str), created(f64 epoch ms)
//              nodes:   varint count, then per node:
//                         id(str), kind(u8), x(f64), y(f64),
//                         op(u8 — index into the kind's op table, 0xFF = none),
//                         name(str — "" canonicalizes "absent"),
//                         hasValue(u8) + value(type u8 + payload)
//              conns:   varint count, then per conn:
//                         id(str), from(str), to(str),
//                         port(u8 — 0=A 1=B 2=C 3=in, 0xFF = none)
//   [end-4)  u32 crc32 over bytes [4, end-4)
//
// Value payloads: int → f64 (stored rounded, the evaluator's int
// semantics — JS ints ARE doubles, so the host range is the file range);
// number → f64; string → str; list → varint count + items.

import type { ComponentDef, Node, Program, Value, ValueType } from "./types";

export const FORMAT_MAGIC = "SCSP";
export const FORMAT_VERSION = 2;
// v1 is still fully readable forever, and the encoder EMITS v1 bytes
// whenever the program uses only v1 features — existing .pol files stay
// byte-identical. New kinds, declared bus widths, named pins, or chip
// definitions select v2 automatically.
const V1_KIND_COUNT = 16;
const MAX_BUS_WIDTH = 32; // the format's own rule, pinned to the ISA by tests

// ---- the format's frozen code tables (pinned to the ISA by tests) ----
// Exported for the pinning tests and tooling — order is part of the spec.

// NodeKind codes. Order is part of the v1 spec — append-only.
export const KIND_CODES: readonly string[] = [
    "value",    // 0
    "operator", // 1
    "print",    // 2
    "read",     // 3
    "write",    // 4
    "in",       // 5
    "load",     // 6
    "store",    // 7
    "file",     // 8
    "if",       // 9
    "label",    // 10
    "jump",     // 11
    "jumpif",   // 12
    "display",  // 13
    "xy",       // 14
    "gfx",      // 15
    // v2 (ISA v3) — appended, never reordered
    "gate",     // 16 — 1-bit Boolean ops (OP_CODES.gate)
    "dff",      // 17 — D flip-flop: Q/nQ, clk-driven capture
    "reg",      // 18 — clocked register, declared width
    "mux",      // 19
    "demux",    // 20
    "split",    // 21 — bus → one 1-bit pin per bit
    "join",     // 22 — two buses → one wider bus
    "slice",    // 23 — bit-field tap
    "pin",      // 24 — a chip's boundary leg
    "comp",     // 25 — a component instance (ref = definition id)
];

// Op tables per op-carrying kind. Order is part of the v1 spec.
export const OP_CODES: Readonly<Record<string, readonly string[]>> = {
    operator: ["add", "sub", "multiply", "divide", "lt", "gt", "eq", "neq"],
    file: ["read", "write", "delete", "rename", "mkdir", "list", "exists"],
    gfx: ["cls", "pen", "px", "rect", "line", "circle", "text"],
    gate: ["and", "or", "not", "xor", "nand", "nor", "xnor"],
};

// Value type codes. Order is part of the v1 spec.
export const VALUE_CODES: readonly ValueType[] = ["int", "number", "string", "list"];

// Connection port codes. 0xFF = no port. Order is part of the v1 spec.
export const PORT_CODES: readonly string[] = ["A", "B", "C", "in"];
const NO_CODE = 0xff;
// v2 only: the port is a NAMED pin (a component's leg) — a string follows
const NAMED_PORT = 0xfe;

// The kinds that may carry an op at all (isa.ts roles; enforced on decode).
const OP_KINDS = new Set(["operator", "file", "gfx", "gate"]);

// Sanity bounds — a decoder must never trust counts in the file.
const MAX_DEPTH = 64; // nested list values

// ---- program metadata (carried in the file, surfaced by the editor) ----

export type ProgramMeta = {
    title: string;   // program name (shows in the editor + library)
    desc: string;    // one-line description ("" = none)
    created: number; // epoch ms — fixed by the SAVE path, never auto-filled
};

export type ScsFile = { program: Program; meta: ProgramMeta };

class ScsError extends Error {
    constructor(msg: string) { super(`ERROR: SCS - ${msg}`); this.name = "ScsError"; }
}
export { ScsError };

// ---- low-level encoding helpers ----

class Writer {
    private buf: number[] = [];
    // Uint8Array<ArrayBuffer>: a fresh full buffer — a valid BlobPart for
    // the browser download path (TS 5.7 ArrayBuffer generics)
    bytes(): Uint8Array<ArrayBuffer> { return new Uint8Array(this.buf); }
    get length(): number { return this.buf.length; }
    raw(...b: number[]) { for (const x of b) this.buf.push(x); }
    u8(v: number) { this.buf.push(v & 0xff); }
    u16(v: number) { this.buf.push(v & 0xff, (v >>> 8) & 0xff); }
    u32(v: number) { this.buf.push(v & 0xff, (v >>> 8) & 0xff, (v >>> 16) & 0xff, (v >>> 24) & 0xff); }
    f64(v: number) {
        const tmp = new DataView(new ArrayBuffer(8));
        tmp.setFloat64(0, v, true); // exact bit round-trip of every JS number
        for (let i = 0; i < 8; i++) this.buf.push(tmp.getUint8(i));
    }
    varint(v: number) {
        if (!Number.isInteger(v) || v < 0) throw new ScsError(`varint out of range (${v})`);
        let x = v;
        while (x >= 0x80) { this.buf.push((x & 0x7f) | 0x80); x = Math.floor(x / 128); }
        this.buf.push(x);
    }
    str(s: string) {
        const b = new TextEncoder().encode(s);
        this.varint(b.length);
        for (const x of b) this.buf.push(x);
    }
}

// ---- low-level decoding helpers (strict: every read is bounds-checked) ----

class Reader {
    private pos: number;
    // start: first payload byte (after magic+version+flags); end:
    // exclusive — the CRC trailer is never parsed as payload
    constructor(private readonly buf: Uint8Array, start: number, private readonly end: number) { this.pos = start; }
    get offset(): number { return this.pos; }
    private take(n: number): number {
        if (this.pos + n > this.end) throw new ScsError("truncated file");
        const p = this.pos; this.pos += n; return p;
    }
    u8(): number { return this.buf[this.take(1)]; }
    u16(): number { const p = this.take(2); return this.buf[p] | (this.buf[p + 1] << 8); }
    u32(): number { const p = this.take(4); return (this.buf[p] | (this.buf[p + 1] << 8) | (this.buf[p + 2] << 16) | (this.buf[p + 3] << 24)) >>> 0; }
    f64(): number { const p = this.take(8); return new DataView(this.buf.buffer, this.buf.byteOffset + p, 8).getFloat64(0, true); }
    varint(): number {
        let v = 0, shift = 0;
        for (;;) {
            const b = this.u8();
            v += (b & 0x7f) * Math.pow(2, shift); // exact for large varints
            if ((b & 0x80) === 0) return v;
            shift += 7;
            if (shift > 35) throw new ScsError("malformed varint (too long)");
        }
    }
    str(): string {
        const len = this.varint();
        if (len > this.end - this.pos) throw new ScsError("implausible string length");
        const p = this.take(len);
        // fatal: invalid UTF-8 is a malformed file, not silent mojibake
        try {
            return new TextDecoder("utf-8", { fatal: true }).decode(this.buf.subarray(p, p + len));
        } catch {
            throw new ScsError("malformed UTF-8 string");
        }
    }
    done(): boolean { return this.pos === this.end; }
    rest(): number { return this.end - this.pos; }
}

// ---- CRC32 (IEEE, reflected, table-based) ----

const CRC_TABLE = (() => {
    const t = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
        let c = n;
        for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
        t[n] = c >>> 0;
    }
    return t;
})();

export function crc32(b: Uint8Array, from = 0, to = b.length): number {
    let c = 0xffffffff;
    for (let i = from; i < to; i++) c = CRC_TABLE[(c ^ b[i]) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
}

// ---- value codec ----

function encodeValue(w: Writer, v: Value, depth: number) {
    const t = VALUE_CODES.indexOf(v.valueType);
    if (t < 0) throw new ScsError(`unknown value type "${v.valueType}"`);
    w.u8(t);
    switch (v.valueType) {
        case "int":
            w.f64(Math.round(Number(v.value ?? 0)));
            return;
        case "number":
            w.f64(Number(v.value ?? 0));
            return;
        case "string":
            w.str(String(v.value ?? ""));
            return;
        case "list": {
            if (depth >= MAX_DEPTH) throw new ScsError(`list nesting deeper than ${MAX_DEPTH}`);
            const items = v.items ?? [];
            w.varint(items.length);
            for (const item of items) encodeValue(w, item, depth + 1);
            return;
        }
    }
}

function decodeValue(r: Reader, depth: number): Value {
    const t = r.u8();
    if (t >= VALUE_CODES.length) throw new ScsError(`unknown value type code ${t}`);
    switch (VALUE_CODES[t]) {
        case "int": return { valueType: "int", value: Math.round(r.f64()) };
        case "number": return { valueType: "number", value: r.f64() };
        case "string": return { valueType: "string", value: r.str() };
        case "list": {
            if (depth >= MAX_DEPTH) throw new ScsError(`list nesting deeper than ${MAX_DEPTH}`);
            const count = r.varint();
            // every item costs at least 1 byte (its type code) — a count
            // larger than the remaining bytes cannot be a valid file
            if (count > r.rest()) throw new ScsError("implausible list length");
            const items: Value[] = [];
            for (let i = 0; i < count; i++) items.push(decodeValue(r, depth + 1));
            return { valueType: "list", items };
        }
    }
}

// ---- node / connection codec ----

function encodeNode(w: Writer, n: Node, v2: boolean) {
    const kind = KIND_CODES.indexOf(n.kind);
    if (kind < 0) throw new ScsError(`unknown node kind "${n.kind}"`);
    if (!v2 && kind >= V1_KIND_COUNT) throw new ScsError(`kind "${n.kind}" requires format v2`);
    w.str(n.id);
    w.u8(kind);
    w.f64(n.x);
    w.f64(n.y);
    // op: only op-carrying kinds may set one; the code is the index into
    // the kind's frozen table
    if (n.op !== undefined) {
        if (!OP_KINDS.has(n.kind)) throw new ScsError(`node "${n.id}" (${n.kind}) cannot carry an op`);
        const table = OP_CODES[n.kind]!;
        const code = table.indexOf(n.op);
        if (code < 0) throw new ScsError(`unknown op "${n.op}" for kind ${n.kind}`);
        w.u8(code);
    } else {
        w.u8(NO_CODE);
    }
    w.str(n.name ?? ""); // "" canonicalizes "absent" on decode
    if (n.value !== undefined) {
        w.u8(1);
        encodeValue(w, n.value, 0);
    } else {
        w.u8(0);
    }
    if (!v2) return;
    // ---- v2 node extensions (ISA v3): width, tap index, pin dir, ref ----
    if (n.width !== undefined && (!Number.isInteger(n.width) || n.width < 1 || n.width > MAX_BUS_WIDTH))
        throw new ScsError(`node "${n.id}" has invalid width ${n.width} (need 1..${MAX_BUS_WIDTH})`);
    w.u8(n.width ?? 0);
    if (n.index !== undefined) {
        if (!Number.isInteger(n.index) || n.index < 0 || n.index > MAX_BUS_WIDTH - 1)
            throw new ScsError(`node "${n.id}" has invalid tap index ${n.index}`);
        w.u8(1);
        w.varint(n.index);
    } else w.u8(0);
    if (n.dir !== undefined && n.dir !== "in" && n.dir !== "out")
        throw new ScsError(`node "${n.id}" has invalid pin direction "${n.dir}"`);
    w.u8(n.dir === "in" ? 0 : n.dir === "out" ? 1 : NO_CODE);
    if (n.ref !== undefined) { w.u8(1); w.str(n.ref); } else w.u8(0);
}

function decodeNode(r: Reader, v2: boolean): Node {
    const id = r.str();
    if (id === "") throw new ScsError("node id cannot be empty");
    const kindCode = r.u8();
    if (kindCode >= KIND_CODES.length)
        throw new ScsError(`unknown node kind code ${kindCode} (newer format?)`);
    if (!v2 && kindCode >= V1_KIND_COUNT)
        throw new ScsError(`node kind code ${kindCode} requires format v2`);
    // the frozen tables are strings; the pinning tests guarantee they
    // match the ISA unions, so the cast is safe and keeps the format
    // decoupled from the editor's types
    const kind = KIND_CODES[kindCode] as Node["kind"];
    const x = r.f64();
    const y = r.f64();
    const n: Node = { id, kind, x, y };
    const opCode = r.u8();
    if (opCode !== NO_CODE) {
        if (!OP_KINDS.has(kind)) throw new ScsError(`node "${id}" (${kind}) cannot carry an op`);
        const table = OP_CODES[kind]!;
        if (opCode >= table.length) throw new ScsError(`unknown op code ${opCode} for kind ${kind}`);
        n.op = table[opCode] as Node["op"];
    }
    const name = r.str();
    if (name !== "") n.name = name; // canonical: absent = ""
    if (r.u8() === 1) n.value = decodeValue(r, 0);
    if (!v2) return n;
    const width = r.u8();
    if (width !== 0) {
        if (width > MAX_BUS_WIDTH) throw new ScsError(`node "${id}" has invalid width ${width}`);
        n.width = width;
    }
    if (r.u8() === 1) {
        const i = r.varint();
        if (i > MAX_BUS_WIDTH - 1) throw new ScsError(`node "${id}" has invalid tap index ${i}`);
        n.index = i;
    }
    const dir = r.u8();
    if (dir === 0) n.dir = "in";
    else if (dir === 1) n.dir = "out";
    else if (dir !== NO_CODE) throw new ScsError(`node "${id}" has invalid pin direction code ${dir}`);
    if (r.u8() === 1) n.ref = r.str();
    return n;
}

function encodeConn(w: Writer, c: { id: string; from: string; to: string; port?: string; fromPort?: string; width?: number }, v2: boolean) {
    w.str(c.id);
    w.str(c.from);
    w.str(c.to);
    if (c.port !== undefined && !PORT_CODES.includes(c.port)) {
        // a NAMED pin (a component's leg): v2 only, string form
        if (!v2) throw new ScsError(`unknown port "${c.port}"`);
        if (c.port === "") throw new ScsError(`connection "${c.id}" has an empty pin name`);
        w.u8(NAMED_PORT);
        w.str(c.port);
    } else {
        const code = c.port === undefined ? NO_CODE : PORT_CODES.indexOf(c.port);
        w.u8(code);
    }
    if (!v2) return;
    // ---- v2 connection extensions: source pin + declared bus width ----
    if (c.fromPort !== undefined) {
        if (c.fromPort === "") throw new ScsError(`connection "${c.id}" has an empty source pin name`);
        w.u8(1);
        w.str(c.fromPort);
    } else w.u8(0);
    if (c.width !== undefined && (!Number.isInteger(c.width) || c.width < 1 || c.width > MAX_BUS_WIDTH))
        throw new ScsError(`connection "${c.id}" has invalid bus width ${c.width} (need 1..${MAX_BUS_WIDTH})`);
    w.u8(c.width ?? 0);
}

function decodeConn(r: Reader, v2: boolean): Program["conns"][number] {
    const id = r.str();
    const from = r.str();
    const to = r.str();
    const code = r.u8();
    const c: Program["conns"][number] = { id, from, to };
    if (code === NAMED_PORT) {
        if (!v2) throw new ScsError(`unknown port code ${code}`);
        const p = r.str();
        if (p === "") throw new ScsError(`connection "${id}" has an empty pin name`);
        c.port = p;
    } else if (code !== NO_CODE) {
        if (code >= PORT_CODES.length) throw new ScsError(`unknown port code ${code}`);
        c.port = PORT_CODES[code] as "A" | "B" | "C" | "in";
    }
    if (!v2) return c;
    if (r.u8() === 1) {
        const fp = r.str();
        if (fp === "") throw new ScsError(`connection "${id}" has an empty source pin name`);
        c.fromPort = fp;
    }
    const w = r.u8();
    if (w !== 0) {
        if (w > MAX_BUS_WIDTH) throw new ScsError(`connection "${id}" has invalid bus width ${w}`);
        c.width = w;
    }
    return c;
}

// ---- the public API ----

// Structural preconditions shared by the encoder: unique ids, dangling
// references, finite positions. Also validates v2 component references
// (a chip instance may only point at a definition present in the file).
function validateStructure(program: Program, components: ComponentDef[]) {
    const nodeIds = new Set<string>();
    for (const n of program.nodes) {
        if (n.id === "" ) throw new ScsError("node id cannot be empty");
        if (nodeIds.has(n.id)) throw new ScsError(`duplicate node id "${n.id}"`);
        nodeIds.add(n.id);
        if (!Number.isFinite(n.x) || !Number.isFinite(n.y))
            throw new ScsError(`node "${n.id}" has a non-finite position`);
    }
    const connIds = new Set<string>();
    for (const c of program.conns) {
        if (connIds.has(c.id)) throw new ScsError(`duplicate connection id "${c.id}"`);
        connIds.add(c.id);
        if (!nodeIds.has(c.from)) throw new ScsError(`connection "${c.id}" references unknown node "${c.from}"`);
        if (!nodeIds.has(c.to)) throw new ScsError(`connection "${c.id}" references unknown node "${c.to}"`);
    }
    const defIds = new Set<string>();
    for (const d of components) {
        if (d.id === "") throw new ScsError("component id cannot be empty");
        if (defIds.has(d.id)) throw new ScsError(`duplicate component id "${d.id}"`);
        defIds.add(d.id);
        const innerIds = new Set<string>();
        for (const n of d.nodes) {
            if (n.id === "") throw new ScsError("node id cannot be empty");
            if (innerIds.has(n.id)) throw new ScsError(`duplicate node id "${n.id}" inside component "${d.name}"`);
            innerIds.add(n.id);
        }
        for (const c of d.conns) {
            if (!innerIds.has(c.from)) throw new ScsError(`connection "${c.id}" references unknown node "${c.from}" inside component "${d.name}"`);
            if (!innerIds.has(c.to)) throw new ScsError(`connection "${c.id}" references unknown node "${c.to}" inside component "${d.name}"`);
        }
    }
    // every comp instance must point at a definition in this file
    for (const n of program.nodes) {
        if (n.kind === "comp" && !defIds.has(n.ref ?? ""))
            throw new ScsError(`instance "${n.id}" references unknown component "${n.ref ?? "?"}"`);
    }
    for (const d of components) {
        for (const n of d.nodes) {
            if (n.kind === "comp" && !defIds.has(n.ref ?? ""))
                throw new ScsError(`instance "${n.id}" inside "${d.name}" references unknown component "${n.ref ?? "?"}"`);
        }
    }
}

// A program needs v2 iff it uses ANY ISA-v3 feature: a new kind, a
// declared bus width, a named pin, or a component definition. Pure-v1
// programs emit byte-identical v1 files, so the whole existing library
// is untouched by the format upgrade.
function needsV2(program: Program): boolean {
    if ((program.components?.length ?? 0) > 0) return true;
    for (const n of program.nodes) {
        if (KIND_CODES.indexOf(n.kind) >= V1_KIND_COUNT) return true;
        if (n.width !== undefined || n.index !== undefined || n.dir !== undefined || n.ref !== undefined) return true;
    }
    for (const c of program.conns) {
        if (c.fromPort !== undefined || c.width !== undefined) return true;
        if (c.port !== undefined && !PORT_CODES.includes(c.port)) return true;
    }
    return false;
}

// Serialize a program + metadata to .pol bytes. Deterministic and pure:
// identical inputs produce identical bytes. The version field is chosen
// from the content (v1 whenever possible — see needsV2).
export function encode(program: Program, meta: ProgramMeta): Uint8Array<ArrayBuffer> {
    const v2 = needsV2(program);
    validateStructure(program, program.components ?? []);

    const w = new Writer();
    for (const ch of FORMAT_MAGIC) w.raw(ch.charCodeAt(0));
    w.u16(v2 ? 2 : 1);
    w.u16(0); // flags — none defined
    w.str(meta.title);
    w.str(meta.desc);
    w.f64(meta.created);
    w.varint(program.nodes.length);
    for (const n of program.nodes) encodeNode(w, n, v2);
    w.varint(program.conns.length);
    for (const c of program.conns) encodeConn(w, c, v2);
    if (v2) {
        // ---- component definitions (chips): full circuits, ids kept ----
        const defs = program.components ?? [];
        w.varint(defs.length);
        for (const d of defs) {
            w.str(d.id);
            w.str(d.name);
            w.varint(d.nodes.length);
            for (const n of d.nodes) encodeNode(w, n, true);
            w.varint(d.conns.length);
            for (const c of d.conns) encodeConn(w, c, true);
        }
    }
    const bytes = w.bytes();
    // CRC over version..payload (everything after the magic)
    const crc = crc32(bytes, 4);
    const out = new Uint8Array(bytes.length + 4);
    out.set(bytes);
    new DataView(out.buffer).setUint32(out.length - 4, crc, true);
    return out;
}

// Parse .pol bytes back into the editable program + metadata. Strict:
// rejects bad magic, unsupported versions, reserved flags, corrupted
// (CRC-mismatched), truncated, extended (trailing bytes) and structurally
// invalid files — never a silent partial load. v1 and v2 both accepted.
export function decode(bytes: Uint8Array): ScsFile {
    if (bytes.length < 16) throw new ScsError("not an SCS file (too short)");
    const magic = String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3]);
    if (magic !== FORMAT_MAGIC) throw new ScsError("not an SCS file (bad magic)");
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const version = dv.getUint16(4, true);
    if (version === 0 || version > FORMAT_VERSION)
        throw new ScsError(`unsupported format version ${version} (this reader supports v1 and v2)`);
    const v2 = version >= 2;
    const flags = dv.getUint16(6, true);
    if (flags !== 0) throw new ScsError(`unknown flags 0x${flags.toString(16)} (newer format?)`);
    const stored = dv.getUint32(bytes.length - 4, true);
    const actual = crc32(bytes, 4, bytes.length - 4);
    if (stored !== actual) throw new ScsError("corrupted file (CRC mismatch)");
    const r = new Reader(bytes, 8, bytes.length - 4); // payload: [8, CRC)
    const meta: ProgramMeta = { title: r.str(), desc: r.str(), created: r.f64() };
    const nodeCount = r.varint();
    if (nodeCount > r.rest()) throw new ScsError("implausible node count");
    const nodes: Node[] = [];
    const nodeIds = new Set<string>();
    for (let i = 0; i < nodeCount; i++) {
        const n = decodeNode(r, v2);
        if (nodeIds.has(n.id)) throw new ScsError(`duplicate node id "${n.id}"`);
        nodeIds.add(n.id);
        nodes.push(n);
    }
    const connCount = r.varint();
    if (connCount > r.rest()) throw new ScsError("implausible connection count");
    const conns: Program["conns"] = [];
    const connIds = new Set<string>();
    for (let i = 0; i < connCount; i++) {
        const c = decodeConn(r, v2);
        if (connIds.has(c.id)) throw new ScsError(`duplicate connection id "${c.id}"`);
        connIds.add(c.id);
        if (!nodeIds.has(c.from)) throw new ScsError(`connection "${c.id}" references unknown node "${c.from}"`);
        if (!nodeIds.has(c.to)) throw new ScsError(`connection "${c.id}" references unknown node "${c.to}"`);
        conns.push(c);
    }
    const components: ComponentDef[] = [];
    if (v2) {
        const defCount = r.varint();
        if (defCount > r.rest()) throw new ScsError("implausible component count");
        for (let i = 0; i < defCount; i++) {
            const id = r.str();
            const name = r.str();
            const innerNodes: Node[] = [];
            const innerCount = r.varint();
            if (innerCount > r.rest()) throw new ScsError("implausible node count");
            for (let j = 0; j < innerCount; j++) innerNodes.push(decodeNode(r, true));
            const innerConns: Program["conns"] = [];
            const icc = r.varint();
            if (icc > r.rest()) throw new ScsError("implausible connection count");
            for (let j = 0; j < icc; j++) innerConns.push(decodeConn(r, true));
            components.push({ id, name, nodes: innerNodes, conns: innerConns });
        }
    }
    if (!r.done()) throw new ScsError("trailing bytes after the program (newer format?)");
    const program: Program = components.length ? { nodes, conns, components } : { nodes, conns };
    validateStructure(program, components);
    return { program, meta };
}
