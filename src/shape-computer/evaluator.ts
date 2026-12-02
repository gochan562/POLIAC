import type { Connection, Ev, FileOp, GfxCmd, GfxOp, Mem, Node, Program, Result, Value} from "./types";
import { inputsOf, isSource, noInput, ready, waitingFor } from "./isa";
import { cloneFs, decodeFile, encodeValue, fsDelete, fsExists, fsListDir, fsMkdir, fsReadFile, fsRename, fsWriteFile, newFs, type FsDir, type FsErr, type FsOp } from "./fs";

const num = (v?: Value): v is Value & { value: number} =>
    !!v && (v.valueType === "int" || v.valueType === "number");

const asNum = (v: Value): number =>
    typeof v.value === "number" ? v.value : parseFloat(String(v.value));

// A valid state address (the read/write/load/store discipline): a
// non-negative integer (a memory cell), or any string (a named variable
// — the read/write face of the same address space). Anything else
// (negative, fractional, list) is invalid access and errors.
// Uninitialized addresses are NOT errors: load returns int 0 there,
// mirroring read of an unknown variable.
const addrOf = (v?: Value): number | string | null => {
    if (!v) return null;
    if (v.valueType === "string") return String(v.value);
    if (num(v) && Number.isInteger(asNum(v)) && asNum(v) >= 0) return asNum(v);
    return null;
};

function apply(op: string, a:Value, b:Value):{ok:true; v: Value} | {ok:false; msg:string} {
    // string + string = concat
    if (op ==="add" && a.valueType === "string" && b.valueType === "string") {
        return {ok:true, v: {valueType: "string", value: String(a.value) + String(b.value)}};
    }
    if (op === "add" && a.valueType === "list" && b.valueType === "list") {
        return {ok:true, v: {valueType: "list", items: [...(a.items ?? []), ...(b.items ?? [])]}};
    }
    if (!num(a) || !num(b))
        return {ok: false, msg: "ERROR: TYPE MISMATCH - expected number"};
    const x = asNum(a), y = asNum(b);
    const bothInt = a.valueType === "int" && b.valueType === "int";
    if (op === "add") {
        const s = x + y;
        return {ok: true, v: {valueType: bothInt ? "int" : "number", value: bothInt ? Math.round(s) : s}};
    };
    // subtraction — numeric-only, same typing as add (the DECJZ decrement of
    // the Minsky construction, §13; guarding against underflow is the
    // program's job, via `if`/`gt`)
    if (op === "sub") {
        const s = x - y;
        return {ok: true, v: {valueType: bothInt ? "int" : "number", value: bothInt ? Math.round(s) : s}};
    };
    if (op === "multiply") {
        const m = x * y;
        return {ok: true, v: {valueType: bothInt ? "int" : "number", value: bothInt ? Math.round(m) : m}};
    };
    if (op === "divide") {
        if (y === 0)
            return {ok: false, msg: "ERROR: DIVIDE BY ZERO"};
        const d = x/y;
        const clean = x%y===0&&bothInt;
        return {ok: true, v: {valueType: clean ? "int" : "number", value: clean ? Math.round(d) : d}};
    }
    if (op === "lt") return {ok: true, v: {valueType: "int", value: x<y ? 1 :0}};
    if (op === "gt") return {ok: true, v: {valueType: "int", value: x>y ? 1 : 0}};
    if (op === "eq") return {ok: true, v: {valueType: "int", value: x === y ? 1 : 0}};
    if (op === "neq") return {ok: true, v: {valueType: "int", value: x !== y ? 1 : 0}};
    return {ok: false, msg: "ERROR: UNKNOWN OPERATOR"};
}

// cycle check: DFS, gray = in-progress
function hasCycle(p:Program): string[] {
    const st: Record<string, "w"|"g"|"b"> = {};
    p.nodes.forEach(n => st[n.id] = "w");
    const cyc: string[] = [];
    const out = (id:string) => p.conns.filter((c) => c.from === id);
    const visit = (id: string)=> {
        if (st[id] === "g") {
            cyc.push(id);
            return;
        }
        if (st[id] === "b") return;
        st[id] = "g";
        for (const c of out (id)) visit(c.to);
        st[id] = "b";
    };
    p.nodes.forEach((n) => st[n.id] === "w" && visit(n.id));
    return cyc;
}

