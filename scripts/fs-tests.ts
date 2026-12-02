// Virtual filesystem test suite (§17).
//
// Covers EVERY filesystem operation at both layers:
//   - fs.ts (the pure tree): create / read / write / rename / delete /
//     mkdir / list / exists, path normalization, traversal, codecs
//     (text + binary), clone isolation, walk, applyFsOp replay
//   - the VM surface (evaluator + Runtime): file nodes, tick-snapshot read
//     semantics, post-tick commits, the error catalog, missing-input
//     errors, partial effects, and persistence across ticks / reset() /
//     load() / formatFs()
//
// READ-ONLY harness: imports the application modules, does not modify them.
// Run: bun scripts/fs-tests.ts

import {
    applyFsOp, cloneFs, decodeFile, encodeValue, fsDelete, fsExists, fsListDir,
    fsMkdir, fsReadFile, fsRename, fsWalk, fsWriteFile, newFs, parsePath,
} from "../src/shape-computer/fs";
import { evaluate, fmt } from "../src/shape-computer/evaluator";
import { Runtime } from "../src/shape-computer/runtime";
import { DEMOS } from "../src/shape-computer/demos";
import type { FileOp, Program, Value } from "../src/shape-computer/types";

let pass = 0, fail = 0;
const failures: string[] = [];
function check(name: string, cond: boolean, detail = "") {
  if (cond) { pass++; console.log(`  PASS  ${name}`); }
  else { fail++; failures.push(name + (detail ? ` — ${detail}` : "")); console.log(`  FAIL  ${name}${detail ? " — " + detail : ""}`); }
}
const fmtV = (v: Value | undefined) => (v === undefined ? "undefined" : fmt(v));

const sv = (s: string): Value => ({ valueType: "string", value: s });
const iv = (n: number): Value => ({ valueType: "int", value: n });
const bv = (...ns: number[]): Value => ({ valueType: "list", items: ns.map((n) => iv(n)) });

// narrow fs.ts's R<T> union for concise assertions
const errCode = (r: { ok: boolean; err?: { code: string } }): string | null =>
  r.ok ? null : (r.err?.code ?? "");
const val = <T,>(r: { ok: boolean; value?: T }): T | undefined =>
  r.ok ? r.value : undefined;

// ---------- 1. Path normalization ----------
console.log("\n[1] Paths — normalization, '.', '..', '//', root");
check("absolute path splits", JSON.stringify(parsePath("/a/b/c")) === JSON.stringify(["a", "b", "c"]));
check("leading slash optional", JSON.stringify(parsePath("a/b/c")) === JSON.stringify(parsePath("/a/b/c")));
check("empty path is the root", parsePath("").length === 0);
check("bare slash is the root", parsePath("/").length === 0);
check("double slashes collapse", JSON.stringify(parsePath("//a//b")) === JSON.stringify(["a", "b"]));
check("trailing slash ignored", JSON.stringify(parsePath("/a/b/")) === JSON.stringify(["a", "b"]));
check("'.' is skipped", JSON.stringify(parsePath("/a/./b")) === JSON.stringify(["a", "b"]));
check("'..' pops a segment", JSON.stringify(parsePath("/a/b/../c")) === JSON.stringify(["a", "c"]));
check("'..' clamps at the root (POSIX /.. == /)", JSON.stringify(parsePath("/a/../..")) === JSON.stringify([]));
check("mixed traversal", JSON.stringify(parsePath("/a/b/c/../../d")) === JSON.stringify(["a", "d"]));

// ---------- 2. Write (create) ----------
console.log("\n[2] Write — create, auto-parent, overwrite");
{
  const fs = newFs();
  const w = fsWriteFile(fs, "/a/hello.txt", new TextEncoder().encode("HELLO"), false);
  check("write creates the file", w.ok && w.value === 5, JSON.stringify(w));
  check("write auto-creates parent directories", fsListDir(fs, "/a").ok);
  const w2 = fsWriteFile(fs, "/a/hello.txt", new TextEncoder().encode("WORLD!"), false);
  check("overwrite succeeds and returns the new byte count", w2.ok && w2.value === 6);
  check("overwrite replaced the content", val(fsReadFile(fs, "/a/hello.txt"))?.data.length === 6);
  check("write to the root path fails IS_DIR", !fsWriteFile(fs, "/", new Uint8Array(), false).ok);
  check("write onto a directory fails IS_DIR", errCode(fsWriteFile(fs, "/a", new Uint8Array(), false)) === "IS_DIR");
  fsWriteFile(fs, "/blocker", new Uint8Array(), false);
  check("write through a file fails IS_FILE", errCode(fsWriteFile(fs, "/blocker/x", new Uint8Array(), false)) === "IS_FILE");
  check("normalized path writes to the same file", (() => {
    fsWriteFile(fs, "/a/./sub/../hello.txt", new TextEncoder().encode("X"), false);
    return val(fsReadFile(fs, "/a/hello.txt"))?.data[0] === "X".charCodeAt(0);
  })());
}

