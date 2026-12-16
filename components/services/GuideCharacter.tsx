"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";

/**
 * The PropGuroo guide: a 3D character built in code with three.js (no external model).
 * Default look (Bhargav's reference video, 16 Dec 2026): big curly black hair, full beard, black
 * double-breasted suit over an open white shirt, gold chain. `outfit="tee"` is the first brief:
 * blue t-shirt, black trousers, cream cap with the PropGuroo eyes.
 * He breathes, blinks, follows the pointer with his head, waves when he starts talking, and his mouth,
 * head and right hand move with the voice level from `level()` (0..1).
 * To swap in a sculpted model later, replace `buildGuide` with a GLB loader; the animation hooks stay.
 */

const SKIN = "#A8714F";
const TEE = "#1E4C99";
const PANTS = "#141518";
const CAP = "#EFE3C8";
const HAIR = "#15100D";
const SUIT = "#1A1C21";
const NAVY = "#0E182A";
const GOLD = "#A57B45";

type Rig = {
  root: THREE.Group;
  chest: THREE.Group;
  head: THREE.Group;
  jaw: THREE.Mesh;
  lids: THREE.Mesh[];
  rShoulder: THREE.Group;
  rElbow: THREE.Group;
  lShoulder: THREE.Group;
  lElbow: THREE.Group;
};

function mat(color: string, opts: Partial<THREE.MeshPhysicalMaterialParameters> = {}) {
  return new THREE.MeshPhysicalMaterial({ color, roughness: 0.6, metalness: 0, ...opts });
}

function capsule(r: number, len: number, m: THREE.Material, seg = 24) {
  const mesh = new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 12, seg), m);
  mesh.castShadow = true;
  return mesh;
}

function sphere(r: number, m: THREE.Material, seg = 40) {
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(r, seg, seg), m);
  mesh.castShadow = true;
  return mesh;
}

export type Outfit = "suit" | "tee";

function arm(side: 1 | -1, skin: THREE.Material, cloth: THREE.Material, outfit: Outfit, cuff: THREE.Material) {
  const shoulder = new THREE.Group();
  shoulder.position.set(0.238 * side, 1.47, 0);
  const suit = outfit === "suit";
  // shoulder: tailored pad for the jacket, deltoid for the tee
  const delt = sphere(suit ? 0.074 : 0.082, cloth);
  delt.scale.set(suit ? 1.1 : 1.05, suit ? 0.8 : 1, 0.95);
  if (suit) delt.position.x = -0.012 * side;
  shoulder.add(delt);
  if (!suit) {
    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.066, 0.15, 28, 1, true), cloth);
    sleeve.position.y = -0.1;
    shoulder.add(sleeve);
  }
  // upper arm, forearm (full jacket sleeves for the suit), hand
  const upper = capsule(suit ? 0.062 : 0.054, 0.21, suit ? cloth : skin);
  upper.position.y = -0.17;
  upper.scale.set(1, 1, 0.95);
  shoulder.add(upper);
  const elbow = new THREE.Group();
  elbow.position.y = -0.31;
  shoulder.add(elbow);
  const fore = capsule(suit ? 0.054 : 0.044, suit ? 0.19 : 0.21, suit ? cloth : skin);
  fore.position.y = suit ? -0.12 : -0.13;
  elbow.add(fore);
  if (suit) {
    const c = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.047, 0.022, 24), cuff);
    c.position.y = -0.245;
    elbow.add(c);
  }
  const hand = sphere(0.045, skin);
  hand.scale.set(0.78, 1.3, 0.55);
  hand.position.y = -0.31;
  elbow.add(hand);
  const thumb = capsule(0.014, 0.03, skin);
  thumb.position.set(-0.03 * side, -0.29, 0.02);
  thumb.rotation.z = 0.5 * side;
  elbow.add(thumb);
  return { shoulder, elbow };
}

