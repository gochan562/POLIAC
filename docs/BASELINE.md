# POLIAC — Engineering Baseline

**Date:** 2026-11-28
**Repo state:** commit `97b3ca3` (branch `main`), working tree clean except untracked tooling output
**Purpose:** Reproducible record of architecture, verified behavior, known issues, and the implementation sequence toward a Turing-complete virtual computer. No application code was modified to produce this document. Two artifacts were *added*: `docs/BASELINE.md` (this file) and `scripts/smoke.ts` (read-only behavioral harness).

---

## 1. Repository and Stack

| Layer | Technology | Notes |
|---|---|---|
| Framework | Next.js 16.1.3 (Turbopack), React 19, `"use client"` single-page app | `output: "standalone"` |
| Language | TypeScript 5 (`strict: true`, `noImplicitAny: false`) | `next.config.ts` sets `ignoreBuildErrors: true` — **`tsc --noEmit` must be run separately** (see §6) |
| Runtime | bun 1.3.14 / node 24.21.0 | Dev harness in `.zscripts/`, Caddy reverse proxy via `Caddyfile` (platform infra, not app code) |
| Styling | Hand-written `machine.css` (401 lines) | Tailwind 4 is installed/configured but the POLIAC UI does not use it |
| Database | Prisma 6 + SQLite | **Unused placeholder** (schema comment says so); `db/custom.db` is 12 KB and empty. The application is 100 % client-side |
| Tests (pre-baseline) | **None.** No test runner, no CI config, no test files | `scripts/smoke.ts` (added with this baseline) is the first check harness |

### Source files (1,890 lines total, all under `src/`)

| File | Lines | Role |
|---|---|---|
| `src/shape-computer/types.ts` | 62 | `Value`, `Node`, `Connection`, `Program`, `Ev`, `Result` type definitions |
| `src/shape-computer/evaluator.ts` | 300 | Pure graph evaluator + cycle check + **UI helpers mixed in** (`dia`, `COLOR`, `port`, `path`, `fmt`, `poly`, `star`, `diamond`, `uid`) |
| `src/shape-computer/runtime.ts` | 95 | `Runtime` class: persistent state, key input, tick loop; `codeToKeyName` |
| `src/shape-computer/fs.ts` | 220 | Virtual filesystem (§17): pure directory tree, file operations, text/binary codecs |
| `src/shape-computer/demos.ts` | 209 | 9 demo programs |
| `src/shape-computer/Machine.tsx` | 780 | Entire UI: palette, SVG canvas, drag/pan/zoom, wiring, keyboard, stage panel, output strip, editor modal |
| `src/shape-computer/machine.css` | 401 | Terminal aesthetic styling |
| `src/app/page.tsx` / `layout.tsx` | 8 / 35 | Mounts `<Machine />`; page metadata |

Git history: 5 commits on `main`. The initial scaffold was stripped down to the POLIAC (commit `5ab5fca`), the interactive runtime was added (`32b93bf`), and the XY-pad vertical-axis fix is the latest commit `97b3ca3` (one line in `Machine.tsx`: the `top` calculation no longer negates `y`, aligning the pad with the SVG canvas coordinate system where +y is down).

---

## 2. Architecture

```
User ──drag/drop/wire──► Machine.tsx (React UI)
                             │  Program {nodes, conns}        (immutable state)
                             ▼
                        Runtime.tick(prog)                    (runtime.ts)
                             │ 1. inject(): seed read/key nodes from persistent state
                             ▼
                        evaluate(prog) — PURE                  (evaluator.ts)
                             │ 2. cycle check (DFS) → abort if cyclic
                             │ 3. seed source nodes → BFS worklist propagation
                             │    (each node fires at most once per tick)
                             │ 4. emit Ev[] event stream for animation
                             ▼
                        Result {evs, outs, errs, produced, writes, displays, xy}
                             │ 5. commit writes → state; update displays, xy
                             ▼
                        UI: RUN animates one tick's events (180 ms/event)
                            LOOP ticks every 200 ms (own setInterval)
```

**Execution model: a clocked synchronous dataflow machine (combinational DAG + registers).**

