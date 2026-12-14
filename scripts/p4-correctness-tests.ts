// P4 correctness regressions: optional chip inputs, boundary output values,
// stale state pruning, duplicate-driver diagnostics, and waiting-error
// identity.
//
//   bun scripts/p4-correctness-tests.ts

import { evaluate } from "../src/shape-computer/evaluator";
import { getCompiled, type ComponentDef } from "../src/shape-computer/graph";
import { Runtime } from "../src/shape-computer/runtime";
import { decode, encode } from "../src/shape-computer/scs";
import type { Connection, Node, Program, Value } from "../src/shape-computer/types";

let pass = 0;
let fail = 0;
const failures: string[] = [];

function check(name: string, cond: boolean, detail = ""): void {
    if (cond) {
        pass++;
        console.log(`  PASS  ${name}`);
    } else {
        fail++;
        failures.push(`${name}${detail ? ` — ${detail}` : ""}`);
        console.log(`  FAIL  ${name}${detail ? ` — ${detail}` : ""}`);
    }
}

const iv = (value: number): Value => ({ valueType: "int", value });
const sv = (value: string): Value => ({ valueType: "string", value });
const lv = (items: Value[]): Value => ({ valueType: "list", items });
const node = (id: string, kind: Node["kind"], extra: Partial<Node> = {}): Node =>
    ({ id, kind, x: 0, y: 0, ...extra });
const value = (id: string, v: number): Node => node(id, "value", { value: iv(v) });
const wire = (id: string, from: string, to: string, extra: Partial<Connection> = {}): Connection =>
    ({ id, from, to, ...extra });

const passthroughChip = (id: string, defaultValue?: Value): ComponentDef => ({
    id,
    name: id.toUpperCase(),
    nodes: [
        node("a", "pin", {
            dir: "in",
            name: "A",
            ...(defaultValue === undefined ? {} : { value: defaultValue }),
        }),
        node("y", "pin", { dir: "out", name: "Y" }),
    ],
    conns: [wire("inside", "a", "y", { port: "in" })],
});

