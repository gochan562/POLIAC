"use client";

// One-off visual components for the docs sections. Everything that shows a
// node, a wire or a screen reuses the machine's own drawing code
// (evaluator.ts / screen.ts), so the pictures match the real editor.

import { useEffect, useMemo, useRef, useState } from "react";
import { COLOR, evaluate, poly, star } from "@/shape-computer/evaluator";
import { FILE_OPS, GFX_OPS, INPUT_DEVICES, OPERATORS } from "@/shape-computer/isa";
import { applyGfxCmds, newScreen, PALETTE, PALETTE_RGB } from "@/shape-computer/screen";
import type { ComponentDef } from "@/shape-computer/graph";
import type { Connection, GfxCmd, GfxOp, Node, Operator, Value } from "@/shape-computer/types";
import { NodeCanvas, useTickWave } from "./canvas";
import { cyclic, GALLERY, onePlusOne, waveDemo } from "./programs";

// ---------------------------------------------------------------- figure

export function Fig({ children, bar, caption }: {
  children: React.ReactNode; bar?: React.ReactNode; caption?: string;
}) {
  return (
    <figure className="pd-fig">
      {children}
      {bar && <div className="pd-fig-bar">{bar}</div>}
      {caption && <div className="pd-fig-cap">{caption}</div>}
    </figure>
  );
}

// ------------------------------------------------------------- §1 tabs map

export function TabsMap() {
  return (
    <div className="pd-grid2">
      <div className="pd-card">
        <div className="pd-card-t">
          <span style={{ color: COLOR.int }}>⌘</span> PROGRAM TAB
        </div>
        <p className="pd-card-d" style={{ marginBottom: 10 }}>
          The editor. A 2D canvas where you place nodes and wire them together.
          This is where programs are <strong>made</strong>.
        </p>
        <div className="pd-edmap" style={{ padding: 8 }}>
          <div style={{ display: "flex", gap: 4, marginBottom: 6 }}>
            {["VALUES", "STATE", "COMPUTE", "OUTPUT"].map((gp) => (
              <span key={gp} className="pd-chip" style={{ fontSize: 8, padding: "1px 6px" }}>{gp}</span>
            ))}
          </div>
          <NodeCanvas uid="tabs-program" nodes={onePlusOne().nodes} conns={onePlusOne().conns} />
        </div>
      </div>
      <div className="pd-card">
        <div className="pd-card-t">
          <span style={{ color: COLOR.xy }}>▣</span> COMPUTER TAB
        </div>
        <p className="pd-card-d" style={{ marginBottom: 10 }}>
          The console. The machine&apos;s screen, its state readouts, its
          keyboard and mouse. This is where programs <strong>run</strong> and
          <strong> receive input</strong>.
        </p>
        <div className="pd-edmap" style={{ padding: 8 }}>
          <div style={{ display: "flex", gap: 10 }}>
            <div style={{ width: 96, height: 96, background: "#000", border: "1px solid var(--p-line)", imageRendering: "pixelated" }} />
            <div style={{ flex: 1, fontSize: 10 }}>
              <div className="pd-stage-sub">STAGE</div>
              <div className="pd-stage-row"><span className="pd-stage-k">x</span><span className="pd-stage-v">2</span></div>
              <div className="pd-stage-sub">KEYS</div>
              <div className="pd-stage-row"><span className="pd-stage-k">RIGHT</span><span className="pd-stage-v" style={{ color: "var(--p-go)" }}>held</span></div>
              <div className="pd-stage-sub">CLOCK</div>
              <div className="pd-stage-row"><span className="pd-stage-k">TICKS</span><span className="pd-stage-v">17</span></div>
            </div>
          </div>
          <div className="pd-term" style={{ marginTop: 8 }}>
            <span className="pd-term-prompt">OUT</span>
            <span className="pd-term-val">2</span>
          </div>
        </div>
      </div>
    </div>
  );
}

// ------------------------------------------------------- §3 tick stepper

const PHASES = ["SEED · sources produce", "PROPAGATE · the wave travels", "SETTLE · sinks fire", "COMMIT · state changes land"];

