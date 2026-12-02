"use client";

// The virtual display's canvas renderer (BASELINE §14). Pure presentation:
// takes a framebuffer — W×H palette indices, plain data copied out of the
// Runtime snapshot — and paints it 1:1 into a 64×64 canvas that CSS
// upscales with image-rendering: pixelated. It imports nothing from the
// program editor: the display renders identically wherever it is mounted,
// and nothing here can mutate the VM's screen (it only ever reads `fb`).
//
// The optional `onCanvas` callback (§15) hands the canvas ELEMENT to the
// caller once — the COMPUTER console uses it as the input capture's mouse
// surface (coordinate mapping needs the real canvas rect). The callback is
// read through a ref so a fresh inline arrow per render never re-triggers
// React's ref detach/attach dance.

import { useCallback, useEffect, useRef } from "react";
import { PALETTE_RGB, SCREEN_H, SCREEN_W } from "./screen";

export function Screen({ fb, onCanvas }: { fb: Uint8Array; onCanvas?: (el: HTMLCanvasElement | null) => void }) {
  const cvRef = useRef<HTMLCanvasElement | null>(null);
  // latest-callback ref: the ref callback below is stable (identity), so it
  // attaches the element exactly once; the prop is kept current in an effect
  // (React 19 lint forbids writing refs during render)
  const onCanvasRef = useRef(onCanvas);
  useEffect(() => { onCanvasRef.current = onCanvas; }, [onCanvas]);

  // stable identity: attaches the element exactly once per mount
  const setCanvas = useCallback((el: HTMLCanvasElement | null) => {
    cvRef.current = el;
    onCanvasRef.current?.(el);
  }, []);

  useEffect(() => {
    const cv = cvRef.current;
    if (!cv) return;
    const ctx = cv.getContext("2d");
    if (!ctx) return;
    const img = ctx.createImageData(SCREEN_W, SCREEN_H);
    for (let i = 0; i < SCREEN_W * SCREEN_H; i++) {
      const rgb = PALETTE_RGB[fb[i] ?? 0] ?? PALETTE_RGB[0];
      img.data[i * 4] = rgb[0];
      img.data[i * 4 + 1] = rgb[1];
      img.data[i * 4 + 2] = rgb[2];
      img.data[i * 4 + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
  }, [fb]);

  return (
    <canvas
      ref={setCanvas}
      width={SCREEN_W}
      height={SCREEN_H}
      className="comp-screen-cv"
      aria-label="virtual display"
    />
  );
}
