import { useId } from "react";
import type { Room } from "@/lib/hotel-types";
import { wingHex } from "@/lib/wing-colors";
import { cn } from "@/lib/utils";

export { WING_TONE, wingHex } from "@/lib/wing-colors";

/**
 * Graphic stand-in for room photos (owner, 2026-12-01): a soft wash in the
 * room's wing colour. No room-type icons (owner, 2026-12-07): the colour alone
 * says which wing the room belongs to, the same colour on every screen. The
 * status lives in the dot and the pill.
 */

/** Left-hand wing-colour wash for a list card. */
export function RoomArtTile({ room, className }: { room: Pick<Room, "wing">; className?: string }) {
  const id = useId().replace(/:/g, "");
  const c = wingHex(room.wing);
  return (
    <span className={cn("pointer-events-none absolute inset-y-0 left-0 w-[64px]", className)} aria-hidden="true">
      <svg viewBox="0 0 64 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
        <defs>
          <linearGradient id={`w${id}`} x1="0" x2="1" y1="0" y2="0">
            <stop offset="0" stopColor={c} stopOpacity="0.75" />
            <stop offset="0.7" stopColor={c} stopOpacity="0.3" />
            <stop offset="1" stopColor={c} stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d="M0 0 H44 C58 18 36 40 52 58 C64 72 42 88 48 100 H0 Z" fill={`url(#w${id})`} />
        <path d="M0 0 H30 C42 22 24 46 38 66 C48 80 32 92 36 100 H0 Z" fill={c} fillOpacity="0.45" />
      </svg>
    </span>
  );
}

/** Small round wing swatch, next to a wing name or room number. */
export function WingDot({ wing, className }: { wing: number; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn("inline-block size-2.5 shrink-0 rounded-full", className)}
      style={{ backgroundColor: wingHex(wing) }}
    />
  );
}

/** Room screen header: the photo for the room's type (owner, 2026-12-07:
 * the plain colour block was too large and empty), darkened at the bottom so
 * the room number reads on any photo. Falls back to the wing-colour wash when
 * a room has no photo. The wing colour stays in the chip on top. */
export function RoomArtHero({ room, className }: { room: Pick<Room, "wing" | "photo" | "type">; className?: string }) {
  const c = wingHex(room.wing);
  if (room.photo) {
    return (
      <div className={cn("absolute inset-0 overflow-hidden bg-on-surface", className)} aria-hidden="true">
        <img src={room.photo} alt="" className="h-full w-full object-cover" draggable={false} />
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-black/35" />
      </div>
    );
  }
  return (
    <div
      className={cn("absolute inset-0 overflow-hidden", className)}
      style={{ background: `linear-gradient(135deg, ${c} 0%, color-mix(in oklab, ${c} 70%, #0b1b2b) 100%)` }}
      aria-hidden="true"
    >
      <svg viewBox="0 0 400 300" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
        <path d="M0 210 C90 170 150 250 240 215 C320 185 360 220 400 200 V300 H0 Z" fill="#fff" fillOpacity="0.10" />
        <path d="M0 250 C110 220 170 290 270 255 C340 232 370 262 400 250 V300 H0 Z" fill="#fff" fillOpacity="0.10" />
        <circle cx="340" cy="60" r="90" fill="#fff" fillOpacity="0.08" />
      </svg>
    </div>
  );
}
