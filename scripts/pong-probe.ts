// Pong probe — verifies the PONG_PROGRAM from src/shape-computer/pong.ts:
//   1. no evaluation errors across many ticks
//   2. paddle 2 held DOWN intercepts the ball -> paddle bounces (dx flips)
//   3. the ball bounces off the top/bottom walls (dy flips)
//   4. with no paddle in the way, the ball passes the edge and a score
//      increments (the miss -> score path)
// Run: bun scripts/pong-probe.ts

import { Runtime } from "../src/shape-computer/runtime";
import { PONG_PROGRAM } from "../src/shape-computer/pong";

console.log("nodes:", PONG_PROGRAM.nodes.length, "conns:", PONG_PROGRAM.conns.length);

// ---- 1. baseline run: no errors, ball moves, scores on miss ----
{
    const rt = new Runtime();
    rt.load(PONG_PROGRAM);
    let bad = 0;
    for (let t = 0; t < 80; t++) {
        rt.step();
        const s = rt.getSnapshot();
        const errs = s.last?.errs.length ?? 0;
        if (errs) { bad++; if (bad < 3) console.log(`t${t + 1} ERRS:`, s.last!.errs.slice(0, 4).join(" | ")); }
        if (t < 6 || t % 20 === 0) {
            console.log(`t${String(t + 1).padStart(3)} bx=${s.vars.bx?.value} by=${s.vars.by?.value} bdx=${s.vars.bdx?.value} bdy=${s.vars.bdy?.value} s1=${s.vars.s1?.value} s2=${s.vars.s2?.value}`);
        }
    }
    console.log("baseline bad ticks:", bad);
}

// ---- 2. paddle 2 held DOWN -> paddle bounces + wall bounce ----
{
    console.log("\n-- player 2 holds DOWN, paddle intercepts ball --");
    const rt = new Runtime();
    rt.load(PONG_PROGRAM);
    let bounces = 0, prevDx = 1, wallFlips = 0, prevDy = 1;
    for (let t = 0; t < 60; t++) {
        rt.setKey("DOWN", true);
        rt.step();
        const s = rt.getSnapshot();
        const dx = s.vars.bdx?.value as number;
        const dy = s.vars.bdy?.value as number;
        if (dx !== prevDx) { bounces++; prevDx = dx; }
        if (dy !== prevDy) { wallFlips++; prevDy = dy; }
    }
    const f = rt.getSnapshot();
    console.log(`paddle bounces (dx flips): ${bounces}  wall bounces (dy flips): ${wallFlips}  final s1/s2: ${f.vars.s1?.value}/${f.vars.s2?.value}`);
    if (bounces < 1) console.log("  !! expected at least one paddle bounce");
    if (wallFlips < 1) console.log("  !! expected at least one wall bounce");
}

// ---- 3. no paddle movement -> ball passes edge and scores ----
{
    console.log("\n-- no paddle input, ball passes edge and scores --");
    const rt = new Runtime();
    rt.load(PONG_PROGRAM);
    let maxScore = 0;
    for (let t = 0; t < 80; t++) {
        rt.step();
        const s = rt.getSnapshot();
        const total = (s.vars.s1?.value as number ?? 0) + (s.vars.s2?.value as number ?? 0);
        if (total > maxScore) maxScore = total;
    }
    const f = rt.getSnapshot();
    console.log(`final s1/s2: ${f.vars.s1?.value}/${f.vars.s2?.value}  total scores over 80 ticks: ${maxScore}`);
    if (maxScore < 1) console.log("  !! expected the ball to score at least once when no paddle moves");
}

console.log("\nPong probe complete.");