/** deterministic jitter so the curls look the same on every load */
const jit = (n: number) => {
  const x = Math.sin(n * 91.7) * 43758.5453;
  return x - Math.floor(x) - 0.5;
};

function buildGuide(outfit: Outfit): Rig {
  const suit = outfit === "suit";
  const skin = mat(SKIN, { roughness: 0.5, sheen: 0.25, sheenColor: new THREE.Color("#ff9e7a") });
  const cloth = suit
    ? mat(SUIT, { roughness: 0.62, sheen: 0.5, sheenRoughness: 0.4, sheenColor: new THREE.Color("#4a5060") })
    : mat(TEE, { roughness: 0.82, sheen: 0.35, sheenRoughness: 0.5, sheenColor: new THREE.Color("#6f97e0") });
  cloth.side = THREE.DoubleSide;
  const lapelMat = mat("#24272e", { roughness: 0.3, clearcoat: 0.5 });
  lapelMat.side = THREE.DoubleSide;
  const shirt = mat("#F4F2EE", { roughness: 0.7, sheen: 0.4, sheenColor: new THREE.Color("#ffffff") });
  shirt.side = THREE.DoubleSide;
  const pants = mat(PANTS, { roughness: 0.7 });
  const cap = mat(CAP, { roughness: 0.75, sheen: 0.4, sheenColor: new THREE.Color("#fff6e0") });
  const hair = mat(HAIR, { roughness: 0.75, sheen: 0.6, sheenColor: new THREE.Color("#3a2a20") });
  const dark = mat("#1a1412", { roughness: 0.4 });
  const white = mat("#f7f4ef", { roughness: 0.25, clearcoat: 0.6 });
  const gold = mat("#D4AF6A", { metalness: 0.9, roughness: 0.25 });

  const root = new THREE.Group();

  // legs and hips (black trousers)
  const hips = capsule(0.15, 0.06, pants);
  hips.rotation.z = Math.PI / 2;
  hips.scale.set(0.95, 0.9, 0.68);
  hips.position.y = 0.97;
  root.add(hips);
  for (const s of [-1, 1]) {
    const thigh = capsule(0.078, 0.5, pants);
    thigh.position.set(0.085 * s, 0.62, 0);
    thigh.rotation.z = 0.03 * s;
    root.add(thigh);
  }
  if (!suit) {
    const belt = new THREE.Mesh(new THREE.TorusGeometry(0.152, 0.014, 12, 48), mat("#3a2a20", { roughness: 0.4 }));
    belt.rotation.x = Math.PI / 2;
    belt.scale.set(1, 0.7, 1);
    belt.position.y = 1.04;
    root.add(belt);
  }

  // chest: a V-shaped torso (jacket or tee)
  const chest = new THREE.Group();
  chest.position.y = 1.05;
  root.add(chest);
  const profile = (suit
    ? [
        [0.0, -0.12],
        [0.155, -0.1],
        [0.15, 0.0],
        [0.15, 0.08],
        [0.16, 0.18],
        [0.186, 0.29],
        [0.205, 0.38],
        [0.208, 0.44],
        [0.19, 0.49],
        [0.13, 0.525],
        [0.065, 0.54],
        [0.0, 0.545],
      ]
    : [
        [0.0, -0.02],
        [0.138, 0.0],
        [0.142, 0.08],
        [0.152, 0.18],
        [0.178, 0.29],
        [0.198, 0.38],
        [0.2, 0.44],
        [0.18, 0.49],
        [0.12, 0.525],
        [0.06, 0.54],
        [0.0, 0.545],
      ]
  ).map(([r, y]) => new THREE.Vector2(r, y));
  const torso = new THREE.Mesh(new THREE.LatheGeometry(profile, 64), cloth);
  torso.scale.set(1.28, 1, 0.66);
  torso.castShadow = true;
  chest.add(torso);

  if (suit) {
    // open white shirt in a deep V, gold chain, wide lapels, double-breasted buttons.
    // Each flat piece is laid onto the curved chest: a fine grid clipped to the outline, with every
    // vertex pushed out to the torso surface.
    const rAt = (y: number) => {
      for (let i = 1; i < profile.length; i++)
        if (profile[i].y >= y) {
          const a = profile[i - 1];
          const b = profile[i];
          return a.x + ((b.x - a.x) * (y - a.y)) / (b.y - a.y);
        }
      return 0.05;
    };
    const surfZ = (x: number, y: number) => {
      const r = rAt(y);
      const u = Math.min(0.98, Math.abs(x) / 1.28 / r);
      return 0.66 * r * Math.sqrt(1 - u * u);
    };
    const frontZ = (y: number) => surfZ(0, y);
    // convex outline → fan of triangles, each split 4 times, every vertex laid on the chest
    const patch = (poly: number[][], m: THREE.Material, lift: number, capY = 1) => {
      const cx = poly.reduce((a, p) => a + p[0], 0) / poly.length;
      const cy = poly.reduce((a, p) => a + p[1], 0) / poly.length;
      const verts: number[] = [];
      const split = (A: number[], B: number[], C: number[], d: number) => {
        if (d === 0) {
          for (const [x, y] of [A, B, C]) verts.push(x, y, surfZ(x, Math.min(y, capY)) + lift);
          return;
        }
        const mid = (P: number[], Q: number[]) => [(P[0] + Q[0]) / 2, (P[1] + Q[1]) / 2];
        const ab = mid(A, B), bc = mid(B, C), ca = mid(C, A);
        split(A, ab, ca, d - 1);
        split(ab, B, bc, d - 1);
        split(ca, bc, C, d - 1);
        split(ab, bc, ca, d - 1);
      };
      poly.forEach((p, i) => split([cx, cy], p, poly[(i + 1) % poly.length], 4));
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(verts, 3));
      g.computeVertexNormals();
      chest.add(new THREE.Mesh(g, m));
    };
    patch([[-0.08, 0.53], [0.08, 0.53], [0, 0.2]], shirt, 0.003);
    patch([[-0.034, 0.53], [0.034, 0.53], [0, 0.39]], skin, 0.006);
    for (const sd of [-1, 1]) {
      patch([[0.08 * sd, 0.53], [0, 0.2], [0.04 * sd, 0.2], [0.14 * sd, 0.43], [0.105 * sd, 0.5]], lapelMat, 0.008);
      // shirt collar points spread over the lapels
      patch([[0.03 * sd, 0.545], [0.095 * sd, 0.522], [0.06 * sd, 0.455]], shirt, 0.016, 0.49);
    }
    // gold chain resting in the open collar
    const chain = new THREE.Mesh(new THREE.TorusGeometry(0.048, 0.0024, 6, 48, Math.PI), gold);
    chain.rotation.set(-0.5, 0, Math.PI);
    chain.position.set(0, 0.51, frontZ(0.47) - 0.008);
    chest.add(chain);
    for (const [x, y] of [
      [-0.045, 0.2],
      [0.045, 0.2],
      [-0.045, 0.11],
      [0.045, 0.11],
    ]) {
      const b = sphere(0.009, mat("#0d0d0f", { roughness: 0.2, clearcoat: 1 }), 12);
      b.scale.z = 0.5;
      b.position.set(x, y, frontZ(y) * 0.97 + 0.005);
      chest.add(b);
    }
  } else {
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.012, 10, 32), cloth);
    collar.rotation.x = Math.PI / 2 - 0.25;
    collar.position.set(0, 0.5, 0.01);
    chest.add(collar);
    for (const [x, c] of [
      [-0.012, NAVY],
      [0.012, GOLD],
    ] as const) {
      const eye = new THREE.Mesh(new THREE.TorusGeometry(0.014, 0.004, 8, 24), mat(c));
      eye.position.set(-0.09 + x, 0.39, 0.14);
      chest.add(eye);
    }
  }

  // arms hang from the chest so they follow breathing
  const L = arm(1, skin, cloth, outfit, shirt);
  const R = arm(-1, skin, cloth, outfit, shirt);
  for (const a of [L, R]) {
    a.shoulder.position.y -= 1.05;
    chest.add(a.shoulder);
  }

  // neck + head
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.07, 0.12, 24), skin);
  neck.position.y = 0.53;
  chest.add(neck);
  const head = new THREE.Group();
  head.position.y = 0.6;
  chest.add(head);

  const skull = sphere(0.1, skin, 48);
  skull.scale.set(0.92, 1.12, 1.0);
  skull.position.y = 0.11;
  head.add(skull);
  const jawBlock = sphere(0.078, skin, 40);
  jawBlock.scale.set(0.98, 0.7, 1.0);
  jawBlock.position.set(0, 0.045, 0.016);
  head.add(jawBlock);
  // ears (with small studs, as in the reference)
  for (const s of [-1, 1]) {
    const ear = sphere(0.024, skin);
    ear.scale.set(0.5, 1, 0.8);
    ear.position.set(0.1 * s, 0.1, 0);
    head.add(ear);
    const stud = sphere(0.0045, gold, 10);
    stud.position.set(0.104 * s, 0.083, 0.008);
    head.add(stud);
  }
  const nose = capsule(0.014, 0.03, skin);
  nose.position.set(0, 0.095, 0.112);
  nose.rotation.x = 0.35;
  head.add(nose);
  const lids: THREE.Mesh[] = [];
  for (const s of [-1, 1]) {
    const eye = sphere(0.016, white, 24);
    eye.position.set(0.037 * s, 0.13, 0.093);
    eye.scale.set(1, 0.72, 0.6);
    head.add(eye);
    const iris = sphere(0.009, mat("#2a1a12", { roughness: 0.2, clearcoat: 1 }), 20);
    iris.position.set(0.037 * s, 0.13, 0.103);
    head.add(iris);
    const lid = sphere(0.0175, skin, 24);
    lid.position.set(0.037 * s, 0.137, 0.094);
    lid.scale.set(1, 0.05, 0.65);
    head.add(lid);
    lids.push(lid);
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.011, 0.014), hair);
    brow.position.set(0.039 * s, 0.16, 0.1);
    brow.rotation.z = -0.1 * s;
    head.add(brow);
  }

  // full beard: a dark shell over the lower face, with a moustache; the mouth sits in front of it
  const beard = new THREE.Mesh(new THREE.SphereGeometry(0.083, 40, 24, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5), hair);
  beard.scale.set(1.02, 0.95, 1.06);
  beard.position.set(0, 0.075, 0.018);
  head.add(beard);
  for (let i = 0; i < 40; i++) {
    // a few curls so the beard edge is not a hard line
    const a = (i / 40) * Math.PI * 1.1 - Math.PI * 0.55;
    const c = sphere(0.012 + jit(i) * 0.004, hair, 8);
    c.position.set(Math.sin(a) * 0.08, 0.035 + Math.cos(a) * -0.045 + jit(i + 7) * 0.01, Math.cos(a) * 0.075 + 0.015);
    head.add(c);
  }
  const moustache = capsule(0.011, 0.04, hair, 12);
  moustache.rotation.z = Math.PI / 2;
  moustache.position.set(0, 0.073, 0.108);
  head.add(moustache);
  const jaw = sphere(0.02, dark, 24);
  jaw.scale.set(1.25, 0.15, 0.4);
  jaw.position.set(0, 0.058, 0.112);
  head.add(jaw);
  const lip = new THREE.Mesh(new THREE.TorusGeometry(0.02, 0.004, 8, 24, Math.PI * 0.7), mat("#7a3e34"));
  lip.rotation.z = Math.PI + Math.PI * 0.15;
  lip.position.set(0, 0.068, 0.112);
  head.add(lip);

  if (suit) {
    // big curly hair: clusters of curls over the crown, sides and back
    const base = sphere(0.104, hair, 40);
    base.scale.set(0.98, 0.95, 1.02);
    base.position.set(0, 0.155, -0.012);
    head.add(base);
    let k = 0;
    for (let ring = 0; ring < 7; ring++) {
      const theta = (ring / 7) * Math.PI * 0.62; // from the top down
      const count = Math.max(6, Math.round(26 * Math.sin(theta + 0.25)));
      for (let i = 0; i < count; i++) {
        k++;
        const phi = (i / count) * Math.PI * 2 + ring * 0.4;
        // keep the forehead clear: skip curls low on the front
        const front = Math.cos(phi) > 0.55 && theta > Math.PI * 0.32;
        if (front) continue;
        const r = 0.118 + jit(k) * 0.012;
        const c = sphere(0.03 + jit(k + 3) * 0.008, hair, 10);
        c.position.set(Math.sin(theta) * Math.sin(phi) * r * 1.05, 0.18 + Math.cos(theta) * r * 0.85, Math.sin(theta) * Math.cos(phi) * r - 0.01);
        head.add(c);
      }
    }
    // fringe curls falling over the forehead
    for (let i = 0; i < 7; i++) {
      const c = sphere(0.022 + jit(i + 50) * 0.005, hair, 10);
      c.position.set(-0.06 + i * 0.02, 0.215 + jit(i + 60) * 0.01, 0.09 + jit(i + 70) * 0.006);
      head.add(c);
    }
  } else {
    const hairBack = sphere(0.102, hair, 40);
    hairBack.scale.set(0.96, 0.85, 1.0);
    hairBack.position.set(0, 0.15, -0.02);
    head.add(hairBack);
    const crown = new THREE.Mesh(new THREE.SphereGeometry(0.118, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), cap);
    crown.scale.set(1, 0.72, 1.05);
    crown.position.y = 0.17;
    head.add(crown);
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.008, 40, 1, false, -Math.PI / 2.6, Math.PI / 1.3), cap);
    brim.scale.set(1.05, 1, 1.25);
    brim.position.set(0, 0.155, 0.07);
    brim.rotation.x = 0.12;
    head.add(brim);
    for (const [x, c] of [
      [-0.016, NAVY],
      [0.016, GOLD],
    ] as const) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.017, 0.005, 8, 24), mat(c, { roughness: 0.4 }));
      ring.position.set(x, 0.205, 0.103);
      ring.rotation.x = -0.45;
      head.add(ring);
    }
  }
  return { root, chest, head, jaw, lids, rShoulder: R.shoulder, rElbow: R.elbow, lShoulder: L.shoulder, lElbow: L.elbow };
}

