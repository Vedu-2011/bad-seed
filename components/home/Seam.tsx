"use client";
import { useEffect, useRef } from "react";
import { rand } from "./rand";

const ROWS = 5, GREEN = "#0B7A47";

/** The edge between green and white: rows of seeds that thin out as you scroll. "fall" hangs under the first screen, "rise" sits on the last one. */
export function Seam({ dir }: { dir: "fall" | "rise" }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current, ctx = cv?.getContext("2d");
    if (!cv || !ctx) return;
    const rise = dir === "rise", still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let cols = 0, cell = 0, last = -1, frame = 0;
    const progress = () => (still ? 1 : Math.max(0, Math.min(1, (innerHeight - cv.getBoundingClientRect().top) / (innerHeight * 0.75))));
    const draw = () => {
      const p = progress();
      if (Math.abs(p - last) < 0.004) return;
      last = p;
      ctx.clearRect(0, 0, cv.clientWidth, ROWS * cell);
      ctx.fillStyle = GREEN;
      for (let r = 0; r < ROWS; r++) for (let c = 0; c < cols; c++) {
        const depth = (rise ? ROWS - 1 - r : r) / (ROWS - 1); // 0 next to the green, 1 far from it
        const seed = rand(r * 977 + c * 13 + (rise ? 500 : 0));
        if (depth * (0.55 + 0.6 * p) + (seed - 0.5) * 0.55 > 0.62) continue; // more seeds drop away as you scroll in
        const drift = rise ? 0 : (1 - p) * -cell * depth * 0.6; // seeds settle downward as you arrive
        ctx.beginPath();
        ctx.arc((c + 0.5) * cell, (r + 0.5) * cell + drift, cell * (0.36 - depth * 0.16), 0, 7);
        ctx.fill();
      }
    };
    const size = () => {
      const w = cv.clientWidth, dpr = Math.min(2, devicePixelRatio || 1);
      cols = Math.ceil(w / (w < 640 ? 20 : 26)); cell = w / cols;
      cv.width = Math.round(w * dpr); cv.height = Math.round(ROWS * cell * dpr); cv.style.height = `${ROWS * cell}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      last = -1; draw();
    };
    const onScroll = () => { frame ||= requestAnimationFrame(() => { frame = 0; draw(); }); };
    size();
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", size);
    return () => { removeEventListener("scroll", onScroll); removeEventListener("resize", size); cancelAnimationFrame(frame); };
  }, [dir]);
  return <canvas className="hm-seam" ref={ref} aria-hidden="true" />;
}
