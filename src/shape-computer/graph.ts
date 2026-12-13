// The compiled graph — one immutable analysis of a Program, cached by
// object identity.
//
// The evaluator used to re-derive the same structural facts on every
// tick: hasCycle() rebuilt a `conns.filter()` adjacency per node,
// activeSet() re-scanned the whole connection array in a loop until a
// backward-dependency fixpoint, and the BFS resolved fan-out with
// `conns.filter(c => c.from === id)` per dequeued node — O(N·C) per tick
// on large graphs. This module computes all of it ONCE per program
// version:
//
//   nodeById   id → Node
//   outOf      id → outgoing connections (array order preserved — it is
//              semantic: BFS delivery and event order follow it)
//   inTo       id → incoming connections
//   cycle      first node on a wire cycle, or null
//   sources    flat value/read/in/label/dff/reg seed metadata
//   injections flat read/in targets for Runtime state injection
//   labels     top-level label metadata and name lookup
//   active(e)  the label-e region (ids, ordered nodes, ordered sources)
//
// Caching contract: a WeakMap keyed on the Program OBJECT. Programs are
// treated as immutable — the editor replaces the object on every edit and
// the Runtime keeps one instance between edits, so a live edit can never
// execute a stale graph (a new object compiles fresh). NO execution
// state or values live here: only structure.
//
// Component instances (kind "comp") are expanded here too: the flat
// program is what the evaluator sees. Inner ids are prefixed
// `${instanceId}§${innerId}` so the editor can map events back to the
// owning instance. Boundary `pin` nodes SURVIVE expansion as ordinary
// pass-through nodes (a chip's legs are physical elements: an input leg
// forwards the value it receives inward, an output leg forwards outward)
// — expansion stays a simple recursive rewrite, works for arbitrarily
// nested chips, and keeps every internal wire inspectable. Expansion is
// cycle-checked (a chip containing itself, directly or transitively, is
// an error, never infinite recursion) and depth-limited.

import type { Connection, Node, Program } from "./types";

// ---- component definitions (stored on the Program) ----

// A reusable chip: the encapsulated sub-circuit. Its boundary legs are
// `pin` nodes INSIDE def.nodes (dir in/out, name = pin name) — real
// circuit elements, visible and inspectable when the chip is opened.
export type ComponentDef = {
    id: string;      // stable; instances reference this
    name: string;    // display name (the chip label)
    nodes: Node[];   // includes the boundary `pin` nodes
    conns: Connection[];
};

// ---- expansion (components → flat graph) ----

export type ExpandError = { msg: string; id?: string };

const MAX_EXPAND_DEPTH = 32;
// control flow is top-level only (§12): labels name regions of THE
// program; two instances of one chip could not share a label namespace
const CONTROL_KINDS = new Set(["label", "jump", "jumpif"]);

const isLegIn = (n: Node) => n.kind === "pin" && n.dir === "in";
const isLegOut = (n: Node) => n.kind === "pin" && n.dir === "out";

// pin lookup per definition (legs are top-level nodes of the def)
function pinIndex(def: ComponentDef): { ins: Map<string, Node>; outs: Map<string, Node> } {
    const ins = new Map<string, Node>(), outs = new Map<string, Node>();
    for (const n of def.nodes) {
        if (n.kind !== "pin") continue;
        (n.dir === "out" ? outs : ins).set(n.name ?? "", n);
    }
    return { ins, outs };
}

type ExpAcc = { nodes: Node[]; conns: Connection[] };

