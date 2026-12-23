import * as THREE from "three";
import type { PodPose } from "./pod-pose";

/** The seed pod, drawn in code: one split shell, a stem, a curled tip and five seeds. One seed is the bad one. */

/** Length of the pod in world units. The stage scales this to the width of the slot on the page. */
export const POD_LENGTH = 8.4;
const HALF = 3.5;
const RADIUS = 0.86;
const WALL = 0.085;
const ALONG = 150; // steps along the length
const AROUND = 64; // steps around the outside (the inside uses the same count)
const BEND = 0.052;
const SEEDS_X = [-2.12, -1.1, 0, 1.12, 2.1];
const SEEDS_R = [0.5, 0.6, 0.66, 0.6, 0.48];
const BAD = 3;

const curveY = (x: number) => BEND * x * x;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/** Outside radius at x: full in the middle, pinched at both ends, with a soft bump over every seed. */
function radiusAt(x: number): number {
  const u = Math.min(1, Math.abs(x) / HALF);
  const body = Math.pow(1 - Math.pow(u, 2.5), 0.72);
  let bump = 0;
  for (let i = 0; i < SEEDS_X.length; i++) bump += 0.07 * Math.exp(-Math.pow((x - SEEDS_X[i]) / 0.36, 2));
  return RADIUS * body * (0.93 + bump) + 0.012;
}

function shellGeometry(): THREE.BufferGeometry {
  const ring = AROUND * 2; // outside there, inside back
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(new Float32Array((ALONG + 1) * ring * 3), 3));
  const color = new Float32Array((ALONG + 1) * ring * 3);
  const deep = new THREE.Color("#3f9a45"), fresh = new THREE.Color("#93d455"), inside = new THREE.Color("#d9e8a0"), lip = new THREE.Color("#c3dd7a");
  const c = new THREE.Color();
  for (let i = 0; i <= ALONG; i++) {
    const end = Math.pow(Math.abs(i / ALONG - 0.5) * 2, 3);
    for (let j = 0; j < ring; j++) {
      const outer = j < AROUND;
      const t = outer ? j / (AROUND - 1) : 1 - (j - AROUND) / (AROUND - 1); // 0 and 1 are the two lips
      const nearLip = Math.pow(Math.abs(t - 0.5) * 2, 10);
      if (outer) {
        const stripe = 0.5 + 0.5 * Math.sin(i * 0.33 + Math.sin(j * 0.4) * 1.3);
        c.copy(deep).lerp(fresh, 0.35 + 0.3 * Math.sin(t * Math.PI) + 0.12 * stripe - 0.3 * end).lerp(lip, nearLip * 0.9);
      } else c.copy(inside).lerp(fresh, 0.45 * end + 0.12 * nearLip);
      c.toArray(color, (i * ring + j) * 3);
    }
  }
  g.setAttribute("color", new THREE.BufferAttribute(color, 3));
  const idx: number[] = [];
  for (let i = 0; i < ALONG; i++) for (let j = 0; j < ring; j++) {
    const a = i * ring + j, b = i * ring + ((j + 1) % ring), d = a + ring, e = b + ring;
    idx.push(a, b, d, b, e, d);
  }
  g.setIndex(idx);
  return g;
}

/** Moves the shell's points for how far the pod is open. The seam faces the camera and a little up. */
function shapeShell(g: THREE.BufferGeometry, open: number): void {
  const pos = g.attributes.position as THREE.BufferAttribute;
  const ring = AROUND * 2;
  const seam = 0.34; // seam direction, radians above "straight at you"
  for (let i = 0; i <= ALONG; i++) {
    const x = (i / ALONG - 0.5) * 2 * HALF;
    const u = Math.abs(x) / HALF;
    const mouth = Math.pow(1 - Math.pow(u, 2.2), 0.8); // the split closes at both ends
    const gap = 0.02 + open * 1.12 * mouth;
    const r = radiusAt(x);
    for (let j = 0; j < ring; j++) {
      const outer = j < AROUND;
      const t = outer ? j / (AROUND - 1) : 1 - (j - AROUND) / (AROUND - 1);
      const a = gap + t * (Math.PI * 2 - gap * 2);
      const nearLip = Math.pow(Math.abs(t - 0.5) * 2, 7);
      const rr = (outer ? r : Math.max(0.004, r - WALL)) * (1 + open * mouth * 0.2 * nearLip); // lips flare outward
      const px = Math.cos(a) * rr * (1 - 0.1 * open), py = Math.sin(a) * rr * (1 + 0.1 * open * mouth);
      const z = px * Math.cos(seam) - py * Math.sin(seam);
      const y = px * Math.sin(seam) + py * Math.cos(seam);
      pos.setXYZ(i * ring + j, x, y + curveY(x), z);
    }
  }
  pos.needsUpdate = true;
  g.computeVertexNormals();
}