// ---------- 3. Read ----------
console.log("\n[3] Read — text, binary, missing, directory");
{
  const fs = newFs();
  fsWriteFile(fs, "/t.txt", new TextEncoder().encode("héllo ✓"), false); // UTF-8
  fsWriteFile(fs, "/b.bin", new Uint8Array([0, 1, 200, 255]), true);
  const t = fsReadFile(fs, "/t.txt");
  check("text read returns the bytes and the text flag", t.ok && !t.value.binary && new TextDecoder().decode(t.value.data) === "héllo ✓");
  const b = fsReadFile(fs, "/b.bin");
  check("binary read returns the exact bytes and the binary flag", b.ok && b.value.binary && JSON.stringify([...b.value.data]) === "[0,1,200,255]");
  check("missing file fails NO_FILE", errCode(fsReadFile(fs, "/nope.txt")) === "NO_FILE");
  check("missing deep path fails NO_FILE", errCode(fsReadFile(fs, "/no/such/file")) === "NO_FILE");
  check("path through a file fails NO_FILE", errCode(fsReadFile(fs, "/t.txt/x")) === "NO_FILE");
  check("reading a directory fails IS_DIR", errCode(fsReadFile(fs, "/")) === "IS_DIR");
  fsMkdir(fs, "/d");
  check("reading a named directory fails IS_DIR", errCode(fsReadFile(fs, "/d")) === "IS_DIR");
}

// ---------- 4. Exists / list ----------
console.log("\n[4] Exists & list — directories and traversal");
{
  const fs = newFs();
  fsWriteFile(fs, "/d/b.txt", new Uint8Array(2), false);
  fsWriteFile(fs, "/d/a.txt", new Uint8Array(0), false);
  fsMkdir(fs, "/d/sub");
  check("exists: file", fsExists(fs, "/d/b.txt"));
  check("exists: directory", fsExists(fs, "/d/sub"));
  check("exists: root", fsExists(fs, "/"));
  check("exists: missing path", !fsExists(fs, "/d/zz"));
  check("exists: traversal form matches direct form", fsExists(fs, "/d/../d/./a.txt"));
  const l = fsListDir(fs, "/d");
  check("list: sorted, files and directories interleaved", l.ok && JSON.stringify(l.value) === JSON.stringify(["a.txt", "b.txt", "sub"]), JSON.stringify(l.ok ? l.value : l.err));
  check("list: root works", val(fsListDir(fs, "/"))?.[0] === "d");
  check("list: missing directory fails NO_DIR", errCode(fsListDir(fs, "/nope")) === "NO_DIR");
  check("list: on a file fails IS_FILE", errCode(fsListDir(fs, "/d/a.txt")) === "IS_FILE");
  check("list: empty directory is []", (() => { fsMkdir(fs, "/empty"); return JSON.stringify(val(fsListDir(fs, "/empty"))) === "[]"; })());
}

// ---------- 5. Mkdir ----------
console.log("\n[5] Mkdir — strict creation");
{
  const fs = newFs();
  check("mkdir creates a directory", fsMkdir(fs, "/a").ok);
  check("mkdir on the root fails EXISTS (root exists)", errCode(fsMkdir(fs, "/")) === "EXISTS");
  check("mkdir on an existing directory fails EXISTS", errCode(fsMkdir(fs, "/a")) === "EXISTS");
  fsWriteFile(fs, "/f", new Uint8Array(), false);
  check("mkdir over a file fails EXISTS", errCode(fsMkdir(fs, "/f")) === "EXISTS");
  check("mkdir with a missing parent fails NO_DIR (no mkdir -p)", errCode(fsMkdir(fs, "/x/y")) === "NO_DIR");
  check("mkdir through a file fails NO_DIR", errCode(fsMkdir(fs, "/f/y")) === "NO_DIR");
}

