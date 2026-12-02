# The POLIAC Instruction Set (ISA v2)

The node system redesigned around a small set of general-purpose primitives
(BASELINE §20). This document is the spec; `src/shape-computer/isa.ts` is
its executable form — the single source of truth the evaluator, the runtime
and the editor all derive from. Nothing here is new magic: every semantic
rule below already existed; the redesign removes duplicated node kinds,
unifies the state model, and centralizes the conventions.

**16 node kinds.** Each has one clear purpose; composable into the rest.

## The audit that motivated it (v1 → v2)

The v1 system had **20 kinds**, several of which duplicated each other:

| v1 | problem | v2 |
| --- | --- | --- |
| `list` | a constant — exactly what `value` does with a list-typed value | **removed**, `value` covers it |
| `key`, `keyev`, `mouse`, `time` | four kinds with an *identical* contract: named source, seeded by the runtime each tick, unknown channel reads 0. They differed only in which device they read | **one `in` node** — name is `DEV:CHANNEL` |
| `read`/`write` vs `load`/`store` | two parallel state systems (named variables vs addressed cells) with copy-paste semantics | **one state space**: a string address names a variable, a non-negative integer addresses a cell; `read`/`write` are the static-name face, `load`/`store` the computed-address face |
| port knowledge | duplicated in four places (evaluator `port()`, editor `inputPorts()`, per-kind JSX, the BFS readiness checks), drifting independently | **isa.ts** declares each kind's ports once; evaluator readiness, editor wiring validation and the waiting-error messages are all generated from it |
| `op` immutable | a node's op (ADD, FREAD, RECT…) was fixed at creation | the edit modal picks from the isa.ts vocabulary (`setOp`) |

Retained as distinct on purpose (not duplication): `print` (console log) vs
`display` (named registers) vs `xy` (plotter) vs `gfx` (display) — different
output devices, like real machines. `jump` kept alongside `jumpif` — both
canonical control flow, and self-jumps are how regions loop. The 8 operator
ops stay one node kind; several are derivable (`gt(a,b) ≡ lt(b,a)`,
`neq ≡ 1−eq`) but symmetry beats pedantry — ops are configurations of one
kind, not kinds.

## The 16 kinds, by role

### SOURCES — seed every tick, no inputs

| kind | op | behavior |
| --- | --- | --- |
| `value` | — | a constant of any type: `int`, `number`, `string`, `list` |
| `read` | — | variable read (static `name`); resolves the tick-start value, default int 0 |
| `in` | — | hardware input read; `name` = `DEV:CHANNEL` (see channels below); unknown channel/device reads int 0 — lenient I/O, input never errors |
| `label` | — | names a region; seeds its own name string (the jump-target namespace) |

`in` channels: `KEY:<name>` (1 while held — level), `KEYEV:<name>` (1 if
pressed this tick — edge) with `KEYEV:LAST` → the pressed key's name as a
string, `MOUSE:X / Y / L / M / R / CLK` (position, button levels, click
edge), `TIME:TICKS / MS / SEC / DT` (tick counter, int ms since reset,
fractional seconds, ms since the previous tick). **New hardware will be new
channels, never new node kinds.**

### COMPUTE — pure, one value out

| kind | ops | behavior |
| --- | --- | --- |
| `operator` | `add sub multiply divide lt gt eq neq` | binary ALU. Numeric with int/float typing (int∘int→int; add is also string-concat and list-concat); comparisons yield int 1/0; divide by zero errors |
| `if` | — | the value mux: `in` (numeric, nonzero = true) ? `A` : `B` |
| `load` | — | state read by **value address** (port A): non-negative integer → memory cell, string → named variable; uninitialized reads int 0 |
| `file` | `read write delete rename mkdir list exists` | disk op: `read`/`list`/`exists` produce values, `write`/`delete`/`rename`/`mkdir` commit mutations after the tick (returns 1/bytes) |

### SINKS — fire once when inputs complete; effects commit after the tick