console.log("\n[1] C2 — required and optional chip inputs");
{
    const required = passthroughChip("required_chip");
    const requiredProgram: Program = {
        nodes: [node("inst", "comp", { ref: required.id }), node("p", "print")],
        conns: [wire("out", "inst", "p", { fromPort: "Y" })],
        components: [required],
    };
    const requiredResult = evaluate(requiredProgram);
    check("a required missing input still reports PIN.IN",
        requiredResult.errs.some((e) => e.includes("PIN.IN - waiting for 1 input")),
        requiredResult.errs.join(" | "));
    check("a required missing input is not fabricated as zero",
        requiredResult.outs.length === 0 && requiredResult.produced.inst === undefined,
        JSON.stringify(requiredResult.outs));

    const optional = passthroughChip("optional_chip", iv(7));
    const optionalProgram: Program = {
        nodes: [node("inst", "comp", { ref: optional.id }), node("p", "print")],
        conns: [wire("out", "inst", "p", { fromPort: "Y" })],
        components: [optional],
    };
    const optionalResult = evaluate(optionalProgram);
    check("an unconnected optional input uses its explicit default",
        optionalResult.outs[0]?.value === 7 && optionalResult.errs.length === 0,
        `${JSON.stringify(optionalResult.outs)} ${optionalResult.errs.join(" | ")}`);
    check("compiled metadata records the instance-specific input default",
        getCompiled(optionalProgram).inputDefaults.get("inst§a")?.value === 7,
        JSON.stringify([...getCompiled(optionalProgram).inputDefaults.entries()]));

    const connectedProgram: Program = {
        nodes: [
            value("v", 9),
            node("inst", "comp", { ref: optional.id }),
            node("p", "print"),
        ],
        conns: [
            wire("in", "v", "inst", { port: "A" }),
            wire("out", "inst", "p", { fromPort: "Y" }),
        ],
        components: [optional],
    };
    const connectedResult = evaluate(connectedProgram);
    check("a connected boundary value overrides the optional default",
        connectedResult.outs[0]?.value === 9 && connectedResult.errs.length === 0,
        JSON.stringify(connectedResult.outs));

    const zeroChip = passthroughChip("zero_chip", iv(0));
    const zeroResult = evaluate({
        nodes: [node("inst", "comp", { ref: zeroChip.id }), node("p", "print")],
        conns: [wire("out", "inst", "p", { fromPort: "Y" })],
        components: [zeroChip],
    });
    check("an explicit zero default is a real default, not an absent value",
        zeroResult.outs[0]?.value === 0 && zeroResult.errs.length === 0,
        `${JSON.stringify(zeroResult.outs)} ${zeroResult.errs.join(" | ")}`);

    const stringChip = passthroughChip("string_chip", sv("hello"));
    const stringResult = evaluate({
        nodes: [node("inst", "comp", { ref: stringChip.id }), node("p", "print")],
        conns: [wire("out", "inst", "p", { fromPort: "Y" })],
        components: [stringChip],
    });
    check("a string default keeps its exact type and value",
        stringResult.outs[0]?.valueType === "string" && stringResult.outs[0]?.value === "hello",
        JSON.stringify(stringResult.outs));

    const numberChip = passthroughChip("number_chip", { valueType: "number", value: 1.5 });
    const numberResult = evaluate({
        nodes: [node("inst", "comp", { ref: numberChip.id }), node("p", "print")],
        conns: [wire("out", "inst", "p", { fromPort: "Y" })],
        components: [numberChip],
    });
    check("a number default keeps its exact type and value",
        numberResult.outs[0]?.valueType === "number" && numberResult.outs[0]?.value === 1.5,
        JSON.stringify(numberResult.outs));

    const listChip = passthroughChip("list_chip", lv([iv(1), sv("x")]));
    const listResult = evaluate({
        nodes: [node("inst", "comp", { ref: listChip.id }), node("p", "print")],
        conns: [wire("out", "inst", "p", { fromPort: "Y" })],
        components: [listChip],
    });
    check("a list default keeps its exact typed items",
        JSON.stringify(listResult.outs[0]) === JSON.stringify(lv([iv(1), sv("x")])),
        JSON.stringify(listResult.outs));

    const undrivenProgram: Program = {
        nodes: [
            node("r", "read", { name: "missing" }),
            node("inst", "comp", { ref: optional.id }),
            node("p", "print"),
        ],
        conns: [
            wire("in", "r", "inst", { port: "A" }),
            wire("out", "inst", "p", { fromPort: "Y" }),
        ],
        components: [optional],
    };
    const undrivenResult = evaluate(undrivenProgram);
    check("a connected but undriven optional input does not fall back to its default",
        undrivenResult.errs.some((e) => e.includes("PIN.IN - waiting for 1 input")) &&
        undrivenResult.outs.length === 0,
        `${JSON.stringify(undrivenResult.outs)} ${undrivenResult.errs.join(" | ")}`);

    const strictChip: ComponentDef = {
        id: "strict_default",
        name: "STRICT_DEFAULT",
        nodes: [
            node("a", "pin", { dir: "in", name: "A", value: sv("not-a-bit") }),
            node("g", "gate", { op: "not" }),
            node("y", "pin", { dir: "out", name: "Y" }),
        ],
        conns: [
            wire("ag", "a", "g", { port: "in" }),
            wire("gy", "g", "y", { port: "in" }),
        ],
    };
    const strictResult = evaluate({
        nodes: [node("inst", "comp", { ref: strictChip.id })],
        conns: [],
        components: [strictChip],
    });
    check("an invalid typed default follows normal internal type validation",
        strictResult.errs.some((e) => e.includes("input is not a bit")),
        strictResult.errs.join(" | "));

    const malformedChip = passthroughChip("malformed_default", { valueType: "int" } as Value);
    const malformedResult = evaluate({
        nodes: [node("inst", "comp", { ref: malformedChip.id })],
        conns: [],
        components: [malformedChip],
    });
    check("a malformed declared default is a clear structural error, not a silent default",
        malformedResult.errs.length === 1 &&
        malformedResult.errs[0].includes("CHIP INPUT - invalid default") &&
        malformedResult.outs.length === 0,
        malformedResult.errs.join(" | "));
    const malformedConnected = evaluate({
        nodes: [
            value("v", 9),
            node("inst", "comp", { ref: malformedChip.id }),
            node("p", "print"),
        ],
        conns: [
            wire("in", "v", "inst", { port: "A" }),
            wire("out", "inst", "p", { fromPort: "Y" }),
        ],
        components: [malformedChip],
    });
    check("a connected boundary still wins over an unused malformed default",
        malformedConnected.outs[0]?.value === 9 && malformedConnected.errs.length === 0,
        `${JSON.stringify(malformedConnected.outs)} ${malformedConnected.errs.join(" | ")}`);
}