// ---------- 6. Delete ----------
console.log("\n[6] Delete — files and empty directories");
{
  const fs = newFs();
  fsWriteFile(fs, "/a/f.txt", new Uint8Array(3), false);
  fsMkdir(fs, "/a/empty");
  fsWriteFile(fs, "/a/inner/keep.txt", new Uint8Array(1), false);
  check("delete a file", fsDelete(fs, "/a/f.txt").ok && !fsExists(fs, "/a/f.txt"));
  check("delete an empty directory", fsDelete(fs, "/a/empty").ok && !fsExists(fs, "/a/empty"));
  check("delete a missing file fails NO_FILE", errCode(fsDelete(fs, "/a/f.txt")) === "NO_FILE");
  check("delete a non-empty directory fails NOT_EMPTY", errCode(fsDelete(fs, "/a/inner")) === "NOT_EMPTY");
  check("delete the root fails BAD_PATH", errCode(fsDelete(fs, "/")) === "BAD_PATH");
  check("delete after emptying works", (() => { fsDelete(fs, "/a/inner/keep.txt"); return fsDelete(fs, "/a/inner").ok; })());
}

// ---------- 7. Rename / move ----------
console.log("\n[7] Rename — files, directories, moves");
{
  const fs = newFs();
  fsWriteFile(fs, "/a/f.txt", new TextEncoder().encode("DATA"), false);
  check("rename a file in place", fsRename(fs, "/a/f.txt", "/a/g.txt").ok && !fsExists(fs, "/a/f.txt") &&
    new TextDecoder().decode(val(fsReadFile(fs, "/a/g.txt"))!.data) === "DATA");
  fsMkdir(fs, "/b");
  check("move a file into another directory", fsRename(fs, "/a/g.txt", "/b/g.txt").ok && fsExists(fs, "/b/g.txt") && !fsExists(fs, "/a/g.txt"));
  fsWriteFile(fs, "/b/other", new Uint8Array(), false);
  check("rename onto an existing name fails EXISTS (no overwrite)", errCode(fsRename(fs, "/b/g.txt", "/b/other")) === "EXISTS");
  check("rename a missing source fails NO_FILE", errCode(fsRename(fs, "/b/ghost", "/b/x")) === "NO_FILE");
  check("rename to a missing parent fails NO_DIR", errCode(fsRename(fs, "/b/g.txt", "/nowhere/g.txt")) === "NO_DIR");
  check("rename the root fails BAD_PATH", errCode(fsRename(fs, "/", "/root")) === "BAD_PATH");
  check("rename to the root fails BAD_PATH", errCode(fsRename(fs, "/b/g.txt", "/")) === "BAD_PATH");
  check("rename a file onto itself fails EXISTS", errCode(fsRename(fs, "/b/g.txt", "/b/g.txt")) === "EXISTS");
  // directory moves
  fsWriteFile(fs, "/tree/deep/leaf.txt", new Uint8Array(1), false);
  check("rename/move a directory with its subtree", fsRename(fs, "/tree", "/b/tree").ok && fsExists(fs, "/b/tree/deep/leaf.txt"));
  check("moving a directory into its own subtree fails INTO_ITSELF", errCode(fsRename(fs, "/b/tree", "/b/tree/inside")) === "INTO_ITSELF");
  check("moving UP out of a subtree is legal", fsRename(fs, "/b/tree/deep", "/deep").ok && fsExists(fs, "/deep/leaf.txt"));
}