- A *program* is a **DAG** of nodes and connections. **Cycles inside one tick are forbidden** (`hasCycle` DFS → `ERROR: CIRCULAR DEPENDENCY`, evaluation aborts).
- One **tick** = one full topological propagation. Each node produces at most one value per tick (`done` set). No node fires twice, no intra-tick iteration.
- **State exists only between ticks**, in `Runtime.state: Map<string, Value>` keyed by variable name, and (since §10) `Runtime.mem: Map<number, Value>` keyed by memory address. `read` nodes are seeded with the *tick-start snapshot*; `write` values commit *after* evaluation. Consequences (verified):
  - Two `read`s of the same variable in one tick always see the same value (consistent snapshot).
  - A `read` of a variable written in the same tick sees the **old** value (visible in the `counter` demo: display lags write by exactly one tick; the `move` demo's XY readout lags one tick behind state).
- Values are untyped-width JS numbers (`int` vs `number` distinguished), strings, and homogeneous lists of values.

### Node kinds (the current ISA)

| Kind | Ports | Behavior |
|---|---|---|
| `value` | out | Constant literal (int/number/string/list). Circle; diameter = log-magnitude of value |
| `operator` `add/sub/multiply/divide/lt/gt/eq/neq` | A, B → out | Numeric ops; `add` also concatenates string+string and list+list |
| `if` | in (cond), A (true), B (false) → out | Multiplexer: passes A when cond ≠ 0, else B. **Invalid condition** (non-numeric) → `ERROR: IF - invalid condition`, tick aborts (§11) |
| `label` | out | Names an execution location; emits its name string. The **first label in the program is the entry point**; duplicate names are structural errors (§12) |
| `jump` | in (activation), A (target) | Unconditional jump: any value on `in` triggers it; the target must be a string naming an existing label → the next tick starts at that region (§12) |
| `jumpif` | in (cond), A (true target), B (false target, optional) | Conditional jump with `if`'s condition semantics (§11); an absent `B` on a false condition halts the program (§12) |
| `read` | out | Seeded from `Runtime.state[name]`, default `int 0` |
| `write` | in | Commits input to `Runtime.state[name]` after the tick |
| `load` | A (address) → out | Reads `Runtime.mem[addr]` from the tick-start snapshot; uninitialized cell → `int 0` (no error); invalid address → error, tick aborts (§10) |
| `store` | A (address), B (value) | Commits to `Runtime.mem[addr]` after the tick; last store to an address in a tick wins (§10) |
| `file` `read/write/delete/rename/mkdir/list/exists` | A (path); write adds B (data), rename adds B (destination) → out | Virtual filesystem op (§17). Reads resolve against the tick-start disk; mutations commit after the tick in acceptance order. `write`: B = string (text file) or byte list (binary file), auto-creates parent directories, out = byte count; `read` returns the value it was written as; `exists` never errors on a missing path (→ 0); `list` returns sorted entry names; `delete` removes files and EMPTY directories; `mkdir` is strict (no `mkdir -p`); `rename` never overwrites, never creates the destination's parent |
| `display` | in | Publishes to `Runtime.displays[name]` (STAGE panel) |
| `key` | out | Seeded 1/0 from the input hardware's held-key set (level read). The full keyboard since §15; arrows/space keep their historical names |
| `keyev` | out | Key **edge** read (§15): 1 when the named key fired a down event since the previous tick; the special name `LAST` yields the NAME of the most recent key pressed this tick (a string, `""` when none) |
| `mouse` | out | Mouse read (§15), by name: `X`/`Y` position (screen coordinates, `int −1` = never moved), `L`/`M`/`R` button held (1/0), `CLK` = any click landed since the previous tick (1/0) |
| `time` | out | Clock read (§18), by name: `TICKS` = ticks completed before this one (int), `MS` = int ms since power-on/reset, `SEC` = fractional seconds (number), `DT` = int ms since the previous executed tick (0 on the first). Values stamp at tick start (the read/load discipline); unknown channel → `int 0` (lenient input reads) |
| `xy` | A (x), B (y) | Sets `Runtime.xy` (STAGE XY pad, clamped display −50…50) |
| `gfx` `cls/pen/px/rect/line/circle/text` | op-specific (§14) | Emits one display command into `r.gfx`; the Runtime rasterizes it into the 64×64 screen after the tick. `cls`: in (activation); `pen`: in (color 0..15); `px`: A(x), B(y); `rect`: A(x), B(y), C(w), in(h) — filled; `line`: A(x1), B(y1), C(x2), in(y2) — Bresenham; `circle`: A(cx), B(cy), C(r) — midpoint outline; `text`: A(x), B(y), in (string) — 5×7 font. All draw with the current pen |
| `print` | in | Appends to per-tick `outs` (OUTPUT strip) |
| `list` | in/out | Constant list source; **as a consumer it swallows input and does not propagate** (comment says "pass-through" but it never re-enqueues — see §5 issue L8) |

### Type and arithmetic semantics (all verified by `scripts/smoke.ts`)

- `int ⊕ int → int` (add/sub/multiply rounded); any `number` operand promotes to `number`.
- **Division: `int/int` yields `int` only when exact, else `number`** (7/2 → `3.5`; 8/2 → `4`). Divide-by-zero is an error.
- Comparisons `lt/gt/eq/neq` yield `int 0/1` and are **numeric-only** — `eq "a" "a"` → `ERROR: TYPE MISMATCH`.
- `add` is the only polymorphic operator: string+string = concat, list+list = concat, mixed types = error.
- `sub` exists (numeric-only, §13) — subtraction no longer needs the `-1`-literal + `multiply` trick. No modulo/floor/boolean operators exist.

### Error semantics

- **First runtime error aborts the entire tick** (evaluation returns a partial `Result`): type mismatch or divide-by-zero mid-graph stops everything downstream.
- After a clean run, a sweep reports every node that never fired: `ADD — waiting for 1 input`, `PRINT - no input`, `IF - waiting for N inputs`, etc. An unfinished graph produces errors every tick.
- Jump targets are validated when taken: an unknown or non-string target errors and aborts the tick **without moving the pc**; nodes outside the active region are skipped silently (§12).
- Cycles abort before any evaluation.

### Ticks — the two UI modes

- **RUN**: one `Runtime.tick`, then the `Ev[]` stream is replayed at 180 ms/event for animation (`node`/`conn` highlights, `produce` value bubbles).
- **LOOP**: `Machine.tsx` runs its **own** `setInterval` at 200 ms calling `rt.tick(prog)` (the `Runtime.start()` timer API exists but is unused by the UI). Events apply instantly, no animation.
- Key/mouse input (§15): the COMPUTER console's `InputCapture` feeds the Runtime's input hardware **exactly while that tab is active** — window keydown/keyup (`codeToKeyName`, full keyboard) and canvas mouse events. The editor's own shortcuts (`Ctrl/⌘+Enter` RUN etc.) never become machine input; switching tabs releases held keys.
- `Ctrl/⌘+Enter` = RUN, `Delete/Backspace` = delete selection, `Escape` = deselect, wheel = zoom (0.25×–4×), background drag = pan — editor shortcuts fire only while the PROGRAM tab is active (§15).
- Top bar + palette ergonomics (§16): the demo buttons live in a **horizontally scrollable strip** (wheel scrolls it sideways); CLR/RESET/RUN/LOOP are a **fixed cluster separated by a divider** — never scrolled or squeezed away; the instruction palette scrolls **vertically** with the legend pinned below it.

---

## 3. Demos (all 11 verified to tick cleanly)

| Demo | Demonstrates | Verified behavior |
|---|---|---|
| `1+1`, `2x3`, `2x(3+4)` | Combinational arithmetic | Outs 2, 6, 14 |
| `string` | String literal print | `"HELLO"` |
| `list` | List literal print | `[1, 2, 3]` |
| `counter` | State: read→add→write loop | x increments 1/tick; display lags write by 1 tick |
| `keymove` | Keys + arithmetic branching | RIGHT held 4 ticks → x=4; LEFT×2 → x=2 |
| `bounce` | Conditional write (gt + if) | Trace 1,2,3,4,5,6,0,1,2 — resets after exceeding 5 |
| `ram` | Addressable memory: load→add→store counter + typed cell | mem[0] = 1,2,3,…; mem[3] = `"RAM"` after tick 1; display lags 1 tick (§10) |
| `move` | 2-axis key control + XY node | UP decrements y, DOWN increments y (canvas coordinates); XY pad dot renders at clamped %-position |
| `while` | Program control flow: labels + jump/jumpif (§12) | `while (x<5) x++`: pc cycles START↔BODY, exits forward to END, then halts; x = 5 |

---

## 4. Verified Functionality (this baseline)

`scripts/smoke.ts` — **46/46 checks pass** (`bun scripts/smoke.ts`):
1. All 9 demos tick without errors via `Runtime.tick()`.
2. Operator semantics: int/number promotion, exact-vs-float division, string/list concat, numeric-only comparison, divide-by-zero.
3. `if` mux semantics incl. non-numeric condition fallback.
4. Error paths: cycle detection (aborts), missing-input reporting, print-without-input.
5. Runtime: 5-tick counter state, reset, bounce trace, key-held accumulation, XY follow with the documented 1-tick readout lag, `codeToKeyName` mapping.
6. Snapshot semantics: same-tick read sees the pre-write value; writes commit post-evaluation.

Browser E2E (agent-browser, dev server):
- Page loads with all 34 interactive controls; no page errors; console clean (only React dev-tools/HMR messages).
- `1+1` demo + RUN → OUTPUT strip shows `2`.
- `counter` demo + LOOP → STAGE `STATE x` increments each tick; `DISPLAY x` lags one tick.
- `move` demo + LOOP + synthetic key events → state reaches (44, 8); XY pad dot at `left 94 % / top 58 %` — vertical axis correctly follows canvas coordinates (+y down), confirming commit `97b3ca3` fixed the axis inversion.

Checks (see §6 for commands and full results):
- ESLint: **pass**, zero findings (config disables most rules — weak signal).
- `tsc --noEmit`: **0 errors in `src/`**; 1 pre-existing error in `skills/image-edit/` (platform tooling, outside the app, not fixed here per the no-code-change constraint).
- `next build`: **pass** — compiled 6.8 s, 3/3 static pages, `.next/standalone/server.js` produced.

---

## 5. Architectural Limitations for a Turing-Complete Virtual Computer

The machine is a **clocked combinational circuit with named registers**. What it does have going for it: persistent state across ticks, conditionals, unbounded-ish integers, and iteration via the tick loop.

**Theoretical status.** With `read`/`write`/`add`/`multiply`/`eq`/`gt`/`if` plus the tick loop, a Minsky 2-counter machine *can* in principle be encoded: keep `pc` in a variable, one-hot-gate every instruction with `eq(pc, k) × operand` products, select register next-values through `if` chains. Every write happens every tick; selection is arithmetic. Graph size grows linearly in program length. So the core is *in principle* universal — subject to the practical blockers below. **(2026-11-29 → §12: labels + jumps now provide this program counter natively; the hand-drawn one-hot encoding is no longer needed to express sequential programs.)**

1. **No addressable memory (the biggest gap).** ~~`read`/`write` bind a *static name* chosen at edit time.~~ **RESOLVED 2026-11-29 → §10:** `load`/`store` nodes with runtime-computed addresses now back a RAM map in the `Runtime`. (Original text: `read`/`write` bind a *static name* chosen at edit time, so memory cannot be indexed at runtime.)
2. **Integer ceiling.** `int` is a JS double: exact only to 2^53; `Math.round` on add/multiply silently loses precision beyond that. Strict Turing completeness needs unbounded counters; practically, define bounded-word semantics (like a real CPU) or accept the ceiling explicitly.
3. **No halt.** **PARTIALLY RESOLVED 2026-11-29 → §12:** flow programs (with labels) now halt — a region that ends without jumping sets pc = null and further ticks become no-ops; the LOOP clock itself keeps counting, and an explicit `HALT` node / clock-stop remains future work. (Original: the LOOP runs forever; there is no `HALT` node and no way for the program to signal completion or stop the clock.)
4. **First error kills the tick.** Any type mismatch anywhere aborts the whole evaluation, and the missing-input sweep errors on every disconnected node each tick. A universal machine deliberately computes dead branches (one-hot dispatch) — the error model must tolerate partial/dead subgraphs (isolate errors per node instead of global abort).
5. **No iteration or feedback within a tick** (by design — cycles are rejected). Fine for a clocked machine, but it means every loop must be expressed across ticks through state; there is no bounded `repeat N` construct. **UPDATED 2026-11-29 → §12:** loops across ticks are now first-class (labels + backward jumps, see the `while` demo); intra-tick cycles remain rejected by design (backward jumps are *values* — label-name strings — so the graph stays a DAG), and a bounded `repeat N` construct is still absent.
6. **No abstraction mechanism.** No subgraphs/"chips", no functions, no macros, no copy-paste. A hand-drawn one-hot 2-counter machine of meaningful size is impractical to build or read in the current SVG editor (also: no save/load — programs are lost on reload; nothing persists to the unused Prisma DB).
7. **Weak ISA for a computer.** ~~Missing: subtract (exists only via −1 literals),~~ modulo/remainder, floor, boolean AND/OR/NOT, bitwise ops, string comparison, and *any* list indexing operation (`nth`, `head`, `length`) — lists can only be concatenated, so they cannot serve as memory or tape. (Subtract was delivered in §13.)
8. **Single-slot outputs.** One `xy` slot and name-colliding `display`s — last writer wins per tick (multiple `xy` nodes overwrite each other).

Practical/engineering issues that also affect any larger build:

| # | Issue | Where | Effect |
|---|---|---|---|
| L1 | **LOOP/RUN capture a stale `prog` closure** | `Machine.tsx` `startLoop`/`run` | Editing the graph while LOOP is running keeps evaluating the old program until the loop is stopped/restarted |
| L2 | 1-tick display lag of reads-of-writes | by design | Surprising semantics; should be documented in-app or made immediate |
| L3 | `evaluate()` mixes pure evaluation with UI helpers (`dia`, `COLOR`, `port`, `path`, `poly`, `star`, `diamond`) | `evaluator.ts` | Refactoring risk; the core is not isolated for unit testing or headless embedding |
| L4 | `next.config.ts` `ignoreBuildErrors: true` | build | Type regressions do not fail the build; `tsc` must run separately |
| L5 | ESLint with most rules disabled | `eslint.config.mjs` | Lint passes ≠ lint quality |
| L6 | Stage panels render mutable non-React state (`rt.current.*`) relying on `setStageTick` | `Machine.tsx` | Fragile re-render coupling; works today |
| L7 | `Runtime.start/stop/isRunning` unused by UI (UI rolls its own interval) | `runtime.ts` vs `Machine.tsx` | Two loop mechanisms, one dead |
| L8 | `list` node comment says "pass-through" but it swallows input (marks done, never re-enqueues) | `evaluator.ts` | Misleading; lists cannot relay values mid-graph |
| L9 | Dead code: `inP` stub + `void inP` | `evaluator.ts` | Confusion |
| L10 | `uid()` module-global counter grows forever; demo load remaps ids | `evaluator.ts` | Harmless locally; matters if serialization is added |
| L11 | No persistence: no save/load/localStorage/DB use | whole app | Programs lost on reload |
| L12 | Error strings double as UI copy (em-dashes, inconsistent spacing: `WRITE- no input`) | `evaluator.ts` | Cosmetic |

---

## 6. Reproducible Baseline — How to Re-Verify

All commands run from the repo root (`/home/z/my-project`):

```bash
bun install                                  # deps already vendored in node_modules

bun run lint                                 # ESLint          → PASS (0 findings)
bunx tsc --noEmit                            # TS check        → 1 error in skills/image-edit/ (platform, pre-existing); src/ CLEAN
bun run build                                # prod build      → PASS, produces .next/standalone/server.js
bun scripts/smoke.ts                         # behavior        → 46/46 PASS
bun run dev                                  # then open http://localhost:3000
```

`scripts/smoke.ts` is a read-only harness (imports the app modules, asserts the semantics documented above, exits non-zero on failure). Recorded results on this baseline commit:

```
[1] Demos ………… 9/9 tick cleanly via Runtime.tick()
[2] Operators … 12 checks PASS (typing, division, concat, comparison)
[3] IF mux …… 3/3 PASS
[4] Errors ……… 4/4 PASS (cycle, missing input, print w/o input)
[5] Runtime … 13/13 PASS (ticks, reset, bounce trace, keys, XY lag)
[6] Ordering … 2/2 PASS (snapshot write-then-read semantics)
[7] Lists …… 1/1 PASS
TOTAL: 46 passed, 0 failed
```

---

## 7. Recommended Implementation Sequence

Ordered to keep every step verifiable against the smoke harness, and to reach a *demonstrably* Turing-complete machine before investing in scale.

**Phase 0 — Freeze the baseline (no semantics changes).**
1. Adopt `scripts/smoke.ts` + `tsc --noEmit` as the mandatory pre-change check (wire into CI or a `check` script).
2. Fix L1 (stale `prog` closure in `startLoop`) — a small, well-understood correctness fix.
3. Decide the error policy before building on it (see Phase 1).

**Phase 1 — Error model and ISA completion (pure evaluator, no UI change).**
1. Per-node error isolation: record errors, continue evaluating siblings; only the erroneous subgraph goes dark. (Needed before any universal machine, which computes dead branches.)
2. Add operators: `sub`, `mod`, `floor` (or `abs/min/max`), boolean `and/or/not` (as 0/1 arithmetic). Each ships with smoke tests.
3. Decide word semantics: either document 2^53 bounded integers as the machine's word (like a real CPU) or scope bignums. Write the decision into this document.

**Phase 2 — Addressable memory (the single biggest leap).** ✅ COMPLETED 2026-11-29 — see §10 for the record.
1. ~~Add `load` / `store` nodes whose *name is an input* (address as a value)~~ Done: a RAM map in `Runtime`, seeded per tick like `read`/`write`, committed per tick; memory size is dynamic, not edit-time-bound.
2. ~~Extend the smoke harness with an indexed-memory program~~ Done: `ram` demo + smoke section [8] (create/read/update/preserve/reset/lag/invalid-address/typing/space-separation/last-store-wins).

**Phase 3 — Sequential control.** — **mostly delivered 2026-11-29 → §12** (labels / `jump` / `jumpif` + implicit halt; the STAGE shows the current location).
1. ~~`HALT` node: sets a flag in `Runtime`; the LOOP stops and the stage shows a terminated state.~~ Delivered implicitly: a region that ends without jumping halts the program (pc = null, ticks become no-ops, STAGE shows `HALTED`); an explicit `HALT` node / clock-stop remains optional future polish.
2. ~~Document/support the program-counter pattern (one-hot dispatch with `eq`/`multiply`/`if`) as the interim "CPU core" recipe~~ **Superseded by §12:** the program counter is first-class (`label` + `jump`/`jumpif`). The **2-counter Minsky machine** capstone proof — **delivered 2026-11-30 → §13** (compiler + five executable demos).

**Phase 4 — Scale and structure (UI).**
1. Program save/load (Program JSON export/import; optionally the already-scaffolded Prisma/SQLite as a program store — schema exists, unused).
2. Copy/paste, multi-select, and subgraph encapsulation ("chip" nodes wrapping a `Program`) — required before anyone can hand-build a real CPU emulator on this canvas.
3. Split `evaluator.ts` UI helpers into `ui.ts` (L3) so the pure core can be embedded headlessly.

**Phase 5 — The virtual computer proper.**
1. With RAM + PC + halt + arithmetic: build a small instruction-set "Shape CPU" demo (fetch from memory, decode via one-hot/equality, execute via existing ops) — a stored-program computer, self-modifying code included for free once memory is writable.
2. Capstone TC proof: run a known-universal construction in the machine itself (rule-110 automaton or a Brainfuck interpreter built from chips).

**Milestone acceptance criteria:** Phase 3's Minsky demo passing in `scripts/smoke.ts` = "Turing-complete in principle, demonstrated" — **delivered 2026-11-30 (§13, smoke [11])**; Phase 5's stored-program CPU = "virtual computer, delivered" (still future).

---

## 8. Open Questions (decisions for the owner)

1. Integer semantics: bounded 2^53 words (recommended, honest, CPU-like) vs. bignum requirement?
2. Should a tick advance while errors exist (current: error aborts whole tick; Phase 1 changes this), and should the UI distinguish "dead subgraph" from "broken program"?
3. Persistence target: file import/export only, or the scaffolded Prisma/SQLite store?
4. Is within-tick iteration ever wanted (relaxing the cycle ban into unit-delay feedback edges)? Current design is a clean synchronous machine; unit-delay edges would be an alternative route to memory/feedback.

---

## 9. Runtime Boundary Refactor (2026-11-28, same session)

Program execution is now fully separated from the editor UI. **No tick semantics changed** — §2's execution model, error model, snapshot semantics and timings are identical; `scripts/smoke.ts` still passes 46/46 with unchanged assertions.

### The boundary

```
Machine.tsx (editor UI, React)              runtime.ts (headless engine — no React/DOM imports)
  commands ──── load / step / start / pause / reset / setKey ───► Runtime
  observation ◄── subscribe() + getSnapshot() (useSyncExternalStore in useRuntime.ts)
```

`src/shape-computer/useRuntime.ts` is the only React-facing seam: it owns one `Runtime` per view, subscribes via `useSyncExternalStore`, and pauses the clock on unmount. `Machine.tsx` renders exclusively from the snapshot and never touches runtime internals. When the COMPUTER tab needs the machine, lift the hook into a provider instead of creating a second runtime (comment in `useRuntime.ts`).

### Runtime interface (`runtime.ts`)

| Call | Behavior |
|---|---|
| `load(prog)` | Install the program to execute. Silent (not part of the observable snapshot); **execution state is preserved** — a program swap is a live edit, not a reset |
| `step(): Result` | Execute exactly one tick of the loaded program; works in any status; returns the tick result |
| `start(ms = 200)` | Begin auto-ticking; idempotent (no second interval if already running) |
| `pause()` | Stop auto-ticking; all execution state preserved |
| `reset()` | Clear vars/displays/keys/xy/tickCount/last. **An active clock keeps running** (preserves RESET-during-LOOP); status returns to `idle` when the clock is stopped |
| `setKey(name, on)` | Key input; no-ops (no notification) when unchanged |
| `subscribe(fn) → unsub` | Observer notifications after step/setKey/start/pause/reset (snapshot already fresh) |
| `getSnapshot(): RuntimeSnapshot` | Cached immutable view `{status, tickCount, vars, displays, keys, xy, last}`; **referentially stable between mutations** (useSyncExternalStore contract, tested) |
| `readVar(name)` / `isKey(name)` | Read-only convenience accessors (headless use/tests) |

Snapshot `last` = the most recent tick's `Result`; Machine mirrors it into presentation state each tick while `status === "running"` (LOOP applies instantly, RUN animates — both preserved).

### Resolved baseline issues

| # | Issue | Resolution |
|---|---|---|
| L1 | LOOP/RUN captured a stale `prog` closure | The runtime owns the program (`load` via effect on every edit); edits while LOOP runs apply on the next tick — verified in browser (adding a disconnected ADD during LOOP surfaces its error within one tick) |
| L6 | Stage panels read mutable `rt.current.*` + `setStageTick` re-render hack | Removed; UI observes `useSyncExternalStore` snapshots |
| L7 | Dead `Runtime.start(prog, ms, onTick)` / two loop mechanisms | One mechanism: the runtime's clock; the UI only commands it |

### Verification

```bash
bun scripts/smoke.ts            # 46/46 — semantics unchanged (call sites use load()+step())
bun scripts/runtime-tests.ts    # 53/53 — NEW: interface, snapshot contract, clock, reset, keys, load, outputs
bun run lint                    # PASS (fixes react-hooks/refs: useRuntime uses useState lazy init, not a ref)
bunx tsc --noEmit               # src/ CLEAN (only pre-existing skills/image-edit platform error)
bun run build                   # PASS
```

Browser E2E (dev server, agent-browser): `1+1`+RUN → `2`; counter+LOOP → STATE advances, DISPLAY lags one tick, footer `tick #N`; **RESET during LOOP keeps the clock running on cleared state**; STOP freezes with state preserved; **switching to the COMPUTER tab while LOOP runs keeps ticking** (execution is independent of the visible editor); move+synthetic keys → KEYS panel, y increments, XY dot at clamped pad position, keyup clears; RUN on a broken graph replays the animation and surfaces the error; no page errors. (Note: real Playwright keydowns do not reach this headless page — synthetic `window.dispatchEvent(KeyboardEvent)` is used, same as the §4 baseline run.)

---

## 10. Addressable Memory (2026-11-29)

Implemented Phase 2 as specced: `load`/`store` nodes whose **address is an input** (a value, computable mid-graph), backed by a RAM map in the `Runtime`. Named variables (`read`/`write`) are unchanged and remain a separate space. No existing tick semantics changed — `scripts/smoke.ts` sections [1]–[7] pass with unchanged assertions.

### The model

```
UI ── load/step/… ──► Runtime
                      mem: Map<address, Value>            persists across ticks, cleared by reset
                      step():
                        evaluate(inject(prog), copy of mem)   ← loads see the tick-start snapshot
                        commit r.stores into mem AFTER the tick (same as writes)
```

`evaluate(p, mem = new Map())` stays pure — memory is an explicit read-only view (`Mem = ReadonlyMap<number, Value>`), so headless callers can pass their own map.

| Rule | Behavior |
|---|---|
| Valid address | Any numeric value that is a **non-negative integer** (`int`, or an integer-valued `number`: 2.0 is address 2) |
| Uninitialized cell | `load` returns `int 0`, **no error** — mirrors `read` of an unknown variable |
| Invalid address (negative / fractional / string / list) | Runtime error → tick aborts, that store does not commit — the same policy as TYPE MISMATCH / DIVIDE BY ZERO |
| Same-tick store + load of one address | Load sees the **old** value: stores commit after evaluation (the documented 1-tick lag, identical to `write`/`read`) |
| Two stores to one address in a tick | The last one in the tick wins (deterministic BFS order) |
| Value types | Any `Value` (int, number, string, list) stores and round-trips — items/identity intact |
| Name space | Addresses and variable names are independent: `write name:"0"` and `store addr 0` do not collide |
| Missing inputs | Post-tick sweep reports `LOAD - waiting for 1 input (address)` / `STORE - waiting for N inputs`, like every other node |

### Interface, visuals, demo

- `Runtime` grows `readMem(addr)` (default `int 0`); the snapshot grows `mem: Record<string, Value>` (decimal-address keys).
- ISA: `load` (A = address in, value out) and `store` (A = address top, B = value bottom — the `xy` two-input convention; store is a sink). See the §2 table rows.
- Visual language is unchanged: LOAD renders as a display-family rect (teal `#2dd4bf`, left-in → right-out flow); STORE as an xy-family square (indigo `#6366f1`); both joined the palette (`▤ LOAD`, `▥ STORE`), the color legend, and the STAGE panel — which gains a **MEMORY** section (`[addr] value` rows, sorted, typed colors) next to STATE.
- New demo `ram`: a counter driven entirely through memory (`load mem[0] → +1 → store mem[0]`) plus a typed cell (`mem[3] := "RAM"`). Verified trace: mem[0] = 1,2,3,…; mem[3] = `"RAM"` after tick 1; display lags one tick.
- `Computer.tsx`: "addressable memory (load / store)" removed from the PLANNED list (implemented).

### Verification

```bash
bun scripts/smoke.ts            # 81/81 — [1]–[7] unchanged (46), NEW [8] memory section (35)
bun scripts/runtime-tests.ts    # 57/57 — + readMem surface, store lands in the snapshot, reset clears memory
bun run lint                    # PASS
bunx tsc --noEmit               # src/ CLEAN (only the pre-existing skills/image-edit platform error)
bun run build                   # PASS
```

Browser E2E (dev server, agent-browser): palette shows LOAD/STORE; `ram` + LOOP → STAGE **MEMORY** `[0] n` / `[3] "RAM"` updates every tick, DISPLAY `m0` lags one tick, OUTPUT strip clean; STOP freezes with memory preserved; **RESET clears memory**; switching to the COMPUTER tab mid-LOOP keeps both the clock and memory running (mem[0] kept counting across the switch); console clean, no page errors.

---

## 11. Conditional Branching (2026-11-29)

Branching already existed as the `if` dataflow multiplexer driven by `lt`/`gt`/`eq`. This change completes the comparison set and **defines invalid-condition behavior**; the tick model, mux strictness (in+A+B all required), and truthiness are unchanged.

### What changed

| Piece | Before | After |
|---|---|---|
| Inequality | missing (`neq` did not exist) | `neq` operator: numeric-only, yields `int 0/1`, exactly like `eq` |
| `if` truthiness | nonzero numeric → A, `0` → B | **unchanged** (preserved) |
| `if` non-numeric condition | silently fell to B | `ERROR: IF - invalid condition (need number)` — runtime error, tick aborts (partial results still commit, same policy as TYPE MISMATCH / invalid address) |
| Missing `if` inputs | `IF - waiting for N inputs` sweep error | unchanged |

The invalid-condition change is the one deliberate behavior change (mandated by "define clear behavior for invalid conditions"): a string/list condition is now an explicit error instead of a silent fall-to-B indistinguishable from `cond=0`. No demo relied on the old fallback; the single smoke check asserting it was updated to assert the error.

### Semantics (verified by smoke [9])

- Conditions are ordinary **runtime values**: constants, computed comparisons, `read` variables, `load`ed memory cells, or `key` inputs. Truthiness = nonzero numeric.
- Branching follows the tick model: the condition reads the tick-start snapshot, so a branch on a variable written this tick lags one tick (verified: the LOW→HIGH label flips one tick after `x` crosses the threshold).
- Nested conditions compose: an `if` output feeds another `if`'s A/B (verified 2-level mux B0 → A1 → A2 across ticks), and comparisons chain as conditions (`neq(eq(x,2), 0)`).
- `bounce` (`gt` + conditional write) remains the canonical demo, unchanged.

### UI

- Palette gains `△ NEQ` (the operator node renders `≠`); `PalEntry.op` now uses `Node["op"]` — its previously hardcoded union had drifted from the `Operator` type (caught by `tsc`).

### Verification

```bash
bun scripts/smoke.ts            # 106/106 — [2] +neq (4), [3] IF updated (8), NEW [9] branching (16)
bun scripts/runtime-tests.ts    # 57/57 (unchanged — no runtime API change)
bun run lint                    # PASS
bunx tsc --noEmit               # src/ CLEAN (only the pre-existing skills/image-edit platform error)
bun run build                   # PASS
```

Browser E2E (dev server, agent-browser): palette shows `△ NEQ`; double-click adds an operator node rendering `≠`; `bounce` + RUN → first tick x=1 with DISPLAY lagging at 0; `bounce` + LOOP → at tick 17 the STAGE shows x=3, exactly the trace predicted by the `x > 5` branch reset (x wrapped 6→0 twice — without the conditional it would read 17); console clean, no page errors. (Notes: palette buttons add nodes on double-click; the RUN button disables during its event-replay animation.)

---

## 12. Program Control Flow (2026-11-29)

Implemented Phase 3's intent as first-class instructions: **`label` nodes name execution locations, `jump`/`jumpif` nodes steer a per-tick program counter, and each tick executes only the active label's region.** Programs without labels evaluate byte-for-byte as before — all 106 pre-existing smoke checks pass with unchanged assertions.

### The model

```
Runtime.pc: string | null       current location (a label name); null = halted / no control flow
tick: evaluate(prog, mem, pc)
        active region = the pc label's region (see below)
        jumps fired  → r.pc = the last validated target (Runtime applies it after the tick)
        no jump on a clean tick → pc = null = HALTED (further ticks are no-ops)
```

- **Entry point** = the *first* `label` node in the program (the UI badges it "entry"; the palette auto-numbers duplicate names). `reset()` re-arms from the entry. `load()` keeps the pc while its label still exists — live edits do not restart the program — and otherwise re-arms; a pc change is observable state, so only then does load notify.
- **Region activation**: the active set is everything reachable from the pc label through wires that carry flow, plus (backward fixpoint) every node feeding an active node, so the region has all its data. **Jump target wires** (`jump.A`, `jumpif.A/B`) only *name* a destination — they never activate (a jumpif must not re-fire inside the region it jumps to). Labels always seed their name string, so a pulled label delivers its target without activating its own region.
- **Backward jumps are values, not edges**: a target is a string — usually a label node's output, but any string works (string constants, memory cells, computed targets: verified with a target loaded from RAM). The graph stays a DAG; intra-tick cycles remain forbidden; loops live across ticks. One tick = one pass through a region, so stepping still advances the program one region per tick.

### New nodes

| Kind | Ports | Behavior |
|---|---|---|
| `label` | out | Names a location; emits its name string; renamable in the editor; duplicate names are a structural error (`ERROR: LABEL - duplicate name "X"`, aborts before evaluation) |
| `jump` | in (activation), A (target) | Unconditional: any value on `in` triggers it; the target must be a string naming an existing label |
| `jumpif` | in (cond), A (true target), B (false target, optional) | Conditional with `if`'s exact condition semantics (§11: nonzero numeric = true, non-numeric → error). Absent `B` on a false condition falls off the program = halt |

### Policy (all verified by smoke [10] / runtime-tests [10])

| Rule | Behavior |
|---|---|
| Valid target | A string naming an existing label; validated when the jump fires |
| Invalid target (non-string, unknown name) | `ERROR: JUMP/JUMPIF - invalid target (need label name string)` / `unknown target "X"` — tick aborts, **the invalid jump never sets pc**; partial commits before the abort still land (same as every runtime error) |
| Multiple jumps in one tick | The last to fire wins (deterministic BFS order) |
| No jump on a clean tick | **Halt**: pc = null; further ticks are no-ops (empty result, clock keeps counting, state frozen) |
| No jump on an erroring tick | The pc is kept — the region retries next tick, like legacy programs that error every tick |
| Skipped regions | Silent: inactive nodes neither fire nor produce missing-input sweep errors; the same region jumped *to* surfaces its wiring errors normally |
| pc not found in the program (live structural edit) | The tick executes nothing (freeze — never a mid-state restart) |
| Halted steps | Empty `Result`, tickCount advances, RESET re-arms from the entry |

### UI

- Palette: `⚑ LABEL`, `↪ JUMP`, `⇄ JUMPIF`; label = gold rect showing the name (first label badged "entry"), jump = rose rect, jumpif = pink diamond (`JIF`) with the `if` port layout minus the output; all three joined the color legend.
- STAGE gains a **LOCATION** section: `PC <label>` or `HALTED` (rendered only for programs with labels).
- Taken jumps flash during the RUN animation replay (a `jump` event joins the `Ev` stream).

### New demo: `while`

`while (x < 5) x++` as three regions — START (test: `lt` → `jumpif` → BODY/END), BODY (increment → `write` → **backward `jump` to START**), END (display) — then the program halts. Verified: pc trace `BODY, START, BODY, …, BODY, START, END, ∅` (12 ticks), x = 5, display 5.

### Verification

```bash
bun scripts/smoke.ts            # 146/146 — [1]–[9] unchanged (106), NEW [10] control flow (40)
bun scripts/runtime-tests.ts    # 67/67 — + pc surface, halted no-op, reset re-arm, live-edit pc preservation
bun run lint                    # PASS
bunx tsc --noEmit               # src/ CLEAN (only the pre-existing skills/image-edit platform error)
bun run build                   # PASS
```

Browser E2E (dev server, agent-browser): palette shows LABEL/JUMP/JUMPIF; the `while` demo renders three labels with exactly one "entry" badge; LOOP → mid-run tick 6 shows STATE x=3 / LOCATION PC=START (the exact predicted trace); after tick 12 the program terminates — LOCATION reads HALTED, x frozen at 5, DISPLAY x=5, clock still counting (tick 45) — and STOP + RESET re-arms (PC=START, state cleared), with the program restarting when LOOP resumes; no page errors, console clean.

---

## 13. Turing Completeness: the 2-Counter Minsky Machine (2026-11-30)

The capstone named in §7 Phase 3. The machine now **runs two-counter Minsky programs, and the construction is general**: `src/shape-computer/minsky.ts` compiles any Minsky program into label regions (§12) — one instruction per tick, counters as plain variables.

### What was added

| Piece | Detail |
|---|---|
| `sub` operator | Numeric-only, same typing as `add` (int/int → int, promotion to `number`) — the DECJZ decrement. Closes the §5.7 gap; the −1-literal + `multiply` trick is retired. Palette `□ SUB`, node label `−` |
| `compileMinsky` | `INC r` / `DECJZ r` / `GOTO` / `HALT` (+ `set` as initialization sugar, not a primitive) → regions. Static validation: duplicate labels, unknown jump targets, undeclared registers, negative constants all throw **before any runtime state exists** |
| 5 executable demos | `countdown`, `countup`, `double`, `halve`, `multiply` — in the UI demo bar (and smoke [1]) |

### The DECJZ region — the whole primitive in one tick

```
label L ─anchor─► read r ─┬─► eq(r,0) ──► jumpif ── A: Lzero   (r = 0 → jump, r untouched)
                           │                      └─ B: Lpos    (r > 0 → jump, r decremented)
                           ├─► gt(r,0) ──► if.in
                           ├─► sub(r,1) ──► if.A
                           └──────────────► if.B   write r ◄── if   (r>0 ? r−1 : r)
```

Increment is `read r → add(r,1) → write r` + `jump`; HALT is a region with no jump. Target wires only name destinations (§12), so the graph stays a DAG and loops live across ticks.

### The completeness argument, stated honestly

1. **Every 2-counter primitive is implemented and verified** (smoke [11]): increment (`add`), decrement-if-positive (`sub`+`gt`+`if`), zero-test-and-branch (`eq`+`jumpif`, the exact §11 condition semantics), forward/backward/arbitrary jumps (`jump`, target wires as values), termination (halt + no-op ticks). `countup`/`double`/`halve` run on exactly the two counters A and B.
2. **The construction is general**: `compileMinsky` accepts any program over those primitives. The 16-bit-boundary program, the ghost-target program and the multiply variants in [11] were written as Minsky source after the compiler existed — the translation is not hand-tuned per demo.
3. **Minsky's theorem**: two-counter machines with exactly these primitives are universal (Minsky 1961, *Recursive Unsolvability of Post's Problem of "Tag"*; 1967, *Computation: Finite and Infinite Machines*). Therefore the POLIAC is computationally universal.

