// Probe: verify the DVD-logo "bouncy" demo — the 4×4 box must reflect off
// the screen borders exactly (edge touches each wall, never clips), travel
// a non-degenerate trajectory, and flip its color on corner hits.
import { Runtime } from "../src/shape-computer/runtime";
import { DEMOS } from "../src/shape-computer/demos";

const bouncy = DEMOS.find((d) => d.id === "bouncy")!.program;
const rt = new Runtime();
rt.load(bouncy);

// box extent on screen: scan the framebuffer for lit pixels
function extent(): { x0: number; x1: number; y0: number; y1: number; count: number } {
    const fb = rt.getSnapshot().screen;
    let x0 = 99, x1 = -1, y0 = 99, y1 = -1, count = 0;
    for (let y = 0; y < 64; y++) {
        for (let x = 0; x < 64; x++) {
            if (fb[y * 64 + x]) { count++; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
        }
    }
    return { x0, x1, y0, y1, count };
}

const positions = new Set<string>();
let badInk: number[] = [], outOfRange: string[] = [], errs = 0;
let xWall = { 0: false, 60: false }, yWall = { 0: false, 60: false } as Record<number, boolean>;
const colorEvents: string[] = [];
let prevC = 0; // the pen reads the tick-start c: a corner's new color shows NEXT frame

const N = 130;
for (let i = 0; i < N; i++) {
    rt.step();
    const s = rt.getSnapshot();
    const e = extent();
    errs += s.last?.errs.length ?? 0;
    if (i === 0) {
        // tick 1 = INIT: velocity set, nothing drawn yet
        console.log(`tick 1 (INIT): dx=${s.vars.dx?.value} dy=${s.vars.dy?.value} ink=${e.count} pc=${s.pc}`);
    } else {
        if (e.count !== 16) badInk.push(i + 1);
        const x = s.vars.x?.value as number, y = s.vars.y?.value as number;
        if (!(x >= 0 && x <= 60 && y >= 0 && y <= 60)) outOfRange.push(`t${i + 1}:(${x},${y})`);
        positions.add(`${x},${y}`);
        xWall[x] = true; yWall[y] = true;
        const c = s.vars.c?.value as number;
        const want = prevC === 1 ? 11 : 12; // the color selected by the tick-start c
        if (s.pen !== want) colorEvents.push(`t${i + 1}: pen=${s.pen} want=${want}`);
        const boxPx = s.screen[y * 64 + x]; // the box's origin pixel
        if (boxPx !== want) colorEvents.push(`t${i + 1}: boxPx=${boxPx} want=${want}`);
        prevC = c;
        if (i < 6 || i === 60 || i === 61 || i === 62 || i === 63 || i === 120 || i === 121 || i === 122 || i === 123) {
            console.log(`tick ${String(i + 1).padStart(3)}  x=${x} y=${y} dx=${s.vars.dx?.value} dy=${s.vars.dy?.value} c=${c} pen=${s.pen}  box=[${e.x0},${e.x1}]x[${e.y0},${e.y1}] px=${e.count} pc=${s.pc}`);
        }
    }
}

console.log(`\nSUMMARY over ${N} ticks:`);
console.log(`  box always exactly 4×4 (ink=16): ${badInk.length === 0 ? "YES" : `NO — bad ticks ${badInk.slice(0, 10)}`}`);
console.log(`  origin always within [0,60]²: ${outOfRange.length === 0 ? "YES" : `NO — ${outOfRange.slice(0, 5)}`}`);
console.log(`  walls touched — x: ${xWall[0] && xWall[60] ? "left+right" : "MISSING"} (0:${xWall[0]}, 60:${xWall[60]}), y: ${yWall[0] && yWall[60] ? "top+bottom" : "MISSING"} (0:${yWall[0]}, 60:${yWall[60]})`);
console.log(`  distinct origins: ${positions.size} of the 31×21 lattice the orbit visits — coverage is 2-D (a degenerate diagonal walk would pin x=y)`);
console.log(`  pen mismatches: ${colorEvents.length === 0 ? "none" : colorEvents.slice(0, 5)}`);
console.log(`  errors: ${errs}`);
console.log(`  pc: ${rt.getSnapshot().pc}`);

// reset behavior: flow programs restart from the entry (INIT)
rt.reset();
const rs = rt.getSnapshot();
console.log(`\nafter RESET: x=${rs.vars.x?.value ?? "0"} dx=${rs.vars.dx?.value ?? "0"} pc=${rs.pc} ink=${extent().count}`);
rt.step(); rt.step();
console.log(`after reset + 2 ticks: x=${rt.getSnapshot().vars.x?.value} y=${rt.getSnapshot().vars.y?.value} pc=${rt.getSnapshot().pc} (moving again)`);
