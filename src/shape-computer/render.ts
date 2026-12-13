// Small presentation helpers for the editor canvas.
//
// The runtime may publish snapshots faster than the browser can paint. The
// LatestFrame helper coalesces those publications into one paint-aligned
// update, while retaining only the newest snapshot. It is deliberately
// framework-free and accepts an injectable scheduler so the behaviour can
// be tested without a DOM.

import type { Result } from "./types";

export type FrameScheduler = {
  schedule: (fn: () => void) => number;
  cancel: (handle: number) => void;
};

export const browserFrameScheduler: FrameScheduler = {
  schedule: (fn) => requestAnimationFrame(fn),
  cancel: (handle) => cancelAnimationFrame(handle),
};

// Publish at most one pending value per animation frame. Newer values replace
// older pending values; the published value is always the newest one.
export class LatestFrame<T> {
  private pending = false;
  private pendingValue: T | undefined;
  private handle: number | null = null;

  constructor(
    private readonly publish: (value: T) => void,
    private readonly scheduler: FrameScheduler = browserFrameScheduler,
  ) {}

  schedule(value: T): void {
    this.pending = true;
    this.pendingValue = value;
    if (this.handle === null) this.handle = this.scheduler.schedule(this.flush);
  }

  cancel(): void {
    if (this.handle !== null) {
      this.scheduler.cancel(this.handle);
      this.handle = null;
    }
    this.pending = false;
    this.pendingValue = undefined;
  }

  private flush = (): void => {
    this.handle = null;
    if (!this.pending) return;
    const value = this.pendingValue as T;
    this.pending = false;
    this.pendingValue = undefined;
    this.publish(value);
  };
}

// A halted tick has no execution events. There is no canvas state to mirror
// for such a tick, so the presentation layer can leave the previous frame
// untouched instead of publishing an empty highlight/value set.
export function tickHasEvents(result: Result | null): boolean {
  return !!result && result.evs.length > 0;
}
