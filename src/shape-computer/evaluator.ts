import type { Connection, EvalEnv, Ev, FileOp, GfxCmd, GfxOp, LogicOp, Mem, Node, Program, Result, Value} from "./types";
import { asBit, bitOf, busMax, inWidthReq, inputsOf, isBusWidth, isSource, noInput, nodeName, outPinsOf, ready, staticOutWidth, waitingFor, MAX_BUS } from "./isa";
import { getCompiled, type CompiledGraph, type CompiledRegion } from "./graph";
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

// Control flow — the region a label owns (§12): everything reachable from
// the label through wires that carry flow, plus every node feeding an
// active node (its data dependencies must fire so the region has inputs).
// Jump TARGET wires (jump.A, jumpif.A, jumpif.B) only NAME a destination —
// they never activate (a jumpif must not re-fire inside the region it
// jumps TO). Labels always seed, so a pulled label still delivers its
// name string without activating its own region.
// (The traversal itself lives in graph.ts: forward DFS + one reverse BFS
// over precomputed adjacency, compiled once per program version.)

// A produced value has a natural width on width-typed parts; a wire that
// declares a DIFFERENT width is a wiring fault — refused at execution
// (the editor blocks it interactively; this is the backstop). natW ===
// null (word-level parts) accepts any wire.
function checkOutWidths(t: Node, natW: number | null, pin: string, conns: readonly Connection[]): string | null {
    if (natW === null) return null;
    for (const c of conns) {
        if (c.from !== t.id) continue;
        if ((c.fromPort ?? "out") !== pin) continue;
        if (c.width !== undefined && c.width !== natW)
            return `ERROR: WIDTH - ${nodeName(t)} output is ${natW} bit${natW === 1 ? "" : "s"} (wire declares ${c.width})`;
    }
    return null;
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
//
// `env` carries what the Runtime injects beyond the program: the
// tick-start values of read/in sources (by node id — no program copy is
// built per tick) and the stored state of the flip-flops/registers.
// Omitted = pure evaluation with exactly the original semantics.
export function evaluate(p: Program, mem: Mem = new Map(), pc?: string, fs: FsDir = newFs(), env: EvalEnv = {}): Result {
    const evs: Ev[] = [];
    // Quiet evaluation keeps the semantic result channels (outputs, errors,
    // state captures, memory updates, etc.) but does not allocate the bulky
    // visual node/connection/produce event log. Full remains the default.
    const logVisualEvents = env.events !== "quiet";
    const outs: Value[] = [];
    const errs: string[] = [];
    // Missing-input diagnostics are scoped to one tick and one node/error
    // identity. Repeated deliveries or repeated appearances of the same
    // expanded node must not fill the error strip with duplicates, while
    // two different nodes (including two chip instances) keep their own
    // diagnostics (P4/C6).
    const reportedWaiting = new Set<string>();
    const produced: Record<string,Value> = {};
    const writes: Result["writes"] = [];
    const stores: Result["stores"] = [];
    const fsops: FsOp[] = [];
    let fsWork: FsDir | null = null; // private evolving copy (lazily cloned)
    const work = (): FsDir => (fsWork ??= cloneFs(fs));
    const displays: Result["displays"] = [];
    const gfx: GfxCmd[] = [];
    const ffNext: Record<string, Value> = {}; // stateful parts' tick-boundary captures
    let xy : Result["xy"] = null;
    let nextPc: string | undefined;
    let active: CompiledRegion | null = null; // control flow: this tick's region
    let compiled: CompiledGraph | null = null;
    const finish = (): Result => {
        // A single-output chip has one lossless boundary value, so expose
        // it under the instance id as well as the canonical output-pin id.
        // Multi-output chips deliberately get no bare alias: one instance
        // key cannot represent two different values without losing one.
        if (compiled) {
            for (const chip of compiled.chips) {
                if (chip.outputs.length !== 1) continue;
                const output = chip.outputs[0];
                const value = produced[output.boundaryId];
                if (value !== undefined && produced[chip.id] === undefined) {
                    produced[chip.id] = value;
                }
            }
        }
        return { evs, outs, errs, produced, writes, stores, fsops, displays, gfx, xy, pc: nextPc, ffNext };
    };
    // error + abort (one shape for every invalid input — id highlights the node)
    const fail = (m: string, id?: string): Result => {
        evs.push({ type: "err", msg: m, id });
        errs.push(m);
        return finish();
    };
    const reportWaiting = (id: string, msg: string): void => {
        const key = JSON.stringify([id, msg]);
        if (reportedWaiting.has(key)) return;
        reportedWaiting.add(key);
        evs.push({ type: "err", msg, id });
        errs.push(msg);
    };
    // the compiled graph: adjacency, cycle check, component expansion and
    // region analysis — computed once per program version and cached
    compiled = getCompiled(p);
    const g = compiled;
    if (g.expandError) {
        evs.push({ type: "err", msg: g.expandError.msg, id: g.expandError.id });
        errs.push(g.expandError.msg);
        return finish();
    }
    if (g.inputDefaultErrors.length) {
        for (const error of g.inputDefaultErrors) {
            evs.push({ type: "err", msg: error.msg, id: error.id });
            errs.push(error.msg);
        }
        return finish();
    }
    if (g.driverConflicts.length) {
        for (const conflict of g.driverConflicts) {
            evs.push({ type: "err", msg: conflict.msg, id: conflict.id });
            errs.push(conflict.msg);
        }
        return finish();
    }
    // An empty top-level program is valid. Component definitions are still
    // validated above, so a broken unused library definition cannot hide.
    if (!p.nodes.length) return finish();
    if (g.cycle) {
        const m = "ERROR: CIRCULAR DEPENDENCY";
        evs.push({ type: "err", msg: m, id: g.cycle });
        errs.push(m);
        return finish();
    }

    // ---- control flow: labels partition the program into regions ----
    // Programs without labels evaluate exactly as before (active = null).
    if (g.hasFlow) {
        if (g.duplicateLabel) {
            const m = `ERROR: LABEL - duplicate name "${g.duplicateLabel.name}"`;
            evs.push({type: "err", msg: m, id: g.duplicateLabel.id});
            errs.push(m);
            return finish();
        }
        if (pc !== undefined && !g.labelByName.has(pc)) {
            // a location that no longer exists in this program: execute
            // nothing (freeze) — an invalid location can never corrupt
            // runtime state by restarting mid-state
            return finish();
        }
        // the entry point is the FIRST label in the program; an explicit
        // pc (from the Runtime) starts at its region
        const entry = g.labelByName.get(pc ?? (g.labels[0].name ?? ""))!;
        active = g.active(entry.id);
    }
    const nodeById = g.nodeById;
    const out = (id: string) => g.outOf.get(id) ?? [];
    const seedSources = active?.sources ?? g.sources;

    const valAt : Record<string, Value> = {};
    const done: Record<string, boolean> = {};
    const ports: Record<string, {A?: Value; B?: Value; C?: Value; in?: Value}> = {};
    // altVal: values on SECONDARY output pins (dff nQ, demux Y1, split b1..)
    // keyed `${nodeId}·${pin}`; valAt holds every node's primary output
    const altVal: Record<string, Value> = {};
    // portW: the DECLARED width each delivered wire had (0 = word wire),
    // for the wire-derived widths of mux/demux/join
    const portW: Record<string, Record<string, number>> = {};
    const q: string[] = [];

    // seed — the sources (isa.ts): constants, runtime-injected reads
    // (read = variables, in = hardware channels), and labels. env.injects
    // carries the Runtime's tick-start values by node id (no program copy
    // per tick); a pure evaluate() call seeds from the node's own value.
    for (const source of seedSources) {
        const n = source.node;
        if (n.kind === "value" || n.kind === "read" || n.kind === "in") {
            const sv = env.injects?.get(n.id) ?? n.value;
            if (sv) {
                valAt[n.id] = sv;
                done[n.id] = true;
                q.push(n.id);
            }
        }
        // labels ALWAYS seed: their name string is a jump target, and the
        // active region reads it even while the label's own region is idle
        if (n.kind === "label") {
            valAt[n.id] = {valueType: "string", value: n.name ?? ""};
            done[n.id] = true;
            q.push(n.id);
        }
        // stateful logic parts seed their Q output from the stored state
        // (tick-start snapshot — the register discipline) and deliver it
        // immediately; their own fire (a possible state capture) happens
        // when D/data and clk/load arrive. NOT done: an unwired flip-flop
        // reports waiting, like any other part with missing inputs.
        if (n.kind === "dff" || n.kind === "reg") {
            const qv: Value = env.ff?.get(n.id) ?? { valueType: "int", value: 0 };
            valAt[n.id] = qv;
            if (n.kind === "dff") altVal[`${n.id}·nQ`] = { valueType: "int", value: asBit(qv) === 1 ? 0 : 1 };
            q.push(n.id);
        }
    }

    // Optional chip inputs. A definition-level pin default applies only to
    // an instance whose boundary was left unconnected (the compiled graph
    // records that fact). The default is an exact typed Value and travels
    // through the ordinary pin/wire path, so all normal width/type checks
    // still apply. Required inputs are absent from this map and therefore
    // keep their missing-input error (P4/C2).
    for (const [pinId, defaultValue] of g.inputDefaults) {
        if (active) {
            // An unconnected default pin has no incoming structural edge, so
            // the pin itself is not pulled into a flow region. It is active
            // when the circuit it feeds is active: seed only if one of its
            // outgoing targets belongs to the current region.
            const targets = g.outOf.get(pinId) ?? [];
            if (!targets.some((c) => active.ids.has(c.to))) continue;
        }
        const pin = nodeById.get(pinId);
        if (!pin) continue;
        ports[pinId] = { in: defaultValue };
        valAt[pinId] = defaultValue;
        done[pinId] = true;
        produced[pinId] = defaultValue;
        if (logVisualEvents) evs.push({ type: "produce", id: pinId, value: defaultValue });
        q.push(pinId);
    }

    // Wire pickup: which value leaves the source. The primary output is
    // `valAt` (explicitly naming it — "Q", "Y0", "b0" — also reads it);
    // any other fromPort reads the secondary-pin map.
    const resolvePin = (srcId: string, pin: string | undefined): Value | undefined => {
        if (!pin || pin === "out") return valAt[srcId];
        const snode = nodeById.get(srcId);
        if (snode && outPinsOf(snode)[0] === pin) return valAt[srcId];
        return altVal[`${srcId}·${pin}`];
    };

    // head-index FIFO (never Array.shift — O(N²) on long queues). The
    // order is exactly the old shift() order.
    for (let head = 0; head < q.length; head++) {
        const src = q[head];
        if (valAt[src] === undefined) continue; // nothing to deliver (no value seeded)
        for (const c of out(src)) {
            const t = nodeById.get(c.to);
            if (!t) continue;
            // control flow: only the active label's region executes this
            // tick — inactive nodes neither fire nor error
            if (active && !active.ids.has(t.id)) continue;
            const sv = resolvePin(src, c.fromPort);
            if (!sv) continue; // named a pin that does not exist (editor prevents) — skip like a missing node
            if (logVisualEvents) {
                evs.push({ type: "conn", id: c.id });
                evs.push({ type: "node", id: t.id });
            }
            if (!ports[t.id]) ports[t.id] = {};
            const p = c.port ?? "in";
            ports[t.id][p] = sv;
            // wire discipline (ISA v3): a DECLARED bus (Connection.width)
            // carries unsigned integers that must fit; an undeclared wire
            // is the legacy word wire. Width-strict parts (reg data,
            // split) additionally demand a declared wire of exactly the
            // right width; gates demand declared wires to be 1 bit.
            {
                const bw = c.width;
                if (bw !== undefined) {
                    if (!isBusWidth(bw)) {
                        const m = `ERROR: BUS - invalid wire width ${bw} (need 1..${32})`;
                        evs.push({ type: "err", msg: m, id: t.id });
                        errs.push(m);
                        return finish();
                    }
                    const nv = num(sv) ? asNum(sv) : NaN;
                    if (!Number.isInteger(nv) || nv < 0 || nv > busMax(bw)) {
                        const m = Number.isInteger(nv) && nv >= 0
                            ? `ERROR: BUS - value ${sv.value} does not fit a ${bw}-bit wire`
                            : `ERROR: BUS - value ${fmt(sv)} is not a bus value (need an unsigned integer)`;
                        evs.push({ type: "err", msg: m, id: t.id });
                        errs.push(m);
                        return finish();
                    }
                }
                const wr = inWidthReq(t, p);
                if (wr) {
                    const declared = c.width;
                    const ok = declared === undefined ? !wr.strict : declared === wr.bits;
                    if (!ok) {
                        const got = declared === undefined ? "no declared width" : `${declared} bit${declared === 1 ? "" : "s"}`;
                        const m = `ERROR: WIDTH - ${nodeName(t)} input needs a ${wr.bits}-bit wire (got ${got})`;
                        evs.push({ type: "err", msg: m, id: t.id });
                        errs.push(m);
                        return finish();
                    }
                }
            }
            if (c.width !== undefined) (portW[t.id] ??= {})[p] = c.width;
            if (t.kind === "operator" && !done[t.id]){
                const ps = ports[t.id];
                if (ready(t, ps)) {
                    const r = apply(t.op!, ps.A!, ps.B!);
                    if ("msg" in r) {
                        evs.push({ type: "err", msg: r.msg, id: t.id });
                        errs.push(r.msg);
                        return finish();
                    }

                    valAt[t.id] = r.v;
                    done[t.id] = true;
                    if (logVisualEvents) evs.push({ type: "produce", id: t.id, value: r.v });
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
                        return finish();
                    }
                    const result = asNum(ps.in) !== 0 ? ps.A! : ps.B!;
                    valAt[t.id] = result;
                    done[t.id] = true;
                    if (logVisualEvents) evs.push({ type: "produce", id: t.id, value: result});
                    produced[t.id] = result;
                    q.push(t.id)
                }
            } else if (t.kind === "jump" && !done[t.id]) {
                // unconditional jump: `in` is the activation (any value —
                // the wire that carries flow here), `A` the target (a
                // string naming an existing label)
                const ps = ports[t.id];
                if (ready(t, ps)) {
                    const tgt = ps.A!.valueType === "string" ? g.labelByName.get(String(ps.A!.value ?? "")) : undefined;
                    if (!tgt) {
                        const m = ps.A!.valueType === "string"
                            ? `ERROR: JUMP - unknown target "${String(ps.A!.value)}"`
                            : "ERROR: JUMP - invalid target (need label name string)";
                        evs.push({ type: "err", msg: m, id: t.id });
                        errs.push(m);
                        return finish();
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
                        return finish();
                    }
                    done[t.id] = true;
                    const take = asNum(ps.in) !== 0;
                    const tv = take ? ps.A! : ps.B;
                    if (tv !== undefined) {
                        const tgt = tv.valueType === "string" ? g.labelByName.get(String(tv.value ?? "")) : undefined;
                        if (!tgt) {
                            const m = tv.valueType === "string"
                                ? `ERROR: JUMPIF - unknown target "${String(tv.value)}"`
                                : "ERROR: JUMPIF - invalid target (need label name string)";
                            evs.push({ type: "err", msg: m, id: t.id });
                            errs.push(m);
                            return finish();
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
                        return finish();
                    }
                    // tick-start state snapshot; uninitialized -> int 0
                    const v = mem.get(a) ?? {valueType: "int", value: 0};
                    valAt[t.id] = v;
                    done[t.id] = true;
                    if (logVisualEvents) evs.push({ type: "produce", id: t.id, value: v});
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
                        return finish();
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
                        return finish();
                    };
                    if (ps.A?.valueType !== "string") return fail(`${F} - path must be a string`);
                    if (fop === "rename" && ps.B?.valueType !== "string") return fail(`${F} - destination must be a string`);
                    const path = String(ps.A.value ?? "");
                    const emit = (v: Value) => {
                        valAt[t.id] = v;
                        done[t.id] = true;
                        if (logVisualEvents) evs.push({ type: "produce", id: t.id, value: v });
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
                        return finish();
                    }
                    done[t.id] = true;
                    evs.push({ type: "gfx", id: t.id, cmd: g.cmd });
                    gfx.push(g.cmd);
                }
            } else if (t.kind === "gate" && !done[t.id]) {
                // 1-bit Boolean logic: REAL truth tables over strict bit
                // inputs (int 0/1 only — never a numeric approximation;
                // anything else is invalid access, like a bad IF condition)
                const ps = ports[t.id];
                if (ready(t, ps)) {
                    const op = (t.op as LogicOp) ?? "and";
                    const a = asBit(ps[op === "not" ? "in" : "A"]);
                    const bb = op === "not" ? 0 : asBit(ps.B);
                    if (a === null || bb === null) {
                        return fail(`ERROR: ${nodeName(t)} - input is not a bit (need int 0 or 1)`, t.id);
                    }
                    const b: number = bb;
                    const werr = checkOutWidths(t, staticOutWidth(t), "out", out(t.id));
                    if (werr) return fail(werr, t.id);
                    let v: number;
                    switch (op) {
                        case "and":  v = a * b; break;
                        case "or":   v = a + b > 0 ? 1 : 0; break;
                        case "xor":  v = (a + b) % 2; break;
                        case "nand": v = 1 - a * b; break;
                        case "nor":  v = a + b === 0 ? 1 : 0; break;
                        case "xnor": v = (a + b) % 2 === 0 ? 1 : 0; break;
                        default:     v = 1 - a; break; // not
                    }
                    const ov: Value = { valueType: "int", value: v };
                    valAt[t.id] = ov;
                    done[t.id] = true;
                    if (logVisualEvents) evs.push({ type: "produce", id: t.id, value: ov });
                    produced[t.id] = ov;
                    q.push(t.id);
                }
            } else if (t.kind === "dff" && !done[t.id]) {
                // D flip-flop: Q (and nQ) already read the tick-start state
                // (seeded above). While CLK = 1 the part captures D — the
                // capture lands in ffNext and commits at the tick boundary,
                // so a Q fed back through wires can never race itself.
                const ps = ports[t.id];
                if (ready(t, ps)) {
                    const d = asBit(ps.A), clk = asBit(ps.B);
                    if (d === null || clk === null) {
                        return fail("ERROR: DFF - input is not a bit (need int 0 or 1)", t.id);
                    }
                    done[t.id] = true;
                    if (clk === 1) ffNext[t.id] = { valueType: "int", value: d };
                }
            } else if (t.kind === "reg" && !done[t.id]) {
                // clocked register (width W): its Q output is the tick-start
                // stored word; while load = 1 it captures its data bus (a
                // declared W-bit wire, range-checked at delivery)
                const ps = ports[t.id];
                if (ready(t, ps)) {
                    const w = t.width ?? 1;
                    if (!isBusWidth(w)) return fail(`ERROR: REG - invalid width ${t.width ?? "?"} (need 1..${MAX_BUS})`, t.id);
                    if (!num(ps.A)) return fail("ERROR: REG - data is not a bus value (need an unsigned integer)", t.id);
                    const load = asBit(ps.B);
                    if (load === null) return fail("ERROR: REG - load is not a bit (need int 0 or 1)", t.id);
                    done[t.id] = true;
                    if (load === 1) ffNext[t.id] = { valueType: "int", value: asNum(ps.A) };
                }
            } else if (t.kind === "mux" && !done[t.id]) {
                // multiplexer: sel (a bit) picks data0 (A) or data1 (B);
                // the two data wires must agree on width
                const ps = ports[t.id];
                if (ready(t, ps)) {
                    const sel = asBit(ps.in);
                    if (sel === null) return fail("ERROR: MUX - sel is not a bit (need int 0 or 1)", t.id);
                    const wA = portW[t.id]?.A ?? 0, wB = portW[t.id]?.B ?? 0;
                    if (wA !== wB) {
                        return fail(`ERROR: MUX - data wires must be the same width (got ${wA || "word"} and ${wB || "word"})`, t.id);
                    }
                    const natW = wA > 0 ? wA : null;
                    const werr = checkOutWidths(t, natW, "out", out(t.id));
                    if (werr) return fail(werr, t.id);
                    const result = sel === 1 ? ps.B! : ps.A!;
                    valAt[t.id] = result;
                    done[t.id] = true;
                    if (logVisualEvents) evs.push({ type: "produce", id: t.id, value: result });
                    produced[t.id] = result;
                    q.push(t.id);
                }
            } else if (t.kind === "demux" && !done[t.id]) {
                // demultiplexer: data → Y0 while sel = 0, → Y1 while sel = 1;
                // the unselected pin reads 0 (a real demux, not a route)
                const ps = ports[t.id];
                if (ready(t, ps)) {
                    const sel = asBit(ps.A);
                    if (sel === null) return fail("ERROR: DEMUX - sel is not a bit (need int 0 or 1)", t.id);
                    const wD = portW[t.id]?.in ?? 0;
                    const natW = wD > 0 ? wD : null;
                    for (const pin of ["Y0", "Y1"]) {
                        const werr = checkOutWidths(t, natW, pin, out(t.id));
                        if (werr) return fail(werr, t.id);
                    }
                    const d = ps.in!;
                    const zero: Value = { valueType: "int", value: 0 };
                    valAt[t.id] = sel === 0 ? d : zero;            // Y0 (primary)
                    altVal[`${t.id}·Y1`] = sel === 1 ? d : zero;
                    done[t.id] = true;
                    if (logVisualEvents) evs.push({ type: "produce", id: t.id, value: valAt[t.id] });
                    produced[t.id] = valAt[t.id];
                    q.push(t.id);
                }
            } else if (t.kind === "split" && !done[t.id]) {
                // bus splitter: a declared W-bit bus breaks out into W
                // one-bit pins b0..b{W-1} — one connection per bit, real
                // wires a hand can follow (never a cosmetic bundle)
                const w = t.width ?? 1;
                if (!isBusWidth(w)) return fail(`ERROR: SPLIT - invalid width ${t.width ?? "?"} (need 1..${MAX_BUS})`, t.id);
                const v = num(ports[t.id].in) ? asNum(ports[t.id].in!) : NaN;
                if (!Number.isInteger(v) || v < 0 || v > busMax(w)) {
                    return fail("ERROR: SPLIT - input is not a bus value (need an unsigned integer)", t.id);
                }
                for (let i = 0; i < w; i++) {
                    const werr = checkOutWidths(t, 1, `b${i}`, out(t.id));
                    if (werr) return fail(werr, t.id);
                }
                for (let i = 0; i < w; i++) {
                    const bv: Value = { valueType: "int", value: bitOf(v, i) };
                    if (i === 0) valAt[t.id] = bv;
                    else altVal[`${t.id}·b${i}`] = bv;
                }
                done[t.id] = true;
                if (logVisualEvents) evs.push({ type: "produce", id: t.id, value: valAt[t.id] });
                produced[t.id] = valAt[t.id];
                q.push(t.id);
            } else if (t.kind === "join" && !done[t.id]) {
                // bus joiner: A = low bits, B = high bits → one wider bus
                // (join a nibble pair into a byte; chain joins for words)
                const ps = ports[t.id];
                if (ready(t, ps)) {
                    const wA = portW[t.id]?.A ?? 0, wB = portW[t.id]?.B ?? 0;
                    if (!wA || !wB) {
                        return fail("ERROR: JOIN - both input wires need declared widths (set WIDTH on the wires)", t.id);
                    }
                    if (wA + wB > MAX_BUS) {
                        return fail(`ERROR: JOIN - result would be ${wA + wB} bits wide (max ${MAX_BUS})`, t.id);
                    }
                    if (!num(ps.A) || !num(ps.B)) {
                        return fail("ERROR: JOIN - inputs are not bus values (need unsigned integers)", t.id);
                    }
                    const natW = wA + wB;
                    const werr = checkOutWidths(t, natW, "out", out(t.id));
                    if (werr) return fail(werr, t.id);
                    const ov: Value = { valueType: "int", value: asNum(ps.A) + asNum(ps.B) * Math.pow(2, wA) };
                    valAt[t.id] = ov;
                    done[t.id] = true;
                    if (logVisualEvents) evs.push({ type: "produce", id: t.id, value: ov });
                    produced[t.id] = ov;
                    q.push(t.id);
                }
            } else if (t.kind === "slice" && !done[t.id]) {
                // bus tap: the width-bit field starting at bit index — the
                // way one bit (or one nibble) of a bus reaches a gate. The
                // input bus must be at least index+width wide (tapping a
                // field of a wider bus is the whole point)
                const w = t.width ?? 1, i0 = t.index ?? 0;
                if (!isBusWidth(w) || !Number.isInteger(i0) || i0 < 0 || i0 + w > MAX_BUS) {
                    return fail(`ERROR: SLICE - invalid width/index (width 1..${MAX_BUS}, index ≥ 0, index+width ≤ ${MAX_BUS})`, t.id);
                }
                const wv = portW[t.id]?.in ?? 0;
                if (wv && wv < i0 + w) {
                    return fail(`ERROR: SLICE - bus too narrow (needs ${i0 + w} bits, wire is ${wv})`, t.id);
                }
                if (!wv) {
                    return fail(`ERROR: SLICE - input needs a declared bus of ${i0 + w}+ bits (word wires have no bits to tap)`, t.id);
                }
                const v = num(ports[t.id].in) ? asNum(ports[t.id].in!) : NaN;
                if (!Number.isInteger(v) || v < 0 || v > busMax(wv)) {
                    return fail("ERROR: SLICE - input is not a bus value (need an unsigned integer)", t.id);
                }
                const natW = w;
                const werr = checkOutWidths(t, natW, "out", out(t.id));
                if (werr) return fail(werr, t.id);
                const ov: Value = { valueType: "int", value: Math.floor(v / Math.pow(2, i0)) % Math.pow(2, w) };
                valAt[t.id] = ov;
                done[t.id] = true;
                if (logVisualEvents) evs.push({ type: "produce", id: t.id, value: ov });
                produced[t.id] = ov;
                q.push(t.id);
            } else if (t.kind === "pin" && !done[t.id]) {
                // a chip's leg: a real pass-through element. An input leg
                // forwards the value it received from outside inward; an
                // output leg forwards the chip's result outward. Never a
                // hidden function call — the wire visibly enters and leaves.
                const v = ports[t.id].in!;
                valAt[t.id] = v;
                done[t.id] = true;
                if (logVisualEvents) evs.push({ type: "produce", id: t.id, value: v });
                produced[t.id] = v;
                q.push(t.id);
            }
        }
    }
    // surface missing-input errors — generated from the isa.ts port
    // table, so the message can never drift from the declared inputs
    for (const n of active?.nodes ?? g.nodes) {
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
        reportWaiting(n.id, m);
    }
    return finish();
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
    // ISA v3: logic, buses, chips
    gate:"#94a3b8",
    dff:"#c084fc",
    reg:"#a855f7",
    mux:"#5eead4",
    demux:"#99f6e4",
    split:"#7dd3fc",
    join:"#bae6fd",
    slice:"#0ea5e9",
    pin:"#fde68a",
    comp:"#67e8f9",
};

