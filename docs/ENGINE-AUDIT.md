# Execution engine audit

Scope: the POLIAC execution path originally audited in `4f2d596` - graph
compilation, per-tick evaluation, state commit, snapshot publication, the
editor's render loop, and the RUN/STEP replay - plus the P0-P5 remediation
work recorded below. The original audit was read-only; the implementation
sections now describe the fixes that followed it. The reusable harnesses are:

```
bun scripts/perf-bench.ts [sizes...]   # 1k / 3k / 5k / 10k synthetic circuits
bun scripts/engine-audit.ts            # minimal semantic repros
bun scripts/p4-correctness-tests.ts    # focused C2-C6 regressions
```

The synthetic shapes are deep chains, wide fan-out, stateful DFF arrays,
chip-heavy programs, and a tiny active control-flow loop inside a huge inert
program. They are deterministic and repeatable. A Tetris `.pol` is not in
this repository, so its exact shape could not be measured; the shapes above
cover the costs that matter (event count, state parts, chips, control flow).

## TL;DR, ranked by user-visible impact

1. **Debug RUN/STEP replay is catastrophically slow on large programs.** It
   schedules one `setTimeout` per event with a 16 ms floor, and every event
   triggers a full canvas re-render. A 1k-node tick (about 5k events) takes
   **at least 80 s**, up to **13 min at 10k nodes**, before counting the React
   work. This is almost certainly what "Tetris is too slow / hits a limit"
   means in practice.
2. **The editor re-renders every node and wire on every published snapshot.**
   `NodeSvg` is not memoized and receives the whole snapshot object, so React
   cannot skip anything. The element tree costs 34 ms (1k), 54 ms (3k),
   76 ms (5k), 162 ms (10k) per pass in an SSR proxy. LOOP is therefore
   render-bound at roughly 10-30 ticks/s even though evaluation is 1-7 ms.
3. **Per-tick evaluation itself is linear and allocation-heavy but not the
   main wall:** 5.0-7.6 ms at 10k nodes, of which the event log is about
   20%. MAX headless reaches 1.3k ticks/s at 1k and 110 ticks/s at 10k.
4. **Control flow does not bound work.** A 10k-node program with a 24-node
   active region still costs 1.6-2.1 ms/tick: label indexing, source seeding,
   the `injects` map and the missing-input pass walk every node. MAX drops
   from 610 to 110 ticks/s because of the total node count, not the hot loop.
5. **Chips had a correctness bug (fixed in P3):** `read` and `in` nodes
   *inside* a chip never saw runtime state, because injection was built from
   top-level nodes only. Such a chip silently stalled with `PIN.OUT - waiting`
   and `PRINT - no input` every tick.
6. **Unwired chip input legs hard-error every tick (resolved in P4):** a
   required input still reports the missing value, while an input pin with an
   explicit typed default is optional and uses that exact default. There is
   no implicit numeric-zero fallback.

## Measurements

`compile` = one cold `compileGraph()`; `evaluate` = one warm tick, no Runtime;
`step` = `Runtime.step()` including snapshot publication; `events` = length of
`Result.evs`; `replay` = the replay timer floor, `events * 16 ms` (the floor in
`debugFrameMs`, see below). Milliseconds.

| shape | nodes | compile | evaluate | step | events | replay floor |
|---|---:|---:|---:|---:|---:|---:|
| chain | 1000 | 1.66 | 1.41 | 0.68 | 4,988 | 79.8 s |
| fanout | 1000 | 0.28 | 0.53 | 0.63 | 4,990 | 79.8 s |
| stateful | 1000 | 0.31 | 0.87 | 1.14 | 3,493 | 55.9 s |
| chips | 1000 | 1.71 | 0.80 | 1.04 | 4,579 | 73.3 s |
| chain | 3000 | 0.63 | 1.79 | 1.92 | 14,988 | 239.8 s |
| fanout | 3000 | 0.53 | 1.78 | 1.98 | 14,990 | 239.8 s |
| stateful | 3000 | 0.54 | 2.50 | 2.75 | 10,493 | 167.9 s |
| chips | 3000 | 1.93 | 1.62 | 2.88 | 14,219 | 227.5 s |
| chain | 5000 | 1.71 | 2.52 | 2.68 | 24,988 | 399.8 s |
| fanout | 5000 | 0.84 | 2.25 | 2.37 | 24,990 | 399.8 s |
| stateful | 5000 | 0.91 | 3.62 | 4.05 | 17,493 | 279.9 s |
| chips | 5000 | 2.11 | 3.04 | 4.97 | 23,859 | 381.7 s |
| chain | 10000 | 1.99 | 5.98 | 7.03 | 49,988 | 799.8 s |
| fanout | 10000 | 1.72 | 5.02 | 4.95 | 49,990 | 799.8 s |
| stateful | 10000 | 1.87 | 7.60 | 8.97 | 34,993 | 559.9 s |
| chips | 10000 | 5.25 | 6.18 | 10.11 | 47,959 | 767.3 s |

Compilation is cached by `Program` object identity (`graph.ts` WeakMap) and
all programs here are immutable, so compile cost is paid once per edit. It is
not a per-tick cost and not a bottleneck at these sizes.

Editor render proxy (React SSR of the exact element tree the editor builds:
one `<NodeSvg>` per node, one `<path>` per wire):

| nodes | SSR pass |
|---:|---:|
| 1000 | 34.3 ms |
| 3000 | 54.4 ms |
| 5000 | 76.4 ms |
| 10000 | 162.1 ms |

