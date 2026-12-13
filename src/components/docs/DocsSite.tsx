"use client";

// The POLIAC documentation site: one long page, 18 sections, sidebar
// navigation with scroll spy. Visual examples are live: the Runners
// execute the machine's own evaluator, and every diagram is drawn with
// the machine's own shapes and colors.

import { useEffect, useState } from "react";
import { evaluate } from "@/shape-computer/evaluator";
import type { GfxCmd } from "@/shape-computer/types";
import { NodeCanvas, useTickWave } from "./canvas";
import { Runner } from "./runner";
import {
  Anatomy, ChannelCards, CycleDemo, EditorMap, ErrorStrip, FileOpCards,
  Fig, GfxOpCards, NodeGallery, OpsRow, PaletteGrid, PenDemo, ProvMarkers,
  ScreenFrame, StateDoors, TabsMap, TickStepper, TypePlay, WireRules,
  BusDiagram, ChipDiagram,
} from "./visuals";
import {
  arrayMachine, arrayPattern, counter, keymove, onePlusOne, typewriter,
  vfs, whileLoop,
} from "./programs";
import "./docs.css";

const TOC = [
  ["s1", "The machine in one minute"],
  ["s2", "Your first program: 1 + 1"],
  ["s3", "Core concepts"],
  ["s4", "The editor"],
  ["s5", "Values and types"],
  ["s6", "The node reference"],
  ["s7", "Variables and memory"],
  ["s8", "Control flow"],
  ["s9", "Input hardware"],
  ["s10", "The screen"],
  ["s11", "The XY plotter"],
  ["s12", "The disk"],
  ["s13", "Tick by tick: a counter"],
  ["s14", "The execution model"],
  ["s15", "Complete programs"],
  ["s16", "Saving and loading"],
  ["s17", "Error catalog"],
  ["s18", "Quick reference card"],
] as const;

function Sec({ id, n, title, children }: {
  id: string; n: string; title: string; children: React.ReactNode;
}) {
  return (
    <section className="pd-sec" id={id}>
      <h2 className="pd-h2"><span className="pd-num">{n}</span>{title}</h2>
      {children}
    </section>
  );
}

const AZ = Array.from({ length: 26 }, (_, i) => String.fromCharCode(65 + i));

// example screen scenes for §10, drawn by the real rasterizer
const SCENE_SHAPES: GfxCmd[] = [
  { op: "cls" },
  { op: "pen", color: 12 }, { op: "circle", cx: 20, cy: 22, r: 12 },
  { op: "pen", color: 9 }, { op: "rect", x: 38, y: 36, w: 18, h: 14 },
  { op: "pen", color: 11 }, { op: "line", x1: 4, y1: 58, x2: 60, y2: 58 },
  { op: "pen", color: 14 }, { op: "px", x: 32, y: 8 },
  { op: "pen", color: 10 }, { op: "px", x: 34, y: 10 },
];
const SCENE_TEXT: GfxCmd[] = [
  { op: "cls" },
  { op: "pen", color: 7 }, { op: "text", x: 6, y: 10, s: "POLIAC" },
  { op: "pen", color: 11 }, { op: "text", x: 6, y: 26, s: "64x64" },
  { op: "pen", color: 8 }, { op: "text", x: 6, y: 42, s: "PIXELS" },
];
const SCENE_TRAIL: GfxCmd[] = [
  { op: "cls" },
  { op: "pen", color: 13 },
  { op: "circle", cx: 8, cy: 40, r: 3 },
  { op: "circle", cx: 16, cy: 28, r: 3 },
  { op: "circle", cx: 26, cy: 20, r: 3 },
  { op: "circle", cx: 38, cy: 20, r: 3 },
  { op: "circle", cx: 48, cy: 28, r: 3 },
  { op: "circle", cx: 54, cy: 40, r: 3 },
];

