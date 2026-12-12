// Reusable components ("chips") — creation and inspection helpers.
//
// A component is a REAL circuit, not a function: `encapsulate` lifts a
// selected sub-circuit (nodes + their internal wires) into a definition,
// gives it boundary legs (pin nodes) for every wire that crossed the
// selection, and leaves a chip instance on the canvas wired exactly
// where the sub-circuit used to be. The definition stays ordinary
// inspectable circuitry — open any instance to see (and edit) the gates.
//
// Semantics live elsewhere: expansion into the executable graph is in
// graph.ts, evaluation in evaluator.ts. This module is pure data surgery
// so it is trivially testable headless (see scripts/component-tests.ts).

import { uid } from "./evaluator";
import type { ComponentDef } from "./graph";
import type { Connection, Node, Program } from "./types";

const CONTROL_KINDS = new Set(["label", "jump", "jumpif"]);

export type EncapsulateError = { error: string };

// Turn the selected nodes (and every wire between them) into a reusable
// component plus one instance of it, replacing the selection on canvas.
// The component keeps exact node ids/positions; external wires become
// boundary legs, so behavior is preserved 1:1.
export function encapsulate(
    p: Program,
    ids: Set<string>,
    name: string,
): { program: Program; def: ComponentDef; instanceId: string } | EncapsulateError {
    const inside = new Set(p.nodes.filter((n) => ids.has(n.id)).map((n) => n.id));
    if (!inside.size) return { error: "no nodes selected" };
    const nodes = p.nodes.filter((n) => inside.has(n.id));
    for (const n of nodes) {
        if (CONTROL_KINDS.has(n.kind))
            return { error: `a chip cannot contain ${n.kind} (control flow is top-level only)` };
        if (n.kind === "pin")
            return { error: "boundary legs belong to chip definitions, not to new selections" };
    }
    // any definition referenced by an instance in the selection becomes
    // part of the new chip — nested chips are legal; self-recursion is not
    const refs = new Set(nodes.filter((n) => n.kind === "comp").map((n) => n.ref ?? ""));
    const defId = uid("chip");
    if (refs.has(defId)) return { error: "recursive component definition" };

    const xs = nodes.map((n) => n.x), ys = nodes.map((n) => n.y);
    const minX = Math.min(...xs), maxX = Math.max(...xs);
    const minY = Math.min(...ys), maxY = Math.max(...ys);
    const cx = (minX + maxX) / 2, cy = (minY + maxY) / 2;

    // wires crossing the boundary → one pin per crossing wire
    const inConns = p.conns.filter((c) => inside.has(c.to) && !inside.has(c.from));
    const outConns = p.conns.filter((c) => inside.has(c.from) && !inside.has(c.to));
    const internal = p.conns.filter((c) => inside.has(c.from) && inside.has(c.to));

    const defNodes: Node[] = nodes.map((n) => ({ ...n }));
    const defConns: Connection[] = internal.map((c) => ({ ...c }));
    const inPins = new Map<string, string>(); // conn id → pin name
    const outPins = new Map<string, string>();
    const usedNames = new Set<string>();
    const fresh = (base: string) => {
        let i = 0, nm = base;
        while (usedNames.has(nm)) nm = `${base}${++i}`;
        usedNames.add(nm);
        return nm;
    };
    inConns.forEach((c, i) => {
        const pinName = fresh(`IN${i + 1}`);
        const pin: Node = {
            id: uid("pin"), kind: "pin", dir: "in", name: pinName,
            x: minX - 70, y: minY + i * 44,
        };
        inPins.set(c.id, pinName);
        defNodes.push(pin);
        // inside the chip the leg drives exactly what the outer wire did
        defConns.push({ id: uid("c"), from: pin.id, to: c.to, port: c.port, width: c.width });
    });
    outConns.forEach((c, i) => {
        const pinName = fresh(`OUT${i + 1}`);
        const pin: Node = {
            id: uid("pin"), kind: "pin", dir: "out", name: pinName,
            x: maxX + 70, y: minY + i * 44,
        };
        outPins.set(c.id, pinName);
        defNodes.push(pin);
        // inside the chip the producer feeds the leg (leg port = "in")
        defConns.push({ id: uid("c"), from: c.from, to: pin.id, port: "in", width: c.width });
    });

    const def: ComponentDef = { id: defId, name: name.trim() || "CHIP", nodes: defNodes, conns: defConns };
    const instance: Node = { id: uid("n"), kind: "comp", ref: defId, x: cx, y: cy };

    const keptNodes = p.nodes.filter((n) => !inside.has(n.id));
    const keptConns = p.conns
        .filter((c) => !(inside.has(c.from) && inside.has(c.to)))
        .filter((c) => !(inside.has(c.to) && !inside.has(c.from)))
        .filter((c) => !(inside.has(c.from) && !inside.has(c.to)));
    const rewired: Connection[] = [
        ...keptConns,
        ...inConns.map((c) => ({ ...c, to: instance.id, port: inPins.get(c.id) })),
        ...outConns.map((c) => ({ ...c, from: instance.id, fromPort: outPins.get(c.id) })),
    ];
    return {
        program: {
            nodes: [...keptNodes, instance],
            conns: rewired,
            components: [...(p.components ?? []), def],
        },
        def,
        instanceId: instance.id,
    };
}

// The chip's boundary legs, in definition order: input pins on the left
// edge of the symbol, outputs on the right (instance geometry mirrors this).
export function pinsOf(def: ComponentDef | undefined): { ins: Node[]; outs: Node[] } {
    const ins: Node[] = [], outs: Node[] = [];
    for (const n of def?.nodes ?? []) {
        if (n.kind !== "pin") continue;
        (n.dir === "out" ? outs : ins).push(n);
    }
    return { ins, outs };
}

// Find the definition an instance references (undefined for dangling refs).
export function defOf(p: Program, instance: Node): ComponentDef | undefined {
    return (p.components ?? []).find((d) => d.id === instance.ref);
}

// Every definition referenced from inside `def` — used to block recursive
// edits (a chip must never contain itself, directly or transitively).
export function defRefs(p: Program, def: ComponentDef): Set<string> {
    const seen = new Set<string>();
    const visit = (d: ComponentDef) => {
        for (const n of d.nodes) {
            if (n.kind !== "comp" || !n.ref) continue;
            if (seen.has(n.ref)) continue;
            seen.add(n.ref);
            const next = (p.components ?? []).find((x) => x.id === n.ref);
            if (next) visit(next);
        }
    };
    visit(def);
    return seen;
}
