"use client";

// Runner: a small, self-contained POLIAC machine for the docs. It executes
// the REAL evaluator (src/shape-computer/evaluator.ts) with the same commit
// discipline as the machine's Runtime (runtime.ts): reads snapshot at tick
// start, writes/stores/disk/display/gfx/xy commit after the wave, jumps
// move the control location, a flow program with no jump halts.

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { evaluate, fmt } from "@/shape-computer/evaluator";
import { parseChannel } from "@/shape-computer/isa";
import { applyFsOp, cloneFs, fsWalk, newFs, type FsDir } from "@/shape-computer/fs";
import {
  applyGfxCmds, DEFAULT_PEN, newScreen, PALETTE, PALETTE_RGB,
  type Framebuffer,
} from "@/shape-computer/screen";
import type { Node, Program, Result, Value } from "@/shape-computer/types";
import { NodeCanvas } from "./canvas";

type MachineState = {
  mem: Map<number | string, Value>;
  pc?: string | null;         // control location; null = halted (flow only)
  fs: FsDir;
  fb: Framebuffer;
  pen: number;
  displays: Record<string, Value>;
  xy: { x: number; y: number } | null;
  trail: { x: number; y: number }[];
  ticks: number;
  epoch: number;
  lastStepAt: number | null;
  outs: Value[];
  errs: string[];
  log: Array<{ n: number; text: string; err: boolean }>;
};

const freshState = (fs?: FsDir): MachineState => ({
  mem: new Map(),
  pc: undefined,
  fs: fs ? cloneFs(fs) : newFs(),
  fb: newScreen(),
  pen: DEFAULT_PEN,
  displays: {},
  xy: null,
  trail: [],
  ticks: 0,
  epoch: typeof performance !== "undefined" ? performance.now() : 0,
  lastStepAt: null,
  outs: [],
  errs: [],
  log: [],
});

const SPEEDS = [
  { label: "×1", ms: 200 },
  { label: "×4", ms: 50 },
  { label: "×12", ms: 16 },
];

const PC_COLOR = "#f43f5e";

export type RunnerProps = {
  uid: string;
  title?: string;
  program: Program;
  initialMem?: Array<[number | string, Value]>;
  initialFs?: FsDir;
  entryLabel?: string;
  keys?: boolean;
  keypad?: string[];
  stage?: boolean;
  plot?: boolean;
  screen?: boolean;
  disk?: boolean;
  log?: boolean;
  note?: string;
};