**The claim and its limit.** Counters are IEEE-754 doubles: exact integers to 2^53, and **the VM design imposes no cap** — no clamping, masking or word size anywhere (verified: a counter holds 2^50 exactly; `add`/`sub` at 2^50 are exact; an INC loop drives a counter to 70000, past the 16-bit boundary, and the same loop runs at any magnitude). The honest claim is therefore **Turing complete in the bounded-word sense** — universal modulo the host platform's integer ceiling (§5.2), like a real CPU; *not* unbounded-register complete. True unbounded TC would need bignum counters (lists as tapes), which the ISA does not provide. The 4-register `multiply` demo does not weaken the 2-counter claim: any k-counter Minsky machine compiles into a 2-counter one by the standard product-of-primes encoding (Minsky 1967) — cited rather than executed, because unary counters make the encoded program exponentially slower per operation (a doubling costs O(counter) ticks — 21 ticks to double 6; 6×7 = 42 takes 235 ticks).

### Invalid targets and termination (Minsky-level, all in smoke [11])

- A corrupted pos-target (`"GHOST"`) errors every tick; the pc is never set to a bogus location (stays LOOP), and the failed jumps leave the counter untouched — invalid targets cannot corrupt a running machine. The compiler additionally rejects bad targets statically.
- Terminated programs: halted ticks are no-ops, counters frozen, the halt region's displays survive; RESET re-arms from the entry and the program runs again.

