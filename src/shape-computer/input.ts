// Virtual input subsystem — the machine's keyboard + mouse (BASELINE §15).
//
// Pure data + event bookkeeping — no React, no DOM — so input is fully
// testable headlessly, exactly like screen.ts. The Runtime owns ONE
// InputState as its input hardware; the DOM side (input-capture.ts) is a
// separate, gateable translator that feeds this state. Programs never touch
// the state directly: they read it through injected source nodes (`key`,
// `keyev`, `mouse`) evaluated by the Runtime each tick.
//
// Model (a game-console style controller):
// - LEVEL state: which keys are held, where the mouse is, which buttons are
//   held. Read by `key` / `mouse` nodes on every tick.
// - EDGE events: key-down/up edges and mouse clicks, kept in small bounded
//   FIFO queues (hardware input latches — overflow drops the OLDEST event).
//   The Runtime drains both queues at tick START; `keyev` / `mouse CLK`
//   nodes see "what happened since the previous tick". Events that arrive
//   while the clock is paused accumulate and are seen by the next tick.
// - Mouse coordinates are SCREEN coordinates (0..63, the framebuffer's
//   space); the capture translates canvas pixels. (-1,-1) = never moved.

// ---- key naming: DOM KeyboardEvent.code -> VM key name ----
// Arrow keys and SPACE keep their historical names (LEFT/RIGHT/UP/DOWN/
// SPACE — the pre-§15 vocabulary); everything else joins the same flat
// uppercase namespace. Unknown codes are ignored (null).

const KEY_NAMES: Record<string, string> = {
    ArrowLeft: "LEFT", ArrowRight: "RIGHT", ArrowUp: "UP", ArrowDown: "DOWN",
    Space: "SPACE", Enter: "ENTER", Escape: "ESC", Tab: "TAB",
    Backspace: "BACKSPACE", Delete: "DEL", Insert: "INS",
    Home: "HOME", End: "END", PageUp: "PGUP", PageDown: "PGDN",
    ShiftLeft: "LSHIFT", ShiftRight: "RSHIFT",
    ControlLeft: "LCTRL", ControlRight: "RCTRL",
    AltLeft: "LALT", AltRight: "RALT",
    Semicolon: ";", Equal: "=", Comma: ",", Minus: "-", Period: ".",
    Slash: "/", Backquote: "`", BracketLeft: "[", BracketRight: "]",
    Backslash: "\\", Quote: "'",
    NumpadEnter: "ENTER", NumpadDivide: "NUM/", NumpadMultiply: "NUM*",
    NumpadSubtract: "NUM-", NumpadAdd: "NUM+", NumpadDecimal: "NUM.",
};
for (let i = 0; i < 26; i++) KEY_NAMES[`Key${String.fromCharCode(65 + i)}`] = String.fromCharCode(65 + i);
for (let i = 0; i <= 9; i++) KEY_NAMES[`Digit${i}`] = String(i);
for (let i = 1; i <= 12; i++) KEY_NAMES[`F${i}`] = `F${i}`;
for (let i = 0; i <= 9; i++) KEY_NAMES[`Numpad${i}`] = `NUM${i}`;

export function codeToKeyName(code: string): string | null {
    return KEY_NAMES[code] ?? null;
}

// ---- event records (seq = monotonic arrival order, for tests/debugging) ----

export type KeyEv = { key: string; down: boolean; seq: number };
export type ClickEv = { x: number; y: number; btn: number; seq: number };

// One tick's worth of drained edges: the raw event logs plus the derived
// down-edge set that `keyev` nodes test against.
export type TickInput = {
    events: KeyEv[];
    clicks: ClickEv[];
    downs: ReadonlySet<string>;
};

// input latches are small — a fast typist or a shaky hand between two 200ms
// ticks can't generate more than a handful; 32 is generous headroom
export const KEY_EVENTS_MAX = 32;
export const CLICKS_MAX = 32;

// mouse button indices follow the DOM convention (also the bitmask order)
export const BTN_LEFT = 0;
export const BTN_MIDDLE = 1;
export const BTN_RIGHT = 2;
export const BUTTON_COUNT = 3;

export const MOUSE_NAMES = ["X", "Y", "L", "M", "R", "CLK"] as const;
export type MouseName = (typeof MOUSE_NAMES)[number];

// the "no position yet" mouse coordinate (never moved / power-cycled)
export const MOUSE_NOPOS = -1;

export class InputState {
    // level state
    held = new Set<string>();
    mouseX = MOUSE_NOPOS;
    mouseY = MOUSE_NOPOS;
    over = false;               // pointer inside the screen canvas
    buttons = new Set<number>(); // held button indices (0/1/2)
    // edge events (bounded FIFO, oldest dropped on overflow)
    keyEvents: KeyEv[] = [];
    clicks: ClickEv[] = [];
    private seq = 0;

