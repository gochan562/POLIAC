// persistent state / input hardware / tick clock — headless execution engine.
//
// The Runtime owns the loaded program, ALL execution state (variables,
// memory cells, input hardware, display registers, xy, tick counter) and the
// auto-tick clock — plus the virtual disk (§17), which is persistent
// STORAGE, not execution state: it survives resets, program swaps and runs,
// and only formatFs() wipes it.
//
// Variables and memory cells are ONE state space (§20): a string address
// names a variable, a non-negative integer addresses a cell. read/write
// and load/store are its two access forms.
//
// Time hardware (§18): the machine has a wall-clock epoch (restarts at
// reset) — `in` nodes on TIME channels read TICKS (ticks completed before
// this one), MS (int ms since the epoch), SEC (fractional seconds) and DT
// (ms since the previous executed tick) through the same inject() path as
// read: `in` is THE hardware input node (§20), and its name is
// "DEV:CHANNEL" (KEY, KEYEV, MOUSE, TIME).
//
// Clock (§18): rate-driven cycles chained with setTimeout (never a stacked
// interval — a slow cycle cannot overlap the next). rate = ms per tick;
// rate 0 = MAX: each cycle runs as many ticks as fit in WORK_BUDGET_MS of
// synchronous work, then yields the event loop — long-running programs
// cannot block the host. Notifications are coalesced to one publication per
// cycle so thousands of ticks per second cannot hammer subscribers. It knows nothing about React or the DOM: a UI attaches
// through the observer side (subscribe/getSnapshot) and drives it
// exclusively through the command side (load/step/start/pause/reset/setKey/
// setMouse/pressMouse...). Tick semantics are unchanged from the previous
// implementation: one tick = one full evaluation of the program graph;
// read/in/load values are injected from the tick-start snapshot and commit
// after evaluation. Input (§15): the Runtime owns ONE InputState — held
// keys, mouse level state and the bounded edge-event queues; each executed
// tick DRAINS the queues at tick start, so `in` KEYEV/MOUSE-CLK reads see
// "what happened since the previous tick".

import type {EvalEventMode, Ev, Node, Program, Result, Value} from "./types";
import {evaluate} from "./evaluator";
import {getCompiled, type CompiledGraph} from "./graph";
import {parseChannel} from "./isa";
import {applyFsOp, fsWalk, newFs, type FsDir, type FsEntry} from "./fs";
import {applyGfxCmds, DEFAULT_PEN, newScreen, type Framebuffer} from "./screen";
import {InputState, MOUSE_NOPOS, type TickInput} from "./input";

const ZERO: Value = { valueType: "int", value: 0 };
const EMPTY: Program = { nodes: [], conns: [] };

// Snapshot sections are treated as immutable between publications. A dirty
// bit means the live state may have changed; clean sections reuse the old object.
const DIRTY = {
    Vars: 1 << 0,
    Mem: 1 << 1,
    Displays: 1 << 2,
    Ffs: 1 << 3,
    Keys: 1 << 4,
    Mouse: 1 << 5,
    InputTick: 1 << 6,
    Xy: 1 << 7,
    Pc: 1 << 8,
    Screen: 1 << 9,
    Pen: 1 << 10,
    Files: 1 << 11,
    Time: 1 << 12,
    Clock: 1 << 13,
    Last: 1 << 14,
    Outputs: 1 << 15,
    Errors: 1 << 16,
    Produced: 1 << 17,
    Status: 1 << 18,
    TickCount: 1 << 19,
} as const;

const stringRecord = <V>(map: Map<string, V>): Record<string, V> => {
    const out: Record<string, V> = {};
    for (const [key, value] of map) out[key] = value;
    return out;
};

const numberRecord = <V>(map: Map<number, V>): Record<string, V> => {
    const out: Record<string, V> = {};
    for (const [key, value] of map) out[String(key)] = value;
    return out;
};

const sameValue = (a: Value, b: Value): boolean => {
    if (a.valueType !== b.valueType) return false;
    if (a.valueType === "list") {
        const ai = a.items ?? [];
        const bi = b.items ?? [];
        return ai.length === bi.length && ai.every((value, i) => sameValue(value, bi[i]));
    }
    return a.value === b.value;
};

const sameValues = (a: readonly Value[], b: readonly Value[]): boolean =>
    a.length === b.length && a.every((value, i) => sameValue(value, b[i]));

const sameStrings = (a: readonly string[], b: readonly string[]): boolean =>
    a.length === b.length && a.every((value, i) => value === b[i]);

const sameProduced = (a: Record<string, Value>, b: Record<string, Value>): boolean => {
    let count = 0;
    for (const key in a) {
        if (!Object.prototype.hasOwnProperty.call(a, key)) continue;
        count++;
        if (!Object.prototype.hasOwnProperty.call(b, key) || !sameValue(a[key], b[key])) return false;
    }
    for (const key in b) if (Object.prototype.hasOwnProperty.call(b, key)) count--;
    return count === 0;
};

