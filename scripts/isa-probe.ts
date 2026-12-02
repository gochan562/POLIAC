// Probe: the two §20 showcase demos — "array" (computed-address sum) and
// "bank" (string-addressed unified state) — plus a re-check that the
// migrated input demos still work through the `in` node.
import { Runtime } from "../src/shape-computer/runtime";
import { DEMOS } from "../src/shape-computer/demos";

// ---- array: INIT fills, LOOP/BODY walk, DONE displays sum=150 ----
const arr = new Runtime();
arr.load(DEMOS.find((d) => d.id === "array")!.program);
let last = "";
for (let t = 0; t < 13; t++) {
    arr.step();
    const s = arr.getSnapshot();
    const err = s.last?.errs.length ?? 0;
    last = `t${t + 1}: pc=${s.pc} i=${s.vars.i?.value} sum=${s.vars.sum?.value} mem0=${s.mem["0"]?.value} mem4=${s.mem["4"]?.value} errs=${err}`;
    if (t < 3 || t > 9) console.log("array", last);
    if (err) console.log("   ERRS:", s.last!.errs.join(" | "));
}
const sa = arr.getSnapshot();
console.log("array FINAL: sum =", sa.vars.sum?.value, "i =", sa.vars.i?.value,
    "displays:", JSON.stringify(sa.displays), "pc:", sa.pc);

// ---- bank: GOLD compounds via string addresses ----
const bank = new Runtime();
bank.load(DEMOS.find((d) => d.id === "bank")!.program);
for (let t = 0; t < 5; t++) bank.step();
const sb = bank.getSnapshot();
console.log("bank: GOLD var =", sb.vars.GOLD?.value,
    "GOLD display =", sb.displays.GOLD?.value,
    "READ display =", sb.displays.READ?.value,
    "DYN display =", sb.displays.DYN?.value,
    "errs:", sb.last?.errs.join("|") || 0);

// ---- migrated input demos through `in` ----
const km = new Runtime();
km.load(DEMOS.find((d) => d.id === "keymove")!.program);
for (let t = 0; t < 3; t++) km.step();
km.setKey("RIGHT", true);
for (let t = 0; t < 4; t++) km.step();
console.log("keymove via in:KEY:RIGHT — x =", km.readVar("x").value, "(want 4) errs:", km.getSnapshot().last?.errs.length ?? 0);

const ch = new Runtime();
ch.load(DEMOS.find((d) => d.id === "chrono")!.program);
for (let t = 0; t < 5; t++) ch.step();
const sc = ch.getSnapshot();
console.log("chrono via in:TIME:MS — MS display =", sc.displays.MS?.value, "TICKS =", sc.displays.TICKS?.value, "(want 4) errs:", sc.last?.errs.length ?? 0);

const kb = new Runtime();
kb.load(DEMOS.find((d) => d.id === "kbd")!.program);
kb.setKey("Q", true);
kb.setKey("Q", false);
kb.step();
const sk = kb.getSnapshot();
const kevVal = sk.last?.produced ? Object.values(sk.last.produced)[0]?.value : "?";
console.log("kbd via in:KEYEV:LAST — last key =", JSON.stringify(kevVal), "errs:", sk.last?.errs.length ?? 0);

const pt = new Runtime();
pt.load(DEMOS.find((d) => d.id === "paint")!.program);
pt.setMouse(10, 20, true);
pt.pressMouse(0);
pt.step();
const sp = pt.getSnapshot();
console.log("paint via in:MOUSE:X — brush rect at (10,20) drawn:", sp.last?.gfx.some((g) => g.op === "rect" && g.x === 10 && g.y === 20) ?? false, "errs:", sp.last?.errs.length ?? 0);
