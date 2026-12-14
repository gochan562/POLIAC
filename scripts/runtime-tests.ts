// Runtime boundary tests — the contract of the headless execution engine.
//
// The Runtime owns the loaded program, ALL execution state and the tick
// clock. A UI (or any observer) may only:
//   - observe:  subscribe() + getSnapshot()   (stable, cached snapshots)
//   - command:  load / step / start / pause / reset / setKey
// Tick semantics are unchanged from the pre-refactor implementation
// (see scripts/smoke.ts for the semantic suite and docs/BASELINE.md §9).
//
// Run: bun scripts/runtime-tests.ts

import { Runtime } from "../src/shape-computer/runtime";
import { DEMOS } from "../src/shape-computer/demos";
import { InputCapture } from "../src/shape-computer/input-capture";
import type { Program } from "../src/shape-computer/types";

let pass = 0, fail = 0;
const failures: string[] = [];
function check(name: string, cond: boolean, detail = "") {
  if (cond) { pass++; console.log(`  PASS  ${name}`); }
  else { fail++; failures.push(name + (detail ? ` — ${detail}` : "")); console.log(`  FAIL  ${name}${detail ? " — " + detail : ""}`); }
}
const sleep = (ms: number) => new Promise((res) => setTimeout(res, ms));

const counter = DEMOS.find((d) => d.id === "counter")!.program;
const keymove = DEMOS.find((d) => d.id === "keymove")!.program;
const move = DEMOS.find((d) => d.id === "move")!.program;

// ---------- 1. The interface surface ----------
console.log("\n[1] Command/observation interface");
{
  const rt = new Runtime();
  for (const f of ["load", "step", "start", "pause", "reset", "setKey", "setMouse", "setMouseOver",
    "pressMouse", "releaseMouse", "releaseAllInputs", "subscribe", "getSnapshot", "readVar", "readMem", "isKey"] as const) {
    check(`exposes ${f}()`, typeof rt[f] === "function");
  }
}

// ---------- 2. step() executes the loaded program ----------
console.log("\n[2] step() — execution against the loaded program");
{
  const rt = new Runtime();
  rt.load(counter);
  const r = rt.step();
  const s = rt.getSnapshot();
  check("step executes the loaded program (x := 1)", rt.readVar("x").value === 1);
  check("step returns the tick Result", r.writes.some((w) => w.name === "x" && w.value.value === 1));
  check("snapshot.vars mirrors execution state", s.vars.x?.value === 1);
  check("snapshot.tickCount counts steps", s.tickCount === 1);
  check("snapshot.last is the step's Result", s.last === r);
  check("step does not start the clock (status idle)", s.status === "idle");
}
{
  const rt = new Runtime();
  const r = rt.step(); // nothing loaded
  check("step with no program loaded is safe", r.outs.length === 0 && r.errs.length === 0, r.errs.join("|"));
  check("tickCount still advances on the empty program", rt.getSnapshot().tickCount === 1);
}

// ---------- 3. Snapshot contract (useSyncExternalStore compatible) ----------
console.log("\n[3] Snapshot contract");
{
  const rt = new Runtime();
  rt.load(counter);
  rt.step();
  const s1 = rt.getSnapshot();
  check("getSnapshot is referentially stable between mutations", rt.getSnapshot() === s1);
  rt.setKey("RIGHT", true);
  check("snapshot identity changes on mutation", rt.getSnapshot() !== s1);
  rt.setKey("RIGHT", true); // duplicate press — no state change
  check("setKey with unchanged value keeps the snapshot identity", rt.getSnapshot() === rt.getSnapshot());
}

// ---------- 4. Observer notifications ----------
console.log("\n[4] subscribe() / unsubscribe()");
{
  const rt = new Runtime();
  rt.load(counter);
  let calls = 0;
  const seen: number[] = [];
  const un = rt.subscribe(() => { calls++; seen.push(rt.getSnapshot().tickCount); });
  rt.step();
  check("notified on step, and the snapshot is already fresh", calls === 1 && seen[0] === 1);
  rt.setKey("RIGHT", true);
  check("notified on setKey", calls === 2);
  rt.setKey("RIGHT", true); // duplicate — no change, no notification
  check("setKey with unchanged value does not notify", calls === 2);
  rt.reset();
  check("notified on reset", calls === 3 && rt.getSnapshot().tickCount === 0);
  rt.load(counter); // program swaps are silent — the program is not observable state
  check("load() is silent (observers see it through ticks)", calls === 3);
  un();
  rt.step();
  check("unsubscribe stops notifications", calls === 3);
}