console.log("\n[2] C2 — nested defaults and multiple instances");
{
    const innerRequired: ComponentDef = {
        id: "inner_required",
        name: "INNER_REQUIRED",
        nodes: [
            node("d", "pin", { dir: "in", name: "D" }),
            node("y", "pin", { dir: "out", name: "Y" }),
        ],
        conns: [wire("dy", "d", "y", { port: "in" })],
    };
    const outerDefault: ComponentDef = {
        id: "outer_default",
        name: "OUTER_DEFAULT",
        nodes: [
            node("mode", "pin", { dir: "in", name: "MODE", value: iv(5) }),
            node("child", "comp", { ref: innerRequired.id }),
            node("y", "pin", { dir: "out", name: "Y" }),
        ],
        conns: [
            wire("mode_child", "mode", "child", { port: "D" }),
            wire("child_y", "child", "y", { port: "in", fromPort: "Y" }),
        ],
    };
    const outerResult = evaluate({
        nodes: [node("outer", "comp", { ref: outerDefault.id }), node("p", "print")],
        conns: [wire("out", "outer", "p", { fromPort: "Y" })],
        components: [innerRequired, outerDefault],
    });
    check("an outer optional default supplies a nested required input",
        outerResult.outs[0]?.value === 5 && outerResult.errs.length === 0,
        `${JSON.stringify(outerResult.outs)} ${outerResult.errs.join(" | ")}`);

    const innerDefault: ComponentDef = {
        id: "inner_default",
        name: "INNER_DEFAULT",
        nodes: [
            node("limit", "pin", { dir: "in", name: "LIMIT", value: iv(2) }),
            node("y", "pin", { dir: "out", name: "Y" }),
        ],
        conns: [wire("ly", "limit", "y", { port: "in" })],
    };
    const outerUnwired: ComponentDef = {
        id: "outer_unwired",
        name: "OUTER_UNWIRED",
        nodes: [
            node("child", "comp", { ref: innerDefault.id }),
            node("y", "pin", { dir: "out", name: "Y" }),
        ],
        conns: [wire("child_y", "child", "y", { port: "in", fromPort: "Y" })],
    };
    const innerResult = evaluate({
        nodes: [node("outer", "comp", { ref: outerUnwired.id }), node("p", "print")],
        conns: [wire("out", "outer", "p", { fromPort: "Y" })],
        components: [innerDefault, outerUnwired],
    });
    check("a nested optional input uses its own default when its parent leaves it unwired",
        innerResult.outs[0]?.value === 2 && innerResult.errs.length === 0,
        `${JSON.stringify(innerResult.outs)} ${innerResult.errs.join(" | ")}`);

    const outerMissing: ComponentDef = {
        id: "outer_missing",
        name: "OUTER_MISSING",
        nodes: [
            node("child", "comp", { ref: innerRequired.id }),
            node("y", "pin", { dir: "out", name: "Y" }),
        ],
        conns: [wire("child_y", "child", "y", { port: "in", fromPort: "Y" })],
    };
    const nestedRequiredResult = evaluate({
        nodes: [node("outer", "comp", { ref: outerMissing.id })],
        conns: [],
        components: [innerRequired, outerMissing],
    });
    check("a nested required input with no substitute still errors",
        nestedRequiredResult.errs.some((e) => e.includes("PIN.IN - waiting for 1 input")),
        nestedRequiredResult.errs.join(" | "));

    const shared = passthroughChip("shared_default", iv(7));
    const instancesResult = evaluate({
        nodes: [
            value("v", 9),
            node("i1", "comp", { ref: shared.id }),
            node("i2", "comp", { ref: shared.id }),
            node("p1", "print"),
            node("p2", "print"),
        ],
        conns: [
            wire("v_i2", "v", "i2", { port: "A" }),
            wire("i1_p1", "i1", "p1", { fromPort: "Y" }),
            wire("i2_p2", "i2", "p2", { fromPort: "Y" }),
        ],
        components: [shared],
    });
    const instanceValues = instancesResult.outs.map((v) => v.value).sort();
    check("connected and unconnected instances keep independent boundary values",
        JSON.stringify(instanceValues) === JSON.stringify([7, 9]) && instancesResult.errs.length === 0,
        `${JSON.stringify(instanceValues)} ${instancesResult.errs.join(" | ")}`);

    const flowChip = passthroughChip("flow_optional", iv(3));
    const flowProgram: Program = {
        nodes: [
            node("start", "label", { name: "START" }),
            value("firstAnchor", 4),
            node("first", "comp", { ref: flowChip.id }),
            node("firstAdd", "operator", { op: "add" }),
            node("firstPrint", "print"),
            value("fire", 1),
            { ...value("target", 0), value: sv("NEXT") },
            node("jumpNode", "jump"),
            node("next", "label", { name: "NEXT" }),
            value("secondAnchor", 5),
            node("second", "comp", { ref: flowChip.id }),
            node("secondAdd", "operator", { op: "add" }),
            node("secondPrint", "print"),
        ],
        conns: [
            wire("start_anchor", "start", "firstAnchor"),
            wire("anchor_add", "firstAnchor", "firstAdd", { port: "A" }),
            wire("first_add", "first", "firstAdd", { port: "B", fromPort: "Y" }),
            wire("add_print", "firstAdd", "firstPrint"),
            wire("fire_jump", "fire", "jumpNode", { port: "in" }),
            wire("target_jump", "target", "jumpNode", { port: "A" }),
            wire("next_anchor", "next", "secondAnchor"),
            wire("second_anchor_add", "secondAnchor", "secondAdd", { port: "A" }),
            wire("second_add", "second", "secondAdd", { port: "B", fromPort: "Y" }),
            wire("second_add_print", "secondAdd", "secondPrint"),
        ],
        components: [flowChip],
    };
    const firstRegion = evaluate(flowProgram);
    check("an optional default is used in the active flow region",
        firstRegion.outs[0]?.value === 7 && firstRegion.errs.length === 0 &&
        firstRegion.produced["first§y"]?.value === 3,
        `${JSON.stringify(firstRegion.outs)} ${firstRegion.errs.join(" | ")}`);
    check("an optional default in an inactive flow region is not evaluated",
        firstRegion.produced["second§a"] === undefined &&
        firstRegion.produced["second§y"] === undefined,
        JSON.stringify(firstRegion.produced));
    const secondRegion = evaluate(flowProgram, new Map(), "NEXT");
    check("the optional default is evaluated when its flow region becomes active",
        secondRegion.outs[0]?.value === 8 && secondRegion.errs.length === 0 &&
        secondRegion.produced["second§y"]?.value === 3,
        `${JSON.stringify(secondRegion.outs)} ${secondRegion.errs.join(" | ")}`);
}

