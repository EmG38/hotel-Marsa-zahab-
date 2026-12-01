/**
 * AI predictive priority: orders a housekeeper's queue by what matters most
 * right now — guest asks first, then rooms with an arrival waiting, rooms the
 * guest just left, departures, and stayovers. Rooms with the guest inside or
 * DND drop to the bottom (locked, don't knock). Finished rooms sort last.
 */
import type { Room } from "./hotel-types";
import type { Pt } from "./resort-layout";
import { ENTRANCE, roomPoint, walkDistance } from "./resort-walk";

export type PriorityReason =
  | "in_progress"
  | "guest_ask"
  | "arrival"
  | "just_left"
  | "departure"
  | "stayover"
  | "guest_inside"
  | "dnd"
  | "done";

export const JUST_LEFT_MS = 20 * 60_000;

export function isGuestInside(room: Room) {
  return room.presence?.state === "in";
}

export function guestJustLeft(room: Room, now = Date.now()) {
  return room.presence?.state === "out" && now - room.presence.since < JUST_LEFT_MS;
}

/** Start is locked while the guest is inside or has DND on. */
export function isLocked(room: Room) {
  return room.status === "dirty" && (isGuestInside(room) || room.flags.includes("dnd"));
}

export function aiPriority(
  room: Room,
  now = Date.now(),
): { score: number; reason: PriorityReason } {
  if (room.status === "clean" || room.status === "inspected") return { score: 0, reason: "done" };
  // Guest QR requests jump to the very top of the queue.
  if (room.guestAsk && !room.flags.includes("dnd")) return { score: 1100, reason: "guest_ask" };
  if (room.status === "in_progress") return { score: 1000, reason: "in_progress" };
  if (room.flags.includes("dnd")) return { score: 100, reason: "dnd" };
  if (isGuestInside(room)) return { score: 120, reason: "guest_inside" };
  // Tie-break inside a band by room type (suites take longest, start them sooner).
  const size = room.type === "Suite" ? 6 : room.type === "Deluxe" ? 3 : 0;
  if (room.rush) return { score: 800 + size, reason: "arrival" };
  if (guestJustLeft(room, now)) return { score: 700 + size, reason: "just_left" };
  if (room.taskType !== "stayover") return { score: 500 + size, reason: "departure" };
  return { score: 400 + size, reason: "stayover" };
}

/** Rooms at or above this score are urgent and go first, strictly by priority
 * (guest asks, the room in progress, arrivals waiting, guests who just left). */
const URGENT = 700;

/**
 * The housekeeper's order for the shift. Urgent rooms come first by priority.
 * Everything else is then walked in the shortest order: from where she is, the
 * closest room next along the real walkways, so she finishes a wing before
 * crossing the resort. Locked rooms (guest inside, DND) wait at the end, done
 * rooms last.
 */
export function aiSort(rooms: Room[], now = Date.now(), start?: Room | null): Room[] {
  const byScore = [...rooms].sort(
    (a, b) =>
      aiPriority(b, now).score - aiPriority(a, now).score || Number(a.number) - Number(b.number),
  );
  const score = (r: Room) => aiPriority(r, now).score;
  const urgent = byScore.filter((r) => score(r) >= URGENT);
  const normal = byScore.filter((r) => score(r) < URGENT && score(r) > 120);
  const locked = byScore.filter((r) => score(r) > 0 && score(r) <= 120);
  const done = byScore.filter((r) => score(r) === 0);

  let at: Pt = urgent.length ? roomPoint(urgent.at(-1)!) : start ? roomPoint(start) : ENTRANCE;
  const walk = (band: Room[]) => {
    const left = [...band];
    const out: Room[] = [];
    while (left.length) {
      let bi = 0;
      let bd = Infinity;
      left.forEach((r, i) => {
        const d = walkDistance(at, roomPoint(r));
        if (d < bd - 0.5) {
          bd = d;
          bi = i;
        }
      });
      const [r] = left.splice(bi, 1);
      out.push(r!);
      at = roomPoint(r!);
    }
    return out;
  };
  return [...urgent, ...walk(normal), ...walk(locked), ...done];
}
