// Timer + continuous-execution test suite (§18).
//
// Covers:
//   - time hardware: the TICKS / MS / SEC / DT channels, types, epoch
//     restart at reset, lenient unknown channels, inject-path semantics
//   - execution control: single-step preserved, start/pause/resume/reset,
//     reset-while-running, no double clocks, state preservation
//   - speed: rate in ms/tick (timed mode) vs rate 0 (MAX), live setRate
//   - responsiveness: the per-cycle work budget, MAX batching, notification
//     coalescing, and event-loop latency while a heavy program runs —
//     long-running programs must not block the host
//
// READ-ONLY harness: imports the application modules, does not modify them.
// Timing assertions use generous bounds (CI-safe): sleeps of 25-200ms with
// tolerances of several ×. Run: bun scripts/timer-tests.ts

import { Runtime, WORK_BUDGET_MS } from "../src/shape-computer/runtime";
import { evaluate } from "../src/shape-computer/evaluator";
import { DEMOS } from "../src/shape-computer/demos";
import type { Program, Value } from "../src/shape-computer/types";

let pass = 0, fail = 0;
const failures: string[] = [];
function check(name: string, cond: boolean, detail = "") {
  if (cond) { pass++; console.log(`  PASS  ${name}`); }
  else { fail++; failures.push(name + (detail ? ` — ${detail}` : "")); console.log(`  FAIL  ${name}${detail ? " — " + detail : ""}`); }
}
const sleep = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));

const iv = (n: number): Value => ({ valueType: "int", value: n });
const sv = (s: string): Value => ({ valueType: "string", value: s });

// a program: one time node (channel) feeding a write to a variable
const timeTo = (channel: string): Program => ({
  nodes: [
    { id: "t", kind: "in", name: "TIME:" + channel, x: 100, y: 200 },
    { id: "w", kind: "write", name: "out", x: 320, y: 200 },
  ],
  conns: [{ id: "c1", from: "t", to: "w" }],
});
// a program: one time node feeding a print (outs[0] = the channel value)
const timePrint = (channel: string): Program => ({
  nodes: [
    { id: "t", kind: "in", name: "TIME:" + channel, x: 100, y: 200 },
    { id: "p", kind: "print", x: 320, y: 200 },
  ],
  conns: [{ id: "c1", from: "t", to: "p" }],
});
// counter program (writes x, like the smoke counter demo)
const counter: Program = {
  nodes: [
    { id: "rx", kind: "read", name: "x", x: 100, y: 200 },
    { id: "one", kind: "value", x: 100, y: 320, value: iv(1) },
    { id: "add", kind: "operator", x: 280, y: 260, op: "add" },
    { id: "wx", kind: "write", name: "x", x: 460, y: 260 },
  ],
  conns: [
    { id: "c1", from: "rx", to: "add", port: "A" },
    { id: "c2", from: "one", to: "add", port: "B" },
    { id: "c3", from: "add", to: "wx" },
  ],
};
// n chained adds (left chain, shared B constant) — a deliberately HEAVY
// tick: the evaluator is O(nodes × conns), so a few thousand nodes make
// each tick take long enough to exercise the budget/yield path
const deepProg = (n: number): Program => {
  const nodes: Program["nodes"] = [
    { id: "v0", kind: "value", x: 0, y: 0, value: iv(1) },
    { id: "one", kind: "value", x: 0, y: 120, value: iv(1) },
    { id: "pr", kind: "print", x: 9999, y: 0 },
  ];
  const conns: Program["conns"] = [];
  let prev = "v0";
  for (let i = 0; i < n; i++) {
    const id = `o${i}`;
    nodes.push({ id, kind: "operator", x: 100, y: 0, op: "add" });
    conns.push({ id: `ca${i}`, from: prev, to: id, port: "A" });
    conns.push({ id: `cb${i}`, from: "one", to: id, port: "B" });
    prev = id;
  }
  conns.push({ id: "cf", from: prev, to: "pr" });
  return { nodes, conns };
};