console.log("\n[3] C3 — boundary output values in produced");
{
    const single = passthroughChip("single_output", iv(4));
    const singleProgram: Program = {
        nodes: [node("inst", "comp", { ref: single.id }), node("p", "print")],
        conns: [wire("out", "inst", "p", { fromPort: "Y" })],
        components: [single],
    };
    const singleResult = evaluate(singleProgram);
    check("a single-output chip has a canonical value and an instance alias",
        singleResult.produced["inst§y"]?.value === 4 && singleResult.produced.inst?.value === 4,
        JSON.stringify(singleResult.produced));

    const multi: ComponentDef = {
        id: "multi_output",
        name: "MULTI_OUTPUT",
        nodes: [
            value("three", 3),
            value("four", 4),
            node("sum", "pin", { dir: "out", name: "SUM" }),
            node("carry", "pin", { dir: "out", name: "COUT" }),
        ],
        conns: [
            wire("to_sum", "three", "sum", { port: "in" }),
            wire("to_carry", "four", "carry", { port: "in" }),
        ],
    };
    const multiResult = evaluate({
        nodes: [node("inst", "comp", { ref: multi.id })],
        conns: [],
        components: [multi],
    });
    check("multiple outputs keep distinct canonical boundary values",
        multiResult.produced["inst§sum"]?.value === 3 &&
        multiResult.produced["inst§carry"]?.value === 4,
        JSON.stringify(multiResult.produced));
    check("a multi-output chip gets no lossy bare instance alias",
        multiResult.produced.inst === undefined,
        JSON.stringify(multiResult.produced));

    const inner: ComponentDef = {
        id: "nested_inner",
        name: "NESTED_INNER",
        nodes: [value("seven", 7), node("y", "pin", { dir: "out", name: "Y" })],
        conns: [wire("to_y", "seven", "y", { port: "in" })],
    };
    const outer: ComponentDef = {
        id: "nested_outer",
        name: "NESTED_OUTER",
        nodes: [node("child", "comp", { ref: inner.id }), node("y", "pin", { dir: "out", name: "Y" })],
        conns: [wire("child_y", "child", "y", { port: "in", fromPort: "Y" })],
    };
    const nestedResult = evaluate({
        nodes: [node("outer", "comp", { ref: outer.id }), node("p", "print")],
        conns: [wire("out", "outer", "p", { fromPort: "Y" })],
        components: [inner, outer],
    });
    check("nested child and parent outputs have distinct canonical boundary ids",
        nestedResult.produced["outer§child§y"]?.value === 7 &&
        nestedResult.produced["outer§y"]?.value === 7,
        JSON.stringify(nestedResult.produced));
    check("nested child and parent single outputs get distinct instance aliases",
        nestedResult.produced["outer§child"]?.value === 7 && nestedResult.produced.outer?.value === 7,
        JSON.stringify(nestedResult.produced));

    const shared = passthroughChip("shared_output");
    const instancesResult = evaluate({
        nodes: [
            value("five", 5),
            value("six", 6),
            node("i1", "comp", { ref: shared.id }),
            node("i2", "comp", { ref: shared.id }),
        ],
        conns: [
            wire("v1", "five", "i1", { port: "A" }),
            wire("v2", "six", "i2", { port: "A" }),
        ],
        components: [shared],
    });
    check("multiple instances publish independent boundary values",
        instancesResult.produced.i1?.value === 5 && instancesResult.produced.i2?.value === 6 &&
        instancesResult.produced["i1§y"]?.value === 5 && instancesResult.produced["i2§y"]?.value === 6,
        JSON.stringify(instancesResult.produced));

    const quietResult = evaluate(singleProgram, new Map(), undefined, undefined, { events: "quiet" });
    check("full and quiet evaluation publish the same boundary values",
        JSON.stringify(quietResult.produced) === JSON.stringify(singleResult.produced),
        `${JSON.stringify(quietResult.produced)} vs ${JSON.stringify(singleResult.produced)}`);

    const runtime = new Runtime();
    runtime.load(singleProgram);
    const runtimeResult = runtime.step();
    const produceIds = runtimeResult.evs
        .filter((e) => e.type === "produce")
        .map((e) => e.id);
    check("full runtime events preserve the canonical boundary and instance alias",
        produceIds.includes("inst§y") && produceIds.includes("inst"),
        JSON.stringify(produceIds));
    check("full runtime events still hide unrelated internal chip values",
        !produceIds.includes("inst§a"),
        JSON.stringify(produceIds));
}

