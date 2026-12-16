"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useLayoutEffect, useRef, useState } from "react";

const NAVY = "#0E182A";
const GOLD = "#A57B45";
const LIME = "#F5F2EC"; // header logo colour over the hero video
const EASE = [0.65, 0, 0.35, 1] as const;

type Phase = "intro" | "look" | "name" | "fly" | "done";

/**
 * Intro on every full page load / refresh:
 *  1. the hut (roof) draws in and the two eyes pop in, centred
 *  2. the eyes look to the left
 *  3. the hut stays put and "PropGur" slides out to the LEFT of the mark: the two eyes are the "oo",
 *     so it reads PropGur(oo)
 *  4. the whole logo shrinks and flies into the header's logo at the top left while the splash fades;
 *     on the way "PropGur" fades out and the header's "PropGuroo" fades in to the right of the mark,
 *     so it lands exactly as the header logo
 * The splash logo is the header logo drawn at header size and scaled up, so it lands pixel-for-pixel.
 * Pages without a header (login, tour, walk viewer) just fade out. Client-side navigation never replays it.
 * Reduced motion: a short static splash. Tap anywhere to skip. ?nosplash skips it.
 */
export default function Splash() {
  const [phase, setPhase] = useState<Phase>("intro");
  const [mounted, setMounted] = useState(false);
  const [big, setBig] = useState(3); // scale of the centred logo
  const [shift, setShift] = useState(0); // how far right the mark sits while it's alone, so it looks centred
  const [target, setTarget] = useState<{ x: number; y: number; light: boolean } | null>(null);
  const reduceRef = useRef(false);
  const logoRef = useRef<HTMLDivElement>(null);
  const nameRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (location.search.includes("nosplash")) return setPhase("done");
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    reduceRef.current = reduce;
    const html = document.documentElement;
    html.style.overflow = "hidden";
    html.classList.add("splashing");
    // hut stays centred and "PropGur" (~75px at header size) sits to its left: keep that inside the screen
    setBig(Math.min(3, (window.innerWidth / 2 - 24) / 92));
    setMounted(true);


    if (reduce) {
      setPhase("name");
      const t = setTimeout(() => setPhase("done"), 700);
      return () => clearTimeout(t);
    }
    const timers = [
      setTimeout(() => setPhase("look"), 1100),
      setTimeout(() => setPhase("name"), 1500),
      setTimeout(() => {
        // where the header logo sits right now (header is sticky, so it's at the top even after a scroll-restore)
        const el = document.querySelector<HTMLElement>("[data-splash-target]");
        const r = el?.getBoundingClientRect();
        const s = logoRef.current?.getBoundingClientRect();
        if (r && s && r.width > 0) {
          setTarget({ x: r.left + r.width / 2 - (s.left + s.width / 2), y: r.top + r.height / 2 - (s.top + s.height / 2), light: el?.dataset.tone === "light" });
        }
        setPhase("fly");
      }, 2900),
      setTimeout(() => setPhase("done"), 3750),
    ];
    return () => timers.forEach(clearTimeout);
  }, []);

  // measure the name once the logo exists (before paint), and again once the brand font has loaded
  useLayoutEffect(() => {
    if (!mounted) return;
    const measure = () => nameRef.current && setShift((nameRef.current.offsetWidth + 10) / 2);
    measure();
    document.fonts?.ready.then(measure);
  }, [mounted]);

  useEffect(() => {
    if (phase !== "done") return;
    document.documentElement.style.overflow = "";
    document.documentElement.classList.remove("splashing");
  }, [phase]);

  const flying = phase === "fly";
  const landed = flying && target; // fly into the header; otherwise just fade
  const showName = phase === "name" || phase === "fly";
  // if the header logo is the light version (over the hero video), the navy parts turn light as the logo lands
  const ink = landed && target.light ? LIME : NAVY;
  const inkT = { duration: 0.6, delay: 0.2 };

  return (
    <AnimatePresence>
      {phase !== "done" && (
        <motion.div
          className="fixed inset-0 z-[100] grid place-items-center"
          exit={{ opacity: 0, transition: { duration: landed ? 0.15 : 0.35 } }}
          onClick={() => setPhase("done")}
          aria-hidden
        >
          {/* backdrop: fades away as the logo flies, revealing the site underneath */}
          <motion.div
            className="absolute inset-0 bg-limewash"
            animate={{ opacity: flying ? 0 : 1 }}
            transition={{ duration: 0.6, delay: 0.15, ease: "easeOut" }}
          />

          {mounted && (
            <motion.div
              ref={logoRef}
              className="relative"
              initial={{ scale: big, x: 0, y: 0, opacity: 1 }}
              animate={landed ? { scale: 1, x: target.x, y: target.y } : flying ? { scale: big * 0.9, opacity: 0 } : { scale: big }}
              transition={{ duration: 0.8, ease: EASE }}
            >
              {/* exact copy of the header logo (Logo size="sm"): 32px mark, 10px gap, 19px name */}
              <motion.div
                className="flex items-center gap-2.5"
                initial={{ x: shift }}
                animate={{ x: flying ? 0 : shift }}
                transition={{ duration: flying ? 0.8 : 0, ease: EASE }}
              >
                <span className="relative block">
                {/* "PropGur" comes out of the mark to the left: clipped at the mark's left edge, slides out leftwards */}
                <span className="pointer-events-none absolute right-[calc(100%-1px)] top-[22px] block -translate-y-1/2 overflow-hidden py-1">
                  <motion.span
                    className="block whitespace-nowrap font-brand text-[19px] font-semibold leading-none tracking-[-0.02em]"
                    style={{ color: NAVY }}
                    initial={{ x: "105%", opacity: 1 }}
                    animate={{ x: showName ? "0%" : "105%", opacity: flying ? 0 : 1 }}
                    transition={{ x: { duration: reduceRef.current ? 0 : 0.75, ease: [0.22, 1, 0.36, 1] }, opacity: { duration: 0.2 } }}
                  >
                    PropGur
                  </motion.span>
                </span>
                <svg width="32" height="32" viewBox="0 0 64 64" fill="none" className="overflow-visible">
                  <motion.path
                    d="M6 27 32 6l26 21"
                    strokeWidth="5.5"
                    strokeLinecap="square"
                    initial={{ pathLength: reduceRef.current ? 1 : 0, stroke: NAVY }}
                    animate={{ pathLength: 1, stroke: ink }}
                    transition={{ pathLength: { duration: 0.7, ease: "easeInOut" }, stroke: inkT }}
                  />
                  <motion.g initial={{ scale: 0, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 0.55, type: "spring", stiffness: 260, damping: 18 }} style={{ originX: "40px", originY: "44px" }}>
                    <circle cx="40" cy="44" r="12" stroke={GOLD} strokeWidth="5" />
                  </motion.g>
                  <motion.g initial={{ scale: 0, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 0.45, type: "spring", stiffness: 260, damping: 18 }} style={{ originX: "21px", originY: "44px" }}>
                    <motion.circle cx="21" cy="44" r="12" strokeWidth="5" initial={{ stroke: NAVY }} animate={{ stroke: ink }} transition={inkT} />
                  </motion.g>
                  <motion.path d="M33.1 53.8A12 12 0 0 1 28.7 48.1" stroke={GOLD} strokeWidth="5" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.7 }} />
                  {/* pupils: appear, look left at the incoming "PropGur", glide back to centre as the logo lands */}
                  <motion.g
                    initial={{ opacity: 0, x: 0 }}
                    animate={{ opacity: 1, x: phase === "look" || phase === "name" ? -3.2 : 0 }}
                    transition={{ opacity: { delay: 0.8 }, x: { duration: 0.45, ease: "easeInOut" } }}
                  >
                    <circle cx="19.5" cy="44" r="4" fill={GOLD} />
                    <circle cx="38.5" cy="44" r="4" fill={GOLD} />
                  </motion.g>
                </svg>
                </span>
                {/* the header's own name: hidden until the flight, then fades in to the right of the mark as it lands */}
                <span className="-my-1 block py-1">
                  <motion.span
                    ref={nameRef}
                    className="block font-brand text-[19px] font-semibold leading-none tracking-[-0.02em]"
                    initial={{ opacity: 0, x: -6, color: NAVY }}
                    animate={{ opacity: flying ? 1 : 0, x: flying ? 0 : -6, color: ink }}
                    transition={{ opacity: { duration: 0.35, delay: flying ? 0.35 : 0 }, x: { duration: 0.45, delay: flying ? 0.3 : 0 }, color: inkT }}
                  >
                    PropGur<span className="text-gold">oo</span>
                  </motion.span>
                </span>
              </motion.div>
            </motion.div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
