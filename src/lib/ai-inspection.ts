import type { AiFinding, Room, RoomType } from "@/lib/hotel-types";
import type { HkDictKey } from "@/lib/housekeeper-i18n";
import tvPhoto from "@/assets/photos/inspect-tv.jpg";
import vanityPhoto from "@/assets/photos/inspect-vanity.jpg";
import showerPhoto from "@/assets/photos/inspect-shower.jpg";

/** Name shown wherever the AI photo inspection signs off a room. */
export const AI_INSPECTOR = "Marsa Vision";

type Box = NonNullable<AiFinding["box"]>;

/** One thing the model checks in a shot, and what to tell the housekeeper
 * when it isn't up to standard. */
interface ShotPoint {
  id: string;
  label: string;
  redo: string;
  box: Box;
}

export type ShotId = "bed" | "tv" | "vanity" | "shower";

export interface Shot {
  id: ShotId;
  nameKey: HkDictKey;
  shortKey: HkDictKey;
  guideKey: HkDictKey;
  icon: string;
}

/**
 * The guided photo sequence, in order. Every shot must pass before the room
 * is marked Inspected; a shot with anything to redo is retaken after the fix.
 */
export const SHOTS: Shot[] = [
  { id: "bed", nameKey: "shotBed", shortKey: "shotBedShort", guideKey: "shotBedGuide", icon: "bed" },
  { id: "tv", nameKey: "shotTv", shortKey: "shotTvShort", guideKey: "shotTvGuide", icon: "tv" },
  { id: "vanity", nameKey: "shotVanity", shortKey: "shotVanityShort", guideKey: "shotVanityGuide", icon: "wash" },
  { id: "shower", nameKey: "shotShower", shortKey: "shotShowerShort", guideKey: "shotShowerGuide", icon: "shower" },
];

/** Boxes in percent of the frame. Rooms of one type share a layout, so each
 * guided shot frames the same furniture in the same place. */
const BED_POINTS: Record<RoomType, ShotPoint[]> = {
  Standard: [
    { id: "bed-made", label: "Bed made · no wrinkles", redo: "Wrinkles on the duvet — smooth and re-tuck", box: { x: 26, y: 54, w: 47, h: 44 } },
    { id: "bed-pillows", label: "Pillows arranged", redo: "Pillows uneven — plump and line up", box: { x: 49, y: 51, w: 26, h: 14 } },
    { id: "bed-window", label: "Window clean · curtains aligned", redo: "Curtain not drawn evenly — straighten", box: { x: 11, y: 21, w: 26, h: 50 } },
    { id: "bed-lamp", label: "Lamp working", redo: "Lamp off — check bulb and switch", box: { x: 80, y: 41, w: 14, h: 27 } },
    { id: "bed-nightstand", label: "Nightstand dust-free", redo: "Dust on the nightstand — wipe again", box: { x: 73, y: 65, w: 25, h: 31 } },
    { id: "bed-carpet", label: "Carpet vacuumed", redo: "Marks on the carpet — vacuum this area", box: { x: 4, y: 79, w: 26, h: 20 } },
  ],
  Deluxe: [
    { id: "bed-made", label: "Bed made · throw aligned", redo: "Throw off-centre — realign at the foot", box: { x: 42, y: 55, w: 53, h: 31 } },
    { id: "bed-pillows", label: "Pillows arranged", redo: "Pillows uneven — plump and line up", box: { x: 66, y: 50, w: 25, h: 15 } },
    { id: "bed-window", label: "Garden doors clean", redo: "Smudges on the glass — wipe the doors", box: { x: 23, y: 24, w: 33, h: 39 } },
    { id: "bed-robe", label: "Bathrobe placed", redo: "Bathrobe missing — hang a fresh one", box: { x: 0, y: 6, w: 17, h: 70 } },
    { id: "bed-desk", label: "Desk & chair dust-free", redo: "Dust on the desk — wipe again", box: { x: 15, y: 52, w: 21, h: 21 } },
    { id: "bed-floor", label: "Floor mopped · no marks", redo: "Footprints on the floor — mop this area", box: { x: 22, y: 82, w: 38, h: 17 } },
  ],
  Suite: [
    { id: "bed-made", label: "Bed made · runner straight", redo: "Runner crooked — straighten across the bed", box: { x: 43, y: 56, w: 57, h: 43 } },
    { id: "bed-pillows", label: "Cushions arranged", redo: "Cushions uneven — plump and line up", box: { x: 73, y: 46, w: 27, h: 26 } },
    { id: "bed-tea", label: "Tea station stocked", redo: "Tea station short — restock cups and sachets", box: { x: 29, y: 41, w: 20, h: 17 } },
    { id: "bed-chairs", label: "Armchairs aligned", redo: "Armchair out of place — push back in line", box: { x: 1, y: 45, w: 27, h: 38 } },
    { id: "bed-bench", label: "Bench & surfaces dust-free", redo: "Dust on the bench — wipe again", box: { x: 31, y: 66, w: 38, h: 33 } },
    { id: "bed-carpet", label: "Carpet vacuumed", redo: "Marks on the carpet — vacuum this area", box: { x: 2, y: 76, w: 28, h: 23 } },
  ],
};