console.log("\n[4] C4 — stale DFF/register state is pruned");
{
    const dffProgram: Program = {
        nodes: [
            value("d", 1),
            value("clk", 1),
            node("q", "dff"),
        ],
        conns: [
            wire("wd", "d", "q", { port: "A" }),
            wire("wc", "clk", "q", { port: "B" }),
        ],
    };
    const runtime = new Runtime();
    runtime.load(dffProgram);
    runtime.step();
    check("a captured top-level DFF is initially present", runtime.getSnapshot().ffs.q?.value === 1,
        JSON.stringify(runtime.getSnapshot().ffs));
    runtime.load({ nodes: dffProgram.nodes.filter((n) => n.kind !== "dff"), conns: [] });
    check("deleting a DFF removes its state from the immediate snapshot",
        Object.keys(runtime.getSnapshot().ffs).length === 0,
        JSON.stringify(runtime.getSnapshot().ffs));

    const regProgram: Program = {
        nodes: [
            value("data", 7),
            value("load", 1),
            node("reg", "reg", { width: 8 }),
        ],
        conns: [
            wire("data_reg", "data", "reg", { port: "A", width: 8 }),
            wire("load_reg", "load", "reg", { port: "B" }),
        ],
    };
    const regRuntime = new Runtime();
    regRuntime.load(regProgram);
    regRuntime.step();
    check("a captured register is initially present", regRuntime.getSnapshot().ffs.reg?.value === 7,
        JSON.stringify(regRuntime.getSnapshot().ffs));
    regRuntime.load({ nodes: regProgram.nodes.filter((n) => n.kind !== "reg"), conns: [] });
    check("deleting a register removes its state from the immediate snapshot",
        Object.keys(regRuntime.getSnapshot().ffs).length === 0,
        JSON.stringify(regRuntime.getSnapshot().ffs));

    const stateful: ComponentDef = {
        id: "stateful_chip",
        name: "STATEFUL",
        nodes: [
            node("d", "pin", { dir: "in", name: "D" }),
            node("clk", "pin", { dir: "in", name: "CLK" }),
            node("q", "dff"),
        ],
        conns: [
            wire("wd", "d", "q", { port: "A" }),
            wire("wc", "clk", "q", { port: "B" }),
        ],
    };
    const chipProgram: Program = {
        nodes: [
            value("d", 1),
            value("clk", 1),
            node("inst", "comp", { ref: stateful.id }),
        ],
        conns: [
            wire("wd", "d", "inst", { port: "D" }),
            wire("wc", "clk", "inst", { port: "CLK" }),
        ],
        components: [stateful],
    };
    const nested = new Runtime();
    nested.load(chipProgram);
    nested.step();
    check("nested DFF state uses its expanded id", nested.readFf("inst§q").value === 1,
        JSON.stringify(nested.getSnapshot().ffs));
    nested.load({ ...chipProgram, nodes: [...chipProgram.nodes, value("extra", 0)] });
    check("an unrelated live edit preserves valid nested DFF state",
        nested.readFf("inst§q").value === 1,
        JSON.stringify(nested.getSnapshot().ffs));
    nested.load({
        ...chipProgram,
        nodes: chipProgram.nodes.filter((n) => n.kind !== "comp"),
        conns: chipProgram.conns.filter((c) => c.to !== "inst" && c.from !== "inst"),
    });
    check("removing a chip instance prunes its expanded DFF state",
        Object.keys(nested.getSnapshot().ffs).length === 0,
        JSON.stringify(nested.getSnapshot().ffs));

    const twoInstancesProgram: Program = {
        nodes: [
            value("d1", 1),
            value("d2", 1),
            value("clk", 1),
            node("i1", "comp", { ref: stateful.id }),
            node("i2", "comp", { ref: stateful.id }),
        ],
        conns: [
            wire("d1_i1", "d1", "i1", { port: "D" }),
            wire("d2_i2", "d2", "i2", { port: "D" }),
            wire("clk_i1", "clk", "i1", { port: "CLK" }),
            wire("clk_i2", "clk", "i2", { port: "CLK" }),
        ],
        components: [stateful],
    };
    const twoInstances = new Runtime();
    twoInstances.load(twoInstancesProgram);
    twoInstances.step();
    check("two stateful chip instances keep independent expanded state",
        twoInstances.readFf("i1§q").value === 1 && twoInstances.readFf("i2§q").value === 1,
        JSON.stringify(twoInstances.getSnapshot().ffs));
    twoInstances.load({
        ...twoInstancesProgram,
        nodes: twoInstancesProgram.nodes.filter((n) => n.id !== "i2"),
        conns: twoInstancesProgram.conns.filter((c) => c.to !== "i2" && c.from !== "i2"),
    });
    check("removing one stateful instance preserves the other and prunes only the removed one",
        twoInstances.readFf("i1§q").value === 1 &&
        twoInstances.readFf("i2§q").value === 0 &&
        Object.keys(twoInstances.getSnapshot().ffs).length === 1,
        JSON.stringify(twoInstances.getSnapshot().ffs));

    const statefulB: ComponentDef = {
        ...stateful,
        id: "stateful_b",
        name: "STATEFUL_B",
    };
    const swappedProgram: Program = {
        nodes: [
            value("d", 1),
            value("clk", 1),
            node("inst", "comp", { ref: stateful.id }),
        ],
        conns: [
            wire("d_inst", "d", "inst", { port: "D" }),
            wire("clk_inst", "clk", "inst", { port: "CLK" }),
        ],
        components: [stateful, statefulB],
    };
    const swapped = new Runtime();
    swapped.load(swappedProgram);
    swapped.step();
    check("state is present before the chip definition changes",
        swapped.readFf("inst§q").value === 1,
        JSON.stringify(swapped.getSnapshot().ffs));
    swapped.load({
        ...swappedProgram,
        nodes: swappedProgram.nodes.map((n) => n.id === "inst" ? { ...n, ref: statefulB.id } : n),
    });
    check("swapping a chip definition prunes state owned by the old definition",
        Object.keys(swapped.getSnapshot().ffs).length === 0,
        JSON.stringify(swapped.getSnapshot().ffs));

    const transient = new Runtime();
    transient.load(dffProgram);
    transient.step();
    transient.load({
        nodes: [...dffProgram.nodes, node("broken", "comp", { ref: "missing" })],
        conns: [],
    });
    check("a transient component expansion error does not destroy unrelated valid DFF state",
        transient.readFf("q").value === 1,
        JSON.stringify(transient.getSnapshot().ffs));
}

