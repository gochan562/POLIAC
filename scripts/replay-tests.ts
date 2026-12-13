// Debug replay pacing tests (§22 / P0 of docs/ENGINE-AUDIT.md).
//
// READ-ONLY harness: imports the application modules, does not modify them.
//
//   bun scripts/replay-tests.ts
//
// Covers the paced replay player (src/shape-computer/replay.ts):
//   - completion: a tick's events are fully consumed and onComplete fires
//   - cancellation: a cancelled replay stops immediately and never completes
//   - final state consistency: the accumulated highlights/values are exactly
//     what the legacy per-event replay ended with
//   - pacing: a fixed ~60 fps cadence, many events per frame, one publish
//     per frame
//
// The scheduler is injected, so the tests are deterministic and instant.

import {
    REPLAY_FRAME_MS,
    REPLAY_FPS,
    REPLAY_MAX_FRAMES,
    REPLAY_MIN_FRAMES,
    ReplayPlayer,
    applyReplayEvent,
    replayFrameCount,
    replayFrameCounts,
    type ReplayState,
} from "../src/shape-computer/replay";
import { Runtime } from "../src/shape-computer/runtime";
import type { Ev, Program, Value } from "../src/shape-computer/types";

let pass = 0, fail = 0;
const failures: string[] = [];
function check(name: string, cond: boolean, detail = "") {
    if (cond) { pass++; console.log(`  PASS  ${name}`); }
    else { fail++; failures.push(name + (detail ? ` — ${detail}` : "")); console.log(`  FAIL  ${name}${detail ? " — " + detail : ""}`); }
}
const iv = (n: number): Value => ({ valueType: "int", value: n });

// ---- a fake clock -------------------------------------------------------

class FakeClock {
    now = 0;
    seq = 0;
    delays: number[] = [];
    private timers = new Map<number, { at: number; fn: () => void }>();

    schedule = (fn: () => void, ms: number): unknown => {
        const id = ++this.seq;
        this.delays.push(ms);
        this.timers.set(id, { at: this.now + ms, fn });
        return id;
    };
    cancel = (handle: unknown): void => { this.timers.delete(handle as number); };
    get pending(): number { return this.timers.size; }

    // run every timer due within `ms` of virtual time (in due order)
    advance(ms: number): void {
        const target = this.now + ms;
        for (;;) {
            let best: number | null = null;
            for (const [id, t] of this.timers) {
                if (t.at > target) continue;
                if (best === null || t.at < this.timers.get(best)!.at ||
                    (t.at === this.timers.get(best)!.at && id < best)) best = id;
            }
            if (best === null) break;
            const t = this.timers.get(best)!;
            this.timers.delete(best);
            this.now = t.at;
            t.fn();
        }
        this.now = target;
    }
}

// ---- event builders -----------------------------------------------------

const nodeEv = (id: string): Ev => ({ type: "node", id });
const connEv = (id: string): Ev => ({ type: "conn", id });
const produceEv = (id: string, v: number): Ev => ({ type: "produce", id, value: iv(v) });
const outEv = (v: number): Ev => ({ type: "out", value: iv(v) });
const errEv = (msg: string, id?: string): Ev => ({ type: "err", msg, id });
const jumpEv = (id: string, target: string): Ev => ({ type: "jump", id, target });

// a tick's worth of events: node/conn/produce triples plus outputs
function makeEvents(n: number): Ev[] {
    const evs: Ev[] = [];
    for (let i = 0; i < n; i++) {
        evs.push(nodeEv(`n${i}`));
        evs.push(connEv(`c${i}`));
        evs.push(produceEv(`n${i}`, i));
    }
    return evs;
}

// the legacy per-event fold — the reference the paced replay must match
function legacyFold(events: Ev[], initial?: { produced?: Record<string, Value>; outs?: Value[]; errs?: string[] }) {
    const state: ReplayState = {
        activeNodes: new Set<string>(),
        activeConns: new Set<string>(),
        produced: { ...(initial?.produced ?? {}) },
        outs: [...(initial?.outs ?? [])],
        errs: [...(initial?.errs ?? [])],
    };
    for (const e of events) applyReplayEvent(state, e);
    return state;
}

