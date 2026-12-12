// The ISA-v3 library demos: real digital hardware built from gates,
// flip-flops, registers, buses and reusable chips.
//
// RIPPLE8 — an 8-bit ripple-carry adder. One FULLADD chip (five gates,
// three input legs, two output legs) placed EIGHT times and wired into a
// carry chain. Operands arrive on declared 8-bit buses; slice taps pick
// the bits out one at a time; a join tree gathers the sum back into a
// byte; a REG8 clocked register latches the result. Open any FULLADD
// instance to see the gates — a chip is a circuit, never a black box.
//
// BANK4 — a four-register, four-bit register file. One REG4 chip is a
// 4-bit register built from FOUR individual D flip-flops (slices on the
// data bus in, a join tree on the way out). Four instances are written
// through a demux address tree and read through a mux address tree —
// the shape of real register files.

import type { AppCategory } from "./apps";
import type { ComponentDef, Connection, Node, Program } from "./types";
import type { Demo } from "./demos";

const n = (id: string, kind: Node["kind"], x: number, y: number, extra: Partial<Node> = {}): Node =>
    ({ id, kind, x, y, ...extra });
const val = (id: string, v: number, x: number, y: number): Node =>
    n(id, "value", x, y, { value: { valueType: "int", value: v } });
const tap = (id: string, src: string, bit: number, w: number, x: number, y: number) => ({
    node: n(id, "slice", x, y, { width: 1, index: bit }),
    conn: { id: `${id}w`, from: src, to: id, port: "in", width: w } as Connection,
});
// a 1-bit wire out of a node/pin
const w1 = (id: string, from: string, to: string, port?: string, fromPort?: string): Connection =>
    ({ id, from, to, ...(port ? { port } : {}), ...(fromPort ? { fromPort } : {}) });
// a bus wire of declared width w
const wb = (id: string, from: string, to: string, port: string, w: number, fromPort?: string): Connection =>
    ({ id, from, to, port, width: w, ...(fromPort ? { fromPort } : {}) });

// ---- FULLADD: a, b, cin → sum, cout (five gates) ----
function fullAddDef(): ComponentDef {
    return {
        id: "fulladd", name: "FULL ADDER",
        nodes: [
            n("pa", "pin", 60, 60, { dir: "in", name: "A" }),
            n("pb", "pin", 60, 160, { dir: "in", name: "B" }),
            n("pc", "pin", 60, 280, { dir: "in", name: "CIN" }),
            n("x1", "gate", 220, 100, { op: "xor" }),
            n("x2", "gate", 360, 120, { op: "xor" }),
            n("n1", "gate", 220, 220, { op: "and" }),
            n("n2", "gate", 360, 220, { op: "and" }),
            n("or", "gate", 500, 220, { op: "or" }),
            n("ps", "pin", 520, 120, { dir: "out", name: "SUM" }),
            n("po", "pin", 640, 220, { dir: "out", name: "COUT" }),
        ],
        conns: [
            w1("fa1", "pa", "x1", "A"),
            w1("fa2", "pb", "x1", "B"),
            w1("fa3", "x1", "x2", "A"),
            w1("fa4", "pc", "x2", "B"),
            w1("fa5", "x1", "n2", "A"),
            w1("fa6", "pc", "n2", "B"),
            w1("fa7", "pa", "n1", "A"),
            w1("fa8", "pb", "n1", "B"),
            w1("fa9", "n1", "or", "A"),
            w1("fa10", "n2", "or", "B"),
            w1("fa11", "x2", "ps", "in"),
            w1("fa12", "or", "po", "in"),
        ],
    };
}