/** A crack drawn once on a canvas: thin at the tips, wide where branches meet, a little ragged. Skin map, glow map, and a height map. */
function crackMaps(): { map: THREE.Texture; glow: THREE.Texture; bump: THREE.Texture } {
  // each branch: points on the 1024 x 512 skin, then the width at its start and at its end
  const branches: [number[][], number, number][] = [
    [[[262, 262], [246, 214], [272, 162], [230, 96], [238, 62]], 21, 2],
    [[[262, 262], [300, 262], [268, 318], [312, 372], [294, 430], [306, 462]], 21, 2],
    [[[246, 214], [190, 236], [166, 280], [138, 292]], 13, 1.5],
    [[[300, 262], [360, 250], [398, 286], [430, 284]], 14, 1.5],
    [[[268, 318], [220, 350], [204, 384]], 11, 1.5],
    [[[272, 162], [318, 150], [338, 122]], 9, 1.5],
    [[[360, 250], [376, 212]], 7, 1], [[[312, 372], [352, 384]], 7, 1], [[[190, 236], [172, 206]], 6, 1],
  ];
  let seed = 7;
  const rand = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }; // same crack every time
  const blobs: [number, number, number][] = [];
  for (const [pts, w0, w1] of branches) {
    const steps = (pts.length - 1) * 26;
    let wob = 0;
    for (let i = 0; i <= steps; i++) {
      const k = Math.min(pts.length - 2, Math.floor(i / 26)), f = i / 26 - k;
      wob = wob * 0.7 + (rand() - 0.5) * 3.4;
      blobs.push([pts[k][0] + (pts[k + 1][0] - pts[k][0]) * f + wob, pts[k][1] + (pts[k + 1][1] - pts[k][1]) * f + wob, (w0 + (w1 - w0) * (i / steps)) * (0.74 + rand() * 0.5) / 2]);
    }
  }
  const make = (bg: string, passes: { color: string; grow: number; blur?: number }[], grain: number, srgb: boolean) => {
    const c = document.createElement("canvas");
    c.width = 1024; c.height = 512;
    const x = c.getContext("2d")!;
    x.fillStyle = bg; x.fillRect(0, 0, c.width, c.height);
    for (let i = 0; i < grain; i++) { // faint pits in the skin
      x.fillStyle = rand() > 0.5 ? "rgb(255 240 210 / .05)" : "rgb(0 0 0 / .16)";
      x.beginPath(); x.arc(rand() * 1024, rand() * 512, 1 + rand() * 4, 0, 7); x.fill();
    }
    for (const p of passes) {
      x.fillStyle = p.color; x.shadowColor = p.color; x.shadowBlur = p.blur ?? 0;
      for (const [a, b, r] of blobs) { const q = r * p.grow; if (q > 0.35) { x.beginPath(); x.arc(a, b, q, 0, 7); x.fill(); } }
    }
    const t = new THREE.CanvasTexture(c);
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  };
  return {
    map: make("#1d1a15", [{ color: "#0b0705", grow: 1.7 }, { color: "#ff5a36", grow: 0.8 }], 2600, true),
    glow: make("#000000", [{ color: "rgb(150 28 6 / .06)", grow: 2.6, blur: 22 }, { color: "#e23a12", grow: 0.85 }, { color: "#ffb15c", grow: 0.4 }], 0, true),
    bump: make("#a0a0a0", [{ color: "rgb(205 205 205 / .25)", grow: 2.3 }, { color: "#202020", grow: 1.15 }], 2600, false),
  };
}

