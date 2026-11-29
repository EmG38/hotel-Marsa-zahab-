import type { AiFinding, Room, RoomType } from "@/lib/hotel-types";
import { inspectionPoints } from "@/lib/mock-data";

/** Name shown wherever the AI photo inspection signs off a room. */
export const AI_INSPECTOR = "Riwaq Vision";

type Box = NonNullable<AiFinding["box"]>;
type PhotoPoint = { pointId: string; label: string; box: Box };

/**
 * What the model picks out in each room type's standard inspection shot,
 * as boxes in percent of the frame. Rooms of one type share a layout, so the
 * shot from the door frames the same furniture in the same place.
 */
const PHOTO_POINTS: Record<RoomType, PhotoPoint[]> = {
  Standard: [
    { pointId: "i1", label: "Bed made · no wrinkles", box: { x: 26, y: 54, w: 47, h: 44 } },
    { pointId: "i2", label: "Pillows arranged · linen spotless", box: { x: 49, y: 51, w: 26, h: 14 } },
    { pointId: "i15", label: "Window clean · curtains aligned", box: { x: 11, y: 21, w: 26, h: 50 } },
    { pointId: "i12", label: "Lamps working", box: { x: 80, y: 41, w: 14, h: 27 } },
    { pointId: "i3", label: "Nightstand dust-free", box: { x: 73, y: 65, w: 25, h: 31 } },
    { pointId: "i4", label: "Carpet vacuumed", box: { x: 4, y: 79, w: 26, h: 20 } },
  ],
  Deluxe: [
    { pointId: "i1", label: "Bed made · throw aligned", box: { x: 42, y: 55, w: 53, h: 31 } },
    { pointId: "i2", label: "Pillows arranged · linen spotless", box: { x: 66, y: 50, w: 25, h: 15 } },
    { pointId: "i15", label: "Garden doors clean", box: { x: 23, y: 24, w: 33, h: 39 } },
    { pointId: "i11", label: "Bathrobe placed", box: { x: 0, y: 6, w: 17, h: 70 } },
    { pointId: "i3", label: "Desk & chair dust-free", box: { x: 15, y: 52, w: 21, h: 21 } },
    { pointId: "i4", label: "Floor mopped · no marks", box: { x: 22, y: 82, w: 38, h: 17 } },
  ],
  Suite: [
    { pointId: "i1", label: "Bed made · runner straight", box: { x: 43, y: 56, w: 57, h: 43 } },
    { pointId: "i2", label: "Cushions arranged", box: { x: 73, y: 46, w: 27, h: 26 } },
    { pointId: "i10", label: "Tea station stocked", box: { x: 29, y: 41, w: 20, h: 17 } },
    { pointId: "i16", label: "Armchairs aligned", box: { x: 1, y: 45, w: 27, h: 38 } },
    { pointId: "i3", label: "Bench & surfaces dust-free", box: { x: 31, y: 66, w: 38, h: 33 } },
    { pointId: "i4", label: "Carpet vacuumed", box: { x: 2, y: 76, w: 28, h: 23 } },
  ],
};

function hash(text: string) {
  let h = 0;
  for (let i = 0; i < text.length; i++) h = (h * 31 + text.charCodeAt(i)) >>> 0;
  return h;
}

function confidence(roomId: string, pointId: string) {
  return 96 + (hash(roomId + pointId) % 37) / 10;
}

export interface AiResult {
  score: number;
  findings: AiFinding[];
}

/**
 * Runs the inspection for a room. `ownPhoto` is true when the housekeeper
 * picked a photo from the gallery instead of the guided shot; the model then
 * checks the frame as a whole, so photo findings carry no boxes.
 */
export function analyseRoom(room: Room, ownPhoto: boolean): AiResult {
  const photoPoints = PHOTO_POINTS[room.type];
  const seen = new Set(photoPoints.map((p) => p.pointId));
  const findings: AiFinding[] = [
    ...photoPoints.map((p) => ({
      pointId: p.pointId,
      label: p.label,
      confidence: confidence(room.id, p.pointId),
      source: "photo" as const,
      box: ownPhoto ? undefined : p.box,
    })),
    ...inspectionPoints
      .filter((p) => !seen.has(p.id))
      .map((p) => ({
        pointId: p.id,
        label: p.label,
        confidence: confidence(room.id, p.id),
        source: "checklist" as const,
      })),
  ];
  const score = 95 + (hash(room.id) % 5);
  return { score, findings };
}

/** Average AI score of the rooms a housekeeper cleaned, or null if none yet. */
export function averageAiScore(rooms: Room[], staffId: string): number | null {
  const scores = rooms
    .filter((r) => r.attendantId === staffId)
    .flatMap((r) => r.inspections.filter((i) => i.by === "ai").map((i) => i.score));
  if (!scores.length) return null;
  return Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);
}