### Verification

```bash
bun scripts/smoke.ts            # 179/179 — [1] +5 Minsky demos (16 demos); NEW [11] (28 checks):
                                 #   sub semantics, 2^50 exactness, 16-bit boundary crossing,
                                 #   countdown/countup/double/halve/multiply (+ zero-operand variants),
                                 #   termination/reset, ghost-target immunity, compiler validation
bun scripts/runtime-tests.ts    # 67/67 (no runtime API change)
bun run lint                    # PASS
bunx tsc --noEmit               # src/ CLEAN (only the pre-existing skills/image-edit platform error)
bun run build                   # PASS
```

Browser E2E (dev server, agent-browser): palette shows `□ SUB`; the demo bar gains `countdown/countup/double/halve/multiply`; `double` + LOOP → terminates at tick 21 — LOCATION `HALTED`, STATE A=0 B=12, DISPLAY shows both final counters, clock keeps counting (tick 26); `countdown` + RESET + LOOP → `HALTED`, A=0, DISPLAY A=0; no page errors, console clean.

One deliberate contract change: `load()` now notifies observers when the pc changes (program swap / structural edit); plain live edits stay silent. Without it, the snapshot's pc could be stale between a demo load and its first tick.

---

## 14. Virtual Display Subsystem (2026-11-30)

