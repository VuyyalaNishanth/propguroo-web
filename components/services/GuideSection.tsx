"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useCallback, useEffect, useRef, useState } from "react";
import { IPause, IPlay, ISound } from "@/components/ui/Icons";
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
  const box = useRef<HTMLElement>(null);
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

  return (
    <section ref={box} aria-labelledby="guide-h" className="mx-auto mt-6 max-w-[1200px] px-5 md:mt-10 md:px-8">
      <div className="relative grid items-center overflow-hidden rounded-[28px] bg-gradient-to-br from-sand-soft via-limewash to-cement-light/60 md:grid-cols-[1fr_1.1fr]">
        {/* the guide */}
        <div className="relative flex h-[400px] items-center justify-center p-5 md:h-[540px] md:p-8">
          <GuideVideo talking={playing} />
        </div>

        {/* speech box + controls */}
        <div className="relative px-5 pb-8 md:py-10 md:pl-0 md:pr-12">
          <p id="guide-h" className="text-xs font-semibold uppercase tracking-[0.16em] text-terracotta">
            Meet your PropGuroo guide
          </p>
          <div className="relative mt-4">
            {/* bubble tail pointing at the guide */}
            <span className="absolute -top-2 left-10 size-5 rotate-45 rounded-[3px] bg-white shadow-soft md:-left-2 md:top-9" aria-hidden />
            <div className="relative min-h-[150px] rounded-[20px] bg-white p-6 shadow-soft" role="status" aria-live="polite">
              <div className="mb-2 flex items-center justify-between">
                <span className="rounded-[4px] border border-charcoal/30 px-1.5 text-[10px] font-bold tracking-wider text-charcoal/60">CC</span>
                {line >= 0 && (
                  <span className="text-[11px] tabular text-charcoal/45">
                    {line + 1} / {GUIDE_LINES.length}
                  </span>
                )}
              </div>
              <AnimatePresence mode="wait">
                <motion.p
                  key={line}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.25 }}
                  className={line < 0 ? "font-serif text-[30px] leading-tight md:text-[38px]" : "text-[17px] leading-relaxed text-charcoal/85 md:text-[19px]"}
                >
                  {line < 0 ? (
                    <>
                      Hello, about <span className="font-brand text-navy">PropGur<span className="text-gold">oo</span></span>.
                    </>
                  ) : (
                    caption
                  )}
                </motion.p>
              </AnimatePresence>
              <div className="mt-4 h-1 overflow-hidden rounded-full bg-cement-light">
                <div className="h-full rounded-full bg-terracotta transition-[width] duration-300" style={{ width: `${progress * 100}%` }} />
              </div>
            </div>
          </div>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={toggle}
              className="inline-flex h-12 items-center gap-2 rounded-full bg-terracotta px-6 text-[15px] font-semibold text-white shadow-[0_10px_24px_-12px_rgb(194_99_58/0.8)] transition hover:bg-terracotta-dark active:scale-[0.98]"
            >
              {playing ? <IPause size={17} /> : <IPlay size={17} />}
              {playing ? "Pause" : progress >= 1 ? "Play again" : line >= 0 ? "Resume" : "Tap to play"}
            </button>
            <span className="inline-flex items-center gap-1.5 text-[13px] text-charcoal/55">
              <ISound size={15} off /> About {TOTAL_SEC} seconds, captions only
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
