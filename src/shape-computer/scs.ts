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

import type { Node, Program, Value, ValueType } from "./types";

export const FORMAT_MAGIC = "SCSP";
export const FORMAT_VERSION = 1;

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
];

// Op tables per op-carrying kind. Order is part of the v1 spec.
export const OP_CODES: Readonly<Record<string, readonly string[]>> = {
    operator: ["add", "sub", "multiply", "divide", "lt", "gt", "eq", "neq"],
    file: ["read", "write", "delete", "rename", "mkdir", "list", "exists"],
    gfx: ["cls", "pen", "px", "rect", "line", "circle", "text"],
};

// Value type codes. Order is part of the v1 spec.
export const VALUE_CODES: readonly ValueType[] = ["int", "number", "string", "list"];

// Connection port codes. 0xFF = no port. Order is part of the v1 spec.
export const PORT_CODES: readonly string[] = ["A", "B", "C", "in"];
const NO_CODE = 0xff;

// The kinds that may carry an op at all (isa.ts roles; enforced on decode).
const OP_KINDS = new Set(["operator", "file", "gfx"]);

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

function encodeNode(w: Writer, n: Node) {
    const kind = KIND_CODES.indexOf(n.kind);
    if (kind < 0) throw new ScsError(`unknown node kind "${n.kind}"`);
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
}

function decodeNode(r: Reader): Node {
    const id = r.str();
    if (id === "") throw new ScsError("node id cannot be empty");
    const kindCode = r.u8();
    if (kindCode >= KIND_CODES.length)
        throw new ScsError(`unknown node kind code ${kindCode} (newer format?)`);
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
    return n;
}

function encodeConn(w: Writer, c: { id: string; from: string; to: string; port?: string }) {
    w.str(c.id);
    w.str(c.from);
    w.str(c.to);
    const code = c.port === undefined ? NO_CODE : PORT_CODES.indexOf(c.port);
    if (c.port !== undefined && code < 0) throw new ScsError(`unknown port "${c.port}"`);
    w.u8(code);
}

function decodeConn(r: Reader): { id: string; from: string; to: string; port?: "A" | "B" | "C" | "in" } {
    const id = r.str();
    const from = r.str();
    const to = r.str();
    const code = r.u8();
    if (code === NO_CODE) return { id, from, to };
    if (code >= PORT_CODES.length) throw new ScsError(`unknown port code ${code}`);
    return { id, from, to, port: PORT_CODES[code] as "A" | "B" | "C" | "in" };
}

// ---- the public API ----

// Serialize a program + metadata to .pol bytes. Deterministic and pure:
// identical inputs produce identical bytes.
export function encode(program: Program, meta: ProgramMeta): Uint8Array<ArrayBuffer> {
    // structural preconditions — encoding refuses to write broken graphs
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

    const w = new Writer();
    for (const ch of FORMAT_MAGIC) w.raw(ch.charCodeAt(0));
    w.u16(FORMAT_VERSION);
    w.u16(0); // flags — none defined
    w.str(meta.title);
    w.str(meta.desc);
    w.f64(meta.created);
    w.varint(program.nodes.length);
    for (const n of program.nodes) encodeNode(w, n);
    w.varint(program.conns.length);
    for (const c of program.conns) encodeConn(w, c);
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
// invalid files — never a silent partial load.
export function decode(bytes: Uint8Array): ScsFile {
    if (bytes.length < 16) throw new ScsError("not an SCS file (too short)");
    const magic = String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3]);
    if (magic !== FORMAT_MAGIC) throw new ScsError("not an SCS file (bad magic)");
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const version = dv.getUint16(4, true);
    if (version === 0 || version > FORMAT_VERSION)
        throw new ScsError(`unsupported format version ${version} (this reader supports v1)`);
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
        const n = decodeNode(r);
        if (nodeIds.has(n.id)) throw new ScsError(`duplicate node id "${n.id}"`);
        nodeIds.add(n.id);
        nodes.push(n);
    }
    const connCount = r.varint();
    if (connCount > r.rest()) throw new ScsError("implausible connection count");
    const conns: Program["conns"] = [];
    const connIds = new Set<string>();
    for (let i = 0; i < connCount; i++) {
        const c = decodeConn(r);
        if (connIds.has(c.id)) throw new ScsError(`duplicate connection id "${c.id}"`);
        connIds.add(c.id);
        if (!nodeIds.has(c.from)) throw new ScsError(`connection "${c.id}" references unknown node "${c.from}"`);
        if (!nodeIds.has(c.to)) throw new ScsError(`connection "${c.id}" references unknown node "${c.to}"`);
        conns.push(c);
    }
    if (!r.done()) throw new ScsError("trailing bytes after the program (newer format?)");
    return { program: { nodes, conns }, meta };
}
