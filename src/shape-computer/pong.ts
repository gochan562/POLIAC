// Pong — a two-player arcade game (BASELINE §14/§15/§12).
//
// W/S move the LEFT paddle, UP/DOWN move the RIGHT paddle. The ball bounces
// off the top/bottom walls and the paddles; missing a paddle scores for the
// other side and recenters the ball, serving toward the player who got the
// point. Scores show in the STAGE readouts (S1 / S2 displays) — the ISA has
// no int→string node, so the 64×64 screen itself shows the field, paddles,
// ball and a center line, while the numeric score lives in the display
// registers next to it.
//
// This is a FLOW program (§12): INIT seeds the state once and jumps to
// MAIN, which runs every tick and self-jumps to stay alive. State lives in
// variables (read/write) and is read at tick start, so paddle input →
// movement → ball physics → draw → commit all happen across ticks.
//
// The geometry: 64×64 screen, 12-tall paddles of width 2, a 2×2 ball, the
// left paddle at x=4, the right paddle at x=58. A paddle hit suppresses a
// score (the ball reflects, it does not pass through) — a paddle contact
// AND an off-edge in the same projection resolves to a bounce, not a point.
//
// Pure module: no React, no DOM — the program is data, built once. The
// probe (scripts/pong-probe.ts) and the demo library (demos.ts) both import
// it so the shipped program is exactly the tested one.

import type { Connection, Node, Program, Value } from "./types";

// ---- geometry constants (the 64×64 screen) ----
const SCREEN = 64;
const PH = 12;            // paddle height
const PW = 2;             // paddle width
const BS = 2;             // ball size (2×2)
const P1X = 4;            // left paddle x origin
const P2X = SCREEN - 4 - PW; // 58 — right paddle x origin
const PMAX = SCREEN - PH;    // 52 — max paddle y origin (clamps the paddle to the field)
const YMAX = SCREEN - BS;    // 62 — ball y max (top/bottom wall reflection)
const SPEED = 1;

// ---- builder ----
let _id = 0;
const nid = (p: string) => `${p}${++_id}`;
const nodes: Node[] = [];
const conns: Connection[] = [];

function push(n: Node): string { nodes.push(n); return n.id; }
const val = (x: number, y: number, v: number | string): string => push({
    id: nid("v"), kind: "value", x, y,
    value: (typeof v === "string" ? { valueType: "string", value: v } : { valueType: "int", value: v }) as Value,
});
const op = (x: number, y: number, o: "add" | "sub" | "multiply" | "divide" | "lt" | "gt" | "eq" | "neq"): string =>
    push({ id: nid("op"), kind: "operator", x, y, op: o });
const ifN = (x: number, y: number): string => push({ id: nid("if"), kind: "if", x, y });
const rd = (x: number, y: number, name: string): string => push({ id: nid("r"), kind: "read", x, y, name });
const wr = (x: number, y: number, name: string): string => push({ id: nid("w"), kind: "write", x, y, name });
const inp = (x: number, y: number, name: string): string => push({ id: nid("i"), kind: "in", x, y, name });
const lab = (x: number, y: number, name: string): string => push({ id: nid("L"), kind: "label", x, y, name });
const jmp = (x: number, y: number): string => push({ id: nid("j"), kind: "jump", x, y });
const gfx = (x: number, y: number, o: "cls" | "pen" | "px" | "rect" | "line" | "circle" | "text"): string =>
    push({ id: nid("g"), kind: "gfx", x, y, op: o });
const disp = (x: number, y: number, name: string): string => push({ id: nid("d"), kind: "display", x, y, name });
const c = (from: string, to: string, port?: "A" | "B" | "C" | "in"): void => {
    conns.push({ id: nid("c"), from, to, port });
};

// ---- shared constants (declared once, reused widely) ----
const C0 = val(40, 1900, 0);
const C1 = val(40, 1960, 1);
const CPMAX = val(40, 2020, PMAX);
const CYMAX = val(40, 2080, YMAX);
const C30 = val(40, 2140, 30);
const C20 = val(40, 2150, 20);
const CPH = val(40, 2200, PH);
const CP1X = val(40, 2260, P1X);
const CP1Front = val(40, 2320, P1X + PW);     // 6 — left paddle front (ball reaches x=6)
const CP2Front = val(40, 2380, P2X - 1);     // 56 — right paddle front (nBx > 56)
const CPW = val(40, 2440, PW);
const CPH_G = val(40, 2500, PH);

// ---- labels declared first (referenced by INIT's jump target wire) ----
const L_INIT = lab(60, 100, "INIT");
const L_MAIN = lab(60, 800, "MAIN");