A fixed-resolution screen behind a **VM-owned display interface**. Programs draw with `gfx` nodes; the evaluator validates the inputs and emits commands (`r.gfx`); the **Runtime rasterizes the command list into a 64×64 framebuffer after the tick**; the COMPUTER tab renders that buffer. Programs can never reach React components — the only path from a program to a pixel is the command list, and both ends of that path live in the VM (`evaluator` → `runtime`), not in the UI.

### The model

| Piece | Detail |
|---|---|
| Screen | `src/shape-computer/screen.ts` — 64×64 pixels, one palette index (0..15) per pixel, 0 = background. Pure data + math, no React/DOM, fully testable headlessly |
| Palette | Fixed 16 colors (PICO-8-inspired); default pen = 7 (near-white) |
| Font | 5×7 pixel font (A–Z, 0–9, punctuation), 6px advance, case-insensitive; unknown glyphs render blank but advance |
| Commands | `cls`, `pen`, `px`, `rect` (filled), `line` (Bresenham, all octants), `circle` (midpoint outline, 8-way symmetric), `text` |

### Semantics (all verified by smoke [12])

- **One node = one command.** A gfx node fires when all of its op's inputs arrive (a new `C` port joins A/B/in), validates them, and appends the command to `r.gfx`; the sweep reports `GFX <op> — waiting for N inputs` for under-wired nodes.
- **Pen, not per-command color.** Drawing commands carry no color — everything draws with the VM's current pen (a snapshot field). A `pen` command takes effect for commands emitted after it, even within the same tick.
- **Painter's algorithm.** Commands rasterize after the tick in emission (BFS) order; later commands overwrite earlier ones. The clear-then-redraw idiom: wire `cls.in` from an *early* seed (a read/constant) and feed drawing nodes from computed values, which fire later — both demos show the recipe.
- **Validate at emit, infallible at apply.** Non-integer coordinates, colors outside 0..15, or a non-string text input abort the tick (`ERROR: GFX …` — the standard policy); out-of-bounds geometry **clips** silently; w/h/r < 1 draws nothing; r = 0 is the center pixel.
- **Partial commits**: display commands already emitted when a tick errors still land (same policy as writes/stores).
- **State discipline**: the screen persists across `load` (live edits keep the picture) and clears on `reset` (with the pen). The snapshot publishes a **fresh 4KB copy per notification**, so subscribers can never mutate the live framebuffer through the snapshot.

### The COMPUTER tab goes live

`useRuntime` became a provider: `RuntimeProvider` sits above both views, so the PROGRAM editor and the COMPUTER console attach to the **same** machine — a running LOOP keeps ticking through tab switches. The console renders live STATUS (machine/tick/location/pen with a color swatch), the **SCREEN** (`ScreenCanvas` — a pure canvas renderer over the snapshot framebuffer, imports nothing from the editor), and SUBSYSTEM readouts (CPU location, memory cells, held keys, last output).

### Demos + verification

`hello` (a static showcase of every command, pens sequenced) and `bouncy` (cls + a pen-colored 3×3 ball bouncing off the screen edges, redrawn every tick) join the demo bar.

```bash
bun scripts/smoke.ts           # 221/221 — [1] +2 demos; NEW [12] (~40 checks): emission per op,
                                 #   validation + sweep, rasterization (px/rect/line/circle/text,
                                 #   clip, painter order, pen sequencing, font), runtime commit /
                                 #   reset / load-persistence, partial commits, snapshot copy
bun scripts/runtime-tests.ts   # 67/67 (no runtime API change)
bun run lint / tsc / build     # PASS / src clean / PASS
```

