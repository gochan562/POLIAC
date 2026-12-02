// Input capture — the DOM side of the virtual input subsystem (BASELINE §15).
//
// ONE job: translate browser keyboard/mouse events into Runtime input calls,
// and ONLY while enabled. The tab shell enables the capture exactly when the
// COMPUTER tab is active, so editor keyboard shortcuts on the PROGRAM tab
// (Ctrl+Enter RUN, Delete, Escape, arrows…) can never reach the virtual
// machine, and input handling stays fully independent of the program editor
// (this module imports the Runtime, never Machine/evaluator UI code).
//
// Event shapes are structural (DomKeyLike / DomMouseLike): real DOM events
// satisfy them after a cast, and headless tests drive the handlers with
// plain objects — no DOM needed to verify the gating policy.
//
// Policy:
// - keydown with meta/ctrl/alt held is IGNORED (browser/editor shortcut, not
//   machine input); keydown targeting a text field is ignored likewise
// - consumed keys are preventDefault()ed (arrows/space must not scroll the
//   page, focused buttons must not eat Enter/Space — the machine gets them)
// - key REPEAT dedup happens in InputState (a held key emits one event)
// - mouse position maps canvas pixels -> screen (0..63) coordinates; the
//   mouseup listener lives on window so releasing outside the canvas still
//   clears the button
// - disabling (tab switch) or window blur RELEASES all held keys/buttons:
//   the keyup stream is lost, and a stuck key is worse than a dropped one

import { codeToKeyName } from "./input";
import { SCREEN_H, SCREEN_W } from "./screen";
import type { Runtime } from "./runtime";

export type DomKeyLike = {
    code: string;
    repeat?: boolean;
    metaKey?: boolean;
    ctrlKey?: boolean;
    altKey?: boolean;
    target?: unknown;
    preventDefault?(): void;
};

// a positioned mouse event (move / down): carries canvas coordinates
export type DomPointLike = {
    clientX: number;
    clientY: number;
    button?: number;
    preventDefault?(): void;
};

// a button-only mouse event (up): the release can happen anywhere
export type DomButtonLike = { button?: number };

// an event we only need to cancel (contextmenu)
export type DomCancelLike = { preventDefault?(): void };

export type DomRectLike = { left: number; top: number; width: number; height: number };

// canvas-pixel -> screen-pixel mapping (pure, exported for tests). Clamps to
// the screen so a pointer on the canvas border still reads a valid pixel;
// null when the rect is degenerate (hidden canvas — nothing to map).
export function clientToScreen(rect: DomRectLike, clientX: number, clientY: number): { x: number; y: number } | null {
    if (rect.width <= 0 || rect.height <= 0) return null;
    const x = Math.floor(((clientX - rect.left) / rect.width) * SCREEN_W);
    const y = Math.floor(((clientY - rect.top) / rect.height) * SCREEN_H);
    return {
        x: Math.max(0, Math.min(SCREEN_W - 1, x)),
        y: Math.max(0, Math.min(SCREEN_H - 1, y)),
    };
}

const isTextField = (t: unknown): boolean => {
    const el = t as { tagName?: string; isContentEditable?: boolean } | null;
    if (!el) return false;
    const tag = el.tagName ?? "";
    return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || el.isContentEditable === true;
};

// headless / SSR guard: window listeners only exist where a DOM does. The
// handlers stay callable everywhere (tests drive them with plain objects),
// which is what makes the gating policy testable without a browser.
const hasDOM = typeof window !== "undefined" && typeof window.addEventListener === "function";

export class InputCapture {
    private rt: Runtime;
    private enabled = false;
    private canvas: HTMLCanvasElement | null = null;
    // bound listeners (stable refs so detach removes exactly what attach added)
    private readonly onKeyDown = (e: Event) => this.handleKeyDown(e as unknown as DomKeyLike);
    private readonly onKeyUp = (e: Event) => this.handleKeyUp(e as unknown as DomKeyLike);
    private readonly onBlur = () => this.handleBlur();
    private readonly onWinMouseUp = (e: Event) => this.handleMouseUp(e as unknown as DomButtonLike);
    private readonly onCanvasMove = (e: Event) => this.handleMouseMove(e as unknown as DomPointLike);
    private readonly onCanvasDown = (e: Event) => this.handleMouseDown(e as unknown as DomPointLike);
    private readonly onCanvasEnter = () => this.handleEnter();
    private readonly onCanvasLeave = () => this.handleLeave();
    private readonly onCanvasMenu = (e: Event) => this.handleContextMenu(e as unknown as DomCancelLike);