This is not a browser timing, but it is the same tree React reconciles on
every snapshot, so it tracks the repeated work per tick (same order of
magnitude, possibly different constant).

MAX clock throughput, headless (rate 0, 400 ms windows), versus the same
program with only a tiny active region:

| nodes | full chain ticks/s | tiny active region ticks/s |
|---:|---:|---:|
| 1000 | 1335 | 4953 |
| 3000 | 488 | 1853 |
| 5000 | 283 | 1250 |
| 10000 | 110 | 610 |

Control-flow fixed cost (tiny active region, total program size n):

| nodes | evaluate | step |
|---:|---:|---:|
| 1000 | 0.25 ms | 0.22 ms |
| 3000 | 0.76 ms | 0.72 ms |
| 5000 | 1.11 ms | 1.42 ms |
| 10000 | 2.05 ms | 1.60 ms |

Micro-measurements:

- Event log allocation alone: 50,000 objects = 1.2 ms (about 20% of the
  10k-node evaluate time).
- Debug replay's per-event copies at 5,000 events: cloning the growing active
  node Set costs **44.7 ms**, spreading the growing produced record costs
  **304 ms**, per tick.

## Where the time goes

### 1. RUN/STEP replay (`Machine.tsx` `startDebug`, `stepOnce`)

```ts
const debugFrameMs = (events: number) =>
  Math.max(16, Math.min(DEBUG_FRAME_MS, 900 / Math.max(1, events)));
```

The intent ("roughly constant tick playback, about 0.9 s") only holds for
ticks with fewer than ~56 events. Above that the 16 ms floor dominates:
5k events = 80 s, 50k events = 800 s. On top of that, `playEvents` advances
**one event per timer** and calls `setActiveNodes(new Set(aN))`,
`setActiveConns(new Set(aC))` or `setProduced({ ...prod })` for it. Each
setState re-renders the entire `Machine` subtree, i.e. every `NodeSvg` and
wire. At 1k nodes that is one 34 ms render per event.

So the real per-tick cost is roughly `events * (16 ms + full render)`, and the
per-event copies add an O(E^2) term (measured above). This is the dominant
reason large programs appear unusable in RUN/STEP.

### 2. Editor rendering (`Machine.tsx`, `NodeSvg.tsx`)

- `Machine` subscribes to the whole `RuntimeSnapshot` via
  `useSyncExternalStore`, so every published snapshot renders the component.
- `snap` is passed as a prop to **every** `NodeSvg`, and `NodeSvg` is a plain
  function: no `memo`, no selector. The whole canvas cannot be skipped.
- The `[snap]` effect then calls `setActiveNodes`, `setActiveConns`,
  `setProduced`, `setOuts`, `setErrs`, which React batches into a second
  render per cycle. LOOP therefore does about two full canvas passes per
  clock cycle.
- `memSnap` re-sorts every memory cell on every render; `displaySnap`,
  `heldKeys`, etc. are rebuilt too.
- `connGeo` and `dropPorts` are correctly memoized on the program, so wires
  and hit tests are not re-derived per tick. The node/wire JSX itself is.

MAX evaluation plus snapshot is 0.2-1.6 ms per tick for the fixed-cost
program, so the bottleneck at 1k nodes is the canvas, not the engine.

### 3. Per-tick evaluation (`evaluator.ts`, `runtime.ts`)

Per tick, `Runtime.step()`:

- rebuilds the state view: `new Map([...this.mem, ...this.state])`;
- allocates an `injects` map and walks **all top-level nodes** looking for
  `read`/`in`, even when there are none;
- scans `this.prog.nodes` again for `some(kind === "label")` (flow);
- calls `evaluate()`, which for a control-flow program filters all nodes for
  labels and rebuilds `labelByName` on every tick;
- seeds every source (`value`/`read`/`in`/`label`/`dff`/`reg`);
- walks all outgoing wires of every seeded source, applying the active-region
  test per delivery;
- ends with a missing-input pass over all nodes;
- calls `compactEvents()`, which first scans all events with `.some()` and
  then splits every chip event id on `§`;
- commits writes, stores, `ffNext`, fs ops, displays, gfx;
- publishes a snapshot (`buildSnap`): copies vars, mem, displays, ff, keys,
  mouse, a 4 KB screen buffer, walks the disk, and rebuilds the clock object.

Inside `evaluate`, the hot state is a set of `Record<string, ...>` objects
(`valAt`, `done`, `ports`, `altVal`, `portW`, `produced`) keyed by node-id
strings. On 10k nodes these are large dictionary-mode objects; a Map or an
integer-indexed array (ids prenumbered in `CompiledGraph`) is friendlier to
V8/JSC. `portW[t.id] ??= {}` allocates a per-node record on first width-typed
delivery. Each delivery also pushes 2-3 event objects (node, conn, produce),
which is where the 5 events/node and the GC churn come from.

None of this is quadratic; it is linear with a large constant and a per-node
allocation profile. It matters, but it is 5-10x smaller than the replay and
render problems above.

### 4. Chips

- Expansion happens in `compileGraph()`, once per `Program` object, cached in
  a WeakMap. Expansion itself is cheap: 5.25 ms cold for 200 instances /
  9,951 flat nodes; cached ticks pay nothing for it.
- Inner ids are prefixed `inst§inner`, so component state is genuinely
  isolated: two instances of a DFF chip keep separate state (verified).