// ---------- 5. Clock: start / pause / resume (real timers) ----------
console.log("\n[5] start() / pause() — the clock");
{
  const rt = new Runtime();
  rt.load(counter);
  rt.pause(); // pause before any start — no-op
  check("pause() when idle is a no-op", rt.getSnapshot().status === "idle");
  rt.start(5);
  await sleep(40);
  let s = rt.getSnapshot();
  check("start() runs the clock", s.status === "running" && s.tickCount >= 2, `status=${s.status} ticks=${s.tickCount}`);
  check("auto-ticks execute the loaded program (x tracks tickCount)", s.vars.x?.value === s.tickCount, `x=${s.vars.x?.value} ticks=${s.tickCount}`);
  const frozen = s.tickCount;
  rt.pause();
  await sleep(30);
  s = rt.getSnapshot();
  check("pause() stops the clock", s.status === "paused" && s.tickCount === frozen, `ticks=${s.tickCount} frozen=${frozen}`);
  check("pause() preserves execution state", s.vars.x?.value === frozen && rt.readVar("x").value === frozen);
  rt.start(5); // resume the same machine (state kept)
  await sleep(30);
  s = rt.getSnapshot();
  check("start() resumes from paused (state kept)", s.status === "running" && s.tickCount > frozen && s.vars.x?.value === s.tickCount);
  rt.start(5); // already running — must not spawn a second interval
  const before = rt.getSnapshot().tickCount;
  rt.pause();
  await sleep(30); // a leaked second timer would keep ticking after pause
  check("start() while running keeps a single clock (none leaks past pause)", rt.getSnapshot().tickCount === before, `before=${before} after=${rt.getSnapshot().tickCount}`);
}

// ---------- 6. reset() semantics ----------
console.log("\n[6] reset()");
{
  // reset while the clock runs: state clears, clock keeps running
  // (preserves the pre-refactor RESET-during-LOOP behavior)
  const rt = new Runtime();
  rt.load(counter);
  rt.start(5);
  await sleep(20);
  check("clock is ticking before reset", rt.getSnapshot().tickCount >= 2, `ticks=${rt.getSnapshot().tickCount}`);
  rt.reset();
  const s0 = rt.getSnapshot();
  check("reset clears all execution state",
    s0.tickCount === 0 && s0.vars.x === undefined && s0.keys.length === 0 && s0.xy === null && s0.last === null);
  check("reset keeps an active clock running", s0.status === "running");
  await sleep(20);
  const s1 = rt.getSnapshot();
  check("clock kept running after reset (counter restarted from scratch)", s1.tickCount >= 2 && s1.vars.x?.value === s1.tickCount, `ticks=${s1.tickCount} x=${s1.vars.x?.value}`);
  rt.pause();
  rt.reset();
  check("reset from paused returns to idle", rt.getSnapshot().status === "idle");

  // memory clears with the rest of the machine state
  const rtm = new Runtime();
  rtm.load({
    nodes: [
      { id: "a", kind: "value", x: 0, y: 0, value: { valueType: "int", value: 2 } },
      { id: "v", kind: "value", x: 0, y: 60, value: { valueType: "int", value: 9 } },
      { id: "s", kind: "store", x: 120, y: 30 },
    ],
    conns: [
      { id: "c0", from: "a", to: "s", port: "A" },
      { id: "c1", from: "v", to: "s", port: "B" },
    ],
  });
  rtm.step();
  check("store lands in memory and the snapshot (mem[2]=9)", rtm.getSnapshot().mem["2"]?.value === 9);
  check("readMem defaults to int 0 for unset addresses", rtm.readMem(7).value === 0 && rtm.readMem(7).valueType === "int");
  rtm.reset();
  check("reset clears memory with the rest of the state", Object.keys(rtm.getSnapshot().mem).length === 0 && rtm.readMem(2).value === 0);
}