// Recursively expand a node/conn list into `acc`, inlining every comp
// instance. `prefix` namespaces the ids of THIS level's nodes; an
// instance nests its contents under `${prefix}${instanceId}§`.
function expandInto(
    nodes: Node[], conns: Connection[], defs: Map<string, ComponentDef>,
    prefix: string, seen: Set<string>, depth: number, acc: ExpAcc,
): ExpandError | null {
    if (depth > MAX_EXPAND_DEPTH)
        return { msg: `ERROR: COMPONENT - nested deeper than ${MAX_EXPAND_DEPTH} levels` };

    const compNodes = new Map<string, Node>();
    for (const n of nodes) {
        if (n.kind !== "comp") continue;
        compNodes.set(n.id, n);
        const def = defs.get(n.ref ?? "");
        if (!def) return { msg: `ERROR: COMPONENT - unknown component "${n.ref ?? "?"}"`, id: `${prefix}${n.id}` };
        if (seen.has(def.id))
            return { msg: `ERROR: COMPONENT - recursive definition "${def.name}"`, id: `${prefix}${n.id}` };
        seen.add(def.id);
        const e = expandInto(def.nodes, def.conns, defs, `${prefix}${n.id}§`, seen, depth + 1, acc);
        seen.delete(def.id);
        if (e) return e;
    }
    for (const n of nodes) {
        if (n.kind === "comp") continue; // replaced by its contents
        if (CONTROL_KINDS.has(n.kind) && prefix !== "")
            return {
                msg: `ERROR: COMPONENT - "${n.kind}" inside a component (control flow is top-level only)`,
                id: `${prefix}${n.id}`,
            };
        acc.nodes.push(prefix === "" ? n : { ...n, id: `${prefix}${n.id}` });
    }

    // wires. Instance boundary wires are redirected to the expanded pin
    // legs (pass-through nodes); every other wire is kept as-is, with
    // this level's prefix applied to both endpoints (and the id, so two
    // instances of one chip never share event ids).
    const remap = (c: Connection): Connection =>
        prefix === "" ? c : { ...c, from: `${prefix}${c.from}`, to: `${prefix}${c.to}`, id: `${prefix}${c.id}` };
    if (compNodes.size === 0) { for (const c of conns) acc.conns.push(remap(c)); return null; }
    const pins = new Map<string, ReturnType<typeof pinIndex>>();
    for (const n of compNodes.values()) {
        pins.set(n.id, pinIndex(defs.get(n.ref ?? "")!));
    }
    for (const c of conns) {
        const toInst = compNodes.get(c.to);
        const fromInst = compNodes.get(c.from);
        if (!toInst && !fromInst) { acc.conns.push(remap(c)); continue; }
        if (toInst && fromInst) {
            // instance-to-instance wire: output leg to input leg, direct
            const oPin = pins.get(fromInst.id)!.outs.get(c.fromPort ?? "");
            const iPins = pins.get(toInst.id)!.ins.get(c.port ?? "");
            if (!oPin || !iPins) {
                const def = defs.get((oPin ? toInst : fromInst).ref ?? "")!;
                return oPin
                    ? { msg: `ERROR: COMPONENT - "${def.name}" has no input pin "${c.port ?? "?"}"`, id: `${prefix}${toInst.id}` }
                    : { msg: `ERROR: COMPONENT - "${def.name}" has no output pin "${c.fromPort ?? "?"}"`, id: `${prefix}${fromInst.id}` };
            }
            acc.conns.push({
                ...c, port: "in", fromPort: undefined, // the leg is a plain single-output node now
                from: `${prefix}${fromInst.id}§${oPin.id}`,
                to: `${prefix}${toInst.id}§${iPins.id}`,
                id: `${prefix}${c.id}§io`,
            });
            continue;
        }
        if (toInst) {
            const leg = pins.get(toInst.id)!.ins.get(c.port ?? "");
            if (!leg) {
                const def = defs.get(toInst.ref ?? "")!;
                return { msg: `ERROR: COMPONENT - "${def.name}" has no input pin "${c.port ?? "?"}"`, id: `${prefix}${toInst.id}` };
            }
            acc.conns.push({ ...c, from: `${prefix}${c.from}`, to: `${prefix}${toInst.id}§${leg.id}`, port: "in", id: `${prefix}${c.id}§in` });
            continue;
        }
        // fromInst only
        const leg = pins.get(fromInst!.id)!.outs.get(c.fromPort ?? "");
        if (!leg) {
            const def = defs.get(fromInst!.ref ?? "")!;
            return { msg: `ERROR: COMPONENT - "${def.name}" has no output pin "${c.fromPort ?? "?"}"`, id: `${prefix}${fromInst!.id}` };
        }
        acc.conns.push({ ...c, from: `${prefix}${fromInst!.id}§${leg.id}`, to: `${prefix}${c.to}`, fromPort: undefined, id: `${prefix}${c.id}§out` });
    }
    return null;
}

export type Expanded = {
    program: Program;           // flat: no comp instances remain
    error: ExpandError | null;  // first structural problem, if any
};