const sameBytes = (a: Uint8Array, b: Uint8Array): boolean => {
    if (a.length !== b.length) return false;
    for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
    return true;
};

// Control flow (§12): label names are the jump-target namespace, and the
// entry point is the FIRST label in the program.
const labelName = (n: Node): string => (n.kind === "label" ? (n.name ?? "") : "");
const entryOf = (p: Program): string | null => {
    const first = p.nodes.find((n) => n.kind === "label");
    return first ? labelName(first) : null;
};
const hasLabelName = (p: Program, name: string): boolean =>
    p.nodes.some((n) => n.kind === "label" && labelName(n) === name);

export type RuntimeStatus = "idle" | "running" | "paused";

// §18: the safe synchronous execution budget per scheduling cycle (MAX
// mode). Batches ticks until this much wall time is spent, then yields —
// the host event loop (UI rendering, timers, input) always gets control
// back within one budget + at most one tick's duration.
export const WORK_BUDGET_MS = 8;

// What a `time` node read on the most recent executed tick (also the
// snapshot readout for the UI). ticks/ms/sec/dt — see the header.
export type TimeRead = { ticks: number; ms: number; sec: number; dt: number };

// Immutable observable view of the runtime. A fresh object (new identity)
// is published on every state change and the same object is returned
// between changes — safe for useSyncExternalStore or any subscriber that
// compares snapshots.
export type RuntimeSnapshot = {
    status: RuntimeStatus;                  // clock state
    tickCount: number;                       // ticks executed since reset
    vars: Record<string, Value>;             // persistent variables (named)
    mem: Record<string, Value>;              // addressable memory (keys = decimal addresses)
    displays: Record<string, Value>;        // display registers
    // stored state of the logic parts (dff/reg) by node id (ISA v3) —
    // what each part's Q output is driving right now
    ffs: Record<string, Value>;
    keys: string[];                          // held keys, sorted
    mouse: {                                  // mouse level state (§15); (-1,-1) = never moved
        x: number;
        y: number;
        over: boolean;                        // pointer inside the screen canvas
        buttons: number[];                    // held button indices (0=L, 1=M, 2=R), sorted
    };
    // §15 edge events consumed by the MOST RECENT executed tick (what that
    // tick's keyev/CLK reads resolved against); null before the first tick
    // and after reset. Stale while the clock is paused — by design: it is a
    // tick record, not a live queue readout.
    inputTick: { downs: string[]; lastKey: string; clicks: number } | null;
    xy: { x: number; y: number } | null;     // last xy node output
    pc: string | null;                        // control location (label name); null = halted / no control flow (§12)
    screen: Uint8Array;                       // virtual display framebuffer, W×H palette indices (§14; immutable copy reused until pixels change)
    pen: number;                              // current drawing color (palette index, §14)
    // virtual disk listing (§17): every file and directory with its size
    // and text/binary kind, sorted by path — a read-only plain-data view
    files: FsEntry[];
    // time hardware readout (§18): what the last executed tick read
    // (null before the first tick / after reset)
    time: TimeRead | null;
    // clock readout (§18): rate = ms per tick (0 = MAX/budget-batched);
    // cycleMs/cycleTicks = the most recent scheduling cycle's synchronous
    // work (the responsiveness budget in action)
    clock: { rate: number; budget: number; cycleMs: number; cycleTicks: number };
    last: Result | null;                     // most recent tick result
};

