// Virtual filesystem (§17) — the machine's "disk".
//
// A pure in-memory tree: the root is a directory, directories map names to
// children, and files are raw bytes plus a text/binary flag. It NEVER
// touches the host computer's filesystem (no node:fs, no IndexedDB, no
// fetch) — the only inputs and outputs are plain data structures.
//
// Discipline (mirrors the memory model, §10):
//   - READS (read / list / exists) resolve against a caller-supplied tree
//     and never mutate it. The Runtime passes the tick-start disk, so
//     same-tick writes are invisible to reads — exactly like load vs store.
//   - MUTATIONS (write / delete / rename / mkdir) are validated here and
//     applied by the caller: the evaluator applies them to a private clone
//     (so a later op in the same tick validates against the evolving state)
//     and records a descriptor (FsOp) for the Runtime to replay on the live
//     disk after the tick — the same commit discipline as writes/stores.
//
// Persistence: the disk outlives program execution, load() and reset()
// (a reboot does not format the disk — Runtime.reset() never touches it;
// formatFs() is the only wipe). It lives in the Runtime instance, so a page
// reload starts a fresh empty disk.

import type { Value } from "./types";

// ---- data model ----

export type FsFile = { type: "file"; data: Uint8Array; binary: boolean };
export type FsDir = { type: "dir"; children: Map<string, FsNode> };
export type FsNode = FsFile | FsDir;

// one committed filesystem mutation; the Runtime replays these in order
// after the tick (the evaluator already validated each against its clone)
export type FsOp =
    | { op: "write"; path: string; data: Uint8Array; binary: boolean }
    | { op: "delete"; path: string }
    | { op: "rename"; from: string; to: string }
    | { op: "mkdir"; path: string };

// ---- errors (structured; the evaluator maps them to messages) ----

export type FsErrCode =
    | "NO_FILE"     // a path that should name a file does not exist
    | "NO_DIR"      // a directory that should exist does not
    | "IS_DIR"      // a file operation hit a directory
    | "IS_FILE"     // a directory operation hit a file
    | "EXISTS"      // create/rename destination already exists
    | "NOT_EMPTY"   // delete hit a non-empty directory
    | "INTO_ITSELF" // rename would move a directory into its own subtree
    | "BAD_PATH";   // the operation cannot apply to this path at all (root)

export type FsErr = { code: FsErrCode; path: string };
type R<T> = { ok: true; value: T } | { ok: false; err: FsErr };

// ---- construction / copying ----

export const newFs = (): FsDir => ({ type: "dir", children: new Map() });

// Deep clone (directories AND file bytes) — the evaluator's private work
// copy, so its validation mutations can never leak into the live disk.
export const cloneFs = (d: FsDir): FsDir => {
    const out = newFs();
    for (const [name, node] of d.children) {
        out.children.set(name, node.type === "dir" ? cloneFs(node) :
            { type: "file", data: Uint8Array.from(node.data), binary: node.binary });
    }
    return out;
};

// ---- paths ----

// Normalize a path to its segment list. Rules (POSIX-flavored, total —
// never fails for a string):
//   - "/"-separated; a leading "/" is optional (paths are absolute from
//     the disk root; there is no per-program working directory)
//   - empty segments (from "//" or trailing "/") and "." are skipped
//   - ".." pops one segment, clamped at the root ("/.." == "/")
// The empty segment list is the root directory itself.
export function parsePath(p: string): string[] {
    const segs: string[] = [];
    for (const raw of p.split("/")) {
        if (raw === "" || raw === ".") continue;
        if (raw === "..") { segs.pop(); continue; }
        segs.push(raw);
    }
    return segs;
}

// Walk a segment list to its node; undefined when any component is missing.
const walk = (root: FsDir, segs: string[]): FsNode | undefined => {
    let cur: FsNode = root;
    for (const s of segs) {
        if (cur.type !== "dir") return undefined;
        const next = cur.children.get(s);
        if (!next) return undefined;
        cur = next;
    }
    return cur;
};