- `compactEvents()` rescans and splits ids on every tick for chip programs,
  and drops inner `produce` events instead of remapping the boundary ones.
  As a result `Result.produced` contains `inst§pinId` but not `inst`, so the
  canvas never shows an output bubble on a chip instance.

### 5. Snapshot publication (fixed in P5)

The original audit found that `buildSnap()` copied every state map and the
whole 4 KB framebuffer, and walked the disk regardless of whether anything
changed. A halted flow program therefore kept republishing the same heavy
sections for empty ticks.

P5 now tracks dirty sections and reuses the previous snapshot fields. State
records are copied only after a value changes, the framebuffer is copied only
when its pixels changed, and the disk is walked only after a filesystem
mutation. A halted tick still publishes its tick count, time, and empty
result, but reuses every unchanged section.

## Correctness findings

### C1 (high, fixed in P3): `read` and `in` inside a chip never receive runtime state

Before P3, `Runtime.step()` built `injects` from `this.prog.nodes` (top
level), but the evaluator saw the expanded flat graph with ids `inst§read`.
A chip's `read` node was never in the map, fell back to its own `value`
(undefined for a `read` node), was not seeded, and every consumer waited
forever:

```
FAIL  chip-internal `read` sees the variable (expect 7)
      got (none) errs=ERROR: PIN.OUT - waiting for 1 input; ERROR: PRINT - no input
```

`write`/`store` inside a chip work (names are not prefixed). So a chip can
produce side effects but cannot consume variables or input channels. This is
a real execution failure, not a performance issue, and it likely breaks
encapsulated game logic.

Fix direction: build the per-tick inject map over the **flat** graph. Either
the Runtime asks `getCompiled(prog)` for a precomputed flat source list
(`{ flatId, kind, name }`) and fills a Map keyed by flat id, or `EvalEnv`
gains a `readVar(name)`/`readInput(name)` resolver that the evaluator calls
for each flat source. The compiled list is the cheaper, cache-friendly form
and also removes the O(N) scan (see P3).

### C2 (high, UX; fixed in P4): optional chip inputs use explicit typed defaults

`pin` is a pass-through with one declared `in` port. An input pin with no
explicit value remains **required**: if an instance leaves it unwired, the
leg and everything downstream still report missing input every tick:

```
ERROR: PIN.IN - waiting for 1 input
ERROR: ADD - waiting for 1 input
ERROR: PIN.OUT - waiting for 1 input
ERROR: PRINT - no input
```

An input pin with an explicit `Node.value` is **optional**. The value is an
exact typed default (`int`, `number`, `string`, or `list`), not an implicit
numeric zero. It applies only to an instance whose named boundary is
unconnected:

- a connected boundary value always wins;
- a connected but undriven optional input does **not** fall back to its
  default - the missing value remains an error;
- defaults are instance-specific, including for nested chips and multiple
  instances of one definition;
- newly encapsulated input pins remain required until the author gives them a
  default.

The existing `.pol` node-value field carries these defaults, so no ISA or
serialization-format change was required. A malformed declared default is
reported as a structural error rather than silently becoming an implicit
value; a connected boundary still wins over an unused malformed default.

### C3 (medium; fixed in P4): chip boundary outputs are published at the instance boundary

The canonical boundary value is the expanded output-pin node id, for example
`outer§child§y`. It is present in `Result.produced` for top-level, nested,
and multiple chip instances. A chip with exactly one output also receives
the lossless bare instance alias (`outer§child`); a multi-output chip gets no
bare alias because one instance key cannot represent several values.

Full runtime events preserve the canonical boundary produce event and the
single-output instance alias while still hiding unrelated chip internals.
The program canvas and chip editor render the value at the corresponding
output boundary.

### C4 (low; fixed in P4): stale flip-flop state survives node deletion

`Runtime.load()` now compares the stored DFF/register state keys with the
valid expanded ids in the compiled flat graph. State for deleted top-level
parts or removed chip instances is removed, while still-valid nested state
survives unrelated live edits. The runtime also tracks the owning
component-definition chain and local node kind, so swapping a chip definition
cannot leave the old register value attached to the new definition. A
transient component-expansion error defers pruning rather than destroying
unrelated valid state. If pruning changes observable state, `load()` publishes
an immediate snapshot so `getSnapshot().ffs` never exposes a stale entry.

### C5 (low; fixed in P4): multiple drivers on one port silently first-arrival-wins

Duplicate drivers are now a compile-time error. Validation is per individual
`(target, input port)`, so a part's distinct `A`/`B`/`C`/`in` ports and a
chip's distinct named input pins remain supported. The top-level program and
every component definition are checked as separate scopes; conflicts are
sorted deterministically and reported before any node executes. The
diagnostic names the target, port, and sorted driver-wire ids, for example:

```
ERROR: MULTIPLE DRIVERS - input port "A" of node "add" has 2 drivers ("c1", "c2")
```

### C6 (low; fixed in P4): missing-input errors are emitted per node per tick

Waiting-input diagnostics are deduplicated within one tick by expanded
node id plus error message. Repeated delivery of the same diagnostic for the
same node is suppressed, while distinct nodes - including two instances of
the same chip - keep their own diagnostics. Runtime chip-event compaction
uses the original expanded node id in its deduplication key and retains it in
`originId`, so two internal nodes with identical messages are not collapsed
into one indistinguishable error.

## Verified correct

These were exercised directly (see `engine-audit.ts`):