export class Runtime {
    // ---- internal execution state (never touched directly by the UI) ----
    private prog: Program = EMPTY;
    private state = new Map<string, Value>();
    private mem = new Map<number, Value>(); // addressable memory: address -> value
    // input hardware (§15): held keys / mouse level state + the bounded
    // edge-event queues. Output state like `displays`/xy: persists across
    // load, cleared by reset(). The DOM never reaches in — it goes through
    // setKey/setMouse/pressMouse..., and programs read through inject().
    private input = new InputState();
    private displayMap = new Map<string, Value>();
    private xyPos: { x: number; y: number } | null = null;
    // virtual display (§14): the framebuffer + the current pen. Output state
    // like `displays`/xy: persists across load (live edits keep the picture),
    // cleared by reset(). Programs reach it ONLY through gfx commands.
    private fb: Framebuffer = newScreen();
    private pen: number = DEFAULT_PEN;
    // virtual disk (§17): the machine's persistent storage. NOT volatile
    // execution state — it survives program runs, load() (program swaps)
    // and reset() (a reboot does not format the disk). Programs reach it
    // ONLY through file nodes; the UI reads the snapshot listing.
    private fsRoot: FsDir = newFs();
    private pc: string | null = null; // control location (label name); null = halted / no flow
    private ticks = 0;
    private status: RuntimeStatus = "idle";
    private lastResult: Result | null = null;
    private lastTickInput: TickInput | null = null; // §15: edges the last executed tick consumed
    // ---- clock (§18) ----
    // rate in ms per tick; 0 = MAX (budget-batched continuous execution).
    // One pending setTimeout handle at a time (chained cycles, no stacking).
    private rate = 200;
    // Event mode for clock-driven ticks. LOOP opts into quiet evaluation;
    // manual step() and the default clock mode keep the full debug log.
    private eventMode: EvalEventMode = "full";
    private timer: ReturnType<typeof setTimeout> | null = null;
    private inCycle = false;      // set while a cycle runs (setRate must not re-enter)
    private batching = false;     // coalesce notifications inside a cycle
    private cycleMs = 0;          // last cycle's synchronous work (ms)
    private cycleTicks = 0;       // ticks the last cycle executed
    // ---- time hardware (§18) ----
    private epoch = performance.now(); // wall-clock origin; restarts at reset
    private lastStepAt: number | null = null; // tick-start timestamp of the previous executed tick
    private tickTime: TimeRead | null = null;  // what the last executed tick read
    // stateful logic parts (ISA v3): dff/reg stored state, keyed by node
    // id. The same tick-boundary discipline as variables: a part's Q
    // output reads the tick-START value; captures commit after the tick,
    // so a Q fed back through wires updates one tick later — a real
    // clocked register, never a same-tick race. Component instances get
    // unique expanded ids, so two instances of one chip never share state.
    private ff = new Map<string, Value>();
    // Ownership signature for each stored stateful value. The expanded id
    // identifies the instance path; this signature additionally identifies
    // the component-definition chain and local node kind that produced it.
    private ffOwners = new Map<string, string>();
    private listeners = new Set<() => void>();
    private dirty = 0;
    private snap: RuntimeSnapshot = {
        status: "idle", tickCount: 0, vars: {}, mem: {}, displays: {}, ffs: {}, keys: [], xy: null, pc: null,
        screen: newScreen(), pen: DEFAULT_PEN, last: null,
        mouse: { x: MOUSE_NOPOS, y: MOUSE_NOPOS, over: false, buttons: [] },
        inputTick: null,
        files: [],
        time: null,
        clock: { rate: 200, budget: WORK_BUDGET_MS, cycleMs: 0, cycleTicks: 0 },
    };

    // ---- observation ----
    // Stable arrow-function properties so they can be passed unbound,
    // e.g. useSyncExternalStore(rt.subscribe, rt.getSnapshot).

    subscribe = (listener: () => void): (() => void) => {
        this.listeners.add(listener);
        return () => { this.listeners.delete(listener); };
    };

    getSnapshot = (): RuntimeSnapshot => this.snap;

    private notify() {
        // inside a clock cycle (§18) notifications are coalesced: the cycle
        // publishes ONE snapshot at its end, so MAX mode's thousands of
        // ticks per second cannot hammer subscribers (React re-renders)
        if (this.batching) return;
        this.publish();
    }

    private publish() {
        if (this.dirty === 0) return;
        this.snap = this.buildSnap();
        this.dirty = 0;
        for (const l of [...this.listeners]) l();
    }