// Control flow — the region a label owns (§12): everything reachable from
// the label through wires that carry flow, plus every node feeding an
// active node (its data dependencies must fire so the region has inputs).
// Jump TARGET wires (jump.A, jumpif.A, jumpif.B) only NAME a destination —
// they never activate (a jumpif must not re-fire inside the region it
// jumps TO). Labels always seed, so a pulled label still delivers its
// name string without activating its own region.
function activeSet(p: Program, entry: Node): Set<string> {
    const byId = new Map(p.nodes.map((n) => [n.id, n]));
    const isTargetWire = (c: Connection) => {
        const t = byId.get(c.to);
        return !!t && ((t.kind === "jump" && c.port === "A") ||
            (t.kind === "jumpif" && (c.port === "A" || c.port === "B")));
    };
    const act = new Set<string>([entry.id]);
    const stack = [entry.id];
    while (stack.length) {
        const id = stack.pop()!;
        for (const c of p.conns.filter((cc) => cc.from === id)) {
            if (isTargetWire(c) || act.has(c.to)) continue;
            act.add(c.to);
            stack.push(c.to);
        }
    }
    // backward fixpoint: feeders of active nodes become active (their
    // values must be produced), but activation does not spread onward
    // from them to their other consumers
    let changed = true;
    while (changed) {
        changed = false;
        for (const c of p.conns) {
            if (act.has(c.to) && !act.has(c.from)) { act.add(c.from); changed = true; }
        }
    }
    return act;
}

// ---- virtual filesystem (§17) ----
// Which ports each file op needs before it can fire lives in isa.ts
// (FILE_PORTS) — the single source of truth shared with the editor.

// Map a structured fs error onto the machine's error-message style.
// `path` names the offending side (source or destination) of the op.
const fsErrMsg = (fop: FileOp, e: FsErr): string => {
    const F = `ERROR: F${fop.toUpperCase()}`;
    switch (e.code) {
        case "NO_FILE":     return `${F} - no such file "${e.path}"`;
        case "NO_DIR":      return `${F} - no such directory "${e.path}"`;
        case "IS_DIR":      return `${F} - "${e.path}" is a directory`;
        case "IS_FILE":     return `${F} - "${e.path}" is a file`;
        case "EXISTS":      return `${F} - "${e.path}" already exists`;
        case "NOT_EMPTY":   return `${F} - directory "${e.path}" not empty`;
        case "INTO_ITSELF": return `${F} - cannot move "${e.path}" into itself`;
        case "BAD_PATH":    return `${F} - invalid path "${e.path}"`;
    }
};

// ---- virtual display (§14) ----
// Which ports each gfx op needs before it can fire lives in isa.ts
// (GFX_PORTS) — the single source of truth shared with the editor.

// coordinate check (the validAddr discipline): numeric + integral
const gfxInt = (v: Value | undefined): number | null => {
    if (!num(v) || !Number.isInteger(asNum(v))) return null;
    return asNum(v);
};

