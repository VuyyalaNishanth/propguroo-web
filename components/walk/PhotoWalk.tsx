"use client";

import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { LogoMark } from "@/components/brand/Logo";
import { useLead } from "@/components/leads/LeadProvider";
import { IArrowUp, IChevronLeft, IChevronRight, IClose, IPause, IPlay, ISound } from "@/components/ui/Icons";
import type { Room } from "@/lib/data";

/**
 * PHOTO WALK — the PRD's fallback viewer for units that only have room photos.
 * Same controls as the full 3D viewer (Release 2, React Three Fiber): forward arrow, tap to walk,
 * turn arrows, drag to look, compass rose, 1st/3rd person, guided tour, room chips, mini plan, sounds.
 * A photo cannot be walked through in true 3D, so "walking" pushes in and crossfades to the next room,
 * and look-around is limited to the width of each photo.
 */

const DIRS = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"] as const;
const STEP_ZOOM = 0.07; // one ~0.75 m step
const ROOM_ZOOM = 1.35; // after this, you've walked into the next room
const PAN_LIMIT = 60; // degrees of look-around a photo can show either side of its bearing
const TOUR_MS = 4200;

function norm(d: number) {
  return ((d % 360) + 360) % 360;
}
function delta(a: number, b: number) {
  return ((a - b + 540) % 360) - 180;
}
function track(event: string, data?: Record<string, unknown>) {
  // GA4 / Meta Pixel funnel events go here after cookie consent (F15).
  if (process.env.NODE_ENV !== "production") console.debug("[track]", event, data);
}

