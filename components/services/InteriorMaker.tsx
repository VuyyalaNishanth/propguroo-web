"use client";

import { motion } from "framer-motion";
import { useRef, useState, type CSSProperties, type ReactNode } from "react";
import ServiceEnquiry from "./ServiceEnquiry";
import { ICheck } from "@/components/ui/Icons";

/*
 * PropGuroo 3D maker (v1): a CSS 3D room the buyer dresses up — room, style, wall colour, floor, add-ons —
 * and drags to turn. The picks go to the interiors team with the enquiry (15% off for PropGuroo buyers).
 * Plain CSS transforms, no WebGL, so it runs on any phone.
 */

type RoomKey = "living" | "bedroom" | "kitchen" | "study";
type StyleKey = "warm" | "minimal" | "classic" | "earthy";
type FloorKey = "wood" | "marble" | "tile" | "terracotta";

const ROOMS: { key: RoomKey; label: string }[] = [
  { key: "living", label: "Living room" },
  { key: "bedroom", label: "Bedroom" },
  { key: "kitchen", label: "Kitchen" },
  { key: "study", label: "Study" },
];
const STYLES: Record<StyleKey, { label: string; wood: string; woodDark: string; fabric: string; accent: string; metal: string }> = {
  warm: { label: "Warm wood", wood: "#b07a4f", woodDark: "#8a5a36", fabric: "#d9c6a8", accent: "#c2633a", metal: "#c9a25c" },
  minimal: { label: "Modern minimal", wood: "#e9e4dc", woodDark: "#c9c2b6", fabric: "#9aa0a3", accent: "#2b2a28", metal: "#9a9a9a" },
  classic: { label: "Classic", wood: "#6b4128", woodDark: "#4b2b19", fabric: "#2f4a5f", accent: "#a57b45", metal: "#c9a25c" },
  earthy: { label: "Earthy boho", wood: "#c49a6c", woodDark: "#9c7448", fabric: "#6f8462", accent: "#c2633a", metal: "#7a5c43" },
};
const WALLS = [
  { label: "Limewash", c: "#f1ece3" },
  { label: "Sand", c: "#e6d5bb" },
  { label: "Sage", c: "#cdd6c4" },
  { label: "Clay", c: "#e2b9a0" },
  { label: "Dusk blue", c: "#c6cfda" },
  { label: "Charcoal", c: "#5a5854" },
];
const FLOORS: Record<FloorKey, { label: string; bg: string }> = {
  wood: { label: "Wooden", bg: "repeating-linear-gradient(90deg,#b98b5f 0 38px,#a97b51 38px 40px),linear-gradient(#b98b5f,#b98b5f)" },
  marble: { label: "Marble", bg: "radial-gradient(circle at 30% 20%,#ffffff 0,transparent 40%),radial-gradient(circle at 70% 80%,#e9e6e1 0,transparent 45%),linear-gradient(135deg,#f4f2ee,#dcd8d1)" },
  tile: { label: "Matte tiles", bg: "repeating-linear-gradient(0deg,#c9c4bb 0 2px,transparent 2px 60px),repeating-linear-gradient(90deg,#c9c4bb 0 2px,transparent 2px 60px),linear-gradient(#e7e2d9,#e7e2d9)" },
  terracotta: { label: "Terracotta", bg: "repeating-linear-gradient(0deg,#a95a39 0 2px,transparent 2px 48px),repeating-linear-gradient(90deg,#a95a39 0 2px,transparent 2px 48px),linear-gradient(#c87150,#c87150)" },
};
const ADDONS = [
  { key: "ceiling", label: "False ceiling with cove lights" },
  { key: "panel", label: "Feature wall panelling" },
  { key: "plants", label: "Indoor plants" },
  { key: "rug", label: "Rug" },
] as const;
type AddonKey = (typeof ADDONS)[number]["key"];

/* ---------- CSS 3D primitives (floor = X/Y plane, Z = up) ---------- */

const W = 420; // room width (x)
const D = 360; // room depth (y)
const H = 210; // wall height (z)