- **DFF discipline:** Q reads the tick-start value; capture commits at the
  boundary. `D = NOT(Q)`, clock high, yields `0, 1, 0, 1`.
- **Cross-coupled DFF feedback** is deterministic across independent
  `Runtime` instances.
- **Chip state isolation:** two instances of a DFF chip keep independent
  values (`1` and `0` after the same tick).
- **Compile cache invalidation:** the editor replaces the `Program` object on
  every edit (verified all `setProg` sites are immutable), so the WeakMap
  cannot serve a stale graph.
- **Cycle detection** cuts cycles at DFF/REG data inputs (clocked feedback is
  legal) and rejects combinational loops.
- **Halt versus error:** a clean region without a jump halts; an erroring
  region keeps its pc and retries.
- **Partial-tick commit policy:** writes/stores emitted before an error still
  commit. This is documented and tested.
- **Bus width enforcement** on delivery and on width-typed outputs, with
  `ERROR: BUS`/`ERROR: WIDTH` messages.
- **Deep graphs** evaluate iteratively: 10k-node chains do not overflow.

## Prioritized plan (no architecture rewrite, no ISA/serialization change)

### P0 - Fix replay pacing (hours, highest impact) — IMPLEMENTED

Status: done. The replay now lives in `src/shape-computer/replay.ts` (a
framework-free player with an injectable timer) and `Machine.tsx` drives it.
The evaluator, the ISA and the serialization are untouched.

What changed:

- The per-event timer chain is gone. The player runs a **fixed ~60 fps frame
  cadence** (`REPLAY_FRAME_MS = 1000 / 60`), one timer per frame.
- Each frame consumes a **batch** of the tick's events, spread evenly over
  the tick's frames: `frames = clamp(eventCount, 8, 60)`, so a tick plays
  over at most 60 frames (~1 s) and never less than 8 (a one-event tick
  still gets a visible beat).
- The highlights, produced values, output strip and error list are
  **accumulated while the frame runs and published once per frame** (one
  React state update per frame, never per event).
- The event semantics are unchanged: the events are consumed strictly in
  order, an error event with a node id still replaces the active-node set
  with that node, and the final accumulated state is exactly what the old
  per-event path ended with. `cancel()` stops the frame loop and prevents
  the pending completion from scheduling another tick, so RUN/PAUSE,
  STEP, CLR, RESET and program loads behave as before.

Measured in the app on a 1,000-node program (~5,000 events per tick), the
same `.pol` file, same browser:

| replay | 30 s of RUN | first tick completed |
|---|---|---|
| old (per-event timer) | 0 ticks, 359 of 1,000 nodes lit | ~6 min (extrapolated) |
| new (60 fps frames) | 8 ticks | ~2.7 s per tick |

The new per-tick time is bound by the canvas re-render (one full pass per
frame), which is the P1 work below; the event count no longer scales the
replay time.

Tests: `scripts/replay-tests.ts` (44 checks) covers the frame schedule,
completion, ordering, final-state consistency against the legacy per-event
fold, cancellation, publish frequency, and the step → replay → next-step
chain.

Original plan (kept for reference):

- Replace the per-event `setTimeout` chain with a fixed-cadence frame
  (about 60 fps). Each frame consumes a **batch** of events,
  `ceil(events / targetFrames)`, and publishes state once.
- Compute `targetFrames` from a constant tick budget (for example 60 frames
  for ~1 s of playback), not from `900 / events` with a 16 ms floor.
- Keep the legacy slow cadence only for tiny ticks (for example at most 60
  frames per tick anyway).
- Update highlight state by mutating local `Set`/records and assigning once
  per frame; never clone inside the event loop.
- Publish the whole tick's highlight/produce summary in at most one state
  update per frame, not one per event.

Expected: a tick replays in ~1-1.5 s at any size (from 80 s at 1k and 13 min
at 10k). No semantic change, no serialization change.

### P1 - Isolate the canvas from snapshot churn (half to one day)

- Wrap `NodeSvg` in `memo` and remove `snap` from its props. Pass only the
  per-node readout it actually renders (`read`/`in` value strings, key state)
  so unchanged nodes can be skipped.
- Memoize the node list against `prog.nodes`, selection, active set and
  produced values; keep wires memoized as today.
- Throttle snapshot-driven UI updates to `requestAnimationFrame` and collapse
  the `[snap]` effect's five `setState` calls into one state object, or move
  highlight overlays to a separate memoized layer.
- `useMemo` the sorted memory list by the `snap` object identity.
- Skip the mirror effect entirely on halted ticks (no events, no state
  change).

Expected: one or two canvas passes per tick become near-zero when only a few
values changed; LOOP at 1k nodes should move from tens of ticks/s to the
hundreds, and the 10k canvas stops dominating everything.

#### P1 implementation and verification (2026-12-13)

P1 is implemented without evaluator, ISA or serialization changes:

- `NodeSvg` is memoized and no longer receives `RuntimeSnapshot`. Each node
  receives only the readout it renders (`read`, `display`, `xy`, flip-flop
  state, or the two hardware-input primitives). Equivalent allocated values
  compare by content, so an unchanged value bubble does not invalidate a
  node.
- The main canvas and chip editor now pass stable interaction handlers and
  node-local hot-port props. `ConnectionSvg` isolates wires from unrelated
  editor renders.
- The five presentation facets are one state object. The LOOP snapshot
  mirror is coalesced on `requestAnimationFrame` and publishes only the
  newest pending snapshot. Event-less halted ticks do not publish an empty
  canvas state.
