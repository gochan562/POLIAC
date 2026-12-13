// §22 debug replay — the paced playback of ONE tick's execution events.
//
// The legacy debug path scheduled ONE timer per event (16 ms floor) and
// published React state per event. On a 1k-node graph (about 5k events) that
// meant 80+ seconds for a single tick, plus one full canvas render per
// event (see docs/ENGINE-AUDIT.md, finding P0).
//
// This module keeps the SEMANTICS and changes only the PACING:
//
//   - a FIXED frame cadence (REPLAY_FPS, about 60 frames per second)
//   - every frame consumes a BATCH of events, evenly spread over the tick's
//     frames, so a tick plays in about a second no matter how many events it
//     has (and a small tick still gets a visible beat)
//   - the highlight / produced / output / error state is ACCUMULATED while
//     the frame runs and published ONCE per frame
//
// The event semantics are unchanged: the events are consumed strictly in
// order, an error event with a node id still replaces the active-node set
// with that single node (the failing node lights up), and the final
// accumulated state is exactly what the old per-event path ended with.
//
// The scheduler is injectable so the pacing can be tested without waiting
// on real time (see scripts/replay-tests.ts).

import type { Ev, Value } from "./types";

// ---- pacing constants ---------------------------------------------------

// the frame cadence: one frame every ~16.7 ms (about 60 fps)
export const REPLAY_FPS = 60;
export const REPLAY_FRAME_MS = 1000 / REPLAY_FPS;

// a tick never plays longer than this many frames (about one second)
export const REPLAY_MAX_FRAMES = 60;
// ...and never shorter than this (a one-event tick still gets a beat)
export const REPLAY_MIN_FRAMES = 8;

// ---- replay state -------------------------------------------------------

// The state the debug canvas reads: which nodes/connections lit up, the
// values produced so far, and the printed output / error messages.
export type ReplayState = {
    activeNodes: Set<string>;
    activeConns: Set<string>;
    produced: Record<string, Value>;
    outs: Value[];
    errs: string[];
};

export type ReplayCallbacks = {
    // called once per frame that carried events, with the accumulated state
    onFrame: (state: ReplayState) => void;
    // called after the last frame of the tick
    onComplete: () => void;
};

export type ReplayOptions = {
    // seed values carried into this tick (STEP keeps the previous tick's
    // produced map; the RUN chain starts each tick fresh)
    initial?: { produced?: Record<string, Value>; outs?: Value[]; errs?: string[] };
    // frame budget override (tests)
    frames?: number;
    // timer injection (tests): default is the platform setTimeout
    scheduler?: ReplayScheduler;
};

export type ReplayScheduler = {
    schedule: (fn: () => void, ms: number) => unknown;
    cancel: (handle: unknown) => void;
};

const DEFAULT_SCHEDULER: ReplayScheduler = {
    schedule: (fn, ms) => setTimeout(fn, ms),
    cancel: (handle) => clearTimeout(handle as ReturnType<typeof setTimeout>),
};

// ---- the schedule -------------------------------------------------------

// How many frames one tick is played over: one per event, clamped into
// [REPLAY_MIN_FRAMES, REPLAY_MAX_FRAMES]. A tick with no events is a single
// (empty) frame.
export function replayFrameCount(
    eventCount: number,
    minFrames = REPLAY_MIN_FRAMES,
    maxFrames = REPLAY_MAX_FRAMES,
): number {
    if (eventCount <= 0) return 1;
    return Math.max(minFrames, Math.min(maxFrames, eventCount));
}

// The events of one tick spread evenly over `frames` frames: event i lands
// in frame floor(i * frames / eventCount), so every frame carries a similar
// batch and the ORDER of the events is preserved exactly.
export function replayFrameCounts(
    eventCount: number,
    frames = replayFrameCount(eventCount),
): number[] {
    const counts = new Array<number>(Math.max(1, frames)).fill(0);
    if (eventCount <= 0) return counts;
    for (let i = 0; i < eventCount; i++) {
        const f = Math.min(counts.length - 1, Math.floor((i * counts.length) / eventCount));
        counts[f]++;
    }
    return counts;
}