export default function GuideCharacter({ level, talking, outfit = "suit", className = "" }: { level: () => number; talking: boolean; outfit?: Outfit; className?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const talkingRef = useRef(talking);
  talkingRef.current = talking;
  const levelRef = useRef(level);
  levelRef.current = level;

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.9;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    el.appendChild(renderer.domElement);
    renderer.domElement.style.display = "block";

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(24, 1, 0.1, 20);
    camera.position.set(0.3, 1.5, 3.9);
    camera.lookAt(0, 1.32, 0);

    // light: warm key, cool rim, soft fill
    scene.add(new THREE.HemisphereLight("#fff4e6", "#8c7a64", 0.55));
    const key = new THREE.DirectionalLight("#ffe6c9", 2.2);
    key.position.set(1.6, 2.6, 2.2);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.bias = -0.0004;
    key.shadow.normalBias = 0.02;
    scene.add(key);
    const rim = new THREE.DirectionalLight("#9cc0ff", 3.2);
    rim.position.set(-2, 2, -1.5);
    scene.add(rim);
    const fill = new THREE.DirectionalLight("#ffffff", 0.35);
    fill.position.set(-1.5, 1, 2);
    scene.add(fill);

    const rig = buildGuide(outfit);
    rig.root.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).receiveShadow = true;
    });
    scene.add(rig.root);

    const resize = () => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      renderer.setSize(w, h, false);
      renderer.domElement.style.width = "100%";
      renderer.domElement.style.height = "100%";
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(el);

    // head follows the pointer
    const look = { x: 0, y: 0 };
    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      look.x = Math.max(-1, Math.min(1, (e.clientX - (r.left + r.width / 2)) / (r.width * 1.5)));
      look.y = Math.max(-1, Math.min(1, (e.clientY - (r.top + r.height * 0.25)) / (r.height * 1.5)));
    };
    window.addEventListener("pointermove", onMove);

    let visible = true;
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    io.observe(el);

    const clock = new THREE.Clock();
    let raf = 0;
    let mouth = 0;
    let wave = 0;
    let wasTalking = false;
    let nextBlink = 2;
    let gesture = 0;

    const tick = () => {
      raf = requestAnimationFrame(tick);
      if (!visible) return;
      const dt = Math.min(clock.getDelta(), 0.05);
      const t = clock.elapsedTime;
      const talk = talkingRef.current;
      if (talk && !wasTalking) wave = 2.2; // wave hello as he starts
      wasTalking = talk;
      wave = Math.max(0, wave - dt);
      const lv = talk ? Math.min(1, levelRef.current()) : 0;
      mouth += (lv - mouth) * Math.min(1, dt * 18);
      gesture += ((talk ? 1 : 0) - gesture) * Math.min(1, dt * 2.5);

      const still = reduce ? 0 : 1;
      // breathing and a slight confident sway
      rig.chest.scale.set(1 + 0.008 * Math.sin(t * 1.6) * still, 1 + 0.012 * Math.sin(t * 1.6) * still, 1);
      rig.root.rotation.y = (0.12 + 0.03 * Math.sin(t * 0.5)) * still - 0.06;
      rig.root.position.y = 0.004 * Math.sin(t * 1.6) * still;

      // head: look at the pointer, nod a little with speech
      rig.head.rotation.y += (look.x * 0.5 - 0.1 - rig.head.rotation.y) * Math.min(1, dt * 4);
      rig.head.rotation.x += (look.y * 0.25 + mouth * 0.06 * Math.sin(t * 9) - rig.head.rotation.x) * Math.min(1, dt * 5);
      rig.head.rotation.z = 0.03 * Math.sin(t * 0.7) * still;

      // mouth opens with the voice
      rig.jaw.scale.y = 0.15 + mouth * 0.75;
      rig.jaw.position.y = 0.055 - mouth * 0.006;

      // blink
      nextBlink -= dt;
      const lid = nextBlink < 0.12 ? 1 : 0.05;
      if (nextBlink < 0) nextBlink = 2.5 + Math.random() * 3;
      for (const l of rig.lids) l.scale.y = lid;

      // arms: relaxed, left hand on hip-ish; right hand waves, then talks with small gestures
      rig.lShoulder.rotation.set(0.05, 0, 0.2);
      rig.lElbow.rotation.set(-0.55, 0, -0.5);
      const w = Math.min(1, wave / 0.4) * (wave > 0 ? 1 : 0);
      const talkArm = gesture * (0.5 + 0.12 * Math.sin(t * 3.1) + mouth * 0.15);
      rig.rShoulder.rotation.set(-talkArm * 0.9 - w * 0.4, 0, -0.18 - w * 2.4);
      rig.rElbow.rotation.set(-talkArm * 1.1 - w * 0.2, 0, -w * (0.6 + 0.35 * Math.sin(t * 12)));

      renderer.render(scene, camera);
    };
    tick();

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      window.removeEventListener("pointermove", onMove);
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        if (m.isMesh) {
          m.geometry.dispose();
          (Array.isArray(m.material) ? m.material : [m.material]).forEach((x) => x.dispose());
        }
      });
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [outfit]);

  return <div ref={box} className={`size-full ${className}`} aria-hidden />;
}