const SHOT_POINTS: Record<Exclude<ShotId, "bed">, ShotPoint[]> = {
  tv: [
    { id: "tv-screen", label: "TV screen dust-free", redo: "Fingerprints on the screen — wipe with dry cloth", box: { x: 32.5, y: 13, w: 36, h: 33 } },
    { id: "tv-console", label: "Console dust-free", redo: "Dust on the console — wipe the top", box: { x: 24, y: 56, w: 58, h: 26 } },
    { id: "tv-remote", label: "Remote & magazines placed", redo: "Remote missing — place it on the console", box: { x: 66, y: 52, w: 12, h: 7 } },
    { id: "tv-lamp", label: "Floor lamp working", redo: "Floor lamp off — check bulb and switch", box: { x: 80.5, y: 18, w: 12, h: 56 } },
    { id: "tv-chair", label: "Armchair & cushion aligned", redo: "Cushion fallen — set it upright", box: { x: 0, y: 49, w: 20.5, h: 40 } },
    { id: "tv-carpet", label: "Carpet vacuumed", redo: "Crumbs on the carpet — vacuum here", box: { x: 22, y: 84, w: 50, h: 15 } },
  ],
  vanity: [
    { id: "van-mirror", label: "Mirror streak-free", redo: "Streaks on the mirror — wipe again", box: { x: 10.5, y: 1, w: 56, h: 38 } },
    { id: "van-sink-l", label: "Left sink spotless", redo: "Water marks in the left sink — rinse and dry", box: { x: 10, y: 49, w: 21, h: 8 } },
    { id: "van-sink-r", label: "Right sink spotless", redo: "Hair in the right sink — clean and dry", box: { x: 51.5, y: 47.5, w: 18, h: 7 } },
    { id: "van-toiletries", label: "Toiletries complete", redo: "One toiletry missing — refill the tray", box: { x: 35, y: 41.5, w: 13.5, h: 9.5 } },
    { id: "van-towel", label: "Hand towel on ring", redo: "Hand towel missing — hang a fresh one", box: { x: 76, y: 21.5, w: 7, h: 26.5 } },
    { id: "van-spare", label: "Spare towels folded", redo: "Spare towels untidy — refold and stack", box: { x: 31.5, y: 71, w: 26, h: 17 } },
  ],
  shower: [
    { id: "sh-glass", label: "Shower glass & floor clean", redo: "Water spots on the glass — squeegee again", box: { x: 13, y: 8, w: 25, h: 67 } },
    { id: "sh-niche", label: "Shower toiletries complete", redo: "Shampoo missing — refill the niche", box: { x: 13.3, y: 31.5, w: 7.5, h: 11.5 } },
    { id: "sh-toilet", label: "Toilet sanitised · lid down", redo: "Toilet not sanitised — clean and close the lid", box: { x: 45, y: 64.5, w: 10, h: 16.5 } },
    { id: "sh-paper", label: "Toilet paper stocked", redo: "Roll almost empty — replace it", box: { x: 61, y: 58.5, w: 4.5, h: 7 } },
    { id: "sh-towels", label: "Bath towels on rail", redo: "Bath towels missing — hang a full set", box: { x: 72, y: 12, w: 18.5, h: 58 } },
    { id: "sh-mat", label: "Bath mat placed", redo: "Bath mat missing — lay a fresh one", box: { x: 32, y: 91, w: 25.5, h: 9 } },
    { id: "sh-bin", label: "Bin emptied", redo: "Bin not emptied — empty and reline", box: { x: 57.5, y: 72, w: 5, h: 12.5 } },
  ],
};

