// Probe: does the runtime's execution state survive a pause→step sequence
// that mirrors what the Machine UI does?
//
// UI RUN  = a client-side chain that calls rt.step() repeatedly (the runtime
//           clock is NOT started — debug mode uses step() directly).
// UI PAUSE= stop the chain (no runtime call).
// UI STEP = one rt.step() call.
// UI RESET= rt.reset()  (the ONLY thing that wipes state).
//
// So "pause then step loses state" would have to come from either the runtime
// losing state across a mere step() gap, or the UI calling reset/load on the
// step path. This probe checks the runtime half.

import { Runtime } from "../src/shape-computer/runtime";
import { DEMOS } from "../src/shape-computer/demos";

const counter = DEMOS.find((d) => d.id === "counter")!.program;
const rt = new Runtime();
rt.load(counter);

const snap = () => {
  const s = rt.getSnapshot();
  return { tick: s.tickCount, pc: s.pc, vars: { ...s.vars } };
};

const show = (label: string) => {
  const s = snap();
  console.log(`${label.padEnd(28)} tick=${s.tick} pc=${s.pc ?? "HALTED"} vars=${JSON.stringify(s.vars)}`);
};

console.log("=== counter program: pause -> step probe ===");
show("after load (before any tick)");

// mimic RUN: step several times
for (let i = 0; i < 5; i++) rt.step();
show("after 5 steps (RUN)");

// mimic PAUSE: do nothing to the runtime (the UI just stops its chain)
// wait a moment to prove time passing doesn't matter
const before = snap();

// mimic STEP: one more step, exactly like the UI's stepOnce()
rt.step();
const after = snap();
show("after PAUSE then 1 STEP");

console.log("");
console.log("state carried PAUSE -> STEP:");
console.log("  tick advanced by exactly 1? ", after.tick === before.tick + 1 ? "YES" : `NO (${before.tick} -> ${after.tick})`);
console.log("  vars still present?          ", Object.keys(after.vars).length > 0 ? "YES" : "NO (empty)");
console.log("  pc still set (flow alive)?   ", after.pc !== null ? `YES (${after.pc})` : "NO (halted)");

// counter keeps counting: the variable should have grown, not reset to 0/entry
const firstVar = Object.keys(before.vars)[0];
if (firstVar) {
  console.log(`  ${firstVar}: ${before.vars[firstVar].value} -> ${after.vars[firstVar].value}  (grew, not reset? ${Number(after.vars[firstVar].value) > Number(before.vars[firstVar].value) ? "YES" : "check"})`);
}

console.log("");
console.log("=== compare: what RESET actually does (sanity) ===");
rt.reset();
show("after RESET (should be tick=0, vars empty, pc=entry)");