function shade(hex: string, f: number) {
  const n = parseInt(hex.slice(1), 16);
  const ch = (v: number) => Math.max(0, Math.min(255, Math.round(v * f)));
  // returns hex so a shaded colour can be shaded again
  return `#${[ch(n >> 16), ch((n >> 8) & 255), ch(n & 255)].map((v) => v.toString(16).padStart(2, "0")).join("")}`;
}

/** a solid box standing on the floor at (x, y), size w × d × h */
function Box({ x, y, z = 0, w, d, h, color, top, radius = 2 }: { x: number; y: number; z?: number; w: number; d: number; h: number; color: string; top?: string; radius?: number }) {
  const face = (style: CSSProperties) => <div style={{ position: "absolute", left: 0, top: 0, transformOrigin: "0 0", borderRadius: radius, ...style }} />;
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, height: d, transformStyle: "preserve-3d", transform: `translateZ(${z}px)`, transition: "all .5s" }}>
      {face({ width: w, height: d, background: top ?? shade(color, 1.08), transform: `translateZ(${h}px)` })}
      {face({ width: w, height: h, background: shade(color, 0.86), transform: `translateY(${d}px) rotateX(90deg)` })}
      {face({ width: w, height: h, background: shade(color, 0.8), transform: `rotateX(90deg)` })}
      {face({ width: h, height: d, background: shade(color, 0.72), transform: `translateX(${w}px) rotateY(-90deg)` })}
      {face({ width: h, height: d, background: shade(color, 0.78), transform: `rotateY(-90deg)` })}
    </div>
  );
}

function Plant({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <>
      <Box x={x} y={y} w={26 * s} d={26 * s} h={28 * s} color="#d8c3a5" />
      <Box x={x - 6 * s} y={y - 6 * s} z={28 * s} w={38 * s} d={38 * s} h={46 * s} color="#5f7a52" radius={18} />
      <Box x={x} y={y} z={74 * s} w={26 * s} d={26 * s} h={24 * s} color="#6f8a5f" radius={12} />
    </>
  );
}