console.log("\n[5] C5 — duplicate input drivers are deterministic compile errors");
{
    const conflictProgram: Program = {
        nodes: [value("v1", 1), value("v2", 2), node("add", "operator", { op: "add" })],
        conns: [
            wire("c1", "v1", "add", { port: "A" }),
            wire("c2", "v2", "add", { port: "A" }),
        ],
    };
    const conflict = evaluate(conflictProgram);
    check("two drivers on one input port produce a clear MULTIPLE DRIVERS error",
        conflict.errs.length === 1 && conflict.errs[0].includes("MULTIPLE DRIVERS") &&
        conflict.errs[0].includes('input port "A"') && conflict.errs[0].includes('"c1"') &&
        conflict.errs[0].includes('"c2"'),
        conflict.errs.join(" | "));
    check("a compile-time driver conflict aborts before any node produces",
        conflict.outs.length === 0 && Object.keys(conflict.produced).length === 0,
        `${JSON.stringify(conflict.outs)} ${JSON.stringify(conflict.produced)}`);

    const reversed = evaluate({
        ...conflictProgram,
        conns: [...conflictProgram.conns].reverse(),
    });
    check("the duplicate-driver diagnostic is independent of connection order",
        reversed.errs[0] === conflict.errs[0],
        `${reversed.errs[0]} vs ${conflict.errs[0]}`);

    const distinctPorts = evaluate({
        nodes: [value("v1", 1), value("v2", 2), node("add", "operator", { op: "add" }), node("p", "print")],
        conns: [
            wire("ca", "v1", "add", { port: "A" }),
            wire("cb", "v2", "add", { port: "B" }),
            wire("cp", "add", "p", { port: "in" }),
        ],
    });
    check("distinct input ports on one node remain supported",
        distinctPorts.errs.length === 0 && distinctPorts.outs[0]?.value === 3,
        `${JSON.stringify(distinctPorts.outs)} ${distinctPorts.errs.join(" | ")}`);

    const omittedVsExplicit = evaluate({
        nodes: [value("v1", 1), value("v2", 2), node("p", "print")],
        conns: [
            wire("implicit", "v1", "p"),
            wire("explicit", "v2", "p", { port: "in" }),
        ],
    });
    check("omitted and explicit in ports are the same driver endpoint",
        omittedVsExplicit.errs.length === 1 && omittedVsExplicit.errs[0].includes("MULTIPLE DRIVERS"),
        omittedVsExplicit.errs.join(" | "));

    const twoPins: ComponentDef = {
        id: "two_input_chip",
        name: "TWO_INPUTS",
        nodes: [
            node("a", "pin", { dir: "in", name: "A" }),
            node("b", "pin", { dir: "in", name: "B" }),
            node("ya", "pin", { dir: "out", name: "YA" }),
            node("yb", "pin", { dir: "out", name: "YB" }),
        ],
        conns: [
            wire("ay", "a", "ya", { port: "in" }),
            wire("by", "b", "yb", { port: "in" }),
        ],
    };
    const differentChipInputs = evaluate({
        nodes: [
            value("v1", 1),
            value("v2", 2),
            node("inst", "comp", { ref: twoPins.id }),
            node("printA", "print"),
            node("printB", "print"),
        ],
        conns: [
            wire("ca", "v1", "inst", { port: "A" }),
            wire("cb", "v2", "inst", { port: "B" }),
            wire("out_a", "inst", "printA", { fromPort: "YA" }),
            wire("out_b", "inst", "printB", { fromPort: "YB" }),
        ],
        components: [twoPins],
    });
    check("different named chip input pins remain supported and route distinct values",
        differentChipInputs.errs.length === 0 &&
        JSON.stringify(differentChipInputs.outs.map((v) => v.value)) === JSON.stringify([1, 2]),
        `${JSON.stringify(differentChipInputs.outs)} ${differentChipInputs.errs.join(" | ")}`);

    const sameChipInput = evaluate({
        nodes: [value("v1", 1), value("v2", 2), node("inst", "comp", { ref: twoPins.id })],
        conns: [
            wire("ca", "v1", "inst", { port: "A" }),
            wire("cb", "v2", "inst", { port: "A" }),
        ],
        components: [twoPins],
    });
    check("two drivers on one named chip input are rejected",
        sameChipInput.errs.length === 1 && sameChipInput.errs[0].includes("MULTIPLE DRIVERS") &&
        sameChipInput.errs[0].includes('input pin "A"'),
        sameChipInput.errs.join(" | "));

    const brokenDefinition: ComponentDef = {
        id: "broken_definition",
        name: "BROKEN",
        nodes: [value("v1", 1), value("v2", 2), node("add", "operator", { op: "add" })],
        conns: [
            wire("d1", "v1", "add", { port: "A" }),
            wire("d2", "v2", "add", { port: "A" }),
        ],
    };
    const definitionConflict = evaluate({
        nodes: [node("inst", "comp", { ref: brokenDefinition.id })],
        conns: [],
        components: [brokenDefinition],
    });
    check("a duplicate driver inside a component is reported once in definition scope",
        definitionConflict.errs.length === 1 &&
        definitionConflict.errs[0].includes('in component "BROKEN"'),
        definitionConflict.errs.join(" | "));

    const unusedDefinitionConflict = evaluate({
        nodes: [],
        conns: [],
        components: [brokenDefinition],
    });
    check("a duplicate driver in an unused component definition is still rejected",
        unusedDefinitionConflict.errs.length === 1 &&
        unusedDefinitionConflict.errs[0].includes('in component "BROKEN"'),
        unusedDefinitionConflict.errs.join(" | "));

    const quietConflict = evaluate(conflictProgram, new Map(), undefined, undefined, { events: "quiet" });
    check("full and quiet ticks report the same compile-time driver conflict",
        JSON.stringify(quietConflict.errs) === JSON.stringify(conflict.errs),
        `${JSON.stringify(quietConflict.errs)} vs ${JSON.stringify(conflict.errs)}`);
}