// ---- event accumulation -------------------------------------------------

// Fold ONE event into the replay state. This is the legacy per-event
// behaviour, verbatim:
//   node / jump  → the node lights up
//   conn         → the wire lights up
//   produce      → the node's value bubble is set
//   out          → the printed output strip grows
//   err          → the message joins the error list, and a node id REPLACES
//                  the active-node set (the failing node is what lights up)
// Every other event kind (write/store/display/gfx/xy) has no canvas meaning
// and is ignored, exactly as before.
export function applyReplayEvent(state: ReplayState, e: Ev): void {
    switch (e.type) {
        case "node":
        case "jump":
            state.activeNodes.add(e.id);
            break;
        case "conn":
            state.activeConns.add(e.id);
            break;
        case "produce":
            state.produced[e.id] = e.value;
            break;
        case "out":
            state.outs.push(e.value);
            break;
        case "err":
            state.errs.push(e.msg);
            if (e.id) {
                state.activeNodes.clear();
                state.activeNodes.add(e.id);
            }
            break;
    }
}

// ---- the player ---------------------------------------------------------

// Plays one tick's events at the fixed frame cadence. The caller owns the
// chain (step → replay → next step) and the cancellation: cancel() stops the
// frame loop and prevents onComplete from firing.
export class ReplayPlayer {
    private readonly events: readonly Ev[];
    private readonly frameCounts: number[];
    private readonly state: ReplayState;
    private readonly cbs: ReplayCallbacks;
    private readonly sched: ReplayScheduler;
    private frame = 0;
    private cursor = 0;
    private handle: unknown = null;
    private stopped = false;
    private completed = false;

    constructor(events: readonly Ev[], cbs: ReplayCallbacks, opts: ReplayOptions = {}) {
        this.events = events;
        this.cbs = cbs;
        this.sched = opts.scheduler ?? DEFAULT_SCHEDULER;
        this.frameCounts = replayFrameCounts(events.length, opts.frames ?? replayFrameCount(events.length));
        this.state = {
            activeNodes: new Set<string>(),
            activeConns: new Set<string>(),
            produced: { ...(opts.initial?.produced ?? {}) },
            outs: [...(opts.initial?.outs ?? [])],
            errs: [...(opts.initial?.errs ?? [])],
        };
    }

    // total frames this tick is played over
    get frames(): number { return this.frameCounts.length; }
    // events consumed so far
    get consumed(): number { return this.cursor; }
    // true once the last frame ran
    get isComplete(): boolean { return this.completed; }
    // true once cancel() was called
    get isCancelled(): boolean { return this.stopped; }
    // the accumulated state (read-only view; the player keeps updating it)
    getState(): ReplayState { return this.state; }

    // Begin the frame loop. The first frame lands one frame interval later,
    // so the tick's own result is visible before the animation starts.
    start(): void {
        if (this.stopped || this.completed) return;
        this.handle = this.sched.schedule(this.runFrame, REPLAY_FRAME_MS);
    }

    // Stop the frame loop. No further frames run and onComplete never fires.
    cancel(): void {
        this.stopped = true;
        if (this.handle !== null) {
            this.sched.cancel(this.handle);
            this.handle = null;
        }
    }

    private runFrame = (): void => {
        if (this.stopped || this.completed) return;
        const batch = this.frameCounts[this.frame] ?? 0;
        let applied = 0;
        while (applied < batch && this.cursor < this.events.length) {
            applyReplayEvent(this.state, this.events[this.cursor++]);
            applied++;
        }
        // publish ONCE per frame that carried events (a frame without events
        // changes nothing, so there is nothing to publish)
        if (applied > 0) this.cbs.onFrame(this.state);
        this.frame++;
        if (this.frame >= this.frameCounts.length) {
            this.completed = true;
            this.cbs.onComplete();
            return;
        }
        this.handle = this.sched.schedule(this.runFrame, REPLAY_FRAME_MS);
    };
}