    constructor(rt: Runtime) {
        this.rt = rt;
    }

    // ---- lifecycle ----

    // Enable = attach window listeners; disable = detach + release all input
    // (a tab switch means the machine stops seeing the keyboard, and keys
    // held at that moment must not stay held).
    setEnabled(on: boolean) {
        if (on === this.enabled) return;
        this.enabled = on;
        if (on) {
            if (hasDOM) {
                window.addEventListener("keydown", this.onKeyDown);
                window.addEventListener("keyup", this.onKeyUp);
                window.addEventListener("mouseup", this.onWinMouseUp);
                window.addEventListener("blur", this.onBlur);
            }
        } else {
            if (hasDOM) {
                window.removeEventListener("keydown", this.onKeyDown);
                window.removeEventListener("keyup", this.onKeyUp);
                window.removeEventListener("mouseup", this.onWinMouseUp);
                window.removeEventListener("blur", this.onBlur);
            }
            this.rt.releaseAllInputs();
        }
    }

    // Attach the mouse surface (the console's screen canvas). Passing null
    // detaches. Re-binding a new element replaces the old listeners.
    bindCanvas(el: HTMLCanvasElement | null) {
        if (el === this.canvas) return;
        if (this.canvas) {
            this.canvas.removeEventListener("mousemove", this.onCanvasMove);
            this.canvas.removeEventListener("mousedown", this.onCanvasDown);
            this.canvas.removeEventListener("mouseenter", this.onCanvasEnter);
            this.canvas.removeEventListener("mouseleave", this.onCanvasLeave);
            this.canvas.removeEventListener("contextmenu", this.onCanvasMenu);
        }
        this.canvas = el;
        if (el) {
            el.addEventListener("mousemove", this.onCanvasMove);
            el.addEventListener("mousedown", this.onCanvasDown);
            el.addEventListener("mouseenter", this.onCanvasEnter);
            el.addEventListener("mouseleave", this.onCanvasLeave);
            el.addEventListener("contextmenu", this.onCanvasMenu);
        }
    }

    // full teardown: detach listeners (window + canvas) and release input
    dispose() {
        this.setEnabled(false);
        this.bindCanvas(null);
    }

    // ---- handlers (structural shapes; also the headless test entry points) ----

    handleKeyDown(e: DomKeyLike) {
        if (!this.enabled) return;
        if (e.metaKey || e.ctrlKey || e.altKey) return; // shortcut chords stay with the host
        if (isTextField(e.target)) return;              // text fields keep their keys
        const name = codeToKeyName(e.code);
        if (!name) return;                              // unmapped keys stay with the host
        e.preventDefault?.();                           // the machine consumed this key
        this.rt.setKey(name, true);
    }

    handleKeyUp(e: DomKeyLike) {
        if (!this.enabled) return;
        const name = codeToKeyName(e.code);
        if (!name) return;
        this.rt.setKey(name, false); // releasing a never-pressed key is a no-op
    }

    handleMouseMove(e: DomPointLike) {
        if (!this.enabled || !this.canvas) return;
        const p = clientToScreen(this.canvas.getBoundingClientRect(), e.clientX, e.clientY);
        if (p) this.rt.setMouse(p.x, p.y, true);
    }

    handleMouseDown(e: DomPointLike) {
        if (!this.enabled || !this.canvas) return;
        e.preventDefault?.(); // no text selection / drag ghost over the console
        const p = clientToScreen(this.canvas.getBoundingClientRect(), e.clientX, e.clientY);
        if (p) this.rt.setMouse(p.x, p.y, true); // latch the press position first
        this.rt.pressMouse(e.button ?? 0);
    }

    handleMouseUp(e: DomButtonLike) {
        if (!this.enabled) return;
        this.rt.releaseMouse(e.button ?? 0);
    }

    handleEnter() {
        if (!this.enabled) return;
        this.rt.setMouseOver(true);
    }

    handleLeave() {
        if (!this.enabled) return;
        this.rt.setMouseOver(false);
    }

    handleContextMenu(e: DomCancelLike) {
        if (!this.enabled) return;
        e.preventDefault?.(); // right-click is machine input, not a browser menu
    }

    handleBlur() {
        // focus lost while enabled: the keyup stream is gone — drop holds
        this.rt.releaseAllInputs();
    }
}