Browser E2E (dev server, agent-browser): the palette shows CLS/PEN/PX/RECT/LINE/CIRC/TEXT; `hello` + RUN → the COMPUTER tab's canvas reads back rect(10,26)=#29ADFF (pen 12), text(4,4)=#FFF1E8 (7), px(4,8)=#FF004D (8), circle(41,38)=#00E436 (11), line(6,12)=#FFEC27 (10) via `getImageData`, TICK 1; `bouncy` + LOOP → **with the PROGRAM tab hidden**, the ball advances on the console's screen ((7,7) at tick 7 → (15,15) at tick 15, MACHINE RUNNING) — the display renders independently of the program editor; STOP halts the clock; no page errors, console clean.

---

## 15. Virtual Input Subsystem (2026-11-30)

A keyboard and a mouse behind a **VM-owned input interface**, symmetric to §14's display: programs read the machine's input hardware through injected source nodes (`key` / `keyev` / `mouse`), exactly the way they read variables and memory. The old path — `Machine.tsx` listening on window and pushing arrows/space into the Runtime from *any* tab — is gone: input capture moved out of the editor entirely.

### The model

| Piece | Detail |
|---|---|
| Hardware | `src/shape-computer/input.ts` — `InputState`: level state (held keys, mouse x/y + `over`, held buttons 0/1/2) and bounded edge queues (32 key events, 32 clicks; overflow drops the oldest). Pure data, no React/DOM, fully testable headlessly |
| Key names | `codeToKeyName` moved here and grown from arrows+space to the full keyboard (A–Z, 0–9, F1–F12, ENTER/ESC/TAB…, modifiers LSHIFT/RCTRL…, punctuation, numpad). Historical names preserved — `LEFT/RIGHT/UP/DOWN/SPACE` still mean the arrows |
| Capture | `src/shape-computer/input-capture.ts` — `InputCapture`: the DOM boundary. Window keydown/keyup + blur; canvas mousemove/mousedown/mouseenter/mouseleave/contextmenu + window mouseup. `clientToScreen` maps canvas pixels → screen (0..63) coordinates, clamped. Gated by `setEnabled` — the tab focus switch |
| Runtime | Owns ONE `InputState` (output-state-like: persists across `load`, cleared by `reset`). New commands: `setMouse`/`setMouseOver`/`pressMouse`/`releaseMouse`/`releaseAllInputs`; `setKey` now routes through the hardware (a key change is level **and** event) |

### Semantics (all verified by smoke [13] + runtime-tests [11])

- **Level vs edge.** `key`/`mouse L/M/R` read *state* (is it held now); `keyev`/`mouse CLK` read *edges* (did it happen since the previous tick). Each executed tick **drains both queues at tick start** — events are consumed by ticks, never by reads; a tap that happens entirely between ticks still lands, and events arriving while the clock is paused accumulate into the next live tick. Halted ticks drain too (a machine cycle is a machine cycle).
- **One event per edge.** Browser key-repeat dedups in `InputState.pressKey`; press/release of an unheld/unpressed key is a no-op that notifies nobody.
- **Clicks are press edges** latched at the press position; releasing outside the canvas still clears the button (mouseup listens on window).
- **`keyev LAST`** yields the *name* of the most recent key pressed this tick (string, `""` when none) — the typing-friendly read, straight into `gfx text` for the `kbd` demo.
- **Tab focus is the gate.** The console enables its capture exactly while the COMPUTER tab is the active one (`ShapeComputer` passes `active` to every view; each view gates its own global listeners). Disabling or window blur **releases all holds** — held keys emit up events first, so event readers see a consistent stream — and no key typed on the PROGRAM tab (editor shortcuts included; modifier chords are ignored even on the console tab) can ever reach the machine. Input handling imports nothing from the editor; the editor's shortcuts now fire only while its tab is visible.
- **Snapshot discipline** (runtime-tests [11]): `keys`, `mouse {x, y, over, buttons}` and `inputTick {downs, lastKey, clicks}` (the edges the most recent tick consumed — null before the first tick) all publish with the same identity rules as everything else; mutating input through a snapshot is impossible.

### Demos + verification

`paint` (the mouse is a 1×1 brush — `rect` w/h = mouse `L`, so nothing draws until the button is held; no cls, the canvas accumulates) and `kbd` (clear+pen, then `text` of `keyev LAST` — the screen shows the last key pressed) join the demo bar.

```bash
bun scripts/smoke.ts           # 298/298 — NEW [13] (~77 checks): key naming, InputState level/edge/
                                 #   overflow/drain/releaseAll/reset, key + keyev + LAST + mouse node
                                 #   reads, paint/kbd demos (ink + pen verification), halted-tick drain,
                                 #   clientToScreen, InputCapture gating/blur/tab-switch/click-to-CLK
bun scripts/runtime-tests.ts   # 95/95 — NEW [11]: input command surface, snapshot identity, per-tick
                                 #   event drain contract, reset, tab-focus gating via InputCapture
bun run lint / tsc / build     # PASS / src clean / PASS
```