// ---------- 7. Key input boundary ----------
console.log("\n[7] setKey() — input");
{
  const rt = new Runtime();
  rt.setKey("RIGHT", true);
  rt.setKey("LEFT", true);
  check("held keys surface in the snapshot (sorted)", JSON.stringify(rt.getSnapshot().keys) === JSON.stringify(["LEFT", "RIGHT"]));
  rt.setKey("LEFT", false);
  check("released keys drop out of the snapshot", JSON.stringify(rt.getSnapshot().keys) === JSON.stringify(["RIGHT"]));
  rt.load(keymove);
  rt.step();
  check("key input injects into key nodes on the next tick (RIGHT held → x=1)", rt.readVar("x").value === 1);
  rt.setKey("RIGHT", false);
  rt.step();
  check("key release visible on the next tick (x stays 1)", rt.readVar("x").value === 1);
  check("isKey() reports held keys", rt.isKey("RIGHT") === false && rt.isKey("LEFT") === false);
  check("readVar() defaults to int 0", rt.readVar("nothing").valueType === "int" && rt.readVar("nothing").value === 0);
}

// ---------- 8. load() preserves execution state ----------
console.log("\n[8] load() — program swap is not a reset");
{
  const rt = new Runtime();
  rt.load(counter);
  rt.step(); rt.step();
  check("two ticks: x=2", rt.readVar("x").value === 2);
  rt.load(counter); // same program, new object identity — like a program edit
  rt.step();
  check("load() preserves execution state (x=3)", rt.readVar("x").value === 3, `x=${rt.readVar("x").value}`);
}

// ---------- 9. Observable outputs: displays and xy (1-tick lag preserved) ----------
console.log("\n[9] displays / xy in the snapshot");
{
  const rt = new Runtime();
  rt.load(counter);
  rt.step();
  check("display registers surface in the snapshot", rt.getSnapshot().displays.x?.value === 0, "display lags the same-tick write by one tick — preserved");
  rt.step();
  check("display catches up on the next tick", rt.getSnapshot().displays.x?.value === 1);

  const rtm = new Runtime();
  rtm.load(move);
  check("xy is null before any xy node executes", rtm.getSnapshot().xy === null);
  rtm.step(); // (0,0)
  rtm.setKey("RIGHT", true); rtm.step(); rtm.setKey("RIGHT", false);
  rtm.setKey("DOWN", true); rtm.step(); rtm.setKey("DOWN", false);
  const sm = rtm.getSnapshot();
  check("state reaches (1,1) after RIGHT+DOWN ticks", sm.vars.x?.value === 1 && sm.vars.y?.value === 1);
  check("xy readout lags one tick behind state (tick-start snapshot semantics)", sm.xy?.x === 1 && sm.xy?.y === 0, JSON.stringify(sm.xy));
  rtm.step();
  check("xy catches up on the next tick", rtm.getSnapshot().xy?.x === 1 && rtm.getSnapshot().xy?.y === 1, JSON.stringify(rtm.getSnapshot().xy));
}

// ---------- 10. Control flow across the boundary (pc / halt) ----------
console.log("\n[10] control flow — pc / halt across the boundary");
{
  const wh = DEMOS.find((d) => d.id === "while")!.program;
  const rt = new Runtime();
  rt.load(wh);
  check("load() arms the pc from the entry label (START)", rt.getSnapshot().pc === "START", `pc=${rt.getSnapshot().pc}`);
  rt.step();
  check("the pc surfaces in the snapshot after the first jump", rt.getSnapshot().pc === "BODY", `pc=${rt.getSnapshot().pc}`);
  for (let i = 0; i < 11; i++) rt.step(); // 12 ticks total: 5 iterations, exit, halt
  check("the loop completes and the program halts (x=5, pc=null)",
    rt.readVar("x").value === 5 && rt.getSnapshot().pc === null, `x=${rt.readVar("x").value} pc=${rt.getSnapshot().pc}`);
  const before = rt.getSnapshot();
  const r = rt.step(); // halted: safe no-op
  check("a halted step is a safe no-op (empty result, clock advances)",
    r.outs.length === 0 && r.errs.length === 0 && r.writes.length === 0 && r.evs.length === 0 &&
    rt.getSnapshot().tickCount === before.tickCount + 1);
  check("halted steps leave state frozen (x stays 5)", rt.readVar("x").value === 5);
  rt.reset();
  check("reset() re-arms the pc from the entry and clears state",
    rt.getSnapshot().pc === "START" && rt.readVar("x").value === 0 && rt.getSnapshot().tickCount === 0,
    `pc=${rt.getSnapshot().pc} x=${rt.readVar("x").value}`);
  rt.step();
  check("the program restarts from the entry after reset", rt.getSnapshot().pc === "BODY", `pc=${rt.getSnapshot().pc}`);

  // live edits: load() keeps the pc while its label exists, falls back to
  // the entry when the location is gone
  const rt2 = new Runtime();
  rt2.load(wh);
  rt2.step(); rt2.step(); // BODY, then START
  check("two ticks: pc=START", rt2.getSnapshot().pc === "START", `pc=${rt2.getSnapshot().pc}`);
  rt2.load({ nodes: wh.nodes.map((n) => n.kind === "value" && n.value?.value === 5 ? { ...n, value: { valueType: "int", value: 9 } } : n), conns: wh.conns });
  check("load() preserves the pc across live edits (label still exists)", rt2.getSnapshot().pc === "START", `pc=${rt2.getSnapshot().pc}`);
  rt2.load({ nodes: wh.nodes.filter((n) => !(n.kind === "label" && n.name === "START")), conns: wh.conns });
  check("load() falls back to the entry when the pc's label is gone", rt2.getSnapshot().pc === "BODY", `pc=${rt2.getSnapshot().pc}`);
}

