import * as THREE from "three";
import { gsap } from "gsap";
import { podState } from "@/lib/motion/podState";
import { CAMERA_Z, FOV, POD_LENGTH, createPod, lightScene, makeRenderer, restAngle } from "./pod";

const MAX_PIXEL_RATIO = 1.75;
const MARGIN = 260; // px outside the screen where the pod still draws (its stem and tip stick out of the slot)
const FALL_TURNS = 7; // radians the seed rolls on its way down
const LANE = 0.055; // the seed falls down the right margin (this share of the width from the edge) so it never covers words

/**
 * Draws the pod on one see-through canvas that covers the screen, glued to whichever [data-pod-slot] is in view, and the
 * bad seed on its way from the hero pod to [data-seed-slot]. Slots are measured every frame, so pinning, resizing and
 * late fonts can't make it drift. Returns a cleanup.
 */
export function startPod(canvas: HTMLCanvasElement, onFirstFrame: () => void): () => void {
  const slots = Array.from(document.querySelectorAll<HTMLElement>("[data-pod-slot]"));
  const seedSlot = document.querySelector<HTMLElement>("[data-seed-slot]");
  const renderer = makeRenderer(canvas, Math.min(window.devicePixelRatio, MAX_PIXEL_RATIO));
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOV, 1, 1, 80);
  camera.position.z = CAMERA_Z;
  lightScene(renderer, scene);
  const pod = createPod();
  scene.add(pod.group, pod.loose);

  let unit = 1; // world units per CSS pixel
  let vw = 0, vh = 0;
  const resize = () => {
    vw = canvas.clientWidth; vh = canvas.clientHeight;
    if (!vw || !vh) return;
    renderer.setSize(vw, vh, false);
    camera.aspect = vw / vh;
    camera.updateProjectionMatrix();
    unit = (2 * CAMERA_Z * Math.tan((FOV * Math.PI) / 360)) / vh;
  };
  resize();
  window.addEventListener("resize", resize);

  const lean = { x: 0, y: 0 };
  const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const leanX = gsap.quickTo(lean, "x", { duration: 0.9, ease: "power3.out" });
  const leanY = gsap.quickTo(lean, "y", { duration: 0.9, ease: "power3.out" });
  const move = (e: PointerEvent) => { leanX(e.clientX / window.innerWidth - 0.5); leanY(e.clientY / window.innerHeight - 0.5); };
  if (fine) window.addEventListener("pointermove", move, { passive: true });

  const toWorld = (px: number, py: number, out: THREE.Vector3) => out.set((px - vw / 2) * unit, (vh / 2 - py) * unit, 0);
  const near = (r: DOMRect) => r.width > 0 && r.bottom > -MARGIN && r.top < vh + MARGIN;
  const from = new THREE.Vector3(), to = new THREE.Vector3();
  let first = true, drewLast = false;

  const place = (slot: HTMLElement, time: number, showBad: boolean) => {
    const r = slot.getBoundingClientRect();
    const pose = slot.dataset.podSlot === "pin" ? podState.pin : podState.hero;
    toWorld(r.left + r.width / 2, r.top + r.height / 2, pod.group.position);
    pod.group.position.y += Math.sin(time * 0.9) * 0.035;
    const scale = (r.width * unit) / POD_LENGTH;
    pod.group.scale.setScalar(scale);
    restAngle(pod.group);
    pod.group.rotation.x += pose.turn + lean.y * 0.3;
    pod.group.rotation.y += lean.x * 0.36;
    pod.group.rotation.z += Math.sin(time * 0.6) * 0.008;
    pod.update(pose, time, showBad);
    pod.group.updateMatrixWorld(true);
    return { rect: r, scale };
  };

  const tick = (time: number) => {
    const hero = slots.find((s) => s.dataset.podSlot === "hero");
    const fall = podState.fall;
    const seedRect = seedSlot?.getBoundingClientRect();
    let looseOn = false;
    if (hero && seedRect && fall > 0 && seedRect.bottom > -MARGIN && fall <= 1) {
      const { scale } = place(hero, time, false);
      pod.badSeat(from);
      toWorld(seedRect.left + seedRect.width / 2, seedRect.top + seedRect.height / 2, to);
      pod.loose.position.lerpVectors(from, to, fall);
      const lane = (vw * (0.5 - LANE)) * unit;
      const settle = THREE.MathUtils.smoothstep(fall, 0.7, 1);
      pod.loose.position.x = THREE.MathUtils.lerp(THREE.MathUtils.lerp(from.x, lane, THREE.MathUtils.smoothstep(fall, 0, 0.3)), to.x, settle);
      pod.loose.position.z += Math.sin(fall * Math.PI) * 0.8;
      pod.loose.scale.setScalar(THREE.MathUtils.lerp(pod.badRadius * scale, (seedRect.width / 2) * unit, settle));
      pod.loose.rotation.set(0.1 + (1 - fall) * 2.2 + lean.y * 0.4, -0.1 + lean.x * 0.7, (1 - fall) * FALL_TURNS + 0.2 * fall);
      seedSlot?.style.setProperty("--land", String(settle)); // its shadow grows as it lands
      looseOn = true;
    }
    pod.loose.visible = looseOn;
    const inView = slots.find((s) => near(s.getBoundingClientRect()));
    pod.group.visible = !!inView;
    if (inView) place(inView, time, inView.dataset.podSlot === "pin" || fall <= 0);
    const draw = !!inView || looseOn;
    if (draw || drewLast) renderer.render(scene, camera); // one last empty frame clears the canvas
    drewLast = draw;
    if (first) { first = false; onFirstFrame(); }
  };
  gsap.ticker.add(tick);

  return () => {
    gsap.ticker.remove(tick);
    seedSlot?.style.removeProperty("--land");
    window.removeEventListener("resize", resize);
    window.removeEventListener("pointermove", move);
    scene.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      o.geometry.dispose();
      (Array.isArray(o.material) ? o.material : [o.material]).forEach((m: THREE.Material) => m.dispose());
    });
    scene.environment?.dispose();
    renderer.dispose();
  };
}
