// Two-counter Minsky machine → POLIAC compiler (BASELINE §13).
//
// A Minsky machine has unbounded non-negative counters and three primitive
// instruction forms: INC r (increment), DECJZ r (decrement r if positive,
// and branch on whether it was zero), and jumps. Minsky proved that two
// counters with exactly these primitives are enough for universal
// computation ("Recursive Unsolvability of Post's Problem of 'Tag'", 1961;
// "Computation: Finite and Infinite Machines", 1967).
//
// This module compiles any such program into POLIAC regions — one
// `label` region per instruction — so the per-tick program counter (§12)
// executes one Minsky instruction per tick. Every primitive maps onto
// nodes that already exist:
//
//   INC r      read r → add(r,1) → write r                     + jump → next
//   DECJZ r    read r → eq(r,0) → jumpif ─ A: zero / B: pos    (zero test + branch)
//              read r → gt(r,0) → if.in                        (decrement guard)
//              read r → sub(r,1) → if.A  ─┐
//              read r ───────────── if.B  ┴→ write r           (r>0 ? r−1 : r)
//   GOTO       jump → target
//   HALT       a region with no jump — the program halts (§12)
//
// `set` is compiler sugar for initializing demos (a constant → write); it
// is not a Minsky primitive (any set is reachable from all-zero counters
// by INC loops). Jump target wires only NAME destinations (§12): the graph
// stays a DAG, loops live across ticks, and one tick = one instruction.
// Counters are plain variables: the VM applies no cap, clamp or mask (the
// host platform's exact-integer range is the only limit — §13).

import type { Connection, Node, Program } from "./types";

export type MinskyInstr =
    | { label: string; op: "set"; reg: string; value: number; next: string }
    | { label: string; op: "inc"; reg: string; next: string }
    | { label: string; op: "decjz"; reg: string; zero: string; pos: string }
    | { label: string; op: "goto"; next: string }
    | { label: string; op: "halt" };

export type MinskyProgram = { regs: string[]; instrs: MinskyInstr[] };

// label names referenced by an instruction (its possible jump destinations)
function targets(i: MinskyInstr): string[] {
    switch (i.op) {
        case "set": return [i.next];
        case "inc": return [i.next];
        case "decjz": return [i.zero, i.pos];
        case "goto": return [i.next];
        case "halt": return [];
    }
}