export interface Pod {
  group: THREE.Group;
  /** A second bad seed that lives outside the pod: the one that falls down the page. */
  loose: THREE.Mesh;
  update(pose: PodPose, time: number, showBad: boolean): void;
  /** Where the bad seed sits, in world space. */
  badSeat(out: THREE.Vector3): THREE.Vector3;
  badRadius: number;
}

export function createPod(): Pod {
  const group = new THREE.Group();
  const geo = shellGeometry();
  const shell = new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({
    vertexColors: true, roughness: 0.42, clearcoat: 0.7, clearcoatRoughness: 0.28, side: THREE.DoubleSide, sheen: 0.4, sheenColor: new THREE.Color("#e8f5b0"), sheenRoughness: 0.5,
  }));
  shell.castShadow = shell.receiveShadow = true;
  group.add(shell);

  const stemMat = new THREE.MeshPhysicalMaterial({ color: "#4f9440", roughness: 0.5, clearcoat: 0.5, clearcoatRoughness: 0.35 });
  const end = curveY(HALF);
  const tube = (pts: [number, number, number][], r0: number, r1: number) => {
    const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
    const g = new THREE.TubeGeometry(curve, 48, 1, 14, false);
    const p = g.attributes.position as THREE.BufferAttribute;
    const v = new THREE.Vector3(), c = new THREE.Vector3();
    for (let i = 0; i <= 48; i++) for (let j = 0; j <= 14; j++) {
      const k = i * 15 + j;
      curve.getPointAt(i / 48, c); v.fromBufferAttribute(p, k).sub(c).multiplyScalar(r0 + (r1 - r0) * (i / 48)).add(c);
      p.setXYZ(k, v.x, v.y, v.z);
    }
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, stemMat);
    m.castShadow = true;
    group.add(m);
  };
  tube([[-HALF + 0.12, end - 0.04, 0], [-HALF - 0.3, end + 0.14, 0], [-HALF - 0.72, end + 0.46, 0.04], [-HALF - 1.0, end + 0.92, 0.1]], 0.12, 0.085);
  tube([[HALF - 0.1, end - 0.03, 0], [HALF + 0.2, end + 0.12, 0], [HALF + 0.46, end + 0.4, 0.03], [HALF + 0.42, end + 0.68, 0.06]], 0.055, 0.014);
  // the small leaves where the stem meets the pod
  for (let i = 0; i < 5; i++) {
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.3, 20, 12), stemMat);
    const a = (i / 5) * Math.PI * 2 + 0.4;
    leaf.scale.set(1.25, 0.16, 0.5);
    leaf.position.set(-HALF + 0.2, end - 0.1 + Math.sin(a) * 0.17, Math.cos(a) * 0.17);
    leaf.rotation.set(a, 0, -0.34 * Math.sin(a) - 0.42);
    leaf.castShadow = true;
    group.add(leaf);
  }

  const goodMat = new THREE.MeshPhysicalMaterial({ color: "#a9cf4e", roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.14, sheen: 0.5, sheenColor: new THREE.Color("#f6ffc8") });
  const goldMat = new THREE.MeshPhysicalMaterial({ color: "#f2c230", roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.12 });
  const { map, glow, bump } = crackMaps();
  const badMat = new THREE.MeshPhysicalMaterial({ map, emissive: "#ffffff", emissiveMap: glow, emissiveIntensity: 2.1, bumpMap: bump, bumpScale: 5, roughness: 0.5, clearcoat: 0.6, clearcoatRoughness: 0.26 });
  const ball = new THREE.SphereGeometry(1, 56, 40);
  const seat = (i: number) => new THREE.Vector3(SEEDS_X[i], curveY(SEEDS_X[i]) + 0.06, 0.2);
  const seeds = SEEDS_X.map((_, i) => {
    const m = new THREE.Mesh(ball, i === BAD ? badMat : goodMat);
    m.scale.setScalar(SEEDS_R[i]);
    m.position.copy(seat(i));
    m.castShadow = m.receiveShadow = true;
    group.add(m);
    return m;
  });
  const fresh = new THREE.Mesh(ball, goldMat);
  fresh.castShadow = fresh.receiveShadow = true;
  fresh.scale.setScalar(SEEDS_R[BAD]);
  group.add(fresh);
  const loose = new THREE.Mesh(ball, badMat);
  loose.castShadow = true;

  // the cracks light up the pod and the seeds next to them
  const ember = new THREE.PointLight("#ff5a2c", 0, 3.2, 1.6);
  group.add(ember);

  const home = seat(BAD);
  const facing = -0.1; // turns the crack toward the camera
  let shaped = -1;
  const v = new THREE.Vector3();
  return {
    group, loose, badRadius: SEEDS_R[BAD],
    update(pose, time, showBad) {
      const open = clamp01(pose.open);
      if (Math.abs(open - shaped) > 0.002) { shapeShell(geo, open); shaped = open; }
      seeds.forEach((m, i) => { if (i !== BAD) m.position.y = seat(i).y + Math.sin(time * 1.3 + i * 1.1) * 0.012; });
      const bad = seeds[BAD];
      const e = clamp01(pose.eject);
      bad.visible = showBad && e < 0.999;
      // up and out toward the camera, then away over the right end
      bad.position.set(home.x + e * 3.4, home.y + Math.sin(e * Math.PI * 0.72) * 3.1 + (e === 0 ? Math.sin(time * 9) * 0.008 : 0), home.z + Math.sin(e * Math.PI) * 1.6);
      ember.position.set(bad.position.x, bad.position.y + 0.1, bad.position.z + 0.95);
      ember.intensity = bad.visible ? 5 + Math.sin(time * 2.2) * 1.2 : 0;
      bad.rotation.set(e * 5, facing + e * 3, -e * 6);
      const s = clamp01(pose.swap);
      fresh.visible = s > 0.001;
      fresh.position.set(home.x - (1 - s) * 0.5, home.y + (1 - s) * (1 - s) * 4.2, home.z + Math.sin(s * Math.PI) * 0.9);
    },
    badSeat: (out) => group.localToWorld(out.copy(v.copy(home))),
  };
}

