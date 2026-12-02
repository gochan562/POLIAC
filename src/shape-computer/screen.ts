// Virtual display subsystem — the machine's screen (BASELINE §14).
//
// A FIXED-RESOLUTION framebuffer: 64×64 pixels, one palette index (0..15)
// per pixel, 0 = background. This module is pure data + math — no React, no
// DOM — so the screen is fully testable headlessly and renderable from any
// view (the COMPUTER tab's canvas; the program editor knows nothing about
// it). Programs never touch this buffer directly: they emit GfxCmds through
// `gfx` nodes (evaluator validates them), and the Runtime rasterizes the
// commands after the tick via applyGfxCmds().
//
// Rasterizer conventions (classic, and verified in smoke [12]):
// - coordinates are integers; out-of-bounds pixels are CLIPPED silently
//   (drawing partially off-screen draws the visible part)
// - rect/circle with w/h/r < 1 draws nothing; r = 0 is the center pixel
// - commands apply in order (painter's algorithm — later overwrites earlier)
// - the pen color applies to commands emitted after the pen command, even
//   within the same tick

import type { GfxCmd } from "./types";

export const SCREEN_W = 64;
export const SCREEN_H = 64;
export const SCREEN_N = SCREEN_W * SCREEN_H;

// default drawing color: 7 = near-white
export const DEFAULT_PEN = 7;

// Fixed 16-color palette (PICO-8-inspired)
export const PALETTE: readonly string[] = [
    "#000000", // 0  black
    "#1D2B53", // 1  dark navy
    "#7E2553", // 2  maroon
    "#008751", // 3  dark green
    "#AB5236", // 4  brown
    "#5F574F", // 5  slate
    "#C2C3C7", // 6  grey
    "#FFF1E8", // 7  near-white (default pen)
    "#FF004D", // 8  red
    "#FFA300", // 9  orange
    "#FFEC27", // 10 yellow
    "#00E436", // 11 green
    "#29ADFF", // 12 blue
    "#83769C", // 13 lavender
    "#FF77A8", // 14 pink
    "#FFCCAA", // 15 peach
];

// palette pre-parsed to [r,g,b] for canvas ImageData (module-load, once)
export const PALETTE_RGB: readonly (readonly [number, number, number])[] =
    PALETTE.map((hex) => [
        parseInt(hex.slice(1, 3), 16),
        parseInt(hex.slice(3, 5), 16),
        parseInt(hex.slice(5, 7), 16),
    ]);

export type Framebuffer = Uint8Array; // SCREEN_N bytes, palette indices

export function newScreen(): Framebuffer {
    return new Uint8Array(SCREEN_N);
}

// read one pixel (0 when out of bounds — matches the clip-when-drawing rule)
export function pxAt(fb: Framebuffer, x: number, y: number): number {
    if (x < 0 || y < 0 || x >= SCREEN_W || y >= SCREEN_H) return 0;
    return fb[y * SCREEN_W + x];
}

function setPx(fb: Framebuffer, x: number, y: number, color: number) {
    if (x < 0 || y < 0 || x >= SCREEN_W || y >= SCREEN_H) return; // clip
    fb[y * SCREEN_W + x] = color;
}

function fillRect(fb: Framebuffer, x: number, y: number, w: number, h: number, color: number) {
    for (let yy = y; yy < y + h; yy++)
        for (let xx = x; xx < x + w; xx++)
            setPx(fb, xx, yy, color);
}

// Bresenham line, all octants
function drawLine(fb: Framebuffer, x1: number, y1: number, x2: number, y2: number, color: number) {
    let x = x1, y = y1;
    const dx = Math.abs(x2 - x1), sx = x < x2 ? 1 : -1;
    const dy = -Math.abs(y2 - y1), sy = y < y2 ? 1 : -1;
    let err = dx + dy;
    for (;;) {
        setPx(fb, x, y, color);
        if (x === x2 && y === y2) break;
        const e2 = 2 * err;
        if (e2 >= dy) { err += dy; x += sx; }
        if (e2 <= dx) { err += dx; y += sy; }
    }
}