//port positions for node (p names any port: A/B/C/in, the default "out",
// or a named secondary output pin — dff nQ, demux Y0/Y1, split b0..)
export function port(n: Node, p: string): { x: number; y: number } {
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
    // ---- hardware primitives (ISA v3) ----
    if (n.kind === "gate") {
        // the operator convention at gate scale: A top, B bottom, out right;
        // NOT is the one-input form (in left)
        const h = 24;
        if (n.op === "not") {
            if (p === "in") return {x: n.x - h, y: n.y};
            return {x: n.x + h, y: n.y};
        }
        if (p === "A") return {x: n.x, y: n.y - h};
        if (p === "B") return {x: n.x, y: n.y + h};
        return {x: n.x + h, y: n.y};
    }
    if (n.kind === "dff" || n.kind === "reg") {
        // D/data upper-left, clk/load lower-left; Q (primary) upper-right,
        // nQ lower-right (dff only)
        const w = 40;
        if (p === "A") return {x: n.x - w, y: n.y - 12};
        if (p === "B") return {x: n.x - w, y: n.y + 12};
        if (p === "nQ") return {x: n.x + w, y: n.y + 12};
        return {x: n.x + w, y: n.y - 12}; // Q
    }
    if (n.kind === "mux") {
        const h = 28;
        if (p === "in") return {x: n.x - h, y: n.y};        // sel
        if (p === "A") return {x: n.x, y: n.y - h};         // data0
        if (p === "B") return {x: n.x, y: n.y + h};         // data1
        return {x: n.x + h, y: n.y};
    }
    if (n.kind === "demux") {
        const h = 28;
        if (p === "in") return {x: n.x - h, y: n.y};        // data
        if (p === "A") return {x: n.x, y: n.y - h};         // sel
        if (p === "Y1") return {x: n.x + h, y: n.y + 14};
        return {x: n.x + h, y: n.y - 14};                   // Y0
    }
    if (n.kind === "split") {
        // one 1-bit pin per bus bit, stacked down the right side
        if (p === "in") return {x: n.x - 32, y: n.y};
        const w = isBusWidth(n.width) ? n.width : 1;
        const i = /^b\d+$/.test(p) ? Number(p.slice(1)) : 0;
        return {x: n.x + 32, y: n.y + (i - (w - 1) / 2) * 12};
    }
    if (n.kind === "join") {
        const h = 28;
        if (p === "A") return {x: n.x - h, y: n.y - 14};    // low bits
        if (p === "B") return {x: n.x - h, y: n.y + 14};    // high bits
        return {x: n.x + h + 8, y: n.y};
    }
    if (n.kind === "slice") {
        if (p === "in") return {x: n.x - 32, y: n.y};
        return {x: n.x + 32, y: n.y};
    }
    if (n.kind === "pin") {
        // a chip's leg: wire lands on the left, value leaves right
        // (both directions — the chip symbol decides which edge it sits on)
        const h = 28;
        if (p === "in") return {x: n.x - h, y: n.y};
        return {x: n.x + h, y: n.y};
    }
    return {x: n.x, y: n.y};
}

// cubic bezier for connection curves
export function path (a: {x:number; y:number}, b: {x:number; y:number}): string {
    const dx = Math.max(40, Math.abs(b.x - a.x) * 0.5);
    return `M ${a.x} ${a.y} C ${a.x + dx} ${a.y}, ${b.x - dx} ${b.y}, ${b.x} ${b.y}`;
}

// midpoint of that bezier (for bus width labels): (P0 + 3C1 + 3C2 + P3)/8
export function pathMid(a: { x: number; y: number }, b: { x: number; y: number }): { x: number; y: number } {
    const dx = Math.max(40, Math.abs(b.x - a.x) * 0.5);
    return {
        x: (a.x + 3 * (a.x + dx) + 3 * (b.x - dx) + b.x) / 8,
        y: (a.y + b.y) / 2,
    };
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
