// Draws one still frame of the seed pod for scripts/pod-still.mjs (phones, reduced motion and the first 2.5 s use the image).
import * as THREE from "three";
import { CAMERA_Z, FOV, POD_LENGTH, createPod, lightScene, makeRenderer, restAngle } from "../components/three/pod";
import { REST, type PodPose } from "../components/three/pod-pose";

(window as unknown as { still: (w: number, h: number, slotW: number, pose?: Partial<PodPose>, loose?: boolean) => void }).still = (w, h, slotW, pose, loose) => {
  const canvas = document.querySelector("canvas")!;
  const r = makeRenderer(canvas, 1);
  r.setSize(w, h);
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(FOV, w / h, 1, 80);
  cam.position.z = CAMERA_Z;
  lightScene(r, scene);
  const unit = (2 * CAMERA_Z * Math.tan((FOV * Math.PI) / 360)) / h; // world units per pixel
  const pod = createPod();
  if (loose) {
    pod.loose.scale.setScalar((slotW * unit) / 2);
    pod.loose.rotation.set(0.1, -0.1, 0.2);
    scene.add(pod.loose);
  } else {
    pod.group.scale.setScalar((slotW * unit) / POD_LENGTH);
    restAngle(pod.group);
    pod.update({ ...REST, ...pose }, 0, true);
    scene.add(pod.group);
  }
  r.render(scene, cam);
};