export function Runner({
  uid, title, program, initialMem, initialFs, entryLabel,
  keys, keypad, stage = true, plot, screen, disk, log, note,
}: RunnerProps) {
  const st = useRef<MachineState>(freshState(initialFs));
  const [, force] = useState(0);
  const rerender = useCallback(() => force((v) => v + 1), []);

  // input hardware: level (held) + edges (pressed since the previous tick)
  const held = useRef<Set<string>>(new Set());
  const pressed = useRef<string[]>([]);
  const [heldView, setHeldView] = useState<Set<string>>(new Set());

  const [looping, setLooping] = useState(false);
  const [speed, setSpeed] = useState(SPEEDS[0].ms);
  const [anim, setAnim] = useState<{
    nodes: Set<string>; conns: Set<string>; produced: Record<string, Value>;
  } | null>(null);

  // seed initial memory once
  const seeded = useRef(false);
  if (!seeded.current) {
    seeded.current = true;
    if (initialMem) for (const [k, v] of initialMem) st.current.mem.set(k, v);
  }

  const flow = useMemo(() => program.nodes.some((n) => n.kind === "label"), [program]);

  const pressKey = useCallback((ch: string, on: boolean) => {
    if (on) {
      if (!held.current.has(ch)) {
        held.current.add(ch);
        pressed.current.push(ch);
      }
    } else {
      held.current.delete(ch);
    }
    setHeldView(new Set(held.current));
  }, []);

  const readInput = useCallback((name: string, drained: string[]): Value => {
    const ch = parseChannel(name);
    if (!ch) return { valueType: "int", value: 0 };
    if (ch.dev === "KEY") return { valueType: "int", value: held.current.has(ch.ch) ? 1 : 0 };
    if (ch.dev === "KEYEV") {
      if (ch.ch === "LAST") {
        const last = drained.length ? drained[drained.length - 1] : "";
        return { valueType: "string", value: last };
      }
      return { valueType: "int", value: drained.includes(ch.ch) ? 1 : 0 };
    }
    // MOUSE has no live hardware on the docs page; TIME is injected below
    return { valueType: "int", value: 0 };
  }, []);

  const tick = useCallback(() => {
    const s = st.current;
    const now = typeof performance !== "undefined" ? performance.now() : Date.now();
    const time = {
      ticks: s.ticks,
      ms: Math.max(0, Math.round(now - s.epoch)),
      sec: Math.max(0, (now - s.epoch) / 1000),
      dt: s.lastStepAt === null ? 0 : Math.max(0, Math.round(now - s.lastStepAt)),
    };
    s.lastStepAt = now;

    // edge events drain on EVERY executed tick (halted ticks included)
    const drained = pressed.current;
    pressed.current = [];

    // halted flow program: the clock keeps ticking, nothing executes
    if (flow && s.pc === null) {
      s.ticks++;
      s.log = [{ n: s.ticks, text: "halted · nothing executes", err: false }, ...s.log].slice(0, 10);
      rerender();
      return;
    }

    // inject (mirror runtime.inject): read/in seed from tick-start state
    const injected: Node[] = program.nodes.map((n) => {
      if (n.kind === "read") {
        return { ...n, value: s.mem.get(n.name ?? "_") ?? { valueType: "int", value: 0 } };
      }
      if (n.kind === "in") {
        const ch = parseChannel(n.name ?? "");
        if (ch?.dev === "TIME") {
          if (ch.ch === "TICKS") return { ...n, value: { valueType: "int", value: time.ticks } };
          if (ch.ch === "MS") return { ...n, value: { valueType: "int", value: time.ms } };
          if (ch.ch === "SEC") return { ...n, value: { valueType: "number", value: Math.round(time.sec * 100) / 100 } };
          if (ch.ch === "DT") return { ...n, value: { valueType: "int", value: time.dt } };
          return { ...n, value: { valueType: "int", value: 0 } };
        }
        return { ...n, value: readInput(n.name ?? "", drained) };
      }
      return n;
    });

    const r: Result = evaluate(
      { nodes: injected, conns: program.conns },
      s.mem, flow ? (s.pc ?? undefined) : undefined, s.fs,
    );

    // commit (mirror runtime.step)
    for (const w of r.writes) s.mem.set(w.name, w.value);
    for (const sto of r.stores) s.mem.set(sto.addr, sto.value);
    for (const f of r.fsops) applyFsOp(s.fs, f);
    for (const d of r.displays) s.displays[d.name] = d.value;
    if (r.xy) { s.xy = r.xy; s.trail = [...s.trail, r.xy].slice(-300); }
    if (r.gfx.length) s.pen = applyGfxCmds(s.fb, r.gfx, s.pen);
    if (flow) s.pc = r.pc !== undefined ? r.pc : (r.errs.length ? s.pc : null);
    s.ticks++;
    s.outs = r.outs;
    s.errs = r.errs;

    // tick log
    const parts: string[] = [];
    if (r.outs.length) parts.push(`print ${r.outs.map(fmt).join(" ")}`);
    for (const w of r.writes) parts.push(`${w.name} := ${fmt(w.value)}`);
    for (const sto of r.stores) {
      parts.push(`@${typeof sto.addr === "string" ? sto.addr : `[${sto.addr}]`} := ${fmt(sto.value)}`);
    }
    for (const d of r.displays) parts.push(`display ${d.name} = ${fmt(d.value)}`);
    if (r.pc) parts.push(`→ ${r.pc}`);
    if (!parts.length && !r.errs.length) parts.push("(no effects)");
    s.log = [{ n: s.ticks, text: parts.join(" · "), err: r.errs.length > 0 }, ...s.log].slice(0, 10);

    // animate the wave from the real evaluation events
    const evs = r.evs;
    const stepMs = Math.min(70, Math.max(26, Math.round(480 / Math.max(1, evs.length))));
    const nodes = new Set<string>();
    const conns = new Set<string>();
    const produced: Record<string, Value> = {};
    let i = 0;
    setAnim({ nodes: new Set(), conns: new Set(), produced: {} });
    const advance = () => {
      if (i >= evs.length) return;
      const e = evs[i++];
      if (e.type === "node" || e.type === "produce") nodes.add(e.id);
      if (e.type === "conn") conns.add(e.id);
      if (e.type === "produce") produced[e.id] = e.value;
      setAnim({ nodes: new Set(nodes), conns: new Set(conns), produced: { ...produced } });
      if (i < evs.length) setTimeout(advance, stepMs);
    };
    if (evs.length) setTimeout(advance, 30);

    rerender();
  }, [program, flow, readInput, rerender]);

  const reset = useCallback(() => {
    st.current = freshState(initialFs);
    if (initialMem) for (const [k, v] of initialMem) st.current.mem.set(k, v);
    setAnim(null);
    setLooping(false);
    rerender();
  }, [initialFs, initialMem, rerender]);

  // LOOP: fixed cadence per speed
  useEffect(() => {
    if (!looping) return;
    const iv = setInterval(tick, speed);
    return () => clearInterval(iv);
  }, [looping, speed, tick]);

  const s = st.current;

  // the canvas shows the machine's injected view: read/in nodes carry their
  // current tick-start values, exactly like the editor's live readouts.
  // Recomputed every render on purpose: the machine state lives in a ref.
  const viewNodes = program.nodes.map((n) => {
    if (n.kind === "read") {
      return { ...n, value: s.mem.get(n.name ?? "_") ?? { valueType: "int" as const, value: 0 } };
    }
    if (n.kind === "in") {
      const ch = parseChannel(n.name ?? "");
      if (ch?.dev === "TIME") return { ...n, value: { valueType: "int" as const, value: s.ticks } };
      return { ...n, value: readInput(n.name ?? "", []) };
    }
    return n;
  });

  const vars = [...s.mem.entries()].filter(([k]) => typeof k === "string") as Array<[string, Value]>;
  const cells = [...s.mem.entries()].filter(([k]) => typeof k === "number") as Array<[number, Value]>;
  const displayNodes = program.nodes.filter((n) => n.kind === "display");
  const diskRows = disk ? fsWalk(s.fs) : [];
  const location = flow ? (s.pc === null ? "HALTED" : (s.pc ?? "START")) : null;

  return (
    <figure className="pd-fig" id={`runner-${uid}`}>
      {title && (
        <div className="pd-fig-bar" style={{ borderBottom: "1px solid var(--p-line)" }}>
          <span className="pd-stage-sub" style={{ margin: 0 }}>{title}</span>
        </div>
      )}
      <div className="pd-runner">
        <div className="pd-runner-main">
          <div className="pd-runner-canvas">
            <NodeCanvas
              uid={uid}
              nodes={viewNodes}
              conns={program.conns}
              activeNodes={anim?.nodes}
              activeConns={anim?.conns}
              produced={anim?.produced}
              displays={s.displays}
              xyPos={s.xy}
              entryLabel={entryLabel}
            />
          </div>
          {(stage || plot || screen || disk) && (
            <div style={{ display: "flex", flexWrap: "wrap" }}>
              {screen && (
                <div className="pd-stage">
                  <div className="pd-stage-sub">SCREEN 64×64</div>
                  <canvas
                    width={64} height={64}
                    className="pd-screen-cv"
                    style={{ width: 132, height: 132, maxWidth: "none" }}
                    ref={(el) => {
                      if (!el) return;
                      const ctx = el.getContext("2d");
                      if (!ctx) return;
                      const img = ctx.createImageData(64, 64);
                      for (let i = 0; i < 64 * 64; i++) {
                        const [r, g, b] = PALETTE_RGB[s.fb[i]] ?? [0, 0, 0];
                        img.data[i * 4] = r;
                        img.data[i * 4 + 1] = g;
                        img.data[i * 4 + 2] = b;
                        img.data[i * 4 + 3] = 255;
                      }
                      ctx.putImageData(img, 0, 0);
                    }}
                  />
                </div>
              )}
              {plot && (
                <div className="pd-stage">
                  <div className="pd-stage-sub">XY PLOTTER</div>
                  <div className="pd-xy-pad">
                    {s.trail.map((p, i) => (
                      <span key={i} className="pd-xy-dot" style={{
                        left: `${(p.x / 64) * 100}%`,
                        top: `${(p.y / 64) * 100}%`,
                        opacity: 0.25 + 0.75 * (i / Math.max(1, s.trail.length - 1)),
                      }} />
                    ))}
                  </div>
                  <div className="pd-stage-row" style={{ marginTop: 6 }}>
                    <span className="pd-stage-k">POS</span>
                    <span className="pd-stage-v">{s.xy ? `${Math.round(s.xy.x)},${Math.round(s.xy.y)}` : "-"}</span>
                  </div>
                </div>
              )}
              {disk && (
                <div className="pd-disk">
                  <div className="pd-stage-sub">DISK</div>
                  {diskRows.length === 0 && <div className="pd-stage-empty">(empty)</div>}
                  {diskRows.map((e) => (
                    <div key={e.path} className={`pd-disk-row ${e.type === "dir" ? "is-dir" : e.binary ? "is-bin" : ""}`}>
                      <span>{e.type === "dir" ? "▸" : "·"}</span>
                      <span className="pd-disk-path">/{e.path}</span>
                      <span className="pd-disk-meta">{e.type === "file" ? `${e.bytes}B` : ""}</span>
                    </div>
                  ))}
                </div>
              )}
              {stage && (
                <div className="pd-stage">
                  <div className="pd-stage-sub">STAGE</div>
                  {location !== null && (
                    <>
                      <div className="pd-stage-row">
                        <span className="pd-stage-k">PC</span>
                        <span className="pd-stage-v" style={{ color: s.pc === null ? "var(--p-warn)" : PC_COLOR }}>{location}</span>
                      </div>
                    </>
                  )}
                  <div className="pd-stage-row">
                    <span className="pd-stage-k">TICKS</span>
                    <span className="pd-stage-v">{s.ticks}</span>
                  </div>
                  <div className="pd-stage-sub">VARIABLES</div>
                  {vars.length === 0 && <div className="pd-stage-empty">none</div>}
                  {vars.map(([k, v]) => (
                    <div key={k} className="pd-stage-row">
                      <span className="pd-stage-k">{k}</span>
                      <span className="pd-stage-v">{fmt(v)}</span>
                    </div>
                  ))}
                  {cells.length > 0 && (
                    <>
                      <div className="pd-stage-sub">MEMORY</div>
                      {cells.slice(0, 8).map(([k, v]) => (
                        <div key={k} className="pd-stage-row">
                          <span className="pd-stage-k">[{k}]</span>
                          <span className="pd-stage-v">{fmt(v)}</span>
                        </div>
                      ))}
                      {cells.length > 8 && <div className="pd-stage-empty">+{cells.length - 8} more</div>}
                    </>
                  )}
                  {displayNodes.length > 0 && (
                    <>
                      <div className="pd-stage-sub">DISPLAY</div>
                      {displayNodes.map((d) => (
                        <div key={d.id} className="pd-stage-row">
                          <span className="pd-stage-k">{d.name}</span>
                          <span className="pd-stage-v">
                            {s.displays[d.name ?? "_"] !== undefined ? fmt(s.displays[d.name ?? "_"]) : "-"}
                          </span>
                        </div>
                      ))}
                    </>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="pd-fig-bar" style={{ borderTop: "1px solid var(--p-line)" }}>
          <button type="button" className="pd-btn pd-btn-go" onClick={tick}>RUN</button>
          <button
            type="button"
            className={`pd-btn pd-btn-go ${looping ? "is-on" : ""}`}
            onClick={() => setLooping((v) => !v)}
          >
            {looping ? "STOP" : "LOOP"}
          </button>
          <span className="pd-speed">
            {SPEEDS.map((sp) => (
              <button key={sp.label} type="button"
                className={`pd-btn ${speed === sp.ms ? "is-on" : ""}`}
                onClick={() => setSpeed(sp.ms)}>
                {sp.label}
              </button>
            ))}
          </span>
          <button type="button" className="pd-btn pd-btn-warn" onClick={reset}>RESET</button>
          {note && <span className="pd-pad-hint">{note}</span>}
        </div>

        {keys && keypad && keypad.length > 0 && (
          <div className="pd-fig-bar" style={{ borderTop: "none" }}>
            <div className="pd-pad">
              <span className="pd-stage-sub" style={{ margin: 0, marginRight: 6 }}>KEYS</span>
              {keypad.map((k) => (
                <button
                  key={k}
                  type="button"
                  className={`pd-key ${heldView.has(k) ? "is-hold" : ""}`}
                  onPointerDown={(e) => { e.preventDefault(); pressKey(k, true); }}
                  onPointerUp={() => pressKey(k, false)}
                  onPointerLeave={() => pressKey(k, false)}
                  onPointerCancel={() => pressKey(k, false)}
                >
                  {k === "SPACE" ? "␣" : k}
                </button>
              ))}
              <span className="pd-pad-hint">press and hold, then LOOP</span>
            </div>
          </div>
        )}

        {log && s.log.length > 0 && (
          <div className="pd-log">
            {s.log.map((row, i) => (
              <div key={`${row.n}-${i}`} className={`pd-log-row ${row.err ? "is-err" : ""}`}>
                <span className="pd-log-n">#{row.n}</span>
                <span>{row.text}</span>
              </div>
            ))}
          </div>
        )}

        <div className="pd-term">
          <span className="pd-term-prompt">OUT</span>
          {s.outs.length === 0 && <span className="pd-term-empty">nothing printed yet</span>}
          {s.outs.map((v, i) => (
            <span key={i} className="pd-term-val">{fmt(v)}</span>
          ))}
        </div>
        {s.errs.length > 0 && (
          <div className="pd-term" style={{ borderTop: "none" }}>
            <span className="pd-term-err">{s.errs[0]}</span>
          </div>
        )}
      </div>
    </figure>
  );
}