Browser E2E (dev server, agent-browser): the demo bar gains `paint`/`kbd`; `kbd` + LOOP + COMPUTER tab → synthetic keydown `KeyQ` → INPUT shows `Q`, the KEYEV readout shows `Q`, and the canvas draws the `Q` glyph at (4,28) in pen 12 (#29ADFF, read back via `getImageData`); mousemove over the canvas → MOUSE `32,32`, mousedown → `8,8 · BTN L`, window mouseup → BTN released; **switching to the PROGRAM tab releases the held key and typing X/Space there never reaches the machine** (INPUT stays `—`); switching back resumes capture (`Z` lands); `paint` + LOOP → hover draws nothing, press paints at (20,20), drag paints at (50,30), release stops (all read back as pen-11 pixels); no page errors, console clean. (Real CDP keypresses still do not reach this headless page — synthetic `window.dispatchEvent(KeyboardEvent/MouseEvent)` is used, same as the §4/§14 baseline runs.)

---

## 16. Top Bar + Palette Ergonomics (2026-12-01)

A pure layout fix, no semantics touched. The old top bar was ONE flex row holding title + spacer + **all 20 demo buttons + CLR/RESET/RUN/LOOP** — wider than any viewport, and since the shell clips (`overflow: hidden`), the trailing control buttons were simply cut off (LOOP was invisible on common screens). The instruction palette had grown to 40+ kinds with no vertical scroll, so its bottom (PRINT et al.) was equally unreachable.

### The layout

| Region | Detail |
|---|---|
| `.mc-demos` | The demo buttons, now in a **horizontally scrollable strip** (`overflow-x: auto`, nowrap, thin styled scrollbar). `flex: 1; min-width: 0` — it absorbs all the width the controls don't need. A plain wheel over it scrolls sideways (`deltaY → scrollLeft`, an additive nudge; nothing is hijacked — the strip has no vertical overflow) |
| `.mc-ctl` | **CLR / RESET / RUN / LOOP in a fixed cluster, separated from the demo strip by a divider** (`border-left`). `flex-shrink: 0` — never scrolled, never squeezed: the controls stay fully visible on any screen the bar itself fits on |
| `.mc-inst-scroll` | The palette (INSTRUCTIONS) list, **vertically scrollable**; header above and color legend below stay pinned (legend additionally capped at 45% of the sidebar so short screens keep the list usable) |
| Small screens | ≤640px: the machine title/meta hide (the tab strip already carries the brand) and buttons tighten — every remaining pixel goes to the demo strip + controls |

### Verification

Semantics untouched: smoke 298/298, runtime boundary 95/95, lint/tsc/`next build` all pass. Browser E2E (agent-browser, bounding-box checks): at **1280×720, 1024×768, 1024×600 and 800×600** all four control buttons are fully inside the viewport (e.g. LOOP's right edge = 1272/1016/1016/792 px) with zero page-level horizontal overflow; the demo strip scrolls (scrollWidth 1321 vs clientWidth 809 at 1280) — fully right reveals the last demo (`kbd`), back to 0 reveals the first — and a `WheelEvent(deltaY=120)` on it moves `scrollLeft` 0 → 120; the palette scrolls (957 vs 318 px) and reaching the bottom makes PRINT visible; `1+1` + RUN still outputs `2` (controls re-wired correctly); no page errors, console clean.

---

## 17. Virtual Filesystem (2026-12-01)

A virtual disk for the machine: **`src/shape-computer/fs.ts`** (pure, no React/DOM/host-fs) plus a `file` node family in the evaluator and a disk owned by the Runtime. It is fully isolated from the host computer's actual filesystem — the only I/O is plain in-memory data structures (no `node:fs`, no IndexedDB, no fetch); a page reload starts a fresh empty disk.

### Model

- The disk is a **directory tree**: the root is a directory, directories map names → children, and a **file is raw bytes (`Uint8Array`) + a text/binary flag** — binary-compatible by construction.
- **Paths** are `/`-separated and absolute from the root (leading `/` optional — there is no working directory); empty segments and `.` are skipped, `..` pops and **clamps at the root** (`/..` = `/`, POSIX-style). The empty path is the root itself. Names can be any string without `/`.
- **Data codecs**: a `write` takes a string (→ text file, UTF-8) or a list of ints 0..255 (→ binary file); a `read` returns exactly the value it was written as — the type round-trips. Anything else (int, number, list of strings, out-of-range bytes) is invalid data: `ERROR: FWRITE - data must be a string or a list of bytes (int 0..255)`.

### Discipline (same shape as memory, §10)

- **Reads (`fread`/`flist`/`fexists`) resolve against the tick-start disk** — a same-tick write is invisible to them, exactly like `load` vs `store`. The Runtime hands `evaluate()` the live root read-only.
- **Mutations (`fwrite`/`fdelete`/`frename`/`fmkdir`) are validated at eval time against a lazy private clone** that accumulates the tick's accepted ops (so `mkdir /a` + `write /a/f` in ONE tick works — later ops validate against the evolving state), and land in `r.fsops` for the Runtime to **replay on the live disk after the tick in acceptance order** — the commit discipline of writes/stores. Replaying is infallible by construction (the clone mirrors the live root); an internal invariant break surfaces as `ERROR: FS COMMIT - <code>` instead of corrupting silently.
- **Partial ticks land**: effects accepted before an error still commit (the documented writes/stores/gfx policy).
- Errors abort the tick and surface in `errs` like every other invalid input.

### Error catalog (predictable behavior for missing files and invalid operations)

| Situation | Error |
|---|---|
| read/list/delete/rename source missing | `ERROR: F{OP} - no such file "<path>"` / `no such directory` |
| file op hits a directory | `ERROR: F{OP} - "<path>" is a directory` |
| dir op (list/mkdir parent) hits a file | `ERROR: F{OP} - "<path>" is a file` |
| mkdir/rename destination exists | `ERROR: F{OP} - "<path>" already exists` |
| delete a non-empty directory | `ERROR: FDELETE - directory "<path>" not empty` |
| rename a directory into its own subtree | `ERROR: FRENAME - cannot move "<path>" into itself` |
| delete/rename the root, rename to the root | `ERROR: F{OP} - invalid path "<path>"` |
| path input not a string | `ERROR: F{OP} - path must be a string` |
| unwired input(s) | `ERROR: F{OP} - waiting for N input(s)` |
| **`fexists` on a missing path is NOT an error — it answers `0`** | (probe op; only a non-string path errors) |

Mutation semantics at a glance: `write` **auto-creates parent directories** (creating a file creates its path) but never overwrites a directory; `mkdir` is **strict** (every parent must exist, target must not — symmetric with write); `delete` removes files and **empty** directories only; `rename` moves files or whole directory subtrees, **never overwrites** and never creates the destination's parent (moving a directory UP out of its subtree is legal).

### Persistence (the disk is storage, not execution state)

The disk lives in the Runtime instance and **survives program execution, `load()` (program swaps) and `reset()`** — a reboot does not format the disk (RESET clears vars/memory/displays/keys/xy/screen/pc; the FILES panel is untouched). CLR (clear program) includes a reset, so it also keeps the disk. **`formatFs()` is the only wipe** (headless API); a page reload discards it (session-scoped). Files written by one program are visible to the next — the `vfs` demo relies on this and is idempotent across re-runs.

### UI

Seven palette entries (one `file` kind, op-selected, violet `#7c3aed`, "file card" shape — path A on the left, second arg B on top, result out on the right): **FREAD FWRITE FDEL FREN FMKDIR FLIST FEXISTS**. The STAGE panel gains a **FILES** section (path · `DIR` / `nB TXT` / `nB BIN`, sorted, capped at 14 rows) and the COMPUTER console a **DISK** subsystem row (files + dirs + total KB). The `vfs` demo walks the full lifecycle in four label regions — WRITE (text + binary file) → READ (next tick: print, displays, listing, missing-path probe) → REN → DEL, then halts with the empty `/docs` left on disk as the persistence showcase.

### Tests — `scripts/fs-tests.ts` (121 checks)

Pure fs.ts (path normalization incl. `..` clamping; write/auto-parent/overwrite; text + binary round-trips incl. UTF-8; exists/list; strict mkdir; delete file/empty-dir/root; rename incl. subtree moves and INTO_ITSELF; clone isolation; sorted walk; applyFsOp replay; codec validation) · VM surface through the Runtime (every op as a node program; the exact error catalog; same-tick snapshot discipline + partial effects; mkdir+write in one tick; unwired-input errors; byte-count and type round-trip outputs) · persistence (across ticks, `reset()`, `load()`, `formatFs()`, fresh Runtime) · the `vfs` demo end-to-end incl. idempotent re-run. Full battery after the change: smoke 299/299, runtime boundary 95/95, FS 121/121, lint/tsc/`next build` clean; browser E2E: FILES panel live, disk survives the UI RESET button, DISK row correct, no page errors.

---

## 18. Time hardware + continuous execution (2026-12-01)

A wall-clock interface for programs and a speed-driven, non-blocking execution clock — `Runtime` (runtime.ts) + a `time` node kind, no new modules.

### Time hardware — the `time` node

A source node (like `read`/`key`/`mouse`) seeded through `inject()`; names select the channel (case-insensitive):

| Channel | Type | Meaning |
|---|---|---|
| `TICKS` | int | ticks completed **before** this one — 0 on the first tick after reset |
| `MS` | int | wall-clock ms since power-on/reset (the epoch restarts at reset) |
| `SEC` | number | fractional seconds since the epoch — smooth for animation |
| `DT` | int | ms since the **previous executed tick** — 0 when there is none; frame-rate-independent movement under any speed |

Values stamp at **tick start** (the read/load between-ticks discipline): a `time` node read during tick N shows the world as of that tick's origin. Halted flow-program ticks are executed ticks — they update `DT`/`TICKS` too. Unknown channel → `int 0`, never an error (the lenient input-read philosophy, matching `mouse`). Without Runtime injection, pure `evaluate()` leaves time nodes silent and downstream consumers report waiting. The snapshot publishes the last tick's reads as `snap.time` (null before the first tick / after reset).

### The clock — rate-driven cycles with a safe budget

`start(rate)` / `pause()` / `resume()` / `setRate(rate)`; `step()` (single-step) is unchanged and works in any status. **rate = ms per tick** (timed mode: exactly one tick per cycle, default 200) or **rate 0 = MAX** (continuous):

- Cycles are **setTimeout-chained** (never a stacked interval): a slow cycle delays the next one; cycles can never overlap; `start()` while running is a no-op (one clock, ever).
- **MAX mode batches ticks under `WORK_BUDGET_MS = 8`** of synchronous work per cycle, then yields the event loop — long-running programs cannot block the host. A single tick is atomic, so the bound is budget + one tick; the cycle still yields after it. An unexpected throw inside a cycle pauses the clock loudly (console) instead of stalling it.
- **Notifications are coalesced to one publication per cycle** — MAX mode's ~10⁵ ticks/sec cannot hammer subscribers (React re-renders once per cycle, not per tick).
- `setRate` is live: while running, the pending cycle is rescheduled at the new cadence; while idle it sets the speed the next `start()` uses.
- `reset()` power-cycles the time hardware (epoch restarts) but, as before, **keeps an active clock running**; all execution control preserves state (pause keeps vars; RESET during LOOP continues on a cleared machine).

The UI: a speed segmented control (**×1 200ms · ×4 50ms · ×12 16ms · MAX**) next to LOOP (live while looping; RUN/STEP unaffected), a **CLOCK** section in the STAGE panel (`RATE`, `CYCLE n t · x ms / 8 ms` — the budget in action), a **RATE** row on the COMPUTER console, and the `chrono` demo (the four channels as live readouts — DT tracks the real cadence).

### Tests — `scripts/timer-tests.ts` (58 checks, timing-stable over 3 runs)

Time channels (TICKS sequence, MS/SEC/DT growth with real sleeps, types, epoch restart at reset, tick-start stamping, lenient unknown channel, pure-evaluate waiting, halted-tick advancement) · execution control (single-step, start/pause/resume, reset-while-running, no double clock, state preservation, step during a running clock) · speed (timed cadence bounds, live timed↔MAX switches, MAX throughput ≥100 ticks/200ms, one-tick-per-cycle in timed mode) · responsiveness (cycle work ≤ budget + slop; **notification coalescing** — ≤1 publication/cycle; **event-loop latency < 250ms for a host timer while a ~2500-node heavy program churns in MAX**; cycle batching stops within the budget) · the chrono demo end-to-end. Full battery after the change: smoke 300/300, runtime boundary 95/95 (the pre-existing clock tests pass unchanged on the new implementation), FS 121/121, lint/tsc/`next build` clean. Browser E2E: MAX mode sustained ~2000 ticks/cycle (≈128k ticks/sec) with **0ms page eval latency** — the UI thread never blocked; live speed switching, pause freeze, reset-while-looping (tick restart, clock keeps running), CLOCK/RATE readouts, no page errors.

---

## 19. The bouncy demo becomes the DVD logo (2026-12-01)

The old `bouncy` demo claimed to bounce off the screen edges but did not, in two ways: it walked the main diagonal only (x=y, dx=dy — a degenerate orbit that retraced one line forever), and its flip condition tested the box ORIGIN past 63 for a 3-wide box, so the box squished to a 2px, then 1px sliver at the right/bottom borders before turning around. The rewrite (`demos.ts`) is the classical DVD screensaver, built from the same ISA — no new nodes or semantics.

**Physics — projected-position wall checks.** The box is 4×4; its origin's legal range is 0..60 (edge, not origin, at the wall). Per axis, per tick: `px = x + dx` (the projected position), `hitL = px < 0`, `hitR = px > 60`, `dx' = hitL|hitR ? −dx : dx` (the flip chains are two `if` nodes over a `sub(0, dx)` negation), `x' = x + dx'`. Because the test sees the projection, the box touches each wall exactly (origin 0 or 60) and renders a full 4×4 (16 px of ink) every tick — never clipped, never squished. Initial velocity dx=2, dy=3 (coprime steps, 4 ≥ both) covers the whole screen and lands a corner every 60 ticks.

**Structure — a flow program (§12).** `INIT` (the entry, runs once after load/reset): writes dx/dy and jumps to `MAIN`. `MAIN` (every tick): the bounce physics, drawing, and a self-jump — a flow program halts when a clean tick takes no jump, so the region loops itself. Labels anchor to constants and reads, never to writes: a label's name string flows down its anchor wire, and a write consumes its `in` as the written value. RESET re-enters INIT and re-arms the velocity.

**The DVD corner.** A corner = both axes bouncing on the same tick: each axis's bounce is ORed (an `if`), the two are ANDed with `multiply`, and a corner toggles `c` 0↔1 (`eq` + `if`), which selects the pen color blue (12) ↔ green (11). The pen reads the **tick-start** `c` — an early BFS wave, so §14's painter order is always cls → pen → rect, deterministic rather than wave-order-fragile; a corner's new color therefore shows on the next frame (state exists at tick boundaries).

**Tests.** `scripts/smoke.ts` bouncy block rewritten (306 checks total): INIT tick (velocity armed, screen blank, pc=MAIN), 4×4 blue box at (2,3), 60-tick run — never clips (always 16 px), origin within [0,60]², all four walls touched exactly, tick 61 box fills the exact corner [0..3]×[60..63], tick 62 both velocities flip + c toggles, tick 63 the box renders green, tick 123 blue returns, pc stays MAIN (never halts), and RESET re-arms INIT. `scripts/bouncy-probe.ts` (exploration probe, kept): trajectory summary, wall map, pen-vs-pixel consistency across 130 ticks. Browser E2E: at ×12 the box visibly bounces off all borders (canvas samples show the exact bottom-edge contact [60,63]), stays 16 px in every sample, and both colors appear live; no page errors.

---

## 20. ISA v2 — the universal node architecture (2026-12-01)

The node system redesigned around a minimal, general-purpose instruction set (spec: `docs/ISA.md`; executable spec: `src/shape-computer/isa.ts`). **20 node kinds → 16.**

**Removed / consolidated:**
- `list` → `value` (a list-typed constant — one kind fewer, same semantics).
- `key`, `keyev`, `mouse`, `time` → **one `in` node**: name = `DEV:CHANNEL` (`KEY:RIGHT`, `KEYEV:LAST`, `MOUSE:X`, `TIME:MS`…). All four had an identical source contract (named, runtime-seeded, lenient unknown-channel → 0); only the device differed. New hardware becomes new channels, never new kinds.
- The **two parallel state systems** became ONE: a string address names a variable, a non-negative integer addresses a memory cell. `read`/`write` are the static-name face of `load`/`store` (the static form of exactly the same store); `load`/`store` take the address as a value, so programs get integer-addressed arrays AND runtime-computed variable names (string concat → load). One documented semantic change: string addresses to load/store are now valid (previously `ERROR: LOAD - invalid address`).
- Port knowledge deduplicated: isa.ts declares every kind's inputs once (op-aware); the evaluator's firing readiness, the editor's legal wiring targets, and the `waiting for N inputs` error messages are generated from that table (formats preserved; the operator em-dash and `PRINT- no input` spacing quirks normalized).

**Retained as distinct (not duplication):** print/display/xy/gfx — different output devices; jump+jumpif — canonical control pair; 8 operator ops on one kind.

**New:** `in` (the consolidated input node); `isa.ts` (the spec module); op editing in the modal (`setOp` — op was previously immutable); the palette grouped by role (VALUES/STATE/COMPUTE/CONTROL/INPUT/OUTPUT/SCREEN/DISK).

**New demos:** `array` (flow program — INIT fills cells 0..4, LOOP tests `i<5` via jumpif, BODY loads `mem[i]` through the computed address and accumulates, DONE displays SUM=150 and halts) and `bank` (GOLD compounds through string-addressed state; `read`, `load("GOLD")` and `load("GO"++"LD")` all show the same cell). All existing demos migrated (key/keyev/mouse/time → `in` channels; list → value) and run unchanged.

**Tests:** smoke 373 checks (was 306) — new §14 section covers the isa surface (every kind classified, op vocabularies complete, channel parsing, optional jumpif.B, generated error formats), all `in` channels (levels, edges consumed exactly once, LAST string, lenient unknowns), the unified state space (string-addressed store lands in variables, same-tick load sees tick-start, read/load agreement, pure-evaluate string views, write+store same address), the new demos as regressions, and reset re-entry. Timer 58, runtime-boundary 95, fs 121 — unchanged counts, all green. Browser E2E: the palette renders its 8 groups with a single IN entry (KEY/TIME gone); the array demo loops to SUM=150/PC HALTED with the five cells in MEMORY, the bank compounds GOLD with READ/GOLD/DYN displays agreeing; the `in` modal edits channels (KEY:RIGHT → KEY:DOWN), and the operator's op picker switches ADD → SUB live; no page errors.

---

## 21. The .pol native format + application library (2026-12-01)

POLIAC grows from an editor with demo buttons into a programmable computer with its own native file format and an application library. Spec: `docs/SCS-FORMAT.md`.

**The .pol format** (`src/shape-computer/scs.ts`, pure module): compact, versioned BINARY serialization — magic `SCSP`, u16 version (1), u16 reserved flags, payload (metadata title/desc/created; nodes with unique ids, kind, f64 positions (bit-exact round-trip), op/name/value config; connections with port references), trailing CRC32. Deterministic (same input → same bytes; save→reopen→save is byte-identical). Strict decode: bad magic, unsupported versions, reserved flags, CRC mismatches, truncation, trailing bytes, unknown kind/op/port/value codes, malformed varints/UTF-8, implausible counts, duplicate ids and dangling endpoints are all rejected — never a silent partial load. The format's frozen code tables are its own (decoupled from editor internals), pinned to the ISA by tests.

**File operations** (Machine.tsx header, replacing the demo strip): LIBRARY (overlay: MY PROGRAMS + the built-in categories), OPEN (file picker → decode → load; invalid files surface in the ERROR strip), SAVE (updates the stored record in place), SAVE AS (machine-styled name modal), EXPORT (downloads the .pol bytes). SAVE/SAVE AS/EXPORT all serialize the live canvas. Built-ins are read-only — saving one goes through SAVE AS, so user files never mix with the library.

**Application library**: `public/pol/` — 24 .pol files + `manifest.json` (name, description, category, file path; optional thumbnail in the schema, unused), built deterministically (fixed epoch) from `demos.ts` by `scripts/build-scs.ts`. Categories: Getting Started (10), Simulations (3), Games (2 — honest descriptions: movement without win conditions), Applications (3), Operating Systems (6 — vfs + the Minsky register machines). `apps.ts` is discovery only (manifest types, fetchManifest/fetchApp); `demos.ts` stays the authored source that tests import; no new applications were written (per the milestone constraint) — only categorization and plumbing.

**Local storage** (`src/shape-computer/store.ts`): IndexedDB (`shape-computer`/`programs`), records `{id, name, createdAt, updatedAt, bytes}` where bytes ARE the .pol file — reopening decodes through the same validation as disk files, and exporting produces identical bytes. Thin, editor-agnostic, friendly errors.

**Editor integration**: `loadProgram` (was `loadDemo`) loads decoded programs WITHOUT re-iding — ids, positions and connections are kept exactly as stored; everything stays inspectable and editable. The current file's provenance shows in the header (◆ user / ▣ builtin / ▤ file / ○ unsaved).

**Architecture separation**: scs.ts (serialization) / apps.ts (discovery) / store.ts (storage) / Machine.tsx (editor) — no cross-dependencies beyond types; scs.ts imports nothing from the editor and runs headless in bun.

**Verification**: NEW `scripts/scs-tests.ts` — 255 checks: table pinning (KIND/OP/VALUE/PORT vs isa.ts, CRC known vector), round trips of all 24 demos (nodes, conns, metadata, canonical re-encode), exact non-integer positions, every port form, every value type (nested lists, unicode, 2^40 ints, empty strings), every op, invalid-file matrix (13 rejection cases incl. crafted payloads), the on-disk library vs demos.ts, and the manifest schema (all five categories, complete entries). Full battery unchanged and green: smoke 373, timer 58, runtime 95, fs 121, lint, tsc, build. Browser E2E: the library lists MY PROGRAMS + the five categories; selecting an app fetches its .pol (visible as a network resource) and loads the exact node graph; a loaded program is editable (in-channel rename verified); SAVE AS → MY PROGRAMS → survives a full page reload and reopens with identical nodes; OPEN imports a .pol via the file picker; no page errors. `scripts/build-scm.ts` regenerated + committed; `v0.2 · .pol` version bump in the bar.

**Limitations (honest)**: no dirty-marker (SAVE always serializes the current canvas); no auto-load of the last program on mount; manifest thumbnails are in the schema but not rendered; IndexedDB is per-browser (no sync); the OPEN path rejects future .pol versions rather than migrating them (migration is a v2+ concern — the hooks are in place: version field, strict tables, append-only codes).

---

## 22. Language documentation + a LOOP OUTPUT fix (2026-12-01)

**`documentation.md`** (repo root): the complete beginner-friendly language documentation — 18 sections: tutorial (machine model, first program, core concepts, editor, values/types), the full 16-node reference (ports, config, per-tick behavior, errors), one section per subsystem (state/control flow/input hardware/screen/XY/disk), the execution model in depth, five fully-specified worked programs, .pol saving/loading, a 17-message error catalog with fixes, and a quick-reference card. Every factual claim was verified against the implementation; `scripts/doc-programs-test.ts` (27 checks) PARSES the §15 node/wire tables out of the markdown itself and executes them — the counter and while loop match the library programs node-for-node, and the three designed programs (steer/array/files) assert their documented behavior (including the tick-start snapshot lags the doc now teaches explicitly).

**Fixed during verification** (Machine.tsx, LOOP mirror effect): printed values were invisible while LOOP ran — the effect mirrored errs/active/produced but never `r.outs`. Now `setOuts(r.outs)` each tick (the strip = the most recent executed tick's outputs, the same surface RUN produces) and `setErrs(r.errs)` unconditionally, so a clean tick clears a stale error (the strip = the last tick's errors, as documented). Browser-verified: `string` demo under LOOP now shows `"HELLO"` in the strip.