    private buildSnap(): RuntimeSnapshot {
        const prev = this.snap;
        const dirty = this.dirty;
        let last = this.lastResult;
        if (last && prev.last) {
            if ((dirty & DIRTY.Outputs) && sameValues(last.outs, prev.last.outs)) last.outs = prev.last.outs;
            if ((dirty & DIRTY.Errors) && sameStrings(last.errs, prev.last.errs)) last.errs = prev.last.errs;
            // shortcut: compare whole produced maps; add per-node diffs only
            // if profiling shows that map dominates publication.
            if ((dirty & DIRTY.Produced) && sameProduced(last.produced, prev.last.produced)) {
                last.produced = prev.last.produced;
            }
        }

        const xy = dirty & DIRTY.Xy
            ? this.xyPos && prev.xy && this.xyPos.x === prev.xy.x && this.xyPos.y === prev.xy.y
                ? prev.xy
                : this.xyPos
            : prev.xy;

        return {
            status: this.status,
            tickCount: this.ticks,
            vars: dirty & DIRTY.Vars ? stringRecord(this.state) : prev.vars,
            mem: dirty & DIRTY.Mem ? numberRecord(this.mem) : prev.mem,
            displays: dirty & DIRTY.Displays ? stringRecord(this.displayMap) : prev.displays,
            ffs: dirty & DIRTY.Ffs ? stringRecord(this.ff) : prev.ffs,
            keys: dirty & DIRTY.Keys ? [...this.input.held].sort() : prev.keys,
            mouse: dirty & DIRTY.Mouse
                ? {
                    x: this.input.mouseX,
                    y: this.input.mouseY,
                    over: this.input.over,
                    buttons: [...this.input.buttons].sort((a, b) => a - b),
                }
                : prev.mouse,
            inputTick: dirty & DIRTY.InputTick ? this.inputTickValue() : prev.inputTick,
            xy,
            pc: this.pc,
            // Copy only after a drawing command changed the live pixels.
            // Subscribers still cannot mutate the live framebuffer.
            // shortcut: the 4 KiB compare precedes a copy; add rasterizer
            // change tracking only if screen-heavy profiling needs it.
            screen: dirty & DIRTY.Screen && !sameBytes(this.fb, prev.screen)
                ? Uint8Array.from(this.fb)
                : prev.screen,
            pen: this.pen,
            // §17: read-only disk listing (plain data, freshly walked)
            files: dirty & DIRTY.Files ? fsWalk(this.fsRoot) : prev.files,
            // §18: the last executed tick's time reads (programs' view)
            time: dirty & DIRTY.Time ? this.tickTime : prev.time,
            // §18: clock observability — rate, budget, last cycle's work
            clock: dirty & DIRTY.Clock
                ? { rate: this.rate, budget: WORK_BUDGET_MS, cycleMs: Math.round(this.cycleMs * 10) / 10, cycleTicks: this.cycleTicks }
                : prev.clock,
            last,
        };
    }

    private inputTickValue(): RuntimeSnapshot["inputTick"] {
        const tick = this.lastTickInput;
        if (!tick) return null;
        return {
            downs: [...tick.downs].sort(),
            lastKey: this.input.lastKeyPressed(tick),
            clicks: tick.clicks.length,
        };
    }

    private inputTickChanged(prev: RuntimeSnapshot["inputTick"]): boolean {
        const tick = this.lastTickInput;
        if (!tick) return prev !== null;
        if (!prev) return true;
        if (prev.downs.length !== tick.downs.size || prev.clicks !== tick.clicks.length) return true;
        for (const down of tick.downs) if (!prev.downs.includes(down)) return true;
        return prev.lastKey !== this.input.lastKeyPressed(tick);
    }

    // ---- program ----

    // Install the program the clock/step executes. The program itself is not
    // part of the observable snapshot (observers see its effects through
    // ticks) and execution state is preserved — swapping the program mid-run
    // is a live edit, not a reset. The control location survives while it
    // still names an existing label (live edits do not restart the program);
    // otherwise it re-arms from the entry — the first label of the installed
    // program. A pc change IS observable state, so only then does load
    // notify; plain live edits stay silent.
    load(prog: Program) {
        this.prog = prog;
        const next = this.pc !== null && hasLabelName(prog, this.pc) ? this.pc : entryOf(prog);

        // Stateful parts are keyed by their EXPANDED node id. After a live
        // edit, ids belonging to deleted top-level parts or removed chip
        // instances no longer exist and must not leak into the snapshot.
        // Keep every still-valid nested id so independent chip state survives
        // unrelated edits (P4/C4).
        const compiled = getCompiled(prog);
        let pruned = false;
        // An invalid component expansion does not prove that unrelated
        // top-level state was deleted. Defer pruning until a valid graph is
        // available instead of destroying state during a transient edit.
        if (!compiled.expandError) {
            const validFfIds = new Set(
                compiled.nodes
                    .filter((n) => n.kind === "dff" || n.kind === "reg")
                    .map((n) => n.id),
            );
            for (const id of this.ff.keys()) {
                if (!validFfIds.has(id)) {
                    this.ff.delete(id);
                    this.ffOwners.delete(id);
                    pruned = true;
                    continue;
                }
                const currentOwner = compiled.stateProvenance.get(id);
                const previousOwner = this.ffOwners.get(id);
                if (currentOwner && previousOwner && currentOwner !== previousOwner) {
                    // Same expanded path, different component-definition
                    // ownership/kind: the old value belongs to stale logic.
                    this.ff.delete(id);
                    this.ffOwners.delete(id);
                    pruned = true;
                    continue;
                }
                if (currentOwner && !previousOwner) this.ffOwners.set(id, currentOwner);
            }
        }

        // A pc change is observable state. Pruning stale state is observable
        // too: publish once so getSnapshot() never exposes a deleted DFF.
        // Ordinary live edits remain silent.
        if (next === this.pc && !pruned) return;
        if (next !== this.pc) {
            this.pc = next;
            this.dirty |= DIRTY.Pc;
        }
        if (pruned) this.dirty |= DIRTY.Ffs;
        this.notify();
    }

    // ---- clock (§18) ----