// midpoint circle outline, 8-way symmetric
function drawCircle(fb: Framebuffer, cx: number, cy: number, r: number, color: number) {
    if (r < 0) return;
    if (r === 0) { setPx(fb, cx, cy, color); return; }
    let x = r, y = 0, err = 0;
    while (x >= y) {
        setPx(fb, cx + x, cy + y, color); setPx(fb, cx - x, cy + y, color);
        setPx(fb, cx + x, cy - y, color); setPx(fb, cx - x, cy - y, color);
        setPx(fb, cx + y, cy + x, color); setPx(fb, cx - y, cy + x, color);
        setPx(fb, cx + y, cy - x, color); setPx(fb, cx - y, cy - x, color);
        y++;
        err += 1 + 2 * y;
        if (2 * (err - x) + 1 > 0) { x--; err += 1 - 2 * x; }
    }
}

// ---- 5×7 pixel font: A–Z, 0–9, punctuation; rows top→bottom, 5 bits per
// row (MSB = leftmost pixel). Lowercase maps to uppercase; unknown chars
// render blank but still advance the cursor. 6px advance (5 + 1 space).
const F = (rows: number[]) => rows;

export const FONT: Readonly<Record<string, readonly number[]>> = {
    " ": F([0, 0, 0, 0, 0, 0, 0]),
    A: F([0x0e, 0x11, 0x11, 0x1f, 0x11, 0x11, 0x11]),
    B: F([0x1e, 0x11, 0x11, 0x1e, 0x11, 0x11, 0x1e]),
    C: F([0x0e, 0x11, 0x10, 0x10, 0x10, 0x11, 0x0e]),
    D: F([0x1c, 0x12, 0x11, 0x11, 0x11, 0x12, 0x1c]),
    E: F([0x1f, 0x10, 0x10, 0x1e, 0x10, 0x10, 0x1f]),
    F: F([0x1f, 0x10, 0x10, 0x1e, 0x10, 0x10, 0x10]),
    G: F([0x0e, 0x11, 0x10, 0x17, 0x11, 0x11, 0x0f]),
    H: F([0x11, 0x11, 0x11, 0x1f, 0x11, 0x11, 0x11]),
    I: F([0x0e, 0x04, 0x04, 0x04, 0x04, 0x04, 0x0e]),
    J: F([0x07, 0x02, 0x02, 0x02, 0x02, 0x12, 0x0c]),
    K: F([0x11, 0x12, 0x14, 0x18, 0x14, 0x12, 0x11]),
    L: F([0x10, 0x10, 0x10, 0x10, 0x10, 0x10, 0x1f]),
    M: F([0x11, 0x1b, 0x15, 0x15, 0x11, 0x11, 0x11]),
    N: F([0x11, 0x11, 0x19, 0x15, 0x13, 0x11, 0x11]),
    O: F([0x0e, 0x11, 0x11, 0x11, 0x11, 0x11, 0x0e]),
    P: F([0x1e, 0x11, 0x11, 0x1e, 0x10, 0x10, 0x10]),
    Q: F([0x0e, 0x11, 0x11, 0x11, 0x15, 0x12, 0x0d]),
    R: F([0x1e, 0x11, 0x11, 0x1e, 0x14, 0x12, 0x11]),
    S: F([0x0f, 0x10, 0x10, 0x0e, 0x01, 0x01, 0x1e]),
    T: F([0x1f, 0x04, 0x04, 0x04, 0x04, 0x04, 0x04]),
    U: F([0x11, 0x11, 0x11, 0x11, 0x11, 0x11, 0x0e]),
    V: F([0x11, 0x11, 0x11, 0x11, 0x11, 0x0a, 0x04]),
    W: F([0x11, 0x11, 0x11, 0x15, 0x15, 0x1b, 0x11]),
    X: F([0x11, 0x11, 0x0a, 0x04, 0x0a, 0x11, 0x11]),
    Y: F([0x11, 0x11, 0x0a, 0x04, 0x04, 0x04, 0x04]),
    Z: F([0x1f, 0x01, 0x02, 0x04, 0x08, 0x10, 0x1f]),
    "0": F([0x0e, 0x11, 0x13, 0x15, 0x19, 0x11, 0x0e]),
    "1": F([0x04, 0x0c, 0x04, 0x04, 0x04, 0x04, 0x0e]),
    "2": F([0x0e, 0x11, 0x01, 0x02, 0x04, 0x08, 0x1f]),
    "3": F([0x1f, 0x02, 0x04, 0x02, 0x01, 0x11, 0x0e]),
    "4": F([0x02, 0x06, 0x0a, 0x12, 0x1f, 0x02, 0x02]),
    "5": F([0x1f, 0x10, 0x1e, 0x01, 0x01, 0x11, 0x0e]),
    "6": F([0x06, 0x08, 0x10, 0x1e, 0x11, 0x11, 0x0e]),
    "7": F([0x1f, 0x01, 0x02, 0x04, 0x08, 0x08, 0x08]),
    "8": F([0x0e, 0x11, 0x11, 0x0e, 0x11, 0x11, 0x0e]),
    "9": F([0x0e, 0x11, 0x11, 0x0f, 0x01, 0x02, 0x0c]),
    "!": F([0x04, 0x04, 0x04, 0x04, 0x04, 0x00, 0x04]),
    "?": F([0x0e, 0x11, 0x01, 0x02, 0x04, 0x00, 0x04]),
    ".": F([0, 0, 0, 0, 0, 0x0c, 0x0c]),
    ",": F([0, 0, 0, 0, 0x0c, 0x04, 0x08]),
    ":": F([0, 0x0c, 0x0c, 0, 0x0c, 0x0c, 0]),
    "+": F([0, 0x04, 0x04, 0x1f, 0x04, 0x04, 0]),
    "-": F([0, 0, 0, 0x1f, 0, 0, 0]),
    "*": F([0, 0x11, 0x0a, 0x04, 0x0a, 0x11, 0]),
    "/": F([0x01, 0x01, 0x02, 0x04, 0x08, 0x10, 0x10]),
    "=": F([0, 0, 0x1f, 0, 0x1f, 0, 0]),
    "<": F([0x02, 0x04, 0x08, 0x10, 0x08, 0x04, 0x02]),
    ">": F([0x08, 0x04, 0x02, 0x01, 0x02, 0x04, 0x08]),
};