// Build the command a gfx node emits, validating inputs HERE — a bad
// coordinate/color/string aborts the tick like every other invalid input,
// so the Runtime's rasterization is infallible.
function gfxCommand(n: Node, ps: { A?: Value; B?: Value; C?: Value; in?: Value }):
    { ok: true; cmd: GfxCmd } | { ok: false; msg: string } {
    const op = n.op as GfxOp;
    const coordErr = `ERROR: GFX ${op.toUpperCase()} - invalid coordinate (need integer)`;
    switch (op) {
        case "cls": return { ok: true, cmd: { op: "cls" } };
        case "pen": {
            const c = gfxInt(ps.in);
            if (c === null || c < 0 || c > 15)
                return { ok: false, msg: "ERROR: GFX PEN - invalid color (need int 0..15)" };
            return { ok: true, cmd: { op: "pen", color: c } };
        }
        case "px": {
            const x = gfxInt(ps.A), y = gfxInt(ps.B);
            if (x === null || y === null) return { ok: false, msg: coordErr };
            return { ok: true, cmd: { op: "px", x, y } };
        }
        case "rect": {
            const x = gfxInt(ps.A), y = gfxInt(ps.B), w = gfxInt(ps.C), h = gfxInt(ps.in);
            if (x === null || y === null || w === null || h === null) return { ok: false, msg: coordErr };
            return { ok: true, cmd: { op: "rect", x, y, w, h } };
        }
        case "line": {
            const x1 = gfxInt(ps.A), y1 = gfxInt(ps.B), x2 = gfxInt(ps.C), y2 = gfxInt(ps.in);
            if (x1 === null || y1 === null || x2 === null || y2 === null) return { ok: false, msg: coordErr };
            return { ok: true, cmd: { op: "line", x1, y1, x2, y2 } };
        }
        case "circle": {
            const cx = gfxInt(ps.A), cy = gfxInt(ps.B), r = gfxInt(ps.C);
            if (cx === null || cy === null || r === null) return { ok: false, msg: coordErr };
            return { ok: true, cmd: { op: "circle", cx, cy, r } };
        }
        case "text": {
            const x = gfxInt(ps.A), y = gfxInt(ps.B);
            if (x === null || y === null) return { ok: false, msg: coordErr };
            if (ps.in?.valueType !== "string")
                return { ok: false, msg: "ERROR: GFX TEXT - need a string value" };
            return { ok: true, cmd: { op: "text", x, y, s: String(ps.in.value ?? "") } };
        }
    }
}