- The memory/display lists are memoized by snapshot identity.

Focused verification is in `scripts/render-tests.ts` (26 checks): memoization
and narrow readouts, content-equal value comparison, KEY/KEYEV/MOUSE/TIME
input semantics, frame coalescing/cancellation, and the halted-tick guard.
The complete suite remains green: smoke 376, runtime 95, SCS 296, FS 121,
timer 58, logic 57, bus 57, component 33, replay 44, render 26. The semantic
audit remains 11 pass / 1 known failure (C1, chip-internal `read`).

The benchmark harness was run immediately before and after P1:

| nodes | SSR render proxy before | after |
|---:|---:|---:|
| 1,000 | 33.98 ms | 33.28 ms |
| 3,000 | 51.71 ms | 50.82 ms |
| 5,000 | 74.81 ms | 81.46 ms |
| 10,000 | 148.28 ms | 161.54 ms |

These are single-run **cold SSR** numbers, not update-reconciliation
measurements, so they do not demonstrate a speedup; the non-monotonic 5k/10k
results are run variance. The engine and headless MAX rows do not execute
React and are likewise not evidence for or against the canvas change.

The browser update measurement is the relevant one. On a synthetic
1,000-node operator chain (4,988 events/tick), the P0 browser baseline
recorded in this audit completed 8 ticks in 30 seconds of RUN. After P1 a
comparable 30-second RUN completed 22 ticks (one printed value per tick),
while MAX LOOP completed 5,111 ticks in 10 seconds (511 ticks/s) in the same
app.
A 1+1 browser check confirmed 4 nodes / 3 wires, STEP highlighting 2 nodes
and 3 wires, one produced value, output `2`, node dragging and wire
selection. No application console error was produced by those interactions.

### P2 - Make the event log opt-in (half day)

Add an `EvalEnv` flag (for example `events: "full" | "quiet"`). In `quiet`
mode `evaluate()` still returns `outs`, `errs`, `writes`, `stores`, `fsops`,
`displays`, `gfx`, `xy`, `ffNext`, `produced` and `pc`, but skips
`node`/`conn` events and their `produce` counterparts (or keeps only
top-level `produce` for value bubbles). LOOP/MAX use `quiet`, RUN/STEP use
`full`. Skip `compactEvents()` in quiet mode.

Expected: about 20-35% less evaluate time and much less GC on large graphs,
plus the `some()`/`split()` scan disappears.

#### P2 implementation and verification (2026-12-13)

P2 is implemented without ISA, serialization, hardware, or non-event
evaluator-result changes:

- `EvalEnv.events` is `"full" | "quiet"`; omitted/`"full"` preserves the
  existing event log. Quiet evaluation skips allocation of the bulky visual
  `node`, `conn`, and `produce` events. The low-volume semantic events (for
  example `out` and `err`) remain so LOOP still publishes its output/error
  strip.
- `Runtime.start(rate, events)` selects the clock's event mode. The editor's
  LOOP path starts the runtime in quiet mode; STEP and RUN still call
  `Runtime.step()` with its default full event log.
- Quiet runtime ticks skip `compactEvents()` entirely. Chip expansion,
  outputs, errors, produced values, state captures, writes, stores, memory,
  filesystem, display, graphics, XY, and program-counter behavior are
  unchanged.

`scripts/quiet-tests.ts` adds 50 differential checks. It compares quiet and
full evaluation results and runtime state over logic gates, typed buses,
DFF feedback, REG capture, chips, invalid inputs, writes, and memory
stores/loads. It also exercises the quiet LOOP clock path directly. The new
suite passes 50/50.

The existing suites remain green: smoke 376, runtime 95, SCS 296, FS 121,
timer 58, logic 57, bus 57, component 33, replay 44, and render 26. The
semantic audit remains 11 pass / 1 known failure (C1, chip-internal `read`).

The benchmark harness now measures both modes. One final harness run gave
these chain results (milliseconds per evaluation/step):

| nodes | evaluate full | evaluate quiet | runtime step full | runtime step quiet |
|---:|---:|---:|---:|---:|
| 1,000 | 1.47 | 0.55 | 0.80 | 0.63 |
| 3,000 | 1.82 | 1.51 | 2.16 | 1.64 |
| 5,000 | 2.51 | 2.37 | 2.72 | 2.36 |
| 10,000 | 5.51 | 4.73 | 5.94 | 4.90 |

The 1,000-node chain's visual event count fell from 4,988 to 1; the other
synthetic shapes fell from 3,493-49,990 events to 0-1. The quiet gain is
workload-dependent rather than a fixed percentage because graph traversal
and result construction remain. Chip-heavy runtime steps showed the largest
compaction saving: 1.42→0.69 ms at 1k, 2.78→1.57 ms at 3k,
5.51→2.66 ms at 5k, and 9.93→5.37 ms at 10k.

Headless MAX throughput (400 ms windows) for the chain was 1,580→1,970
ticks/s at 1k, 525→538 at 3k, 238→293 at 5k, and 115→143 at 10k. These
headless numbers are noisy, especially at 3k, and are not browser rendering
measurements.

In the browser, the same 1,000-node chain completed 6,309 MAX LOOP ticks in
10 seconds (approximately 631 ticks/s), versus the P1 browser measurement of
5,111 ticks in 10 seconds (approximately 511 ticks/s) recorded above. A
manual STEP still used the full event log: 998 nodes and 1,995 connections
were highlighted, 997 value bubbles were present, and the output was `998`.
No application console error was produced.