    // Begin continuous execution at the given rate. rate = ms per tick
    // (timed mode: exactly one tick per cycle, cadence = rate); rate 0 =
    // MAX (each cycle runs as many ticks as fit in WORK_BUDGET_MS, then
    // yields). events = "quiet" skips the bulky visual event log for
    // clock-driven LOOP ticks; the initial/default mode is "full", which
    // preserves the debug log. Resuming keeps the current event mode.
    // Idempotent: calling while already running keeps the current
    // clock (use setRate to change speed live). Default = the configured
    // rate (constructor default 200 = the legacy UI cadence).
    start(rateMs: number = this.rate, events: EvalEventMode = this.eventMode) {
        if (this.timer !== null) return;
        const nextRate = Math.max(0, rateMs);
        if (nextRate !== this.rate) {
            this.rate = nextRate;
            this.dirty |= DIRTY.Clock;
        }
        this.eventMode = events;
        this.status = "running";
        this.dirty |= DIRTY.Status;
        this.timer = setTimeout(() => this.cycle(), this.rate > 0 ? this.rate : 0);
        this.notify();
    }

    // Change the execution speed (ms per tick; 0 = MAX). While running, the
    // pending cycle is rescheduled at the new cadence immediately (a cycle
    // in progress just reads the new rate when it reschedules itself). Also
    // works while idle — it sets the speed the next start() uses.
    setRate(rateMs: number) {
        const nextRate = Math.max(0, rateMs);
        if (nextRate !== this.rate) this.rate = nextRate;
        // setRate() has always published, even for an unchanged rate.
        this.dirty |= DIRTY.Clock;
        if (this.timer !== null && !this.inCycle) {
            clearTimeout(this.timer);
            this.timer = setTimeout(() => this.cycle(), this.rate > 0 ? this.rate : 0);
        }
        this.notify();
    }

    // Stop auto-ticking. All execution state (variables, displays, keys,
    // xy, tick counter) is preserved. No-op when not running.
    pause() {
        if (this.timer === null) return;
        clearTimeout(this.timer);
        this.timer = null;
        this.status = "paused";
        this.dirty |= DIRTY.Status;
        this.notify();
    }

    // Resume continuous execution after pause() at the configured rate —
    // convenience alias for start() (which is already a resume).
    resume() {
        if (this.status !== "paused") return;
        this.start();
    }

    // One scheduling cycle: execute tick(s) under the budget, then publish
    // one coalesced snapshot and schedule the next cycle. setTimeout-chained
    // (never a stacked interval): a slow cycle simply delays the next one —
    // cycles can never overlap. MAX mode batches ticks until the budget is
    // spent; a single tick may exceed the budget (ticks are atomic), so the
    // bound is budget + one tick, and the cycle still yields after it.
    private cycle() {
        this.inCycle = true;
        this.batching = true;
        const t0 = performance.now();
        try {
            if (this.status !== "running") { this.timer = null; return; } // lost a race with pause()
            if (this.rate > 0) {
                this.step(this.eventMode);
                this.cycleTicks = 1;
            } else {
                let n = 0;
                do { this.step(this.eventMode); n++; } while (performance.now() - t0 < WORK_BUDGET_MS);
                this.cycleTicks = n;
            }
            this.cycleMs = performance.now() - t0;
            this.dirty |= DIRTY.Clock;
        } catch (e) {
            // ticks are not expected to throw (errors flow through r.errs);
            // if one ever does, stop the clock loudly instead of stalling it
            this.timer = null;
            this.status = "paused";
            this.dirty |= DIRTY.Status;
            console.error("clock cycle failed — machine paused", e);
        } finally {
            this.batching = false;
            this.inCycle = false;
        }
        // the single per-cycle publication (MAX mode: one per batch)
        this.publish();
        if (this.status !== "running" || this.timer === null) return;
        this.timer = setTimeout(() => this.cycle(), this.rate > 0 ? this.rate : 0);
    }