// Compile a Minsky program into a POLIAC program. Throws on
// structurally invalid programs (duplicate labels, unknown jump targets,
// undeclared registers, negative/fractional set values) — invalid targets
// are rejected statically, before any runtime state exists.
export function compileMinsky(m: MinskyProgram): Program {
    const names = new Set<string>();
    for (const i of m.instrs) {
        if (names.has(i.label)) throw new Error(`minsky: duplicate label "${i.label}"`);
        names.add(i.label);
    }
    const regs = new Set(m.regs);
    for (const i of m.instrs) {
        if ("reg" in i && !regs.has(i.reg)) throw new Error(`minsky: instruction "${i.label}" uses undeclared register "${i.reg}"`);
        if (i.op === "set" && (!Number.isInteger(i.value) || i.value < 0))
            throw new Error(`minsky: set "${i.label}" needs a non-negative integer (got ${i.value})`);
        for (const t of targets(i)) {
            if (!names.has(t)) throw new Error(`minsky: unknown jump target "${t}" (from "${i.label}")`);
        }
    }

    const nodes: Node[] = [];
    const conns: Connection[] = [];
    let cid = 0;
    const wire = (from: string, to: string, port?: "A" | "B" | "in") => {
        conns.push({ id: `k${++cid}`, from, to, ...(port ? { port } : {}) });
    };
    const add = (n: Node) => { nodes.push(n); return n.id; };
    const intVal = (n: number) => ({ valueType: "int" as const, value: n });

    let y = 140; // running layout cursor: one region per instruction
    for (const ins of m.instrs) {
        const id = (tag: string) => `${ins.label}:${tag}`;
        const labId = id("lab");

        if (ins.op === "set") {
            // region: label anchors the constant; write r := v; jump → next
            add({ id: labId, kind: "label", name: ins.label, x: 80, y: y + 120 });
            const val = add({ id: id("val"), kind: "value", x: 240, y: y + 120, value: intVal(ins.value) });
            const wr = add({ id: id("wr"), kind: "write", name: ins.reg, x: 420, y: y + 120 });
            const jmp = add({ id: id("jmp"), kind: "jump", x: 600, y: y + 120 });
            wire(labId, val);                 // anchor: the label owns the region
            wire(val, wr);                    // write r := value
            wire(val, jmp);                   // activation: jump once the value flows
            wire(`${ins.next}:lab`, jmp, "A"); // target (names the destination)
            y += 400;
        } else if (ins.op === "inc") {
            // region: read r → add(r, 1) → write r; jump → next
            add({ id: labId, kind: "label", name: ins.label, x: 80, y: y + 120 });
            const rd = add({ id: id("rd"), kind: "read", name: ins.reg, x: 240, y: y + 120 });
            const one = add({ id: id("one"), kind: "value", x: 240, y: y + 240, value: intVal(1) });
            const addOp = add({ id: id("add"), kind: "operator", x: 420, y: y + 180, op: "add" });
            const wr = add({ id: id("wr"), kind: "write", name: ins.reg, x: 600, y: y + 180 });
            const jmp = add({ id: id("jmp"), kind: "jump", x: 780, y: y + 180 });
            wire(labId, rd);                  // anchor
            wire(rd, addOp, "A");
            wire(one, addOp, "B");
            wire(addOp, wr);                  // write r := r + 1
            wire(addOp, jmp);                 // activation
            wire(`${ins.next}:lab`, jmp, "A");
            y += 400;
        } else if (ins.op === "decjz") {
            // region: the whole DECJZ primitive in one tick —
            //   branch:  eq(r,0) → jumpif(A: zero-target, B: pos-target)
            //   effect:  write r := (r > 0) ? r−1 : r   (guarded decrement)
            add({ id: labId, kind: "label", name: ins.label, x: 80, y: y + 120 });
            const rd = add({ id: id("rd"), kind: "read", name: ins.reg, x: 240, y: y + 120 });
            const v0 = add({ id: id("v0"), kind: "value", x: 240, y: y + 10, value: intVal(0) });
            const v1 = add({ id: id("v1"), kind: "value", x: 240, y: y + 230, value: intVal(1) });
            const eq = add({ id: id("eq"), kind: "operator", x: 420, y: y + 10, op: "eq" });
            const gt = add({ id: id("gt"), kind: "operator", x: 420, y: y + 120, op: "gt" });
            const sub = add({ id: id("sub"), kind: "operator", x: 420, y: y + 230, op: "sub" });
            const jif = add({ id: id("jif"), kind: "jumpif", x: 620, y: y + 30 });
            const ifx = add({ id: id("if"), kind: "if", x: 620, y: y + 160 });
            const wr = add({ id: id("wr"), kind: "write", name: ins.reg, x: 800, y: y + 160 });
            wire(labId, rd);                  // anchor
            wire(rd, eq, "A");                // zero test
            wire(v0, eq, "B");
            wire(rd, gt, "A");                // decrement guard
            wire(v0, gt, "B");
            wire(rd, sub, "A");               // r − 1
            wire(v1, sub, "B");
            wire(eq, jif);                    // condition → conditional jump
            wire(`${ins.zero}:lab`, jif, "A"); // r = 0 → zero target
            wire(`${ins.pos}:lab`, jif, "B");  // r > 0 → pos target (r already decremented)
            wire(gt, ifx);                    // guard → mux
            wire(sub, ifx, "A");              //   true  (r>0): r−1
            wire(rd, ifx, "B");               //   false (r=0): r unchanged
            wire(ifx, wr);                    // write r
            y += 400;
        } else if (ins.op === "goto") {
            // region: unconditional jump — the label's own value activates it
            add({ id: labId, kind: "label", name: ins.label, x: 80, y: y + 120 });
            const jmp = add({ id: id("jmp"), kind: "jump", x: 320, y: y + 120 });
            wire(labId, jmp);                 // activation: any value
            wire(`${ins.next}:lab`, jmp, "A");
            y += 320;
        } else {
            // halt: display every counter once, then no jump → the program
            // terminates (pc = null, further ticks are no-ops — §12)
            add({ id: labId, kind: "label", name: ins.label, x: 80, y: y + 120 });
            m.regs.forEach((r, i) => {
                const rd = add({ id: id(`rd${r}`), kind: "read", name: r, x: 240, y: y + 120 + i * 130 });
                const disp = add({ id: id(`dp${r}`), kind: "display", name: r, x: 420, y: y + 120 + i * 130 });
                wire(labId, rd);              // anchor every read so all displays fire
                wire(rd, disp);
            });
            y += 160 + m.regs.length * 130;
        }
    }
    return { nodes, conns };
}