// `fs` is the tick-start disk (read-only here): fread/flist/fexists resolve
// against it, so same-tick writes are invisible to them — the load/store
// discipline. Mutations are validated against a LAZY CLONE that accumulates
// the tick's accepted ops (fsWork), and land in r.fsops for the Runtime to
// replay on the live disk after the tick.
export function evaluate(p: Program, mem: Mem = new Map(), pc?: string, fs: FsDir = newFs()): Result {
    const evs: Ev[] = [];
    const outs: Value[] = [];
    const errs: string[] = [];
    const produced: Record<string,Value> = {};
    const writes: Result["writes"] = [];
    const stores: Result["stores"] = [];
    const fsops: FsOp[] = [];
    let fsWork: FsDir | null = null; // private evolving copy (lazily cloned)
    const work = (): FsDir => (fsWork ??= cloneFs(fs));
    const displays: Result["displays"] = [];
    const gfx: GfxCmd[] = [];
    let xy : Result["xy"] = null;
    let nextPc: string | undefined;
    let active: Set<string> | null = null; // control flow: this tick's region
    if (!p.nodes.length) return {evs, outs, errs, produced, writes, stores, fsops, displays, gfx, xy, pc: nextPc};

    // cycle check
    const cyc = hasCycle(p);
    if (cyc.length){
        const m = "ERROR: CIRCULAR DEPENDENCY";
        evs.push({ type: "err", msg: m, id: cyc[0]});
        errs.push(m);
        return {evs, outs, errs, produced, writes, stores, fsops, displays, gfx, xy, pc: nextPc};
    }

    // ---- control flow: labels partition the program into regions ----
    // Programs without labels evaluate exactly as before (active = null).
    const labelNodes = p.nodes.filter((n) => n.kind === "label");
    const labelByName = new Map<string, Node>();
    if (labelNodes.length) {
        for (const l of labelNodes) {
            const nm = l.name ?? "";
            if (labelByName.has(nm)) {
                const m = `ERROR: LABEL - duplicate name "${nm}"`;
                evs.push({type: "err", msg: m, id: l.id});
                errs.push(m);
                return {evs, outs, errs, produced, writes, stores, fsops, displays, gfx, xy, pc: nextPc};
            }
            labelByName.set(nm, l);
        }
        if (pc !== undefined && !labelByName.has(pc)) {
            // a location that no longer exists in this program: execute
            // nothing (freeze) — an invalid location can never corrupt
            // runtime state by restarting mid-state
            return {evs, outs, errs, produced, writes, stores, fsops, displays, gfx, xy, pc: nextPc};
        }
        // the entry point is the FIRST label in the program; an explicit
        // pc (from the Runtime) starts at its region
        const entry = labelByName.get(pc ?? (labelNodes[0].name ?? ""))!;
        active = activeSet(p, entry);
    }
    const nodeById = new Map(p.nodes.map((n) => [n.id, n]));
    const out = (id:string) => p.conns.filter((c) => c.from === id);

    const valAt : Record<string, Value> = {};
    const done: Record<string, boolean> = {};
    const ports: Record<string, {A?: Value; B?: Value; C?: Value; in?: Value}> = {};
    const q: string[] = [];

    // seed — the sources (isa.ts): constants, runtime-injected reads
    // (read = variables, in = hardware channels), and labels
    for (const n of p.nodes) {
        if ((n.kind === "value" || n.kind === "read" || n.kind === "in") && n.value){
            valAt[n.id] = n.value;
            done[n.id] = true;
            q.push(n.id);
        }
        // labels ALWAYS seed: their name string is a jump target, and the
        // active region reads it even while the label's own region is idle
        if (n.kind === "label") {
            valAt[n.id] = {valueType: "string", value: n.name ?? ""};
            done[n.id] = true;
            q.push(n.id);
        }
    }
    while (q.length) {
        const src = q.shift()!;
        const sv = valAt[src];
        if (!sv) continue;
        for (const c of out(src)) {
            const t = nodeById.get(c.to);
            if (!t) continue;
            // control flow: only the active label's region executes this
            // tick — inactive nodes neither fire nor error
            if (active && !active.has(t.id)) continue;
            evs.push({ type: "conn", id: c.id });
            evs.push({ type: "node", id: t.id });
            if (!ports[t.id]) ports[t.id] = {};
            const p = c.port ?? "in";
            ports[t.id][p] = sv;
            if (t.kind === "operator" && !done[t.id]){
                const ps = ports[t.id];
                if (ready(t, ps)) {
                    const r = apply(t.op!, ps.A!, ps.B!);
                    if ("msg" in r) {
                        evs.push({ type: "err", msg: r.msg, id: t.id });
                        errs.push(r.msg);
                        return { evs, outs, errs, produced, writes, stores, fsops, displays, gfx, xy, pc: nextPc };
                    }

                    valAt[t.id] = r.v;
                    done[t.id] = true;
                    evs.push({ type: "produce", id: t.id, value: r.v });
                    produced[t.id] = r.v;
                    q.push(t.id);
                }
            } else if (t.kind === "if" && !done[t.id]) {
                const ps = ports[t.id];
                if (ready(t, ps)) {
                    // Branch condition: must be numeric; truthiness = nonzero.
                    // A non-numeric condition is invalid access — error + abort,
                    // the same policy as operator TYPE MISMATCH and bad
                    // load/store addresses (it used to silently fall to B).
                    if (!num(ps.in)) {
                        const m = "ERROR: IF - invalid condition (need number)";
                        evs.push({type: "err", msg: m, id: t.id});
                        errs.push(m);
                        return { evs, outs, errs, produced, writes, stores, fsops, displays, gfx, xy, pc: nextPc };
                    }
                    const result = asNum(ps.in) !== 0 ? ps.A! : ps.B!;
                    valAt[t.id] = result;
                    done[t.id] = true;
                    evs.push({ type: "produce", id: t.id, value: result});
                    produced[t.id] = result;
                    q.push(t.id)
                }
            } else if (t.kind === "jump" && !done[t.id]) {
                // unconditional jump: `in` is the activation (any value —
                // the wire that carries flow here), `A` the target (a
                // string naming an existing label)
                const ps = ports[t.id];
                if (ready(t, ps)) {
                    const tgt = ps.A!.valueType === "string" ? labelByName.get(String(ps.A!.value ?? "")) : undefined;
                    if (!tgt) {
                        const m = ps.A!.valueType === "string"
                            ? `ERROR: JUMP - unknown target "${String(ps.A!.value)}"`
                            : "ERROR: JUMP - invalid target (need label name string)";
                        evs.push({ type: "err", msg: m, id: t.id });
                        errs.push(m);
                        return { evs, outs, errs, produced, writes, stores, fsops, displays, gfx, xy, pc: nextPc };
                    }
                    done[t.id] = true;
                    nextPc = tgt.name ?? "";
                    evs.push({ type: "jump", id: t.id, target: nextPc });
                }
            } else if (t.kind === "jumpif" && !done[t.id]) {
                // conditional jump: same condition semantics as `if` (nonzero
                // numeric = true, non-numeric → error). A = true target,
                // B = false target — an absent B on a false condition falls
                // off the program (halt)
                const ps = ports[t.id];
                if (ready(t, ps)) {
                    if (!num(ps.in)) {
                        const m = "ERROR: JUMPIF - invalid condition (need number)";
                        evs.push({ type: "err", msg: m, id: t.id });
                        errs.push(m);
                        return { evs, outs, errs, produced, writes, stores, fsops, displays, gfx, xy, pc: nextPc };
                    }
                    done[t.id] = true;
                    const take = asNum(ps.in) !== 0;
                    const tv = take ? ps.A! : ps.B;
                    if (tv !== undefined) {
                        const tgt = tv.valueType === "string" ? labelByName.get(String(tv.value ?? "")) : undefined;
                        if (!tgt) {
                            const m = tv.valueType === "string"
                                ? `ERROR: JUMPIF - unknown target "${String(tv.value)}"`
                                : "ERROR: JUMPIF - invalid target (need label name string)";
                            evs.push({ type: "err", msg: m, id: t.id });
                            errs.push(m);
                            return { evs, outs, errs, produced, writes, stores, fsops, displays, gfx, xy, pc: nextPc };
                        }
                        nextPc = tgt.name ?? "";
                        evs.push({ type: "jump", id: t.id, target: nextPc });
                    }
                }
            } else if (t.kind === "print" && !done[t.id]) {
                done[t.id] = true;
                const v = ports[t.id].in!;
                evs.push({type: "out", value: v});
                outs.push(v);
            } else if (t.kind === "write" && !done[t.id]) {
                done[t.id] = true;
                const v = ports[t.id].in!;
                evs.push({type: "write", name: t.name ?? "_", value: v});
                writes.push({name: t.name ?? "_", value: v});
            } else if (t.kind === "load" && !done[t.id]) {
                // state read: fires when its address input (A) arrives.
                // The address is a VALUE, so it can be computed mid-graph:
                // a non-negative integer addresses a memory cell, a string
                // addresses a named variable — ONE state space (§20).
                const ps = ports[t.id];
                if (ps.A !== undefined) {
                    const a = addrOf(ps.A);
                    if (a === null) {
                        const m = "ERROR: LOAD - invalid address (need integer >= 0 or a string name)";
                        evs.push({type: "err", msg: m, id: t.id});
                        errs.push(m);
                        return { evs, outs, errs, produced, writes, stores, fsops, displays, gfx, xy, pc: nextPc };
                    }
                    // tick-start state snapshot; uninitialized -> int 0
                    const v = mem.get(a) ?? {valueType: "int", value: 0};
                    valAt[t.id] = v;
                    done[t.id] = true;
                    evs.push({ type: "produce", id: t.id, value: v});
                    produced[t.id] = v;
                    q.push(t.id);
                }
            } else if (t.kind === "store" && !done[t.id]) {
                // state write: fires when address (A) and value (B) both
                // arrive. An integer address stores a memory cell, a string
                // address stores a variable — write is the static-name face
                // of exactly this. Commits after evaluation (same as write):
                // a same-tick load of the address sees the old value.
                const ps = ports[t.id];
                if (ready(t, ps)) {
                    const a = addrOf(ps.A);
                    if (a === null) {
                        const m = "ERROR: STORE - invalid address (need integer >= 0 or a string name)";
                        evs.push({type: "err", msg: m, id: t.id});
                        errs.push(m);
                        return { evs, outs, errs, produced, writes, stores, fsops, displays, gfx, xy, pc: nextPc };
                    }
                    done[t.id] = true;
                    evs.push({type: "store", addr: a, value: ps.B!});
                    stores.push({addr: a, value: ps.B!});
                }
            } else if (t.kind === "file" && !done[t.id]) {
                // filesystem op (§17): fires when its path input (A) — and
                // for write/rename the second argument (B) — arrives (the
                // port table lives in isa.ts).
                // Reads resolve against the tick-start disk; mutations are
                // validated against the evolving work clone and recorded in
                // fsops for the Runtime to commit after the tick.
                const ps = ports[t.id];
                const fop = t.op as FileOp | undefined;
                if (fop && ready(t, ps)) {
                    const F = `ERROR: F${(fop ?? "").toUpperCase()}`;
                    const fail = (msg: string) => {
                        evs.push({ type: "err", msg, id: t.id });
                        errs.push(msg);
                        return { evs, outs, errs, produced, writes, stores, fsops, displays, gfx, xy, pc: nextPc };
                    };
                    if (ps.A?.valueType !== "string") return fail(`${F} - path must be a string`);
                    if (fop === "rename" && ps.B?.valueType !== "string") return fail(`${F} - destination must be a string`);
                    const path = String(ps.A.value ?? "");
                    const emit = (v: Value) => {
                        valAt[t.id] = v;
                        done[t.id] = true;
                        evs.push({ type: "produce", id: t.id, value: v });
                        produced[t.id] = v;
                        q.push(t.id);
                    };
                    if (fop === "read") {
                        const r = fsReadFile(fs, path);
                        if (!r.ok) return fail(fsErrMsg("read", r.err));
                        emit(decodeFile(r.value));
                    } else if (fop === "exists") {
                        // never errors on a missing path — that IS the answer
                        emit({ valueType: "int", value: fsExists(fs, path) ? 1 : 0 });
                    } else if (fop === "list") {
                        const r = fsListDir(fs, path);
                        if (!r.ok) return fail(fsErrMsg("list", r.err));
                        emit({ valueType: "list", items: r.value.map((n) => ({ valueType: "string", value: n })) });
                    } else if (fop === "write") {
                        const d = encodeValue(ps.B!);
                        if (!d.ok) return fail(d.msg);
                        const r = fsWriteFile(work(), path, d.data, d.binary);
                        if (!r.ok) return fail(fsErrMsg("write", r.err));
                        fsops.push({ op: "write", path, data: d.data, binary: d.binary });
                        emit({ valueType: "int", value: r.value }); // bytes written
                    } else if (fop === "delete") {
                        const r = fsDelete(work(), path);
                        if (!r.ok) return fail(fsErrMsg("delete", r.err));
                        fsops.push({ op: "delete", path });
                        emit({ valueType: "int", value: 1 });
                    } else if (fop === "rename") {
                        const to = String(ps.B!.value ?? "");
                        const r = fsRename(work(), path, to);
                        if (!r.ok) return fail(fsErrMsg("rename", r.err));
                        fsops.push({ op: "rename", from: path, to });
                        emit({ valueType: "int", value: 1 });
                    } else if (fop === "mkdir") {
                        const r = fsMkdir(work(), path);
                        if (!r.ok) return fail(fsErrMsg("mkdir", r.err));
                        fsops.push({ op: "mkdir", path });
                        emit({ valueType: "int", value: 1 });
                    }
                }
            }else if (t.kind === "display" && !done[t.id]) {
                done[t.id] = true;
                const v = ports[t.id].in!;
                evs.push({type: "display", name: t.name ?? "_", value: v});
                displays.push({name: t.name ?? "_", value: v});
            } else if (t.kind === "xy" && !done[t.id]){
                const ps = ports[t.id];
                if (ps.A !== undefined && ps.B !== undefined && num(ps.A) && num(ps.B)) {
                    done[t.id] = true;
                    const x = asNum(ps.A), y = asNum(ps.B)
                    evs.push( {type: "xy", x, y});
                    xy = {x,y};
                }
            } else if (t.kind === "gfx" && !done[t.id]) {
                // display command (§14): fires when all of the op's inputs
                // arrive (the port table lives in isa.ts), validates them
                // here, and lands in r.gfx — the Runtime rasterizes the
                // command list after the tick
                const ps = ports[t.id];
                const gop = t.op as GfxOp | undefined;
                if (gop && ready(t, ps)) {
                    const g = gfxCommand(t, ps);
                    if ("msg" in g) {
                        evs.push({ type: "err", msg: g.msg, id: t.id });
                        errs.push(g.msg);
                        return { evs, outs, errs, produced, writes, stores, fsops, displays, gfx, xy, pc: nextPc };
                    }
                    done[t.id] = true;
                    evs.push({ type: "gfx", id: t.id, cmd: g.cmd });
                    gfx.push(g.cmd);
                }
            }
        }
    }
    // surface missing-input errors — generated from the isa.ts port
    // table, so the message can never drift from the declared inputs
    for (const n of p.nodes) {
        // control flow: nodes outside this tick's region are skipped
        // silently — they are not executing, not broken
        if (active && !active.has(n.id)) continue;
        const ps = ports[n.id] ?? {};
        // sources (value/read/in) are seeded by the Runtime's inject();
        // without a value there is nothing to report — pure evaluate()
        // on them just stays silent (documented semantics). Labels never
        // wait (they seed themselves).
        if (isSource(n)) continue;
        if (done[n.id]) continue;
        if (inputsOf(n).length === 0) continue; // nothing declared to wait for
        // sinks with a single `in` (write/print/display) and load report
        // "no input"/"waiting" distinctly (legacy shapes preserved);
        // everything else: the uniform waiting-for-N-inputs form
        const m = (n.kind === "write" || n.kind === "print" || n.kind === "display")
            ? noInput(n)
            : waitingFor(n, ps);
        evs.push({type: "err", msg: m, id: n.id});
        errs.push(m);
    }
    return {evs, outs, errs, produced, writes, stores, fsops, displays, gfx, xy, pc: nextPc};
}

