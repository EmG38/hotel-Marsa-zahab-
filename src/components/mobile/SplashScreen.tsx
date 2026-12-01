import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import emblem from "@/assets/marsa-dhahab-emblem.png.asset.json";

/** Wave strip drawn twice side-by-side so translating -50% loops seamlessly. */
function Waves({ className, fill }: { className?: string; fill: string }) {
  const d = "M0 30 Q 50 0 100 30 T 200 30 T 300 30 T 400 30 V60 H0Z";
  return (
    <div className={cn("pointer-events-none absolute inset-x-0 overflow-hidden", className)}>
      <svg viewBox="0 0 800 60" preserveAspectRatio="none" className="h-full w-[200%]">
        <path d={d} fill={fill} />
        <path d={d} fill={fill} transform="translate(400 0)" />
      </svg>
    </div>
  );
}

/**
 * Brand splash shown before the sign-in roster: a sun rising over the Gulf,
 * the dhow logo sailing in, and a beach below: sea to the horizon, foam, then sand. Tap to skip.
 */
export function SplashScreen({ onDone, duration = 3200 }: { onDone: () => void; duration?: number }) {
  const [leaving, setLeaving] = useState(false);
  const done = useRef(onDone);
  done.current = onDone;
  useEffect(() => {
    const t1 = setTimeout(() => setLeaving(true), duration);
    const t2 = setTimeout(() => done.current(), duration + 600);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [duration]);

  return (
    <button
      type="button"
      aria-label="Skip intro"
      onClick={onDone}
      className={cn(
        "relative flex flex-1 flex-col items-center overflow-hidden text-left",
        leaving && "animate-md-out",
      )}
      // Sky all the way down to the sea: blue at the top, a warm sunlit haze at the horizon (no white band).
      style={{
        background:
          "linear-gradient(to bottom, color-mix(in oklab, var(--color-tertiary) 30%, white) 0%, color-mix(in oklab, var(--color-tertiary) 18%, white) 40%, color-mix(in oklab, var(--color-primary) 22%, white) 62%, color-mix(in oklab, var(--color-primary) 32%, white) 70%)",
      }}
    >
      {/* sun */}
      <div className="animate-md-sun absolute top-[18%] size-56 rounded-full bg-gradient-to-b from-primary/40 to-primary/0 blur-2xl" />

      <div className="relative z-10 mt-[30%] flex flex-col items-center">
        <div className="animate-md-rise">
          <img src={emblem.url} alt="" className="animate-md-bob w-48 drop-shadow-xl" />
        </div>
        <p className="animate-md-fade-up mt-5 font-[Noto_Naskh_Arabic,serif] text-headline font-bold text-secondary [animation-delay:.6s]" dir="rtl">
          مرسى ذهب
        </p>
        <p className="text-md-shimmer animate-md-fade-up mt-1 text-title font-semibold tracking-[0.35em] [animation-delay:.9s]">
          MARSA DHAHAB
        </p>
        <div className="animate-md-fade-up mt-2 flex items-center gap-2 [animation-delay:1.2s]">
          <span className="h-px w-10 bg-primary" />
          <span className="text-label-sm font-semibold tracking-[0.4em] text-primary">HOTEL</span>
          <span className="h-px w-10 bg-primary" />
        </div>
      </div>

      {/* Beach scene: open sea to the horizon, gentle swells, foam where it meets the shore, sand in front.
          The sea runs down behind the sand, so there is never a gap between them. */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[40%]">
        <div
          className="absolute inset-x-0 top-[10%] bottom-0"
          style={{
            background:
              "linear-gradient(to bottom, color-mix(in oklab, var(--color-tertiary) 55%, white) 0%, var(--color-tertiary) 45%, color-mix(in oklab, var(--color-tertiary) 70%, var(--color-secondary)) 100%)",
          }}
        />
        {/* horizon haze */}
        <div className="absolute inset-x-0 top-[10%] h-2 bg-white/30 blur-[2px]" />
        {/* swells, lighter far away, deeper near the shore */}
        <Waves className="top-[6%] h-6 opacity-70 [&>svg]:animate-md-wave-slow" fill="color-mix(in oklab, var(--color-tertiary) 55%, white)" />
        <Waves className="top-[22%] h-7 opacity-60 [&>svg]:animate-md-wave" fill="var(--color-tertiary)" />
        <Waves className="top-[36%] h-8 opacity-50 [&>svg]:animate-md-wave-slow" fill="color-mix(in oklab, var(--color-tertiary) 70%, var(--color-secondary))" />
        {/* shore: foam, wet sand, dry sand */}
        <svg viewBox="0 0 400 120" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 h-[58%] w-full">
          <path d="M0 26 C 70 14 130 34 210 22 S 340 10 400 24 V120 H0Z" fill="#ffffff" fillOpacity="0.85">
            <animate
              attributeName="d"
              dur="5s"
              repeatCount="indefinite"
              values="M0 26 C 70 14 130 34 210 22 S 340 10 400 24 V120 H0Z;M0 20 C 70 8 130 28 210 16 S 340 6 400 18 V120 H0Z;M0 26 C 70 14 130 34 210 22 S 340 10 400 24 V120 H0Z"
            />
          </path>
          <path d="M0 34 C 80 22 140 42 220 30 S 340 20 400 32 V120 H0Z" fill="var(--color-sand-deep)" />
          <path d="M0 52 C 100 36 200 66 300 50 S 380 44 400 48 V120 H0Z" fill="var(--color-sand)" />
          <path d="M0 86 C 120 74 260 98 400 82 V120 H0Z" fill="color-mix(in oklab, var(--color-sand) 80%, white)" />
        </svg>
      </div>
      <span className="animate-md-grain absolute bottom-6 z-10 text-label-sm text-secondary/70">Tap to continue</span>
    </button>
  );
}