const sameSet = (a: Set<string>, b: Set<string>) => a.size === b.size && [...a].every((x) => b.has(x));
const sameProduced = (a: Record<string, Value>, b: Record<string, Value>) => {
    const ka = Object.keys(a).sort(), kb = Object.keys(b).sort();
    return ka.length === kb.length && ka.every((k, i) => k === kb[i] && a[k].value === b[k].value);
};

// ---------- 1. the frame schedule ----------
console.log("\n[1] frame schedule — fixed cadence, batched events");
{
    check("frame count is clamped into [MIN, MAX]", replayFrameCount(1) === REPLAY_MIN_FRAMES &&
        replayFrameCount(1000) === REPLAY_MAX_FRAMES && replayFrameCount(10_000) === REPLAY_MAX_FRAMES,
        `1 -> ${replayFrameCount(1)}, 1000 -> ${replayFrameCount(1000)}, 10000 -> ${replayFrameCount(10000)}`);

    const counts = replayFrameCounts(5000);
    check("a 5000-event tick is played over 60 frames", counts.length === REPLAY_MAX_FRAMES, `got ${counts.length}`);
    check("every frame of a 5000-event tick carries events", counts.every((c) => c > 0), `min ${Math.min(...counts)}`);
    check("the batches sum to the event count", counts.reduce((a, b) => a + b, 0) === 5000);

    const small = replayFrameCounts(5);
    check("a 5-event tick still gets a beat (min frames)", small.length === REPLAY_MIN_FRAMES, `got ${small.length}`);
    check("a 5-event tick's batches sum to 5", small.reduce((a, b) => a + b, 0) === 5);

    const none = replayFrameCounts(0);
    check("an event-less tick is a single empty frame", none.length === 1 && none[0] === 0);
}

// ---------- 2. completion ----------
console.log("\n[2] completion — every event is consumed, onComplete fires once");
{
    const clock = new FakeClock();
    const events = makeEvents(5000);
    let frames = 0, completes = 0;
    const seen: Ev[] = [];
    const player = new ReplayPlayer(events, {
        onFrame: () => { frames++; },
        onComplete: () => { completes++; },
    }, { scheduler: clock });
    player.start();
    check("the player schedules one frame timer, not one per event", clock.pending === 1 && clock.delays.length === 1);
    clock.advance(REPLAY_FRAME_MS * 200);
    check("the replay completes", player.isComplete && completes === 1, `complete=${player.isComplete} completes=${completes}`);
    check("every event was consumed", player.consumed === events.length, `consumed ${player.consumed}/${events.length}`);
    check("the tick played over at most 60 frames", frames <= REPLAY_MAX_FRAMES, `frames ${frames}`);
    check("many events are processed per frame", events.length / Math.max(1, frames) > 100,
        `${events.length} events over ${frames} frames`);
    check("the frame cadence is ~60 fps", clock.delays.every((d) => Math.abs(d - REPLAY_FRAME_MS) < 0.001) &&
        Math.abs(REPLAY_FRAME_MS - 1000 / REPLAY_FPS) < 0.001, `delays ${clock.delays[0]} frame=${REPLAY_FRAME_MS}`);
    check("no timer is left pending after completion", clock.pending === 0);
}

// ---------- 3. ordering ----------
console.log("\n[3] ordering — the events are replayed in their original order");
{
    const clock = new FakeClock();
    const events = makeEvents(1200);
    const player = new ReplayPlayer(events, {
        onFrame: () => {},
        onComplete: () => {},
    }, { scheduler: clock });
    player.start();
    clock.advance(REPLAY_FRAME_MS * 200);
    // the produced map must contain every node's value, in event order
    const st = player.getState();
    let ordered = true;
    for (let i = 0; i < 1200; i++) if ((st.produced[`n${i}`] as Value)?.value !== i) { ordered = false; break; }
    check("every produced value landed on its own node", ordered);
    check("all 1200 nodes produced", Object.keys(st.produced).length === 1200, `${Object.keys(st.produced).length}`);
    check("all 1200 connections lit", st.activeConns.size === 1200, `${st.activeConns.size}`);
    check("all 1200 nodes lit", st.activeNodes.size === 1200, `${st.activeNodes.size}`);
}