export function TickStepper() {
  const program = useMemo(() => waveDemo(), []);
  const { activeNodes, activeConns, produced, done } = useTickWave(program, evaluate, 3400);
  const evCount = activeNodes.size + activeConns.size;
  const phase = done ? 3 : evCount <= 2 ? 0 : evCount <= 5 ? 1 : 2;
  return (
    <Fig
      bar={<span className="pd-pad-hint">{PHASES[phase]}</span>}
      caption="One tick of the counter program, replayed forever. The write commits after the wave, so the next tick reads the new value."
    >
      <div className="pd-fig-body">
        <NodeCanvas
          uid="tick-wave"
          nodes={program.nodes}
          conns={program.conns}
          activeNodes={activeNodes}
          activeConns={activeConns}
          produced={produced}
          displays={done ? { x: { valueType: "int", value: 0 } } : undefined}
        />
      </div>
    </Fig>
  );
}

// ------------------------------------------------------ §3 node anatomy

export function Anatomy() {
  const [node] = useState(() => ({
    id: "anatomy-v", kind: "value" as const, x: 190, y: 90, value: { valueType: "int" as const, value: 3 },
  }));
  return (
    <div className="pd-grid2" style={{ alignItems: "start" }}>
      <div className="pd-card">
        <div className="pd-card-t">A NODE, ANNOTATED</div>
        <NodeCanvas
          uid="anatomy"
          nodes={[node]}
          conns={[]}
          portLabels
        />
        <div className="pd-fig-cap">value 3: circle, green (int), size follows magnitude, one output port</div>
      </div>
      <div>
        <div className="pd-step">
          <div className="pd-step-n">1</div>
          <div className="pd-step-b">
            <div className="pd-step-t">a kind</div>
            <div className="pd-step-d">What it is. One of 26: <span className="pd-code">value</span>, <span className="pd-code">operator</span>, <span className="pd-code">write</span>, <span className="pd-code">jump</span>…</div>
          </div>
        </div>
        <div className="pd-step">
          <div className="pd-step-n">2</div>
          <div className="pd-step-b">
            <div className="pd-step-t">an optional configuration</div>
            <div className="pd-step-d">A constant, an operator, a command or a name. Edited by double-clicking the node.</div>
          </div>
        </div>
        <div className="pd-step">
          <div className="pd-step-n">3</div>
          <div className="pd-step-b">
            <div className="pd-step-t">a position</div>
            <div className="pd-step-d">Drag the body to move it. Layout is yours, and it is saved.</div>
          </div>
        </div>
        <div className="pd-step">
          <div className="pd-step-n">4</div>
          <div className="pd-step-b">
            <div className="pd-step-t">input ports and one output</div>
            <div className="pd-step-d">Wires land on named circles: <span className="pd-code">A</span> <span className="pd-code">B</span> <span className="pd-code">C</span> <span className="pd-code">in</span>, plus the single output on the right edge.</div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ------------------------------------------------------ §3 wiring rules

function BlockedWire({ variant }: { variant: "replace" | "source" }) {
  // hand-drawn rule diagrams
  return variant === "replace" ? (
    <svg viewBox="0 0 260 150" className="pd-svg">
      <path d="M 40 50 C 90 50, 90 60, 130 60" fill="none" stroke={COLOR.conn} strokeWidth="1.2" />
      <path d="M 40 110 C 90 110, 90 60, 130 60" fill="none" stroke={COLOR.connActive} strokeWidth="1.5" />
      <circle cx="40" cy="50" r="14" fill={COLOR.int} />
      <text x="40" y="54" textAnchor="middle" fontSize="10" fill={DARKTEXT}>1</text>
      <circle cx="40" cy="110" r="14" fill={COLOR.int} />
      <text x="40" y="114" textAnchor="middle" fontSize="10" fill={DARKTEXT}>2</text>
      <polygon points={poly(4, 26, -Math.PI / 2).split(" ").map((p) => { const [x, y] = p.split(","); return `${Number(x) + 160},${Number(y) + 60}`; }).join(" ")}
        fill="#0d1626" stroke={COLOR.op} strokeWidth="1.2" />
      <text x="160" y="64" textAnchor="middle" fontSize="11" fontWeight="600" fill={COLOR.op}>+</text>
      <circle cx="130" cy="60" r="6" fill={DARKTEXT} stroke={COLOR.op} strokeWidth="1.5" />
      <text x="118" y="44" fontSize="8" fill={COLOR.op}>A</text>
      <text x="130" y="140" textAnchor="middle" fontSize="9" fill="var(--p-warn)">the new wire replaced the old one</text>
    </svg>
  ) : (
    <svg viewBox="0 0 260 150" className="pd-svg">
      <path d="M 200 40 C 160 40, 140 75, 116 75" fill="none" stroke="#ef4444" strokeWidth="1.2" strokeDasharray="4 3" />
      <text x="205" y="36" fontSize="9" fill={COLOR.connActive}>a wire tries to enter</text>
      <circle cx="90" cy="75" r="18" fill={COLOR.int} />
      <text x="90" y="79" textAnchor="middle" fontSize="10" fill={DARKTEXT}>7</text>
      <text x="90" y="120" textAnchor="middle" fontSize="9" fill="var(--p-warn)">sources only send, never receive</text>
      <text x="90" y="58" textAnchor="middle" fontSize="12" fill="#ef4444">✕</text>
    </svg>
  );
}
const DARKTEXT = "#08131f";

export function WireRules() {
  return (
    <div className="pd-grid2">
      <div className="pd-card">
        <div className="pd-card-t">ONE WIRE PER INPUT PORT</div>
        <BlockedWire variant="replace" />
        <div className="pd-card-d">Dragging a new wire into a port that already has one <strong>replaces</strong> the old wire.</div>
      </div>
      <div className="pd-card">
        <div className="pd-card-t">SOURCES TAKE NO WIRES</div>
        <BlockedWire variant="source" />
        <div className="pd-card-d"><span className="pd-code">value</span>, <span className="pd-code">read</span>, <span className="pd-code">in</span> and <span className="pd-code">label</span> are origins: they only send.</div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------- §4 editor map

export function EditorMap() {
  return (
    <div className="pd-edmap">
      <div className="pd-ed-topbar">
        {["LIBRARY", "OPEN", "SAVE", "SAVE AS", "EXPORT"].map((b) => (
          <span key={b} className="pd-ed-btn">{b}</span>
        ))}
        <span style={{ flex: 1 }} />
        <span className="pd-ed-btn">CLR</span>
        <span className="pd-ed-btn">RESET</span>
        <span className="pd-ed-btn is-go">RUN</span>
        <span className="pd-ed-btn">×1</span>
        <span className="pd-ed-btn is-go">LOOP</span>
      </div>
      <div className="pd-ed-main">
        <div className="pd-ed-pal">
          <div className="pd-ed-pal-h">INSTRUCTIONS</div>
          {[["VALUES", "INT NUM STR LIST"], ["STATE", "READ WRITE LOAD STORE"], ["COMPUTE", "ADD SUB MUL DIV IF"], ["CONTROL", "LABEL JUMP JIF"], ["INPUT", "IN"], ["OUTPUT", "PRINT DISPLAY XY"], ["SCREEN", "CLS PEN PX RECT"], ["DISK", "FREAD FWRITE"]].map(([g, rows]) => (
            <div key={g}>
              <div className="pd-ed-pal-h" style={{ color: "var(--p-go)" }}>{g}</div>
              {rows.split(" ").map((r) => (
                <div key={r} className="pd-ed-pal-row">· {r}</div>
              ))}
            </div>
          ))}
        </div>
        <div className="pd-ed-canvas" style={{ padding: 6 }}>
          <div style={{ position: "absolute", top: 8, left: 10 }} className="pd-ed-tag">③ top bar: files + run controls</div>
          <div style={{ position: "absolute", top: 52, left: 4, width: 108 }} className="pd-ed-tag">① palette: all 26 kinds, grouped</div>
          <div style={{ position: "absolute", bottom: 42, right: 10 }} className="pd-ed-tag">② canvas: place + wire</div>
          <div style={{ paddingTop: 76, paddingBottom: 10 }}>
            <NodeCanvas uid="editor-map" nodes={onePlusOne().nodes} conns={onePlusOne().conns} />
          </div>
        </div>
      </div>
      <div className="pd-ed-strip">
        ④ OUTPUT strip prints values · ERROR strip reports the first fault of a tick · ⑤ legend (bottom left) shows the color code of every type and node kind
      </div>
    </div>
  );
}

// ------------------------------------------------------- §5 type circles

const TYPE_CHOICES: Array<{ label: string; v: Value }> = [
  { label: "int 1", v: { valueType: "int", value: 1 } },
  { label: "int 10", v: { valueType: "int", value: 10 } },
  { label: "int 1000000", v: { valueType: "int", value: 1000000 } },
  { label: "number 3.14", v: { valueType: "number", value: 3.14 } },
  { label: "string \"HI\"", v: { valueType: "string", value: "HI" } },
  { label: "list [1,2,3]", v: { valueType: "list", items: [
    { valueType: "int", value: 1 }, { valueType: "int", value: 2 }, { valueType: "int", value: 3 },
  ] } },
];

export function TypePlay() {
  const [idx, setIdx] = useState(1);
  const v = TYPE_CHOICES[idx].v;
  const node = { id: "type-v", kind: "value" as const, x: 200, y: 90, value: v };
  return (
    <Fig
      bar={TYPE_CHOICES.map((c, i) => (
        <button key={c.label} type="button" className={`pd-btn ${i === idx ? "is-on" : ""}`}
          style={i === idx ? { background: "rgba(34,211,238,0.12)", color: "#22d3ee", borderColor: "rgba(34,211,238,0.55)" } : undefined}
          onClick={() => setIdx(i)}>
          {c.label}
        </button>
      ))}
      caption="Circle size is data: it grows with the magnitude of the number (logarithmically). Strings and lists are a fixed size. Colors never lie: green int, blue number, orange string, purple list."
    >
      <div className="pd-fig-body" style={{ maxWidth: 420, margin: "0 auto" }}>
        <NodeCanvas uid="type-play" nodes={[node]} conns={[]} />
      </div>
    </Fig>
  );
}

// ------------------------------------------------------ §6 node gallery

export function NodeGallery() {
  const groups = [...new Set(GALLERY.map((e) => e.group))];
  return (
    <div>
      {groups.map((grp) => (
        <div key={grp}>
          <h4 className="pd-h3" style={{ color: "var(--p-go)" }}>{grp}</h4>
          <div className="pd-grid2">
            {GALLERY.filter((e) => e.group === grp).map((e) => (
              <div key={e.name + (e.config ?? "")} className="pd-card">
                <div className="pd-card-t">
                  <span className="pd-code" style={{ color: "#9fe8c0" }}>{e.name}</span>
                  {e.config && <span style={{ color: "var(--p-faint)", fontSize: 10 }}>config: {e.config}</span>}
                </div>
                <div style={{ maxWidth: 300, margin: "0 auto" }}>
                  <NodeCanvas uid={`gal-${e.node.id}`} nodes={[e.node]} conns={[]} defs={e.defs} portLabels />
                </div>
                <div className="pd-card-d">
                  {e.behavior}
                  {e.note && <div style={{ marginTop: 6, color: "var(--p-faint)" }}>{e.note}</div>}
                </div>
                <div style={{ marginTop: 8 }}>
                  <span className="pd-chip"><b>ports</b> {e.ports}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

// ------------------------------------------------------ §6 op shapes row

export function OpsRow() {
  const shape = (op: Operator): string => {
    if (op === "add" || op === "sub") return poly(4, 13);
    if (op === "multiply") return poly(5, 13);
    if (op === "divide") return star(5, 15, 6.5);
    return poly(3, 15);
  };
  return (
    <div className="pd-grid3">
      {OPERATORS.map((op) => {
        const sym = { add: "+", sub: "−", multiply: "×", divide: "÷", lt: "<", gt: ">", eq: "=", neq: "≠" }[op];
        return (
          <div key={op} className="pd-card" style={{ textAlign: "center", padding: "10px 8px" }}>
            <svg viewBox="-18 -18 36 36" style={{ width: 54, height: 54 }}>
              <polygon points={shape(op)} fill="#0d1626" stroke={COLOR.op} strokeWidth="1.2" />
              <text textAnchor="middle" dy="0.35em" fontSize="11" fontWeight="600" fill={COLOR.op}>{sym}</text>
            </svg>
            <div style={{ fontSize: 10, color: "var(--p-fg)", letterSpacing: "0.08em", marginTop: 4 }}>{op}</div>
          </div>
        );
      })}
    </div>
  );
}

// --------------------------------------------------------- §7 state doors

export function StateDoors() {
  return (
    <div className="pd-fig" style={{ padding: "18px 12px" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 10, flexWrap: "wrap" }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div className="pd-card" style={{ padding: "8px 12px", borderColor: COLOR.read }}>
            <span style={{ color: COLOR.read, fontWeight: 700 }}>read x</span>
            <div className="pd-card-d">static name in, value out</div>
          </div>
          <div className="pd-card" style={{ padding: "8px 12px", borderColor: COLOR.load }}>
            <span style={{ color: COLOR.load, fontWeight: 700 }}>load A</span>
            <div className="pd-card-d">computed address in, value out</div>
          </div>
        </div>
        <div style={{ fontSize: 18, color: "var(--p-faint)" }}>→</div>
        <div style={{
          border: "1px dashed var(--p-amber)",
          padding: "18px 22px",
          textAlign: "center",
          background: "rgba(251,191,36,0.04)",
        }}>
          <div style={{ fontSize: 11, letterSpacing: "0.18em", color: "var(--p-amber)", fontWeight: 700 }}>ONE STATE SPACE</div>
          <div style={{ fontSize: 11, color: "var(--p-dim)", marginTop: 6 }}>
            <span className="pd-code">&quot;x&quot;</span> a string names a <strong>variable</strong><br />
            <span className="pd-code">3</span> an int addresses <strong>memory cell 3</strong><br />
            unwritten addresses read <span className="pd-code">0</span>
          </div>
        </div>
        <div style={{ fontSize: 18, color: "var(--p-faint)" }}>→</div>
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div className="pd-card" style={{ padding: "8px 12px", borderColor: COLOR.write }}>
            <span style={{ color: COLOR.write, fontWeight: 700 }}>write x</span>
            <div className="pd-card-d">value in, static name</div>
          </div>
          <div className="pd-card" style={{ padding: "8px 12px", borderColor: COLOR.store }}>
            <span style={{ color: COLOR.store, fontWeight: 700 }}>store A,B</span>
            <div className="pd-card-d">value in, computed address</div>
          </div>
        </div>
      </div>
      <div className="pd-fig-cap" style={{ borderTop: "none", textAlign: "center" }}>
        Four nodes, four doors into the same room. read/write when you know the name at build time; load/store when the address is data.
      </div>
    </div>
  );
}

// ---------------------------------------------------------- §9 channels

export function ChannelCards() {
  const icons: Record<string, string> = { KEY: "⌨", KEYEV: "↯", MOUSE: "🖱", TIME: "◷" };
  return (
    <div className="pd-grid2">
      {INPUT_DEVICES.map((d) => (
        <div key={d.dev} className="pd-card">
          <div className="pd-card-t">
            <span style={{ color: COLOR.in }}>{icons[d.dev]}</span>
            <span className="pd-code">{d.dev}:</span>
            <span style={{ color: "var(--p-faint)", fontSize: 10 }}>{d.dev === "KEYEV" ? "edge" : d.dev === "KEY" ? "level" : "readout"}</span>
          </div>
          <div style={{ margin: "8px 0" }}>
            {d.channels.split(", ").map((ch) => (
              <span key={ch} className="pd-chip">{ch.trim()}</span>
            ))}
          </div>
          <div className="pd-card-d">{d.hint}</div>
        </div>
      ))}
    </div>
  );
}

// ---------------------------------------------------------- §10 screen

export function ScreenFrame({ cmds, size = 192, label }: {
  cmds: GfxCmd[]; size?: number; label?: string;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ctx = el.getContext("2d");
    if (!ctx) return;
    const fb = newScreen();
    applyGfxCmds(fb, cmds, 7);
    const img = ctx.createImageData(64, 64);
    for (let i = 0; i < 64 * 64; i++) {
      const [r, g, b] = PALETTE_RGB[fb[i]] ?? [0, 0, 0];
      img.data[i * 4] = r;
      img.data[i * 4 + 1] = g;
      img.data[i * 4 + 2] = b;
      img.data[i * 4 + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
  }, [cmds, size]);
  return (
    <div className="pd-screen-card">
      <canvas ref={ref} width={64} height={64} className="pd-screen-cv" style={{ width: size, height: size }} />
      {label && <div className="pd-screen-t">{label}</div>}
    </div>
  );
}

export function PaletteGrid() {
  const names = ["black", "dark navy", "maroon", "dark green", "brown", "slate", "grey", "near-white", "red", "orange", "yellow", "green", "blue", "lavender", "pink", "peach"];
  return (
    <div className="pd-pal">
      {PALETTE.map((hex, i) => (
        <div key={i} className={`pd-sw ${i === 7 ? "is-def" : ""}`}>
          <div className="pd-sw-c" style={{ background: hex }} />
          <div className="pd-sw-t"><span>{i}</span><span>{names[i]}</span></div>
        </div>
      ))}
    </div>
  );
}

export function PenDemo() {
  const a: GfxCmd[] = [
    { op: "cls" }, { op: "pen", color: 8 }, { op: "rect", x: 14, y: 14, w: 36, h: 36 },
  ];
  const b: GfxCmd[] = [
    { op: "cls" }, { op: "rect", x: 14, y: 14, w: 36, h: 36 }, { op: "pen", color: 8 },
  ];
  return (
    <div className="pd-screens">
      <ScreenFrame cmds={a} label="pen 8, then rect → red" />
      <ScreenFrame cmds={b} label="rect, then pen 8 → default near-white" />
    </div>
  );
}

// ------------------------------------------------------------- §14 cycle

export function CycleDemo() {
  const program = useMemo(() => cyclic(), []);
  return (
    <Fig caption="A node that transitively feeds itself is refused before execution: loops in time are fine (jumps), loops in data flow are not.">
      <div className="pd-fig-body">
        <NodeCanvas uid="cycle" nodes={program.nodes} conns={program.conns} />
      </div>
      <div className="pd-term">
        <span className="pd-term-err">ERROR: CIRCULAR DEPENDENCY</span>
      </div>
    </Fig>
  );
}

// ------------------------------------------------------------- §16 save

export function ProvMarkers() {
  const items = [
    { m: "◆", t: "saved in MY PROGRAMS", d: "yours, editable, browser-local" },
    { m: "▣", t: "built-in library app", d: "read-only · SAVE AS your own copy" },
    { m: "▤", t: "opened from disk", d: "imported .pol file" },
    { m: "○", t: "unsaved", d: "not yet in MY PROGRAMS" },
  ];
  return (
    <div className="pd-prov">
      {items.map((i) => (
        <div key={i.m} className="pd-prov-item">
          <span className="pd-prov-m">{i.m}</span>
          <span><strong style={{ color: "var(--p-fg)" }}>{i.t}</strong><br />{i.d}</span>
        </div>
      ))}
    </div>
  );
}

// ------------------------------------------------------- §6 gfx/file ops

export function GfxOpCards() {
  const portsOf: Record<GfxOp, string> = {
    cls: "in: fire",
    pen: "in: color 0..15",
    px: "A: x, B: y",
    rect: "A: x, B: y, C: w, in: h",
    line: "A: x1, B: y1, C: x2, in: y2",
    circle: "A: cx, B: cy, C: r",
    text: "A: x, B: y, in: string",
  };
  const desc: Record<GfxOp, string> = {
    cls: "clear the whole screen to color 0 (black)",
    pen: "set the drawing color for later commands",
    px: "one pixel",
    rect: "filled rectangle at (x, y), size w × h",
    line: "straight line between two points",
    circle: "circle outline; r = 0 draws the center pixel",
    text: "text at (x, y), 5×7 pixel font, 6 px per character",
  };
  return (
    <div className="pd-grid3">
      {GFX_OPS.map((op) => (
        <div key={op} className="pd-card" style={{ padding: "10px 12px" }}>
          <div className="pd-card-t"><span className="pd-code">{op}</span></div>
          <div className="pd-card-d">{desc[op]}</div>
          <div style={{ marginTop: 6 }}>
            <span className="pd-chip">{portsOf[op]}</span>
          </div>
        </div>
      ))}
    </div>
  );
}

export function FileOpCards() {
  const rows: Record<string, [string, string]> = {
    read: ["A: path", "the file's value: a string (text) or a list of ints (binary)"],
    write: ["A: path, B: data", "int: bytes written. String → text file, list of ints 0..255 → binary"],
    delete: ["A: path", "int 1"],
    rename: ["A: from, B: to", "int 1"],
    mkdir: ["A: path", "int 1"],
    list: ["A: path", "list of entry names (strings) in that directory"],
    exists: ["A: path", "int 1 or 0. A missing path is an answer, not an error"],
  };
  return (
    <div className="pd-tablewrap">
      <table className="pd-table">
        <thead><tr><th>op</th><th>ports</th><th>output</th></tr></thead>
        <tbody>
          {FILE_OPS.map((op) => (
            <tr key={op}>
              <td><span className="pd-code">{op}</span></td>
              <td style={{ whiteSpace: "nowrap" }}>{rows[op][0]}</td>
              <td>{rows[op][1]}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ---------------------------------------------------------- error strip

export function ErrorStrip({ msg }: { msg: string }) {
  return (
    <div className="pd-term" style={{ border: "1px solid var(--p-line)" }}>
      <span className="pd-term-err">{msg}</span>
    </div>
  );
}

// -------------------------------------------------- §6 buses and chips

// a 4-bit bus split into bits, two of which are re-joined into a 2-bit bus
export function BusDiagram() {
  const nodes: Node[] = [
    { id: "bv", kind: "value", x: 60, y: 90, value: { valueType: "int", value: 11 } },
    { id: "bs", kind: "split", x: 220, y: 90, width: 4 },
    { id: "bj", kind: "join", x: 430, y: 90 },
    { id: "bp", kind: "print", x: 590, y: 90 },
  ];
  const conns: Connection[] = [
    { id: "bc1", from: "bv", to: "bs", port: "in", width: 4 },
    { id: "bc2", from: "bs", to: "bj", port: "A", fromPort: "b0", width: 1 },
    { id: "bc3", from: "bs", to: "bj", port: "B", fromPort: "b1", width: 1 },
    { id: "bc4", from: "bj", to: "bp", width: 2 },
  ];
  return <NodeCanvas uid="bus-diagram" nodes={nodes} conns={conns} portLabels />;
}

// one chip from the outside and from the inside: the same circuitry
const ADDER_DEF: ComponentDef = {
  id: "docs_adder",
  name: "ADDER",
  nodes: [
    { id: "pa", kind: "pin", x: 110, y: 90, dir: "in", name: "A" },
    { id: "pb", kind: "pin", x: 110, y: 160, dir: "in", name: "B" },
    { id: "padd", kind: "operator", x: 290, y: 125, op: "add" },
    { id: "py", kind: "pin", x: 450, y: 125, dir: "out", name: "Y" },
  ],
  conns: [
    { id: "pi1", from: "pa", to: "padd", port: "A" },
    { id: "pi2", from: "pb", to: "padd", port: "B" },
    { id: "pi3", from: "padd", to: "py", port: "in" },
  ],
};

export function ChipDiagram({ inside }: { inside?: boolean }) {
  const nodes: Node[] = inside
    ? ADDER_DEF.nodes
    : [{ id: "inst", kind: "comp", x: 120, y: 120, ref: ADDER_DEF.id }];
  return (
    <NodeCanvas uid={inside ? "chip-inside" : "chip-outside"} nodes={nodes}
      conns={inside ? ADDER_DEF.conns : []} defs={[ADDER_DEF]} portLabels />
  );
}