### P3 - Precompute per-program metadata and use the flat graph everywhere (about one day)

Extend `CompiledGraph` with:

- `sources`: flat `{ id, kind, name }` for `value`/`read`/`in`/`label`/`dff`/
  `reg` seeding; `read`/`in` entries also drive the inject map;
- `labels` and `labelByName` (built once instead of per tick);
- `hasFlow`, `hasChips`, `topIds`/`internalIds` (for compaction and
  remapping);
- optionally a numeric `index` per node id for array-based per-tick state.

Then:

- `Runtime.step()` uses `getCompiled(prog)` for `hasFlow` and injects, and
  keys injects by flat id, which **fixes C1**;
- `evaluate()` uses the precomputed label map;
- when a region is active, seed and error-pass only over `active` nodes plus
  their feeders (they are already in `active` by construction), not all
  nodes.

Expected: control-flow fixed cost approaches the active-region size (from
1.6-2.1 ms/tick at 10k to tens of microseconds), and chip `read`/`in` starts
working. This is the only plan item that touches correctness.

#### P3 implementation and verification (2026-12-13)

P3 is implemented without ISA, serialization, hardware, or rendering changes:

- `CompiledGraph` now carries flat source metadata, flat runtime injection
  targets, top-level labels/name lookup, duplicate-label detection,
  `hasFlow`/`hasChips`, and cached active-region metadata (region ids,
  ordered active nodes, and ordered seed sources).
- `Runtime.step()` obtains the compiled graph by Program identity and builds
  injections from its flat `read`/`in` targets. A chip source is keyed by its
  expanded id (`instance§source`), so variables and hardware channels reach
  chip and nested-chip sources correctly.
- `evaluate()` uses the precomputed label map and seeds only the active
  region's source list. Its missing-input pass visits only the active region
  when control flow is active. Flat-program order is retained for source
  seeds, node delivery, and error messages.
- The WeakMap compile cache remains keyed by Program object identity. A new
  Program object compiles fresh metadata; nested expansion, expanded register
  ids, and independent chip instance state are unchanged.

This fixes C1. `scripts/engine-audit.ts` now passes 12/12; the previous
chip-internal `read` failure is gone. The new
`scripts/flat-runtime-tests.ts` adds 30 passing checks covering compiled
metadata, read/in sources inside chips, nested chips, multiple instances,
top-level injection, `.pol` save/load round trips with chips and runtime
inputs, active-region behavior, compile-cache identity, and normal-versus-
quiet result/state equality.

The existing suites remain green: smoke 376, runtime 95, SCS 296, FS 121,
timer 58, logic 57, bus 57, component 33, replay 44, render 26, quiet 50,
and documentation programs 27.

The benchmark harness was run sequentially against a clean `0db852e` worktree
and the P3 tree with the same sizes and command. The most direct evidence
is the control-flow fixed-cost case (a tiny active region in a large
program), in milliseconds per tick:

| total nodes | evaluate before | evaluate after | runtime step before | runtime step after |
|---:|---:|---:|---:|---:|
| 1,000 | 0.18 | 0.10 | 0.20 | 0.10 |
| 3,000 | 0.64 | 0.27 | 0.62 | 0.29 |
| 5,000 | 0.98 | 0.50 | 1.02 | 0.44 |
| 10,000 | 1.78 | 0.83 | 1.44 | 0.89 |

Headless MAX throughput for that fixed-cost program changed as follows:

| total nodes | full before → after | quiet before → after |
|---:|---:|---:|
| 1,000 | 4,848 → 14,780 ticks/s | 6,203 → 15,448 ticks/s |
| 3,000 | 2,280 → 5,200 ticks/s | 2,198 → 5,055 ticks/s |
| 5,000 | 1,358 → 2,650 ticks/s | 1,363 → 2,615 ticks/s |
| 10,000 | 665 → 1,353 ticks/s | 673 → 1,325 ticks/s |

The ordinary chain benchmark did not show a consistent P3 improvement, as
expected: P3 targets per-tick metadata and active-region overhead, not the
full-event-log allocation path. For example, chain evaluation at 10k measured
5.22→5.30 ms in full mode and 4.55→4.49 ms in quiet mode. These results do
not support a blanket chain-speedup claim. The 400 ms headless MAX windows
remain noisy, while the fixed-cost benchmark exercises the exact path P3
changed.

### P4 - Correctness batch (implemented 2026-12-14)

P4 fixes C2-C6 without changing the ISA, `.pol` format, hardware behavior,
or unrelated rendering.

#### Engine and editor changes

- `graph.ts` compiles instance-specific optional-input defaults, validates their
  exact shapes, records expanded chip/output boundary metadata, and reports
  deterministic multiple-driver conflicts. Conflict detection is linear and
  checks the top-level program plus every component definition.
- `evaluator.ts` seeds only an unconnected optional boundary with its exact
  typed default, publishes canonical boundary output ids plus the
  single-output instance alias, reports structural errors before execution,
  and deduplicates waiting diagnostics by node/message identity.
- `runtime.ts` prunes stale expanded DFF/register state on `load`, tracks
  state ownership across chip-definition swaps, publishes the immediate
  post-prune snapshot, preserves canonical boundary events, and keeps distinct
  internal-node errors during chip compaction.