// The parent directory of a segment list + the final name. undefined when
// the parent chain is missing or blocked by a file.
const parentOf = (root: FsDir, segs: string[]): { parent: FsDir; name: string } | undefined => {
    if (!segs.length) return undefined;
    const p = walk(root, segs.slice(0, -1));
    if (!p || p.type !== "dir") return undefined;
    return { parent: p, name: segs[segs.length - 1] };
};

// ---- operations (read side) ----

export function fsReadFile(root: FsDir, p: string): R<{ data: Uint8Array; binary: boolean }> {
    const segs = parsePath(p);
    if (!segs.length) return { ok: false, err: { code: "IS_DIR", path: p } };
    const n = walk(root, segs);
    if (!n) return { ok: false, err: { code: "NO_FILE", path: p } };
    if (n.type === "dir") return { ok: false, err: { code: "IS_DIR", path: p } };
    return { ok: true, value: { data: n.data, binary: n.binary } };
}

// Directory listing: entry names in sorted order (deterministic — files
// and directories interleaved alphabetically, no type markers).
export function fsListDir(root: FsDir, p: string): R<string[]> {
    const segs = parsePath(p);
    const n = segs.length ? walk(root, segs) : root;
    if (!n) return { ok: false, err: { code: "NO_DIR", path: p } };
    if (n.type !== "dir") return { ok: false, err: { code: "IS_FILE", path: p } };
    return { ok: true, value: [...n.children.keys()].sort() };
}

export function fsExists(root: FsDir, p: string): boolean {
    return walk(root, parsePath(p)) !== undefined;
}

// ---- operations (mutation side — validated HERE, applied to the tree the
// caller passes: the evaluator's clone, or the live disk during commit) ----

// Write (create or overwrite) a file. Missing parent directories are
// created automatically — creating a file also creates its path. A file in
// the middle of the path, or a directory at the final name, is an error.
// Returns the byte count written.
export function fsWriteFile(root: FsDir, p: string, data: Uint8Array, binary: boolean): R<number> {
    const segs = parsePath(p);
    if (!segs.length) return { ok: false, err: { code: "IS_DIR", path: p } };
    // walk the parent chain, creating missing directories
    let cur: FsDir = root;
    for (const s of segs.slice(0, -1)) {
        const next = cur.children.get(s);
        if (!next) { const d = newFs(); cur.children.set(s, d); cur = d; continue; }
        if (next.type !== "dir") return { ok: false, err: { code: "IS_FILE", path: p } };
        cur = next;
    }
    const name = segs[segs.length - 1];
    const existing = cur.children.get(name);
    if (existing && existing.type === "dir") return { ok: false, err: { code: "IS_DIR", path: p } };
    cur.children.set(name, { type: "file", data: Uint8Array.from(data), binary });
    return { ok: true, value: data.length };
}

// Delete a file, or an EMPTY directory. The root itself is undeletable.
export function fsDelete(root: FsDir, p: string): R<null> {
    const segs = parsePath(p);
    if (!segs.length) return { ok: false, err: { code: "BAD_PATH", path: p } };
    const at = parentOf(root, segs);
    if (!at) return { ok: false, err: { code: "NO_FILE", path: p } };
    const n = at.parent.children.get(at.name);
    if (!n) return { ok: false, err: { code: "NO_FILE", path: p } };
    if (n.type === "dir" && n.children.size > 0) return { ok: false, err: { code: "NOT_EMPTY", path: p } };
    at.parent.children.delete(at.name);
    return { ok: true, value: null };
}

// Create a directory. Strict (no `mkdir -p`): every parent must exist, and
// the target must not — symmetric with write auto-creating only what a
// file write needs. The root already exists.
export function fsMkdir(root: FsDir, p: string): R<null> {
    const segs = parsePath(p);
    if (!segs.length) return { ok: false, err: { code: "EXISTS", path: p } };
    const at = parentOf(root, segs);
    if (!at) return { ok: false, err: { code: "NO_DIR", path: p } };
    if (at.parent.children.has(at.name)) return { ok: false, err: { code: "EXISTS", path: p } };
    at.parent.children.set(at.name, newFs());
    return { ok: true, value: null };
}

