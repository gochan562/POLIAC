// example Programs (boring as fk)
// 1. add, 2. multiply, 3.combination,4. string, 5. lsit,
import type { Program } from "./types";
import type { AppCategory } from "./apps";
import {
    compileMinsky, MINSKY_COUNTDOWN, MINSKY_COUNTUP, MINSKY_DOUBLE, MINSKY_HALVE, MINSKY_MULTIPLY,
} from "./minsky";
import { PONG_PROGRAM } from "./pong";
import { BANK4, RIPPLE8 } from "./hardware-demos";

// Each demo is a library application (§21): cat/desc feed the manifest
// (public/pol/manifest.json, built by scripts/build-scs.ts) and the .pol
// file's metadata. Programs themselves are untouched.
export type Demo = { id: string; name: string; cat: AppCategory; desc: string; program: Program };

export const DEMOS: Demo[] = [
    {
        id: "add", name: "1+1", cat: "getting-started", desc: "two int constants flow into ADD and print — the smallest program", program: {
            nodes: [
                { id:"a", kind: "value", x:100, y:160,value:{valueType: "int", value:1}},
                { id:"b", kind :"value", x:100, y: 280, value:{valueType:"int", value:1}},
                { id:"p", kind: "operator", x:280, y:220, op: "add"},
                {id : "o", kind: "print", x:460, y:220},
            ],

            conns:[
                {id: "c1", from: "a", to: "p", port:"A"},
                {id: "c2", from :"b", to:"p", port:"B"},
                {id: "c3", from: "p", to: "o"},
            ],
        },
    },
    {
        id: "mul", name: "2x3", cat: "getting-started", desc: "2 × 3 through MUL: constants on A and B, one output", program: {
            nodes:[
                {id: "a", kind: "value", x:100,y:160,value:{valueType:"int", value: 2}},
                { id: "b", kind: "value", x: 100, y: 280, value: { valueType: "int", value: 3 } },
                {id: "p", kind: "operator", x:280, y:220, op: "multiply"},
                {id: "o", kind:"print", x:460, y:220},
            ],
            conns: [
                { id: "c1", from: "a", to: "p", port: "A" },
                { id: "c2", from: "b", to: "p", port: "B"},
                { id:"c3", from: "p", to:"o"},
            ],
        },
    },
    {
        id: "comp", name: "2x(3+4)", cat: "getting-started", desc: "operators compose: (3+4) × 2 — an output flows into the next input", program: {
            nodes: [
                { id: "a3", kind: "value", x: 80, y: 120, value:{valueType: "int", value: 3}},
                {id: "a4", kind: "value", x: 80, y: 280, value: { valueType: "int", value: 4 } },
                { id: "add", kind:"operator", x: 260, y: 200,  op: "add"},
                { id: "m2", kind: "value", x: 260, y: 360, value: { valueType: "int", value: 2 } },
                { id: "mul", kind: "operator", x: 460, y: 280, op: "multiply" },
                { id: "o", kind:"print", x:640,y:280},
            ],
            conns:[
                { id: "c1", from: "a3", to: "add", port: "A" },
                { id: "c2", from: "a4", to: "add", port: "B" },
                { id:"c3", from: "add", to: "mul", port:"A"},
                { id: "c4", from: "m2", to: "mul", port: "B"},
                {id: "c5", from: "mul", to: "o"},

            ],
        },
    },
    {
        id: "str", name: "string", cat: "getting-started", desc: "a string constant prints to the console", program: {
            nodes: [
                { id: "s", kind: "value", x: 160, y:220, value: { valueType: "string", value: "HELLO" } },
                { id:"o", kind:"print", x: 420,y: 220 },
            ],
            conns:[{id: "c1", from: "s", to: "o"}],
        },
    },
    {
        // list constants are just values (§20): a value node of list type
        id: "list", name: "list", cat: "getting-started", desc: "a list constant [1, 2, 3] prints — lists are values, not node kinds", program: {
            nodes:[
                { id: "l", kind: "value", x: 160, y: 220, value: { valueType: "list", items: [
                    { valueType: "int", value: 1},
                    { valueType: "int", value: 2},
                    { valueType: "int", value: 3},
            ]}},
                {id: "o", kind:"print", x: 460, y:220},
            ],
            conns: [{id: "c1", from:"l",to:"o"}],
        },
    },

    //new ones!!! (same, boring but bettter)
    // simple conter/ key detect / bounce / move
    {
        id: "counter", name: "counter", cat: "getting-started", desc: "x := x + 1 every tick: read, add, write — state over time", program: {
            nodes: [
                {id: "rx", kind: "read", name: "x", x:100, y:200},
                {id: "one", kind : "value", x: 100, y: 320, value: {valueType:"int", value:1}},
                {id: "add", kind: "operator", x:280,y:260, op:"add"},
                {id: "wx", kind: "write", name:"x", x:460, y:260},
                {id: "rx2", kind: "read", name:"x", x:100, y:420},
                {id: "dx", kind: "display", name: "x", x:280, y:420},

            ],
            conns: [
                {id: "c1", from: "rx", to: "add", port:"A"},
                {id: "c2", from:"one", to:"add", port:"B"},
                {id: "c3", from: "add", to: "wx"},
                {id: "c4", from: "rx2", to: "dx"},
            ],
        },
    },

    {
        id: "keymove", name: "keymove", cat: "games", desc: "x advances while KEY:RIGHT is held — input hardware → state → display", program:{
            nodes:[
                {id: "rx", kind: "read", name: "x", x:100, y:200},
                {id: "kr", kind: "in", name: "KEY:RIGHT", x:100, y:320},
                {id: "add", kind: "operator", x:280, y:260, op:"add"},
                {id: "kl", kind: "in", name:"KEY:LEFT", x:280, y:380},
                { id: "neg", kind: "value", x:280, y:460, value: {valueType: "int", value: -1}},
                {id: "mlt", kind: "operator", x:460, y:420, op:"multiply"},
                {id:"add2", kind: "operator", x:640, y:320, op: "add"},
                { id: "wx", kind: "write", name: "x", x:820, y:320},
                {id: "rx2",  kind: "read",name: "x", x: 640, y: 200 },
                { id: "dx", kind: "display", name: "x", x:820, y:200}, // btw display is NOT output. output uses print.

            ],
            conns: [
                {id: "c1", from: "rx", to: "add", port: "A"},
                {id: "c2", from: "kr", to : "add", port: "B"},
                {id: "c3", from: "kl", to:"mlt", port:"A"},
                {id: "c4", from: "neg", to: "mlt", port:"B"},
                {id: "c5", from: "add", to: "add2", port: "A"},
                {id: "c6", from: "mlt", to: "add2", port: "B"},
                {id: "c7", from: "add2", to: "wx"},
                {id: "c8", from: "rx2", to: "dx"},
            ]
        },
    },
    {

        id: "bounce", name: "bounce", cat: "getting-started", desc: "a counter that climbs to 5 then folds back to 0", program: {
            nodes: [
                { id: "rx", kind: "read", name: "x", x:80, y:200},
                {id: "lim", kind: "value", x:80, y:320, value: {valueType: "int", value:5}},
                {id: "cmp", kind: "operator", x:260, y:260, op: "gt"},
                {id: "zero", kind: "value", x:260, y:120, value: {valueType: "int", value: 0}},
                {id: "one", kind: "value", x:80, y:420, value: {valueType: "int", value:1}},
                {id: "inc", kind: "operator", x:260, y:420, op: "add"},
                {id: "ifx", kind: "if", x:460, y:260},
                {id: "wx", kind: "write", name: "x", x:640, y:260},
                {id: "rx2", kind: "read", name: "x", x:640, y:140},
                {id: "dx", kind: "display", name: "x", x:820, y:140},

            ],

            conns:[
                {id: "c1", from: "rx", to: "cmp", port: "A"},
                {id: "c2", from: "lim", to: "cmp", port: "B"},
                {id: "c3", from: "rx", to :"inc", port:"A"},
                {id: "c4", from: "one", to: "inc", port: "B"},
                {id: "c5", from: "cmp" ,to: "ifx"},
                {id: "c6", from: "zero", to: "ifx", port: "A"},
                {id: "c7", from: "inc", to: "ifx", port: "B"},
                {id: "c8", from: "ifx", to: "wx"},
                {id: "c9", from: "rx2", to: "dx"},
            ],
        },
    },
    //memory!! (addressable cells - load reads mem[addr], store writes mem[addr])
    //tick semantics same as read/write: loads see the tick-start memory,
    //stores commit after the tick, so the display lags one tick.
    {
        id: "ram", name: "ram", cat: "getting-started", desc: "memory cells: load → +1 → store, and a string parked at cell 3", program: {
            nodes: [
                // mem[0] as a counter: load -> +1 -> store
                {id: "a0", kind: "value", x: 60, y: 200, value: {valueType: "int", value: 0}},
                {id: "l0", kind: "load", x: 250, y: 200},
                {id: "one", kind: "value", x: 60, y: 340, value: {valueType: "int", value: 1}},
                {id: "inc", kind: "operator", x: 250, y: 340, op: "add"},
                {id: "st0", kind: "store", x: 450, y: 270},
                {id: "dm", kind: "display", name: "m0", x: 450, y: 120},
                // any value type stores: a string at address 3
                {id: "a3", kind: "value", x: 60, y: 500, value: {valueType: "int", value: 3}},
                {id: "msg", kind: "value", x: 60, y: 620, value: {valueType: "string", value: "RAM"}},
                {id: "st3", kind: "store", x: 250, y: 620},
            ],
            conns: [
                {id: "c1", from: "a0", to: "l0", port: "A"},
                {id: "c2", from: "l0", to: "inc", port: "A"},
                {id: "c3", from: "one", to: "inc", port: "B"},
                {id: "c4", from: "a0", to: "st0", port: "A"},
                {id: "c5", from: "inc", to: "st0", port: "B"},
                {id: "c6", from: "l0", to: "dm"},
                {id: "c7", from: "a3", to: "st3", port: "A"},
                {id: "c8", from: "msg", to: "st3", port: "B"},
            ],
        },
    },

    // "array" (§20): a data structure + algorithm — sum an array in memory
    // with COMPUTED addresses. INIT fills cells 0..4; LOOP tests i < 5 and
    // branches; BODY loads cell[i] (the load's address is a live value),
    // accumulates, increments i and jumps back; DONE displays sum = 150
    // and halts. The whole thing is the classic load/store array walk in
    // four regions — the shape of every pointer-chasing algorithm.
    {
        id: "array", name: "array", cat: "simulations", desc: "an array walk: INIT fills cells 0..4, the PC loops until sum = 150, via computed addresses", program: {
            nodes: [
                // region INIT: fill mem[0..4] = 10, 20, 30, 40, 50
                { id: "lini", kind: "label", name: "INIT", x: 60, y: 120 },
                { id: "a0", kind: "value", x: 220, y: 60,  value: { valueType: "int", value: 0 } },
                { id: "a1", kind: "value", x: 220, y: 180, value: { valueType: "int", value: 1 } },
                { id: "a2", kind: "value", x: 220, y: 300, value: { valueType: "int", value: 2 } },
                { id: "a3", kind: "value", x: 220, y: 420, value: { valueType: "int", value: 3 } },
                { id: "a4", kind: "value", x: 220, y: 540, value: { valueType: "int", value: 4 } },
                { id: "v10", kind: "value", x: 60, y: 60,  value: { valueType: "int", value: 10 } },
                { id: "v20", kind: "value", x: 60, y: 180, value: { valueType: "int", value: 20 } },
                { id: "v30", kind: "value", x: 60, y: 300, value: { valueType: "int", value: 30 } },
                { id: "v40", kind: "value", x: 60, y: 420, value: { valueType: "int", value: 40 } },
                { id: "v50", kind: "value", x: 60, y: 540, value: { valueType: "int", value: 50 } },
                { id: "st0", kind: "store", x: 420, y: 60 },
                { id: "st1", kind: "store", x: 420, y: 180 },
                { id: "st2", kind: "store", x: 420, y: 300 },
                { id: "st3", kind: "store", x: 420, y: 420 },
                { id: "st4", kind: "store", x: 420, y: 540 },
                { id: "jmp", kind: "jump", x: 600, y: 300 },
                // region LOOP: i < 5 ?
                { id: "lloop", kind: "label", name: "LOOP", x: 60, y: 760 },
                { id: "ri",  kind: "read", name: "i", x: 220, y: 760 },
                { id: "v5",  kind: "value", x: 60, y: 880, value: { valueType: "int", value: 5 } },
                { id: "lti", kind: "operator", x: 420, y: 820, op: "lt" },
                { id: "jif", kind: "jumpif", x: 620, y: 820 },
                // region BODY: sum += mem[i]; i++
                { id: "lbody", kind: "label", name: "BODY", x: 60, y: 1100 },
                { id: "ri2",  kind: "read", name: "i", x: 220, y: 1100 },
                { id: "ld",   kind: "load", x: 420, y: 1100 },          // address = i (computed!)
                { id: "rsum", kind: "read", name: "sum", x: 220, y: 1240 },
                { id: "adds", kind: "operator", x: 600, y: 1180, op: "add" },
                { id: "wsum", kind: "write", name: "sum", x: 780, y: 1180 },
                { id: "v1",   kind: "value", x: 220, y: 1380, value: { valueType: "int", value: 1 } },
                { id: "inci", kind: "operator", x: 420, y: 1320, op: "add" },
                { id: "wi",   kind: "write", name: "i", x: 600, y: 1320 },
                { id: "jmpb", kind: "jump", x: 780, y: 1100 },
                // region DONE: show sum (and i), halt
                { id: "ldone", kind: "label", name: "DONE", x: 60, y: 1600 },
                { id: "rsum2", kind: "read", name: "sum", x: 220, y: 1600 },
                { id: "dsum",  kind: "display", name: "SUM", x: 420, y: 1600 },
                { id: "ri3",   kind: "read", name: "i", x: 220, y: 1740 },
                { id: "di",    kind: "display", name: "I", x: 420, y: 1740 },
            ],
            conns: [
                // INIT: the label anchors every cell address
                { id: "g1", from: "lini", to: "a0" }, { id: "g2", from: "lini", to: "a1" },
                { id: "g3", from: "lini", to: "a2" }, { id: "g4", from: "lini", to: "a3" },
                { id: "g5", from: "lini", to: "a4" },
                { id: "g6", from: "a0", to: "st0", port: "A" }, { id: "g7", from: "v10", to: "st0", port: "B" },
                { id: "g8", from: "a1", to: "st1", port: "A" }, { id: "g9", from: "v20", to: "st1", port: "B" },
                { id: "g10", from: "a2", to: "st2", port: "A" }, { id: "g11", from: "v30", to: "st2", port: "B" },
                { id: "g12", from: "a3", to: "st3", port: "A" }, { id: "g13", from: "v40", to: "st3", port: "B" },
                { id: "g14", from: "a4", to: "st4", port: "A" }, { id: "g15", from: "v50", to: "st4", port: "B" },
                { id: "g16", from: "a0", to: "jmp" },                 // activation: jump after the fill
                { id: "g17", from: "lloop", to: "jmp", port: "A" },    // target: LOOP
                // LOOP: test and branch
                { id: "h1", from: "lloop", to: "ri" },                 // anchor: LOOP owns the test
                { id: "h2", from: "ri", to: "lti", port: "A" },
                { id: "h3", from: "v5", to: "lti", port: "B" },
                { id: "h4", from: "lti", to: "jif" },
                { id: "h5", from: "lbody", to: "jif", port: "A" },     // i < 5 → BODY
                { id: "h6", from: "ldone", to: "jif", port: "B" },     // else → DONE
                // BODY: accumulate through the computed address
                { id: "b1", from: "lbody", to: "ri2" },                // anchor: BODY owns the step
                { id: "b2", from: "ri2", to: "ld", port: "A" },        // load cell at address i
                { id: "b3", from: "rsum", to: "adds", port: "A" },
                { id: "b4", from: "ld", to: "adds", port: "B" },       // sum + mem[i]
                { id: "b5", from: "adds", to: "wsum" },
                { id: "b6", from: "ri2", to: "inci", port: "A" },
                { id: "b7", from: "v1", to: "inci", port: "B" },
                { id: "b8", from: "inci", to: "wi" },                  // i := i + 1
                { id: "b9", from: "inci", to: "jmpb" },                // activation: back to LOOP
                { id: "b10", from: "lloop", to: "jmpb", port: "A" },
                // DONE: readouts, no jump → halt
                { id: "d1", from: "ldone", to: "rsum2" },
                { id: "d2", from: "rsum2", to: "dsum" },
                { id: "d3", from: "ldone", to: "ri3" },
                { id: "d4", from: "ri3", to: "di" },
            ],
        },
    },

    // "bank" (§20): ONE state space, every access form, same cell. GOLD is
    // a variable; the stores/loads address it by STRING (a constant name,
    // and — the point — a name COMPUTED at runtime by concatenation). A
    // read node on GOLD shows the identical value: read/write and
    // load/store are two faces of the same memory. Under LOOP the bank
    // compounds: GOLD := GOLD + 1 every tick, through the string address.
    {
        id: "bank", name: "bank", cat: "applications", desc: "GOLD compounds through string-addressed state — read, load and a computed name agree", program: {
            nodes: [
                { id: "vg",  kind: "value", x: 100, y: 100, value: { valueType: "string", value: "GOLD" } },
                { id: "ldg", kind: "load", x: 300, y: 100 },           // load "GOLD" (tick-start)
                { id: "one", kind: "value", x: 100, y: 300, value: { valueType: "int", value: 1 } },
                { id: "inc", kind: "operator", x: 480, y: 220, op: "add" },
                { id: "stg", kind: "store", x: 660, y: 220 },          // store "GOLD" := GOLD + 1
                { id: "dg",  kind: "display", name: "GOLD", x: 480, y: 60 },  // via load (string address)
                { id: "rg",  kind: "read", name: "GOLD", x: 100, y: 460 },
                { id: "drg", kind: "display", name: "READ", x: 300, y: 460 }, // via read — the same cell!
                // the same address, COMPUTED: "GO" + "LD"
                { id: "vgo", kind: "value", x: 100, y: 620, value: { valueType: "string", value: "GO" } },
                { id: "vld", kind: "value", x: 100, y: 740, value: { valueType: "string", value: "LD" } },
                { id: "cat", kind: "operator", x: 300, y: 680, op: "add" },
                { id: "ldc", kind: "load", x: 480, y: 680 },           // load ("GO" ++ "LD")
                { id: "ddyn", kind: "display", name: "DYN", x: 660, y: 680 },
            ],
            conns: [
                { id: "w1", from: "vg", to: "ldg", port: "A" },        // address "GOLD"
                { id: "w2", from: "ldg", to: "dg" },                   // tick-start GOLD
                { id: "w3", from: "ldg", to: "inc", port: "A" },       // GOLD + 1
                { id: "w4", from: "one", to: "inc", port: "B" },
                { id: "w5", from: "vg", to: "stg", port: "A" },        // store at "GOLD"
                { id: "w6", from: "inc", to: "stg", port: "B" },
                { id: "w7", from: "rg", to: "drg" },                   // read GOLD — identical value
                { id: "w8", from: "vgo", to: "cat", port: "A" },       // "GO" ++ "LD"
                { id: "w9", from: "vld", to: "cat", port: "B" },
                { id: "w10", from: "cat", to: "ldc", port: "A" },      // ...as a computed address
                { id: "w11", from: "ldc", to: "ddyn" },
            ],
        },
    },

    //Here coms the big one...
    {
        id: "move", name: "move", cat: "games", desc: "steer a shape with the arrow keys on the XY plotter — movement, no win condition yet", program: {
            nodes: [
                // x is x+ right - left? maybe
                {id: "rx", kind: "read", name: "x", x:60, y:80},
                {id: "kr", kind: "in", name: "KEY:RIGHT", x:60, y:200},
                {id: "kl", kind: "in", name: "KEY:LEFT", x:60, y: 320},
                {id: "neg1", kind: "value", x:60, y:420, value :{valueType: "int", value: -1}},
                {id: "ax", kind: "operator", x:240, y: 140, op: "add"},
                {id: "ml", kind: "operator", x:240, y:320, op: "multiply"},
                {id: "ax2", kind: "operator", x:420, y:220, op: "add"},
                {id: "wx", kind: "write", name:"x", x:600, y:220},
                {id: "ry", kind: "read", name: "y", x:60, y:540},
                {id: "kd", kind: "in", name: "KEY:DOWN", x:60, y:660},
                {id: "ku", kind: "in", name: "KEY:UP", x:60, y:780},
                {id: "neg1y", kind: "value", x:60, y:880, value:{valueType: "int", value: -1}},
                {id: "ay", kind: "operator", x:240, y:600, op:"add"},
                {id: "mly", kind: "operator", x:240, y:780, op:"multiply"},
                {id: "ay2", kind: "operator", x:420, y:680, op: "add"},
                {id: "wy", kind: "write", name:"y", x:600, y:680},

                //feed
                {id: "rx3", kind: "read", name: "x", x:780, y:200},
                {id: "ry3", kind: "read", name: "y", x:780, y:660},
                {id: "xy", kind: "xy", x:960, y:440},
            ],
            conns: [
                { id: "c1", from:"rx", to: "ax", port:"A"},
                {id: "c2", from:"kr", to:"ax", port:"B"},
                {id: "c3", from:"kl", to:"ml", port:"A"},
                {id: "c4", from:"neg1", to:"ml", port:"B"},
                {id: "c5", from:"ax",to:"ax2", port:"A"},
                {id: "c6", from: "ml", to: "ax2", port: "B"},
                {id: "c7", from: "ax2", to: "wx"},
                {id: "c8", from: "ry", to: "ay", port:"A"},
                {id: "c9", from: "kd", to: "ay", port:"B"},
                {id: "c10", from: "ku", to: "mly", port:"A"},
                {id: "c11", from: "neg1y", to: "mly", port:"B"},
                {id: "c12", from: "ay", to: "ay2", port:"A"},
                {id: "c13", from: "mly", to: "ay2", port:"B"},
                {id: "c14", from: "ay2", to: "wy"},
                {id: "c15", from: "rx3", to: "xy", port:"A"},
                {id: "c16", from: "ry3", to: "xy", port:"B"},
            ]
        },
    },

    // "pong": two-player arcade on the virtual display. W/S move the left
    // paddle, UP/DOWN the right paddle; the ball bounces off the top/bottom
    // walls and the paddles, and missing a paddle scores for the other side
    // (the score shows in the STAGE readouts S1/S2). A flow program: INIT
    // seeds the state once and jumps to MAIN, which runs every tick under
    // LOOP. A paddle contact suppresses a score — the ball reflects, it
    // does not pass through (§14/§15/§12).
    {
        id: "pong", name: "pong", cat: "games", desc: "two-player pong: W/S left paddle, UP/DOWN right paddle, ball bounces and scores", program: PONG_PROGRAM,
    },

    // program control flow: while (x < 5) x++ — labels mark regions,
    // jump/jumpif steer a per-tick program counter, the exit region runs
    // once and the program halts (see docs/BASELINE.md §12)
    {
        id: "while", name: "while", cat: "getting-started", desc: "a while-loop as regions: START tests x < 5, BODY increments, END halts", program: {
            nodes: [
                // region START (the entry — first label): test x < 5
                {id: "lstart", kind: "label", name: "START", x: 80, y: 340},
                {id: "rx1", kind: "read", name: "x", x: 240, y: 300},
                {id: "five", kind: "value", x: 240, y: 180, value: {valueType: "int", value: 5}},
                {id: "cmp", kind: "operator", x: 420, y: 260, op: "lt"},
                {id: "jif", kind: "jumpif", x: 600, y: 260},
                // region BODY: x := x + 1, then jump back (backward jump)
                {id: "lbody", kind: "label", name: "BODY", x: 80, y: 520},
                {id: "rx2", kind: "read", name: "x", x: 240, y: 520},
                {id: "one", kind: "value", x: 240, y: 640, value: {valueType: "int", value: 1}},
                {id: "inc", kind: "operator", x: 420, y: 580, op: "add"},
                {id: "wx", kind: "write", name: "x", x: 600, y: 580},
                {id: "jmp", kind: "jump", x: 780, y: 580},
                // region END: show the result once, then the program halts
                {id: "lend", kind: "label", name: "END", x: 80, y: 740},
                {id: "rx3", kind: "read", name: "x", x: 240, y: 740},
                {id: "dx", kind: "display", name: "x", x: 420, y: 740},
            ],
            conns: [
                {id: "c1", from: "lstart", to: "rx1"},            // anchor: START owns the test
                {id: "c2", from: "rx1", to: "cmp", port: "A"},
                {id: "c3", from: "five", to: "cmp", port: "B"},
                {id: "c4", from: "cmp", to: "jif"},                 // condition
                {id: "c5", from: "lbody", to: "jif", port: "A"},    // true  -> BODY
                {id: "c6", from: "lend", to: "jif", port: "B"},     // false -> END
                {id: "c7", from: "lbody", to: "rx2"},               // anchor: BODY owns the increment
                {id: "c8", from: "rx2", to: "inc", port: "A"},
                {id: "c9", from: "one", to: "inc", port: "B"},
                {id: "c10", from: "inc", to: "wx"},
                {id: "c11", from: "inc", to: "jmp"},                // activation: jump after the write
                {id: "c12", from: "lstart", to: "jmp", port: "A"},  // backward jump to START
                {id: "c13", from: "lend", to: "rx3"},               // anchor: END owns the display
                {id: "c14", from: "rx3", to: "dx"},
            ],
        },
    },

    // two-counter Minsky machines, compiled by minsky.ts (§13): one label
    // region per instruction, the per-tick program counter executes one
    // Minsky instruction per tick. countdown / countup / double / halve run
    // on exactly the two counters A and B; multiply uses four registers
    // (any k-counter machine compiles to two by the standard encoding).
    {
        id: "countdown", name: "countdown", cat: "operating-systems", desc: "two-counter Minsky machine: A := A−1 until zero, then halt", program: compileMinsky(MINSKY_COUNTDOWN),
    },
    {
        id: "countup", name: "countup", cat: "operating-systems", desc: "two-counter Minsky machine: A := A+1 forever (unbounded counting)", program: compileMinsky(MINSKY_COUNTUP),
    },
    {
        id: "double", name: "double", cat: "operating-systems", desc: "two-counter Minsky machine: A := 2A by repeated INC", program: compileMinsky(MINSKY_DOUBLE),
    },
    {
        id: "halve", name: "halve", cat: "operating-systems", desc: "two-counter Minsky machine: A := A/2 by DECJZ loop", program: compileMinsky(MINSKY_HALVE),
    },
    {
        id: "multiply", name: "multiply", cat: "operating-systems", desc: "four-register Minsky machine: C := A × B", program: compileMinsky(MINSKY_MULTIPLY),
    },

    // virtual display demos (§14). Command emission order follows the node
    // array (seeds fire in order), so wire each PEN before the shapes it
    // colors and CLS from the earliest node — the classic clear-and-redraw
    // pattern. "hello" draws a static showcase of every command; "bouncy"
    // is the DVD-logo screensaver: a 4×4 box travels the screen and
    // reflects off the borders exactly (projected-position checks — the
    // box edge touches each wall, never clips), flipping its color at
    // corner hits. A flow program: INIT writes the initial velocity once
    // and jumps to MAIN, which runs every tick forever (§12, §19).
    {
        id: "hello", name: "hello", cat: "getting-started", desc: "hello world on the virtual display: cls, pen, then text", program: {
            nodes: [
                { id: "v1",   kind: "value", x: 100, y: 120, value: { valueType: "int", value: 1 } },
                { id: "cls",  kind: "gfx", x: 400, y: 120, op: "cls" },
                { id: "vpb",  kind: "value", x: 100, y: 300, value: { valueType: "int", value: 12 } },
                { id: "penb", kind: "gfx", x: 400, y: 300, op: "pen" },
                { id: "vrx",  kind: "value", x: 100, y: 480, value: { valueType: "int", value: 10 } },
                { id: "vry",  kind: "value", x: 100, y: 560, value: { valueType: "int", value: 26 } },
                { id: "vrw",  kind: "value", x: 100, y: 640, value: { valueType: "int", value: 44 } },
                { id: "vrh",  kind: "value", x: 100, y: 720, value: { valueType: "int", value: 24 } },
                { id: "rect", kind: "gfx", x: 400, y: 600, op: "rect" },
                { id: "vpg",  kind: "value", x: 100, y: 900, value: { valueType: "int", value: 11 } },
                { id: "peng", kind: "gfx", x: 400, y: 900, op: "pen" },
                { id: "vcx",  kind: "value", x: 100, y: 1080, value: { valueType: "int", value: 32 } },
                { id: "vcy",  kind: "value", x: 100, y: 1160, value: { valueType: "int", value: 38 } },
                { id: "vcr",  kind: "value", x: 100, y: 1240, value: { valueType: "int", value: 9 } },
                { id: "circ", kind: "gfx", x: 400, y: 1160, op: "circle" },
                { id: "vpy",  kind: "value", x: 100, y: 1420, value: { valueType: "int", value: 10 } },
                { id: "peny", kind: "gfx", x: 400, y: 1420, op: "pen" },
                { id: "vl1",  kind: "value", x: 100, y: 1600, value: { valueType: "int", value: 6 } },
                { id: "vl2",  kind: "value", x: 100, y: 1680, value: { valueType: "int", value: 12 } },
                { id: "vl3",  kind: "value", x: 100, y: 1760, value: { valueType: "int", value: 57 } },
                { id: "vl4",  kind: "value", x: 100, y: 1840, value: { valueType: "int", value: 60 } },
                { id: "line", kind: "gfx", x: 400, y: 1720, op: "line" },
                { id: "vpr",  kind: "value", x: 100, y: 2020, value: { valueType: "int", value: 8 } },
                { id: "penr", kind: "gfx", x: 400, y: 2020, op: "pen" },
                { id: "vpx",  kind: "value", x: 100, y: 2200, value: { valueType: "int", value: 4 } },
                { id: "vpy2", kind: "value", x: 100, y: 2280, value: { valueType: "int", value: 8 } },
                { id: "px",   kind: "gfx", x: 400, y: 2240, op: "px" },
                { id: "vpw",  kind: "value", x: 100, y: 2460, value: { valueType: "int", value: 7 } },
                { id: "penw", kind: "gfx", x: 400, y: 2460, op: "pen" },
                { id: "vtx",  kind: "value", x: 100, y: 2640, value: { valueType: "int", value: 3 } },
                { id: "vty",  kind: "value", x: 100, y: 2720, value: { valueType: "int", value: 4 } },
                { id: "vstr", kind: "value", x: 100, y: 2820, value: { valueType: "string", value: "SHAPE" } },
                { id: "text", kind: "gfx", x: 400, y: 2720, op: "text" },
                { id: "vtx2", kind: "value", x: 100, y: 3000, value: { valueType: "int", value: 3 } },
                { id: "vty2", kind: "value", x: 100, y: 3080, value: { valueType: "int", value: 14 } },
                { id: "vst2", kind: "value", x: 100, y: 3180, value: { valueType: "string", value: "COMPUTER" } },
                { id: "text2", kind: "gfx", x: 400, y: 3080, op: "text" },
            ],
            conns: [
                { id: "c1", from: "v1", to: "cls" },               // activation: cls fires first
                { id: "c2", from: "vpb", to: "penb" },             // pen 12 = blue
                { id: "c3", from: "vrx", to: "rect", port: "A" },  // rect(10, 26, 44, 24)
                { id: "c4", from: "vry", to: "rect", port: "B" },
                { id: "c5", from: "vrw", to: "rect", port: "C" },
                { id: "c6", from: "vrh", to: "rect" },
                { id: "c7", from: "vpg", to: "peng" },             // pen 11 = green
                { id: "c8", from: "vcx", to: "circ", port: "A" },  // circle(32, 38, r=9)
                { id: "c9", from: "vcy", to: "circ", port: "B" },
                { id: "c10", from: "vcr", to: "circ", port: "C" },
                { id: "c11", from: "vpy", to: "peny" },            // pen 10 = yellow
                { id: "c12", from: "vl1", to: "line", port: "A" }, // line (6,12) → (57,60)
                { id: "c13", from: "vl2", to: "line", port: "B" },
                { id: "c14", from: "vl3", to: "line", port: "C" },
                { id: "c15", from: "vl4", to: "line" },
                { id: "c16", from: "vpr", to: "penr" },            // pen 8 = red
                { id: "c17", from: "vpx", to: "px", port: "A" },   // px(4, 8)
                { id: "c18", from: "vpy2", to: "px", port: "B" },
                { id: "c19", from: "vpw", to: "penw" },            // pen 7 = near-white
                { id: "c20", from: "vtx", to: "text", port: "A" }, // text "SHAPE" at (3, 4)
                { id: "c21", from: "vty", to: "text", port: "B" },
                { id: "c22", from: "vstr", to: "text" },
                { id: "c23", from: "vtx2", to: "text2", port: "A" }, // text "COMPUTER" at (3, 14)
                { id: "c24", from: "vty2", to: "text2", port: "B" },
                { id: "c25", from: "vst2", to: "text2" },
            ],
        },
    },
    // the DVD-logo screensaver (§19). A flow program, two regions:
    //   INIT (runs exactly once — the entry): dx := 2, dy := 3, jump MAIN.
    //     Labels anchor to constants, never to writes (a label's name
    //     string would land in the write's value).
    //   MAIN (every tick after): the bounce physics, self-jumping to stay
    //     alive (a flow program halts when a clean tick takes no jump).
    // Per axis, with the box edge (not its origin) at the wall: the box is
    // 4×4, so the legal range of the x/y ORIGIN is 0..60 —
    //   px = x + dx (the PROJECTED position), hitL = px < 0, hitR = px > 60,
    //   dx' = hitL|hitR ? −dx : dx, x' = x + dx'.
    // Testing the projection keeps the box a full 4×4 always: it touches
    // each wall exactly (origin 0 or 60) and never renders off-screen.
    // The corner detector ANDs the axis bounces (mult); a corner hit
    // toggles c 0↔1, which selects the pen color (blue ↔ green) — the
    // DVD logo's signature move. With dx=2, dy=3 a corner lands every 60
    // ticks (visible even at ×1 speed; at MAX it strobes).
    {
        id: "bouncy", name: "bouncy", cat: "simulations", desc: "the DVD ball: velocity, walls, corner-detected color flips — run it under LOOP", program: {
            nodes: [
                // ---- region INIT: initial velocity, once ----
                { id: "lini",  kind: "label", name: "INIT", x: 60,   y: 100 },
                { id: "vidx",  kind: "value", x: 240, y: 100, value: { valueType: "int", value: 2 } },
                { id: "vidy",  kind: "value", x: 240, y: 220, value: { valueType: "int", value: 3 } },
                { id: "widx",  kind: "write", name: "dx", x: 420, y: 100 },
                { id: "widy",  kind: "write", name: "dy", x: 420, y: 220 },
                { id: "jmp",   kind: "jump", x: 600, y: 160 },
                // ---- region MAIN: the bounce, forever ----
                { id: "lmain", kind: "label", name: "MAIN", x: 60,   y: 400 },
                // state reads (the label anchors the region here)
                { id: "rx",    kind: "read", name: "x",  x: 240, y: 400 },
                { id: "ry",    kind: "read", name: "y",  x: 240, y: 520 },
                { id: "rdx",   kind: "read", name: "dx", x: 240, y: 640 },
                { id: "rdy",   kind: "read", name: "dy", x: 240, y: 760 },
                { id: "rc",    kind: "read", name: "c",  x: 240, y: 880 },
                // shared constants
                { id: "v0",    kind: "value", x: 60,  y: 1060, value: { valueType: "int", value: 0 } },
                { id: "v1",    kind: "value", x: 60,  y: 1180, value: { valueType: "int", value: 1 } },
                { id: "vlim",  kind: "value", x: 60,  y: 1300, value: { valueType: "int", value: 60 } },
                { id: "vw",    kind: "value", x: 60,  y: 1420, value: { valueType: "int", value: 4 } },
                { id: "vg",    kind: "value", x: 60,  y: 1540, value: { valueType: "int", value: 11 } },
                { id: "vb",    kind: "value", x: 60,  y: 1660, value: { valueType: "int", value: 12 } },
                // x axis: project → detect walls → maybe flip → move
                { id: "addpx", kind: "operator", x: 420, y: 400, op: "add" },
                { id: "hlx",   kind: "operator", x: 600, y: 340, op: "lt" },
                { id: "hrx",   kind: "operator", x: 600, y: 460, op: "gt" },
                { id: "negdx", kind: "operator", x: 600, y: 580, op: "sub" },
                { id: "iflx",  kind: "if", x: 780, y: 400 },
                { id: "ifrx",  kind: "if", x: 960, y: 460 },
                { id: "wdx",   kind: "write", name: "dx", x: 1140, y: 460 },
                { id: "addx",  kind: "operator", x: 1140, y: 340, op: "add" },
                { id: "wwx",   kind: "write", name: "x", x: 1320, y: 340 },
                // y axis: same lane
                { id: "addpy", kind: "operator", x: 420, y: 640, op: "add" },
                { id: "hly",   kind: "operator", x: 600, y: 640, op: "lt" },
                { id: "hry",   kind: "operator", x: 600, y: 760, op: "gt" },
                { id: "negdy", kind: "operator", x: 600, y: 880, op: "sub" },
                { id: "ifly",  kind: "if", x: 780, y: 700 },
                { id: "ifry",  kind: "if", x: 960, y: 760 },
                { id: "wdy",   kind: "write", name: "dy", x: 1140, y: 760 },
                { id: "addy",  kind: "operator", x: 1140, y: 640, op: "add" },
                { id: "wwy",   kind: "write", name: "y", x: 1320, y: 640 },
                { id: "jmp2",  kind: "jump", x: 1320, y: 760 },
                // corner detector: (x bounced) AND (y bounced) → toggle c
                { id: "iforx", kind: "if", x: 780, y: 240 },
                { id: "ifory", kind: "if", x: 780, y: 900 },
                { id: "corner", kind: "operator", x: 960, y: 600, op: "multiply" },
                { id: "eqc",   kind: "operator", x: 420, y: 1000, op: "eq" },
                { id: "ifc2",  kind: "if", x: 600, y: 1000 },
                { id: "ifcol", kind: "if", x: 1140, y: 1000 },
                { id: "wc",    kind: "write", name: "c", x: 1320, y: 1000 },
                { id: "ifpen", kind: "if", x: 600, y: 1180 },
                // draw: clear, set pen (from c), box at the new position.
                // The pen reads the TICK-START c (an early wave — it fires
                // long before the rect), so a corner's color change shows
                // on the NEXT frame: state exists at tick boundaries, and
                // §14's painter order (cls → pen → rect) stays guaranteed.
                { id: "cls",   kind: "gfx", x: 600, y: 1600, op: "cls" },
                { id: "pen",   kind: "gfx", x: 1500, y: 1180, op: "pen" },
                { id: "ball",  kind: "gfx", x: 1500, y: 1400, op: "rect" },
            ],
            conns: [
                // INIT: anchors to the constants, writes, jump to MAIN
                { id: "ci1", from: "lini", to: "vidx" },            // anchor: INIT owns the init
                { id: "ci2", from: "lini", to: "vidy" },            // anchor (a label may own several)
                { id: "ci3", from: "vidx", to: "widx" },            // dx := 2
                { id: "ci4", from: "vidy", to: "widy" },            // dy := 3
                { id: "ci5", from: "vidx", to: "jmp" },             // activation: jump after the writes
                { id: "ci6", from: "lmain", to: "jmp", port: "A" }, // target: MAIN (a name, not a wire)
                // MAIN: anchors to the state reads
                { id: "ca1", from: "lmain", to: "rx" },             // anchor: MAIN owns x
                { id: "ca2", from: "lmain", to: "ry" },             // anchor: MAIN owns y
                { id: "ca3", from: "lmain", to: "rc" },             // anchor: MAIN owns the color bit
                // x axis
                { id: "cx1", from: "rx", to: "addpx", port: "A" },  // px = x + dx
                { id: "cx2", from: "rdx", to: "addpx", port: "B" },
                { id: "cx3", from: "addpx", to: "hlx", port: "A" },  // px < 0 ?
                { id: "cx4", from: "v0", to: "hlx", port: "B" },
                { id: "cx5", from: "addpx", to: "hrx", port: "A" },  // px > 60 ?
                { id: "cx6", from: "vlim", to: "hrx", port: "B" },
                { id: "cx7", from: "v0", to: "negdx", port: "A" },   // −dx = 0 − dx
                { id: "cx8", from: "rdx", to: "negdx", port: "B" },
                { id: "cx9", from: "hlx", to: "iflx" },             // x wall?
                { id: "cx10", from: "negdx", to: "iflx", port: "A" },
                { id: "cx11", from: "rdx", to: "iflx", port: "B" },
                { id: "cx12", from: "hrx", to: "ifrx" },            // other x wall?
                { id: "cx13", from: "negdx", to: "ifrx", port: "A" },
                { id: "cx14", from: "iflx", to: "ifrx", port: "B" },
                { id: "cx15", from: "ifrx", to: "wdx" },            // dx := flip
                { id: "cx16", from: "rx", to: "addx", port: "A" },   // x' = x + dx'
                { id: "cx17", from: "ifrx", to: "addx", port: "B" },
                { id: "cx18", from: "addx", to: "wwx" },            // x := x'
                // y axis
                { id: "cy1", from: "ry", to: "addpy", port: "A" },  // py = y + dy
                { id: "cy2", from: "rdy", to: "addpy", port: "B" },
                { id: "cy3", from: "addpy", to: "hly", port: "A" },
                { id: "cy4", from: "v0", to: "hly", port: "B" },
                { id: "cy5", from: "addpy", to: "hry", port: "A" },
                { id: "cy6", from: "vlim", to: "hry", port: "B" },
                { id: "cy7", from: "v0", to: "negdy", port: "A" },
                { id: "cy8", from: "rdy", to: "negdy", port: "B" },
                { id: "cy9", from: "hly", to: "ifly" },
                { id: "cy10", from: "negdy", to: "ifly", port: "A" },
                { id: "cy11", from: "rdy", to: "ifly", port: "B" },
                { id: "cy12", from: "hry", to: "ifry" },
                { id: "cy13", from: "negdy", to: "ifry", port: "A" },
                { id: "cy14", from: "ifly", to: "ifry", port: "B" },
                { id: "cy15", from: "ifry", to: "wdy" },
                { id: "cy16", from: "ry", to: "addy", port: "A" },   // y' = y + dy'
                { id: "cy17", from: "ifry", to: "addy", port: "B" },
                { id: "cy18", from: "addy", to: "wwy" },
                { id: "cy19", from: "addy", to: "jmp2" },           // activation: keep ticking
                { id: "cy20", from: "lmain", to: "jmp2", port: "A" }, // self-loop: MAIN → MAIN
                // corner detector + color toggle
                { id: "cc1", from: "rc", to: "eqc", port: "A" },     // c == 0 ?
                { id: "cc2", from: "v0", to: "eqc", port: "B" },
                { id: "cc3", from: "eqc", to: "ifc2" },             // toggle: 1 if 0, 0 if 1
                { id: "cc4", from: "v1", to: "ifc2", port: "A" },
                { id: "cc5", from: "v0", to: "ifc2", port: "B" },
                { id: "cc6", from: "hrx", to: "iforx" },            // x bounced? (hrx OR hlx)
                { id: "cc7", from: "v1", to: "iforx", port: "A" },
                { id: "cc8", from: "hlx", to: "iforx", port: "B" },
                { id: "cc9", from: "hry", to: "ifory" },            // y bounced? (hry OR hly)
                { id: "cc10", from: "v1", to: "ifory", port: "A" },
                { id: "cc11", from: "hly", to: "ifory", port: "B" },
                { id: "cc12", from: "iforx", to: "corner", port: "A" }, // corner = x AND y
                { id: "cc13", from: "ifory", to: "corner", port: "B" },
                { id: "cc14", from: "corner", to: "ifcol" },        // corner → toggle, else keep
                { id: "cc15", from: "ifc2", to: "ifcol", port: "A" },
                { id: "cc16", from: "rc", to: "ifcol", port: "B" },
                { id: "cc17", from: "ifcol", to: "wc" },            // c := c'
                { id: "cc18", from: "rc", to: "ifpen" },           // pen from the tick-start c (early wave)
                { id: "cc19", from: "vg", to: "ifpen", port: "A" }, // c=1 → green
                { id: "cc20", from: "vb", to: "ifpen", port: "B" }, // c=0 → blue
                // draw
                { id: "cd1", from: "rx", to: "cls" },               // activation: clear first
                { id: "cd2", from: "ifpen", to: "pen" },            // pen color
                { id: "cd3", from: "addx", to: "ball", port: "A" }, // 4×4 box at the new origin
                { id: "cd4", from: "addy", to: "ball", port: "B" },
                { id: "cd5", from: "vw", to: "ball", port: "C" },
                { id: "cd6", from: "vw", to: "ball" },
            ],
        },
    },
    // virtual input demos (§15). Both run under LOOP and come alive on the
    // COMPUTER tab, whose console feeds the machine's input hardware.
    // "paint": the mouse is a 1×1 brush — rect w/h = mouse L, so w=h=0 draws
    // nothing until the left button is held (no cls: the canvas accumulates).
    // "kbd": keyev LAST yields the name of the most recent key pressed since
    // the previous tick (a string), redrawn under a clear+pen each tick.
    {
        id: "paint", name: "paint", cat: "applications", desc: "the mouse is a 1×1 brush: hold the left button to draw on the screen", program: {
            nodes: [
                { id: "vpen",  kind: "value", x: 100, y: 40,  value: { valueType: "int", value: 11 } },
                { id: "pen",   kind: "gfx", x: 400, y: 40,  op: "pen" },
                { id: "mx",    kind: "in", name: "MOUSE:X", x: 100, y: 200 },
                { id: "my",    kind: "in", name: "MOUSE:Y", x: 100, y: 340 },
                { id: "ml",    kind: "in", name: "MOUSE:L", x: 100, y: 480 },
                { id: "brush", kind: "gfx", x: 400, y: 340, op: "rect" },
            ],
            conns: [
                { id: "c1", from: "vpen", to: "pen" },             // pen 11 = green
                { id: "c2", from: "mx", to: "brush", port: "A" },  // brush at the mouse position
                { id: "c3", from: "my", to: "brush", port: "B" },
                { id: "c4", from: "ml", to: "brush", port: "C" },  // w = h = left button
                { id: "c5", from: "ml", to: "brush" },
            ],
        },
    },
    {
        id: "kbd", name: "kbd", cat: "applications", desc: "a keyboard readout: KEYEV:LAST types each key onto the display", program: {
            nodes: [
                { id: "v1",   kind: "value", x: 100, y: 40,  value: { valueType: "int", value: 1 } },
                { id: "cls",  kind: "gfx", x: 400, y: 40,  op: "cls" },
                { id: "vpen", kind: "value", x: 100, y: 140, value: { valueType: "int", value: 12 } },
                { id: "pen",  kind: "gfx", x: 400, y: 140, op: "pen" },
                { id: "vx",   kind: "value", x: 100, y: 260, value: { valueType: "int", value: 4 } },
                { id: "vy",   kind: "value", x: 100, y: 380, value: { valueType: "int", value: 28 } },
                { id: "kev",  kind: "in", name: "KEYEV:LAST", x: 100, y: 500 },
                { id: "text", kind: "gfx", x: 400, y: 380, op: "text" },
            ],
            conns: [
                { id: "c1", from: "v1", to: "cls" },              // activation: cls fires first
                { id: "c2", from: "vpen", to: "pen" },            // pen 12 = blue
                { id: "c3", from: "vx", to: "text", port: "A" },  // key name at (4, 28)
                { id: "c4", from: "vy", to: "text", port: "B" },
                { id: "c5", from: "kev", to: "text" },            // the last key pressed (string)
            ],
        },
    },

    // clock demo (§18): the four time channels as live readouts. Under
    // LOOP: MS accumulates ~rate per tick, DT tracks the real cadence, SEC
    // runs as fractional seconds, TICKS counts executed ticks; under MAX
    // the counters spin as fast as the machine ticks.
    {
        id: "chrono", name: "chrono", cat: "simulations", desc: "the clock hardware: MS, SEC, DT and TICKS readouts, live", program: {
            nodes: [
                { id: "tms",  kind: "in", name: "TIME:MS", x: 160, y: 200 },
                { id: "dms",  kind: "display", name: "MS",    x: 420, y: 200 },
                { id: "tsec", kind: "in", name: "TIME:SEC", x: 160, y: 320 },
                { id: "dsec", kind: "display", name: "SEC",   x: 420, y: 320 },
                { id: "pr",   kind: "print", x: 600, y: 320 },
                { id: "tdt",  kind: "in", name: "TIME:DT", x: 160, y: 440 },
                { id: "ddt",  kind: "display", name: "DT",    x: 420, y: 440 },
                { id: "ttk",  kind: "in", name: "TIME:TICKS", x: 160, y: 560 },
                { id: "dtk",  kind: "display", name: "TICKS", x: 420, y: 560 },
            ],
            conns: [
                { id: "c1", from: "tms", to: "dms" },
                { id: "c2", from: "tsec", to: "dsec" },
                { id: "c3", from: "tsec", to: "pr" },  // seconds to the OUTPUT strip
                { id: "c4", from: "tdt", to: "ddt" },
                { id: "c5", from: "ttk", to: "dtk" },
            ],
        },
    },

    // virtual filesystem demo (§17). A flow program: WRITE → READ → REN →
    // DEL, one region per tick under LOOP. WRITE creates two files in /docs
    // (text + binary — write auto-creates the directory); READ (next tick,
    // so the files exist) prints the text and shows the binary, the
    // directory listing and an exists-probe of a missing path; REN renames
    // hello.txt → hi.txt; DEL removes both files and the program HALTS with
    // the (empty) /docs listing. The disk persists across RESET — re-running
    // the demo works (write overwrites, rename/delete find their files),
    // leaving /docs behind as the persistence showcase in the STAGE FILES
    // panel.
    {
        id: "vfs", name: "vfs", cat: "operating-systems", desc: "the disk: write /docs files, list the directory, read them back", program: {
            nodes: [
                // region WRITE: create /docs/hello.txt (text) + /docs/data.bin (binary)
                {id: "lwrite", kind: "label", name: "WRITE", x: 80, y: 300},
                {id: "p1", kind: "value", x: 260, y: 200, value: {valueType: "string", value: "/docs/hello.txt"}},
                {id: "t1", kind: "value", x: 480, y: 140, value: {valueType: "string", value: "HELLO VFS"}},
                {id: "fw1", kind: "file", op: "write", x: 480, y: 300},
                {id: "p2", kind: "value", x: 260, y: 540, value: {valueType: "string", value: "/docs/data.bin"}},
                {id: "d2", kind: "value", x: 480, y: 460, value: {valueType: "list", items: [
                    {valueType: "int", value: 1}, {valueType: "int", value: 2}, {valueType: "int", value: 3},
                ]}},
                {id: "fw2", kind: "file", op: "write", x: 480, y: 620},
                {id: "j1", kind: "jump", x: 680, y: 460},
                // region READ: read both back (next tick), list /docs, probe a missing path
                {id: "lread", kind: "label", name: "READ", x: 80, y: 1000},
                {id: "pr1", kind: "value", x: 260, y: 900, value: {valueType: "string", value: "/docs/hello.txt"}},
                {id: "fr1", kind: "file", op: "read", x: 480, y: 1000},
                {id: "dtx", kind: "display", name: "TXT", x: 680, y: 920},
                {id: "out", kind: "print", x: 680, y: 1080},
                {id: "pr2", kind: "value", x: 260, y: 1180, value: {valueType: "string", value: "/docs/data.bin"}},
                {id: "fr2", kind: "file", op: "read", x: 480, y: 1260},
                {id: "dbin", kind: "display", name: "BIN", x: 680, y: 1180},
                {id: "pl", kind: "value", x: 260, y: 1420, value: {valueType: "string", value: "/docs"}},
                {id: "fl", kind: "file", op: "list", x: 480, y: 1420},
                {id: "ddir", kind: "display", name: "DIR", x: 680, y: 1340},
                {id: "pe", kind: "value", x: 260, y: 1660, value: {valueType: "string", value: "/docs/old.txt"}},
                {id: "fe", kind: "file", op: "exists", x: 480, y: 1660},
                {id: "dmis", kind: "display", name: "MISS", x: 680, y: 1580},
                {id: "j2", kind: "jump", x: 880, y: 1420},
                // region REN: rename /docs/hello.txt -> /docs/hi.txt
                {id: "lren", kind: "label", name: "REN", x: 80, y: 2000},
                {id: "pa", kind: "value", x: 260, y: 1900, value: {valueType: "string", value: "/docs/hello.txt"}},
                {id: "pb", kind: "value", x: 480, y: 1840, value: {valueType: "string", value: "/docs/hi.txt"}},
                {id: "fren", kind: "file", op: "rename", x: 480, y: 2000},
                {id: "dren", kind: "display", name: "REN", x: 680, y: 2000},
                {id: "j3", kind: "jump", x: 680, y: 2160},
                // region DEL: delete both files, show the (now empty) /docs, halt
                {id: "ldel", kind: "label", name: "DEL", x: 80, y: 2400},
                {id: "pd1", kind: "value", x: 260, y: 2300, value: {valueType: "string", value: "/docs/hi.txt"}},
                {id: "fd1", kind: "file", op: "delete", x: 480, y: 2400},
                {id: "pd2", kind: "value", x: 260, y: 2480, value: {valueType: "string", value: "/docs/data.bin"}},
                {id: "fd2", kind: "file", op: "delete", x: 480, y: 2480},
                {id: "pf", kind: "value", x: 260, y: 2660, value: {valueType: "string", value: "/docs"}},
                {id: "flf", kind: "file", op: "list", x: 480, y: 2660},
                {id: "dleft", kind: "display", name: "LEFT", x: 680, y: 2660},
            ],
            conns: [
                {id: "c1", from: "lwrite", to: "fw1"},              // anchor: WRITE owns the writes
                {id: "c2", from: "p1", to: "fw1", port: "A"},       // path
                {id: "c3", from: "t1", to: "fw1", port: "B"},       // text data
                {id: "c4", from: "lwrite", to: "fw2"},
                {id: "c5", from: "p2", to: "fw2", port: "A"},
                {id: "c6", from: "d2", to: "fw2", port: "B"},       // binary data (byte list)
                {id: "c7", from: "fw1", to: "j1"},                  // activation: jump after the write
                {id: "c8", from: "lread", to: "j1", port: "A"},     // target: READ
                {id: "c9", from: "lread", to: "fr1"},               // anchor: READ owns the reads
                {id: "c10", from: "pr1", to: "fr1", port: "A"},
                {id: "c11", from: "fr1", to: "dtx"},                // text file -> display TXT
                {id: "c12", from: "fr1", to: "out"},                // ...and the OUTPUT strip
                {id: "c13", from: "lread", to: "fr2"},
                {id: "c14", from: "pr2", to: "fr2", port: "A"},
                {id: "c15", from: "fr2", to: "dbin"},               // binary file -> display BIN
                {id: "c16", from: "lread", to: "fl"},
                {id: "c17", from: "pl", to: "fl", port: "A"},
                {id: "c18", from: "fl", to: "ddir"},                // directory listing -> display DIR
                {id: "c19", from: "lread", to: "fe"},
                {id: "c20", from: "pe", to: "fe", port: "A"},
                {id: "c21", from: "fe", to: "dmis"},                // exists-probe (0) -> display MISS
                {id: "c22", from: "fl", to: "j2"},                  // activation: jump after the listing
                {id: "c23", from: "lren", to: "j2", port: "A"},     // target: REN
                {id: "c24", from: "lren", to: "fren"},              // anchor: REN owns the rename
                {id: "c25", from: "pa", to: "fren", port: "A"},     // from
                {id: "c26", from: "pb", to: "fren", port: "B"},     // to
                {id: "c27", from: "fren", to: "dren"},              // ok (1) -> display REN
                {id: "c28", from: "fren", to: "j3"},                // activation: jump after the rename
                {id: "c29", from: "ldel", to: "j3", port: "A"},     // target: DEL
                {id: "c30", from: "ldel", to: "fd1"},               // anchor: DEL owns the deletes
                {id: "c31", from: "pd1", to: "fd1", port: "A"},
                {id: "c32", from: "ldel", to: "fd2"},
                {id: "c33", from: "pd2", to: "fd2", port: "A"},
                {id: "c34", from: "ldel", to: "flf"},
                {id: "c35", from: "pf", to: "flf", port: "A"},
                {id: "c36", from: "flf", to: "dleft"},              // final listing -> display LEFT; no jump: halt
            ],
        },
    },
    // ISA v3: digital hardware — chips, buses, flip-flops, registers
    RIPPLE8,
    BANK4,
];