    // ---- keyboard ----
    // Returns true when state changed (the caller decides whether that is
    // observable). Duplicate presses (browser key REPEAT) are no-ops that
    // emit no event.
    pressKey(key: string): boolean {
        if (this.held.has(key)) return false;
        this.held.add(key);
        this.pushKeyEv(key, true);
        return true;
    }

    releaseKey(key: string): boolean {
        if (!this.held.has(key)) return false;
        this.held.delete(key);
        this.pushKeyEv(key, false);
        return true;
    }

    keyHeld(key: string): boolean {
        return this.held.has(key);
    }

    // ---- mouse ----
    // (x, y) are screen coordinates; (-1,-1) = the "never moved" reset value.
    setMouse(x: number, y: number, over = true): boolean {
        const next = { x: Math.round(x), y: Math.round(y), over };
        if (next.x === this.mouseX && next.y === this.mouseY && next.over === this.over) return false;
        this.mouseX = next.x;
        this.mouseY = next.y;
        this.over = over;
        return true;
    }

    // pointer entered / left the canvas — position is kept (the last known
    // coordinates stay readable), only the presence flag flips.
    setMouseOver(over: boolean): boolean {
        if (this.over === over) return false;
        this.over = over;
        return true;
    }

    // A click is a PRESS edge, latched at the press position (the live X/Y
    // could already have moved on by the time the tick reads it).
    pressButton(btn: number): boolean {
        if (this.buttons.has(btn)) return false;
        this.buttons.add(btn);
        this.pushClick(this.mouseX, this.mouseY, btn);
        return true;
    }

    releaseButton(btn: number): boolean {
        if (!this.buttons.has(btn)) return false;
        this.buttons.delete(btn);
        return true;
    }

    buttonHeld(btn: number): boolean {
        return this.buttons.has(btn);
    }

    // ---- lifecycle ----

    // Focus loss / tab switch: the keyup stream is gone, so held keys and
    // buttons are dropped. Held keys emit up events first — event readers
    // see a consistent stream, not a vanishing key. Returns whether anything
    // was held (the caller decides if that is observable).
    releaseAll(): boolean {
        const changed = this.held.size > 0 || this.buttons.size > 0 || this.over;
        for (const k of [...this.held]) {
            this.held.delete(k);
            this.pushKeyEv(k, false);
        }
        this.buttons.clear();
        this.over = false;
        return changed;
    }

    // Drain the edge queues — called by the Runtime at tick START. Each
    // executed tick consumes exactly the events that arrived since the
    // previous tick; the returned sets are what this tick's `keyev`/`CLK`
    // reads resolve against.
    drainTick(): TickInput {
        const events = this.keyEvents;
        const clicks = this.clicks;
        this.keyEvents = [];
        this.clicks = [];
        const downs = new Set<string>();
        for (const e of events) if (e.down) downs.add(e.key);
        return { events, clicks, downs };
    }

    // Full power-cycle (Runtime.reset): level state, queues and the mouse
    // all return to the never-touched machine.
    reset(): void {
        this.held.clear();
        this.buttons.clear();
        this.keyEvents = [];
        this.clicks = [];
        this.mouseX = MOUSE_NOPOS;
        this.mouseY = MOUSE_NOPOS;
        this.over = false;
        this.seq = 0;
    }

    // ---- program-facing reads (used by Runtime.inject) ----

    // `key` node: 1 while the named key is held.
    keyLevel(name: string): number {
        return this.held.has(name) ? 1 : 0;
    }

    // `keyev` node: 1 when the named key fired a down event since the last
    // tick; the special name "LAST" yields the NAME of the most recent key
    // pressed this tick (a string, "" when nothing was pressed).
    keyEdge(name: string, t: TickInput): number {
        return t.downs.has(name) ? 1 : 0;
    }

    lastKeyPressed(t: TickInput): string {
        let last: KeyEv | null = null;
        for (const e of t.events) if (e.down && (!last || e.seq > last.seq)) last = e;
        return last ? last.key : "";
    }

    // `mouse` node reads: X/Y position, L/M/R button levels, CLK = 1 when
    // any click landed since the last tick.
    mouseRead(name: string, t: TickInput): number {
        switch (name) {
            case "X": return this.mouseX;
            case "Y": return this.mouseY;
            case "L": return this.buttonHeld(BTN_LEFT) ? 1 : 0;
            case "M": return this.buttonHeld(BTN_MIDDLE) ? 1 : 0;
            case "R": return this.buttonHeld(BTN_RIGHT) ? 1 : 0;
            case "CLK": return t.clicks.length > 0 ? 1 : 0;
            default: return 0;
        }
    }

    // ---- internals ----

    private pushKeyEv(key: string, down: boolean) {
        if (this.keyEvents.length >= KEY_EVENTS_MAX) this.keyEvents.shift(); // drop oldest
        this.keyEvents.push({ key, down, seq: this.seq++ });
    }

    private pushClick(x: number, y: number, btn: number) {
        if (this.clicks.length >= CLICKS_MAX) this.clicks.shift(); // drop oldest
        this.clicks.push({ x, y, btn, seq: this.seq++ });
    }
}