// ---------- 8. Clone isolation + walk + applyFsOp ----------
console.log("\n[8] Clone, walk, applyFsOp replay");
{
  const fs = newFs();
  fsWriteFile(fs, "/a/f.txt", new TextEncoder().encode("ORIGINAL"), false);
  fsMkdir(fs, "/a/sub");
  const copy = cloneFs(fs);
  fsWriteFile(copy, "/a/f.txt", new TextEncoder().encode("MUTATED"), false);
  fsDelete(copy, "/a/sub");
  check("clone mutations never leak into the source", new TextDecoder().decode(val(fsReadFile(fs, "/a/f.txt"))!.data) === "ORIGINAL" && fsExists(fs, "/a/sub"));
  const listing = fsWalk(fs);
  check("walk lists every entry sorted by path", JSON.stringify(listing.map((e) => e.path)) === JSON.stringify(["/a", "/a/f.txt", "/a/sub"]), JSON.stringify(listing.map((e) => e.path)));
  check("walk carries sizes and kinds", listing.find((e) => e.path === "/a/f.txt")?.bytes === 8 && listing.find((e) => e.path === "/a/sub")?.type === "dir");
  const fresh = newFs();
  applyFsOp(fresh, { op: "write", path: "/a/f.txt", data: new TextEncoder().encode("REPLAY"), binary: false });
  applyFsOp(fresh, { op: "mkdir", path: "/a/m" });
  applyFsOp(fresh, { op: "rename", from: "/a/f.txt", to: "/a/m/moved.txt" });
  applyFsOp(fresh, { op: "delete", path: "/a/m/moved.txt" });
  check("applyFsOp replays the full op set", !fsExists(fresh, "/a/f.txt") && fsExists(fresh, "/a/m") && !fsExists(fresh, "/a/m/moved.txt"));
}

// ---------- 9. Value codecs ----------
console.log("\n[9] Codecs — text and binary-compatible data");
{
  const t = encodeValue(sv("héllo ✓"));
  check("string encodes as UTF-8 text", t.ok && !t.binary && new TextDecoder().decode((t as { data: Uint8Array }).data) === "héllo ✓");
  const b = encodeValue(bv(0, 1, 127, 200, 255));
  check("byte list encodes as binary", b.ok && (b as { binary: boolean }).binary && (b as { data: Uint8Array }).data.length === 5);
  check("text round-trips through decodeFile", (() => {
    const e = encodeValue(sv("ROUND TRIP"));
    return e.ok && fmtV(decodeFile(e)) === '"ROUND TRIP"';
  })());
  check("binary round-trips through decodeFile", (() => {
    const e = encodeValue(bv(7, 8, 9));
    return e.ok && fmtV(decodeFile(e)) === "[7, 8, 9]";
  })());
  check("empty string encodes to 0 bytes", encodeValue(sv("")).ok && (encodeValue(sv("")) as { data: Uint8Array }).data.length === 0);
  check("empty list encodes to 0 bytes (binary)", encodeValue(bv()).ok && (encodeValue(bv()) as { data: Uint8Array }).data.length === 0);
  check("int data rejected", !encodeValue(iv(5)).ok);
  check("number data rejected", !encodeValue({ valueType: "number", value: 1.5 }).ok);
  check("list of strings rejected", !encodeValue({ valueType: "list", items: [sv("a")] }).ok);
  check("list byte 256 rejected", !encodeValue(bv(256)).ok);
  check("list byte -1 rejected", !encodeValue(bv(-1)).ok);
  check("list float byte rejected", !encodeValue({ valueType: "list", items: [{ valueType: "number", value: 1.5 }] }).ok);
}