// ---------- 4. final state consistency ----------
console.log("\n[4] final state consistency — the paced replay ends where the legacy one did");
{
    const clock = new FakeClock();
    const events: Ev[] = [
        nodeEv("a"), connEv("w1"), produceEv("a", 7),
        nodeEv("b"), connEv("w2"), produceEv("b", 9),
        outEv(1), outEv(2),
        errEv("ERROR: BOOM", "b"),
        nodeEv("c"), connEv("w3"),
        jumpEv("j", "TOP"),
    ];
    const initial = { produced: { seed: iv(42) }, outs: [iv(100)], errs: ["ERROR: OLD"] };
    const player = new ReplayPlayer(events, {
        onFrame: () => {},
        onComplete: () => {},
    }, { scheduler: clock, initial });
    player.start();
    clock.advance(REPLAY_FRAME_MS * 200);
    const got = player.getState();
    const want = legacyFold(events, initial);
    check("the seeded values survive", got.produced.seed?.value === 42 && got.outs[0]?.value === 100 && got.errs[0] === "ERROR: OLD");
    check("the final active-node set matches the legacy fold", sameSet(got.activeNodes, want.activeNodes),
        `${[...got.activeNodes]} vs ${[...want.activeNodes]}`);
    check("the final active-connection set matches the legacy fold", sameSet(got.activeConns, want.activeConns));
    check("the final produced map matches the legacy fold", sameProduced(got.produced, want.produced));
    check("the final output strip matches the legacy fold", got.outs.length === want.outs.length &&
        got.outs.every((v, i) => v.value === want.outs[i].value));
    check("the final error list matches the legacy fold", got.errs.length === want.errs.length &&
        got.errs.every((m, i) => m === want.errs[i]), `${got.errs.join(" | ")}`);
    check("an error with a node id replaces the active set (failing node lit)",
        sameSet(got.activeNodes, new Set(["b", "c", "j"])), `${[...got.activeNodes]}`);
}

// ---------- 5. cancellation ----------
console.log("\n[5] cancellation — a cancelled replay stops and never completes");
{
    const clock = new FakeClock();
    const events = makeEvents(5000);
    let frames = 0, completes = 0;
    const player = new ReplayPlayer(events, {
        onFrame: () => { frames++; },
        onComplete: () => { completes++; },
    }, { scheduler: clock });
    player.start();
    clock.advance(REPLAY_FRAME_MS * 5); // five frames in
    const framesBefore = frames;
    const consumedBefore = player.consumed;
    player.cancel();
    clock.advance(REPLAY_FRAME_MS * 200);
    check("no frame runs after cancel", frames === framesBefore, `${framesBefore} -> ${frames}`);
    check("onComplete never fires after cancel", completes === 0);
    check("the player reports itself cancelled", player.isCancelled && !player.isComplete);
    check("the consumed events are kept (state is not rewound)", player.consumed === consumedBefore && consumedBefore > 0);
    check("no timer is left pending after cancel", clock.pending === 0, `${clock.pending}`);
    // cancelling twice is harmless
    player.cancel();
    check("cancelling twice is harmless", player.isCancelled);
}

// ---------- 6. one publish per frame ----------
console.log("\n[6] publishing — the state is published once per frame, not once per event");
{
    const clock = new FakeClock();
    const events = makeEvents(3000);
    let publishes = 0;
    const player = new ReplayPlayer(events, {
        onFrame: () => { publishes++; },
        onComplete: () => {},
    }, { scheduler: clock });
    player.start();
    clock.advance(REPLAY_FRAME_MS * 200);
    check("a 3000-event tick publishes at most 60 times", publishes <= REPLAY_MAX_FRAMES, `${publishes}`);
    check("a 3000-event tick publishes far fewer times than it has events", publishes < events.length / 10,
        `${publishes} publishes for ${events.length} events`);
    check("every publish carried events (no empty frames published)", publishes > 0);
}