| kind | behavior |
| --- | --- |
| `write` | variable write (static `name`) |
| `store` | state write by **value address** (A = address, B = value): integer → cell, string → variable — `write` is the static-name form of exactly this |
| `print` | console output (the OUTPUT strip) |
| `display` | named output register (the STAGE readouts) |
| `xy` | plotter output (A = x, B = y — the XY trace) |
| `gfx` | display command: `cls pen px rect line circle text` — rasterized after the tick in emission order (painter's algorithm) |

### CONTROL — regions + the program counter (§12)

| kind | behavior |
| --- | --- |
| `label` | entry = the first label; a label's region is everything it reaches |
| `jump` | `in` = activation (any value), `A` = target label name |
| `jumpif` | `in` = condition, `A` = true target, `B` = false target (**optional**: absent B on false = fall off = halt) |

## The one state space

Variables and memory cells are one store with two address forms:

- `read x` ≡ `load` with the constant address `"x"`; `write x v` ≡ `store`
  at `"x"` — the ergonomic, static-name face.
- `load`/`store` take the address as a **value**, so it can be computed
  mid-graph: `mem[i]` (arrays, data structures — integer addressing), or a
  **runtime-computed variable name** (string concat → load: dynamic named
  state).

All four share the same tick discipline: reads resolve the tick-start
snapshot, writes/stores commit after evaluation (a same-tick load of what
you stored sees the old value — state exists at tick boundaries), and all
default to int 0 when uninitialized.

## Conventions (the consistency contract)

- **Ports.** Every kind's inputs are declared once in `isa.ts`
  (`inputsOf`), op-aware for `operator`/`file`/`gfx`. The evaluator's
  firing condition, the editor's legal wiring targets, and the
  `ERROR: <NODE> - waiting for N input(s)` messages are all derived from
  that table — they cannot disagree. Geometry (`port()` in evaluator.ts)
  is the only other piece: sources are circles with one `out`; two-input
  nodes put A top / B bottom; activation `in` on the left.
- **Types.** `int` / `number` / `string` / `list`. Predicates and
  conditions are numeric (nonzero = true). Coordinates, pen colors,
  addresses-as-integers must be integers. Type mismatches are errors that
  abort the tick (partial effects still land — the writes policy).
- **Errors.** One format — `ERROR: <NAME> - <problem>` — where NAME is the
  op when the op *is* the node (`ADD`, `FREAD`, `GFX RECT`) and the kind
  otherwise (`IF`, `LOAD`…). Invalid accesses (bad addresses, non-numeric
  conditions, unknown jump targets) abort the tick. Unseeded input
  sources are silent; their consumers report waiting.
- **I/O leniency.** Input hardware never errors — unknown channels read 0.
  Output hardware validates strictly (errors abort the tick).
- **Commit discipline.** `write`, `store`, `file` mutations, `gfx`
  rasterization all commit after the tick, in acceptance order.
- **Node configuration.** `value` (a Value), `name` (read/write/in/display/
  label), `op` (operator/file/gfx) — all editable in the modal; ops are
  picked from the isa.ts vocabulary.
- **Visual.** Palette grouped by role (VALUES / STATE / COMPUTE / CONTROL /
  INPUT / OUTPUT / SCREEN / DISK); one color per kind (`COLOR`), types
  color constants by their value type.

## Universality

Nothing was lost — the minimal core is unchanged: `eq`+`add`+`sub`+`if`+
`jump` on variables already compile Minsky two-counter machines (minsky.ts,
§13), and the unified state space strictly *extends* what load/store could
address. Complex computations, loops, data structures (integer-addressed
arrays — demo `array`), dynamic named state (demo `bank`), interactive
applications (`paint`, `kbd`, `move`, `bouncy`), and hardware interaction
(gfx/file/in) all run on the 16 kinds.

## Migration notes

No persisted-program surface exists (nothing is saved outside the repo), so
the migration was in-repo only: demos and tests rewritten
(`list`→`value`, `key`/`keyev`/`mouse`/`time`→`in` with `DEV:CHANNEL`
names), and one documented semantic change: **string addresses to
load/store are now valid** (they name variables) instead of errors. The
`stores` result/events widened to `addr: number | string`.
