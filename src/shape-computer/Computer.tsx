"use client";

// COMPUTER view — the virtual computer console (BASELINE §14, §15).
//
// Renders the SAME live Runtime the PROGRAM tab edits (shared through
// <RuntimeProvider>): machine status, control location, the virtual display
// framebuffer, and subsystem readouts. This view renders from the snapshot
// only — it never touches the editor's graph, and programs reach the screen
// exclusively through the VM's display interface (gfx commands → the
// runtime's framebuffer), never through React components.
//
// §15 — input: this console IS the machine's input surface. It owns one
// InputCapture bound to the shared Runtime and enables it exactly while
// this tab is the ACTIVE one: keyboard events (window-level) and mouse
// events (over the screen canvas) feed the VM's input hardware while the
// COMPUTER tab is showing, and switching away detaches the capture and
// releases held keys — editor keyboard shortcuts on the PROGRAM tab can
// never reach the virtual machine.

import { useEffect, useState } from "react";
import { PALETTE } from "./screen";
import { useRuntime } from "./useRuntime";
import { Screen } from "./ScreenCanvas";
import { InputCapture } from "./input-capture";
import { fmt } from "./evaluator";
import type { Value } from "./types";

const lastOf = (v: Value[] | undefined): string =>
  v && v.length ? fmt(v[v.length - 1]) : "—";

const BTN_LABELS = ["L", "M", "R"] as const;

export function Computer({ active }: { active: boolean }) {
  const { rt, snap } = useRuntime();
  const cells = Object.keys(snap.mem).length;
  const pen = PALETTE[snap.pen] ?? "#000000";
  // §17: disk readout — file count (+ directories), total bytes
  const fileEntries = snap.files.filter((f) => f.type === "file");
  const dirEntries = snap.files.filter((f) => f.type === "dir");
  const files = fileEntries.length;
  const dirs = dirEntries.length;
  const bytes = fileEntries.reduce((acc, f) => acc + f.bytes, 0);
  // one capture per console, bound to the shared runtime; created once and
  // never replaced (useState as the one-time-allocation idiom, same as the
  // RuntimeProvider's Runtime)
  const [capture] = useState(() => new InputCapture(rt));

  // tab focus = input focus: enabled exactly while this tab is showing;
  // disabling (or unmounting) detaches the listeners and releases held
  // keys/buttons (their keyup stream would be lost anyway)
  useEffect(() => {
    capture.setEnabled(active);
    return () => { capture.setEnabled(false); };
  }, [capture, active]);
  // full teardown if the console ever unmounts
  useEffect(() => () => capture.dispose(), [capture]);

  const btns = snap.mouse.buttons.map((b) => BTN_LABELS[b] ?? b).join(" ");
  const keyev = snap.inputTick
    ? (snap.inputTick.downs.length ? snap.inputTick.downs.join(" ") : "—")
    : "—";

  return (
    <div className="comp">
      <header className="comp-hdr">
        <span className="comp-title">COMPUTER</span>
        <span className="mc-meta">v0.1 · online</span>
        <span className="mc-spacer" />
        <span className="mc-meta">virtual machine console</span>
      </header>

      <div className="comp-main">
        <div className="comp-panel">
          <section className="comp-sec">
            <div className="comp-sub">STATUS</div>
            <div className="comp-row">
              <span className="comp-k">MACHINE</span>
              <span className={`comp-v ${snap.status === "running" ? "comp-on" : "comp-dim"}`}>
                {snap.status.toUpperCase()}
              </span>
            </div>
            <div className="comp-row">
              <span className="comp-k">TICK</span>
              <span className="comp-v">{snap.tickCount}</span>
            </div>
            <div className="comp-row">
              <span className="comp-k">RATE</span>
              <span className="comp-v">
                {snap.clock.rate === 0
                  ? `MAX · ${snap.clock.budget}ms budget`
                  : `${snap.clock.rate} ms/tick`}
              </span>
            </div>
            <div className="comp-row">
              <span className="comp-k">LOCATION</span>
              <span className="comp-v">{snap.pc ?? "HALTED"}</span>
            </div>
            <div className="comp-row">
              <span className="comp-k">PEN</span>
              <span className="comp-v">
                <i className="comp-swatch" style={{ background: pen }} />{snap.pen}
              </span>
            </div>
          </section>

          <section className="comp-sec">
            <div className="comp-sub">SCREEN</div>
            <Screen fb={snap.screen} onCanvas={(el) => capture.bindCanvas(el)} />
            <div className="comp-screen-cap">64 × 64 · fixed resolution · 16 colors</div>
            <div className="comp-screen-cap">
              mouse + keys feed the machine{active ? " · input live" : " · switch here to type"}
            </div>
          </section>

          <section className="comp-sec">
            <div className="comp-sub">SUBSYSTEMS</div>
            <div className="comp-row">
              <span className="comp-k">CPU</span>
              <span className="comp-v">{snap.pc ?? "HALTED"}</span>
            </div>
            <div className="comp-row">
              <span className="comp-k">MEMORY</span>
              <span className="comp-v">{cells} {cells === 1 ? "cell" : "cells"}</span>
            </div>
            <div className="comp-row">
              <span className="comp-k">DISK</span>
              <span className="comp-v">
                {files === 0 && dirs === 0 ? "—"
                  : `${files} ${files === 1 ? "file" : "files"}` +
                    (dirs ? ` + ${dirs} ${dirs === 1 ? "dir" : "dirs"}` : "") +
                    (bytes ? ` · ${(bytes / 1024).toFixed(1)}K` : "")}
              </span>
            </div>
            <div className="comp-row">
              <span className="comp-k">INPUT</span>
              <span className="comp-v">{snap.keys.length ? snap.keys.join(" ") : "—"}</span>
            </div>
            <div className="comp-row">
              <span className="comp-k">MOUSE</span>
              <span className="comp-v">
                {snap.mouse.x},{snap.mouse.y}{snap.mouse.over ? "" : " · off"}
              </span>
            </div>
            <div className="comp-row">
              <span className="comp-k">BTN</span>
              <span className="comp-v">{btns || "—"}</span>
            </div>
            <div className="comp-row">
              <span className="comp-k">KEYEV</span>
              <span className="comp-v">{keyev}</span>
            </div>
            <div className="comp-row">
              <span className="comp-k">OUTPUT</span>
              <span className="comp-v">{lastOf(snap.last?.outs)}</span>
            </div>
          </section>

          <section className="comp-sec">
            <div className="comp-sub">PLANNED</div>
            <div className="comp-plan">stored-program cpu</div>
            <div className="comp-note">
              the same machine as the PROGRAM tab — programs draw on the screen
              only through the VM&apos;s display commands (gfx nodes), and read
              the keyboard/mouse/clock only through the VM&apos;s input hardware
              (in nodes, channels KEY / KEYEV / MOUSE / TIME), never through
              the interface itself
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