// tiny helpers shared with UI

let _id = 0;
export const uid = (p: string) => `${p}${++_id}`;

// diameter for value circles. log-magnitude mapping (bounded)

export const MIN_D = 28, MAX_D = 64;
export function dia(v: Value | undefined): number {
    if (!v) return MIN_D;
    if (v.valueType === "string" || v.valueType === "list") return 48;
    const n = typeof v.value === "number" ? Math.abs(v.value) : 0;
    if (n === 0) return MIN_D;
    return Math.max(MIN_D, Math.min(MAX_D, MIN_D + Math.log10(n+1)*14));

}

export const COLOR = {
    int:"#22c55e",
    number:"#38bdf8",
    string:"#fb923c",
    list:"#a78bfa",
    op:"#cbd5e1",
    conn:"#475569",
    connActive:"#e2e8f0",
    read: "#facc15",
    write:"#f97316",
    load: "#2dd4bf",
    store:"#6366f1",
    file:"#7c3aed",
    in:"#22d3ee",
    if:"#e879f9",
    label:"#f59e0b",
    jump:"#f43f5e",
    jumpif:"#ec4899",
    display:"#a3e635",
    xy:"#fb7185",
    gfx:"#f0abfc",
};

//port positions for node
export function port(n: Node, p: "A" | "B" | "C" | "in" | "out"): { x: number; y: number } {
    if (n.kind === "value" || n.kind=== "read" || n.kind === "in") {
        const r = dia(n.value) / 2;
        return p === "out" ? { x: n.x + r, y: n.y } : { x: n.x, y: n.y };}
    if (n.kind === "operator"){
        const h = 28;
        if (p === "A") return {x: n.x, y: n.y - h};
        if (p === "B") return {x: n.x, y: n.y + h};
        return {x: n.x + h, y: n.y};
    }
    if (n.kind === "if"){
        const h = 32;
        if (p === "in") return {x: n.x - h, y: n.y};
        if (p === "A") return {x: n.x, y: n.y-h};
        if (p === "B") return {x: n.x, y: n.y+h};
        return {x: n.x + h, y: n.y};
    }
    if (n.kind === "xy") {
        const h = 28;
        if (p === "A") return {x: n.x, y: n.y - h};
        if (p === "B") return {x: n.x, y: n.y + h};
        return {x: n.x, y: n.y};
    }
    if (n.kind === "load") {
        // address in on the left (single data input, like print/write "in"),
        // value out on the right
        const h = 32;
        if (p === "A") return {x: n.x - h, y: n.y};
        return {x: n.x + h, y: n.y};
    }
    if (n.kind === "store") {
        // A = address (top), B = value (bottom) — the operator/xy two-input
        // convention; store is a sink, there is no out port
        const h = 32;
        if (p === "A") return {x: n.x, y: n.y - h};
        if (p === "B") return {x: n.x, y: n.y + h};
        return {x: n.x, y: n.y};
    }
    if (n.kind === "file") {
        // filesystem op (§17): A = path on the left (the load convention),
        // B = second argument (write data / rename destination) on top,
        // result out on the right — never collides with A or B
        const h = 36;
        if (p === "A") return {x: n.x - h, y: n.y};
        if (p === "B") return {x: n.x, y: n.y - h};
        return {x: n.x + h, y: n.y};
    }
    if (n.kind === "label") {
        // location marker: source-like, name string out to the right
        const h = 38;
        return p === "out" ? {x: n.x + h, y: n.y} : {x: n.x, y: n.y};
    }
    if (n.kind === "jump") {
        // activation (in, left), target (A, top)
        if (p === "in") return {x: n.x - 38, y: n.y};
        if (p === "A") return {x: n.x, y: n.y - 24};
        return {x: n.x, y: n.y};
    }
    if (n.kind === "jumpif") {
        // the `if` layout minus the output: cond (in, left), A (top), B (bottom)
        const h = 32;
        if (p === "in") return {x: n.x - h, y: n.y};
        if (p === "A") return {x: n.x, y: n.y - h};
        if (p === "B") return {x: n.x, y: n.y + h};
        return {x: n.x, y: n.y};
    }
    if (n.kind === "gfx") {
        // A (top) / B (bottom) follow the operator convention; C sits at the
        // upper-left, the `in` port at the lower-left (they never co-occur
        // with A/B on the same side, so 4 inputs fit cleanly)
        const h = 34;
        if (p === "A") return {x: n.x, y: n.y - h};
        if (p === "B") return {x: n.x, y: n.y + h};
        if (p === "C") return {x: n.x - h, y: n.y - h * 0.66};
        if (p === "in") return {x: n.x - h, y: n.y + h * 0.66};
        return {x: n.x + h, y: n.y};
    }
    if (n.kind === "print" || n.kind === "write" || n.kind === "display") {
        const h = 32;
        if (p === "in") return {x: n.x - h, y: n.y};
        if (p === "out") return {x: n.x + h, y: n.y};
    }
    return {x: n.x, y: n.y};
}