function Furniture({ room, st, add }: { room: RoomKey; st: (typeof STYLES)[StyleKey]; add: Set<AddonKey> }) {
  const items: ReactNode[] = [];
  if (add.has("rug") && room !== "kitchen") items.push(<Box key="rug" x={110} y={120} w={220} d={150} h={2} color={st.accent} top={`repeating-linear-gradient(90deg,${shade(st.accent, 1)} 0 14px,${shade(st.accent, 0.85)} 14px 28px)`} radius={6} />);
  if (room === "living") {
    items.push(
      <Box key="sofa-base" x={90} y={20} w={250} d={80} h={34} color={st.fabric} />,
      <Box key="sofa-back" x={90} y={14} z={0} w={250} d={22} h={78} color={shade(st.fabric, 0.94)} />,
      <Box key="sofa-arm1" x={84} y={20} w={22} d={80} h={52} color={shade(st.fabric, 0.92)} />,
      <Box key="sofa-arm2" x={324} y={20} w={22} d={80} h={52} color={shade(st.fabric, 0.92)} />,
      <Box key="table" x={160} y={150} w={110} d={64} h={34} color={st.wood} />,
      <Box key="tv-unit" x={120} y={322} w={200} d={34} h={40} color={st.woodDark} />,
      <Box key="tv" x={150} y={334} z={40} w={140} d={6} h={78} color="#1d1d1d" />,
      <Box key="lamp" x={370} y={40} w={10} d={10} h={130} color={st.metal} />,
      <Box key="lamp-shade" x={356} y={26} z={130} w={38} d={38} h={30} color="#f6e7c8" radius={14} />
    );
  }
  if (room === "bedroom") {
    items.push(
      <Box key="bed" x={110} y={30} w={210} d={230} h={40} color={st.woodDark} />,
      <Box key="mattress" x={116} y={36} z={40} w={198} d={218} h={18} color="#f4f1ec" />,
      <Box key="duvet" x={116} y={120} z={58} w={198} d={134} h={6} color={st.fabric} />,
      <Box key="pillow1" x={130} y={48} z={58} w={74} d={38} h={14} color="#ffffff" radius={8} />,
      <Box key="pillow2" x={226} y={48} z={58} w={74} d={38} h={14} color="#ffffff" radius={8} />,
      <Box key="headboard" x={104} y={14} w={222} d={18} h={120} color={st.wood} />,
      <Box key="side1" x={56} y={20} w={46} d={42} h={48} color={st.wood} />,
      <Box key="side2" x={330} y={20} w={46} d={42} h={48} color={st.wood} />,
      <Box key="wardrobe" x={6} y={130} w={56} d={200} h={210} color={st.wood} />
    );
  }
  if (room === "kitchen") {
    items.push(
      <Box key="counter-back" x={6} y={6} w={408} d={64} h={88} color={st.wood} top="#e9e4dc" />,
      <Box key="counter-side" x={6} y={70} w={64} d={200} h={88} color={st.wood} top="#e9e4dc" />,
      <Box key="hob" x={160} y={18} z={88} w={70} d={40} h={3} color="#1d1d1d" />,
      <Box key="upper" x={6} y={6} z={150} w={300} d={40} h={70} color={st.woodDark} />,
      <Box key="tall" x={340} y={6} w={74} d={64} h={220} color={st.woodDark} />,
      <Box key="island" x={150} y={170} w={180} d={90} h={88} color={st.fabric} top="#f4f2ee" />,
      <Box key="stool1" x={170} y={276} w={34} d={34} h={60} color={st.metal} radius={16} />,
      <Box key="stool2" x={250} y={276} w={34} d={34} h={60} color={st.metal} radius={16} />
    );
  }
  if (room === "study") {
    items.push(
      <Box key="desk" x={110} y={14} w={220} d={80} h={72} color={st.wood} />,
      <Box key="monitor" x={190} y={24} z={72} w={70} d={6} h={46} color="#1d1d1d" />,
      <Box key="chair" x={196} y={120} w={56} d={56} h={44} color={st.fabric} radius={8} />,
      <Box key="chair-back" x={196} y={168} z={0} w={56} d={10} h={100} color={shade(st.fabric, 0.9)} radius={6} />,
      <Box key="shelf" x={6} y={110} w={40} d={220} h={200} color={st.woodDark} />,
      <Box key="books1" x={14} y={130} z={110} w={30} d={60} h={40} color={st.accent} />,
      <Box key="books2" x={14} y={220} z={60} w={30} d={70} h={36} color={shade(st.fabric, 0.8)} />
    );
  }
  if (add.has("plants")) items.push(<Plant key="p1" x={room === "kitchen" ? 360 : 372} y={room === "bedroom" ? 290 : 300} />, <Plant key="p2" x={28} y={20} s={0.8} />);
  return <>{items}</>;
}