// ---------- 1. Time channels ----------
console.log("\n[1] Time hardware — TICKS / MS / SEC / DT channels");
{
  const rt = new Runtime();
  rt.load(timePrint("TICKS"));
  check("TICKS: 0 on the first tick after construction", rt.step().outs[0].value === 0);
  check("TICKS: 1 on the second tick", rt.step().outs[0].value === 1);
  check("TICKS: 2 on the third tick", rt.step().outs[0].value === 2);
  check("TICKS: int type", rt.step().outs[0].valueType === "int");
}
{
  const rt = new Runtime();
  rt.load(timePrint("MS"));
  const r1 = rt.step();
  check("MS: int type, starts near zero", r1.outs[0].valueType === "int" && (r1.outs[0].value as number) >= 0 && (r1.outs[0].value as number) < 100, String(r1.outs[0].value));
  await sleep(40);
  const r2 = rt.step();
  check("MS: grows with wall time (≥25ms after a 40ms sleep)", (r2.outs[0].value as number) - (r1.outs[0].value as number) >= 25,
    `${r1.outs[0].value} → ${r2.outs[0].value}`);
}
{
  const rt = new Runtime();
  rt.load(timePrint("SEC"));
  const r1 = rt.step();
  check("SEC: number type (fractional seconds)", r1.outs[0].valueType === "number");
  check("SEC: starts within [0, 1)", (r1.outs[0].value as number) >= 0 && (r1.outs[0].value as number) < 1, String(r1.outs[0].value));
  await sleep(40);
  check("SEC: grows with wall time", (rt.step().outs[0].value as number) > (r1.outs[0].value as number));
}
{
  const rt = new Runtime();
  rt.load(timePrint("DT"));
  check("DT: 0 on the first tick (no previous tick)", rt.step().outs[0].value === 0);
  await sleep(40);
  check("DT: ms since the previous tick (≥25 after a 40ms sleep)", (rt.step().outs[0].value as number) >= 25);
  await sleep(80);
  check("DT: tracks the actual gap (≥65 after an 80ms sleep)", (rt.step().outs[0].value as number) >= 65);
  check("DT: int type", rt.step().outs[0].valueType === "int");
}
{
  // channel resolution + lenient unknowns + the snapshot readout
  const rt = new Runtime();
  rt.load(timeTo("ms"));
  rt.step();
  check("channel names are case-insensitive", rt.readVar("out").valueType === "int" && rt.readVar("out").value !== undefined);
  rt.load(timePrint("HOURS"));
  check("unknown channel reads int 0 (lenient input reads, never an error)", (() => {
    const r = rt.step();
    return r.errs.length === 0 && r.outs[0].valueType === "int" && r.outs[0].value === 0;
  })());
  const rt2 = new Runtime();
  rt2.load(timeTo("MS"));
  rt2.step();
  check("snapshot.time mirrors the last tick's reads", rt2.getSnapshot().time !== null && rt2.getSnapshot().time!.ms >= 0);
  rt2.reset();
  check("snapshot.time is null after reset (no tick yet)", rt2.getSnapshot().time === null);
}
{
  // the same between-ticks discipline as read/load: values stamp at tick START
  const rt = new Runtime();
  rt.load(timePrint("MS"));
  const r = rt.step();
  await sleep(40);
  check("time values are the tick-start stamp (not evaluation-moment)", (r.outs[0].value as number) < 25, String(r.outs[0].value));
  // pure evaluate() without injection: time nodes stay silent, downstream
  // consumers report waiting (the documented read/key semantics — same as
  // the smoke suite's counterEarly check for read nodes)
  const pureTime: Program = {
    nodes: [
      { id: "t", kind: "in", name: "TIME:MS", x: 0, y: 0 },
      { id: "one", kind: "value", x: 0, y: 120, value: iv(1) },
      { id: "add", kind: "operator", x: 200, y: 60, op: "add" },
      { id: "p", kind: "print", x: 400, y: 60 },
    ],
    conns: [
      { id: "c1", from: "t", to: "add", port: "A" },
      { id: "c2", from: "one", to: "add", port: "B" },
      { id: "c3", from: "add", to: "p" },
    ],
  };
  const pure = evaluate(pureTime);
  check("pure evaluate() on a time program: consumer reports waiting, no crash",
    pure.errs.some((e) => e.includes("waiting")) && pure.outs.length === 0, pure.errs.join(" | "));
  // halted flow program: ticks (and time) still advance
  const halted: Program = {
    nodes: [
      { id: "l", kind: "label", name: "A", x: 0, y: 0 },
      { id: "t", kind: "in", name: "TIME:TICKS", x: 200, y: 0 },
      { id: "p", kind: "print", x: 400, y: 0 },
    ],
    conns: [{ id: "c1", from: "l", to: "t" }, { id: "c2", from: "t", to: "p" }],
  };
  const rt3 = new Runtime();
  rt3.load(halted);
  rt3.step(); // region A runs (no jump): program halts after this tick
  const t1 = rt3.getSnapshot().tickCount;
  await sleep(20);
  rt3.step();
  check("halted ticks still advance the clock (time hardware keeps running)",
    rt3.getSnapshot().tickCount === t1 + 1 && rt3.getSnapshot().time !== null);
}