export default function DocsSite() {
  const [active, setActive] = useState<string>("s1");

  // scroll spy
  useEffect(() => {
    const obs = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) setActive(e.target.id);
        }
      },
      { rootMargin: "-20% 0px -70% 0px" },
    );
    for (const [id] of TOC) {
      const el = document.getElementById(id);
      if (el) obs.observe(el);
    }
    return () => obs.disconnect();
  }, []);

  return (
    <div className="pdocs">
      <header className="pd-top">
        <span className="pd-brand"><span className="pd-brand-dot" />POLIAC</span>
        <span className="pd-top-meta">DOCUMENTATION · v0.2</span>
        <span className="pd-spacer" />
        <a
          className="pd-toplink"
          href="https://gochan562.github.io/POLIAC/"
          target="_blank"
          rel="noreferrer"
        >
          OPEN THE MACHINE
        </a>
      </header>

      <nav className="pd-side">
        <div className="pd-side-hdr">CONTENTS</div>
        <div className="pd-toc">
          {TOC.map(([id, t], i) => (
            <a key={id} href={`#${id}`} className={active === id ? "is-on" : ""}>
              <span className="pd-toc-n">{String(i + 1).padStart(2, "0")}</span>{t}
            </a>
          ))}
        </div>
      </nav>

      <div className="pd-main">
        <nav className="pd-mtoc">
          {TOC.map(([id, t], i) => (
            <a key={id} href={`#${id}`} className={active === id ? "is-on" : ""}>
              {i + 1}· {t.split(":")[0]}
            </a>
          ))}
        </nav>

        <div className="pd-wrap">
          {/* ------------------------------------------------ hero */}
          <div className="pd-hero">
            <div className="pd-hero-kicker">LANGUAGE DOCUMENTATION</div>
            <h1>A programmable computer<br />whose programs are drawings.</h1>
            <p className="pd-hero-sub">
              POLIAC has state, memory, a screen, a disk, input hardware and a
              clock, but it has no text syntax. Instead of writing code, you
              draw your program as a two-dimensional diagram of nodes connected
              by wires, and the machine executes the diagram.
            </p>
            <div className="pd-hero-cta">
              <a className="pd-toplink" style={{ color: "var(--p-go)", borderColor: "rgba(74,222,128,0.5)" }} href="#s2">START THE TUTORIAL</a>
              <a className="pd-toplink" href="#s6">NODE REFERENCE</a>
              <a className="pd-toplink" href="#s15">COMPLETE PROGRAMS</a>
            </div>
          </div>

          <Fig caption="This whole page is interactive. Press RUN on any example: the figures run the machine's real evaluator, so every tick behaves exactly like the editor.">
            <div className="pd-fig-body">
              <HeroWave />
            </div>
          </Fig>

          {/* ------------------------------------------------ §1 */}
          <Sec id="s1" n="§01" title="The machine in one minute">
            <p className="pd-lead">
              The POLIAC is two screens. Programs are made in one of them and
              run in the other.
            </p>
            <TabsMap />
            <p className="pd-p">The mental model is electricity in a circuit:</p>
            <div className="pd-grid2">
              <div className="pd-card">
                <div className="pd-card-t"><span style={{ color: "#22c55e" }}>●</span> NODE</div>
                <div className="pd-card-d">A component: a constant, an addition, a variable write, a drawing command, a logic gate, a chip. There are 26 kinds. That is the entire instruction set.</div>
              </div>
              <div className="pd-card">
                <div className="pd-card-t"><span style={{ color: "#475569" }}>⌁</span> WIRE</div>
                <div className="pd-card-d">Carries a value from a node&apos;s output to another node&apos;s input port. One wire per input port.</div>
              </div>
              <div className="pd-card">
                <div className="pd-card-t"><span style={{ color: "#fbbf24" }}>◔</span> TICK</div>
                <div className="pd-card-d">The unit of execution. Each tick, values flow left to right; nodes fire when their inputs are complete, like bulbs lighting up in sequence.</div>
              </div>
              <div className="pd-card">
                <div className="pd-card-t"><span style={{ color: "#4ade80" }}>▤</span> STATE</div>
                <div className="pd-card-d">Variables, memory cells, the screen, the disk. State persists from tick to tick. That persistence turns a circuit into a computer.</div>
              </div>
            </div>
            <p className="pd-p">
              Press <span className="pd-kbd">RUN</span> and the machine executes
              exactly one tick, and you can watch the values travel. Press
              <span className="pd-kbd"> LOOP</span> and it ticks continuously at
              the selected speed. That is the whole runtime.
            </p>
          </Sec>

          {/* ------------------------------------------------ §2 */}
          <Sec id="s2" n="§02" title="Your first program: 1 + 1">
            <p className="pd-lead">
              Open the PROGRAM tab. You will build the smallest possible
              program: two constants flow into an addition, which flows into a
              print.
            </p>
            <div className="pd-step">
              <div className="pd-step-n">1</div>
              <div className="pd-step-b">
                <div className="pd-step-t">Place the nodes</div>
                <div className="pd-step-d">
                  In the left palette, find the groups VALUES, COMPUTE and
                  OUTPUT. Double-click an entry (or drag it onto the canvas) to
                  place a node. Place two <span className="pd-code">1</span>
                  values, one <span className="pd-code">+</span> operator and
                  one PRINT.
                </div>
              </div>
            </div>
            <div className="pd-step">
              <div className="pd-step-n">2</div>
              <div className="pd-step-b">
                <div className="pd-step-t">Check the constants</div>
                <div className="pd-step-d">
                  Double-click a value node to open its edit modal. Both
                  default to the int 1, so there is nothing to change yet.
                </div>
              </div>
            </div>
            <div className="pd-step">
              <div className="pd-step-n">3</div>
              <div className="pd-step-b">
                <div className="pd-step-t">Wire it</div>
                <div className="pd-step-d">
                  Every source node has a small output port circle on its right
                  edge. Press the mouse down on it and drag to the target node.
                  The add operator has two input ports, A on top and B on the
                  bottom.
                </div>
              </div>
            </div>
            <div className="pd-step">
              <div className="pd-step-n">4</div>
              <div className="pd-step-b">
                <div className="pd-step-t">Run</div>
                <div className="pd-step-d">
                  Press <span className="pd-kbd">RUN</span> (or
                  <span className="pd-kbd">Ctrl</span>/<span className="pd-kbd">⌘</span>
                  +<span className="pd-kbd">Enter</span>). The wires light up,
                  the add fires, and the OUTPUT strip prints 2.
                </div>
              </div>
            </div>
            <Runner uid="one-plus-one" title="1 + 1 · a real POLIAC program" program={onePlusOne()} note="press RUN: one tick" />
            <div className="pd-note">
              <span className="pd-note-tag">TRY IT</span>
              Open <strong>LIBRARY</strong> in the top bar and select
              <strong> 1+1</strong> from GETTING STARTED. That loads the same
              program from the machine&apos;s native <span className="pd-code">.pol</span> file
              format. The program you just built by hand is a real stored file.
            </div>
            <p className="pd-p">
              That is a POLIAC program. Everything else in this document is
              more nodes, more state, and the rules of the tick. But this is
              the shape of all of them: <strong>sources feed compute, compute
              feeds sinks.</strong>
            </p>
          </Sec>

          {/* ------------------------------------------------ §3 */}
          <Sec id="s3" n="§03" title="Core concepts">
            <h3 className="pd-h3">Nodes</h3>
            <p className="pd-p">A node has four properties:</p>
            <Anatomy />

            <h3 className="pd-h3">Ports</h3>
            <p className="pd-p">
              Ports are the little circles where wires land. The port names are
              always the same five: <span className="pd-code">A</span>,
              <span className="pd-code">B</span>, <span className="pd-code">C</span>,
              <span className="pd-code">in</span> (inputs) plus the single
              unnamed output on the right edge. What each port means depends on
              the node kind: the add operator uses A = left operand and B =
              right operand, while the <span className="pd-code">if</span> node
              uses in = condition, A = then-value, B = else-value.
            </p>
            <WireRules />

            <h3 className="pd-h3">Ticks</h3>
            <p className="pd-p">One tick, in order:</p>
            <div className="pd-step">
              <div className="pd-step-n">1</div>
              <div className="pd-step-b">
                <div className="pd-step-t">Seed</div>
                <div className="pd-step-d">Every source node produces its value: constants as configured, reads and inputs from the machine&apos;s state and hardware at tick start.</div>
              </div>
            </div>
            <div className="pd-step">
              <div className="pd-step-n">2</div>
              <div className="pd-step-b">
                <div className="pd-step-t">Propagate</div>
                <div className="pd-step-d">Values travel wire by wire. Each node fires the moment all of its required inputs have arrived, and emits its result or effect.</div>
              </div>
            </div>
            <div className="pd-step">
              <div className="pd-step-n">3</div>
              <div className="pd-step-b">
                <div className="pd-step-t">Commit</div>
                <div className="pd-step-d">When the wave settles, state changes (variable writes, memory stores, screen drawing, disk writes) are committed, and the tick ends.</div>
              </div>
            </div>
            <TickStepper />
            <p className="pd-p">
              <span className="pd-code">RUN</span> executes one tick and
              animates it. <span className="pd-code">LOOP</span> ticks
              continuously. Without state, a program like 1+1 gives the same
              answer every tick. Programs <strong>with</strong> state, like a
              counter or a clock, do something different each tick. That is
              where computing begins.
            </p>

            <h3 className="pd-h3">State</h3>
            <p className="pd-p">The machine owns five kinds of persistent state:</p>
            <div className="pd-tablewrap">
              <table className="pd-table">
                <thead><tr><th>state</th><th>written by</th><th>read by</th><th>survives</th></tr></thead>
                <tbody>
                  <tr><td><strong>variables</strong> (named)</td><td><span className="pd-code">write</span>, <span className="pd-code">store</span> (string address)</td><td><span className="pd-code">read</span>, <span className="pd-code">load</span> (string address)</td><td>ticks, edits, program swaps; cleared by RESET</td></tr>
                  <tr><td><strong>memory cells</strong> (numbered 0, 1, 2…)</td><td><span className="pd-code">store</span> (int address)</td><td><span className="pd-code">load</span> (int address)</td><td>same as variables</td></tr>
                  <tr><td><strong>display registers</strong> (named)</td><td><span className="pd-code">display</span></td><td>the STAGE readout</td><td>ticks; cleared by RESET</td></tr>
                  <tr><td><strong>the screen</strong> (64×64 pixels)</td><td><span className="pd-code">gfx</span></td><td>the COMPUTER tab</td><td>ticks; cleared by RESET</td></tr>
                  <tr><td><strong>the disk</strong> (files and folders)</td><td><span className="pd-code">file</span> write/mkdir/…</td><td><span className="pd-code">file</span> read/list/…</td><td>everything except a page reload. Even RESET keeps it</td></tr>
                </tbody>
              </table>
            </div>
            <div className="pd-note">
              <span className="pd-note-tag">RESET IS A REBOOT</span>
              RESET clears variables, memory, the screen and the clock, and
              re-arms your program from its entry point. The disk is
              <strong> not</strong> formatted by a reboot.
            </div>
          </Sec>

          {/* ------------------------------------------------ §4 */}
          <Sec id="s4" n="§04" title="The editor">
            <p className="pd-lead">The PROGRAM tab, element by element.</p>
            <EditorMap />
            <h3 className="pd-h3">Editing</h3>
            <div className="pd-li"><strong>Double-click a node</strong> to edit it: the value of a constant, the name of a variable or channel, the op of an operator, file or gfx node, the type of a value.</div>
            <div className="pd-li"><strong>Select</strong> a node or a wire by clicking it. <span className="pd-kbd">Delete</span> or <span className="pd-kbd">Backspace</span> removes it. Deleting a node removes its wires too. <span className="pd-kbd">Esc</span> deselects.</div>
            <div className="pd-li"><span className="pd-kbd">Ctrl</span>/<span className="pd-kbd">⌘</span> + <span className="pd-kbd">Enter</span> runs one tick from the keyboard.</div>
            <div className="pd-note">
              <span className="pd-note-tag">LIVE EDITS</span>
              While a program is loaded and running, edits are live. The
              machine keeps its variables, the screen and even its position in
              the program. You can re-wire a running machine and watch the next
              tick use the new graph.
            </div>
            <p className="pd-p">
              The COMPUTER tab is the machine&apos;s front panel: the 64×64
              screen, the STAGE (display registers and variables), the XY
              plotter trace, held keys, the mouse, the clock and the disk
              listing. <strong>The keyboard and mouse feed the machine only
              while this tab is showing.</strong> Switch to it to type into
              your program, switch back to PROGRAM to edit. Your typing can
              never turn into editor shortcuts, and vice versa.
            </p>
          </Sec>

          {/* ------------------------------------------------ §5 */}
          <Sec id="s5" n="§05" title="Values and types">
            <p className="pd-lead">
              Every wire carries one value. There are exactly four types.
            </p>
            <TypePlay />
            <div className="pd-tablewrap">
              <table className="pd-table">
                <thead><tr><th>type</th><th>example</th><th>the circle</th><th>color</th></tr></thead>
                <tbody>
                  <tr><td><strong>int</strong></td><td><span className="pd-code">3</span>, <span className="pd-code">0</span>, <span className="pd-code">-17</span></td><td>diameter grows with magnitude, logarithmically</td><td><span style={{ color: "#22c55e" }}>●</span> green</td></tr>
                  <tr><td><strong>number</strong></td><td><span className="pd-code">3.14</span>, <span className="pd-code">-0.5</span></td><td>same sizing rule</td><td><span style={{ color: "#38bdf8" }}>●</span> blue</td></tr>
                  <tr><td><strong>string</strong></td><td><span className="pd-code">&quot;HELLO&quot;</span></td><td>fixed size</td><td><span style={{ color: "#fb923c" }}>●</span> orange</td></tr>
                  <tr><td><strong>list</strong></td><td><span className="pd-code">[1, &quot;a&quot;, [2]]</span></td><td>fixed size</td><td><span style={{ color: "#a78bfa" }}>●</span> purple</td></tr>
                </tbody>
              </table>
            </div>
            <p className="pd-p">
              Lists are true recursive values: a list can hold any values,
              including lists. Printed form: strings appear quoted, lists in
              brackets, numbers are shown rounded to 4 decimals in the console.
            </p>
            <h3 className="pd-h3">Typing rules you will actually meet</h3>
            <div className="pd-li"><strong>int is the workhorse.</strong> Counters, coordinates, memory addresses and key states are all ints.</div>
            <div className="pd-li"><strong>int + int stays int</strong> (and likewise sub and multiply). If either operand is a number, the result is a number. <span className="pd-code">divide</span> returns an int only when both operands are ints and the division is exact: <span className="pd-code">6 / 2</span> is the int 3, <span className="pd-code">5 / 2</span> is the number 2.5.</div>
            <div className="pd-li"><strong>Comparisons always return int</strong> 1 or 0. There is no separate boolean type. In the machine&apos;s logic, 0 is false and anything else is true.</div>
            <div className="pd-li"><span className="pd-code">add</span> has two friendly extras: <strong>string + string</strong> concatenates (<span className="pd-code">&quot;AB&quot; + &quot;CD&quot; = &quot;ABCD&quot;</span>), and <strong>list + list</strong> concatenates. All other operators demand numbers.</div>
            <div className="pd-li"><strong>There is no implicit conversion.</strong> <span className="pd-code">&quot;3&quot; + 4</span> is a type error, not <span className="pd-code">&quot;34&quot;</span> and not 7.</div>
            <p className="pd-p">
              Constants are <span className="pd-code">value</span> nodes:
              double-click to pick the type and edit the value. The size of a
              value circle is data, not decoration: at a glance you can see
              <em> that</em> a wire carries a big number, though not its exact
              value.
            </p>
          </Sec>

          {/* ------------------------------------------------ §6 */}
          <Sec id="s6" n="§06" title="The node reference">
            <p className="pd-lead">
              The complete instruction set: 26 node kinds, grouped by role.
              The first 16 are the general-purpose core; LOGIC, BUS and CHIPS
              are the hardware layer, and they expand to nothing but gates,
              wires and typed integers.
              Port notation: <span className="pd-code">A</span>,
              <span className="pd-code">B</span>, <span className="pd-code">C</span>,
              <span className="pd-code">in</span> are input ports;
              <span className="pd-code"> out</span> is the single output on the
              node&apos;s right edge.
            </p>
            <NodeGallery />

            <h3 className="pd-h3">Logic, buses and chips</h3>
            <p className="pd-p">
              The hardware layer is not a second machine. A gate is a truth
              table over strict 1-bit inputs, a bus is one integer on a wire
              that declares its width, and a chip is gates and wires with a
              name. All of it stays inspectable.
            </p>
            <p className="pd-p">
              <span className="pd-code">gate</span> computes{" "}
              <span className="pd-code">and or not xor nand nor xnor</span>.
              Its inputs must be exactly 0 or 1; a numeric truth value belongs
              to <span className="pd-code">if</span>, not to a gate.{" "}
              <span className="pd-code">dff</span> and{" "}
              <span className="pd-code">reg</span> are the state boundary:
              their Q reads the tick-start value, and the capture commits at
              the tick boundary. Q wired back into D through logic is
              therefore legal circuitry, not a cycle.{" "}
              <span className="pd-code">mux</span> and{" "}
              <span className="pd-code">demux</span> route values by a 1-bit
              selector.
            </p>
            <p className="pd-p">
              A wire can declare a width from 1 to 32 bits. It then carries an
              unsigned integer that must fit, checked on delivery and again at
              every width-typed output. Widths are part of execution, not a
              label: <span className="pd-code">ERROR: BUS</span> stops a value
              that does not fit. Select a wire to declare its width.
            </p>
            <Fig caption="a 4-bit bus enters SPLIT, two bit pins re-join into a 2-bit bus, PRINT receives it. Thick paths are declared buses (×N).">
              <BusDiagram />
            </Fig>
            <p className="pd-p">
              <span className="pd-code">SPLIT</span> breaks a bus into its bits,
              LSB first. <span className="pd-code">JOIN</span> assembles wider
              buses from two fields. <span className="pd-code">TAP</span>{" "}
              (<span className="pd-code">slice</span>) reads a field without
              disturbing the rest. All bus math is arithmetic, never signed
              JavaScript bitwise.
            </p>
            <p className="pd-p">
              A chip is a saved circuit. Select some nodes and press CHIP: the
              selection moves into a definition, each crossing wire becomes an
              input or output leg, and one instance stays wired where the
              selection was. Double-click an instance to see the gates. Edits
              update every instance, and chips may contain other chips.
              Recursion is refused, because a definition may never contain
              itself.
            </p>
            <div className="pd-grid2">
              <Fig caption="one chip, seen from the outside: pins are its legs">
                <ChipDiagram />
              </Fig>
              <Fig caption="the same chip, opened: pins, an operator, three wires">
                <ChipDiagram inside />
              </Fig>
            </div>

            <h3 className="pd-h3">The operator shapes</h3>
            <p className="pd-p">
              The operator node is a polygon whose shape encodes the operation:
              squares add and subtract, the pentagon multiplies, the star
              divides, triangles compare.
            </p>
            <OpsRow />
            <div className="pd-tablewrap">
              <table className="pd-table">
                <thead><tr><th>op</th><th>behavior</th><th>int typing</th></tr></thead>
                <tbody>
                  <tr><td><span className="pd-code">add</span></td><td>sum; string + string concatenates; list + list concatenates</td><td>int+int stays int</td></tr>
                  <tr><td><span className="pd-code">sub</span></td><td>difference (numbers only)</td><td>int−int stays int</td></tr>
                  <tr><td><span className="pd-code">multiply</span></td><td>product (numbers only)</td><td>int×int stays int</td></tr>
                  <tr><td><span className="pd-code">divide</span></td><td>quotient; <span className="pd-code">ERROR: DIVIDE BY ZERO</span> on ÷0</td><td>int only if both int and exact</td></tr>
                  <tr><td><span className="pd-code">lt</span> / <span className="pd-code">gt</span></td><td>less-than / greater-than</td><td>always int 1/0</td></tr>
                  <tr><td><span className="pd-code">eq</span> / <span className="pd-code">neq</span></td><td>equal / not-equal (numeric compare)</td><td>always int 1/0</td></tr>
                </tbody>
              </table>
            </div>

            <h3 className="pd-h3">The gfx commands</h3>
            <GfxOpCards />
            <h3 className="pd-h3">The file operations</h3>
            <FileOpCards />
            <p className="pd-p">
              Sinks fire once when their inputs complete. They produce no
              output value; their firing <em>is</em> the point. Jump and jumpif
              steer execution instead of moving values, and are documented as a
              subsystem in <a href="#s8">§8</a>.
            </p>
          </Sec>

          {/* ------------------------------------------------ §7 */}
          <Sec id="s7" n="§07" title="Variables and memory">
            <p className="pd-lead">
              The machine has exactly one state space, addressed two ways: a
              string names a variable, a non-negative int addresses a memory
              cell.
            </p>
            <StateDoors />
            <p className="pd-p">
              Use <span className="pd-code">read</span>/<span className="pd-code">write</span> when
              you know the name at build time, like &quot;the player&apos;s x
              position&quot;. Use <span className="pd-code">load</span>/<span className="pd-code">store</span> when
              the address is data, for example walking memory like an array.
              The address on A is an ordinary value: build it with arithmetic,
              store it in a variable, or take it from a list. This one pattern,
              an integer index feeding load, is the array:
            </p>
            <Fig caption="mem[i]: the address A is computed data. Here i = 3, so the load reads memory cell 3.">
              <div className="pd-fig-body">
                <NodeCanvas uid="array-pattern" nodes={arrayPattern().nodes} conns={arrayPattern().conns} portLabels />
              </div>
            </Fig>
            <h3 className="pd-h3">Three rules govern all four nodes</h3>
            <div className="pd-step">
              <div className="pd-step-n">1</div>
              <div className="pd-step-b">
                <div className="pd-step-t">Reads snapshot at tick start</div>
                <div className="pd-step-d">read and load see the state as it was when the tick began. Writes from the same tick are invisible to them. This is why the counter pattern works.</div>
              </div>
            </div>
            <div className="pd-step">
              <div className="pd-step-n">2</div>
              <div className="pd-step-b">
                <div className="pd-step-t">Writes commit after the tick</div>
                <div className="pd-step-d">write and store land when the wave has settled.</div>
              </div>
            </div>
            <div className="pd-step">
              <div className="pd-step-n">3</div>
              <div className="pd-step-b">
                <div className="pd-step-t">Unwritten reads as int 0</div>
                <div className="pd-step-d">No &quot;undefined&quot;: a fresh name or cell simply holds 0. Guard with if/gt if 0 could be a real value.</div>
              </div>
            </div>
            <p className="pd-p">
              Watch state in the COMPUTER tab&apos;s STAGE panel (variables,
              memory cells, display registers), or mirror any value into a
              <span className="pd-code"> display</span> register to see it tick
              by tick while you LOOP.
            </p>
          </Sec>

          {/* ------------------------------------------------ §8 */}
          <Sec id="s8" n="§08" title="Control flow">
            <p className="pd-lead">
              Programs without any label node are dataflow programs: the whole
              graph runs, every tick. Add one label and the program becomes a
              flow program: now it has a location.
            </p>
            <div className="pd-step">
              <div className="pd-step-n">1</div>
              <div className="pd-step-b">
                <div className="pd-step-t">Execution begins at the first label</div>
                <div className="pd-step-d">For predictability, keep the entry label topmost and leftmost.</div>
              </div>
            </div>
            <div className="pd-step">
              <div className="pd-step-n">2</div>
              <div className="pd-step-b">
                <div className="pd-step-t">A label&apos;s wires define its region</div>
                <div className="pd-step-d">Everything reachable by following wires forward from the label, plus the nodes feeding those. Only the current region executes each tick; everything else is idle. Not broken, just not running.</div>
              </div>
            </div>
            <div className="pd-step">
              <div className="pd-step-n">3</div>
              <div className="pd-step-b">
                <div className="pd-step-t">A jump moves the location</div>
                <div className="pd-step-d">Next tick runs the target label&apos;s region.</div>
              </div>
            </div>
            <div className="pd-step">
              <div className="pd-step-n">4</div>
              <div className="pd-step-b">
                <div className="pd-step-t">A region that ends without jumping halts the program</div>
                <div className="pd-step-d">The location becomes &quot;nowhere&quot;. The clock keeps ticking silently; nothing executes until you press RESET, which re-arms from the entry label.</div>
              </div>
            </div>
            <h3 className="pd-h3">A while loop, three regions</h3>
            <p className="pd-p">
              The program below counts x up to 5, then halts with a readout.
              Region START tests <span className="pd-code">x &lt; 5</span>,
              region BODY increments, region END displays. Wires
              <strong> out of a label</strong> say what its region does; wires
              <strong> into a jump&apos;s A/B</strong> merely name a
              destination.
            </p>
            <Fig caption="The while program with its three regions. The flag nodes are labels; the first one (START) is the entry point.">
              <div className="pd-fig-body">
                <NodeCanvas
                  uid="flow-regions"
                  nodes={whileLoop().nodes}
                  conns={whileLoop().conns}
                  regions={[
                    { x: 20, y: 138, w: 690, h: 252, label: "START · the test", color: "#f59e0b" },
                    { x: 20, y: 474, w: 812, h: 214, label: "BODY · the increment", color: "#f97316" },
                    { x: 20, y: 700, w: 470, h: 82, label: "END · the readout", color: "#4ade80" },
                  ]}
                />
              </div>
            </Fig>
            <p className="pd-p">
              Run it below. Watch the LOCATION readout walk
              START → BODY → START → … One full iteration is two ticks (the
              test, then the body), until the test fails, the location moves to
              END, the STAGE shows x = 5, and the program halts.
            </p>
            <Runner uid="while" title="while · a flow program with three regions" program={whileLoop()} entryLabel="START" log note="watch PC walk START → BODY → END, then HALT" />
            <div className="pd-note">
              <span className="pd-note-tag">THE LABEL TRICK</span>
              A label node produces its own name as a string, so the
              jump-target wire literally comes from the label itself.
              Jump-target wires do not activate the label&apos;s region; they
              only name it.
            </div>
          </Sec>

          {/* ------------------------------------------------ §9 */}
          <Sec id="s9" n="§09" title="Input hardware">
            <p className="pd-lead">
              One node, every input device. Its configuration is a channel name
              in the form <span className="pd-code">DEV:CHANNEL</span>
              (uppercased for you). Keyboard and mouse feed the machine while
              the COMPUTER tab is showing; switching away detaches them and
              held keys release.
            </p>
            <ChannelCards />
            <h3 className="pd-h3">Level vs edge</h3>
            <div className="pd-li"><strong>Level</strong> (<span className="pd-code">KEY:</span>, <span className="pd-code">MOUSE:L/M/R</span>): is it held <em>right now</em>? Reads 1 while held, 0 otherwise.</div>
            <div className="pd-li"><strong>Edge</strong> (<span className="pd-code">KEYEV:</span>, <span className="pd-code">MOUSE:CLK</span>): did it happen <em>since the previous tick</em>? A key tap is seen exactly once, even between two slow LOOP ticks.</div>
            <div className="pd-li"><span className="pd-code">KEYEV:LAST</span> is the typing-friendly read: the <strong>name</strong> of the most recently pressed key as a string, empty when none this tick.</div>
            <h3 className="pd-h3">The clock</h3>
            <div className="pd-tablewrap">
              <table className="pd-table">
                <thead><tr><th>channel</th><th>meaning</th></tr></thead>
                <tbody>
                  <tr><td><span className="pd-code">TIME:TICKS</span></td><td>ticks executed before this one (0 on the first)</td></tr>
                  <tr><td><span className="pd-code">TIME:MS</span></td><td>whole milliseconds since the machine&apos;s clock started</td></tr>
                  <tr><td><span className="pd-code">TIME:SEC</span></td><td>seconds since start, fractional. A number</td></tr>
                  <tr><td><span className="pd-code">TIME:DT</span></td><td>ms since the previous executed tick. The frame time, exactly what physics programs should multiply by</td></tr>
                </tbody>
              </table>
            </div>
            <p className="pd-p">
              <span className="pd-code">TIME:MS</span> and
              <span className="pd-code"> SEC</span> restart from zero at RESET.
              Try a typewriter: KEYEV:LAST printed and displayed every tick.
              Tap the keys below, then RUN.
            </p>
            <Runner
              uid="typewriter"
              title="typewriter · KEYEV:LAST"
              program={typewriter()}
              keys
              keypad={AZ}
              note="tap keys, then RUN (edge: one press, one print)"
            />
            <div className="pd-note is-warn">
              <span className="pd-note-tag">LENIENT READS</span>
              An unknown device or channel reads int 0. Input hardware never
              errors, it just has nothing to say. A typo&apos;d channel name is
              therefore silent: double-check names when an input seems dead.
            </div>
          </Sec>

          {/* ------------------------------------------------ §10 */}
          <Sec id="s10" n="§10" title="The screen">
            <p className="pd-lead">
              The machine&apos;s display is a 64×64 pixel canvas, each pixel
              one of 16 fixed colors. Pixels are addressed (0,0) top-left to
              (63,63) bottom-right, integers only. Out-of-range coordinates are
              clipped silently: drawing half off-screen draws the visible half.
            </p>
            <PaletteGrid />
            <p className="pd-p">
              All drawing goes through <span className="pd-code">gfx</span>{" "}
              nodes: one command per node per tick. Commands of a tick execute
              in emission order (painter&apos;s algorithm: later commands draw
              over earlier ones), after the tick commits.
            </p>
            <h3 className="pd-h3">The pen model</h3>
            <p className="pd-p">
              Commands carry no color. Everything draws with the machine&apos;s
              current pen, default 7 (near-white), changed by a
              <span className="pd-code"> pen</span> command. The pen change
              takes effect for commands emitted after it, even within the same
              tick.
            </p>
            <PenDemo />
            <h3 className="pd-h3">Sample scenes</h3>
            <div className="pd-screens">
              <ScreenFrame cmds={SCENE_SHAPES} label="circle, rect, line, px" />
              <ScreenFrame cmds={SCENE_TEXT} label="text: 5×7 font, 6 px advance" />
              <ScreenFrame cmds={SCENE_TRAIL} label="circles as a trail" />
            </div>
            <div className="pd-note">
              <span className="pd-note-tag">PERSISTENCE</span>
              The screen persists between ticks: draw once and the picture
              stays until another command changes it. RESET clears to black and
              restores the default pen.
            </div>
          </Sec>

          {/* ------------------------------------------------ §11 */}
          <Sec id="s11" n="§11" title="The XY plotter">
            <p className="pd-lead">
              The <span className="pd-code">xy</span> node (A = x, B = y, both
              numeric) moves the machine&apos;s plotter: a pen whose position
              persists across ticks. The COMPUTER tab draws the trail of
              positions: connect a sequence of points and you have drawn a
              curve, driven by your program.
            </p>
            <p className="pd-p">
              It shines next to input hardware: steer the plotter with the
              arrow keys and the trail <em>is</em> the game.
              <span className="pd-code"> KEY:RIGHT</span> is a level read (1
              while held, 0 otherwise), so <span className="pd-code">x +
              KEY:RIGHT</span> means &quot;x, plus one while the key is
              down&quot;.
            </p>
            <Runner
              uid="keymove"
              title="keymove · the plotter follows the keys"
              program={keymove()}
              keys
              keypad={["LEFT", "RIGHT", "UP", "DOWN"]}
              plot
              note="hold a key, press LOOP ×12"
            />
            <p className="pd-p">
              Like a display register, the plotter sees x at tick start: the
              trail runs one tick behind the committed variable. RESET parks
              the plotter.
            </p>
          </Sec>

          {/* ------------------------------------------------ §12 */}
          <Sec id="s12" n="§12" title="The disk">
            <p className="pd-lead">
              The machine&apos;s storage is a virtual disk: a tree of
              directories and files living in the machine&apos;s memory. It
              never touches your real computer&apos;s filesystem.
            </p>
            <h3 className="pd-h3">Paths</h3>
            <p className="pd-p">
              Paths are <span className="pd-code">/</span>-separated from the
              disk&apos;s root; a leading <span className="pd-code">/</span> is
              optional. <span className="pd-code">{"//"}</span> and a trailing
              <span className="pd-code">/</span> are tolerated,
              <span className="pd-code"> .</span> is skipped, and
              <span className="pd-code"> ..</span> pops one segment but never
              climbs above the root. Paths are absolute: there is no &quot;current
              directory&quot;.
            </p>
            <h3 className="pd-h3">Files</h3>
            <div className="pd-tablewrap">
              <table className="pd-table">
                <thead><tr><th>file write data</th><th>file kind</th><th>file read returns</th></tr></thead>
                <tbody>
                  <tr><td>a <strong>string</strong></td><td>text</td><td>that string</td></tr>
                  <tr><td>a <strong>list of ints 0..255</strong></td><td>binary</td><td>the same list of ints</td></tr>
                </tbody>
              </table>
            </div>
            <p className="pd-p">
              The type round-trips on read. Anything else on the B port is
              refused.
            </p>
            <h3 className="pd-h3">Reading vs mutating</h3>
            <div className="pd-li"><strong>Reads</strong> (<span className="pd-code">read</span>, <span className="pd-code">list</span>, <span className="pd-code">exists</span>) resolve against the disk as of tick start. A file written this tick is invisible to a same-tick read.</div>
            <div className="pd-li"><strong>Mutations</strong> (<span className="pd-code">write</span>, <span className="pd-code">delete</span>, <span className="pd-code">rename</span>, <span className="pd-code">mkdir</span>) validate immediately but commit after the tick, in order.</div>
            <p className="pd-p">
              The disk survives RESET (a reboot does not format the disk) and
              survives program loads and swaps. A page reload is the only wipe:
              the disk lives in the machine&apos;s RAM. Run the round trip
              below: the first RUN reports an error because the directory does
              not exist yet at tick start, but the write still commits. The
              second RUN reads it back.
            </p>
            <Runner uid="vfs" title="vfs · write, list, read" program={vfs()} disk log note="RUN once: error. RUN again: success" />
            <div className="pd-note">
              <span className="pd-note-tag">WHY THE FIRST RUN ERRORS</span>
              <span className="pd-code">list</span> and
              <span className="pd-code"> read</span> resolved against the
              tick-start disk, which had no <span className="pd-code">/docs</span> before
              this tick&apos;s write created it. Effects that fired before the
              error land; the error just stops the rest of the wave. That one
              extra press is the read/write discipline made visible.
            </div>
          </Sec>

          {/* ------------------------------------------------ §13 */}
          <Sec id="s13" n="§13" title="Tick by tick: a counter">
            <p className="pd-lead">
              The counter is the smallest stateful program. Press LOOP at ×1
              and watch the STAGE: x climbs 0, 1, 2, 3…
            </p>
            <Runner uid="counter" title="counter · x := x + 1 every tick" program={counter()} log note="the tick log shows the snapshot discipline" />
            <h3 className="pd-h3">What happens each tick</h3>
            <div className="pd-step">
              <div className="pd-step-n">1</div>
              <div className="pd-step-b">
                <div className="pd-step-t">Tick start</div>
                <div className="pd-step-d">Both read x nodes snapshot the variable: tick 1 reads x = 0.</div>
              </div>
            </div>
            <div className="pd-step">
              <div className="pd-step-n">2</div>
              <div className="pd-step-b">
                <div className="pd-step-t">Seeding</div>
                <div className="pd-step-d">The sources produce: read x gives 0 (twice), the constant gives 1.</div>
              </div>
            </div>
            <div className="pd-step">
              <div className="pd-step-n">3</div>
              <div className="pd-step-b">
                <div className="pd-step-t">Propagation</div>
                <div className="pd-step-d">Wires light up. The add receives A=0, B=1, both inputs complete, and fires, producing the int 1. The display receives 0 (the tick-start value!) and fires, showing x = 0 on the STAGE this tick.</div>
              </div>
            </div>
            <div className="pd-step">
              <div className="pd-step-n">4</div>
              <div className="pd-step-b">
                <div className="pd-step-t">Settling</div>
                <div className="pd-step-d">The write x node has its input; the wave ends.</div>
              </div>
            </div>
            <div className="pd-step">
              <div className="pd-step-n">5</div>
              <div className="pd-step-b">
                <div className="pd-step-t">Commit</div>
                <div className="pd-step-d">x becomes 1. The next tick reads 1, displays 1, and writes 2.</div>
              </div>
            </div>
            <div className="pd-note">
              <span className="pd-note-tag">TWO DEEP RULES, VISIBLE HERE</span>
              <div className="pd-li" style={{ marginLeft: 0 }}>
                <strong>The display lags one tick behind the write</strong>,
                because read snapshotted the old x. The register shows x
                &quot;as the tick saw it&quot;. This read-then-write ordering is
                exactly what makes the counter count and not compound.
              </div>
              <div className="pd-li" style={{ marginLeft: 0 }}>
                <strong>The two read x nodes are independent snapshots of the
                same value</strong>, consistent within the tick, because state
                exists at tick boundaries.
              </div>
            </div>
          </Sec>

          {/* ------------------------------------------------ §14 */}
          <Sec id="s14" n="§14" title="The execution model in depth">
            <p className="pd-lead">
              For when programs surprise you. Nothing here is needed for the
              tutorial programs, but this is the whole truth of the machine.
            </p>
            <h3 className="pd-h3">One tick, in order</h3>
            <div className="pd-step">
              <div className="pd-step-n">1</div>
              <div className="pd-step-b">
                <div className="pd-step-t">Sources are seeded</div>
                <div className="pd-step-d">value nodes with their constants, read and in with state and hardware snapshots taken now (tick start), label nodes always with their name string.</div>
              </div>
            </div>
            <div className="pd-step">
              <div className="pd-step-n">2</div>
              <div className="pd-step-b">
                <div className="pd-step-t">Values propagate in a breadth-first wave</div>
                <div className="pd-step-d">Each node fires the moment all required inputs have arrived (a jumpif&apos;s optional B never blocks it), and each node fires at most once per tick.</div>
              </div>
            </div>
            <div className="pd-step">
              <div className="pd-step-n">3</div>
              <div className="pd-step-b">
                <div className="pd-step-t">The first error aborts the tick</div>
                <div className="pd-step-d">The rest of the wave does not run. Effects already emitted do land: a write that fired before a later divide-by-zero still commits. The machine never rolls back a tick; it just does not continue it.</div>
              </div>
            </div>
            <div className="pd-step">
              <div className="pd-step-n">4</div>
              <div className="pd-step-b">
                <div className="pd-step-t">Commit</div>
                <div className="pd-step-d">Writes, stores, disk mutations, display registers, xy and gfx commands commit. A jump taken this tick becomes the new location.</div>
              </div>
            </div>
            <h3 className="pd-h3">Halt, determinism, cycles</h3>
            <div className="pd-li"><strong>Halt.</strong> A flow program whose region finishes without jumping halts: every further tick is a no-op (no errors, no state changes), and RESET re-arms from the entry label. A tick that <em>errors</em> keeps the current location: the region retries next tick, which is why a wiring bug under LOOP surfaces as the same error message each tick.</div>
            <div className="pd-li"><strong>Dataflow programs</strong> (no labels) run the entire graph every tick and never halt; there is no location to lose.</div>
            <div className="pd-li"><strong>Determinism.</strong> Node firing order is the wave order (BFS), so &quot;which of two same-name writes wins&quot; has a definite answer: the one that fires later. Across ticks, everything is driven by tick-start snapshots: same state, same input, same result.</div>
            <div className="pd-li"><strong>Duplicate labels are refused</strong> (<span className="pd-code">ERROR: LABEL - duplicate name &quot;X&quot;</span>): the jump namespace must stay unique.</div>
            <CycleDemo />
            <h3 className="pd-h3">Live edits</h3>
            <p className="pd-p">
              Loading or editing a program does not reset the machine:
              variables, memory, the screen and the disk persist. The
              program&apos;s location survives while its label still exists;
              otherwise it re-arms from the new program&apos;s entry. Editing a
              running machine is the debugger&apos;s best friend: watch the
              error, rewire, watch the next tick.
            </p>
            <h3 className="pd-h3">The clock</h3>
            <div className="pd-tablewrap">
              <table className="pd-table">
                <thead><tr><th>speed</th><th>cadence</th></tr></thead>
                <tbody>
                  <tr><td>×1</td><td>200 ms per tick</td></tr>
                  <tr><td>×4</td><td>50 ms per tick</td></tr>
                  <tr><td>×12</td><td>16 ms per tick, about 60 ticks/s</td></tr>
                  <tr><td>MAX</td><td>as many ticks as fit in a small budget per cycle, yielding to keep the page responsive</td></tr>
                </tbody>
              </table>
            </div>
            <p className="pd-p">
              RUN is always exactly one tick.
              <span className="pd-code"> TIME:DT</span> reports the actual
              spacing.
            </p>
          </Sec>

          {/* ------------------------------------------------ §15 */}
          <Sec id="s15" n="§15" title="Complete programs to build">
            <p className="pd-lead">
              Five programs, each fully specified. Reproduce them by placing
              nodes at the given coordinates and adding the listed wires. All
              of them also exist in the machine&apos;s LIBRARY under the same
              names, so you can load the reference version and compare.
            </p>

            <h3 className="pd-h3">15.1 · A counter (library: counter)</h3>
            <p className="pd-p">
              A variable that grows by 1 every tick. The seed of every
              simulation. Run it above in <a href="#s13">§13</a> with the tick
              log on.
            </p>
            <BuildSheet
              nodes={[
                ["rx", "read", "100, 200", "name x"],
                ["one", "value", "100, 320", "int 1"],
                ["add", "operator", "280, 260", "op add"],
                ["wx", "write", "460, 260", "name x"],
                ["rx2", "read", "100, 420", "name x"],
                ["dx", "display", "280, 420", "name x"],
              ]}
              wires={[
                ["c1", "rx", "add (A)"],
                ["c2", "one", "add (B)"],
                ["c3", "add", "wx"],
                ["c4", "rx2", "dx"],
              ]}
            />
            <div className="pd-li"><strong>Try:</strong> change <span className="pd-code">one</span> to 2 (double-count). Change the add to <span className="pd-code">multiply</span> (powers of 2: watch the circle grow).</div>

            <h3 className="pd-h3">15.2 · A while loop (library: while)</h3>
            <p className="pd-p">
              <span className="pd-code">x := x + 1</span> while
              <span className="pd-code"> x &lt; 5</span>, then halt with a
              readout. The canonical flow program with three labeled regions;
              run it in <a href="#s8">§8</a>.
            </p>
            <BuildSheet
              nodes={[
                ["lstart", "label", "80, 340", "name START"],
                ["rx1", "read", "240, 300", "name x"],
                ["five", "value", "240, 180", "int 5"],
                ["cmp", "operator", "420, 260", "op lt"],
                ["jif", "jumpif", "600, 260", "(none)"],
                ["lbody", "label", "80, 520", "name BODY"],
                ["rx2", "read", "240, 520", "name x"],
                ["one", "value", "240, 640", "int 1"],
                ["inc", "operator", "420, 580", "op add"],
                ["wx", "write", "600, 580", "name x"],
                ["jmp", "jump", "780, 580", "(none)"],
                ["lend", "label", "80, 740", "name END"],
                ["rx3", "read", "240, 740", "name x"],
                ["dx", "display", "420, 740", "name x"],
              ]}
              wires={[
                ["c1", "lstart", "rx1 · START owns the test"],
                ["c2", "rx1", "cmp (A)"],
                ["c3", "five", "cmp (B)"],
                ["c4", "cmp", "jif (in) · the condition"],
                ["c5", "lbody", "jif (A) · true → BODY"],
                ["c6", "lend", "jif (B) · false → END"],
                ["c7", "lbody", "rx2 · BODY owns the increment"],
                ["c8", "rx2", "inc (A)"],
                ["c9", "one", "inc (B)"],
                ["c10", "inc", "wx · x := x + 1"],
                ["c11", "inc", "jmp · activation after the write"],
                ["c12", "lstart", "jmp (A) · back to START: the loop"],
                ["c13", "lend", "rx3 · END owns the readout"],
                ["c14", "rx3", "dx"],
              ]}
            />
            <div className="pd-li"><strong>Try:</strong> raise <span className="pd-code">five</span> to 9. Delete wire c6: now a false test halts the program with no readout (the optional-B rule).</div>

            <h3 className="pd-h3">15.3 · Steer with the keys (library: keymove)</h3>
            <p className="pd-p">The XY plotter follows the arrow keys. Input hardware → state → plotter, the seed of every game. Run it in <a href="#s11">§11</a>.</p>
            <BuildSheet
              nodes={[
                ["kright", "in", "100, 200", "KEY:RIGHT"],
                ["rx", "read", "100, 320", "name x"],
                ["add", "operator", "280, 260", "op add"],
                ["wx", "write", "460, 260", "name x"],
                ["rx2", "read", "100, 420", "name x"],
                ["dx", "display", "280, 420", "name x"],
                ["mid", "value", "100, 540", "int 32"],
                ["xy", "xy", "280, 540", "(none)"],
              ]}
              wires={[
                ["c1", "kright", "add (A)"],
                ["c2", "rx", "add (B)"],
                ["c3", "add", "wx"],
                ["c4", "rx2", "dx"],
                ["c5", "rx2", "xy (A)"],
                ["c6", "mid", "xy (B)"],
              ]}
            />
            <div className="pd-li"><strong>Try:</strong> add <span className="pd-code">KEY:LEFT</span> with a subtract for two-way steering. Swap <span className="pd-code">KEY:RIGHT</span> for <span className="pd-code">KEYEV:RIGHT</span> (tap-to-step: edge, not level). Add <span className="pd-code">KEY:UP</span>/<span className="pd-code">KEY:DOWN</span> writing a y variable into xy&apos;s B.</div>

            <h3 className="pd-h3">15.4 · An array machine (library: array)</h3>
            <p className="pd-p">
              Uses computed addresses: memory as an array. Each tick stores
              <span className="pd-code"> mem[i] := 2·i</span>, then
              <span className="pd-code"> i := i + 1</span>, and shows
              <span className="pd-code"> mem[i]</span>.
            </p>
            <Runner uid="array" title="array · memory walked by index" program={arrayMachine()} log note="watch the STAGE memory panel fill 0, 2, 4, 6…" />
            <BuildSheet
              nodes={[
                ["ri", "read", "100, 200", "name i"],
                ["two", "value", "100, 320", "int 2"],
                ["mul", "operator", "280, 260", "op multiply"],
                ["st", "store", "460, 260", "(none)"],
                ["ri2", "read", "100, 420", "name i"],
                ["one", "value", "100, 540", "int 1"],
                ["inc", "operator", "280, 480", "op add"],
                ["wi", "write", "460, 480", "name i"],
                ["ld", "load", "460, 620", "(none)"],
                ["dm", "display", "640, 620", "name m"],
              ]}
              wires={[
                ["c1", "ri", "mul (A)"],
                ["c2", "two", "mul (B)"],
                ["c3", "mul", "st (B)"],
                ["c4", "ri", "st (A)"],
                ["c5", "ri2", "inc (A)"],
                ["c6", "one", "inc (B)"],
                ["c7", "inc", "wi"],
                ["c8", "ri", "ld (A)"],
                ["c9", "ld", "dm"],
              ]}
            />
            <p className="pd-p">
              The read i node feeds three consumers (mul, store, load): one
              source, many wires, all delivering the same tick-start snapshot.
              The m register reads 0 every tick, and that is the lesson: its
              load snapshots mem[i] at tick start, before this tick&apos;s
              store lands, and by the next tick i has already moved on.
            </p>
            <div className="pd-li"><strong>Try:</strong> change <span className="pd-code">two</span> to a list and store the list into a cell (any value fits a cell). Compute the address as <span className="pd-code">i + 10</span> to park the walk at cell 10.</div>

            <h3 className="pd-h3">15.5 · Files on disk (library: vfs)</h3>
            <p className="pd-p">Writes a file, then reads the directory and the file back. Run it in <a href="#s12">§12</a> with the disk panel open.</p>
            <BuildSheet
              nodes={[
                ["p1", "value", "110, 200", "string /docs/hello.txt"],
                ["t1", "value", "110, 320", "string HELLO VFS"],
                ["fw", "file", "320, 260", "op write"],
                ["p2", "value", "110, 460", "string /docs"],
                ["fl", "file", "320, 460", "op list"],
                ["pr", "print", "520, 460", "(none)"],
                ["p3", "value", "110, 600", "string /docs/hello.txt"],
                ["fr", "file", "320, 600", "op read"],
                ["pr2", "print", "520, 600", "(none)"],
              ]}
              wires={[
                ["c1", "p1", "fw (A)"],
                ["c2", "t1", "fw (B)"],
                ["c3", "p2", "fl (A)"],
                ["c4", "fl", "pr"],
                ["c5", "p3", "fr (A)"],
                ["c6", "fr", "pr2"],
              ]}
            />
            <div className="pd-li"><strong>Try:</strong> add a <span className="pd-code">file exists</span> node on <span className="pd-code">/docs/hello.txt</span> (int 1). Write a list <span className="pd-code">[1, 2, 3]</span> instead of a string: the file becomes binary, and reading it back prints the same list. RESET the machine and RUN: the file is still there. Only a page reload wipes it.</div>
          </Sec>

          {/* ------------------------------------------------ §16 */}
          <Sec id="s16" n="§16" title="Saving and loading">
            <p className="pd-lead">
              Programs live as files in the machine&apos;s native
              <span className="pd-code"> .pol</span> format: a compact binary
              serialization that stores the complete editable program. Every
              node&apos;s kind, id, configuration and exact canvas position,
              every wire with its port, and the program&apos;s metadata. No
              screenshots, no flattening: saving and reopening a program is
              lossless.
            </p>
            <div className="pd-tablewrap">
              <table className="pd-table">
                <thead><tr><th>button</th><th>action</th></tr></thead>
                <tbody>
                  <tr><td><strong>LIBRARY</strong></td><td>Browse the built-in applications (GETTING STARTED through OPERATING SYSTEMS) and MY PROGRAMS. Selecting one loads its actual .pol program into the editor: fully inspectable and editable.</td></tr>
                  <tr><td><strong>OPEN</strong></td><td>Import any .pol file from your real computer. Malformed or future-version files are rejected with an error in the ERROR strip, never partially loaded.</td></tr>
                  <tr><td><strong>SAVE</strong></td><td>Update the current program&apos;s record in MY PROGRAMS (browser-local IndexedDB storage). For a built-in or freshly opened program this opens SAVE AS: built-ins are read-only.</td></tr>
                  <tr><td><strong>SAVE AS</strong></td><td>Store the current program under a name in MY PROGRAMS.</td></tr>
                  <tr><td><strong>EXPORT</strong></td><td>Download the current program as a .pol file.</td></tr>
                </tbody>
              </table>
            </div>
            <h3 className="pd-h3">The provenance marker</h3>
            <p className="pd-p">The marker next to the program name tells you where the canvas came from:</p>
            <ProvMarkers />
            <p className="pd-p">
              MY PROGRAMS is per-browser (IndexedDB) and never mixes with the
              built-in library. Built-in applications live under the
              machine&apos;s <span className="pd-code">pol/</span> directory as
              read-only <span className="pd-code">.pol</span> files plus a
              manifest: the library you browse in LIBRARY.
            </p>
          </Sec>

          {/* ------------------------------------------------ §17 */}
          <Sec id="s17" n="§17" title="Error catalog and troubleshooting">
            <p className="pd-lead">
              Errors print in the bottom ERROR strip, in one format:
              <span className="pd-code"> ERROR: NAME - what went wrong</span>.
              The first error of a tick aborts the tick (nodes that already
              fired keep their effects). Under LOOP, a persistent wiring bug
              repeats its message every tick: that repetition is your
              spotlight.
            </p>
            <ErrorStrip msg="ERROR: DIVIDE BY ZERO" />
            <div className="pd-tablewrap">
              <table className="pd-table">
                <thead><tr><th>message</th><th>meaning</th><th>fix</th></tr></thead>
                <tbody>
                  <tr><td><span className="pd-errname">CIRCULAR DEPENDENCY</span></td><td>A node transitively feeds itself through wires</td><td>Data loops are impossible: restructure, or loop in time with jump</td></tr>
                  <tr><td><span className="pd-errname">ADD - … expected number</span></td><td>Non-numeric operand for a numbers-only op (any operator)</td><td>Feed numbers; unknown variables read int 0, strings are not numbers</td></tr>
                  <tr><td><span className="pd-errname">DIVIDE BY ZERO</span></td><td>divide with B = 0</td><td>Guard with if/gt on the divisor, or add 1</td></tr>
                  <tr><td><span className="pd-errname">IF - invalid condition (need number)</span></td><td>if&apos;s in port got a string or list</td><td>The condition must be a number (1/0 from comparisons is idiomatic)</td></tr>
                  <tr><td><span className="pd-errname">JUMP - unknown target &quot;X&quot;</span></td><td>A names a label that does not exist</td><td>Check the label&apos;s name, and that the label node exists</td></tr>
                  <tr><td><span className="pd-errname">JUMP - invalid target (need label name string)</span></td><td>A is not a string</td><td>Wire a label node (or a string value) into A</td></tr>
                  <tr><td><span className="pd-errname">LOAD/STORE - invalid address</span></td><td>Address is negative, fractional or a list</td><td>Addresses are non-negative ints or strings</td></tr>
                  <tr><td><span className="pd-errname">X - waiting for N input(s)</span></td><td>The tick ended with a node still missing inputs</td><td>Trace the wires: something upstream did not fire</td></tr>
                  <tr><td><span className="pd-errname">X - no input</span></td><td>A write/print/display never received anything</td><td>Wire something into its in port</td></tr>
                  <tr><td><span className="pd-errname">GFX … - invalid coordinate</span></td><td>Non-integer coordinate (a number like 3.5)</td><td>Round with int arithmetic; coordinates are integers</td></tr>
                  <tr><td><span className="pd-errname">GFX PEN - invalid color</span></td><td>Pen out of palette range</td><td>Use 0..15</td></tr>
                  <tr><td><span className="pd-errname">GFX TEXT - need a string value</span></td><td>text&apos;s in port got a non-string</td><td>Convert: concatenate, or print numbers instead</td></tr>
                  <tr><td><span className="pd-errname">FREAD - no such file &quot;x&quot;</span></td><td>A disk operation failed on that path</td><td>exists checks first; see <a href="#s12">§12</a> for each case</td></tr>
                  <tr><td><span className="pd-errname">FWRITE - data must be a string or a list of bytes</span></td><td>Write data is neither a string nor a list of 0..255 ints</td><td>Lists of ints become binary files</td></tr>
                  <tr><td><span className="pd-errname">LABEL - duplicate name &quot;X&quot;</span></td><td>Two labels share a name</td><td>Rename: the jump namespace must be unique</td></tr>
                  <tr><td><span className="pd-errname">ERROR: SCS - …</span></td><td>An opened .pol file is malformed or an unsupported version</td><td>The file is refused; the canvas is untouched</td></tr>
                </tbody>
              </table>
            </div>
            <h3 className="pd-h3">Frequently asked</h3>
            <div className="pd-li"><strong>Nothing happens under LOOP, no errors.</strong> Either the program halted (a flow program whose region did not jump: RESET re-arms it) or it runs a region that only reads and displays values you have not wired to anything observable. Check the control-location readout on the COMPUTER tab.</div>
            <div className="pd-li"><strong>My key input reads 0.</strong> Keyboard input reaches the machine only on the COMPUTER tab. Also check the channel spelling (<span className="pd-code">KEY:RIGHT</span>).</div>
            <div className="pd-li"><strong>My read shows the old value after a write.</strong> By design: reads snapshot at tick start (<a href="#s13">§13</a>). The new value appears next tick.</div>
            <div className="pd-li"><strong>Which same-name write wins?</strong> The write that fires last in the tick. If order matters, put the two writes in different regions.</div>
            <div className="pd-li"><strong>Wires vanish when I drag a new one into a port.</strong> One wire per input port: the new one replaced the old.</div>
            <div className="pd-li"><strong>I deleted a node and its wires are gone too.</strong> Wires live between nodes; deleting an endpoint removes its wires.</div>
          </Sec>

          {/* ------------------------------------------------ §18 */}
          <Sec id="s18" n="§18" title="Quick reference card">
            <div className="pd-qref">
              <h4>THE 26 NODE KINDS</h4>
              <div className="pd-tablewrap">
                <table className="pd-table">
                  <thead><tr><th>kind</th><th>group</th><th>ports</th><th>one line</th></tr></thead>
                  <tbody>
                    <tr><td><span className="pd-code">value</span></td><td>VALUES</td><td>out</td><td>a constant: int, number, string, list</td></tr>
                    <tr><td><span className="pd-code">read</span></td><td>STATE</td><td>out</td><td>variable value at tick start (unset = 0)</td></tr>
                    <tr><td><span className="pd-code">write</span></td><td>STATE</td><td>in</td><td>set a variable (commits after the tick)</td></tr>
                    <tr><td><span className="pd-code">load</span></td><td>STATE</td><td>A, out</td><td>read by address: int→cell, string→variable</td></tr>
                    <tr><td><span className="pd-code">store</span></td><td>STATE</td><td>A, B</td><td>write by address (commits after the tick)</td></tr>
                    <tr><td><span className="pd-code">operator</span></td><td>COMPUTE</td><td>A, B, out</td><td>add sub multiply divide lt gt eq neq</td></tr>
                    <tr><td><span className="pd-code">if</span></td><td>COMPUTE</td><td>in, A, B, out</td><td>output A if cond ≠ 0 else B</td></tr>
                    <tr><td><span className="pd-code">file</span></td><td>DISK</td><td>per op, out</td><td>read write delete rename mkdir list exists</td></tr>
                    <tr><td><span className="pd-code">label</span></td><td>CONTROL</td><td>out</td><td>region name; first label = entry</td></tr>
                    <tr><td><span className="pd-code">jump</span></td><td>CONTROL</td><td>in, A</td><td>continue at label A next tick</td></tr>
                    <tr><td><span className="pd-code">jumpif</span></td><td>CONTROL</td><td>in, A, B</td><td>jump to A if cond ≠ 0, else B (B optional)</td></tr>
                    <tr><td><span className="pd-code">in</span></td><td>INPUT</td><td>out</td><td>KEY: KEYEV: MOUSE: TIME: channels</td></tr>
                    <tr><td><span className="pd-code">print</span></td><td>OUTPUT</td><td>in</td><td>append to the OUTPUT strip</td></tr>
                    <tr><td><span className="pd-code">display</span></td><td>OUTPUT</td><td>in</td><td>named STAGE register, persists</td></tr>
                    <tr><td><span className="pd-code">xy</span></td><td>OUTPUT</td><td>A, B</td><td>move the plotter (x, y)</td></tr>
                    <tr><td><span className="pd-code">gfx</span></td><td>SCREEN</td><td>per op</td><td>cls pen px rect line circle text</td></tr>
                    <tr><td><span className="pd-code">gate</span></td><td>LOGIC</td><td>A, B, out</td><td>and or not xor nand nor xnor over strict bits</td></tr>
                    <tr><td><span className="pd-code">dff</span></td><td>LOGIC</td><td>A, B, Q, nQ</td><td>tick-start state, captures on the falling clock</td></tr>
                    <tr><td><span className="pd-code">reg</span></td><td>LOGIC</td><td>A, B, Q</td><td>bus-width capture while load is 1</td></tr>
                    <tr><td><span className="pd-code">mux</span></td><td>LOGIC</td><td>in, A, B, out</td><td>sel 0 passes A, sel 1 passes B</td></tr>
                    <tr><td><span className="pd-code">demux</span></td><td>LOGIC</td><td>in, A, Y0, Y1</td><td>route the input to one of two outputs</td></tr>
                    <tr><td><span className="pd-code">split</span></td><td>BUS</td><td>in, b0..bn</td><td>a bus into its bits, LSB first</td></tr>
                    <tr><td><span className="pd-code">join</span></td><td>BUS</td><td>A, B, out</td><td>low and high fields into a wider bus</td></tr>
                    <tr><td><span className="pd-code">slice</span></td><td>BUS</td><td>in, out</td><td>the width-bit field starting at index</td></tr>
                    <tr><td><span className="pd-code">pin</span></td><td>CHIPS</td><td>in, out</td><td>a chip&apos;s boundary leg</td></tr>
                    <tr><td><span className="pd-code">comp</span></td><td>CHIPS</td><td>definition</td><td>a placed chip instance</td></tr>
                  </tbody>
                </table>
              </div>
              <h4>OPERATOR TYPING</h4>
              <p className="pd-card-d">
                int ∘ int stays int (divide only when exact); anything with a
                number gives a number; comparisons give int 1/0; add also
                concatenates string+string and list+list.
              </p>
              <h4>HARDWARE CHANNELS</h4>
              <p className="pd-card-d">
                <span className="pd-code">KEY:</span> RIGHT LEFT UP DOWN SPACE
                A-Z 0-9 (held); <span className="pd-code">KEYEV:</span> LAST
                (name string) or a key (pressed this tick);
                <span className="pd-code"> MOUSE:</span> X Y L M R CLK;
                <span className="pd-code"> TIME:</span> TICKS MS SEC DT.
                Unknown reads int 0.
              </p>
              <h4>SCREEN</h4>
              <p className="pd-card-d">
                64×64, integers (0,0) to (63,63), 16-color palette, default pen
                7 (near-white), painter&apos;s order, out-of-bounds clipped.
              </p>
              <h4>ONE TICK</h4>
              <p className="pd-card-d">
                Sources seed (read and in snapshot at tick start) → the wave
                fires nodes → the first error aborts → writes, stores, disk,
                gfx and xy commit → a jump becomes the new location.
              </p>
              <h4>EDITOR</h4>
              <p className="pd-card-d">
                double-click = edit node or add from palette; drag from a
                node&apos;s right-edge port to wire; one wire per input port;
                Delete = remove selection; Ctrl/⌘+Enter = RUN; RESET = reboot
                (state cleared, disk kept); CLR = empty the canvas.
              </p>
              <h4>FILES</h4>
              <p className="pd-card-d">
                LIBRARY (built-ins + MY PROGRAMS), OPEN / SAVE / SAVE AS /
                EXPORT. The <span className="pd-code">.pol</span> format is
                lossless and byte-stable.
              </p>
            </div>
          </Sec>

          <footer className="pd-foot">
            <div>POLIAC v0.2. The node kinds, ports and behaviors in this
              document are the machine&apos;s instruction set (implementation:
              <span className="pd-code"> src/shape-computer/isa.ts</span>,
              verified by the test suites in
              <span className="pd-code"> scripts/</span>). When the machine
              grows, this document grows with it.</div>
            <div>All examples on this page execute the machine&apos;s real
              evaluator. Built from <span className="pd-code">documentation.md</span>.</div>
          </footer>
        </div>
      </div>
    </div>
  );
}