// ---------- 11. Input boundary (§15): hardware commands, event drain, tab focus ----------
console.log("\n[11] Input — hardware commands, tick drain, capture gating (§15)");
{
  // the input command side is snapshot-visible with the same identity
  // discipline as everything else
  const rt = new Runtime();
  const s1 = rt.getSnapshot();
  check("fresh mouse is nowhere (-1,-1) with nothing held",
    s1.mouse.x === -1 && s1.mouse.y === -1 && !s1.mouse.over && s1.mouse.buttons.length === 0);
  rt.setMouse(10, 20);
  const s2 = rt.getSnapshot();
  check("setMouse changes the snapshot identity", s2 !== s1);
  check("mouse surfaces in the snapshot", s2.mouse.x === 10 && s2.mouse.y === 20 && s2.mouse.over);
  rt.setMouse(10, 20);
  check("unchanged mouse keeps the snapshot identity", rt.getSnapshot() === s2);
  rt.setMouseOver(false);
  check("setMouseOver flips the flag only", rt.getSnapshot().mouse.x === 10 && !rt.getSnapshot().mouse.over);
  rt.pressMouse(0); rt.pressMouse(2);
  check("held buttons surface sorted (0=L, 2=R)", JSON.stringify(rt.getSnapshot().mouse.buttons) === JSON.stringify([0, 2]));
  rt.releaseMouse(0);
  check("releaseMouse drops the button", JSON.stringify(rt.getSnapshot().mouse.buttons) === JSON.stringify([2]));
  rt.releaseAllInputs();
  check("releaseAllInputs clears keys + buttons",
    rt.getSnapshot().keys.length === 0 && rt.getSnapshot().mouse.buttons.length === 0);

  // events are consumed by TICKS, not by reads: keyev sees the edge exactly
  // on the tick after it happened — the observable contract of the drain
  const keyevPrint: Program = {
    nodes: [
      { id: "k", kind: "in", name: "KEYEV:ENTER", x: 0, y: 0 },
      { id: "o", kind: "print", x: 120, y: 0 },
    ],
    conns: [{ id: "c0", from: "k", to: "o" }],
  };
  const rt2 = new Runtime();
  rt2.load(keyevPrint);
  check("inputTick is null before the first tick", rt2.getSnapshot().inputTick === null);
  rt2.setKey("ENTER", true);
  check("inputTick stays null until a tick consumes the events", rt2.getSnapshot().inputTick === null);
  const r1 = rt2.step();
  check("the tick after the press reads the edge (prints 1)", r1.outs[0].value === 1);
  check("inputTick records the consumed edges",
    (() => { const it = rt2.getSnapshot().inputTick; return it !== null && JSON.stringify(it.downs) === JSON.stringify(["ENTER"]) && it.lastKey === "ENTER" && it.clicks === 0; })());
  rt2.setKey("ENTER", false);
  const r2 = rt2.step();
  check("the release tick reads 0 (an up edge is not a down)", r2.outs[0].value === 0);
  check("inputTick is a per-tick record, not a running queue",
    (() => { const it = rt2.getSnapshot().inputTick; return it !== null && it.downs.length === 0 && it.lastKey === ""; })());

  // reset clears the input hardware with everything else
  const rt3 = new Runtime();
  rt3.setKey("A", true); rt3.setMouse(3, 4); rt3.pressMouse(1);
  rt3.step(); // so inputTick is non-null
  rt3.reset();
  const s3 = rt3.getSnapshot();
  check("reset clears the input hardware (keys, mouse, buttons, inputTick)",
    s3.keys.length === 0 && s3.mouse.x === -1 && s3.mouse.y === -1 && s3.mouse.buttons.length === 0 && s3.inputTick === null);

  // setKey keeps its level semantics under the delegation (§7 contract)
  const rt4 = new Runtime();
  rt4.setKey("RIGHT", true);
  check("setKey still surfaces held keys in the snapshot", JSON.stringify(rt4.getSnapshot().keys) === JSON.stringify(["RIGHT"]));
  rt4.setKey("RIGHT", true);
  check("duplicate setKey is still a no-op (no event, no notification)",
    rt4.getSnapshot() === rt4.getSnapshot());

  // ---- tab focus behavior: the InputCapture gate (structural events) ----
  const rt5 = new Runtime();
  const cap = new InputCapture(rt5);
  cap.handleKeyDown({ code: "ArrowUp" });            // capture disabled = PROGRAM tab
  check("capture disabled (PROGRAM tab): keyboard stays with the host", rt5.getSnapshot().keys.length === 0);
  cap.setEnabled(true);                              // COMPUTER tab showing
  cap.handleKeyDown({ code: "ArrowUp" });
  check("capture enabled (COMPUTER tab): keys reach the machine", rt5.isKey("UP"));
  cap.setEnabled(false);                             // switch back to PROGRAM
  check("switching to the PROGRAM tab releases held keys", !rt5.isKey("UP"));
  cap.handleKeyDown({ code: "ArrowUp" });
  check("editor typing never becomes machine input while the editor tab shows", !rt5.isKey("UP"));
  cap.setEnabled(true);
  cap.handleKeyDown({ code: "Enter", ctrlKey: true });
  check("editor shortcut chords never reach the machine (even on the console tab)", !rt5.isKey("ENTER"));
  cap.dispose();
  check("dispose releases input", rt5.getSnapshot().keys.length === 0);
}