// ============================================================
// INIT — seed initial state once, jump to MAIN
// ============================================================
{
    const vS = val(220, 100, SPEED);
    const wDx = wr(380, 100, "bdx");
    const wDy = wr(380, 160, "bdy");
    const wBx = wr(380, 220, "bx");
    const wBy = wr(380, 280, "by");
    const v30 = val(220, 220, 30);
    const v20 = val(220, 280, 20);
    const v0 = val(220, 340, 0);
    const wS1 = wr(380, 340, "s1");
    const wS2 = wr(380, 400, "s2");
    const v26 = val(220, 460, 26);
    const wPy1 = wr(380, 460, "py1");
    const wPy2 = wr(380, 520, "py2");
    const j = jmp(540, 300);
    c(L_INIT, vS); c(vS, wDx);
    c(L_INIT, vS); c(vS, wDy);
    c(L_INIT, v30); c(v30, wBx);
    c(L_INIT, v20); c(v20, wBy);
    c(L_INIT, v0); c(v0, wS1);
    c(L_INIT, v0); c(v0, wS2);
    c(L_INIT, v26); c(v26, wPy1);
    c(L_INIT, v26); c(v26, wPy2);
    c(v26, j);          // activation: a value node (write sinks emit nothing onward)
    c(L_MAIN, j, "A");   // target name string
}

// ============================================================
// MAIN — the per-tick loop
// ============================================================
const rBx = rd(200, 800, "bx");
const rBy = rd(200, 860, "by");
const rDx = rd(200, 920, "bdx");
const rDy = rd(200, 980, "bdy");
const rPy1 = rd(200, 1040, "py1");
const rPy2 = rd(200, 1100, "py2");
const rS1 = rd(200, 1160, "s1");
const rS2 = rd(200, 1220, "s2");
c(L_MAIN, rBx); c(L_MAIN, rBy); c(L_MAIN, rDx); c(L_MAIN, rDy);
c(L_MAIN, rPy1); c(L_MAIN, rPy2); c(L_MAIN, rS1); c(L_MAIN, rS2);

// inputs
const iW = inp(40, 1300, "KEY:W");
const iS = inp(40, 1360, "KEY:S");
const iUp = inp(40, 1420, "KEY:UP");
const iDn = inp(40, 1480, "KEY:DOWN");

// ---- paddle 1 movement: dp1 = S - W ; py1_new = py1 + dp1 ----
// screen y grows downward, so W (up) subtracts and S (down) adds.
const wHold = op(200, 1300, "add"); c(iW, wHold, "A"); c(C1, wHold, "B");
const sHold = op(200, 1360, "add"); c(iS, sHold, "A"); c(C1, sHold, "B");
const dp1 = op(380, 1320, "sub"); c(sHold, dp1, "A"); c(wHold, dp1, "B");
const py1Raw = op(560, 1340, "add"); c(rPy1, py1Raw, "A"); c(dp1, py1Raw, "B");
// clamp high: py1Raw > PMAX ? PMAX : py1Raw
const gt1 = op(740, 1340, "gt"); c(py1Raw, gt1, "A"); c(CPMAX, gt1, "B");
const if1Hi = ifN(920, 1340); c(gt1, if1Hi); c(CPMAX, if1Hi, "A"); c(py1Raw, if1Hi, "B");
// clamp low: clamped < 0 ? 0 : clamped
const lt1 = op(1100, 1200, "lt"); c(if1Hi, lt1, "A"); c(C0, lt1, "B");
const if1Lo = ifN(1280, 1200); c(lt1, if1Lo); c(C0, if1Lo, "A"); c(if1Hi, if1Lo, "B");
const wPy1 = wr(1460, 1200, "py1"); c(if1Lo, wPy1);

// ---- paddle 2 movement: dp2 = DOWN - UP ; py2_new = py2 + dp2 ----
const upHold = op(200, 1420, "add"); c(iUp, upHold, "A"); c(C1, upHold, "B");
const dnHold = op(200, 1480, "add"); c(iDn, dnHold, "A"); c(C1, dnHold, "B");
const dp2 = op(380, 1440, "sub"); c(dnHold, dp2, "A"); c(upHold, dp2, "B");
const py2Raw = op(560, 1460, "add"); c(rPy2, py2Raw, "A"); c(dp2, py2Raw, "B");
const gt2 = op(740, 1460, "gt"); c(py2Raw, gt2, "A"); c(CPMAX, gt2, "B");
const if2Hi = ifN(920, 1460); c(gt2, if2Hi); c(CPMAX, if2Hi, "A"); c(py2Raw, if2Hi, "B");
const lt2 = op(1100, 1320, "lt"); c(if2Hi, lt2, "A"); c(C0, lt2, "B");
const if2Lo = ifN(1280, 1320); c(lt2, if2Lo); c(C0, if2Lo, "A"); c(if2Hi, if2Lo, "B");
const wPy2 = wr(1460, 1320, "py2"); c(if2Lo, wPy2);