// ---------- 10. The VM surface: file nodes ----------
console.log("\n[10] File nodes — create/read/write/rename/delete through the VM");
// one file node + its inputs, printing the result
function fileProg(op: FileOp, a: Value, b?: Value): Program {
  const nodes: Program["nodes"] = [
    { id: "va", kind: "value", x: 0, y: 0, value: a },
    { id: "f", kind: "file", x: 140, y: 0, op },
    { id: "p", kind: "print", x: 300, y: 0 },
  ];
  const conns: Program["conns"] = [
    { id: "c1", from: "va", to: "f", port: "A" },
    { id: "c3", from: "f", to: "p" },
  ];
  if (b !== undefined) {
    nodes.push({ id: "vb", kind: "value", x: 140, y: -120, value: b });
    conns.push({ id: "c2", from: "vb", to: "f", port: "B" });
  }
  return { nodes, conns };
}
const paths = (rt: Runtime) => rt.getSnapshot().files.map((f) => `${f.path}${f.type === "dir" ? "/" : ""}`).join(" ");
{
  // create + write via a node
  const rt = new Runtime();
  rt.load(fileProg("write", sv("/docs/hello.txt"), sv("HELLO VFS")));
  const r = rt.step();
  check("FWRITE creates the file (auto-creating /docs)", paths(rt) === "/docs/ /docs/hello.txt", paths(rt));
  check("FWRITE outputs the byte count", r.outs.length === 1 && r.outs[0].value === 9, r.outs.map(fmtV).join(", "));
  check("FWRITE lands in fsops", r.fsops.length === 1 && r.fsops[0].op === "write");
  // read it back on the NEXT tick (tick-start snapshot semantics)
  rt.load(fileProg("read", sv("/docs/hello.txt")));
  const r2 = rt.step();
  check("FREAD returns the written string", r2.errs.length === 0 && fmtV(r2.outs[0]) === '"HELLO VFS"', r2.outs.map(fmtV).join(", "));
}
{
  // binary round-trip through the VM
  const rt = new Runtime();
  rt.load(fileProg("write", sv("/data.bin"), bv(10, 20, 255)));
  rt.step();
  rt.load(fileProg("read", sv("/data.bin")));
  const r = rt.step();
  check("binary write + read round-trips as a byte list", r.errs.length === 0 && fmtV(r.outs[0]) === "[10, 20, 255]", r.outs.map(fmtV).join(", "));
  check("snapshot flags the file binary with its size", (() => {
    const f = rt.getSnapshot().files.find((e) => e.path === "/data.bin");
    return !!f && f.binary && f.bytes === 3;
  })());
}
{
  // same-tick read sees the tick-START disk: write and read in one tick
  // (the write is accepted first — node array order — then the read fails)
  const prog: Program = {
    nodes: [
      { id: "pw", kind: "value", x: 0, y: 0, value: sv("/same.txt") },
      { id: "dw", kind: "value", x: 0, y: 120, value: sv("X") },
      { id: "fw", kind: "file", x: 140, y: 0, op: "write" },
      { id: "pr", kind: "value", x: 0, y: 260, value: sv("/same.txt") },
      { id: "fr", kind: "file", x: 140, y: 260, op: "read" },
      { id: "p", kind: "print", x: 300, y: 260 },
    ],
    conns: [
      { id: "c1", from: "pw", to: "fw", port: "A" },
      { id: "c2", from: "dw", to: "fw", port: "B" },
      { id: "c3", from: "pr", to: "fr", port: "A" },
      { id: "c4", from: "fr", to: "p" },
    ],
  };
  const rt = new Runtime();
  rt.load(prog);
  const r = rt.step();
  check("same-tick FREAD cannot see the same-tick FWRITE (snapshot discipline)",
    r.errs[0] === 'ERROR: FREAD - no such file "/same.txt"', r.errs.join(" | "));
  check("effects accepted before the error still commit (partial-tick policy)", rt.getSnapshot().files.some((e) => e.path === "/same.txt"), paths(rt));
  const r2 = rt.step();
  check("next tick reads the committed file", r2.errs.length === 0 && fmtV(r2.outs[0]) === '"X"');
}
{
  // mkdir, list, exists, rename, delete through nodes
  const rt = new Runtime();
  rt.load(fileProg("mkdir", sv("/dir")));
  check("FMKDIR creates a directory", rt.step().errs.length === 0 && rt.getSnapshot().files.some((e) => e.path === "/dir" && e.type === "dir"), paths(rt));
  rt.load(fileProg("mkdir", sv("/dir")));
  check("FMKDIR on an existing directory errors EXISTS", rt.step().errs[0] === 'ERROR: FMKDIR - "/dir" already exists');
  rt.load(fileProg("write", sv("/dir/f.txt"), sv("A")));
  rt.step();
  rt.load(fileProg("list", sv("/dir")));
  const rl = rt.step();
  check("FLIST lists sorted entry names as a string list", fmtV(rl.outs[0]) === '["f.txt"]', rl.outs.map(fmtV).join(", "));
  rt.load(fileProg("write", sv("/dir/a.txt"), sv("B")));
  rt.step();
  rt.load(fileProg("list", sv("/dir")));
  check("FLIST order is sorted", fmtV(rt.step().outs[0]) === '["a.txt", "f.txt"]');
  rt.load(fileProg("exists", sv("/dir/f.txt")));
  check("FEXISTS returns 1 for an existing file", fmtV(rt.step().outs[0]) === "1");
  rt.load(fileProg("exists", sv("/dir/missing")));
  check("FEXISTS returns 0 for a missing path (no error)", (() => { const e = rt.step(); return e.errs.length === 0 && fmtV(e.outs[0]) === "0"; })());
  rt.load(fileProg("exists", sv("/dir")));
  check("FEXISTS works on directories", fmtV(rt.step().outs[0]) === "1");
  rt.load(fileProg("rename", sv("/dir/f.txt"), sv("/dir/g.txt")));
  check("FREN renames", rt.step().errs.length === 0 && !rt.getSnapshot().files.some((e) => e.path === "/dir/f.txt") && rt.getSnapshot().files.some((e) => e.path === "/dir/g.txt"), paths(rt));
  rt.load(fileProg("delete", sv("/dir/g.txt")));
  check("FDEL deletes a file", rt.step().errs.length === 0 && !rt.getSnapshot().files.some((e) => e.path === "/dir/g.txt"), paths(rt));
  rt.load(fileProg("delete", sv("/dir")));
  check("FDEL on a non-empty directory errors NOT_EMPTY", rt.step().errs[0] === 'ERROR: FDELETE - directory "/dir" not empty');
  rt.load(fileProg("delete", sv("/dir/a.txt")));
  rt.step();
  rt.load(fileProg("delete", sv("/dir")));
  check("FDEL removes an empty directory", rt.step().errs.length === 0 && !rt.getSnapshot().files.some((e) => e.path === "/dir"), paths(rt));
}
{
  // the full error catalog through the VM
  const rt = new Runtime();
  rt.load(fileProg("read", sv("/missing.txt")));
  check("FREAD missing file: exact error", rt.step().errs[0] === 'ERROR: FREAD - no such file "/missing.txt"');
  rt.load(fileProg("read", sv("/")));
  check("FREAD root: exact error", rt.step().errs[0] === 'ERROR: FREAD - "/" is a directory');
  rt.load(fileProg("list", sv("/missing")));
  check("FLIST missing dir: exact error", rt.step().errs[0] === 'ERROR: FLIST - no such directory "/missing"');
  rt.load(fileProg("delete", sv("/missing")));
  check("FDEL missing file: exact error", rt.step().errs[0] === 'ERROR: FDELETE - no such file "/missing"');
  rt.load(fileProg("delete", sv("/")));
  check("FDEL root: exact error", rt.step().errs[0] === 'ERROR: FDELETE - invalid path "/"');
  rt.load(fileProg("rename", sv("/missing"), sv("/x")));
  check("FREN missing source: exact error", rt.step().errs[0] === 'ERROR: FRENAME - no such file "/missing"');
  rt.load(fileProg("write", sv("/p"), iv(5)));
  check("FWRITE non-string data: exact error", rt.step().errs[0] === "ERROR: FWRITE - data must be a string or a list of bytes (int 0..255)");
  rt.load(fileProg("write", sv("/p"), bv(300)));
  check("FWRITE out-of-range byte: same data error", rt.step().errs[0] === "ERROR: FWRITE - data must be a string or a list of bytes (int 0..255)");
  rt.load(fileProg("read", iv(42)));
  check("non-string path: exact error", rt.step().errs[0] === "ERROR: FREAD - path must be a string");
  // multi-op tick: mkdir + write into it in ONE tick (sequential validation)
  const multi: Program = {
    nodes: [
      { id: "m", kind: "file", x: 0, y: 0, op: "mkdir" },
      { id: "pm", kind: "value", x: -140, y: 0, value: sv("/new") },
      { id: "w", kind: "file", x: 0, y: 140, op: "write" },
      { id: "pw", kind: "value", x: -140, y: 140, value: sv("/new/f.txt") },
      { id: "dw", kind: "value", x: 0, y: 40, value: sv("IN") },
      { id: "pr", kind: "print", x: 160, y: 140 },
    ],
    conns: [
      { id: "c1", from: "pm", to: "m", port: "A" },
      { id: "c2", from: "pw", to: "w", port: "A" },
      { id: "c3", from: "dw", to: "w", port: "B" },
      { id: "c4", from: "w", to: "pr" },
    ],
  };
  const rt2 = new Runtime();
  rt2.load(multi);
  const rm = rt2.step();
  check("mkdir + write-into-it in ONE tick (effects validate against the evolving state)",
    rm.errs.length === 0 && rt2.getSnapshot().files.some((e) => e.path === "/new/f.txt"), rm.errs.join(" | ") + " | " + paths(rt2));
  // missing-input error
  const bare: Program = { nodes: [{ id: "f", kind: "file", op: "write", x: 0, y: 0 }], conns: [] };
  const rb = evaluate(bare);
  check("unwired file node reports waiting-for-inputs", rb.errs[0] === "ERROR: FWRITE - waiting for 2 inputs", rb.errs.join(" | "));
  const bareR: Program = { nodes: [{ id: "f", kind: "file", op: "read", x: 0, y: 0 }], conns: [] };
  check("unwired FREAD waits for 1 input", evaluate(bareR).errs[0] === "ERROR: FREAD - waiting for 1 input");
}