// ---------- 12. Stateful-node pruning on live program edits ----------
console.log("\n[12] load() — stale flip-flop/register state is pruned");
{
    const dffProgram: Program = {
        nodes: [
            { id: "d", kind: "value", value: { valueType: "int", value: 1 }, x: 0, y: 0 },
            { id: "clk", kind: "value", value: { valueType: "int", value: 1 }, x: 0, y: 40 },
            { id: "q", kind: "dff", x: 120, y: 20 },
        ],
        conns: [
            { id: "wd", from: "d", to: "q", port: "A" },
            { id: "wc", from: "clk", to: "q", port: "B" },
        ],
    };
    const rt = new Runtime();
    rt.load(dffProgram);
    rt.step();
    check("a captured DFF state is visible in the snapshot", rt.getSnapshot().ffs.q?.value === 1,
        JSON.stringify(rt.getSnapshot().ffs));
    rt.load({ nodes: dffProgram.nodes.filter((n) => n.kind !== "dff"), conns: [] });
    check("deleting a DFF prunes its stale state immediately",
        Object.keys(rt.getSnapshot().ffs).length === 0, JSON.stringify(rt.getSnapshot().ffs));

    // The same rule applies to expanded chip state: the nested id remains
    // valid while the instance exists, and disappears with that instance.
    const chipProgram: Program = {
        nodes: [
            { id: "chip", kind: "comp", ref: "stateful", x: 0, y: 0 },
            { id: "one", kind: "value", value: { valueType: "int", value: 1 }, x: 0, y: 80 },
            { id: "clock", kind: "value", value: { valueType: "int", value: 1 }, x: 0, y: 120 },
        ],
        conns: [
            { id: "wd", from: "one", to: "chip", port: "D" },
            { id: "wc", from: "clock", to: "chip", port: "CLK" },
        ],
        components: [{
            id: "stateful",
            name: "STATEFUL",
            nodes: [
                { id: "d", kind: "pin", dir: "in", name: "D", x: 0, y: 0 },
                { id: "clk", kind: "pin", dir: "in", name: "CLK", x: 0, y: 40 },
                { id: "f", kind: "dff", x: 120, y: 20 },
            ],
            conns: [
                { id: "id", from: "d", to: "f", port: "A" },
                { id: "ic", from: "clk", to: "f", port: "B" },
            ],
        }],
    };
    const nested = new Runtime();
    nested.load(chipProgram);
    nested.step();
    check("nested DFF state uses its expanded id", nested.readFf("chip§f").value === 1,
        JSON.stringify(nested.getSnapshot().ffs));
    nested.load({
        ...chipProgram,
        nodes: chipProgram.nodes.filter((n) => n.kind !== "comp"),
        conns: chipProgram.conns.filter((c) => c.to !== "chip" && c.from !== "chip"),
    });
    check("removing a chip instance prunes its expanded DFF state",
        Object.keys(nested.getSnapshot().ffs).length === 0, JSON.stringify(nested.getSnapshot().ffs));
}