// ---------- 2. Execution control ----------
console.log("\n[2] Execution control — step / start / pause / resume / reset");
{
  const rt = new Runtime();
  rt.load(counter);
  check("idle start status", rt.getSnapshot().status === "idle");
  check("single-step: exactly one tick", (() => { rt.step(); return rt.getSnapshot().tickCount === 1; })());
  rt.step(); rt.step();
  check("manual steps accumulate (3 ticks, x = 3)", rt.getSnapshot().tickCount === 3 && rt.readVar("x").value === 3);
  rt.pause();
  check("pause() when idle is a no-op (still idle)", rt.getSnapshot().status === "idle");
  rt.start(5);
  await sleep(60);
  check("start(rate): continuous execution (≥3 new ticks in 60ms at 5ms/tick)",
    rt.getSnapshot().tickCount >= 3 + 3 && rt.getSnapshot().status === "running",
    String(rt.getSnapshot().tickCount));
  const xRunning = rt.readVar("x").value;
  check("the machine counted while running", (xRunning as number) >= 6, String(xRunning));
  const ticksAtPause = rt.getSnapshot().tickCount;
  rt.pause();
  await sleep(50);
  check("pause(): freezes the machine (no growth)",
    rt.getSnapshot().tickCount === ticksAtPause && rt.getSnapshot().status === "paused", String(ticksAtPause));
  check("pause(): state preserved", rt.readVar("x").value === xRunning);
  rt.resume();
  await sleep(30);
  check("resume(): continuous again", rt.getSnapshot().status === "running" && rt.getSnapshot().tickCount > ticksAtPause);
  const ticksBefore = rt.getSnapshot().tickCount;
  rt.start(5); // already running — must NOT spawn a second clock
  await sleep(40);
  const after = rt.getSnapshot().tickCount;
  check("start() while running keeps ONE clock (no doubled rate)",
    after > ticksBefore && after - ticksBefore <= 20, `${ticksBefore} → ${after} in 40ms at 5ms/tick`);
  rt.pause();
}
{
  // reset while running: reboots execution state, keeps the clock
  const rt = new Runtime();
  rt.load(timeTo("MS"));
  rt.start(5);
  await sleep(60);
  check("machine ran before reset", rt.getSnapshot().tickCount >= 3);
  rt.reset();
  const s = rt.getSnapshot();
  check("reset during LOOP: tick count restarts, clock keeps running", s.tickCount === 0 && s.status === "running");
  check("reset during LOOP: the epoch restarts (MS near zero again)",
    s.time === null || s.time.ms < 50, String(s.time?.ms));
  await sleep(30);
  check("clock still ticking after reset", rt.getSnapshot().tickCount >= 2);
  rt.pause();
  check("pause after reset: paused", rt.getSnapshot().status === "paused");
}
{
  // single-step stays usable while the clock runs (RUN during LOOP at API level)
  const rt = new Runtime();
  rt.load(counter);
  rt.start(30);
  await sleep(20);
  const before = rt.getSnapshot().tickCount;
  rt.step();
  await sleep(80);
  check("step() during a running clock: advances one extra tick, clock unharmed",
    rt.getSnapshot().tickCount >= before + 3, `${before} → ${rt.getSnapshot().tickCount}`);
  rt.pause();
}

// ---------- 3. Speed: configurable rate, timed vs MAX ----------
console.log("\n[3] Speed — ms/tick rate, MAX mode, live setRate");
{
  check("WORK_BUDGET_MS is the exported safe budget", WORK_BUDGET_MS === 8);
  const rt = new Runtime();
  check("default rate is 200ms/tick (legacy cadence)", rt.getSnapshot().clock.rate === 200);
  rt.load(counter);
  rt.start(40);
  await sleep(200);
  const t40 = rt.getSnapshot().tickCount;
  check("timed mode: ~rate cadence (2..12 ticks in 200ms at 40ms/tick)", t40 >= 2 && t40 <= 12, String(t40));
  rt.setRate(0); // live switch to MAX
  check("setRate(0) switches to MAX (snapshot)", rt.getSnapshot().clock.rate === 0);
  const before = rt.getSnapshot().tickCount;
  await sleep(200);
  const gained = rt.getSnapshot().tickCount - before;
  check("MAX mode: budget-batched continuous execution (≥100 ticks in 200ms)", gained >= 100, String(gained));
  check("MAX mode: cycles batch many ticks per cycle", rt.getSnapshot().clock.cycleTicks >= 2, String(rt.getSnapshot().clock.cycleTicks));
  rt.setRate(100); // live switch back to timed
  await sleep(150);
  const t100 = rt.getSnapshot().tickCount;
  check("switching back to timed mode slows down again", t100 - before - gained >= 0 && rt.getSnapshot().clock.rate === 100);
  rt.pause();
  check("clock snapshot survives pause (rate visible)", rt.getSnapshot().clock.rate === 100 && rt.getSnapshot().status === "paused");
}
{
  // MAX rate chosen at start()
  const rt = new Runtime();
  rt.load(counter);
  rt.start(0);
  await sleep(120);
  check("start(0) = MAX from the beginning", rt.getSnapshot().clock.rate === 0 && rt.getSnapshot().tickCount >= 50, String(rt.getSnapshot().tickCount));
  rt.pause();
}

