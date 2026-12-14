// Canvas rendering isolation tests (P1 of docs/ENGINE-AUDIT.md).
//
// READ-ONLY harness: imports the application modules, does not modify them.
//
//   bun scripts/render-tests.ts
//
// Covers the narrow NodeSvg readouts, animation-frame coalescing and the
// halted-tick guard. The frame scheduler is injected, so the tests are
// deterministic and instant.

import { createElement, isValidElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { EditNode, formatPinList, parsePinList } from "../src/shape-computer/EditNode";
import { NodeSvg, inputReadout, nodeSvgPropsEqual, sameValue, type NodeSvgProps } from "../src/shape-computer/NodeSvg";
import type { ComponentDef } from "../src/shape-computer/graph";
import { LatestFrame, tickHasEvents, type FrameScheduler } from "../src/shape-computer/render";
import { Runtime } from "../src/shape-computer/runtime";
import type { Node, Result, Value } from "../src/shape-computer/types";

let pass = 0, fail = 0;
const failures: string[] = [];
function check(name: string, cond: boolean, detail = "") {
    if (cond) { pass++; console.log(`  PASS  ${name}`); }
    else { fail++; failures.push(name + (detail ? ` — ${detail}` : "")); console.log(`  FAIL  ${name}${detail ? " — " + detail : ""}`); }
}
const iv = (n: number): Value => ({ valueType: "int", value: n });

// ---------- 1. narrow per-node readouts ----------
console.log("\n[1] NodeSvg — memoized and driven by narrow per-node values");
{
    const memoSymbol = (NodeSvg as unknown as { $$typeof: symbol }).$$typeof;
    check("NodeSvg is wrapped in React.memo", memoSymbol === Symbol.for("react.memo"), String(memoSymbol));

    const noop = () => {};
    const renderNode = (n: Node, extra: Partial<NodeSvgProps> = {}) =>
        renderToStaticMarkup(createElement(NodeSvg, {
            n,
            isSel: false,
            isAct: false,
            onStartDrag: noop,
            onStartConn: noop,
            onEdit: noop,
            ...extra,
        } as never));

    const read = renderNode({ id: "r", kind: "read", name: "x", x: 0, y: 0 }, { readValue: iv(7) });
    check("a READ node renders only its read value", read.includes(">7<"), read);
    const readDefault = renderNode({ id: "r", kind: "read", name: "x", x: 0, y: 0 });
    check("an unset READ node keeps the runtime's zero default", readDefault.includes(">0<"), readDefault);

    const input = renderNode({ id: "i", kind: "in", name: "KEY:A", x: 0, y: 0 }, { inputText: "1", inputHot: true });
    check("an IN node renders its narrowed input text", input.includes(">1<"), input);
    const display = renderNode({ id: "d", kind: "display", name: "out", x: 0, y: 0 }, { displayValue: iv(9) });
    check("a DISPLAY node renders its narrowed display value", display.includes(">9<"), display);
    const xy = renderNode({ id: "xy", kind: "xy", x: 0, y: 0 }, { xyValue: { x: 3, y: 4 } });
    check("an XY node renders its narrowed position", xy.includes(">3,4<"), xy);
    const ff = renderNode({ id: "ff", kind: "dff", x: 0, y: 0 }, { ffValue: iv(1) });
    check("a DFF node renders its narrowed stored value", ff.includes(">1<"), ff);

    check("equivalent values compare equal across tick allocations", sameValue(iv(7), iv(7)));
    const compareNode: Node = { id: "cmp", kind: "operator", op: "add", x: 0, y: 0 };
    const base: NodeSvgProps = {
        n: compareNode,
        isSel: false,
        isAct: false,
        pv: iv(3),
        onStartDrag: noop,
        onStartConn: noop,
        onEdit: noop,
    };
    check("an unchanged node's props compare equal", nodeSvgPropsEqual(base, { ...base, pv: iv(3) }));
    check("a changed produced value invalidates the node", !nodeSvgPropsEqual(base, { ...base, pv: iv(4) }));
    check("a changed active state invalidates the node", !nodeSvgPropsEqual(base, { ...base, isAct: true }));
}

// ---------- 2. hardware input resolution ----------
console.log("\n[2] input readouts — only the channel's own state is resolved");
{
    const rt = new Runtime();
    const base = rt.getSnapshot();
    const snap = {
        ...base,
        keys: ["A"],
        mouse: { x: 12, y: 34, over: true, buttons: [0] },
        inputTick: { downs: ["B"], lastKey: "B", clicks: 2 },
        time: { ticks: 7, ms: 120, sec: 0.125, dt: 16 },
    };
    const node = (name: string): Node => ({ id: name, kind: "in", name, x: 0, y: 0 });

    check("KEY reports held state", inputReadout(node("KEY:A"), snap).text === "1" &&
        inputReadout(node("KEY:A"), snap).hot);
    check("KEY reports an unheld key as zero", inputReadout(node("KEY:Z"), snap).text === "0" &&
        !inputReadout(node("KEY:Z"), snap).hot);
    check("KEYEV:LAST reports the last edge key", inputReadout(node("KEYEV:LAST"), snap).text === "B");
    check("KEYEV reports a fired edge", inputReadout(node("KEYEV:B"), snap).text === "1");
    check("MOUSE coordinates are preserved", inputReadout(node("MOUSE:X"), snap).text === "12" &&
        inputReadout(node("MOUSE:Y"), snap).text === "34");
    check("MOUSE buttons and clicks are preserved", inputReadout(node("MOUSE:L"), snap).text === "1" &&
        inputReadout(node("MOUSE:CLK"), snap).text === "2");
    check("TIME channels are preserved", inputReadout(node("TIME:TICKS"), snap).text === "7" &&
        inputReadout(node("TIME:MS"), snap).text === "120" &&
        inputReadout(node("TIME:SEC"), snap).text === "0.13" &&
        inputReadout(node("TIME:DT"), snap).text === "16");

    const unrelated = { ...snap, vars: { changed: iv(99) } };
    check("unrelated snapshot state cannot change an input readout",
        JSON.stringify(inputReadout(node("KEY:A"), snap)) === JSON.stringify(inputReadout(node("KEY:A"), unrelated)));
}

// ---------- 3. animation-frame coalescing ----------
console.log("\n[3] snapshot coalescing — one paint-aligned publication of the newest snapshot");
{
    class FakeFrames implements FrameScheduler {
        private seq = 0;
        private callbacks = new Map<number, () => void>();
        schedule = (fn: () => void): number => {
            const id = ++this.seq;
            this.callbacks.set(id, fn);
            return id;
        };
        cancel = (id: number): void => { this.callbacks.delete(id); };
        get pending(): number { return this.callbacks.size; }
        flush(): void {
            const pending = [...this.callbacks.values()];
            this.callbacks.clear();
            for (const fn of pending) fn();
        }
    }

    const frames = new FakeFrames();
    const published: number[] = [];
    const latest = new LatestFrame<number>((value) => published.push(value), frames);
    latest.schedule(1);
    latest.schedule(2);
    latest.schedule(3);
    check("many snapshots schedule only one animation frame", frames.pending === 1, `${frames.pending}`);
    frames.flush();
    check("the coalescer publishes the newest snapshot once", published.length === 1 && published[0] === 3,
        published.join(","));
    latest.schedule(4);
    frames.flush();
    check("a later snapshot can be published on a later frame", published.length === 2 && published[1] === 4,
        published.join(","));

    const cancelledFrames = new FakeFrames();
    const cancelled: number[] = [];
    const cancelledLatest = new LatestFrame<number>((value) => cancelled.push(value), cancelledFrames);
    cancelledLatest.schedule(9);
    cancelledLatest.cancel();
    cancelledFrames.flush();
    check("cancelling drops a pending snapshot", cancelled.length === 0 && cancelledFrames.pending === 0);
}

// ---------- 4. halted-tick guard ----------
console.log("\n[4] halted ticks — no empty canvas publication");
{
    const empty: Result = { evs: [], outs: [], errs: [], produced: {}, writes: [], stores: [], fsops: [], displays: [], gfx: [], xy: null };
    check("a missing result is a halted tick", !tickHasEvents(null));
    check("an event-less result is a halted tick", !tickHasEvents(empty));
    check("a tick with an event is mirrored", tickHasEvents({ ...empty, evs: [{ type: "node", id: "n1" }] }));
}

// ---------- 5. chip boundary bubbles and pin-default editor ----------
console.log("\n[5] chip boundaries — output bubbles and editable defaults");
{
    const noop = () => {};
    const chipDef: ComponentDef = {
        id: "two_outputs",
        name: "TWO_OUTPUTS",
        nodes: [
            { id: "y1", kind: "pin", dir: "out", name: "Y1", x: 0, y: 0 },
            { id: "y2", kind: "pin", dir: "out", name: "Y2", x: 0, y: 0 },
        ],
        conns: [],
    };
    const chipNode: Node = { id: "inst", kind: "comp", ref: chipDef.id, x: 0, y: 0 };
    const chipMarkup = renderToStaticMarkup(createElement(NodeSvg, {
        n: chipNode,
        isSel: false,
        isAct: false,
        compDef: chipDef,
        compOutputs: [
            { pinId: "y1", value: iv(3) },
            { pinId: "y2", value: iv(4) },
        ],
        onStartDrag: noop,
        onStartConn: noop,
        onEdit: noop,
    } as never));
    check("multi-output chip values render at their matching boundary pins",
        chipMarkup.includes("translate(78,-11)") && chipMarkup.includes("translate(106,11)") &&
        chipMarkup.includes(">3<") && chipMarkup.includes(">4<"), chipMarkup);
    check("every multi-output bubble has a leader back to its output pin",
        chipMarkup.includes("x1=\"54\" y1=\"-11\" x2=\"66\" y2=\"-11\"") &&
        chipMarkup.includes("x1=\"54\" y1=\"11\" x2=\"94\" y2=\"11\""), chipMarkup);

    const singleDef: ComponentDef = {
        id: "one_output",
        name: "ONE_OUTPUT",
        nodes: [{ id: "y", kind: "pin", dir: "out", name: "Y", x: 0, y: 0 }],
        conns: [],
    };
    const singleMarkup = renderToStaticMarkup(createElement(NodeSvg, {
        n: { id: "one", kind: "comp", ref: singleDef.id, x: 0, y: 0 },
        isSel: false,
        isAct: false,
        pv: iv(5),
        compDef: singleDef,
        onStartDrag: noop,
        onStartConn: noop,
        onEdit: noop,
    } as never));
    check("a single-output chip renders its lossless instance alias value",
        singleMarkup.includes(">5<"), singleMarkup);

    const base: NodeSvgProps = {
        n: chipNode,
        isSel: false,
        isAct: false,
        compDef: chipDef,
        compOutputs: [{ pinId: "y1", value: iv(3) }, { pinId: "y2", value: iv(4) }],
        onStartDrag: noop,
        onStartConn: noop,
        onEdit: noop,
    };
    check("equivalent boundary output values do not invalidate a memoized node",
        nodeSvgPropsEqual(base, {
            ...base,
            compOutputs: [{ pinId: "y1", value: iv(3) }, { pinId: "y2", value: iv(4) }],
        }));
    check("a changed boundary output value invalidates the memoized node",
        !nodeSvgPropsEqual(base, {
            ...base,
            compOutputs: [{ pinId: "y1", value: iv(3) }, { pinId: "y2", value: iv(5) }]
        }));

    const textOf = (node: ReactNode): string => {
        if (node === null || node === undefined || typeof node === "boolean") return "";
        if (typeof node === "string" || typeof node === "number") return String(node);
        if (Array.isArray(node)) return node.map(textOf).join("");
        if (isValidElement(node)) {
            return textOf((node.props as { children?: ReactNode }).children);
        }
        return "";
    };
    const findButton = (node: ReactNode, label: string): ReactNode | undefined => {
        if (isValidElement(node)) {
            const props = node.props as { children?: ReactNode };
            if (node.type === "button" && textOf(props.children).trim() === label) return node;
            return findButton(props.children, label);
        }
        if (Array.isArray(node)) {
            for (const child of node) {
                const found = findButton(child, label);
                if (found) return found;
            }
        }
        return undefined;
    };

    const changes: Array<{ id: string; value: Value | undefined }> = [];
    const editProps = {
        editing: { id: "pin", kind: "pin", dir: "in", name: "A", x: 0, y: 0, value: { valueType: "string", value: "hello" } } as Node,
        onClose: noop,
        setName: noop,
        setValue: (id: string, value: Value | undefined) => changes.push({ id, value }),
        setOp: noop,
        setWidth: noop,
        setIndex: noop,
        setDir: noop,
    };
    const editTree = EditNode(editProps);
    const intButton = findButton(editTree, "int");
    check("the pin-default editor exposes typed default controls", !!intButton && !!findButton(editTree, "required"));
    if (isValidElement(intButton)) {
        (intButton.props as { onClick?: () => void }).onClick?.();
        check("switching a nonnumeric string default to int never stores NaN",
            changes.at(-1)?.value?.valueType === "int" && changes.at(-1)?.value?.value === 0,
            JSON.stringify(changes.at(-1)?.value));
    }
    const requiredButton = findButton(editTree, "required");
    if (isValidElement(requiredButton)) {
        (requiredButton.props as { onClick?: () => void }).onClick?.();
        check("the pin-default editor can clear a default back to required",
            changes.at(-1)?.value === undefined,
            JSON.stringify(changes.at(-1)?.value));
    }

    const parsed = parsePinList('1, 1.5, "x", hello');
    check("pin list parsing preserves exact item types and values",
        JSON.stringify(parsed) === JSON.stringify([
            { valueType: "int", value: 1 },
            { valueType: "number", value: 1.5 },
            { valueType: "string", value: "x" },
            { valueType: "string", value: "hello" },
        ]), JSON.stringify(parsed));
    check("pin list formatting round-trips typed items",
        formatPinList(parsed) === '1,1.5,"x","hello"', formatPinList(parsed));
}

console.log(`\nrender tests: ${pass} passed, ${fail} failed`);
if (fail) {
    console.error(failures.map((f) => `  - ${f}`).join("\n"));
    process.exit(1);
}
