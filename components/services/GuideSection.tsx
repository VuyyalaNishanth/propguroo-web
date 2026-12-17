"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useCallback, useEffect, useRef, useState } from "react";
import { IPause, IPlay } from "@/components/ui/Icons";
import { GUIDE_GREETING, GUIDE_LINES } from "@/lib/guideScript";

/** The guide on camera: a still while idle, a talking loop (muted) while the voice plays. */
function GuideVideo({ talking }: { talking: boolean }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    if (talking) v.play().catch(() => {});
    else v.pause();
  }, [talking]);
  return (
    <div className="relative mx-auto aspect-[3/5] h-full max-h-full overflow-hidden rounded-[24px] bg-charcoal shadow-[0_30px_60px_-30px_rgb(43_42_40/0.6)]">
      <video
        ref={ref}
        className="absolute inset-0 size-full object-cover"
        poster="/videos/guide-idle.jpg"
        muted
        loop
        playsInline
        preload="metadata"
        aria-hidden
      >
        <source src="/videos/guide-talk.webm" type="video/webm" />
        <source src="/videos/guide-talk.mp4" type="video/mp4" />
      </video>
      {/* idle still sits on top and fades away while he talks */}
      <img
        src="/videos/guide-idle.jpg"
        alt="Your PropGuroo guide"
        className={`absolute inset-0 size-full object-cover transition-opacity duration-500 ${talking ? "opacity-0" : "opacity-100"}`}
      />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/4 bg-gradient-to-t from-charcoal/50 to-transparent" />
      <span className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-charcoal/70 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur">
        <span className={`size-1.5 rounded-full ${talking ? "animate-pulse bg-terracotta" : "bg-sage"}`} /> {talking ? "Speaking" : "Your guide"}
      </span>
    </div>
  );
}

/**
 * Services page guide (Bhargav, 16 Dec 2026): the guide on camera (footage Bhargav supplied, cropped
 * to the presenter, no text from the original video) beside a speech box. No audio for now: when the
 * section comes into view he starts speaking (muted loop) and the box shows the script as captions,
 * line by line at reading pace (about a minute and a bit), then he stops. Pause / play again below.
 */
const WORDS_PER_SEC = 2.6;
const lineMs = (i: number) => (GUIDE_LINES[i].split(/\s+/).length / WORDS_PER_SEC) * 1000 + 400;
const TOTAL_SEC = Math.round(GUIDE_LINES.reduce((t, _, i) => t + lineMs(i), 0) / 1000);

export default function GuideSection() {
  const [playing, setPlaying] = useState(false);
  const [line, setLine] = useState(-1);
  const [progress, setProgress] = useState(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const started = useRef(false);

  const stop = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    setPlaying(false);
  }, []);
  useEffect(() => stop, [stop]);

  const play = useCallback((from = 0) => {
    if (timer.current) clearTimeout(timer.current);
    setPlaying(true);
    const step = (i: number) => {
      if (i >= GUIDE_LINES.length) {
        setPlaying(false);
        setProgress(1);
        return;
      }
      setLine(i);
      setProgress(i / GUIDE_LINES.length);
      timer.current = setTimeout(() => step(i + 1), lineMs(i));
    };
    step(from);
  }, []);

  // start on its own the first time the section is in view, after a short "Hello"
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting && !started.current) {
          started.current = true;
          timer.current = setTimeout(() => play(0), 1500);
        }
      },
      { threshold: 0.5 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [play]);

  const toggle = () => {
    started.current = true;
    if (playing) return stop();
    const done = progress >= 1 || line < 0;
    play(done ? 0 : line);
  };

  const caption = line < 0 ? GUIDE_GREETING : GUIDE_LINES[line];

  const greeting = (
    <>
      Hello, about <span className="font-brand text-navy">PropGur<span className="text-gold">oo</span></span>.
    </>
  );

  // Services hero: the guide on camera with the speech box overlapping the card (no separate section)
  return (
    <div ref={box} className="relative mx-auto w-full max-w-[480px] pb-10 md:pb-6">
      <div className="w-[64%] md:w-[60%]">
        <div className="aspect-[3/4] w-full">
          <GuideVideo talking={playing} />
        </div>
      </div>
      {/* speech box: tail points back at the guide */}
      <div className="absolute bottom-0 right-0 w-[64%] md:bottom-[6%] md:w-[58%]">
        <span className="absolute -left-2 top-8 size-5 rotate-45 rounded-[3px] bg-white" aria-hidden />
        <div className="relative rounded-[20px] bg-white p-4 shadow-[0_24px_50px_-24px_rgb(43_42_40/0.55)] md:p-5" role="status" aria-live="polite">
          <div className="mb-1.5 flex items-center justify-between">
            <span className="rounded-[4px] border border-charcoal/30 px-1.5 text-[10px] font-bold tracking-wider text-charcoal/60">CC</span>
            {line >= 0 && (
              <span className="text-[11px] tabular text-charcoal/45">
                {line + 1} / {GUIDE_LINES.length}
              </span>
            )}
          </div>
          <div className="min-h-[96px] md:min-h-[110px]">
            <AnimatePresence mode="wait" initial={false}>
              <motion.p
                key={line}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.25 }}
                className={line < 0 ? "font-serif text-[24px] leading-tight md:text-[28px]" : "text-[14.5px] leading-relaxed text-charcoal/85 md:text-[15.5px]"}
              >
                {line < 0 ? greeting : caption}
              </motion.p>
            </AnimatePresence>
          </div>
          <div className="mt-3 flex items-center gap-3">
            <button
              type="button"
              onClick={toggle}
              aria-label={playing ? "Pause" : "Play"}
              className="grid size-9 shrink-0 place-items-center rounded-full bg-terracotta text-white transition hover:bg-terracotta-dark active:scale-95"
            >
              {playing ? <IPause size={15} /> : <IPlay size={15} />}
            </button>
            <div className="h-1 flex-1 overflow-hidden rounded-full bg-cement-light">
              <div className="h-full rounded-full bg-terracotta transition-[width] duration-300" style={{ width: `${progress * 100}%` }} />
            </div>
            <span className="text-[11px] tabular text-charcoal/50">{TOTAL_SEC}s</span>
          </div>
        </div>
      </div>
    </div>
  );
}