- `NodeSvg.tsx`, `Machine.tsx`, and `ChipEditor.tsx` resolve and render values
  at chip output boundaries without rescanning all definitions per snapshot.
- `EditNode.tsx`, `Machine.tsx`, and `ChipEditor.tsx` expose typed input-pin
  defaults, validate numeric drafts, and allow clearing a default back to
  required.
- `components.ts` remains unchanged: newly encapsulated input pins are still
  required.

Focused regressions are in `scripts/p4-correctness-tests.ts` (58 checks),
with additional C4 coverage in `scripts/runtime-tests.ts`, boundary/editor
coverage in `scripts/render-tests.ts`, and updated C3 expectations in
`scripts/component-tests.ts` and `scripts/engine-audit.ts`. The P4 suite
covers required/optional inputs, exact `int`/`number`/`string`/`list`
defaults, zero defaults, connected overrides, connected-but-undriven inputs,
nested chips, multiple instances, canonical and aliased output ids, stale
state pruning, deterministic driver conflicts, distinct input ports, and
waiting-error identity.

#### Verification (2026-12-14)

All suites pass:

| suite | checks |
|---|---:|
| smoke | 376 |
| runtime | 99 |
| SCS | 296 |
| filesystem | 121 |
| timer | 58 |
| logic | 57 |
| bus | 57 |
| component | 34 |
| replay | 44 |
| render | 36 |
| quiet evaluation | 50 |
| flat runtime | 30 |
| P4 correctness | 58 |
| engine audit | 12 |
| documentation programs | 27 |

That is **1,355 passing checks and 0 failures**. `bunx tsc --noEmit`,
`bun run lint`, the production `bun run build`, and `git diff --check` also
pass. The documentation-program suite was run from `download/`, where its
`documentation.md` fixture lives.

#### Performance (2026-12-14)

`bun scripts/perf-bench.ts 1000 3000 5000 10000` was run against the clean
P3 commit (`2da73d9`) and the final P4 tree with the same command. These are
single-run measurements, so they are directional rather than precise claims:

| 10k-node metric | P3 | P4 |
|---|---:|---:|
| chain evaluate, full | 5.87 ms | 6.33 ms |
| chain evaluate, quiet | 5.48 ms | 5.52 ms |
| chain runtime step, full | 6.48 ms | 6.32 ms |
| chain runtime step, quiet | 5.39 ms | 5.43 ms |
| fixed-cost evaluate | 0.99 ms | 0.91 ms |
| fixed-cost runtime step | 0.92 ms | 0.88 ms |
| chain cold compile | 2.65 ms | 7.53 ms |

P3's active-region/fixed-cost gain is preserved: the 10k fixed-cost program
still evaluates and steps in under 1 ms. Warm chain evaluation and stepping
are within run variance. The additional cold-compile cost is the linear C5
wiring audit; a separate 15-run cold-compile median was 2.50 ms on P3 versus
5.20 ms on P4. The audit is paid once per new `Program` object and is cached
for subsequent ticks.

#### Changed files

- `src/shape-computer/graph.ts`
- `src/shape-computer/evaluator.ts`
- `src/shape-computer/runtime.ts`
- `src/shape-computer/NodeSvg.tsx`
- `src/shape-computer/Machine.tsx`
- `src/shape-computer/ChipEditor.tsx`
- `src/shape-computer/EditNode.tsx`
- `src/shape-computer/types.ts`
- `scripts/p4-correctness-tests.ts`
- `scripts/runtime-tests.ts`
- `scripts/component-tests.ts`
- `scripts/render-tests.ts`
- `scripts/engine-audit.ts`
- `docs/ENGINE-AUDIT.md`

#### Unresolved findings

- The exact Tetris program is still not present in the repository, so its
  real event and rendering shape cannot be measured here.
- Preserving valid DFF/register state across live edits remains the existing
  product policy; P4 removes state whose expanded node no longer exists or
  whose owning chip-definition chain/node kind changed.
- Duplicate drivers inside a component definition are reported even when
  that definition is currently unused. This is deliberate conservative
  validation, but it may be revisited if dormant library definitions should
  be allowed to remain broken.
- The C5 audit increases cold compile time on very large programs (measured
  above). It is linear and cached, but editor-latency-sensitive profiles may
  eventually want a cheaper incremental validation path.

### P5 - Snapshot publication hygiene (implemented 2026-12-14)

P5 makes snapshot publication incremental without changing the ISA,
serialization, evaluator semantics, or the public `RuntimeSnapshot` shape.

#### Implementation

- `runtime.ts` keeps one dirty-bit mask for variables, memory, displays,
  registers, input, control position, screen, pen, disk, time, clock, tick
  metadata, outputs, errors, and produced values.
- State commits mark a section dirty only when its typed value changed.
  Unchanged output and error arrays and produced-value maps are reused; the
  snapshot layer never copies their values.
- The framebuffer is copied only after a drawing command changed the live
  pixels. The disk listing is walked only after a committed filesystem
  mutation.
- `publish()` builds the complete next snapshot first, swaps it into place,
  and only then notifies subscribers. A consumer therefore sees one atomic
  snapshot, never half-committed runtime state.
- Clock batches accumulate dirty bits and publish once at the end of the
  cycle. A halted tick still publishes its tick count, time, and empty
  result, but reuses every unchanged state record, the screen, and the disk
  listing.
- `reset()` invalidates all volatile sections while preserving the disk.
  A silent `load()` remains silent; a changed control position or pruned
  register state publishes only the affected section.