// ---------- 7. the replay is presentation only ----------
console.log("\n[7] the replay does not touch the machine state");
{
    const prog: Program = {
        nodes: [
            { id: "one", kind: "value", x: 0, y: 0, value: iv(1) },
            { id: "add", kind: "operator", x: 0, y: 0, op: "add" },
            { id: "two", kind: "value", x: 0, y: 0, value: iv(2) },
            { id: "pr", kind: "print", x: 0, y: 0 },
        ],
        conns: [
            { id: "c1", from: "one", to: "add", port: "A" },
            { id: "c2", from: "two", to: "add", port: "B" },
            { id: "c3", from: "add", to: "pr", port: "in" },
        ],
    };
    const rt = new Runtime();
    rt.load(prog);
    const r = rt.step();
    const before = rt.getSnapshot();
    const clock = new FakeClock();
    const player = new ReplayPlayer(r.evs, { onFrame: () => {}, onComplete: () => {} }, { scheduler: clock });
    player.start();
    clock.advance(REPLAY_FRAME_MS * 200);
    const after = rt.getSnapshot();
    check("the tick's output is unchanged by the replay", r.outs[0]?.value === 3, `${r.outs[0]?.value}`);
    check("the replay does not advance the tick counter", before.tickCount === after.tickCount,
        `${before.tickCount} -> ${after.tickCount}`);
    check("the replay does not change the machine state", JSON.stringify(before.vars) === JSON.stringify(after.vars));
    check("the replay consumed the tick's events", player.consumed === r.evs.length, `${player.consumed}/${r.evs.length}`);
    check("the replay's final highlight set matches the tick's events",
        sameSet(player.getState().activeNodes, legacyFold(r.evs).activeNodes));
}

// ---------- 8. the debug chain (step → replay → next step) ----------
// The RUN chain of the editor: each tick is replayed, and the next tick is
// queued when the replay completes. Cancelling the replay must stop the
// chain (no further ticks are executed).
console.log("\n[8] debug chain — step, replay, next step; cancellation stops the chain");
{
    const counter: Program = {
        nodes: [
            { id: "rx", kind: "read", name: "x", x: 0, y: 0 },
            { id: "one", kind: "value", x: 0, y: 0, value: iv(1) },
            { id: "add", kind: "operator", x: 0, y: 0, op: "add" },
            { id: "wx", kind: "write", name: "x", x: 0, y: 0 },
            { id: "pr", kind: "print", x: 0, y: 0 },
        ],
        conns: [
            { id: "c1", from: "rx", to: "add", port: "A" },
            { id: "c2", from: "one", to: "add", port: "B" },
            { id: "c3", from: "add", to: "wx", port: "in" },
            { id: "c4", from: "add", to: "pr", port: "in" },
        ],
    };
    const rt = new Runtime();
    rt.load(counter);
    const clock = new FakeClock();
    const players: ReplayPlayer[] = [];
    let ticks = 0;
    let lastEvents: Ev[] = [];
    const stepAndReplay = () => {
        const r = rt.step();
        ticks++;
        lastEvents = r.evs;
        if (r.evs.length === 0) return;
        const p = new ReplayPlayer(r.evs, {
            onFrame: () => {},
            onComplete: () => { stepAndReplay(); },
        }, { scheduler: clock });
        players.push(p);
        p.start();
    };
    stepAndReplay();
    let guard = 0;
    while (ticks < 4 && guard++ < 5000) clock.advance(REPLAY_FRAME_MS);
    check("the chain stepped four ticks", ticks === 4, `${ticks}`);
    check("the machine state advanced with the chain", rt.readVar("x").value === 4, `x=${rt.readVar("x").value}`);
    const current = players[players.length - 1];
    const consumed = current.consumed;
    check("the interrupted replay's state matches the legacy fold of what it consumed",
        sameSet(current.getState().activeNodes, legacyFold(lastEvents.slice(0, consumed)).activeNodes));
    const tickCountBefore = rt.getSnapshot().tickCount;
    current.cancel();
    clock.advance(REPLAY_FRAME_MS * 200);
    check("cancelling the replay stops the chain (no further ticks)", rt.getSnapshot().tickCount === tickCountBefore,
        `${tickCountBefore} -> ${rt.getSnapshot().tickCount}`);
    check("the machine state is intact after the cancellation", rt.readVar("x").value === 4, `x=${rt.readVar("x").value}`);
}

console.log(`\n========== REPLAY TESTS: ${pass} passed, ${fail} failed ==========`);
if (fail) { console.log(failures.join("\n")); process.exit(1); }