console.log("\n[6] C6 — waiting errors are unique per node/error identity");
{
    const distinctNodeProgram: Program = {
        nodes: [
            node("first", "gate", { op: "and" }),
            node("other", "gate", { op: "and" }),
        ],
        conns: [],
    };
    const distinctNodeResult = evaluate(distinctNodeProgram);
    const distinctNodeErrorIds = distinctNodeResult.evs
        .filter((e) => e.type === "err")
        .map((e) => e.id);
    check("different nodes keep their own identical waiting diagnostic",
        distinctNodeErrorIds.includes("first") && distinctNodeErrorIds.includes("other") &&
        distinctNodeResult.errs.length === 2,
        `${JSON.stringify(distinctNodeErrorIds)} ${JSON.stringify(distinctNodeResult.errs)}`);

    // Duplicate node ids are invalid for serialization, but the evaluator's
    // identity contract must still suppress a repeated diagnostic for the
    // SAME node id.
    const duplicateNodeProgram: Program = {
        nodes: [
            node("same", "gate", { op: "and" }),
            node("same", "gate", { op: "and" }),
        ],
        conns: [],
    };
    const duplicateNodeResult = evaluate(duplicateNodeProgram);
    const duplicateNodeErrorIds = duplicateNodeResult.evs
        .filter((e) => e.type === "err")
        .map((e) => e.id);
    check("a repeated waiting error for the same node id is suppressed",
        duplicateNodeErrorIds.filter((id) => id === "same").length === 1 &&
        duplicateNodeResult.errs.length === 1,
        `${JSON.stringify(duplicateNodeErrorIds)} ${JSON.stringify(duplicateNodeResult.errs)}`);

    const required = passthroughChip("required_instances");
    const twoInstances: Program = {
        nodes: [node("i1", "comp", { ref: required.id }), node("i2", "comp", { ref: required.id })],
        conns: [],
        components: [required],
    };
    const instancesResult = evaluate(twoInstances);
    const instanceErrorIds = instancesResult.evs
        .filter((e) => e.type === "err")
        .map((e) => e.id);
    const instanceInputErrors = instancesResult.errs.filter((e) => e.includes("PIN.IN - waiting for 1 input"));
    check("two chip instances keep distinct missing-input diagnostics",
        instanceInputErrors.length === 2 &&
        instanceErrorIds.includes("i1§a") && instanceErrorIds.includes("i2§a"),
        `${JSON.stringify(instanceErrorIds)} ${JSON.stringify(instancesResult.errs)}`);

    const twoBadGates: ComponentDef = {
        id: "two_bad_gates",
        name: "TWO_BAD_GATES",
        nodes: [node("g1", "gate", { op: "and" }), node("g2", "gate", { op: "and" })],
        conns: [],
    };
    const runtime = new Runtime();
    runtime.load({
        nodes: [node("inst", "comp", { ref: twoBadGates.id })],
        conns: [],
        components: [twoBadGates],
    });
    const runtimeResult = runtime.step();
    const runtimeErrors = runtimeResult.evs.filter((e) => e.type === "err");
    check("chip compaction retains distinct internal-node error identities",
        runtimeResult.errs.length === 2 && runtimeErrors.length === 2 &&
        runtimeErrors.every((e) => e.type === "err" && e.id === "inst") &&
        new Set(runtimeErrors.map((e) => e.type === "err" ? e.originId : undefined)).size === 2,
        `${runtimeErrors.length} ${runtimeResult.errs.join(" | ")}`);
}

