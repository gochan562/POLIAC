# The POLIAC Instruction Set (ISA v3)

The node system is a small set of general-purpose primitives (BASELINE §20)
plus a hardware layer: real Boolean gates, stateful parts, typed buses and
reusable chips. This document is the spec; `src/shape-computer/isa.ts` is its
executable form — the single source of truth the evaluator, the runtime, the
editor and the serialization format all derive from.

**26 node kinds.** Every one of them remains inspectable: a chip expands to
ordinary gates and wires, and a bus is one declared multi-bit signal rather
than a cosmetic bundle.

## Kinds by role

### SOURCES — seed every tick, no inputs

| kind | behavior |
| --- | --- |
| `value` | a constant of any type: `int`, `number`, `string`, `list` |
| `read` | variable read (static `name`); resolves the tick-start value, default int 0 |
| `in` | hardware input read; `name` = `DEV:CHANNEL`; unknown channel/device reads int 0 |
| `label` | names a region; seeds its own name string (the jump-target namespace) |

`in` channels: `KEY:<name>` (1 while held), `KEYEV:<name>` (1 on the press
edge) with `KEYEV:LAST` → the key's name, `MOUSE:X / Y / L / M / R / CLK`,
`TIME:TICKS / MS / SEC / DT`. New hardware is a new channel, never a new
node kind.

### COMPUTE — pure, one value out

| kind | ops | behavior |
| --- | --- | --- |
| `operator` | `add sub multiply divide lt gt eq neq` | binary ALU with int/float typing; comparisons yield int 1/0; divide by zero errors |
| `if` | — | value mux: `in` nonzero ? `A` : `B` |
| `load` | — | state read by **value address**: non-negative integer → memory cell, string → named variable |
| `file` | `read write delete rename mkdir list exists` | disk op; reads resolve against the tick-start disk, mutations commit after the tick |

### LOGIC — real 1-bit circuitry (v3)

Gates are truth tables over strict bits: every input must be **exactly**
int 0 or 1. Numeric truthiness belongs to `if`, not to a gate.

| kind | ports | behavior |
| --- | --- | --- |
| `gate` | `A`, `B` (not: `in`) → `out` | `and or not xor nand nor xnor` |
| `dff` | `A` = D, `B` = CLK → `Q`, `nQ` | transparent while CLK is 1; captures on the falling edge |
| `reg` | `A` = data bus, `B` = load → `Q` | captures `A` when load is 1; width 1..32 |
| `mux` | `in` = sel, `A` = data0, `B` = data1 → `out` | sel 0 → A, sel 1 → B |
| `demux` | `in` = data, `A` = sel → `Y0`, `Y1` | routes to one of two outputs (the other reads 0) |

`dff` and `reg` are the state boundary: `Q` reads the TICK-START state, and
the capture commits at the tick boundary (`ffNext`). Clocked feedback such
as Q → logic → D is therefore legal circuitry, not a combinational cycle.
Independent instances of one chip never share flip-flops or registers.

### BUSES — typed multi-bit wires (v3)

A connection may declare `width` 1..32. An undeclared wire is the legacy
word wire (any value, no range check). A declared bus carries **unsigned
integers** only: the value must be an integer in `[0, 2^width - 1]`, checked
on delivery and at every width-typed output. All bus math is arithmetic
(`Math.pow`, floor, modulo) because JavaScript bitwise operators are signed
32-bit.

| kind | ports | behavior |
| --- | --- | --- |
| `split` | `in` = bus (exactly `width` bits) → `b0 … b{width-1}` | one 1-bit output pin per bit, LSB first |
| `join` | `A` = low bits, `B` = high bits → `out` | result width = wire A width + wire B width; both wires must declare widths |
| `slice` | `in` = bus → `out` | taps the `width`-bit field starting at `index`; the input bus must be at least `index + width` wide |

The editor draws each bus as one thicker path labelled `×N`, and the wire
inspector declares its width (the common sizes are buttons; any width
1..32 is accepted by the numeric field). Width mismatches are refused both
interactively and at execution (`ERROR: WIDTH` / `ERROR: BUS`).

### CHIPS — reusable circuitry (v3)

`comp` is an instance of a `ComponentDef` stored on the program. A
definition is ordinary circuitry plus boundary `pin` nodes (`dir` in/out,
`name` = pin name); pins survive expansion as real pass-through elements.
Clicking an instance in the editor and choosing CHIP (or double-clicking an
instance) opens the definition: every gate and wire is visible and editable,
and edits update every instance.