export const GLYPH_W = 5;
export const GLYPH_H = 7;
export const GLYPH_ADVANCE = 6; // 5 px + 1 space

function drawText(fb: Framebuffer, x: number, y: number, s: string, color: number) {
    let cx = x;
    for (const chRaw of s) {
        const rows = FONT[chRaw.toUpperCase()];
        if (rows) {
            for (let ry = 0; ry < GLYPH_H; ry++) {
                const bits = rows[ry] ?? 0;
                for (let rx = 0; rx < GLYPH_W; rx++) {
                    if (bits & (1 << (GLYPH_W - 1 - rx))) setPx(fb, cx + rx, y + ry, color);
                }
            }
        }
        cx += GLYPH_ADVANCE;
    }
}

// Apply display commands to the framebuffer, IN ORDER. Colors resolve from
// the pen at apply time (so a pen command affects everything after it —
// including commands emitted later in the same tick). Returns the final
// pen so the caller can persist it.
export function applyGfxCmds(fb: Framebuffer, cmds: readonly GfxCmd[], pen: number): number {
    let c = pen;
    for (const cmd of cmds) {
        switch (cmd.op) {
            case "cls": fb.fill(0); break;
            case "pen": c = cmd.color; break;
            case "px": setPx(fb, cmd.x, cmd.y, c); break;
            case "rect": fillRect(fb, cmd.x, cmd.y, cmd.w, cmd.h, c); break;
            case "line": drawLine(fb, cmd.x1, cmd.y1, cmd.x2, cmd.y2, c); break;
            case "circle": drawCircle(fb, cmd.cx, cmd.cy, cmd.r, c); break;
            case "text": drawText(fb, cmd.x, cmd.y, cmd.s, c); break;
        }
    }
    return c;
}

// count of non-background pixels — handy for tests and for "is anything on screen"
export function screenInk(fb: Framebuffer): number {
    let n = 0;
    for (let i = 0; i < fb.length; i++) if (fb[i] !== 0) n++;
    return n;
}
