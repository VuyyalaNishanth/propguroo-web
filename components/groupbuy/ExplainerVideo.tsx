"use client";

import { useRef, useState } from "react";
import { IPlay } from "@/components/ui/Icons";

/**
 * PLACEHOLDER: swap GROUP_BUY_VIDEO for the real Group Buy explainer when it's ready
 * (drop the file in public/videos/ and update the paths).
 */
export const GROUP_BUY_VIDEO = { src: "/videos/hero-720.mp4", poster: "/videos/hero-poster.jpg", placeholder: true };

export default function ExplainerVideo() {
  const ref = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  return (
    <div className="relative aspect-video overflow-hidden rounded-[22px] bg-[#0a1220] shadow-lift ring-1 ring-white/10">
      <video
        ref={ref}
        src={GROUP_BUY_VIDEO.src}
        poster={GROUP_BUY_VIDEO.poster}
        playsInline
        controls={playing}
        preload="metadata"
        onPause={() => setPlaying(false)}
        onPlay={() => setPlaying(true)}
        className="absolute inset-0 size-full object-cover"
      />
      {!playing && (
        <button
          type="button"
          onClick={() => ref.current?.play()}
          className="group absolute inset-0 flex flex-col items-center justify-center gap-3 bg-gradient-to-t from-[#0a1220]/85 via-[#0a1220]/30 to-transparent text-[#f5f2ec]"
          aria-label="Play: how Group Buy works"
        >
          <span className="grid size-16 place-items-center rounded-full bg-terracotta shadow-lg transition group-hover:scale-110 md:size-20">
            <IPlay size={30} />
          </span>
          <span className="text-sm font-semibold">How Group Buy works · 1 min</span>
        </button>
      )}
      {GROUP_BUY_VIDEO.placeholder && (
        <span className="pointer-events-none absolute left-3 top-3 rounded-full bg-black/55 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur">Placeholder video · explainer coming soon</span>
      )}
    </div>
  );
}