    // Clear execution state: variables, memory, displays, keys, mouse, xy,
    // tick counter, the screen and the last tick result. An active clock keeps
    // running (RESET during LOOP continues ticking on a cleared machine —
    // preserved behavior); call pause() first for a full stop.
    // The virtual disk is NOT cleared (§17): a reboot does not format the
    // disk — files persist across resets; formatFs() is the only wipe.
    reset() {
        this.state.clear();
        this.mem.clear();
        this.input.reset(); // input hardware power-cycle: held keys, mouse, events
        this.displayMap.clear();
        this.xyPos = null;
        this.fb.fill(0);        // screen off
        this.pen = DEFAULT_PEN; // pen back to near-white
        this.lastTickInput = null; // the input record of a previous life is gone
        this.pc = entryOf(this.prog); // flow programs restart from the entry
        this.ticks = 0;
        this.lastResult = null;
        this.ff.clear(); // flip-flops and registers power on cleared
        this.ffOwners.clear();
        // §18: power-cycle the clock hardware — the epoch restarts (MS/SEC
        // read from zero again) and DT has no previous tick to measure from.
        // An active clock keeps running (preserved behavior).
        this.epoch = performance.now();
        this.lastStepAt = null;
        this.tickTime = null;
        if (this.timer === null) this.status = "idle";
        this.dirty |= DIRTY.Vars | DIRTY.Mem | DIRTY.Displays | DIRTY.Ffs |
            DIRTY.Keys | DIRTY.Mouse | DIRTY.InputTick | DIRTY.Xy | DIRTY.Pc |
            DIRTY.Screen | DIRTY.Pen | DIRTY.Time | DIRTY.Last |
            DIRTY.Outputs | DIRTY.Errors | DIRTY.Produced | DIRTY.Status |
            DIRTY.TickCount;
        this.notify();
    }

    // Chips expand into their gates at evaluation time, so a tick can emit
    // events for every internal node of every placed instance. The editor
    // only draws the instance (its internals live in the chip view), so
    // those events are collapsed onto the instance id and de-duplicated:
    // one flash per chip per tick instead of hundreds of invisible ones.
    // Boundary outputs are still surfaced through `produced` and `outs`.
    private compactEvents(evs: Ev[], compiled: CompiledGraph): Ev[] {
        if (!evs.some((e) => ("id" in e && e.id?.includes("§")))) return evs;
        const out: Ev[] = [];
        const seen = new Set<string>();
        const push = (e: Ev, key: string) => {
            if (seen.has(key)) return;
            seen.add(key);
            out.push(e);
        };
        for (const e of evs) {
            if (e.type === "node" || e.type === "conn") {
                if (e.id.includes("§")) {
                    const top = e.id.split("§")[0];
                    push({ type: "node", id: top }, `n:${top}`);
                } else push(e, `${e.type}:${e.id}`);
                continue;
            }
            if (e.type === "produce") {
                const boundary = compiled.boundaryOutputByFlatId.get(e.id);
                if (boundary) {
                    // A recognized output leg is a real boundary value: keep
                    // its canonical id. A single-output instance also gets
                    // the bare instance alias used by the canvas bubble.
                    push(e, `p:${boundary.boundaryId}`);
                    if (compiled.outputsByInstance.get(boundary.instanceId)?.length === 1) {
                        push({ ...e, id: boundary.instanceId }, `p:${boundary.instanceId}`);
                    }
                    continue;
                }
                if (e.id.includes("§")) continue; // other internals have no bubble
                push(e, `p:${e.id}`);
                continue;
            }
            if (e.type === "err") {
                if (e.id?.includes("§")) {
                    const top = e.id.split("§")[0];
                    // De-duplicate by the ORIGINAL node/error identity. Two
                    // different internal nodes keep distinct diagnostics even
                    // when their messages happen to be identical.
                    push({ ...e, id: top, originId: e.originId ?? e.id }, JSON.stringify(["err", e.id, e.msg]));
                } else push(e, JSON.stringify(["err", e.id ?? "", e.msg]));
                continue;
            }
            out.push(e);
        }
        return out;
    }