// the 8-bit ripple-carry adder
export const RIPPLE8: Demo = {
    id: "ripple8", name: "RIPPLE8", cat: "applications" as AppCategory,
    desc: "an 8-bit ripple-carry adder: one FULLADD chip ×8, 8-bit buses, bit taps, a registered byte",
    program: ((): Program => {
        const nodes: Node[] = [
            val("a", 178, 70, 100),   // operand A = 0b10110010
            val("b", 63, 70, 300),    // operand B = 0b00111111
            val("zero", 0, 70, 460),  // carry in = 0
            val("load", 1, 700, 960), // the output register's load line
            n("reg", "reg", 850, 800, { width: 8 }),
            n("sum", "print", 1050, 800),
            n("carry", "print", 1010, 420),
        ];
        const conns: Connection[] = [
            { id: "ld", from: "load", to: "reg", port: "B" },
            wb("rout", "reg", "sum", "in", 8, "Q"),
            w1("cout", "fa7", "carry", "in", "COUT"),
        ];
        // operand A breaks out through a SPLIT8 (one bus → 8 one-bit
        // pins); operand B uses individual slice taps — the two idioms
        nodes.push(n("sa", "split", 150, 100, { width: 8 }));
        conns.push({ id: "abus", from: "a", to: "sa", port: "in", width: 8 });
        for (let i = 0; i < 8; i++) {
            const x = 230 + i * 95;
            const tb = tap(`tb${i}`, "b", i, 8, x, 300);
            nodes.push(tb.node);
            conns.push(tb.conn);
            nodes.push(n(`fa${i}`, "comp", x, 420, { ref: "fulladd" }));
            conns.push({ id: `ia${i}`, from: "sa", to: `fa${i}`, port: "A", fromPort: `b${i}` });
            conns.push(w1(`ib${i}`, `tb${i}`, `fa${i}`, "B"));
            conns.push(i === 0
                ? w1("ic0", "zero", "fa0", "CIN")
                : w1(`ic${i}`, `fa${i - 1}`, `fa${i}`, "CIN", "COUT"));
        }
        // gather the eight sum bits into a byte (a balanced join tree)
        const sums = ["fa0", "fa1", "fa2", "fa3", "fa4", "fa5", "fa6", "fa7"];
        const join = (id: string, lo: { id: string; w: number }, hi: { id: string; w: number }, x: number, y: number) => {
            nodes.push(n(id, "join", x, y));
            // width-1 sources are FULLADD instances (their SUM pin); wider
            // sources are join nodes (their default output)
            conns.push(wb(`${id}l`, lo.id, id, "A", lo.w, lo.w === 1 ? "SUM" : undefined));
            conns.push(wb(`${id}h`, hi.id, id, "B", hi.w, hi.w === 1 ? "SUM" : undefined));
            return { id, w: lo.w + hi.w };
        };
        const j01 = join("j01", { id: sums[0]!, w: 1 }, { id: sums[1]!, w: 1 }, 280, 560);
        const j23 = join("j23", { id: sums[2]!, w: 1 }, { id: sums[3]!, w: 1 }, 470, 560);
        const j45 = join("j45", { id: sums[4]!, w: 1 }, { id: sums[5]!, w: 1 }, 660, 560);
        const j67 = join("j67", { id: sums[6]!, w: 1 }, { id: sums[7]!, w: 1 }, 850, 560);
        const j03 = join("j03", j01, j23, 375, 660);
        const j47 = join("j47", j45, j67, 755, 660);
        const jall = join("jall", j03, j47, 565, 780);
        // the registered byte: join tree → REG8 data on an 8-bit bus
        conns.push({ id: "rdata", from: "jall", to: "reg", port: "A", width: 8 });
        return { nodes, conns, components: [fullAddDef()] };
    })(),
};