// ---------- 11. Persistence ----------
console.log("\n[11] Persistence — across ticks, reset(), load(); formatFs()");
{
  const rt = new Runtime();
  rt.load(fileProg("write", sv("/keep.txt"), sv("PERSIST")));
  rt.step();
  check("new Runtime starts with an empty disk", (() => { const r2 = new Runtime(); return r2.getSnapshot().files.length === 0; })());
  // vars are volatile, the disk is not
  rt.load(counterLike());
  rt.step();
  check("volatile state exists alongside the disk", rt.readVar("x").value === 1);
  rt.reset();
  check("reset() clears variables (reboot)", rt.readVar("x").value === 0 && rt.getSnapshot().tickCount === 0);
  check("reset() PRESERVES the disk", rt.getSnapshot().files.some((e) => e.path === "/keep.txt"), paths(rt));
  check("reset() preserves file contents", (() => {
    rt.load(fileProg("read", sv("/keep.txt")));
    return fmtV(rt.step().outs[0]) === '"PERSIST"';
  })());
  // load() mid-run is a live edit, not a disk wipe
  rt.load(fileProg("write", sv("/second.txt"), sv("2")));
  rt.step();
  check("program swaps keep the disk", rt.getSnapshot().files.length === 2, paths(rt));
  // a second program sees the first program's files
  rt.load(fileProg("exists", sv("/keep.txt")));
  check("files written by one program are visible to another", fmtV(rt.step().outs[0]) === "1");
  // formatFs is the only wipe
  rt.formatFs();
  check("formatFs() wipes the disk", rt.getSnapshot().files.length === 0, paths(rt));
}
function counterLike(): Program {
  return {
    nodes: [
      { id: "rx", kind: "read", name: "x", x: 0, y: 0 },
      { id: "one", kind: "value", x: 0, y: 100, value: iv(1) },
      { id: "add", kind: "operator", x: 140, y: 60, op: "add" },
      { id: "wx", kind: "write", name: "x", x: 280, y: 60 },
    ],
    conns: [
      { id: "c1", from: "rx", to: "add", port: "A" },
      { id: "c2", from: "one", to: "add", port: "B" },
      { id: "c3", from: "add", to: "wx" },
    ],
  };
}

