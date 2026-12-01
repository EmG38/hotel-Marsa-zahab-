import { useEffect, useRef } from "react";
import bandSpin from "@/assets/video/band-spin.mp4";
import bandPoster from "@/assets/video/band-spin-poster.jpg";
import { Icon } from "@/components/Icon";
import { cn } from "@/lib/utils";

/**
 * Studio clip of a real wristband turning a full 360°, trimmed to a
 * seamless loop and graded to a white backdrop that multiplies onto the screen surface. Its
 * edges are feathered with a mask so it sits on the page with no visible
 * box. It turns a little faster while pairing, and a check pops on the
 * band once it is paired. People who ask for reduced motion get the still
 * poster frame.
 */
export function BandVideo({ pairing, done, className }: { pairing: boolean; done: boolean; className?: string }) {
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
        className="hk-band-video h-56 w-auto select-none"
        src={bandSpin}
        poster={bandPoster}
        autoPlay
        loop
        muted
        playsInline
        preload="auto"
        disablePictureInPicture
      />
      {done && (
        <span className="animate-hk-band-pop absolute bottom-4 left-1/2 grid size-12 -translate-x-1/2 place-items-center rounded-full bg-success text-on-primary shadow-soft">
          <Icon name="check" size={24} />
        </span>
      )}
    </div>
  );
}