// ---- ball projected next position ----
const nBx = op(380, 800, "add"); c(rBx, nBx, "A"); c(rDx, nBx, "B");
const nBy = op(380, 860, "add"); c(rBy, nBy, "A"); c(rDy, nBy, "B");

// ---- vertical wall bounce: nBy < 0 OR nBy > YMAX ----
const hTop = op(560, 840, "lt"); c(nBy, hTop, "A"); c(C0, hTop, "B");
const hBot = op(560, 900, "gt"); c(nBy, hBot, "A"); c(CYMAX, hBot, "B");
const ifYHit = ifN(740, 860); c(hTop, ifYHit); c(C1, ifYHit, "A"); c(hBot, ifYHit, "B");
const negDy = op(560, 980, "sub"); c(C0, negDy, "A"); c(rDy, negDy, "B");
const ifFlipDy = ifN(740, 980); c(ifYHit, ifFlipDy); c(negDy, ifFlipDy, "A"); c(rDy, ifFlipDy, "B");

// ---- paddle hit detection ----
// by in [py1, py1+PH): yLo = by < py1 (miss-low), yHi = by < py1+PH (in-high)
const py1Top = op(560, 700, "add"); c(rPy1, py1Top, "A"); c(CPH, py1Top, "B");
const yLo1 = op(740, 680, "lt"); c(rBy, yLo1, "A"); c(rPy1, yLo1, "B");
const yHi1 = op(740, 740, "lt"); c(rBy, yHi1, "A"); c(py1Top, yHi1, "B");
const ifNotLo1 = ifN(920, 680); c(yLo1, ifNotLo1); c(C0, ifNotLo1, "A"); c(C1, ifNotLo1, "B");
const yIn1 = op(1100, 700, "multiply"); c(ifNotLo1, yIn1, "A"); c(yHi1, yIn1, "B");
const hitLx = op(740, 800, "lt"); c(nBx, hitLx, "A"); c(CP1Front, hitLx, "B");
const hitL = op(1280, 760, "multiply"); c(hitLx, hitL, "A"); c(yIn1, hitL, "B");

const py2Top = op(560, 560, "add"); c(rPy2, py2Top, "A"); c(CPH, py2Top, "B");
const yLo2 = op(740, 540, "lt"); c(rBy, yLo2, "A"); c(rPy2, yLo2, "B");
const yHi2 = op(740, 600, "lt"); c(rBy, yHi2, "A"); c(py2Top, yHi2, "B");
const ifNotLo2 = ifN(920, 540); c(yLo2, ifNotLo2); c(C0, ifNotLo2, "A"); c(C1, ifNotLo2, "B");
const yIn2 = op(1100, 560, "multiply"); c(ifNotLo2, yIn2, "A"); c(yHi2, yIn2, "B");
const hitRx = op(740, 880, "gt"); c(nBx, hitRx, "A"); c(CP2Front, hitRx, "B");
const hitR = op(1280, 640, "multiply"); c(hitRx, hitR, "A"); c(yIn2, hitR, "B");

// anyPaddleHit = hitL OR hitR
const ifAnyHit = ifN(1460, 700); c(hitL, ifAnyHit); c(C1, ifAnyHit, "A"); c(hitR, ifAnyHit, "B");
// NOT anyPaddleHit: a paddle contact suppresses the score (the ball reflects,
// it does not pass through). miss = (off-edge) AND (no paddle hit).
const ifNoHit = ifN(1640, 580); c(ifAnyHit, ifNoHit); c(C0, ifNoHit, "A"); c(C1, ifNoHit, "B");
// bdx_new = anyHit ? -dx : dx
const negDx = op(560, 920, "sub"); c(C0, negDx, "A"); c(rDx, negDx, "B");
const ifFlipDx = ifN(1460, 800); c(ifAnyHit, ifFlipDx); c(negDx, ifFlipDx, "A"); c(rDx, ifFlipDx, "B");

// ---- scoring: miss left (nBx < 0) -> s2++, miss right (nBx > 62) -> s1++ ----
const missL = op(560, 460, "lt"); c(nBx, missL, "A"); c(C0, missL, "B");
const missR = op(560, 520, "gt"); c(nBx, missR, "A"); c(CYMAX, missR, "B");
// score only when the ball passes the edge AND no paddle caught it
const mLHit = op(740, 400, "multiply"); c(missL, mLHit, "A"); c(ifNoHit, mLHit, "B");
const mRHit = op(740, 460, "multiply"); c(missR, mRHit, "A"); c(ifNoHit, mRHit, "B");
const incS2 = op(920, 400, "add"); c(rS2, incS2, "A"); c(C1, incS2, "B");
const ifMissL = ifN(1100, 400); c(mLHit, ifMissL); c(incS2, ifMissL, "A"); c(rS2, ifMissL, "B");
const wS2 = wr(1280, 400, "s2"); c(ifMissL, wS2);
const incS1 = op(920, 460, "add"); c(rS1, incS1, "A"); c(C1, incS1, "B");
const ifMissR = ifN(1100, 460); c(mRHit, ifMissR); c(incS1, ifMissR, "A"); c(rS1, ifMissR, "B");
const wS1 = wr(1280, 460, "s1"); c(ifMissR, wS1);
// missAny = mLHit OR mRHit (already gated by no-paddle-hit)
const missAny = op(740, 380, "add"); c(mLHit, missAny, "A"); c(mRHit, missAny, "B");