Focused regressions are in `scripts/runtime-tests.ts`. They cover no-op
ticks, output/error/produced changes, memory changes, screen and disk
changes, halted execution, reset, program replacement, and consecutive
mixed ticks. Section identity is asserted directly, so a regression cannot
silently start copying or rebuilding unchanged data.

#### Verification (2026-12-14)

All suites pass:

| suite | checks |
|---|---:|
| smoke | 376 |
| runtime | 137 |
| SCS | 296 |
| filesystem | 121 |
| timer | 58 |
| logic | 57 |
| bus | 57 |
| component | 34 |
| replay | 44 |
| render | 36 |
| quiet evaluation | 50 |
| flat runtime | 30 |
| P4 correctness | 58 |
| engine audit | 12 |
| documentation programs | 27 |

That is **1,393 passing checks and 0 failures**. `bunx tsc --noEmit`,
`bun run lint`, the production `bun run build`, and `git diff --check` also
pass. The documentation-program suite was run from `download/`, where its
`documentation.md` fixture lives.

#### Snapshot measurements (2026-12-14)

The baseline is the P4 commit (`cdd735e`). Measurements used the same Bun
runtime and machine; small timings are directional rather than guarantees.

| measurement | before | after |
|---|---:|---:|
| synthetic tick-only publication, median | 0.111 ms | 0.00003 ms |
| synthetic forced-full publication, median | 0.111 ms | 0.118 ms |
| empty-program step, median | 0.00214 ms | 0.00109 ms |
| output-program step, median | 0.00142 ms | 0.00106 ms |
| no-op step with 1,000 disk files, median | 0.0442 ms | 0.00308 ms |

The synthetic snapshot contained 1,000 variables, 1,000 memory cells, 100
display registers, 1,000 register-state entries, 1,000 disk entries, and the
4,096-byte framebuffer. Before P5, every publication copied all 3,100 record
entries, copied 4,096 screen bytes, and walked plus allocated all 1,000 disk
entries. An unchanged P5 publication copies zero records and zero screen
bytes, performs no disk traversal, and reuses every section object. A forced
full rebuild has the same copy profile as before by design.

`bun scripts/perf-bench.ts 1000 3000 5000 10000` also ran sequentially
against the P4 baseline and the P5 tree. At 10k nodes, fixed-cost evaluation
was 0.78→0.86 ms and fixed-cost stepping 0.83→0.86 ms. The ordinary chain's
bare evaluator was 4.85→5.44 ms full and 4.40→4.59 ms quiet; evaluator code
was unchanged. A repeated 10k-chain step measurement was 5.37→5.91 ms full
and 4.58→5.01 ms quiet: the remaining whole-map produced-value comparison
costs O(produced nodes) per publication. Runtime step and MAX-window
timings were noisy, so the focused snapshot measurements above are the
reliable construction comparison.

#### Changed files

- `src/shape-computer/runtime.ts`
- `scripts/runtime-tests.ts`
- `scripts/perf-bench.ts`
- `docs/ENGINE-AUDIT.md`

#### Unresolved findings

- Produced values are still compared and replaced as one evaluator-owned map.
  The exact comparison costs O(produced nodes) per publication and adds about
  0.4–0.5 ms to a 10k-node chain step. Per-node dirty tracking would require
  evaluator-side bookkeeping; profiling should justify that extra coupling.
- A screen-changing tick compares 4,096 bytes before copying. Rasterizer
  change tracking could remove that compare, but it would add cross-module
  state for no measured end-to-end benefit yet.
- The top-level snapshot object and tick `Result` still change once per
  executed tick, preserving `useSyncExternalStore` identity and visible tick
  semantics.

### P6 - Micro-optimizations (optional, after measuring P0-P5)

- Replace id-keyed `Record`s in `evaluate()` with `Map`s or with arrays
  indexed by a compiled numeric id.
- Remove the per-node `portW` allocation (store widths in a flat array or in
  the compiled connection).
- Avoid `new Map([...mem, ...state])` by passing the two maps and a resolver,
  or by reusing a scratch map with a generation stamp.

## Test and benchmark gates

- The C1 repro is covered by `component-tests.ts` and the flat-runtime suite;
  it passes after P3.
- `scripts/p4-correctness-tests.ts` is the focused gate for C2-C6, including
  nested chips and multiple instances.
- `scripts/runtime-tests.ts` additionally gates stale DFF/register pruning and
  P5's incremental snapshot sections.
- The replay and render suites retain their existing pacing, isolation, and
  memoization coverage.
- `perf-bench.ts` remains the measuring tool; P3/P4/P5 before-and-after
  tables are recorded above.
- `.pol` format v1 stays byte-stable; P4 uses the existing generic node-value
  field for optional defaults and requires no format-version change.

## Open questions

1. **Tetris.** The program is not in the repo. A saved `.pol` (or the tick
   shape: node count, chips, gfx commands per tick) would let us confirm the
   replay/render diagnosis and set a concrete target.
2. **Floating chip inputs (resolved in P4).** Inputs are no longer
   implicitly zero. A pin remains required unless it carries an explicit
   typed default; that default is used only while the instance boundary is
   unconnected.
3. **State across `load`.** Variables, memory, and still-valid DFF/register
   state survive live edits. P4 removes state whose expanded node no longer
   exists or whose owning chip definition/node kind changed. Whether a full
   program swap should clear all state remains a product policy question; the
   console's `loadProgram` already resets, while the editor's live-edit path
   preserves it.