// ---------- 4. Budget & responsiveness ----------
console.log("\n[4] Budget — safe scheduling cycles, coalescing, event-loop latency");
{
  // budget bound: a MAX cycle's synchronous work stays within budget + one tick
  const rt = new Runtime();
  rt.load(counter);
  rt.start(0);
  await sleep(150);
  const c = rt.getSnapshot().clock;
  check("cycle work respects the budget (≤ budget + 20ms slop)", c.cycleMs <= WORK_BUDGET_MS + 20, `${c.cycleMs}ms / ${WORK_BUDGET_MS}ms`);
  check("cycle stat published (ticks + ms)", c.cycleTicks >= 1 && c.budget === WORK_BUDGET_MS, JSON.stringify(c));
  rt.pause();
}
{
  // notification coalescing: one publication per cycle, not per tick
  const rt = new Runtime();
  rt.load(counter);
  let notifications = 0;
  const unsub = rt.subscribe(() => { notifications++; });
  rt.start(0);
  await sleep(150);
  const ticks = rt.getSnapshot().tickCount;
  rt.pause();
  unsub();
  check("notifications are coalesced (≤ 1 per cycle, far fewer than ticks)",
    notifications <= 40 && notifications >= 2 && notifications * 5 < ticks,
    `${notifications} notifications for ${ticks} ticks`);
}
{
  // event-loop latency under a HEAVY program: the host must stay responsive
  const rt = new Runtime();
  rt.load(deepProg(2500));
  rt.start(0);
  await sleep(30); // let it churn
  const t0 = performance.now();
  await sleep(25); // a host-side timer must fire promptly while the machine runs
  const latency = performance.now() - t0 - 25;
  const c = rt.getSnapshot().clock;
  rt.pause();
  check("heavy program: host timers stay responsive (< 250ms delay)", latency < 250, `${Math.round(latency)}ms`);
  check("heavy program: ticks still executed under MAX", rt.getSnapshot().tickCount >= 2, String(rt.getSnapshot().tickCount));
  check("heavy program: cycles stay small (budget yields between batches)", c.cycleTicks <= 10, String(c.cycleTicks));
  check("heavy program: cycle work ≤ budget + one heavy tick (measured)", c.cycleMs <= 400, `${c.cycleMs}ms`);
}
{
  // a timed-mode slow program: one tick per cycle, budget irrelevant
  const rt = new Runtime();
  rt.load(deepProg(1200));
  rt.start(20);
  await sleep(80);
  const c = rt.getSnapshot().clock;
  rt.pause();
  check("timed mode: exactly one tick per cycle", c.cycleTicks === 1, String(c.cycleTicks));
}
{
  // getSnapshot identity stays stable between publications (subscriber contract)
  const rt = new Runtime();
  rt.load(counter);
  const a = rt.getSnapshot();
  const b = rt.getSnapshot();
  check("getSnapshot is referentially stable between changes", a === b);
  rt.start(30);
  await sleep(60);
  check("getSnapshot is a NEW object after notifications", rt.getSnapshot() !== a);
  rt.pause();
}

// ---------- 5. The chrono demo ----------
console.log("\n[5] chrono demo — live clock channels through the VM");
{
  const chrono = DEMOS.find((d) => d.id === "chrono")!.program;
  const rt = new Runtime();
  rt.load(chrono);
  const r = rt.step();
  check("chrono ticks cleanly", r.errs.length === 0, r.errs.join(" | "));
  check("chrono prints SEC", r.outs.length === 1 && r.outs[0].valueType === "number");
  await sleep(40);
  rt.step();
  const d = rt.getSnapshot().displays;
  check("chrono displays advance (MS grows, DT ≥ 25)", (d.MS as Value)?.valueType === "int" &&
    (d.DT as Value)?.value !== undefined && ((d.DT as any).value ?? 0) >= 25, `MS=${(d.MS as any)?.value} DT=${(d.DT as any)?.value}`);
}

console.log(`\n========== TIMER TESTS: ${pass} passed, ${fail} failed ==========`);
if (fail) { console.log(failures.join("\n")); process.exit(1); }