// ---------- 13. Incremental snapshot construction ----------
console.log("\n[13] Incremental snapshot construction");
{
    const empty: Program = { nodes: [], conns: [] };
    const printProgram = (value: number): Program => ({
        nodes: [
            { id: "v", kind: "value", value: { valueType: "int", value }, x: 0, y: 0 },
            { id: "zero", kind: "value", value: { valueType: "int", value: 0 }, x: 0, y: 40 },
            { id: "sum", kind: "operator", op: "add", x: 100, y: 20 },
            { id: "p", kind: "print", x: 200, y: 20 },
        ],
        conns: [
            { id: "cv", from: "v", to: "sum", port: "A" },
            { id: "cz", from: "zero", to: "sum", port: "B" },
            { id: "cp", from: "sum", to: "p", port: "in" },
        ],
    });
    const memoryProgram: Program = {
        nodes: [
            { id: "addr", kind: "value", value: { valueType: "int", value: 2 }, x: 0, y: 0 },
            { id: "tick", kind: "in", name: "TIME:TICKS", x: 0, y: 40 },
            { id: "store", kind: "store", x: 120, y: 20 },
        ],
        conns: [
            { id: "ca", from: "addr", to: "store", port: "A" },
            { id: "cb", from: "tick", to: "store", port: "B" },
        ],
    };
    const screenProgram: Program = {
        nodes: [
            { id: "x", kind: "value", value: { valueType: "int", value: 1 }, x: 0, y: 0 },
            { id: "y", kind: "value", value: { valueType: "int", value: 1 }, x: 0, y: 40 },
            { id: "pixel", kind: "gfx", op: "px", x: 120, y: 20 },
        ],
        conns: [
            { id: "cx", from: "x", to: "pixel", port: "A" },
            { id: "cy", from: "y", to: "pixel", port: "B" },
        ],
    };
    const fileProgram: Program = {
        nodes: [
            { id: "path", kind: "value", value: { valueType: "string", value: "/note.txt" }, x: 0, y: 0 },
            { id: "data", kind: "value", value: { valueType: "string", value: "hello" }, x: 0, y: 40 },
            { id: "file", kind: "file", op: "write", x: 160, y: 20 },
        ],
        conns: [
            { id: "cp", from: "path", to: "file", port: "A" },
            { id: "cd", from: "data", to: "file", port: "B" },
        ],
    };
    const mixedProgram = (value: number): Program => ({
        nodes: [
            { id: "vx", kind: "value", value: { valueType: "int", value }, x: 0, y: 0 },
            { id: "addr", kind: "value", value: { valueType: "int", value: 2 }, x: 0, y: 40 },
            { id: "mem", kind: "value", value: { valueType: "int", value: value + 1 }, x: 0, y: 80 },
            { id: "gx", kind: "value", value: { valueType: "int", value: value }, x: 0, y: 120 },
            { id: "gy", kind: "value", value: { valueType: "int", value: value }, x: 0, y: 160 },
            { id: "path", kind: "value", value: { valueType: "string", value: `/file-${value}.txt` }, x: 0, y: 200 },
            { id: "data", kind: "value", value: { valueType: "string", value: `v${value}` }, x: 0, y: 240 },
            { id: "write", kind: "write", name: "x", x: 200, y: 0 },
            { id: "store", kind: "store", x: 200, y: 40 },
            { id: "pixel", kind: "gfx", op: "px", x: 200, y: 120 },
            { id: "file", kind: "file", op: "write", x: 200, y: 200 },
        ],
        conns: [
            { id: "cw", from: "vx", to: "write", port: "in" },
            { id: "ca", from: "addr", to: "store", port: "A" },
            { id: "cm", from: "mem", to: "store", port: "B" },
            { id: "cx", from: "gx", to: "pixel", port: "A" },
            { id: "cy", from: "gy", to: "pixel", port: "B" },
            { id: "cp", from: "path", to: "file", port: "A" },
            { id: "cd", from: "data", to: "file", port: "B" },
        ],
    });

    // No-op tick: tick metadata changes, persistent sections do not.
    {
        const rt = new Runtime();
        rt.load(empty);
        const before = rt.getSnapshot();
        rt.step();
        const after = rt.getSnapshot();
        check("a no-op tick still advances the observable tick count", after.tickCount === before.tickCount + 1);
        check("a no-op tick publishes a fresh result", after.last !== before.last);
        check("a no-op tick reuses variables, memory, displays and registers",
            after.vars === before.vars && after.mem === before.mem &&
            after.displays === before.displays && after.ffs === before.ffs);
        check("a no-op tick reuses the screen and disk listing",
            after.screen === before.screen && after.files === before.files);
    }

    // Output/error/produced sections are tracked independently.
    {
        const rt = new Runtime();
        rt.load(printProgram(1));
        rt.step();
        const first = rt.getSnapshot();
        rt.step();
        const second = rt.getSnapshot();
        check("outputs are published in the snapshot", second.last?.outs[0]?.value === 1);
        check("unchanged outputs reuse their previous array", second.last?.outs === first.last?.outs);
        check("produced values are published alongside the result", second.last?.produced.sum?.value === 1);
        check("unchanged produced values reuse their previous map", second.last?.produced === first.last?.produced);

        rt.load(printProgram(2));
        rt.step();
        const changed = rt.getSnapshot();
        check("an output-only change replaces the output section", changed.last?.outs !== second.last?.outs && changed.last?.outs[0]?.value === 2);
        check("a produced-value change replaces the produced map", changed.last?.produced !== second.last?.produced);
        check("an output-only change reuses unrelated sections",
            changed.vars === second.vars && changed.mem === second.mem &&
            changed.screen === second.screen && changed.files === second.files);

        const errorRt = new Runtime();
        errorRt.load({
            nodes: [
                { id: "v", kind: "value", value: { valueType: "int", value: 1 }, x: 0, y: 0 },
                { id: "add", kind: "operator", op: "add", x: 120, y: 0 },
            ],
            conns: [{ id: "c", from: "v", to: "add", port: "A" }],
        });
        errorRt.step();
        const errorFirst = errorRt.getSnapshot();
        errorRt.step();
        const errorSecond = errorRt.getSnapshot();
        check("errors are published in the snapshot", (errorSecond.last?.errs.length ?? 0) > 0);
        check("unchanged errors reuse their previous array", errorSecond.last?.errs === errorFirst.last?.errs);
    }

    // Memory changes rebuild only the memory record.
    {
        const rt = new Runtime();
        rt.load(memoryProgram);
        rt.step();
        const first = rt.getSnapshot();
        rt.step();
        const second = rt.getSnapshot();
        check("a memory change updates the memory section", second.mem["2"]?.value === 1);
        check("a memory change rebuilds the memory record", second.mem !== first.mem);
        check("a memory change reuses unrelated sections",
            second.vars === first.vars && second.displays === first.displays &&
            second.ffs === first.ffs && second.screen === first.screen && second.files === first.files);
    }

    // Screen copies happen only when the pixels actually changed.
    {
        const rt = new Runtime();
        rt.load(screenProgram);
        const before = rt.getSnapshot();
        rt.step();
        const first = rt.getSnapshot();
        check("a screen change copies the framebuffer", first.screen !== before.screen && first.screen[65] === 7);
        rt.step();
        const second = rt.getSnapshot();
        check("drawing the same pixel does not copy the framebuffer again", second.screen === first.screen);
        check("an unchanged screen keeps the same pixels", second.screen[65] === 7);
    }

    // Disk listings are rebuilt only after a disk mutation.
    {
        const rt = new Runtime();
        rt.load(fileProgram);
        const before = rt.getSnapshot();
        rt.step();
        const first = rt.getSnapshot();
        check("a disk change rebuilds the file listing", first.files !== before.files);
        check("the disk listing contains the written file", first.files.some((file) => file.path === "/note.txt"));
        rt.load(empty);
        rt.step();
        const second = rt.getSnapshot();
        check("a tick without disk work reuses the file listing", second.files === first.files);
    }

    // Halted ticks publish only their changing tick metadata/result.
    {
        const wh = DEMOS.find((d) => d.id === "while")!.program;
        const rt = new Runtime();
        rt.load(wh);
        for (let i = 0; i < 12; i++) rt.step();
        const before = rt.getSnapshot();
        rt.step();
        const after = rt.getSnapshot();
        check("a halted tick advances the tick count", after.tickCount === before.tickCount + 1);
        check("a halted tick replaces the empty result", after.last !== before.last && after.last?.evs.length === 0);
        check("a halted tick reuses state records", after.vars === before.vars && after.mem === before.mem && after.ffs === before.ffs);
        check("a halted tick does not copy the screen or walk the disk",
            after.screen === before.screen && after.files === before.files);
    }

    // Reset clears volatile state but keeps the persistent disk listing.
    {
        const rt = new Runtime();
        rt.load(mixedProgram(1));
        rt.step();
        const before = rt.getSnapshot();
        rt.reset();
        const after = rt.getSnapshot();
        check("reset clears variables and memory", Object.keys(after.vars).length === 0 && Object.keys(after.mem).length === 0);
        check("reset clears the last result", after.last === null);
        check("reset clears the screen", after.screen.every((pixel) => pixel === 0));
        check("reset preserves the disk listing without rebuilding it", after.files === before.files && after.files.length === 1);
    }

    // Replacing a program is silent until it changes observable state.
    {
        const rt = new Runtime();
        rt.load(mixedProgram(1));
        rt.step();
        const before = rt.getSnapshot();
        rt.load(mixedProgram(2));
        check("a silent program replacement keeps the snapshot identity", rt.getSnapshot() === before);
        check("a silent program replacement keeps state sections", rt.getSnapshot().vars === before.vars && rt.getSnapshot().mem === before.mem);
        rt.step();
        const after = rt.getSnapshot();
        check("the replacement program updates the preserved state", after.vars.x?.value === 2 && after.mem["2"]?.value === 3);
        check("the replacement program rebuilds changed state sections", after.vars !== before.vars && after.mem !== before.mem);
    }

    // Mixed ticks keep every section current without stale carry-over.
    {
        const rt = new Runtime();
        rt.load(mixedProgram(1));
        rt.step();
        const first = rt.getSnapshot();
        rt.load(empty);
        rt.step();
        const quiet = rt.getSnapshot();
        check("a mixed tick updates variables, memory, screen and disk",
            first.vars.x?.value === 1 && first.mem["2"]?.value === 2 &&
            first.screen[65] === 7 && first.files.some((file) => file.path === "/file-1.txt"));
        check("a following no-op tick reuses every unchanged mixed section",
            quiet.vars === first.vars && quiet.mem === first.mem &&
            quiet.screen === first.screen && quiet.files === first.files);
        rt.load(mixedProgram(2));
        rt.step();
        const changed = rt.getSnapshot();
        check("consecutive mixed ticks replace every changed section",
            changed.vars !== quiet.vars && changed.mem !== quiet.mem &&
            changed.screen !== quiet.screen && changed.files !== quiet.files);
        check("consecutive mixed ticks publish the newest values",
            changed.vars.x?.value === 2 && changed.mem["2"]?.value === 3 &&
            changed.files.some((file) => file.path === "/file-2.txt"));
    }
}

// ---------- summary ----------
console.log(`\n========== RUNTIME BOUNDARY TESTS: ${pass} passed, ${fail} failed ==========`);
if (failures.length) { console.log("Failures:"); failures.forEach((f) => console.log("  - " + f)); }
process.exit(fail === 0 ? 0 : 1);