- **Encapsulation** lifts the selected nodes and their internal wires into a
  definition, turns every crossing wire into an input or output leg, and
  leaves one placed instance wired exactly where the selection was.
- **Nesting** is allowed: a definition may place other chips. Recursion is
  not: a definition that contains itself, directly or transitively, is an
  expansion error (and the chip editor excludes candidates that would close
  a cycle).
- **Control flow stays top-level.** `label`, `jump` and `jumpif` cannot be
  encapsulated; a chip is data-path circuitry, not a hidden function.
- **Expansion** prefixes inner ids `${instanceId}§${innerId}` so events map
  back to the owning instance. The runtime collapses internal events onto
  the instance, keeping one highlight per chip per tick.

### SINKS — fire once when inputs complete; effects commit after the tick

| kind | behavior |
| --- | --- |
| `write` | variable write (static `name`) |
| `store` | state write by value address: integer → cell, string → variable |
| `print` | console output (the OUTPUT strip) |
| `display` | named output register (the STAGE readouts) |
| `xy` | plotter output (A = x, B = y) |
| `gfx` | display command: `cls pen px rect line circle text`, rasterized after the tick in emission order |

### CONTROL — regions + the program counter (§12)

| kind | behavior |
| --- | --- |
| `label` | entry = the first label; a label's region is everything it reaches |
| `jump` | `in` = activation, `A` = target label name |
| `jumpif` | `in` = condition, `A` = true target, `B` = false target (optional; falling off halts) |

## The one state space

Variables and memory cells are one store with two address forms:

- `read x` is `load` with the constant address `"x"`; `write x v` is `store`
  at `"x"` — the static-name face.
- `load`/`store` take the address as a value, so it can be computed
  mid-graph: `mem[i]` (integer addressing) or a runtime-computed variable
  name (string addressing).

All share the tick discipline: reads resolve the tick-start snapshot,
writes/stores commit after evaluation (a same-tick load of what you stored
sees the old value), and uninitialized state reads int 0.

## Conventions

- **Ports.** Every kind's inputs are declared once in `isa.ts`
  (`inputsOf`), op-aware for `operator`/`file`/`gfx`; outputs come from
  `outPinsOf` (multi-output parts: DFF `Q`/`nQ`, register `Q`, DEMUX
  `Y0`/`Y1`, SPLIT `b0..bn`). Firing, legal wiring targets and waiting
  messages all derive from that table.
- **Types.** `int` / `number` / `string` / `list`. Predicates and conditions
  are numeric (nonzero = true). Gate inputs are strict bits. Coordinates,
  pen colors and integer addresses must be integers. Type mismatches abort
  the tick; partial effects still land (the writes policy).
- **Errors.** One format, `ERROR: <NAME> - <problem>`, where NAME is the op
  when the op is the node (`ADD`, `FREAD`, `GFX RECT`) and the kind otherwise
  (`IF`, `LOAD`). Width faults use `ERROR: WIDTH` (part/wire disagreement)
  and `ERROR: BUS` (value does not fit or is not an unsigned integer).
- **I/O leniency.** Input hardware never errors; unknown channels read 0.
  Output hardware validates strictly.
- **Commit discipline.** `write`, `store`, file mutations, `gfx`
  rasterization, flip-flop/register captures and display registers all
  commit after the tick, in acceptance order.
- **Visual.** Palette grouped by role (VALUES / STATE / COMPUTE / LOGIC /
  CONTROL / INPUT / OUTPUT / SCREEN / DISK / BUS / CHIPS); one color per
  kind, types color constants by value type.

## Universality

The minimal core is unchanged: `eq`+`add`+`sub`+`if`+`jump` on variables
compiles Minsky two-counter machines, and the unified state space strictly
extends what load/store could address. The hardware layer adds nothing
opaque: a chip expands to gates, a bus is an integer on a wire with a
declared width, and a register is a DFF with a wider capture.

## Migration notes (v2 → v3)

No persisted-program surface is invalidated: v1 `.pol` files remain
readable, and the encoder still emits v1 bytes for programs that use none of
the new features. Programs using gates, stateful parts, bus widths, named
ports or chips are written as format v2 (see `docs/SCS-FORMAT.md`). The
existing 16 kinds keep their v2 semantics; `HARDWARE_DEMOS` (`RIPPLE8`,
`BANK4`) are the reference builds for the new layer.