export function expandProgram(p: Program): Expanded {
    const hasComp = p.nodes.some((n) => n.kind === "comp");
    if (!hasComp) return { program: p, error: null };
    const defs = new Map<string, ComponentDef>();
    for (const d of p.components ?? []) defs.set(d.id, d);
    const acc: ExpAcc = { nodes: [], conns: [] };
    const error = expandInto(p.nodes, p.conns, defs, "", new Set(), 0, acc);
    if (error) return { program: { nodes: [], conns: [] }, error };
    return { program: { nodes: acc.nodes, conns: acc.conns }, error: null };
}

// ---- the compiled graph ----

export type CompiledSource = {
    id: string;
    kind: "value" | "read" | "in" | "label" | "dff" | "reg";
    name?: string;
    node: Node;
};

export type InjectionTarget = {
    id: string;               // expanded flat node id
    kind: "read" | "in";
    name: string;             // resolved runtime channel/variable name
};

export type CompiledRegion = {
    ids: Set<string>;         // every node in the active region
    nodes: Node[];            // active nodes in flat-program order
    sources: CompiledSource[];// seed sources for this region
};

export type CompiledGraph = {
    source: Program;          // the program object it was compiled from
    flat: Program;            // component-expanded (=== source when no instances)
    expandError: ExpandError | null;
    nodes: Node[];            // of flat
    conns: Connection[];      // of flat
    nodeById: Map<string, Node>;
    outOf: Map<string, Connection[]>;
    inTo: Map<string, Connection[]>;
    cycle: string | null;     // first node found on a wire cycle (null = acyclic)
    sources: CompiledSource[];// value/read/in/label/dff/reg seed metadata
    injections: InjectionTarget[]; // flat read/in nodes resolved by Runtime
    labels: Node[];           // top-level control-flow labels
    labelByName: Map<string, Node>;
    duplicateLabel: { name: string; id: string } | null;
    hasFlow: boolean;
    hasChips: boolean;
    active(e: string): CompiledRegion; // cached region analysis per entry label
};

// The forward region walk skips jump TARGET wires (they only NAME a
// destination); the backward feeder pass uses every edge. Mirrors the
// original evaluator semantics exactly (§12).
function isTargetWire(c: Connection, t: Node | undefined): boolean {
    return !!t && ((t.kind === "jump" && c.port === "A") ||
        (t.kind === "jumpif" && (c.port === "A" || c.port === "B")));
}

// A state boundary: the data input of a flip-flop/register. Wires INTO
// these ports never form same-tick loops — the part's Q output reads the
// TICK-START state and the capture commits at the tick boundary, so the
// canonical clocked feedback (Q → logic → D) is legal circuitry, exactly
// like a real register. Combinational cycles that avoid a state boundary
// (gate → gate → gate) remain circular-dependency errors.
function isStateBoundary(c: Connection, t: Node | undefined): boolean {
    return !!t && (t.kind === "dff" || t.kind === "reg") && c.port === "A";
}

// Cycle detection with the ORIGINAL recursive DFS order (nodes in array
// order, children in connection order), emulated with an explicit frame
// stack so a 10k-node chain cannot overflow the call stack.
function findCycle(g: { nodes: Node[]; outOf: Map<string, Connection[]>; nodeById: Map<string, Node> }): string | null {
    const color = new Map<string, number>(); // 1 = gray (in progress), 2 = black (done); absent = white
    for (const n of g.nodes) {
        if (color.get(n.id)) continue;
        color.set(n.id, 1);
        const frames: Array<{ id: string; i: number; list: Connection[] }> = [
            { id: n.id, i: 0, list: g.outOf.get(n.id) ?? [] },
        ];
        while (frames.length) {
            const fr = frames[frames.length - 1];
            if (fr.i >= fr.list.length) { color.set(fr.id, 2); frames.pop(); continue; }
            const c = fr.list[fr.i++];
            const to = c.to;
            // state boundaries break the combinational walk (see above)
            if (isStateBoundary(c, g.nodeById.get(to))) continue;
            const col = color.get(to) ?? 0;
            if (col === 1) return to;
            if (col === 0) {
                color.set(to, 1);
                frames.push({ id: to, i: 0, list: g.outOf.get(to) ?? [] });
            }
        }
    }
    return null;
}

