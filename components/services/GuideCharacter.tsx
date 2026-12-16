"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";

/**
 * The PropGuroo guide: an original 3D character built in code with three.js (no external model).
 * Blue t-shirt, black trousers, cream cap with the PropGuroo eyes. Confident, heroic build.
 * He breathes, blinks, follows the pointer with his head, waves when he starts talking, and his mouth,
 * head and right hand move with the voice level from `level()` (0..1).
 * To swap in a sculpted model later, replace `buildGuide` with a GLB loader; the animation hooks stay.
 */

const SKIN = "#C98E6A";
const TEE = "#1E4C99";
const PANTS = "#141518";
const CAP = "#EFE3C8";
const HAIR = "#3B2A20";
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

function arm(side: 1 | -1, skin: THREE.Material, tee: THREE.Material) {
  const shoulder = new THREE.Group();
  shoulder.position.set(0.238 * side, 1.47, 0);
  // deltoid + short sleeve
  const delt = sphere(0.082, tee);
  delt.scale.set(1.05, 1, 0.95);
  shoulder.add(delt);
  const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.066, 0.15, 28, 1, true), tee);
  sleeve.position.y = -0.1;
  (sleeve.material as THREE.Material).side = THREE.DoubleSide;
  shoulder.add(sleeve);
  // upper arm (bicep), forearm, hand
  const upper = capsule(0.054, 0.21, skin);
  upper.position.y = -0.17;
  upper.scale.set(1, 1, 0.95);
  shoulder.add(upper);
  const elbow = new THREE.Group();
  elbow.position.y = -0.31;
  shoulder.add(elbow);
  const fore = capsule(0.044, 0.21, skin);
  fore.position.y = -0.13;
  elbow.add(fore);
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