// ---- ball position: if miss -> recenter(30,20), else move by new velocity ----
const addBx = op(1640, 800, "add"); c(rBx, addBx, "A"); c(ifFlipDx, addBx, "B");
const ifMissBx = ifN(1820, 800); c(missAny, ifMissBx); c(C30, ifMissBx, "A"); c(addBx, ifMissBx, "B");
const wBx = wr(2000, 800, "bx"); c(ifMissBx, wBx);

const addBy = op(1640, 860, "add"); c(rBy, addBy, "A"); c(ifFlipDy, addBy, "B");
const ifMissBy = ifN(1820, 860); c(missAny, ifMissBy); c(C20, ifMissBy, "A"); c(addBy, ifMissBy, "B");
const wBy = wr(2000, 860, "by"); c(ifMissBy, wBy);

// bdx committed = miss ? serve-toward-scorer : ifFlipDx
//   missL (ball past LEFT paddle = player 1 missed, s2++) -> serve LEFT (-1)
//   missR (ball past RIGHT paddle = player 2 missed, s1++) -> serve RIGHT (+1)
const cNeg1 = val(40, 380, -1);
const serveDir = ifN(1460, 380); c(missR, serveDir); c(C1, serveDir, "A"); c(cNeg1, serveDir, "B");
const ifMissDx = ifN(1640, 720); c(missAny, ifMissDx); c(serveDir, ifMissDx, "A"); c(ifFlipDx, ifMissDx, "B");
const wDx = wr(1820, 720, "bdx"); c(ifMissDx, wDx);
// bdy committed = ifFlipDy always (a miss only recenters position; the
// wall-flipped vertical direction is preserved, breaking the 45° corner
// degeneracy across serves)
const wDy = wr(1820, 980, "bdy"); c(ifFlipDy, wDy);

// ---- score displays (STAGE readouts: S1 = player 1, S2 = player 2) ----
const dS1 = disp(2000, 460, "S1"); c(ifMissR, dS1);
const dS2 = disp(2000, 400, "S2"); c(ifMissL, dS2);

// ---- drawing: clear, pen, paddles, ball, center line ----
// rect ports: A=x B=y C=w in=h. Use the COMPUTED position values (the `if`
// outputs), not the write sinks (writes emit nothing onward).
const cls = gfx(600, 1700, "cls"); c(rBx, cls);
const penField = gfx(600, 1760, "pen");
const vPenF = val(40, 1760, 7); c(vPenF, penField);
const rectP1 = gfx(900, 1760, "rect");
c(CP1X, rectP1, "A"); c(if1Lo, rectP1, "B"); c(CPW, rectP1, "C"); c(CPH_G, rectP1);
const rectP2 = gfx(900, 1820, "rect");
const vP2X = val(40, 1820, P2X);
c(vP2X, rectP2, "A"); c(if2Lo, rectP2, "B"); c(CPW, rectP2, "C"); c(CPH_G, rectP2);
const rectBall = gfx(900, 1880, "rect");
const vBS = val(40, 1880, BS);
c(ifMissBx, rectBall, "A"); c(ifMissBy, rectBall, "B"); c(vBS, rectBall, "C"); c(vBS, rectBall);

// center line (a thin vertical line down the middle)
const penLine = gfx(600, 1940, "pen");
const vPenLn = val(40, 1940, 5); c(vPenLn, penLine);
const vMid = val(40, 2000, 31);
const v0ln = val(40, 2060, 0);
const v64ln = val(40, 2120, 64);
const lineN = gfx(900, 2000, "line");
c(vMid, lineN, "A"); c(v0ln, lineN, "B"); c(vMid, lineN, "C"); c(v64ln, lineN);

// ---- self-jump to keep MAIN alive (a flow program halts on a clean tick
// with no jump — the `if` output carries the activation, since the writes
// it depends on are sinks that emit nothing onward) ----
const jMain = jmp(2200, 1000); c(ifMissBy, jMain); c(L_MAIN, jMain, "A");

export const PONG_PROGRAM: Program = { nodes, conns };