// Region of one entry label: forward DFS from the label (skipping target
// wires), then ONE reverse BFS over incoming edges to pull feeders —
// replaces the original rescan-until-fixpoint loop with two linear walks.
function computeActive(
    ix: { nodeById: Map<string, Node>; outOf: Map<string, Connection[]>; inTo: Map<string, Connection[]> },
    entry: string,
): Set<string> {
    const act = new Set<string>([entry]);
    const stack = [entry];
    while (stack.length) {
        const id = stack.pop()!;
        for (const c of ix.outOf.get(id) ?? []) {
            if (act.has(c.to)) continue;
            if (isTargetWire(c, ix.nodeById.get(c.to))) continue;
            act.add(c.to);
            stack.push(c.to);
        }
    }
    // backward fixpoint as reverse reachability: any node with a wire
    // into the active set is active (its value must be produced), but
    // activation never spreads onward from a pulled feeder
    const q: string[] = [...act];
    for (let head = 0; head < q.length; head++) {
        for (const c of ix.inTo.get(q[head]) ?? []) {
            if (!act.has(c.from)) { act.add(c.from); q.push(c.from); }
        }
    }
    return act;
}

export function compileGraph(p: Program): CompiledGraph {
    const { program: flat, error } = expandProgram(p);
    const nodeById = new Map<string, Node>();
    for (const n of flat.nodes) nodeById.set(n.id, n); // duplicates: last wins (encode refuses them)
    const outOf = new Map<string, Connection[]>();
    const inTo = new Map<string, Connection[]>();
    for (const c of flat.conns) {
        (outOf.get(c.from) ?? outOf.set(c.from, []).get(c.from)!).push(c);
        (inTo.get(c.to) ?? inTo.set(c.to, []).get(c.to)!).push(c);
    }

    const sources: CompiledSource[] = [];
    const injections: InjectionTarget[] = [];
    const labels: Node[] = [];
    const labelByName = new Map<string, Node>();
    let duplicateLabel: { name: string; id: string } | null = null;
    for (const n of flat.nodes) {
        if (n.kind === "value" || n.kind === "read" || n.kind === "in" ||
            n.kind === "label" || n.kind === "dff" || n.kind === "reg") {
            sources.push({ id: n.id, kind: n.kind, name: n.name, node: n });
        }
        if (n.kind === "read") {
            injections.push({ id: n.id, kind: "read", name: n.name ?? "_" });
        } else if (n.kind === "in") {
            injections.push({ id: n.id, kind: "in", name: n.name ?? "" });
        }
    }
    // Control flow is top-level only. Keep label metadata on the source
    // program even when component expansion failed, so Runtime's hasFlow
    // decision keeps its pre-P3 semantics for invalid chip definitions.
    for (const n of p.nodes) {
        if (n.kind !== "label") continue;
        labels.push(n);
        const name = n.name ?? "";
        if (labelByName.has(name)) {
            if (!duplicateLabel) duplicateLabel = { name, id: n.id };
        } else {
            labelByName.set(name, n);
        }
    }

    const g: CompiledGraph = {
        source: p,
        flat,
        expandError: error,
        nodes: flat.nodes,
        conns: flat.conns,
        nodeById,
        outOf,
        inTo,
        cycle: null,
        sources,
        injections,
        labels,
        labelByName,
        duplicateLabel,
        hasFlow: labels.length > 0,
        hasChips: p.nodes.some((n) => n.kind === "comp"),
        active: () => ({ ids: new Set<string>(), nodes: [], sources: [] }),
    };
    g.cycle = findCycle(g);
    const cache = new Map<string, CompiledRegion>();
    g.active = (entry: string) => {
        let region = cache.get(entry);
        if (!region) {
            const ids = computeActive({ nodeById, outOf, inTo }, entry);
            // Preserve flat-program order for both lists: event/error order
            // must not change when a flow program executes a small region.
            const nodes = flat.nodes.filter((n) => ids.has(n.id));
            const regionSources = sources.filter((s) => s.kind === "label" || ids.has(s.id));
            region = { ids, nodes, sources: regionSources };
            cache.set(entry, region);
        }
        return region;
    };
    return g;
}

const compiledCache = new WeakMap<Program, CompiledGraph>();

// Compile (or fetch from cache) the graph of a program. Safe against
// live edits: the cache key is the Program object itself, and the editor
// replaces that object on every change.
export function getCompiled(p: Program): CompiledGraph {
    let g = compiledCache.get(p);
    if (!g) { g = compileGraph(p); compiledCache.set(p, g); }
    return g;
}