// Rename/move a file or directory. The destination's parent must exist (it
// is never created), the destination itself must not exist (no overwrite),
// and a directory cannot move into its own subtree. The root cannot move.
export function fsRename(root: FsDir, from: string, to: string): R<null> {
    const fsegs = parsePath(from), tsegs = parsePath(to);
    if (!fsegs.length) return { ok: false, err: { code: "BAD_PATH", path: from } };
    if (!tsegs.length) return { ok: false, err: { code: "BAD_PATH", path: to } };
    const src = parentOf(root, fsegs);
    if (!src || !src.parent.children.has(src.name)) return { ok: false, err: { code: "NO_FILE", path: from } };
    const dst = parentOf(root, tsegs);
    if (!dst) return { ok: false, err: { code: "NO_DIR", path: to } };
    if (dst.parent.children.has(dst.name)) return { ok: false, err: { code: "EXISTS", path: to } };
    // a directory must not move into its own subtree: tsegs starts with fsegs
    if (fsegs.every((s, i) => s === tsegs[i]) && tsegs.length >= fsegs.length)
        return { ok: false, err: { code: "INTO_ITSELF", path: from } };
    dst.parent.children.set(dst.name, src.parent.children.get(src.name)!);
    src.parent.children.delete(src.name);
    return { ok: true, value: null };
}

// Replay one committed mutation onto a tree (the Runtime's post-tick
// commit). The evaluator already validated every op against an identical
// clone, so this is infallible by construction — a failure indicates an
// internal invariant break, surfaced loudly by the caller.
export function applyFsOp(root: FsDir, op: FsOp): R<null> {
    switch (op.op) {
        case "write": { const r = fsWriteFile(root, op.path, op.data, op.binary); return r.ok ? { ok: true, value: null } : r; }
        case "delete": return fsDelete(root, op.path);
        case "rename": return fsRename(root, op.from, op.to);
        case "mkdir": return fsMkdir(root, op.path);
    }
}

// ---- listing (for the STAGE panel and tests) ----

export type FsEntry = { path: string; type: "file" | "dir"; bytes: number; binary: boolean };

// Depth-first listing of the whole disk, sorted by path — a deterministic
// read-only view (plain data; callers can never reach the live tree).
export function fsWalk(root: FsDir): FsEntry[] {
    const out: FsEntry[] = [];
    const rec = (d: FsDir, prefix: string) => {
        for (const [name, node] of [...d.children.entries()].sort(([a], [b]) => a < b ? -1 : 1)) {
            const path = prefix ? `${prefix}/${name}` : `/${name}`;
            if (node.type === "dir") { out.push({ path, type: "dir", bytes: 0, binary: false }); rec(node, path); }
            else out.push({ path, type: "file", bytes: node.data.length, binary: node.binary });
        }
    };
    rec(root, "");
    return out;
}

// ---- value codecs (the bridge between the evaluator's Value model and
// file bytes) ----

// A file write takes a string (text file, UTF-8) or a list of ints
// 0..255 (binary file). Anything else is invalid data, checked HERE so
// the evaluator's error is a single source of truth.
export function encodeValue(v: Value):
    { ok: true; data: Uint8Array; binary: boolean } | { ok: false; msg: string } {
    if (v.valueType === "string")
        return { ok: true, data: new TextEncoder().encode(String(v.value ?? "")), binary: false };
    if (v.valueType === "list") {
        const items = v.items ?? [];
        const data = new Uint8Array(items.length);
        for (let i = 0; i < items.length; i++) {
            const it = items[i];
            if (it.valueType !== "int" || typeof it.value !== "number" ||
                !Number.isInteger(it.value) || it.value < 0 || it.value > 255)
                return { ok: false, msg: "ERROR: FWRITE - data must be a string or a list of bytes (int 0..255)" };
            data[i] = it.value;
        }
        return { ok: true, data, binary: true };
    }
    return { ok: false, msg: "ERROR: FWRITE - data must be a string or a list of bytes (int 0..255)" };
}

// Reading returns the value it was written as: the string for text files,
// a list of ints for binary files — the type round-trips.
export function decodeFile(f: { data: Uint8Array; binary: boolean }): Value {
    if (f.binary)
        return { valueType: "list", items: Array.from(f.data, (b) => ({ valueType: "int", value: b })) };
    return { valueType: "string", value: new TextDecoder().decode(f.data) };
}