// ---------------- demo programs (also the UI demos, demos.ts) ----------------
// Programs 1–4 use exactly the two counters A and B (the Minsky target);
// multiply uses four registers — any k-counter machine compiles to two by
// the standard product-of-primes encoding (Minsky 1967), which we cite
// rather than run: the 2-counter primitives themselves are what the
// universality argument needs, and they are exercised directly below.

// decrement loop: A counts 6 → 0, then halt (DEC + zero check + backward
// self-jump — the whole DECJZ loop in one instruction)
export function countdownProgram(n: number): MinskyProgram {
    return {
        regs: ["A"],
        instrs: [
            { label: "INIT", op: "set", reg: "A", value: n, next: "LOOP" },
            { label: "LOOP", op: "decjz", reg: "A", zero: "DONE", pos: "LOOP" },
            { label: "DONE", op: "halt" },
        ],
    };
}

// increment loop: transfer B into A (B: 5 → 0 while A: 0 → 5)
export function countupProgram(n: number): MinskyProgram {
    return {
        regs: ["A", "B"],
        instrs: [
            { label: "INIT", op: "set", reg: "B", value: n, next: "LOOP" },
            { label: "LOOP", op: "decjz", reg: "B", zero: "DONE", pos: "STEP" },
            { label: "STEP", op: "inc", reg: "A", next: "LOOP" },
            { label: "DONE", op: "halt" },
        ],
    };
}

// doubling: B := 2×A on exactly two counters (A: 6 → 0, B: 0 → 12)
export function doubleProgram(n: number): MinskyProgram {
    return {
        regs: ["A", "B"],
        instrs: [
            { label: "INIT", op: "set", reg: "A", value: n, next: "LOOP" },
            { label: "LOOP", op: "decjz", reg: "A", zero: "DONE", pos: "ADD" },
            { label: "ADD", op: "inc", reg: "B", next: "ADD2" },
            { label: "ADD2", op: "inc", reg: "B", next: "LOOP" },
            { label: "DONE", op: "halt" },
        ],
    };
}

// division with remainder: B := A div 2, A := A mod 2 (repeated pairwise
// subtraction — the core routine of the product-of-primes encoding)
export function halveProgram(n: number): MinskyProgram {
    return {
        regs: ["A", "B"],
        instrs: [
            { label: "INIT", op: "set", reg: "A", value: n, next: "PAIR" },
            { label: "PAIR", op: "decjz", reg: "A", zero: "DONE", pos: "TEST2" }, // A=0 → even
            { label: "TEST2", op: "decjz", reg: "A", zero: "ODD", pos: "BUMP" },  // second A=0 → was 1
            { label: "ODD", op: "inc", reg: "A", next: "DONE" },                  // restore remainder 1
            { label: "BUMP", op: "inc", reg: "B", next: "PAIR" },
            { label: "DONE", op: "halt" },
        ],
    };
}

// multiplication by repeated addition: R := A × B, with A restored from T
export function multiplyProgram(a: number, b: number): MinskyProgram {
    return {
        regs: ["A", "B", "T", "R"],
        instrs: [
            { label: "INIT", op: "set", reg: "A", value: a, next: "SETB" },
            { label: "SETB", op: "set", reg: "B", value: b, next: "OUTER" },
            { label: "OUTER", op: "decjz", reg: "B", zero: "DONE", pos: "COPY" },
            { label: "COPY", op: "decjz", reg: "A", zero: "BACK", pos: "INCR" },
            { label: "INCR", op: "inc", reg: "R", next: "INCT" },
            { label: "INCT", op: "inc", reg: "T", next: "COPY" },
            { label: "BACK", op: "decjz", reg: "T", zero: "OUTER", pos: "RESTORE" },
            { label: "RESTORE", op: "inc", reg: "A", next: "BACK" },
            { label: "DONE", op: "halt" },
        ],
    };
}

export const MINSKY_COUNTDOWN = countdownProgram(6);
export const MINSKY_COUNTUP = countupProgram(5);
export const MINSKY_DOUBLE = doubleProgram(6);
export const MINSKY_HALVE = halveProgram(13);
export const MINSKY_MULTIPLY = multiplyProgram(6, 7);