export function shotPoints(room: Room, shot: ShotId): ShotPoint[] {
  return shot === "bed" ? BED_POINTS[room.type] : SHOT_POINTS[shot];
}

/** The reference frame shown in the viewfinder for a shot. */
export function shotPhoto(room: Room, shot: ShotId): string | undefined {
  if (shot === "bed") return room.photo;
  return { tv: tvPhoto, vanity: vanityPhoto, shower: showerPhoto }[shot];
}

/** Suite bedroom photos are 4:3; every other guided frame is 3:2. */
export function shotAspect(room: Room, shot: ShotId, ownPhoto: boolean) {
  if (ownPhoto) return "aspect-[4/3]";
  return shot === "bed" && room.type === "Suite" ? "aspect-[4/3]" : "aspect-[3/2]";
}

function hash(text: string) {
  let h = 0;
  for (let i = 0; i < text.length; i++) h = (h * 31 + text.charCodeAt(i)) >>> 0;
  return h;
}

function confidence(seed: string) {
  return 96 + (hash(seed) % 37) / 10;
}

/**
 * Which points fail on a given attempt. Only the first photo of a shot can
 * find something to redo — once the housekeeper fixes it and retakes, the
 * shot passes. Every room has at least one shot with a redo.
 */
function failingPoints(room: Room, shot: ShotId, attempt: number, points: ShotPoint[]): Set<string> {
  if (attempt > 1) return new Set();
  const index = SHOTS.findIndex((s) => s.id === shot);
  const forced = hash(room.id) % SHOTS.length === index;
  const extra = hash(room.id + shot) % 4 === 0;
  if (!forced && !extra) return new Set();
  const first = points[hash(room.id + shot + "p") % points.length]!;
  const failing = new Set([first.id]);
  if (forced && hash(room.id + "two") % 3 === 0) {
    const second = points[(hash(room.id + shot + "q") % (points.length - 1) + 1 + points.indexOf(first)) % points.length]!;
    failing.add(second.id);
  }
  return failing;
}

export interface ShotResult {
  shot: ShotId;
  attempt: number;
  findings: AiFinding[];
  passed: boolean;
}

/**
 * Checks one photo. `ownPhoto` is true when the housekeeper picked a photo
 * from the gallery instead of the guided frame; the model then checks the
 * frame as a whole, so findings carry no boxes.
 */
export function analyseShot(room: Room, shot: ShotId, attempt: number, ownPhoto: boolean): ShotResult {
  const points = shotPoints(room, shot);
  const failing = failingPoints(room, shot, attempt, points);
  const findings: AiFinding[] = points.map((p) => {
    const passed = !failing.has(p.id);
    return {
      pointId: p.id,
      label: passed ? p.label : p.redo,
      confidence: confidence(room.id + p.id + attempt),
      source: "photo" as const,
      shot,
      passed,
      box: ownPhoto ? undefined : p.box,
    };
  });
  return { shot, attempt, findings, passed: failing.size === 0 };
}

export interface AiResult {
  score: number;
  findings: AiFinding[];
  /** Points the housekeeper had to redo before the room passed. */
  redos: number;
  /** Photos the housekeeper took from the gallery, keyed by shot. */
  shotPhotos: Partial<Record<ShotId, string>>;
}

/** Final score once every shot has passed — each redo costs a little. */
export function scoreRoom(room: Room, passed: ShotResult[], redos: number, shotPhotos: AiResult["shotPhotos"]): AiResult {
  const score = Math.max(85, 99 - (hash(room.id) % 3) - redos * 3);
  return { score, findings: passed.flatMap((r) => r.findings), redos, shotPhotos };
}

/** A clean pass of every shot — used to show the report of a room that was
 * inspected before this session. */
export function passedReport(room: Room): ShotResult[] {
  return SHOTS.map((s) => analyseShot(room, s.id, 2, false));
}

/** Average AI score of the rooms a housekeeper cleaned, or null if none yet. */
export function averageAiScore(rooms: Room[], staffId: string): number | null {
  const scores = rooms
    .filter((r) => r.attendantId === staffId)
    .flatMap((r) => r.inspections.filter((i) => i.by === "ai").map((i) => i.score));
  if (!scores.length) return null;
  return Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);
}
