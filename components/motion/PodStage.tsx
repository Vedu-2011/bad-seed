"use client";
import { useEffect, useRef } from "react";
import { INTRO_DONE_EVENT, POD_LIVE_CLASS, WIDE_QUERY } from "@/lib/motion/podState";
import { hasGraphicsChip } from "./graphicsChip";

/** The canvas for the live 3D pod. Wide screens with motion on and a graphics chip get it after the load timeline; everyone else keeps the still picture. */
export function PodStage() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || !window.matchMedia(WIDE_QUERY).matches || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let stop: (() => void) | undefined;
    let gone = false;
    const root = document.documentElement;
    // the graphics chip can drop the canvas at any time: go back to the still pictures for good
    const lost = () => { stop?.(); stop = undefined; root.classList.remove(POD_LIVE_CLASS); };
    canvas.addEventListener("webglcontextlost", lost);
    const start = async () => {
      try {
        if (gone || !hasGraphicsChip()) return; // asked after the opening animation, so it can't make it stutter
        const { startPod } = await import("../three/live-pod");
        if (gone) return;
        stop = startPod(canvas, () => root.classList.add(POD_LIVE_CLASS));
      } catch { /* no WebGL here: the still picture stays */ }
    };
    // the intro may already be over by the time this mounts
    if (root.classList.contains("mw")) window.addEventListener(INTRO_DONE_EVENT, start, { once: true });
    else void start();
    return () => {
      gone = true;
      canvas.removeEventListener("webglcontextlost", lost);
      window.removeEventListener(INTRO_DONE_EVENT, start);
      stop?.();
      root.classList.remove(POD_LIVE_CLASS);
    };
  }, []);
  return <canvas ref={ref} className="hm-pod-canvas" aria-hidden="true" />;
}