/** Five soft light panels baked into an environment map (no image download), plus one key light with a shadow. */
export function lightScene(renderer: THREE.WebGLRenderer, scene: THREE.Scene): void {
  const room = new THREE.Scene();
  room.background = new THREE.Color("#16301f");
  const panel = (color: string, power: number, w: number, h: number, at: [number, number, number]) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), side: THREE.DoubleSide }));
    m.position.set(...at); m.lookAt(0, 0, 0); room.add(m);
  };
  panel("#fff6dc", 9, 5, 3, [-4, 6, 5]);
  panel("#ffe9b0", 5, 2.4, 6, [8, 2, 1]);
  panel("#d6f7b8", 5.5, 10, 2.4, [1, -6, 4]);
  panel("#ffffff", 7, 9, 0.5, [0, 7, -2]);
  panel("#ffd98a", 4, 2, 4, [-8, 0, -3]);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(room, 0.03).texture;
  scene.environmentIntensity = 0.74;
  pmrem.dispose();
  const key = new THREE.DirectionalLight("#fff1cf", 2.5);
  key.position.set(-4, 8, 9);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.radius = 5;
  key.shadow.bias = -0.0006;
  key.shadow.normalBias = 0.07;
  Object.assign(key.shadow.camera, { left: -7, right: 7, top: 6, bottom: -6, near: 1, far: 30 });
  scene.add(key);
}

export const FOV = 16;
export const CAMERA_Z = 30;

export function makeRenderer(canvas: HTMLCanvasElement, pixelRatio: number): THREE.WebGLRenderer {
  const r = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "high-performance" });
  r.setPixelRatio(pixelRatio);
  r.toneMapping = THREE.ACESFilmicToneMapping;
  r.toneMappingExposure = 1.12;
  r.shadowMap.enabled = true;
  r.shadowMap.type = THREE.PCFShadowMap;
  r.setClearColor(0x000000, 0);
  return r;
}

/** The pod's resting angle on the page. */
export function restAngle(group: THREE.Group): void { group.rotation.set(0.08, -0.16, 0.17); }