function buildGuide(): Rig {
  const skin = mat(SKIN, { roughness: 0.5, sheen: 0.25, sheenColor: new THREE.Color("#ff9e7a") });
  const tee = mat(TEE, { roughness: 0.82, sheen: 0.35, sheenRoughness: 0.5, sheenColor: new THREE.Color("#6f97e0") });
  const pants = mat(PANTS, { roughness: 0.7 });
  const cap = mat(CAP, { roughness: 0.75, sheen: 0.4, sheenColor: new THREE.Color("#fff6e0") });
  const hair = mat(HAIR, { roughness: 0.7 });
  const dark = mat("#1a1412", { roughness: 0.4 });
  const white = mat("#f7f4ef", { roughness: 0.25, clearcoat: 0.6 });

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
  const belt = new THREE.Mesh(new THREE.TorusGeometry(0.152, 0.014, 12, 48), mat("#3a2a20", { roughness: 0.4 }));
  belt.rotation.x = Math.PI / 2;
  belt.scale.set(1, 0.7, 1);
  belt.position.y = 1.04;
  root.add(belt);
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.032, 0.01), mat(GOLD, { metalness: 0.8, roughness: 0.3 }));
  buckle.position.set(0, 1.04, 0.108);
  root.add(buckle);

  // chest: a V-shaped torso in the blue tee
  const chest = new THREE.Group();
  chest.position.y = 1.05;
  root.add(chest);
  // tapered torso: a lathe profile (waist → broad chest → shoulders), flattened front to back
  const profile = [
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
  ].map(([r, y]) => new THREE.Vector2(r, y));
  const torso = new THREE.Mesh(new THREE.LatheGeometry(profile, 64), tee);
  torso.scale.set(1.28, 1, 0.66);
  torso.castShadow = true;
  chest.add(torso);
  // collar + small PropGuroo mark on the chest
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.012, 10, 32), tee);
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

  // arms hang from the chest so they follow breathing
  const L = arm(1, skin, tee);
  const R = arm(-1, skin, tee);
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
  // strong jaw and chin
  const jawBlock = sphere(0.078, skin, 40);
  jawBlock.scale.set(0.98, 0.7, 1.0);
  jawBlock.position.set(0, 0.045, 0.016);
  head.add(jawBlock);
  const chin = sphere(0.03, skin);
  chin.scale.set(1.3, 0.9, 0.9);
  chin.position.set(0, 0.012, 0.082);
  head.add(chin);
  // ears
  for (const s of [-1, 1]) {
    const ear = sphere(0.024, skin);
    ear.scale.set(0.5, 1, 0.8);
    ear.position.set(0.1 * s, 0.1, 0);
    head.add(ear);
  }
  // nose
  const nose = capsule(0.013, 0.028, skin);
  nose.position.set(0, 0.095, 0.112);
  nose.rotation.x = 0.35;
  head.add(nose);
  // eyes, irises, lids for blinking, brows
  const lids: THREE.Mesh[] = [];
  for (const s of [-1, 1]) {
    const eye = sphere(0.016, white, 24);
    eye.position.set(0.037 * s, 0.13, 0.093);
    eye.scale.set(1, 0.75, 0.6);
    head.add(eye);
    const iris = sphere(0.0085, mat("#3d5a7a", { roughness: 0.2, clearcoat: 1 }), 20);
    iris.position.set(0.037 * s, 0.13, 0.103);
    head.add(iris);
    const lid = sphere(0.0175, skin, 24);
    lid.position.set(0.037 * s, 0.137, 0.094);
    lid.scale.set(1, 0.05, 0.65);
    head.add(lid);
    lids.push(lid);
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.008, 0.012), hair);
    brow.position.set(0.039 * s, 0.158, 0.1);
    brow.rotation.z = -0.12 * s;
    head.add(brow);
  }
  // mouth: a dark opening that the voice opens, with a smile line
  const jaw = sphere(0.022, dark, 24);
  jaw.scale.set(1.25, 0.15, 0.4);
  jaw.position.set(0, 0.055, 0.1);
  head.add(jaw);
  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.026, 0.0035, 8, 24, Math.PI * 0.7), mat("#8a4a3c"));
  smile.rotation.z = Math.PI + Math.PI * 0.15;
  smile.position.set(0, 0.07, 0.1);
  head.add(smile);
  // hair showing below the cap, and short sideburns
  const hairBack = sphere(0.102, hair, 40);
  hairBack.scale.set(0.96, 0.85, 1.0);
  hairBack.position.set(0, 0.15, -0.02);
  head.add(hairBack);

  // cream cap with a curved brim and the PropGuroo eyes on the front
  const crown = new THREE.Mesh(new THREE.SphereGeometry(0.118, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), cap);
  crown.scale.set(1, 0.72, 1.05);
  crown.position.y = 0.17;
  head.add(crown);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.119, 0.119, 0.025, 48, 1, true), cap);
  band.position.y = 0.16;
  band.scale.z = 1.05;
  (band.material as THREE.Material).side = THREE.DoubleSide;
  head.add(band);
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.008, 40, 1, false, -Math.PI / 2.6, Math.PI / 1.3), cap);
  brim.scale.set(1.05, 1, 1.25);
  brim.position.set(0, 0.155, 0.07);
  brim.rotation.x = 0.12;
  head.add(brim);
  const button = sphere(0.012, cap);
  button.position.y = 0.255;
  head.add(button);
  for (const [x, c] of [
    [-0.016, NAVY],
    [0.016, GOLD],
  ] as const) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.017, 0.005, 8, 24), mat(c, { roughness: 0.4 }));
    ring.position.set(x, 0.205, 0.103);
    ring.rotation.x = -0.45;
    head.add(ring);
  }
  return { root, chest, head, jaw, lids, rShoulder: R.shoulder, rElbow: R.elbow, lShoulder: L.shoulder, lElbow: L.elbow };
}

export default function GuideCharacter({ level, talking, className = "" }: { level: () => number; talking: boolean; className?: string }) {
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
    const rim = new THREE.DirectionalLight("#9cc0ff", 2.2);
    rim.position.set(-2, 2, -1.5);
    scene.add(rim);
    const fill = new THREE.DirectionalLight("#ffffff", 0.35);
    fill.position.set(-1.5, 1, 2);
    scene.add(fill);

    const rig = buildGuide();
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
  }, []);

  return <div ref={box} className={`size-full ${className}`} aria-hidden />;
}