// cubic bezier for connection curves
export function path (a: {x:number; y:number}, b: {x:number; y:number}): string {
    const dx = Math.max(40, Math.abs(b.x - a.x) * 0.5);
    return `M ${a.x} ${a.y} C ${a.x + dx} ${a.y}, ${b.x - dx} ${b.y}, ${b.x} ${b.y}`;
}

export function fmt(v: Value | undefined): string {
    if (!v) return "";
    if (v.valueType === "string") return `"${v.value}"`;
    if (v.valueType === "list") return `[${(v.items ?? []).map(fmt).join(", ")}]`;
    if (typeof v.value === "number") return Number.isInteger(v.value) ? String(v.value) : String(parseFloat(v.value.toFixed(4)));
    return String(v.value);
}

export const poly = (sides: number, r: number, rot = -Math.PI/2): string =>
    Array.from({length: sides}, (_, i) => {
        const a = rot + (i * 2 * Math.PI) / sides;
        return `${(r * Math.cos(a)).toFixed(1)},${(r * Math.sin(a)).toFixed(1)}`;
    }).join(" ");

export const star = (points: number, outer: number, inner: number, rot = -Math.PI / 2): string =>
  Array.from({ length: points * 2 }, (_, i) => {
    const r = i % 2 === 0 ? outer : inner;
    const a = rot + (i * Math.PI) / points;
    return `${(r * Math.cos(a)).toFixed(1)},${(r * Math.sin(a)).toFixed(1)}`;
  }).join(" ");

export const diamond = (r: number): string =>
    `0,${-r} ${r},0 0,${r} ${-r},0`;
