import type { CSSProperties } from "react";
import { Icon } from "@/components/Icon";
import { cn } from "@/lib/utils";

/**
 * A slowly turning 3D wristband drawn with CSS 3D transforms only (no
 * WebGL, no video), so it stays crisp at any size and costs nothing to
 * load. The strap is a ring of thin panels around the Y axis; each panel
 * has an outer face and a darker inner face so the back of the loop reads
 * as the inside of the band. The NFC pod sits on the front, extruded with
 * a few stacked layers, and its ring fills with `progress` (0–100).
 */

const SEGMENTS = 40;
const RADIUS = 72; // px
const STRAP_H = 40; // px
const SEG_W = Math.ceil(((2 * Math.PI * RADIUS) / SEGMENTS) * 1.08); // slight overlap hides seams
const POD_LAYERS = 6;

export function Band3D({
  progress,
  done,
  className,
}: {
  progress: number;
  done: boolean;
  className?: string;
}) {
  const pct = Math.max(0, Math.min(100, progress));
  return (
    <div className={cn("hk-band-stage relative grid size-56 place-items-center", className)} aria-hidden>
      {/* Soft studio floor shadow */}
      <span className="hk-band-shadow absolute bottom-4 h-8 w-40 rounded-full" />

      <div className="hk-band-tilt">
        <div className={cn("hk-band-spin", done && "hk-band-spin-done")}>
          {Array.from({ length: SEGMENTS }, (_, i) => {
            const angle = (360 / SEGMENTS) * i;
            // Fixed key light from the upper left: brighter panels face it.
            const light = 0.5 + 0.5 * Math.cos(((angle - 330) * Math.PI) / 180);
            const seg: CSSProperties = {
              width: SEG_W,
              height: STRAP_H,
              marginLeft: -SEG_W / 2,
              marginTop: -STRAP_H / 2,
              transform: `rotateY(${angle}deg) translateZ(${RADIUS}px)`,
            };
            return (
              <div key={i} className="hk-band-seg" style={seg}>
                <span className="hk-band-face" style={{ "--l": light } as CSSProperties} />
                <span className="hk-band-inner" />
              </div>
            );
          })}

          {/* NFC pod, extruded towards the viewer */}
          {Array.from({ length: POD_LAYERS }, (_, k) => {
            const top = k === POD_LAYERS - 1;
            return (
              <div
                key={`pod-${k}`}
                className={cn("hk-band-pod", top && "hk-band-pod-top")}
                style={{ transform: `translateZ(${RADIUS + 2 + k * 1.5}px)` }}
              >
                {top && (
                  <span
                    className={cn("hk-band-ring", done && "hk-band-ring-done")}
                    style={{ "--p": `${pct * 3.6}deg` } as CSSProperties}
                  >
                    <span className="hk-band-glass">
                      <Icon name={done ? "check" : "contactless"} size={22} filled={!done} />
                    </span>
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