// the hero: the 1+1 tick, auto-replayed
function HeroWave() {
  const program = onePlusOne();
  const { activeNodes, activeConns, produced, done } = useTickWave(program, evaluate, 3000);
  return (
    <div style={{ maxWidth: 560, margin: "0 auto" }}>
      <NodeCanvas
        uid="hero"
        nodes={program.nodes}
        conns={program.conns}
        activeNodes={activeNodes}
        activeConns={activeConns}
        produced={produced}
      />
      <div className="pd-term" style={{ border: "none", borderTop: "1px solid var(--p-line)" }}>
        <span className="pd-term-prompt">OUT</span>
        {done ? <span className="pd-term-val">2</span> : <span className="pd-term-empty">…</span>}
      </div>
    </div>
  );
}

// §15 build sheets
function BuildSheet({ nodes, wires }: {
  nodes: Array<[string, string, string, string]>;
  wires: Array<[string, string, string]>;
}) {
  return (
    <details className="pd-details">
      <summary>BUILD SHEET · NODES AND WIRES</summary>
      <div className="pd-details-body">
        <div className="pd-tablewrap">
          <table className="pd-table">
            <thead><tr><th>#</th><th>name</th><th>kind</th><th>position</th><th>config</th></tr></thead>
            <tbody>
              {nodes.map((r, i) => (
                <tr key={r[0]}>
                  <td>{i + 1}</td>
                  <td>{r[0]}</td>
                  <td><span className="pd-code">{r[1]}</span></td>
                  <td>{r[2]}</td>
                  <td>{r[3]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="pd-tablewrap">
          <table className="pd-table">
            <thead><tr><th>wire</th><th>from</th><th>to (port)</th></tr></thead>
            <tbody>
              {wires.map((r) => (
                <tr key={r[0]}>
                  <td>{r[0]}</td>
                  <td>{r[1]}</td>
                  <td>{r[2]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </details>
  );
}
