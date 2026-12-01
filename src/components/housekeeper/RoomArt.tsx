import { useId } from "react";
import { Icon } from "@/components/Icon";
import type { Room } from "@/lib/hotel-types";
import { cn } from "@/lib/utils";

/**
 * Graphic stand-in for room photos (owner, 2026-12-01): a soft wash in the
 * room's wing colour with a white disc and a line icon for the room type,
 * like a habit-app card. One colour per wing, so a housekeeper can tell the
 * wings apart at a glance; the status still lives in the dot and the pill.
 */
export const WING_TONE: Record<number, { hex: string; name: string }> = {
  1: { hex: "#3B82C4", name: "Marina" }, // sea blue
  2: { hex: "#1FA39C", name: "Lagoon" }, // teal
  3: { hex: "#5BA35F", name: "Palm" }, // palm green
  4: { hex: "#E3A23B", name: "Dune" }, // sand gold
  5: { hex: "#E2725B", name: "Oasis" }, // coral
};

export const wingHex = (wing: number) => WING_TONE[wing]?.hex ?? "#8E8E93";

const TYPE_ICON: Record<string, string> = { Standard: "bed", Deluxe: "king_bed", Suite: "weekend" };
export const roomTypeIcon = (type: string) => TYPE_ICON[type] ?? "bed";

/** Left-hand wash for a list card: wavy-edged colour band plus a white disc with the room-type icon. */
export function RoomArtTile({ room, className }: { room: Pick<Room, "wing" | "type">; className?: string }) {
  return <ArtTile hex={wingHex(room.wing)} icon={roomTypeIcon(room.type)} className={className} />;
}

/** The same wash with any colour and icon (e.g. the Today's shift card). */
export function ArtTile({ hex: c, icon, className }: { hex: string; icon: string; className?: string | undefined }) {
  const id = useId().replace(/:/g, "");
  return (
    <span className={cn("pointer-events-none absolute inset-y-0 left-0 w-[104px]", className)} aria-hidden="true">
      <svg viewBox="0 0 104 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
        <defs>
          <linearGradient id={`w${id}`} x1="0" x2="1" y1="0" y2="0">
            <stop offset="0" stopColor={c} stopOpacity="0.55" />
            <stop offset="0.7" stopColor={c} stopOpacity="0.22" />
            <stop offset="1" stopColor={c} stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d="M0 0 H70 C92 18 58 40 84 58 C104 72 70 88 80 100 H0 Z" fill={`url(#w${id})`} />
        <path d="M0 0 H52 C70 22 40 46 62 66 C78 80 52 92 58 100 H0 Z" fill={c} fillOpacity="0.28" />
      </svg>
      <span
        className="absolute left-[14px] top-1/2 grid size-[46px] -translate-y-1/2 place-items-center rounded-full bg-white shadow-[0_2px_8px_rgba(0,0,0,0.12)]"
        style={{ color: c }}
      >
        <Icon name={icon} size={24} />
      </span>
    </span>
  );
}

/** Top wash for a small square card (Needs attention): wavy colour band across the top with the room-type disc. */
export function RoomArtTop({ room, className }: { room: Pick<Room, "wing" | "type">; className?: string }) {
  const id = useId().replace(/:/g, "");
  const c = wingHex(room.wing);
  return (
    <span className={cn("pointer-events-none absolute inset-x-0 top-0 h-[84px]", className)} aria-hidden="true">
      <svg viewBox="0 0 100 84" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
        <defs>
          <linearGradient id={`t${id}`} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor={c} stopOpacity="0.5" />
            <stop offset="1" stopColor={c} stopOpacity="0.12" />
          </linearGradient>
        </defs>
        <path d="M0 0 H100 V58 C80 74 62 50 44 64 C28 76 12 62 0 70 Z" fill={`url(#t${id})`} />
        <path d="M0 0 H100 V40 C78 56 60 34 40 48 C24 58 10 46 0 52 Z" fill={c} fillOpacity="0.22" />
      </svg>
      <span
        className="absolute left-3 top-3 grid size-11 place-items-center rounded-full bg-white shadow-[0_2px_8px_rgba(0,0,0,0.12)]"
        style={{ color: c }}
      >
        <Icon name={roomTypeIcon(room.type)} size={22} />
      </span>
    </span>
  );
}

/** Full-bleed version for big cards and the room header: wing-colour gradient, wave and a large faint icon. */
export function RoomArtHero({ room, className }: { room: Pick<Room, "wing" | "type">; className?: string }) {
  const c = wingHex(room.wing);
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
      <Icon name={roomTypeIcon(room.type)} size={120} className="absolute -bottom-4 -right-3 text-white/20" />
    </div>
  );
}