    // Execute exactly one tick of the loaded program and return its
    // result. Works in any status; a running clock keeps its schedule.
    // The default full event log is used by STEP/RUN debugging; callers
    // may explicitly request quiet evaluation for a non-visual tick.
    step(events: EvalEventMode = "full"): Result {
        // time hardware (§18): stamp this tick's origin BEFORE evaluation —
        // `time` nodes read the values as of tick start (the same
        // between-ticks discipline as read/load: state exists at tick
        // boundaries). DT = ms since the previous executed tick (halted
        // ticks count — they are executed ticks).
        const now = performance.now();
        this.tickTime = {
            ticks: this.ticks,
            ms: Math.max(0, Math.round(now - this.epoch)),
            sec: Math.max(0, (now - this.epoch) / 1000),
            dt: this.lastStepAt === null ? 0 : Math.max(0, Math.round(now - this.lastStepAt)),
        };
        this.lastStepAt = now;
        this.dirty |= DIRTY.Time;
        // input hardware (§15): this tick consumes the key/mouse edge
        // events that arrived since the previous tick — the drain happens
        // for EVERY executed tick (halted ticks included), so the queues
        // can never grow stale behind a paused machine's next live tick
        const tickInput = this.input.drainTick();
        this.lastTickInput = tickInput; // §15: publish what this tick consumed
        if (this.inputTickChanged(this.snap.inputTick)) this.dirty |= DIRTY.InputTick;
        const compiled = getCompiled(this.prog);
        const flow = compiled.hasFlow;
        let r: Result;
        if (compiled.driverConflicts.length || compiled.inputDefaultErrors.length) {
            // A compile-time structural error must stay visible even when a
            // flow program has already halted. evaluate() reports it before
            // it considers control flow or executes nodes.
            r = evaluate(this.prog, new Map(), undefined, this.fsRoot, { events });
        } else if (flow && this.pc === null) {
            // program halted: a region ended without jumping. The clock
            // keeps ticking but nothing executes — no state changes, no
            // errors (RESET re-arms from the entry)
            r = { evs: [], outs: [], errs: [], produced: {}, writes: [], stores: [], fsops: [], displays: [], gfx: [], xy: null };
        } else {
            // The state view is a copy: loads see the tick-start snapshot.
            // ONE address space (§20): number keys are memory cells,
            // string keys are variables. The disk root is passed
            // read-only: reads see the tick-start disk; mutations come
            // back as r.fsops and commit below. read/in values are passed
            // as an injects map (flat node id → tick-start value) from the
            // compiled graph, so sources inside expanded chips receive the
            // same runtime state as top-level sources.
            const view = new Map<number | string, Value>([...this.mem, ...this.state]);
            const injects = new Map<string, Value>();
            for (const target of compiled.injections) {
                if (target.kind === "read") injects.set(target.id, this.readVar(target.name));
                else injects.set(target.id, this.readInput(target.name, tickInput));
            }
            r = evaluate(this.prog, view, flow ? this.pc! : undefined, this.fsRoot, { injects, ff: this.ff, events });
        }
        // Chip event compaction is part of full visual logging only.
        // Quiet ticks never generate node/connection events to compact.
        if (events === "full") r.evs = this.compactEvents(r.evs, compiled);
        // commit writes/stores after evaluation — same-tick reads/loads see
        // the old value. Stores route by address type: an integer address
        // commits a memory cell, a string address commits a variable — the
        // same map read/write use
        for (const w of r.writes) {
            const old = this.state.get(w.name);
            this.state.set(w.name, w.value);
            if (!old || !sameValue(old, w.value)) this.dirty |= DIRTY.Vars;
        }
        for (const s of r.stores) {
            if (typeof s.addr === "number") {
                const old = this.mem.get(s.addr);
                this.mem.set(s.addr, s.value);
                if (!old || !sameValue(old, s.value)) this.dirty |= DIRTY.Mem;
            } else {
                const old = this.state.get(s.addr);
                this.state.set(s.addr, s.value);
                if (!old || !sameValue(old, s.value)) this.dirty |= DIRTY.Vars;
            }
        }
        // stateful logic (ISA v3): commit the tick's flip-flop/register
        // captures — Q reads the OLD state during a tick, the capture lands
        // here at the boundary (the register discipline)
        if (r.ffNext) {
            for (const [id, v] of Object.entries(r.ffNext)) {
                const old = this.ff.get(id);
                this.ff.set(id, v);
                if (!old || !sameValue(old, v)) this.dirty |= DIRTY.Ffs;
                const owner = compiled.stateProvenance.get(id);
                if (owner) this.ffOwners.set(id, owner);
                else this.ffOwners.delete(id);
            }
        }
        // filesystem mutations (§17): replay in acceptance order on the
        // live disk. Infallible by construction — the evaluator validated
        // every op against an identical evolving clone — but an internal
        // invariant break surfaces loudly instead of corrupting silently.
        if (r.fsops.length) this.dirty |= DIRTY.Files;
        for (const f of r.fsops) {
            const res = applyFsOp(this.fsRoot, f);
            if (!res.ok) r.errs.push(`ERROR: FS COMMIT - ${res.err.code} "${res.err.path}"`);
        }
        for (const d of r.displays) {
            const old = this.displayMap.get(d.name);
            this.displayMap.set(d.name, d.value);
            if (!old || !sameValue(old, d.value)) this.dirty |= DIRTY.Displays;
        }
        if (r.xy && (!this.xyPos || this.xyPos.x !== r.xy.x || this.xyPos.y !== r.xy.y)) {
            this.xyPos = r.xy;
            this.dirty |= DIRTY.Xy;
        }
        // display commands (§14): rasterize into the framebuffer after the
        // tick, in emission order — a pen command takes effect for commands
        // emitted after it (partial commands from an aborted tick land, the
        // same policy as writes/stores)
        if (r.gfx.length) {
            const nextPen = applyGfxCmds(this.fb, r.gfx, this.pen);
            if (nextPen !== this.pen) {
                this.pen = nextPen;
                this.dirty |= DIRTY.Pen;
            }
            if (r.gfx.some((cmd) => cmd.op !== "pen")) this.dirty |= DIRTY.Screen;
        }
        // Control location (§12): the last jump taken this tick wins; an
        // invalid target never lands in r.pc. No jump on a clean tick =
        // halt; no jump on an erroring tick keeps the location (the
        // region retries next tick, like legacy programs erroring every tick).
        if (flow) {
            const nextPc = r.pc !== undefined ? r.pc : (r.errs.length ? this.pc : null);
            if (nextPc !== this.pc) {
                this.pc = nextPc;
                this.dirty |= DIRTY.Pc;
            }
        }
        this.dirty |= DIRTY.Outputs | DIRTY.Errors | DIRTY.Produced;
        this.ticks++;
        this.dirty |= DIRTY.Last | DIRTY.TickCount;
        this.lastResult = r;
        this.notify();
        return r;
    }