function Room({ room, style, wall, floor, add, yaw }: { room: RoomKey; style: StyleKey; wall: string; floor: FloorKey; add: Set<AddonKey>; yaw: number }) {
  const st = STYLES[style];
  const panel = add.has("panel") ? `repeating-linear-gradient(90deg,${shade(st.wood, 1)} 0 26px,${shade(st.wood, 0.85)} 26px 30px)` : undefined;
  return (
    <div className="relative mx-auto" style={{ width: W, height: D, perspective: 1600 }}>
      <div style={{ position: "absolute", inset: 0, transformStyle: "preserve-3d", transform: `translateY(40px) rotateX(58deg) rotateZ(${yaw}deg)`, transition: "transform .2s" }}>
        {/* floor */}
        <div style={{ position: "absolute", inset: 0, background: FLOORS[floor].bg, boxShadow: "0 30px 60px -20px rgba(0,0,0,.35)", transition: "background .5s" }} />
        {/* back wall (y = 0) */}
        <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H, transformOrigin: "0 0", transform: "rotateX(90deg)", background: `linear-gradient(180deg, ${wall}, ${shade(wall, 0.92)})`, transition: "background .5s" }}>
          {panel && <div style={{ position: "absolute", left: W * 0.2, width: W * 0.6, top: 0, height: H, background: panel }} />}
          {room !== "kitchen" && <div style={{ position: "absolute", left: W * 0.62, top: H * 0.28, width: 70, height: 90, background: "linear-gradient(160deg,#cfe3ee,#9fc0d4)", border: `6px solid ${st.woodDark}` }} />}
          {add.has("ceiling") && <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 16, background: "linear-gradient(0deg,#fffaf0,rgba(255,236,190,.0))", boxShadow: "0 0 40px 14px rgba(255,214,140,.55)" }} />}
        </div>
        {/* left wall (x = 0), cut down to half height like a dollhouse so the room stays in view */}
        <div style={{ position: "absolute", left: 0, top: 0, width: H * 0.45, height: D, transformOrigin: "0 0", transform: "rotateY(-90deg)", background: `linear-gradient(90deg, ${shade(wall, 0.84)}, ${shade(wall, 0.78)})`, transition: "background .5s" }}>
          <div style={{ position: "absolute", top: 0, bottom: 0, right: 0, width: 6, background: shade(wall, 0.7) }} />
        </div>
        <Furniture room={room} st={st} add={add} />
      </div>
    </div>
  );
}

const pill = (on: boolean) =>
  `rounded-full border px-3.5 py-2 text-[13.5px] font-medium transition ${on ? "border-charcoal bg-charcoal text-limewash" : "border-charcoal/15 bg-white text-charcoal hover:border-charcoal/40"}`;