// ---------- 12. The vfs demo, end to end ----------
console.log("\n[12] vfs demo — full lifecycle, idempotent re-run");
{
  const vfs = DEMOS.find((d) => d.id === "vfs")!.program;
  const rt = new Runtime();
  rt.load(vfs);
  rt.step();
  check("tick 1 (WRITE): two files, no errors", rt.getSnapshot().files.length === 3 && rt.getSnapshot().pc === "READ", paths(rt));
  const r2 = rt.step();
  check("tick 2 (READ): prints the text file", r2.errs.length === 0 && r2.outs.map(fmtV).join(",") === '"HELLO VFS"', r2.outs.map(fmtV).join(","));
  rt.step();
  check("tick 3 (REN): hello.txt became hi.txt", (() => {
    const p = paths(rt);
    return p.includes("/docs/hi.txt") && !p.includes("hello.txt");
  })(), paths(rt));
  rt.step();
  check("tick 4 (DEL): program halts, /docs remains (empty)", rt.getSnapshot().pc === null && paths(rt) === "/docs/", paths(rt));
  rt.reset();
  check("disk survives the demo + reset", rt.getSnapshot().files.length === 1 && rt.getSnapshot().files[0].path === "/docs");
  rt.load(vfs);
  for (let i = 0; i < 4; i++) rt.step();
  const errsRe = rt.getSnapshot().last?.errs ?? [];
  check("re-running the demo is idempotent (no errors on stale disk)", errsRe.length === 0, errsRe.join(" | "));
  check("re-run leaves the same final state", paths(rt) === "/docs/", paths(rt));
}

console.log(`\n========== FS TESTS: ${pass} passed, ${fail} failed ==========`);
if (fail) { console.log(failures.join("\n")); process.exit(1); }