    // ---- input (§15) ----
    // All commands route into the InputState hardware: a key change is BOTH
    // level state (held set — `key` nodes) and an edge event (queue —
    // `keyev` nodes see it on the next executed tick). Duplicate presses /
    // releases change nothing and notify nobody.

    setKey(name: string, on: boolean) {
        const changed = on ? this.input.pressKey(name) : this.input.releaseKey(name);
        if (changed) {
            this.dirty |= DIRTY.Keys;
            this.notify();
        }
    }

    // mouse level state: (x, y) are screen coordinates (0..63)
    setMouse(x: number, y: number, over = true) {
        if (this.input.setMouse(x, y, over)) {
            this.dirty |= DIRTY.Mouse;
            this.notify();
        }
    }

    setMouseOver(over: boolean) {
        if (this.input.setMouseOver(over)) {
            this.dirty |= DIRTY.Mouse;
            this.notify();
        }
    }

    // button press = click edge event (latched at the press position);
    // release clears the level state only
    pressMouse(btn: number) {
        if (this.input.pressButton(btn)) {
            this.dirty |= DIRTY.Mouse;
            this.notify();
        }
    }

    releaseMouse(btn: number) {
        if (this.input.releaseButton(btn)) {
            this.dirty |= DIRTY.Mouse;
            this.notify();
        }
    }

    // focus loss / tab switch: held keys + buttons drop (their keyup stream
    // is gone); held keys emit up events so event readers stay consistent
    releaseAllInputs() {
        if (this.input.releaseAll()) {
            this.dirty |= DIRTY.Keys | DIRTY.Mouse;
            this.notify();
        }
    }

    // ---- read-only convenience accessors (headless use / tests) ----

    // stored state of one flip-flop/register (by node id); int 0 when
    // never captured — the same default its Q output seeds with
    readFf(nodeId: string): Value {
        return this.ff.get(nodeId) ?? ZERO;
    }

    readVar(name: string): Value {
        return this.state.get(name) ?? ZERO;
    }

    // value at a memory address; int 0 when never stored (same default as readVar)
    readMem(addr: number): Value {
        return this.mem.get(addr) ?? ZERO;
    }

    isKey(name: string): boolean {
        return this.input.keyHeld(name);
    }

    // wipe the virtual disk (§17) — the ONLY wipe; reset() reboots but the
    // disk persists across resets and program swaps by design
    formatFs() {
        this.fsRoot = newFs();
        this.dirty |= DIRTY.Files;
        this.notify();
    }

    // Resolve one `in` channel (§20): name = "DEV:CHANNEL", uppercased —
    // the one node behind which every input device lives.
    private readInput(name: string, t: TickInput): Value {
        const ch = parseChannel(name);
        if (!ch) return { valueType: "int", value: 0 }; // no DEV: prefix
        if (ch.dev === "KEY")
            return { valueType: "int", value: this.input.keyLevel(ch.ch) };
        if (ch.dev === "KEYEV") {
            // "LAST" is the typing-friendly read: the NAME of the most
            // recent key pressed this tick (string, "" when none);
            // any other channel = "was this key pressed this tick?" (1/0)
            if (ch.ch === "LAST")
                return { valueType: "string", value: this.input.lastKeyPressed(t) };
            return { valueType: "int", value: this.input.keyEdge(ch.ch, t) };
        }
        if (ch.dev === "MOUSE")
            return { valueType: "int", value: this.input.mouseRead(ch.ch, t) };
        if (ch.dev === "TIME") {
            const tm = this.tickTime ?? { ticks: this.ticks, ms: 0, sec: 0, dt: 0 };
            if (ch.ch === "TICKS") return { valueType: "int", value: tm.ticks };
            if (ch.ch === "MS") return { valueType: "int", value: tm.ms };
            if (ch.ch === "SEC") return { valueType: "number", value: tm.sec };
            if (ch.ch === "DT") return { valueType: "int", value: tm.dt };
            return { valueType: "int", value: 0 };
        }
        return { valueType: "int", value: 0 }; // unknown device — lenient
    }
}
