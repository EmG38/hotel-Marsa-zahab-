import { useEffect, useRef } from "react";
import bandSpin from "@/assets/video/band-spin.mp4";
import bandPoster from "@/assets/video/band-spin-poster.jpg";
import { cn } from "@/lib/utils";

/**
 * Studio clip of a real wristband turning a full 360°, trimmed to a
 * seamless loop and graded to a white backdrop that multiplies onto the screen surface. Its
 * edges are feathered with a mask so it sits on the page with no visible
 * box. It turns a little faster while pairing. People who ask for reduced motion get the still
 * poster frame.
 */
export function BandVideo({ pairing, className }: { pairing: boolean; className?: string }) {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      v.pause();
      return;
    }
    v.playbackRate = pairing ? 1.5 : 1;
    void v.play().catch(() => {});
  }, [pairing]);

  return (
    <div className={cn("relative", className)} aria-hidden>
      <video
        ref={ref}
        className="hk-band-video absolute inset-0 size-full select-none object-contain"
        src={bandSpin}
        poster={bandPoster}
        autoPlay
        loop
        muted
        playsInline
        preload="auto"
        disablePictureInPicture
      />
    </div>
  );
}