// ---- REG4: a 4-bit register built from FOUR D flip-flops ----
function reg4Def(): ComponentDef {
    const nodes: Node[] = [
        n("pd", "pin", 60, 120, { dir: "in", name: "DATA" }),
        n("pl", "pin", 60, 300, { dir: "in", name: "LOAD" }),
        n("pq", "pin", 620, 160, { dir: "out", name: "Q" }),
        n("j01", "join", 340, 140),
        n("j23", "join", 340, 260),
        n("j", "join", 500, 200),
    ];
    const conns: Connection[] = [
        { id: "rj1", from: "f0", to: "j01", port: "A", width: 1, fromPort: "Q" },
        { id: "rj2", from: "f1", to: "j01", port: "B", width: 1, fromPort: "Q" },
        { id: "rj3", from: "f2", to: "j23", port: "A", width: 1, fromPort: "Q" },
        { id: "rj4", from: "f3", to: "j23", port: "B", width: 1, fromPort: "Q" },
        { id: "rj5", from: "j01", to: "j", port: "A", width: 2 },
        { id: "rj6", from: "j23", to: "j", port: "B", width: 2 },
        { id: "rj7", from: "j", to: "pq", port: "in", width: 4 },
    ];
    for (let i = 0; i < 4; i++) {
        nodes.push(n(`t${i}`, "slice", 180, 60 + i * 60, { width: 1, index: i }));
        nodes.push(n(`f${i}`, "dff", 280, 60 + i * 60));
        conns.push({ id: `rt${i}`, from: "pd", to: `t${i}`, port: "in", width: 4 });
        conns.push({ id: `rd${i}`, from: `t${i}`, to: `f${i}`, port: "A" });
        conns.push({ id: `rl${i}`, from: "pl", to: `f${i}`, port: "B" });
    }
    return { id: "reg4", name: "REG4 (4 DFF)", nodes, conns };
}

// a four-register, four-bit register file
export const BANK4: Demo = {
    id: "bank4", name: "BANK4", cat: "applications" as AppCategory,
    desc: "a 4×4-bit register file: REG4 chips (four DFFs each), demux write-select, mux read-select",
    program: ((): Program => {
        const nodes: Node[] = [
            val("data", 9, 70, 120),   // 4-bit data word
            val("we", 1, 70, 300),     // write enable
            val("a0", 0, 70, 480),     // address bit 0 (low)
            val("a1", 0, 70, 600),     // address bit 1 (high)
            n("dmhi", "demux", 200, 300),
            n("dmlo", "demux", 320, 200),
            n("dmhi2", "demux", 320, 440),
            n("r0", "comp", 460, 120, { ref: "reg4" }),
            n("r1", "comp", 460, 300, { ref: "reg4" }),
            n("r2", "comp", 460, 480, { ref: "reg4" }),
            n("r3", "comp", 460, 660, { ref: "reg4" }),
            n("m01", "mux", 700, 200),
            n("m23", "mux", 700, 560),
            n("mfin", "mux", 880, 380),
            n("out", "print", 1060, 380),
        ];
        const conns: Connection[] = [
            // write path: we → demux tree → the selected register's LOAD
            w1("dw", "we", "dmhi", "in"),
            w1("ds", "a1", "dmhi", "A"),
            w1("dl0", "dmhi", "dmlo", "in", "Y0"),
            w1("dh0", "dmhi", "dmhi2", "in", "Y1"),
            w1("dsl", "a0", "dmlo", "A"),
            w1("dsh", "a0", "dmhi2", "A"),
            w1("wl0", "dmlo", "r0", "LOAD", "Y0"),
            w1("wl1", "dmlo", "r1", "LOAD", "Y1"),
            w1("wl2", "dmhi2", "r2", "LOAD", "Y0"),
            w1("wl3", "dmhi2", "r3", "LOAD", "Y1"),
            // read path: address bits pick one register's Q through muxes
            w1("ms0", "a0", "m01", "in"),
            w1("ms1", "a1", "mfin", "in"),
            w1("ms2", "a0", "m23", "in"),
            wb("mq0", "r0", "m01", "A", 4, "Q"),
            wb("mq1", "r1", "m01", "B", 4, "Q"),
            wb("mq2", "r2", "m23", "A", 4, "Q"),
            wb("mq3", "r3", "m23", "B", 4, "Q"),
            wb("mm0", "m01", "mfin", "A", 4),
            wb("mm1", "m23", "mfin", "B", 4),
            wb("mout", "mfin", "out", "in", 4),
        ];
        // the data bus fans out to every register's DATA leg (4-bit each)
        for (let i = 0; i < 4; i++) conns.push({ id: `dd${i}`, from: "data", to: `r${i}`, port: "DATA", width: 4 });
        return { nodes, conns, components: [reg4Def()] };
    })(),
};
