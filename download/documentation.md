# POLIAC — Language Documentation

*A programmable computer whose programs are drawings.*

Welcome to the POLIAC. It is a real computer — state, memory, a
screen, a disk, input hardware, a clock — but it has no text syntax.
Instead of writing code, you **draw** your program as a two-dimensional
diagram of **nodes** connected by **wires**, and the machine executes the
diagram. Every program you can build with text, you can build with
geometry.

This documentation teaches the whole language from zero. You do not need
any programming background: every concept is introduced with pictures,
tables, and programs you can rebuild by hand in a few minutes. By the end
you will be able to design your own programs — simulations, games, tools
— and save them as `.pol` files in the machine's native format.

> How to read this document
> [§1–§5](#1-the-machine-in-one-minute) are the tutorial: read them in
> order at the editor. [§6](#6-the-node-reference) is the complete
> reference for all 16 node types. [§7–§13](#7-variables-and-memory-one-state-space)
> cover one subsystem each. [§14](#14-the-execution-model-in-depth) goes
> deeper than a beginner needs — come back to it when programs surprise
> you. [§17](#17-error-catalog-and-troubleshooting) is the
> troubleshooting table.

**Contents**
1. [The machine in one minute](#1-the-machine-in-one-minute)
2. [Your first program: 1 + 1](#2-your-first-program-1--1)
3. [Core concepts](#3-core-concepts)
4. [The editor](#4-the-editor)
5. [Values and types](#5-values-and-types)
6. [The node reference](#6-the-node-reference)
7. [Variables and memory](#7-variables-and-memory-one-state-space)
8. [Control flow](#8-control-flow-labels-regions-and-the-program-counter)
9. [Input hardware](#9-input-hardware-the-in-node)
10. [The screen](#10-the-screen-drawing-with-gfx)
11. [The XY plotter](#11-the-xy-plotter)
12. [The disk](#12-the-disk-the-file-node)
13. [Tick-by-tick: a full worked example](#13-tick-by-tick-a-full-worked-example)
14. [The execution model in depth](#14-the-execution-model-in-depth)
15. [Complete programs to build](#15-complete-programs-to-build)
16. [Saving and loading programs](#16-saving-and-loading-programs)
17. [Error catalog and troubleshooting](#17-error-catalog-and-troubleshooting)
18. [Quick reference card](#18-quick-reference-card)

---

## 1. The machine in one minute

The POLIAC is two screens:

| Tab | What it is |
| --- | --- |
| **PROGRAM** | The editor. A 2D canvas where you place nodes and wire them together. This is where programs are *made*. |
| **COMPUTER** | The console. The machine's screen, its state readouts, its keyboard and mouse. This is where programs *run* and *receive input*. |

The mental model is electricity in a circuit:

- A **node** is a component: a constant, an addition, a variable write,
  a drawing command. There are 16 kinds — that is the entire instruction
  set.
- A **wire** carries a **value** from a node's output to another node's
  input **port**.
- The machine runs in **ticks**. Each tick, values flow from left to
  right through the wires; nodes fire when their inputs are complete,
  like bulbs lighting up in sequence.
- Some nodes touch **state** — variables, memory cells, the screen, the
  disk — and that state persists from tick to tick. That persistence is
  what turns a circuit into a *computer*.

Press **RUN** and the machine executes exactly one tick — you can watch
the values travel. Press **LOOP** and it ticks continuously at the
selected speed. That's the whole runtime.

## 2. Your first program: 1 + 1

Open the **PROGRAM** tab. You will build the smallest possible program:
two constants flow into an addition, which flows into a print.

**Step 1 — place the nodes.** In the left palette, find the groups
VALUES, COMPUTE and OUTPUT. Double-click each palette entry (or drag it
onto the canvas) to place a node. Place:

| Palette entry | Group | What it becomes |
| --- | --- | --- |
| `1` (value) | VALUES | a circle containing the int 1 |
| `1` (value) | VALUES | a second circle — also the int 1 |
| `+` (operator) | COMPUTE | a hexagon, the add operator |
| PRINT | OUTPUT | a rectangle that prints to the console |

**Step 2 — check the constants.** Double-click a value node to open its
edit modal; both default to the int 1, so there is nothing to change.
(You will meet the other types — number, string, list — in
[§5](#5-values-and-types).)

**Step 3 — wire it.** Every source node has a small **output port**
circle on its right edge. Press the mouse down on it and drag to the
target node. The add operator has two input ports, **A** (top) and
**B** (bottom):

```
 (1)──A──( + )──( PRINT )
 (1)──B──↗
```

Wire value 1 into A, value 2 into B, and the add's output port into
PRINT. Drag nodes by their body to tidy the layout.

**Step 4 — run.** Press **RUN** (or `Ctrl`/`⌘` + `Enter`). Watch:
the wires light up, the add fires, and the OUTPUT strip at the bottom
prints `2`.

That is a POLIAC program. Everything else in this document is
more nodes, more state, and the rules of the tick — but this is the
shape of all of them: *sources feed compute, compute feeds sinks.*

> **Try it**: open **LIBRARY** in the top bar and select **1+1** from
> GETTING STARTED. That loads the same program from the machine's native
> `.pol` file format — the program you just built by hand is a real
> stored file. Select it and the nodes arrive already placed and wired.

## 3. Core concepts

### Nodes

A node has four properties:

- a **kind** — what it *is* (one of 16: `value`, `operator`, `print`,
  `read`, `write`, `in`, `load`, `store`, `file`, `if`, `label`, `jump`,
  `jumpif`, `display`, `xy`, `gfx`);
- an optional **configuration** — a constant (`value` nodes), an operator
  or command (`operator`/`file`/`gfx` nodes), or a *name* (`read`,
  `write`, `display`, `label`, `in` nodes). You edit it by double-clicking
  the node;
- a **position** on the canvas (drag to move — layout is yours, and it
  is saved);
- input **ports** and one output.

### Ports

Ports are the little circles where wires land. The port names are always
the same five: **A**, **B**, **C**, **in** — inputs — plus the single
unnamed **output** on the right edge. What each port *means* depends on
the node kind, and [§6](#6-the-node-reference) documents every one. For
example the add operator uses A = left operand, B = right operand, while
the `if` node uses `in` = condition, A = then-value, B = else-value.

Two rules keep wiring sane:

- **One wire per input port.** Dragging a new wire into a port that
  already has one replaces the old wire.
- **Sources take no wires.** `value`, `read`, `in` and `label` nodes are
  origins; they only send, never receive.

### Ticks

The machine's unit of execution is the **tick**. One tick:

1. every **source** node produces its value (constants as configured,
   `read`/`in` from the machine's state and hardware at tick start);
2. values propagate wire by wire — each node **fires** the moment all of
   its required inputs have arrived, and emits its result or effect;
3. when the wave settles, state changes (variable writes, memory stores,
   screen drawing, disk writes) are **committed**, and the tick ends.

`RUN` executes one tick and animates it. `LOOP` ticks continuously.
Without state, a program like 1+1 gives the same answer every tick.
Programs *with* state — a counter, a bouncing ball, a clock — do
something different each tick. That is where computing begins.

### State

The machine owns five kinds of persistent state:

| State | Written by | Read by | Survives |
| --- | --- | --- | --- |
| **variables** (named) | `write`, `store` (string address) | `read`, `load` (string address) | ticks, program edits, program swaps; cleared by RESET |
| **memory cells** (numbered 0, 1, 2…) | `store` (int address) | `load` (int address) | same as variables |
| **display registers** (named) | `display` | the STAGE readout | ticks; cleared by RESET |
| **the screen** (64×64 pixels) | `gfx` | the COMPUTER tab | ticks; cleared by RESET |
| **the disk** (files and folders) | `file` write/mkdir/… | `file` read/list/… | everything except a page reload — even RESET keeps it |

RESET is a reboot: it clears variables, memory, the screen and the
clock, and re-arms your program from its entry point. The disk is *not*
formatted by a reboot.

## 4. The editor

The **PROGRAM** tab:

| Element | What it does |
| --- | --- |
| Left palette (**INSTRUCTIONS**) | All 16 node kinds, grouped: VALUES, STATE, COMPUTE, CONTROL, INPUT, OUTPUT, SCREEN, DISK. Double-click an entry to add it at the canvas center, or drag it to a spot. |
| Canvas | The program. Drag a node's body to move it; drag from its right-edge output port to wire. |
| Top bar | **LIBRARY** (built-in applications + your saved programs), **OPEN** (import a `.pol` file), **SAVE** / **SAVE AS** (store in MY PROGRAMS), **EXPORT** (download a `.pol`), then **CLR** (clear canvas), **RESET** (reboot the machine), **RUN** (one tick), speed **×1 / ×4 / ×12 / MAX** and **LOOP** (continuous). |
| Bottom strip | OUTPUT (printed values) and ERROR messages from the last tick. |
| Legend (bottom left) | The color code of every value type and node kind. |

Editing:

- **Double-click a node** to edit it: the value of a constant, the name
  of a variable or channel, the op of an operator/file/gfx node, the
  type of a value.
- **Select** a node or a wire by clicking it; **Delete** or **Backspace**
  removes it. Deleting a node removes its wires too. `Escape`
  deselects.
- `Ctrl`/`⌘` + `Enter` runs one tick from the keyboard.

While a program is loaded and running, edits are **live** — the machine
keeps its variables, the screen and even its position in the program
(see [§8](#8-control-flow-labels-regions-and-the-program-counter)). You can
re-wire a running machine and watch the next tick use the new graph.

The **COMPUTER** tab is the machine's front panel: the 64×64 screen, the
STAGE (display registers and variables), the XY plotter trace, held
keys, the mouse, the clock, and the disk listing. **The keyboard and
mouse feed the machine only while this tab is showing** — switch to it
to type into your program, switch back to PROGRAM to edit (your typing
can never turn into editor shortcuts, and vice versa).

## 5. Values and types

Every wire carries one **value**. There are exactly four types:

| Type | Example | The circle | Color |
| --- | --- | --- | --- |
| **int** | `3`, `0`, `-17` | diameter grows with the number's magnitude (logarithmically — `10` is a bit bigger than `1`, a million is only huge) | green |
| **number** | `3.14`, `-0.5` | same sizing rule | blue |
| **string** | `"HELLO"` | fixed size | orange |
| **list** | `[1, "a", [2]]` | fixed size | purple |

Lists are true recursive values — a list can hold any values, including
lists. Printed form: strings appear quoted (`"HELLO"`), lists in
brackets (`[1, 2, 3]`), numbers are shown rounded to 4 decimals in the
console.

Typing rules you will actually meet:

- **int is the workhorse.** Counters, coordinates, memory addresses,
  key states are all ints.
- **int + int stays int** (and likewise `sub`, `multiply`); if *either*
  operand is a number, the result is a number. `divide` returns an int
  only when both operands are ints and the division is exact — `6 / 2`
  is the int `3`, `5 / 2` is the number `2.5`.
- **Comparisons always return int** `1` or `0` — there is no separate
  boolean type. In the machine's logic, `0` is false and anything else
  is true.
- `add` has two friendly extras: **string + string** concatenates
  (`"AB" + "CD"` = `"ABCD"`), and **list + list** concatenates. All
  other operators demand numbers: feeding a string to `sub` is the
  error `ERROR: SUB - ... expected number`.
- There is no implicit conversion. `"3" + 4` is a type error, not `"34"`
  or `7`.

Constants are `value` nodes — double-click to pick the type and edit the
value. The size of a value circle is data, not decoration: at a glance
you can see *that* a wire carries a big number, though not its exact
value.

---

## 6. The node reference

The complete instruction set: **16 node kinds**, grouped by role. Each
entry documents the node's input ports (wires land on named circles),
its configuration, its behavior in one tick, and what can go wrong. Port
notation: `A`, `B`, `C`, `in` are input ports; `(out)` is the single
output port on the node's right edge.

### Sources — start the flow

#### `value` — a constant

| Config | Ports | Effect |
| --- | --- | --- |
| any value: int / number / string / list | none (source) | Seeds its configured value every tick. The bottom of every dataflow. |

Circle whose size follows the value's magnitude. Edit by double-clicking.
A `value` node never changes by itself — but *you* can edit it mid-run.

#### `read` — read a variable

| Config | Ports | Effect |
| --- | --- | --- |
| variable name (e.g. `x`) | none (source) | Produces the variable's value **as it was at tick start**. A variable that was never written reads as int `0`. |

The machine's variables are one shared, untyped shelf: any value can sit
in any name. `read` snapshots at tick start — so `read x → +1 → write x`
counts upward even though the write lands in the same tick (the write
commits *after* the read).

#### `in` — read input hardware

| Config | Ports | Effect |
| --- | --- | --- |
| channel name `DEV:CHANNEL` (e.g. `KEY:RIGHT`) | none (source) | Produces the current value of that hardware channel. |

One node stands behind *all* input hardware — keyboard, mouse, clock —
selected by its channel name. The full channel table is
[§9](#9-input-hardware-the-in-node). Unknown channels read `0`: input
hardware never errors, it just has nothing to say. Reads are live for
level channels (is a key *held*), per-tick for edge channels (was a key
*pressed* since the last tick).

#### `label` — name a region

| Config | Ports | Effect |
| --- | --- | --- |
| region name (e.g. `LOOP`) | none (source) | Produces its own name as a string — the jump-target namespace. With any label present, the program runs as a *flow* program ([§8](#8-control-flow-labels-regions-and-the-program-counter)). |

A label is a **bookmarker, not a computation**: it marks where execution
is. The program starts at the **first label in the program**; wires out
of a label define its region.

### Compute — transform values

#### `operator` — the binary ALU

| Config | Ports | Effect |
| --- | --- | --- |
| op: `add` `sub` `multiply` `divide` `lt` `gt` `eq` `neq` | `A` left, `B` right → `(out)` | Fires when both A and B arrive, outputs the result. |

Hexagon shape. The complete table:

| Op | Behavior | int typing |
| --- | --- | --- |
| `add` | sum; `string + string` → concat; `list + list` → concat | int+int → int |
| `sub` | difference (numbers only) | int−int → int |
| `multiply` | product (numbers only) | int×int → int |
| `divide` | quotient; `ERROR: DIVIDE BY ZERO` on ÷0 | int only if both int and exact |
| `lt` / `gt` | less-than / greater-than → int 1/0 | always int |
| `eq` / `neq` | equal / not-equal (numeric compare) → int 1/0 | always int |

#### `if` — pick one of two values

| Config | Ports | Effect |
| --- | --- | --- |
| — | `in` condition, `A` then, `B` else → `(out)` | Outputs A when the condition is a non-zero number, B when it is zero. |

The value-level branch. The condition must be numeric — anything else is
`ERROR: IF - invalid condition (need number)`. For choosing *where
execution goes*, use `jumpif` ([§8](#8-control-flow-labels-regions-and-the-program-counter)).

#### `load` — read state by address

| Config | Ports | Effect |
| --- | --- | --- |
| — | `A` address → `(out)` | Reads the value at that address **at tick start**. |

The address is itself a value, so it can be computed: a **non-negative
int** addresses a numbered **memory cell**, a **string** addresses a
named **variable** — one state space, two spellings. Unread addresses
give int `0`; invalid addresses (negative, fractional, a list) error:
`ERROR: LOAD - invalid address (need integer >= 0 or a string name)`.
`read x` and `load` with the constant string `"x"` are the same
machine operation — `read` is the ergonomic spelling for hands, `load`
the generic one for algorithms (walk a table of cells 0..9 with a
computed index).

#### `file` — one disk operation

| Config | Ports | Effect |
| --- | --- | --- |
| op: `read` `write` `delete` `rename` `mkdir` `list` `exists` | see table below | Performs one operation on the virtual disk. |

| Op | Ports | Output |
| --- | --- | --- |
| `read` | `A` path | the file's value — a **string** for text files, a **list of ints** for binary files |
| `write` | `A` path, `B` data | int: bytes written |
| `delete` | `A` path | int 1 |
| `rename` | `A` from, `B` to | int 1 |
| `mkdir` | `A` path | int 1 |
| `list` | `A` path | list of entry names (strings) in that directory |
| `exists` | `A` path | int 1 or 0 — a missing path is an *answer*, not an error |

Data for `write` must be a string (→ text file) or a list of ints 0..255
(→ binary file); the type round-trips on read. Reads see the disk as it
was at tick start; mutations commit after the tick. The whole disk
subsystem — path rules, persistence, error cases — is
[§12](#12-the-disk-the-file-node).

### Sinks — take effect

Sinks fire once when their inputs complete. They produce no output
value; their firing *is* the point.

#### `write` — write a variable

| Config | Ports | Effect |
| --- | --- | --- |
| variable name | `in` value | Schedules the variable to hold that value, committed after the tick. |

Same-tick `read`s of the name still see the old value — that ordering is
what makes `read x → +1 → write x` a counter. Several writes to the same
name in one tick: the one that fires **last** wins.

#### `store` — write state by address

| Config | Ports | Effect |
| --- | --- | --- |
| — | `A` address, `B` value | Writes to the address: int ≥ 0 → memory cell, string → variable. Committed after the tick. |

`store` is to `write` what `load` is to `read` — the computed-address
spelling. Same invalid-address errors as `load`.

#### `print` — console output

| Config | Ports | Effect |
| --- | --- | --- |
| — | `in` value | Appends the value to the OUTPUT strip of the current tick. |

The strip shows the values printed by the most recent executed tick —
RUN animates them flowing; LOOP mirrors each tick as it completes.

#### `display` — a named output register

| Config | Ports | Effect |
| --- | --- | --- |
| register name | `in` value | Shows that value on the STAGE under that name, and keeps it there across ticks until overwritten. |

A `display` is a readout, not storage: it *persists for you to watch*.
`display x` + `read x` is the idiomatic pair — the register shows the
variable's value every tick. RESET clears all registers.

#### `xy` — move the plotter

| Config | Ports | Effect |
| --- | --- | --- |
| — | `A` x, `B` y (both numeric) | Moves the XY plotter to (x, y); the COMPUTER tab draws its trace. |

The plotter position persists between ticks (pen-down-and-drag is a
sequence of positions). Feed it from arithmetic or from input to draw
curves and steering trails. Non-numeric inputs make the node never fire.

#### `gfx` — one screen command

| Config | Ports | Effect |
| --- | --- | --- |
| op: `cls` `pen` `px` `rect` `line` `circle` `text` | see [§10](#10-the-screen-drawing-with-gfx) | Emits one drawing command, rasterized after the tick. |

### Control — steer execution

#### `jump` — go to a label

| Config | Ports | Effect |
| --- | --- | --- |
| — | `in` activation, `A` target (label name) | Execution continues at the target label's region **next tick**. |

The `in` wire is the flow signal — any value arriving activates the
jump. `A` must be a string naming an existing label.

#### `jumpif` — go on a condition

| Config | Ports | Effect |
| --- | --- | --- |
| — | `in` condition, `A` true target, `B` false target (optional) | Like `jump`, but the condition picks: non-zero number → A, zero → B. A missing B with a zero condition **halts** the program. |

The workhorse of loops: `condition → jumpif` with A wired back to the
loop's label and B wired to an exit label. Same numeric-condition rule
as `if`.

#### label / jump / jumpif together

These three are one system — the program counter. They are documented
as a subsystem in [§8](#8-control-flow-labels-regions-and-the-program-counter),
with worked loop diagrams.

---

## 7. Variables and memory: one state space

The machine has exactly one state space, addressed two ways:

| Address form | Example | Reaches |
| --- | --- | --- |
| **string** — a name | `"x"`, `"GOLD"` | a **variable** |
| **int ≥ 0** — a number | `0`, `3`, `1024` | a **memory cell** |

Four nodes are four doors into the same room:

| | static name (ergonomic) | computed address (generic) |
| --- | --- | --- |
| **read** | `read x` | `load` with the string `"x"` on A |
| **write** | `write x` | `store` with the string `"x"` on A |

Use `read`/`write` when you know the name at build time ("the player's
x position"). Use `load`/`store` when the address is *data* — walking
memory like an array:

```
 i ──A──( load )──(out)── ...        ; mem[i]
```

The address `A` is an ordinary value: build it with arithmetic (`i + 1`
as the load's address), store it in a variable, or take it from a list.
This one pattern — an integer index feeding `load`/`store` — is the
array. [§15.4](#154-an-array-machine) builds the full idiomatic loop.

Three rules govern all four nodes:

1. **Reads snapshot at tick start.** `read`/`load` see the state as it
   was when the tick began; writes from the same tick are invisible to
   them. (This is why the counter pattern works.)
2. **Writes commit after the tick.** `write`/`store` land when the wave
   has settled.
3. **Unwritten reads as int 0.** No "undefined" — a fresh name or cell
   simply holds `0`. Guard with `if`/`gt` if `0` could be a real value.

Watch state in the **COMPUTER** tab's STAGE panel (variables, memory
cells, display registers) — or mirror any value into a `display`
register to see it tick by tick while you LOOP.

## 8. Control flow: labels, regions, and the program counter

Programs without any `label` node are **dataflow programs**: the whole
graph runs, every tick. Fine for arithmetic, counters, clocks.

Add one `label` and the program becomes a **flow program** — now it has
a *location*. The rules:

1. **Execution begins at the first label** in the program (the first
   `label` node in your node list — for predictability, keep the entry
   label topmost-leftmost).
2. **A label's wires define its region**: everything reachable by
   following wires forward from the label, plus the nodes feeding those
   (their data must flow too). **Only the current region executes** each
   tick; everything else is idle — not broken, just not running.
3. **A `jump`/`jumpif` moves the location** to a target label: next tick
   runs *that* region.
4. **A region that ends without jumping halts the program** — the
   location becomes "nowhere". The clock keeps ticking silently; nothing
   executes until you press RESET (which re-arms from the entry label).

The classic shapes:

**A loop** — the region jumps back to its own label:

```
 ┌──────────────────────────────────┐
 │  (LOOP label)──→ body ──→ (jump)─┼─A: "LOOP" (a label node's value)
 └──────────────────────────────────┘
```

Wire the body's last activation into the `jump`'s `in`, and a `label`
node named LOOP into its `A`. (Conveniently, a `label` node *produces
its own name as a string* — so the target wire literally comes from the
label itself. Jump-target wires don't activate the label's region;
they only name it.)

**A while loop** — test, then jump conditionally:

```
(START)──→ (x < 5 ?) ──in──→ (jumpif) ──A: BODY    ; true  → run the body
                (label) ──B───────────────→ EXIT   ; false → leave the loop
```

- `START`'s region: `read x`, `5`, `lt` (is x < 5?), `jumpif`.
- `jumpif.A` ← the `BODY` label (true), `jumpif.B` ← the `EXIT` label
  (false). If B were absent, a false test would *halt* the program
  instead of exiting — the optional-false-target rule.
- `BODY`'s region: `read x`, `+1`, `write x`, then a `jump` back to
  `START` — re-test with the new value.
- `EXIT`'s region: a `display` — then no jump: the program halts,
  mission complete.

Build this whole program in [§15.2](#152-a-while-loop). Live edits keep
the location: rewire a running flow program and the next tick runs from
the same label, as long as it still exists.

## 9. Input hardware: the `in` node

One node, every input device. Its configuration is a channel name
`DEV:CHANNEL` (uppercased for you). Keyboard and mouse feed the machine
**while the COMPUTER tab is showing** — that tab is the machine's front
panel; switching away detaches (held keys release).

**KEY — is a key held? (level)** → int 1/0

`KEY:RIGHT` `KEY:LEFT` `KEY:UP` `KEY:DOWN` `KEY:SPACE` — and letters
`KEY:A` … `KEY:Z`, digits `KEY:0` … `KEY:9`. Reads the *held* state
right now.

**KEYEV — was a key pressed? (edge)** → int 1/0, or a string

`KEYEV:K` asks "was K pressed since the previous tick?" — a key *tap*
seen exactly once, even between two LOOP ticks at slow speed.
`KEYEV:LAST` is the typing-friendly read: the **name** of the most
recently pressed key as a string (`""` if none this tick). Typewriter
programs are `KEYEV:LAST → print/display`.

**MOUSE — position and buttons** → int

`MOUSE:X`, `MOUSE:Y` — the pointer's position in screen pixels
(0..63, 0..63; the same 64×64 grid the `gfx` commands draw on).
`MOUSE:L`, `MOUSE:M`, `MOUSE:R` — button held (1/0). `MOUSE:CLK` —
"was the mouse clicked since the previous tick?" (1/0). The mouse is
live only while the pointer is over the COMPUTER tab's screen canvas.

**TIME — the machine's clock** → int (SEC: number)

| Channel | Meaning |
| --- | --- |
| `TIME:TICKS` | ticks executed before this one (0 on the first) |
| `TIME:MS` | whole milliseconds since the machine's clock started |
| `TIME:SEC` | seconds since start, fractional — a `number` |
| `TIME:DT` | ms since the *previous* executed tick — the frame time |

`TIME:MS`/`SEC` restart from zero at RESET (a reboot restarts the
clock); `TIME:DT` is the real spacing of ticks, exactly what
physics-style programs should multiply by
(velocity × dt). `TIME:TICKS` counts *executed* ticks — halted ticks
count, a paused machine's don't.

**Lenient reads**: an unknown device or channel reads int 0. Input
hardware never errors — it just has nothing to say. (A typo'd channel
name is therefore silent; double-check names when an input seems dead.)

## 10. The screen: drawing with `gfx`

The machine's display is a **64×64 pixel** canvas, each pixel one of
**16 fixed colors**. Pixels are addressed (0,0) top-left → (63,63)
bottom-right — integers only; out-of-range coordinates are clipped
silently (drawing half off-screen draws the visible half).

All drawing goes through `gfx` nodes — one command per node per tick.
Commands of a tick execute **in emission order** (painter's algorithm:
later commands draw over earlier ones), *after* the tick commits.

| Op | Ports | Command |
| --- | --- | --- |
| `cls` | `in` fire | clear the whole screen to color 0 (black) |
| `pen` | `in` color (int 0..15) | set the drawing color for all commands emitted after this one |
| `px` | `A` x, `B` y | one pixel |
| `rect` | `A` x, `B` y, `C` w, `in` h | filled rectangle at (x,y), size w×h (w or h < 1 draws nothing) |
| `line` | `A` x1, `B` y1, `C` x2, `in` y2 | straight line |
| `circle` | `A` cx, `B` cy, `C` r | circle outline (r=0 → the center pixel) |
| `text` | `A` x, `B` y, `in` string | text at (x,y), 5×7-pixel font, 6 pixels per character |

**The pen model.** Commands carry no color. Everything draws with the
machine's *current pen* — default **7** (near-white), changed by a `pen`
command. The pen change takes effect for commands emitted *after* it,
even within the same tick: order `pen 8 → rect` in one tick and the
rectangle is red.

The palette (PICO-8-inspired):

| idx | color | idx | color | idx | color | idx | color |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 0 | black | 4 | brown | 8 | red | 12 | blue |
| 1 | dark navy | 5 | slate | 9 | orange | 13 | lavender |
| 2 | maroon | 6 | grey | 10 | yellow | 14 | pink |
| 3 | dark green | 7 | **near-white** | 11 | green | 15 | peach |

*(7 = near-white is the default pen.)*

The screen persists between ticks — draw once, and the picture stays
until another command changes it. RESET clears to black and restores the
default pen.

## 11. The XY plotter

The `xy` node (A = x, B = y, both numeric) moves the machine's plotter:
a pen whose position persists across ticks. The COMPUTER tab draws the
trail of positions — connect a sequence of points and you have drawn a
curve, driven by your program instead of by `gfx`.

It shines next to input hardware: steer the plotter with the arrow keys
and the trail *is* the game — [§15.3](#153-steer-with-the-keys) builds
it. The current position shows in the console readout; RESET parks it.

## 12. The disk: the `file` node

The machine's storage is a virtual **disk** — a tree of directories and
files living in the machine's memory. It never touches your real
computer's filesystem.

**Paths** are `/`-separated from the disk's root (a leading `/` is
optional — `docs/data.bin` and `/docs/data.bin` are the same path).
`//` and trailing `/` are tolerated, `.` is skipped, and `..` pops one
segment but never climbs above the root (`/..` = `/`). Paths are
absolute — there is no "current directory".

**Files** come in two kinds, chosen by the data you write:

| `file write` data | File kind | `file read` returns |
| --- | --- | --- |
| a **string** | text | that string |
| a **list** of ints 0..255 | binary | the same list of ints |

Anything else on the B port is refused (`ERROR: FWRITE - data must be a
string or a list of bytes (int 0..255)`).

**Reading vs mutating.** `read`, `list`, `exists` resolve against the
disk as of tick start — a file written this tick is invisible to a
same-tick read (the same discipline as `read`/`write` on variables).
Mutations (`write`, `delete`, `rename`, `mkdir`) validate immediately
but **commit after the tick**, in order.

**Persistence.** The disk survives RESET (a reboot does not format the
disk — files persist), program loads and swaps. A page reload is the
only wipe: the disk lives in the machine's RAM.

Typical round trip (see [§15.5](#155-files-on-disk)):

```
"/docs/hello.txt" ──A──( file write )←B─ "HELLO VFS"
"/docs"           ──A──( file list )──→ print      ; ["hello.txt"]
"/docs/hello.txt" ──A──( file read )──→ print      ; "HELLO VFS"
```

## 13. Tick-by-tick: a full worked example

Take the counter — the smallest stateful program:

```
 (read x)──A──( + )──( write x )
 ( 1 )────B──↗          │
 (read x)────────────→ (display x)
```

Nodes: `read` x → add's A; `value` 1 → add's B; add → `write` x; a
second `read` x → `display` x. Press LOOP at ×1 (200 ms per tick) and
watch the STAGE: x climbs 0, 1, 2, 3, …

What happens each tick:

1. **Tick start.** Both `read x` nodes snapshot the variable: tick 1
   reads x = 0.
2. **Seeding.** The sources produce: `read x` → 0 (twice), `value` → 1.
3. **Propagation.** Wires light up. The add receives A=0, B=1 — both
   inputs complete — and fires, producing the int 1. The display
   receives 0 (the tick-start value!) and fires, showing x = 0 on the
   STAGE this tick.
4. **Settling.** The `write x` node has its input; the wave ends.
5. **Commit.** x becomes 1. The next tick reads 1, displays 1, and
   writes 2.

Two deep rules are visible here:

- **The display lags one tick behind the write** — because `read`
  snapshotted the *old* x. The register shows x "as the tick saw it".
  This read-then-write ordering is exactly what makes the counter count
  and not compound.
- **The two `read x` nodes are independent snapshots of the same value**
  — consistent within the tick (both read 0), because state exists at
  tick boundaries.

## 14. The execution model in depth

For when programs surprise you. Nothing here is *needed* for the
tutorial programs — but this is the whole truth of the machine.

**One tick, in order.**

1. Sources are seeded: `value` nodes with their configured constants,
   `read`/`in` with state/hardware **snapshots taken now** (tick start),
   `label` nodes always with their name string.
2. Values propagate in a breadth-first wave — each node fires the
   moment all *required* inputs have arrived (a `jumpif`'s optional B
   never blocks it), and each node fires **at most once per tick**.
3. The first **error aborts the tick** — the rest of the wave does not
   run. (Effects already emitted *do* land: a `write` that fired before
   a later divide-by-zero still commits. The machine never rolls back a
   tick; it just doesn't continue it.)
4. After the wave: writes, stores, disk mutations, display registers,
   xy, and gfx commands commit. A jump taken this tick becomes the new
   location.

**Halt.** A flow program whose region finishes without jumping halts:
the location is "nowhere", every further tick is a no-op (no errors, no
state changes), and RESET re-arms from the entry label. A tick that
*errors* keeps the current location — the region retries next tick,
which is why a wiring bug under LOOP surfaces as the same error message
each tick.

**Dataflow programs** (no labels) run the entire graph every tick and
never halt; there is no location to lose.

**Determinism within a tick.** Node firing order is the wave order
(BFS), so "which of two same-name writes wins" has a definite answer:
the one that fires later. Across ticks, everything is driven by the
tick-start snapshots — same state, same input, same result.

**Cycles are refused.** A wire cycle (a node transitively feeding
itself) is the one structural error checked before execution:
`ERROR: CIRCULAR DEPENDENCY`. Loops in *time* are fine (that's what
jumps are for); loops in *data flow* are not.

**Duplicate labels are refused** (`ERROR: LABEL - duplicate name "X"`) —
the jump namespace must stay unique.

**Live edits.** Loading or editing a program does not reset the machine:
variables, memory, the screen and the disk persist; the program's
location survives while its label still exists, otherwise it re-arms
from the new program's entry. Editing a running machine is the
debugger's best friend: watch the error, rewire, watch the next tick.

**The clock.** LOOP speeds: ×1 = 200 ms/tick, ×4 = 50 ms, ×12 = 16 ms
(~60 ticks/s), MAX = as many ticks as fit in a small synchronous budget
per cycle, yielding to keep the page responsive. RUN is always exactly
one tick. `TIME:DT` reports the actual spacing.

---

## 15. Complete programs to build

Five programs, each fully specified — reproduce them by placing nodes
at the given coordinates and adding the listed wires. All of them also
exist in the LIBRARY (names in parentheses), so you can load the
reference version and compare.

### 15.1 A counter (library: `counter`)

**Goal**: a variable that grows by 1 every tick. The seed of every
simulation.

| # | Node | Kind | Position | Config |
| --- | --- | --- | --- | --- |
| 1 | rx | `read` | 100, 200 | name `x` |
| 2 | one | `value` | 100, 320 | int 1 |
| 3 | add | `operator` | 280, 260 | op `add` |
| 4 | wx | `write` | 460, 260 | name `x` |
| 5 | rx2 | `read` | 100, 420 | name `x` |
| 6 | dx | `display` | 280, 420 | name `x` |

| Wire | From | To (port) |
| --- | --- | --- |
| c1 | rx | add (A) |
| c2 | one | add (B) |
| c3 | add | wx |
| c4 | rx2 | dx |

**Run**: LOOP at ×1. The STAGE shows x climbing 0, 1, 2, 3… (the
display lags one tick behind the committed variable — see
[§13](#13-tick-by-tick-a-full-worked-example) for why).

**Try**: change `one`'s value to 2 (double-count). Change the add to
`multiply` (powers of 2 — watch the circle grow). Reset with RESET.

### 15.2 A while loop (library: `while`)

**Goal**: `x := x + 1` while `x < 5`, then halt with a readout. The
canonical flow program — three labeled regions.

| # | Node | Kind | Position | Config |
| --- | --- | --- | --- | --- |
| 1 | lstart | `label` | 80, 340 | name `START` |
| 2 | rx1 | `read` | 240, 300 | name `x` |
| 3 | five | `value` | 240, 180 | int 5 |
| 4 | cmp | `operator` | 420, 260 | op `lt` |
| 5 | jif | `jumpif` | 600, 260 | — |
| 6 | lbody | `label` | 80, 520 | name `BODY` |
| 7 | rx2 | `read` | 240, 520 | name `x` |
| 8 | one | `value` | 240, 640 | int 1 |
| 9 | inc | `operator` | 420, 580 | op `add` |
| 10 | wx | `write` | 600, 580 | name `x` |
| 11 | jmp | `jump` | 780, 580 | — |
| 12 | lend | `label` | 80, 740 | name `END` |
| 13 | rx3 | `read` | 240, 740 | name `x` |
| 14 | dx | `display` | 420, 740 | name `x` |

| Wire | From | To (port) | Meaning |
| --- | --- | --- | --- |
| c1 | lstart | rx1 | START owns the test |
| c2 | rx1 | cmp (A) | left operand |
| c3 | five | cmp (B) | right operand |
| c4 | cmp | jif | condition (in) |
| c5 | lbody | jif (A) | true → BODY |
| c6 | lend | jif (B) | false → END |
| c7 | lbody | rx2 | BODY owns the increment |
| c8 | rx2 | inc (A) | |
| c9 | one | inc (B) | |
| c10 | inc | wx | x := x + 1 |
| c11 | inc | jmp | activation after the write |
| c12 | lstart | jmp (A) | back to START — the loop |
| c13 | lend | rx3 | END owns the readout |
| c14 | rx3 | dx | |

Note the wiring idiom: the wires **out of a label** say what its region
*does* (c1: "START begins by reading x"), while wires **into a jump's
A/B** merely *name* a destination (c5/c6/c12: target wires never
activate the label's region).

**Run**: RUN twelve times (or LOOP for a second or two) and watch the
control-location readout walk START → BODY → START → … — one full
iteration is **two ticks** (the test, then the body) — until the test
x < 5 fails, the location moves to END, the STAGE shows x = 5, and the
program halts — the clock keeps ticking silently. RESET to run again.

**Try**: raise `five` to 9. Delete wire c6 — now a false test halts the
program with no readout (the optional-B rule).

### 15.3 Steer with the keys (library: `keymove`)

**Goal**: the XY plotter follows the arrow keys. Input hardware →
state → plotter, the seed of every game.

| # | Node | Kind | Position | Config |
| --- | --- | --- | --- | --- |
| 1 | kright | `in` | 100, 200 | `KEY:RIGHT` |
| 2 | rx | `read` | 100, 320 | name `x` |
| 3 | add | `operator` | 280, 260 | op `add` |
| 4 | wx | `write` | 460, 260 | name `x` |
| 5 | rx2 | `read` | 100, 420 | name `x` |
| 6 | dx | `display` | 280, 420 | name `x` |
| 7 | mid | `value` | 100, 540 | int 32 |
| 8 | xy | `xy` | 280, 540 | — |

| Wire | From | To (port) |
| --- | --- | --- |
| c1 | kright | add (A) |
| c2 | rx | add (B) |
| c3 | add | wx |
| c4 | rx2 | dx |
| c5 | rx2 | xy (A) |
| c6 | mid | xy (B) |

**Run**: LOOP at ×12, switch to the **COMPUTER** tab, hold **→**. The
plotter draws rightward; release and it stops. `KEY:RIGHT` is a level
read (1 while held, 0 otherwise), so `x + KEY:RIGHT` is "x, plus one
while the key is down". Like a display register, the plotter sees x at
tick start — the trail runs one tick behind the committed variable,
which is exactly the [§13](#13-tick-by-tick-a-full-worked-example) lag.

**Try**: add `KEY:LEFT` with a subtract for two-way steering (mirror
the add with an `sub` operator). Swap `KEY:RIGHT` for `KEYEV:RIGHT`
(tap-to-step: edge, not level). Add `KEY:UP`/`KEY:DOWN` writing a `y`
variable into xy's B.

### 15.4 An array machine (library: `array`)

**Goal**: use computed addresses — memory as an array. Each tick:
`mem[i] := 2·i`, then `i := i + 1`, and show `mem[i]`.

| # | Node | Kind | Position | Config |
| --- | --- | --- | --- | --- |
| 1 | ri | `read` | 100, 200 | name `i` |
| 2 | two | `value` | 100, 320 | int 2 |
| 3 | mul | `operator` | 280, 260 | op `multiply` |
| 4 | st | `store` | 460, 260 | — |
| 5 | ri2 | `read` | 100, 420 | name `i` |
| 6 | one | `value` | 100, 540 | int 1 |
| 7 | inc | `operator` | 280, 480 | op `add` |
| 8 | wi | `write` | 460, 480 | name `i` |
| 9 | ld | `load` | 460, 620 | — |
| 10 | dm | `display` | 640, 620 | name `m` |

| Wire | From | To (port) |
| --- | --- | --- |
| c1 | ri | mul (A) |
| c2 | two | mul (B) |
| c3 | mul | st (B) |
| c4 | ri | st (A) |
| c5 | ri2 | inc (A) |
| c6 | one | inc (B) |
| c7 | inc | wi |
| c8 | ri | ld (A) |
| c9 | ld | dm |

The `read i` node feeds **three** consumers (mul, store, load) — one
source, many wires, all delivering the same tick-start snapshot.

**Run**: LOOP. Watch the STAGE's **memory panel**: cells 0, 1, 2, 3…
fill with 0, 2, 4, 6, 8… while `i` climbs. The `m` register reads `0`
every tick — and that is the lesson: its `load` snapshots `mem[i]` at
tick start, *before* this tick's `store` lands, and by the next tick
`i` has already moved on to the next cell. The load is always one step
ahead of the writes — the same snapshot discipline as [§13](#13-tick-by-tick-a-full-worked-example),
sharpened.

**Try**: change `two` to a list and store the *list* into a cell (any
value fits a cell — the STAGE shows it). Compute the address as
`i + 10` (an `add` into the load's A) to park the walk at cell 10.

### 15.5 Files on disk (library: `vfs`)

**Goal**: write a file, then read the directory and the file back.

| # | Node | Kind | Position | Config |
| --- | --- | --- | --- | --- |
| 1 | p1 | `value` | 100, 200 | string `/docs/hello.txt` |
| 2 | t1 | `value` | 100, 320 | string `HELLO VFS` |
| 3 | fw | `file` | 300, 260 | op `write` |
| 4 | p2 | `value` | 100, 460 | string `/docs` |
| 5 | fl | `file` | 300, 460 | op `list` |
| 6 | pr | `print` | 480, 460 | — |
| 7 | p3 | `value` | 100, 580 | string `/docs/hello.txt` |
| 8 | fr | `file` | 300, 580 | op `read` |
| 9 | pr2 | `print` | 480, 580 | — |

| Wire | From | To (port) |
| --- | --- | --- |
| c1 | p1 | fw (A) |
| c2 | t1 | fw (B) |
| c3 | p2 | fl (A) |
| c4 | fl | pr |
| c5 | p3 | fr (A) |
| c6 | fr | pr2 |

**Run**: press **RUN once**. The ERROR strip reports:

```
ERROR: FLIST - no such directory "/docs"
```

and the tick aborts there — *but the write committed*: `list` and
`read` resolved against the tick-start disk, which had no `/docs`
before this tick's `write` created it (missing parent directories are
created automatically). Effects that fired before the error land;
the error just stops the rest of the wave. Press **RUN again** — now
the disk has the file, nothing errors, and the OUTPUT strip prints:

```
["hello.txt"]
"HELLO VFS"
```

That one extra press is the read/write discipline made visible: reads
see tick start, mutations commit at tick end.

**Try**: add a `file exists` node on `/docs/hello.txt` (int 1). Write a
list `[1, 2, 3]` instead of a string — the file becomes *binary*, and
reading it back prints the same list. RESET the machine and RUN: the
file is still there (the disk survives reboots). Only a page reload
wipes it.

## 16. Saving and loading programs

Programs live as files in the machine's native **`.pol`** format — a
compact binary serialization that stores the complete editable program:
every node's kind, id, configuration and exact canvas position, every
wire with its port, and the program's metadata (name, description). No
screenshots, no flattening: saving and reopening a program is
lossless, and what you save is byte-for-byte what you export. (The full
format specification lives in `docs/SCS-FORMAT.md`.)

From the top bar:

| Button | Action |
| --- | --- |
| **LIBRARY** | Browse the built-in applications (GETTING STARTED through OPERATING SYSTEMS) and MY PROGRAMS. Selecting one loads its actual `.pol` program into the editor — fully inspectable and editable. |
| **OPEN** | Import any `.pol` file from your real computer into the editor. Malformed or future-version files are rejected with an error in the ERROR strip — never partially loaded. |
| **SAVE** | Update the current program's record in MY PROGRAMS (browser-local IndexedDB storage). For a built-in or freshly opened program this opens SAVE AS — built-ins are read-only. |
| **SAVE AS** | Store the current program under a name in MY PROGRAMS. |
| **EXPORT** | Download the current program as a `.pol` file. |

The provenance marker next to the program name tells you where the
canvas came from: `◆` saved in MY PROGRAMS, `▣` built-in (read-only —
SAVE AS your own copy), `▤` opened from disk, `○` unsaved.

MY PROGRAMS is per-browser (IndexedDB) and never mixes with the
built-in library. Built-in applications live under the machine's
`pol/` directory as read-only `.pol` files plus a manifest (name,
description, category, file) — the library you browse in LIBRARY.

## 17. Error catalog and troubleshooting

Errors print in the bottom ERROR strip, one format:
`ERROR: NAME - what went wrong`. The first error of a tick aborts the
tick (nodes that already fired keep their effects); under LOOP, a
persistent wiring bug repeats its message every tick — that repetition
is your spotlight.

| Message | Meaning | Fix |
| --- | --- | --- |
| `CIRCULAR DEPENDENCY` | A node transitively feeds itself through wires | Data loops are impossible — restructure, or loop in *time* with jump |
| `ADD - ... expected number` (any operator) | Non-numeric operand for a numbers-only op | Feed `read`/`value` numbers; remember unknown variables read int 0, strings are not numbers |
| `DIVIDE BY ZERO` | `divide` with B = 0 | Guard: `if`/`gt` on the divisor, or add 1 |
| `IF - invalid condition (need number)` | `if`'s `in` port got a string/list | The condition must be a number (1/0 from comparisons is idiomatic) |
| `JUMP - unknown target "X"` | `A` names a label that doesn't exist | Check the label's name (and that the label node exists) |
| `JUMP - invalid target (need label name string)` | `A` is not a string | Wire a `label` node (or a string value) into A |
| `JUMPIF - ...` (same forms) | as JUMP, for `jumpif` | — |
| `LOAD/STORE - invalid address (need integer >= 0 or a string name)` | Address is negative, fractional or a list | Addresses are non-negative ints or strings |
| `X - waiting for N input(s)` | The tick ended with a node still missing inputs | Trace the wires: something upstream didn't fire. The node name says who (`ADD`, `LOAD`, `JUMPIF`…) |
| `X - no input` | A `write`/`print`/`display` never received anything | Wire something into its `in` port |
| `GFX PX/RECT/... - invalid coordinate (need integer)` | Non-integer coordinate (e.g. a `number` 3.5) | Round with int arithmetic; coordinates are integers |
| `GFX PEN - invalid color (need int 0..15)` | Pen out of palette range | Use 0..15 |
| `GFX TEXT - need a string value` | The `text` `in` port got a non-string | Convert: concatenate, or print numbers instead |
| `FREAD - no such file "x"` (and the other F* messages) | Disk operation failed on that path | `exists` checks first; see [§12](#12-the-disk-the-file-node) for each case |
| `FWRITE - data must be a string or a list of bytes (int 0..255)` | Write data is neither a string nor a list of 0..255 ints | Lists of ints become binary files |
| `LABEL - duplicate name "X"` | Two labels share a name | Rename — the jump namespace must be unique |
| `ERROR: SCS - ...` | An opened `.pol` file is malformed/corrupt/an unsupported version | The file is refused; the canvas is untouched |

**Frequently asked**:

- *Nothing happens under LOOP, no errors.* Either the program halted
  (a flow program whose region didn't jump — RESET re-arms it) or it
  runs a region that only reads/displays values you haven't wired to
  anything observable. Check the control-location readout on the
  COMPUTER tab.
- *My key input reads 0.* Keyboard input reaches the machine only on
  the **COMPUTER** tab. Also check the channel spelling (`KEY:RIGHT`).
- *My `read` shows the old value after a write.* By design — reads
  snapshot at tick start ([§13](#13-tick-by-tick-a-full-worked-example)).
  The new value appears next tick.
- *The same-name write wins by...* — the write that fires **last** in
  the tick. If order matters, put the two writes in different regions.
- *Wires vanish when I drag a new one into a port.* One wire per input
  port — the new one replaced the old.
- *I deleted a node and its wires are gone too.* Wires live between
  nodes; deleting an endpoint removes its wires.

## 18. Quick reference card

**The 16 node kinds** (ports in parentheses; `(→)` = has an output):

| Kind | Group | Ports | One line |
| --- | --- | --- | --- |
| `value` | VALUES | — (→) | a constant: int, number, string, list |
| `read` | STATE | — (→) | variable value at tick start (unset = 0) |
| `write` | STATE | in | set a variable (commits after the tick) |
| `load` | STATE | A (→) | read by address: int→cell, string→variable |
| `store` | STATE | A, B | write by address (commits after the tick) |
| `operator` | COMPUTE | A, B (→) | add sub multiply divide lt gt eq neq |
| `if` | COMPUTE | in, A, B (→) | output A if cond ≠ 0 else B |
| `file` | DISK | per op (→) | read write delete rename mkdir list exists |
| `label` | CONTROL | — (→) | region name; first label = entry |
| `jump` | CONTROL | in, A | continue at label A next tick |
| `jumpif` | CONTROL | in, A, B | jump to A if cond ≠ 0, else B (B optional) |
| `in` | INPUT | — (→) | KEY: KEYEV: MOUSE: TIME: channels |
| `print` | OUTPUT | in | append to the OUTPUT strip |
| `display` | OUTPUT | in | named STAGE register, persists |
| `xy` | OUTPUT | A, B | move the plotter (x, y) |
| `gfx` | SCREEN | per op | cls pen px rect line circle text |

**Operator typing**: int∘int → int (`divide` only when exact);
anything with a `number` → number; comparisons → int 1/0; `add` also
concatenates string+string and list+list.

**Hardware channels**: `KEY:` RIGHT LEFT UP DOWN SPACE A–Z 0–9 (held);
`KEYEV:` LAST (name string) or a key (pressed this tick);
`MOUSE:` X Y L M R CLK; `TIME:` TICKS MS SEC DT. Unknown → int 0.

**Screen**: 64×64, ints (0,0)–(63,63), 16-color palette, default pen 7
(near-white), painter's order, out-of-bounds clipped.

**Tick**: sources seed (read/in snapshot at tick start) → wave fires
nodes → first error aborts → writes/stores/disk/gfx/xy commit → jump
becomes the new location.

**Editor**: double-click = edit node / add from palette; drag from a
node's right-edge port to wire; one wire per input port; Delete =
remove selection; Ctrl/⌘+Enter = RUN; RESET = reboot (state cleared,
disk kept); CLR = empty the canvas.

**Files**: LIBRARY (built-ins + MY PROGRAMS), OPEN / SAVE / SAVE AS /
EXPORT — the `.pol` format, lossless and byte-stable.

---

*POLIAC v0.2 — the node kinds, ports and behaviors in this
document are the machine's instruction set (implementation:
`src/shape-computer/isa.ts`, verified by the test suites in
`scripts/`). When the machine grows, this document grows with it.*