/* ---------- Web Audio: door knock + footsteps, synthesised so no audio files are needed ---------- */
function useSounds(enabled: boolean) {
  const ctx = useRef<AudioContext | null>(null);
  const on = useRef(enabled);
  on.current = enabled;
  return useMemo(() => {
  const get = () => {
    if (!on.current) return null;
    if (!ctx.current) ctx.current = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
    if (ctx.current.state === "suspended") ctx.current.resume();
    return ctx.current;
  };
  const thump = (c: AudioContext, at: number, freq: number, gain: number, dur: number) => {
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = "sine";
    o.frequency.setValueAtTime(freq, at);
    o.frequency.exponentialRampToValueAtTime(freq * 0.5, at + dur);
    g.gain.setValueAtTime(gain, at);
    g.gain.exponentialRampToValueAtTime(0.001, at + dur);
    o.connect(g).connect(c.destination);
    o.start(at);
    o.stop(at + dur);
  };
  return {
    knock() {
      const c = get();
      if (!c) return;
      const t = c.currentTime;
      [0, 0.18, 0.36].forEach((d) => thump(c, t + d, 150, 0.5, 0.12));
    },
    step() {
      const c = get();
      if (!c) return;
      const t = c.currentTime;
      const len = Math.floor(c.sampleRate * 0.08);
      const buf = c.createBuffer(1, len, c.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
      const src = c.createBufferSource();
      src.buffer = buf;
      const f = c.createBiquadFilter();
      f.type = "lowpass";
      f.frequency.value = 900;
      const g = c.createGain();
      g.gain.value = 0.35;
      src.connect(f).connect(g).connect(c.destination);
      src.start(t);
      thump(c, t, 90, 0.18, 0.06);
    },
  };
  }, []);
}

export default function PhotoWalk({
  rooms,
  projectName,
  projectSlug,
  unitSlug,
  unitLabel,
}: {
  rooms: Room[];
  projectName: string;
  projectSlug: string;
  unitSlug: string;
  unitLabel: string;
}) {
  const reduce = useReducedMotion();
  const openLead = useLead();
  const [entered, setEntered] = useState(false);
  const [skipDoor, setSkipDoor] = useState(false);
  const [roomIdx, setRoomIdx] = useState(0);
  const [yaw, setYaw] = useState(rooms[0].bearing);
  const [zoom, setZoom] = useState(1);
  const [walking, setWalking] = useState(false);
  const [sound, setSound] = useState(true);
  const [person, setPerson] = useState<"1st" | "3rd">("1st");
  const [tour, setTour] = useState(false);
  const [tourT, setTourT] = useState(0);
  const [hint, setHint] = useState(true);
  const sfx = useSounds(sound);
  const room = rooms[roomIdx];
  const holdRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const walkRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const drag = useRef<{ x: number; yaw: number; moved: boolean } | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  const zoomRef = useRef(1);
  const idxRef = useRef(0);
  const setRoom = useCallback(
    (i: number, z = 1, y?: number) => {
      idxRef.current = i;
      zoomRef.current = z;
      setRoomIdx(i);
      setZoom(z);
      setYaw(y ?? rooms[i].bearing);
    },
    [rooms]
  );

  const goRoom = useCallback(
    (i: number) => {
      setRoom(i);
      track("walk_room_jump", { room: rooms[i].id });
    },
    [rooms, setRoom]
  );

  const step = useCallback(() => {
    setHint(false);
    sfx.step();
    const nz = zoomRef.current + STEP_ZOOM;
    if (nz >= ROOM_ZOOM) setRoom((idxRef.current + 1) % rooms.length);
    else {
      zoomRef.current = nz;
      setZoom(nz);
    }
    track("walk_step");
  }, [rooms, sfx, setRoom]);

  const turn = (deg: number) => {
    setHint(false);
    setYaw((y) => norm(y + deg));
  };

  /* Tap-to-walk: walks until tapped again */
  const toggleWalk = () => {
    if (walking) {
      setWalking(false);
      return;
    }
    setWalking(true);
  };
  useEffect(() => {
    if (!walking) {
      if (walkRef.current) clearInterval(walkRef.current);
      return;
    }
    step();
    walkRef.current = setInterval(step, 520);
    return () => {
      if (walkRef.current) clearInterval(walkRef.current);
    };
  }, [walking, step]);

  /* Guided tour: plays room to room with a progress bar */
  useEffect(() => {
    if (!tour) return;
    setWalking(false);
    const t0 = performance.now() - tourT * TOUR_MS * rooms.length;
    let raf = 0;
    const tick = (now: number) => {
      const total = TOUR_MS * rooms.length;
      const k = Math.min(1, (now - t0) / total);
      setTourT(k);
      const i = Math.min(rooms.length - 1, Math.floor(k * rooms.length));
      const local = (k * rooms.length) % 1;
      if (idxRef.current !== i) sfx.step();
      setRoom(i, 1 + local * 0.18, norm(rooms[i].bearing - 25 + local * 50));
      if (k < 1) raf = requestAnimationFrame(tick);
      else setTour(false);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tour]);

  /* ?enter skips the door intro (shared links, previews). Sound starts on the first tap. */
  useEffect(() => {
    if (new URLSearchParams(window.location.search).has("enter")) {
      setSkipDoor(true);
      setEntered(true);
    }
  }, []);

  /* Keyboard */
  useEffect(() => {
    if (!entered) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowUp" || e.key === "w") step();
      if (e.key === "ArrowLeft") turn(-90);
      if (e.key === "ArrowRight") turn(90);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [entered, step]);

  const enter = () => {
    setEntered(true);
    sfx.knock();
    track("walk_open", { project: projectSlug, unit: unitSlug });
    const el = rootRef.current;
    if (el?.requestFullscreen && !/iPhone|iPad/.test(navigator.userAgent)) el.requestFullscreen().catch(() => {});
  };

  /* Look-around within the photo */
  const off = Math.max(-PAN_LIMIT, Math.min(PAN_LIMIT, delta(yaw, room.bearing)));
  const atEdge = Math.abs(delta(yaw, room.bearing)) > PAN_LIMIT;
  const panX = (-off / PAN_LIMIT) * 12; // % of the 130%-wide photo

  const facing = DIRS[Math.round(norm(yaw) / 45) % 8];

  const onPointerDown = (e: React.PointerEvent) => {
    drag.current = { x: e.clientX, yaw, moved: false };
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
  };
  const onPointerMove = (e: React.PointerEvent) => {
    if (!drag.current) return;
    const dx = e.clientX - drag.current.x;
    if (Math.abs(dx) > 6) drag.current.moved = true;
    if (drag.current.moved) setYaw(norm(drag.current.yaw - dx * 0.25));
  };
  const onPointerUp = () => {
    const wasDrag = drag.current?.moved;
    drag.current = null;
    if (!wasDrag && entered) toggleWalk();
  };

  const holdStart = () => {
    step();
    holdRef.current = setInterval(step, 380);
  };
  const holdEnd = () => {
    if (holdRef.current) clearInterval(holdRef.current);
    holdRef.current = null;
  };

  return (
    <div ref={rootRef} className="fixed inset-0 select-none overflow-hidden bg-charcoal text-white">
      {/* Scene */}
      <div className="absolute inset-0 touch-none" onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={() => (drag.current = null)} aria-label={`${room.label}. Drag to look around, tap the floor to walk.`} role="application">
        <AnimatePresence>
          <motion.div key={room.id} className="absolute inset-0" initial={{ opacity: 0, scale: 1.08 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: reduce ? 0 : 0.9, ease: "easeOut" }}>
            <motion.div className="absolute inset-y-0 -left-[15%] w-[130%]" animate={{ x: `${panX}%`, scale: zoom }} transition={{ type: "spring", stiffness: 70, damping: 20 }} style={{ transformOrigin: "50% 60%" }}>
              <Image src={room.image} alt={room.label} fill priority sizes="130vw" className="object-cover" draggable={false} />
            </motion.div>
          </motion.div>
        </AnimatePresence>
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/55 via-transparent to-black/60" />
        <motion.div className="pointer-events-none absolute inset-0" animate={{ boxShadow: atEdge ? "inset 0 0 120px 40px rgba(0,0,0,0.7)" : "inset 0 0 0 0 rgba(0,0,0,0)" }} />
      </div>

      {/* Door intro */}
      {!skipDoor && <AnimatePresence>
        {!entered && (
          <motion.div className="absolute inset-0 z-30 flex" exit={{ opacity: 0, transition: { delay: 0.9, duration: 0.4 } }}>
            <motion.div className="h-full w-1/2 origin-left bg-[#5b4433] shadow-2xl" exit={{ rotateY: -100, transition: { duration: 1, ease: [0.6, 0, 0.3, 1] } }} style={{ transformPerspective: 1200 }}>
              <div className="m-8 h-[calc(100%-4rem)] rounded border border-black/20" />
            </motion.div>
            <motion.div className="h-full w-1/2 origin-right bg-[#5b4433] shadow-2xl" exit={{ rotateY: 100, transition: { duration: 1, ease: [0.6, 0, 0.3, 1] } }} style={{ transformPerspective: 1200 }}>
              <div className="m-8 h-[calc(100%-4rem)] rounded border border-black/20" />
              <span className="absolute left-[54%] top-1/2 h-14 w-2.5 -translate-y-1/2 rounded-full bg-gold" />
            </motion.div>
            <div className="absolute inset-0 grid place-items-center">
              <div className="text-center">
                <LogoMark size={56} tone="light" className="mx-auto" />
                <p className="mt-4 font-serif text-3xl">{projectName}</p>
                <p className="mt-1 text-white/75">{unitLabel}</p>
                <button type="button" onClick={enter} className="mt-8 h-12 rounded-full bg-terracotta px-7 font-semibold shadow-lg transition hover:bg-terracotta-dark active:scale-[0.98]">
                  Knock and open the door
                </button>
                <p className="mt-3 text-xs text-white/60">Photo walk · sound on</p>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>}

      {/* Top bar */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-20 p-4 md:p-6">
        <div className="flex items-start gap-3">
          <Link href={`/project/${projectSlug}`} className="pointer-events-auto grid size-12 shrink-0 place-items-center rounded-full bg-black/45 backdrop-blur hover:bg-black/60" aria-label="Close walkthrough">
            <IClose />
          </Link>
          <div className="min-w-0 flex-1">
            <AnimatePresence mode="wait">
              <motion.h1 key={room.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} className="font-serif text-2xl leading-tight md:text-3xl">
                {room.label}
              </motion.h1>
            </AnimatePresence>
            <p className="truncate text-sm text-white/75">
              {projectName.split(" ")[0]} {projectName.split(" ")[1]} · {unitLabel}
              {room.size ? ` · ${room.size}` : ""}
            </p>
          </div>
          <button type="button" onClick={() => setSound((s) => !s)} className="pointer-events-auto grid size-12 place-items-center rounded-full bg-black/45 backdrop-blur hover:bg-black/60" aria-label={sound ? "Sound off" : "Sound on"} aria-pressed={sound}>
            <ISound off={!sound} />
          </button>
          <div className="pointer-events-auto flex rounded-full bg-black/45 p-1 backdrop-blur" role="group" aria-label="View">
            {(["1st", "3rd"] as const).map((v) => (
              <button key={v} type="button" onClick={() => setPerson(v)} aria-pressed={person === v} className={`relative h-10 w-12 rounded-full text-sm font-semibold ${person === v ? "text-charcoal" : "text-white"}`}>
                {person === v && <motion.span layoutId="person" className="absolute inset-0 rounded-full bg-limewash" />}
                <span className="relative">{v}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Room chips */}
        <div className="no-scrollbar pointer-events-auto -mx-4 mt-4 flex gap-2 overflow-x-auto px-4 md:mx-0 md:px-0">
          {rooms.map((r, i) => (
            <button key={r.id} type="button" onClick={() => goRoom(i)} className={`relative h-10 shrink-0 rounded-full px-4 text-sm font-medium backdrop-blur transition ${i === roomIdx ? "text-charcoal" : "bg-black/40 text-white hover:bg-black/55"}`}>
              {i === roomIdx && <motion.span layoutId="room-chip" className="absolute inset-0 rounded-full bg-limewash" transition={{ type: "spring", stiffness: 400, damping: 32 }} />}
              <span className="relative">{r.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Compass rose */}
      <div className="absolute right-4 top-[150px] z-20 md:right-8 md:top-[160px]">
        <div className="relative size-[168px] rounded-full bg-black/45 backdrop-blur md:size-[190px]" role="group" aria-label="Compass">
          {DIRS.map((d, i) => {
            const a = (i * 45 * Math.PI) / 180;
            const r = 41;
            const on = d === facing;
            return (
              <button
                key={d}
                type="button"
                onClick={() => {
                  setYaw(i * 45);
                  setHint(false);
                }}
                aria-label={`Face ${d}`}
                className={`absolute grid -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full font-semibold transition ${on ? "size-10 bg-terracotta text-white" : "size-8 text-white/85 hover:bg-white/15"} ${d.length === 1 ? "text-[15px]" : "text-[11px]"}`}
                style={{ left: `${50 + r * Math.sin(a)}%`, top: `${50 - r * Math.cos(a)}%` }}
              >
                {d}
              </button>
            );
          })}
          <motion.div className="pointer-events-none absolute left-1/2 top-1/2 h-[30%] w-0.5 origin-bottom -translate-x-1/2 -translate-y-full rounded bg-terracotta/80" animate={{ rotate: yaw }} transition={{ type: "spring", stiffness: 120, damping: 18 }} />
          <div className="pointer-events-none absolute inset-0 grid place-items-center">
            <div className="rounded-full bg-black/30 px-2 text-center">
              <p className="text-2xl font-semibold tabular leading-none">{Math.round(norm(yaw))}°</p>
              <p className="text-[10px] tracking-[0.12em] text-sand">FACING</p>
            </div>
          </div>
        </div>
      </div>

      {/* Floor target + hint */}
      {entered && (
        <div className="pointer-events-none absolute inset-x-0 top-[56%] z-10 flex flex-col items-center gap-4">
          <motion.span className="h-10 w-28 rounded-[50%] border-2 border-white/80 bg-terracotta/50" animate={walking ? { scale: [1, 0.85, 1], opacity: [1, 0.6, 1] } : { scale: [1, 1.08, 1] }} transition={{ duration: walking ? 0.5 : 1.8, repeat: Infinity }} />
          <AnimatePresence>
            {(hint || walking) && (
              <motion.p initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="rounded-2xl bg-black/55 px-5 py-2.5 text-center text-sm font-medium backdrop-blur">
                {walking ? "Walking… tap again to stop" : "Tap the floor to walk · tap again to stop"}
              </motion.p>
            )}
          </AnimatePresence>
          {atEdge && <p className="rounded-full bg-black/55 px-4 py-1.5 text-xs backdrop-blur">Photo walk: full 360° look-around arrives with the 3D model</p>}
        </div>
      )}

      {/* Third-person figure */}
      <AnimatePresence>
        {person === "3rd" && (
          <motion.svg initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 20 }} viewBox="0 0 60 140" className="pointer-events-none absolute bottom-[190px] left-1/2 z-10 h-40 -translate-x-1/2 drop-shadow-xl md:h-52" aria-hidden>
            <circle cx="30" cy="16" r="12" fill="#D8C3A5" />
            <motion.g animate={walking ? { rotate: [-12, 12, -12] } : { rotate: 0 }} transition={{ duration: 0.52, repeat: Infinity }} style={{ originX: "30px", originY: "84px" }}>
              <rect x="20" y="82" width="9" height="52" rx="4.5" fill="#2B2A28" />
            </motion.g>
            <motion.g animate={walking ? { rotate: [12, -12, 12] } : { rotate: 0 }} transition={{ duration: 0.52, repeat: Infinity }} style={{ originX: "30px", originY: "84px" }}>
              <rect x="31" y="82" width="9" height="52" rx="4.5" fill="#3a3936" />
            </motion.g>
            <rect x="15" y="32" width="30" height="56" rx="12" fill="#C2633A" />
          </motion.svg>
        )}
      </AnimatePresence>

      {/* Mini plan */}
      <div className="absolute bottom-[168px] left-4 z-20 w-[150px] rounded-2xl bg-limewash/95 p-3 text-charcoal shadow-xl md:bottom-[150px] md:left-8 md:w-[190px]">
        <svg viewBox="0 0 100 100" className="w-full" aria-hidden>
          <rect x="3" y="3" width="94" height="94" rx="2" fill="none" stroke="#7A5C43" strokeWidth="2.5" />
          <path d="M45 3v48M3 51h94M36 51v46M66 51v46M75 3v48" stroke="#8E8C87" strokeWidth="1.2" fill="none" />
          {rooms.map((r, i) => (
            <circle key={r.id} cx={r.plan.x} cy={r.plan.y} r="2.5" fill={i === roomIdx ? "transparent" : "#D8C3A5"} />
          ))}
          <motion.g animate={{ x: room.plan.x, y: room.plan.y }} transition={{ type: "spring", stiffness: 120, damping: 18 }}>
            <motion.path d="M0 0 L16 -7 L16 7 Z" fill="#C2633A" opacity="0.45" animate={{ rotate: yaw - 90 }} transition={{ type: "spring", stiffness: 120, damping: 18 }} />
            <circle r="5" fill="#C2633A" />
          </motion.g>
        </svg>
        <p className="mt-1.5 text-xs font-medium">You are in the {room.label}</p>
      </div>

      {/* Movement controls */}
      <div className="absolute inset-x-0 bottom-[92px] z-20 flex items-center justify-center gap-5 md:bottom-[100px]">
        <button type="button" onClick={() => turn(-90)} className="grid size-16 place-items-center rounded-full bg-black/45 ring-1 ring-white/30 backdrop-blur hover:bg-black/60" aria-label="Turn left 90 degrees">
          <IChevronLeft size={26} />
        </button>
        <button
          type="button"
          onPointerDown={holdStart}
          onPointerUp={holdEnd}
          onPointerLeave={holdEnd}
          onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && step()}
          className="grid size-20 place-items-center rounded-full bg-terracotta shadow-xl transition active:scale-95"
          aria-label="Step forward (hold to keep walking)"
        >
          <IArrowUp size={34} strokeWidth={2.2} />
        </button>
        <button type="button" onClick={() => turn(90)} className="grid size-16 place-items-center rounded-full bg-black/45 ring-1 ring-white/30 backdrop-blur hover:bg-black/60" aria-label="Turn right 90 degrees">
          <IChevronRight size={26} />
        </button>
      </div>

      {/* Bottom actions */}
      <div className="absolute inset-x-0 bottom-0 z-20 p-4 md:p-6">
        {tour && (
          <div className="mx-auto mb-3 h-1 max-w-[700px] overflow-hidden rounded-full bg-white/20">
            <div className="h-full bg-terracotta" style={{ width: `${tourT * 100}%` }} />
          </div>
        )}
        <div className="mx-auto grid max-w-[700px] grid-cols-[1fr_1.2fr] gap-3">
          <button
            type="button"
            onClick={() => {
              if (tourT >= 1) setTourT(0);
              setTour((t) => !t);
              setHint(false);
              track("walk_guided_tour");
            }}
            className="inline-flex h-14 items-center justify-center gap-2 rounded-2xl border border-white/60 text-[17px] font-semibold backdrop-blur hover:bg-white/10"
          >
            {tour ? <IPause size={18} /> : <IPlay size={18} />} {tour ? "Pause tour" : "Guided tour"}
          </button>
          <button
            type="button"
            onClick={() => {
              track("walk_book_visit");
              openLead({ kind: "site-visit", project: projectSlug, unit: unitSlug });
            }}
            className="h-14 rounded-2xl bg-limewash text-[17px] font-semibold text-charcoal transition hover:bg-white"
          >
            Book site visit
          </button>
        </div>
      </div>
    </div>
  );
}