console.log("\n[7] C2 defaults survive the existing .pol format");
{
    const defaultChip = passthroughChip("saved_default", lv([iv(0), sv("x")]));
    const requiredChip = passthroughChip("saved_required");
    const program: Program = {
        nodes: [node("inst", "comp", { ref: defaultChip.id }), node("p", "print")],
        conns: [wire("out", "inst", "p", { fromPort: "Y" })],
        components: [defaultChip, requiredChip],
    };
    const reopened = decode(encode(program, { title: "P4", desc: "optional input", created: 1 }));
    const reopenedPin = reopened.program.components?.[0]?.nodes.find((n) => n.id === "a");
    const reopenedRequiredPin = reopened.program.components?.[1]?.nodes.find((n) => n.id === "a");
    check("a typed pin default round-trips through .pol bytes",
        JSON.stringify(reopenedPin?.value) === JSON.stringify(lv([iv(0), sv("x")])),
        JSON.stringify(reopenedPin?.value));
    check("a required input pin remains required after a .pol round trip",
        reopenedRequiredPin?.value === undefined,
        JSON.stringify(reopenedRequiredPin?.value));
    check("the reopened program still uses the saved optional default",
        evaluate(reopened.program).outs[0]?.valueType === "list" &&
        evaluate(reopened.program).errs.length === 0,
        JSON.stringify(evaluate(reopened.program).outs));
}

console.log(`\nP4 correctness: ${pass} passed, ${fail} failed`);
if (fail) {
    console.log("failures:");
    for (const failure of failures) console.log(`  - ${failure}`);
    process.exit(1);
}