export default function InteriorMaker() {
  const [room, setRoom] = useState<RoomKey>("living");
  const [style, setStyle] = useState<StyleKey>("warm");
  const [wall, setWall] = useState(WALLS[0].c);
  const [floor, setFloor] = useState<FloorKey>("wood");
  const [add, setAdd] = useState<Set<AddonKey>>(new Set(["rug", "plants"]));
  const [yaw, setYaw] = useState(-38);
  const drag = useRef<{ x: number; yaw: number } | null>(null);
  const formRef = useRef<HTMLDivElement>(null);

  const toggle = (k: AddonKey) => setAdd((s) => (s.has(k) ? new Set([...s].filter((x) => x !== k)) : new Set([...s, k])));
  const wallName = WALLS.find((w) => w.c === wall)?.label;
  const summary = `3D maker picks: ${ROOMS.find((r) => r.key === room)!.label}, ${STYLES[style].label} style, ${wallName} walls, ${FLOORS[floor].label} floor${add.size ? `, add-ons: ${ADDONS.filter((a) => add.has(a.key)).map((a) => a.label.toLowerCase()).join(", ")}` : ""}`;

  return (
    <div className="grid gap-8 lg:grid-cols-[1.35fr_1fr] lg:gap-10">
      <div className="min-w-0">
        <div
          className="relative touch-pan-y select-none overflow-hidden rounded-[26px] bg-gradient-to-b from-[#3a3631] to-[#24221f] pb-6 pt-2 ring-1 ring-charcoal/5"
          onPointerDown={(e) => (drag.current = { x: e.clientX, yaw })}
          onPointerMove={(e) => drag.current && setYaw(Math.max(-80, Math.min(0, drag.current.yaw + (e.clientX - drag.current.x) * 0.25)))}
          onPointerUp={() => (drag.current = null)}
          onPointerLeave={() => (drag.current = null)}
          style={{ cursor: "grab" }}
        >
          <div className="pointer-events-none flex justify-between px-5 pt-3 text-[12.5px] text-white/60">
            <span>Drag to turn the room</span>
            <span className="rounded-full bg-terracotta px-2.5 py-0.5 font-semibold text-white">15% off</span>
          </div>
          <div className="flex origin-top justify-center max-sm:scale-[0.78] max-[380px]:scale-[0.7]" style={{ height: 470 }}>
            <div className="shrink-0 pt-10">
              <Room room={room} style={style} wall={wall} floor={floor} add={add} yaw={yaw} />
            </div>
          </div>
          <div className="mx-auto -mt-8 flex max-w-[320px] items-center gap-3 px-5 sm:-mt-2">
            <span className="text-[12px] text-white/60">Turn</span>
            <input type="range" min={-80} max={0} value={yaw} onChange={(e) => setYaw(Number(e.target.value))} className="w-full accent-terracotta" aria-label="Turn the room" />
          </div>
        </div>
        <p className="mt-3 text-[12.5px] text-charcoal/55">A quick concept to show your taste. A designer measures your home and makes the full 3D design for your quote.</p>
      </div>

      <div className="space-y-6">
        <Group n={1} title="Room">
          {ROOMS.map((r) => (
            <button key={r.key} type="button" aria-pressed={room === r.key} onClick={() => setRoom(r.key)} className={pill(room === r.key)}>
              {r.label}
            </button>
          ))}
        </Group>
        <Group n={2} title="Style">
          {(Object.keys(STYLES) as StyleKey[]).map((k) => (
            <button key={k} type="button" aria-pressed={style === k} onClick={() => setStyle(k)} className={`${pill(style === k)} inline-flex items-center gap-2`}>
              <span className="flex">
                {[STYLES[k].wood, STYLES[k].fabric, STYLES[k].accent].map((c) => (
                  <span key={c} className="-ml-1 size-3.5 rounded-full ring-2 ring-white first:ml-0" style={{ background: c }} />
                ))}
              </span>
              {STYLES[k].label}
            </button>
          ))}
        </Group>
        <Group n={3} title="Wall colour">
          {WALLS.map((w) => (
            <button key={w.c} type="button" aria-pressed={wall === w.c} aria-label={w.label} title={w.label} onClick={() => setWall(w.c)} className={`grid size-10 place-items-center rounded-full ring-2 transition ${wall === w.c ? "ring-charcoal" : "ring-charcoal/10 hover:ring-charcoal/40"}`} style={{ background: w.c }}>
              {wall === w.c && <ICheck size={16} className={w.label === "Charcoal" ? "text-white" : "text-charcoal"} />}
            </button>
          ))}
        </Group>
        <Group n={4} title="Flooring">
          {(Object.keys(FLOORS) as FloorKey[]).map((k) => (
            <button key={k} type="button" aria-pressed={floor === k} onClick={() => setFloor(k)} className={`${pill(floor === k)} inline-flex items-center gap-2`}>
              <span className="size-4 rounded" style={{ background: FLOORS[k].bg }} />
              {FLOORS[k].label}
            </button>
          ))}
        </Group>
        <Group n={5} title="Add-ons">
          {ADDONS.map((a) => (
            <button key={a.key} type="button" aria-pressed={add.has(a.key)} onClick={() => toggle(a.key)} className={pill(add.has(a.key))}>
              {add.has(a.key) ? "✓ " : "+ "}
              {a.label}
            </button>
          ))}
        </Group>
        <button type="button" onClick={() => formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })} className="h-12 w-full rounded-full bg-terracotta text-[15px] font-semibold text-white transition hover:bg-terracotta-dark">
          Send my design, get 15% off
        </button>
      </div>

      <motion.div ref={formRef} initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="scroll-mt-24 rounded-[22px] bg-white p-6 shadow-lift md:p-7 lg:col-span-2 lg:mx-auto lg:w-[640px]">
        <p className="mb-3 rounded-xl bg-limewash px-4 py-3 text-[13.5px] text-charcoal/75">{summary}</p>
        <ServiceEnquiry service="interiors" title="Send your design to our interiors team" extra={summary} submitLabel="Get my 15% off quote" />
      </motion.div>
    </div>
  );
}

function Group({ n, title, children }: { n: number; title: string; children: ReactNode }) {
  return (
    <fieldset>
      <legend className="mb-2.5 flex items-center gap-2 text-[14px] font-semibold">
        <span className="grid size-6 place-items-center rounded-full bg-charcoal text-[12px] text-limewash">{n}</span>
        {title}
      </legend>
      <div className="flex flex-wrap gap-2">{children}</div>
    </fieldset>
  );
}
