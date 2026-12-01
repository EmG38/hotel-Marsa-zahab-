/**
 * Smart resort event engine — the one shared building block behind the
 * sensor features (presence, wristband, SOS, minibar, guest QR requests and
 * the AI auto-assignment). The store keeps a SmartState, writes it to
 * localStorage and appends every change to a timestamped event feed, so the
 * manager dashboard can read the very same feed.
 *
 * Storage keys (shared with the dashboard):
 *   md-smart-state   the live layer (presence, minibar, band, SOS…)
 *   md-smart-events  the event feed, newest first, capped at 200
 */
import type { GuestAskKind, MinibarItem, Room, Staff } from "./hotel-types";
import { wings } from "./mock-data";
import type { FolioLine, GuestOrder } from "./guest-services";

export const SMART_STATE_KEY = "md-smart-state";
export const SMART_EVENTS_KEY = "md-smart-events";

export type SmartEventType =
  | "presence.left"
  | "presence.returned"
  | "band.paired"
  | "band.returned"
  | "band.tap_in"
  | "band.tap_out"
  | "sos.raised"
  | "sos.safe"
  | "minibar.consumed"
  | "minibar.restocked"
  | "guest.request"
  | "guest.on_the_way"
  | "guest.delivered"
  | "folio.posted"
  | "ai.assigned";

export interface SmartEvent {
  id: string;
  type: SmartEventType;
  /** ISO timestamp. */
  at: string;
  roomId?: string | undefined;
  roomNumber?: string | undefined;
  wing?: string | undefined;
  staffId?: string | undefined;
  staffName?: string | undefined;
  /** One human-readable line, e.g. "Guest left Room 214". */
  detail: string;
}

export interface BandPairing {
  bandId: string;
  staffId: string;
  pairedAt: number;
}

export interface BandTap {
  roomId: string;
  staffId: string;
  at: number;
}

export interface SosAlert {
  staffId: string;
  roomId: string | null;
  at: number;
  status: "active" | "safe";
}

export interface SmartState {
  presence: Record<string, { state: "in" | "out"; since: number }>;
  minibar: Record<string, MinibarItem[]>;
  asks: Record<string, { kind: GuestAskKind; at: number }>;
  /** roomId → who the AI assigned it to, and when. */
  aiAdded: Record<string, { staffId: string; at: number }>;
  band: BandPairing | null;
  /** Rooms the wristband is currently tapped into, by roomId. */
  taps: Record<string, BandTap>;
  sos: SosAlert | null;
  /** Requests guests sent from the in-room QR page, newest first. */
  orders: GuestOrder[];
  /** Extras on each room's bill, by roomId, posted on delivery. */
  folio: Record<string, FolioLine[]>;
  events: SmartEvent[];
}

export const emptySmart: SmartState = {
  presence: {},
  minibar: {},
  asks: {},
  aiAdded: {},
  band: null,
  taps: {},
  sos: null,
  orders: [],
  folio: {},
  events: [],
};

/** First load: guests are in some stayover rooms, out of others. */
export function seedSmart(rooms: Room[]): SmartState {
  const now = Date.now();
  const presence: SmartState["presence"] = {};
  const minibar: SmartState["minibar"] = {};
  rooms.forEach((r, i) => {
    if (r.occupancy !== "occupied") return;
    const inside = i % 2 === 0 && r.status !== "in_progress";
    presence[r.id] = { state: inside ? "in" : "out", since: now - (12 + (i % 50)) * 60_000 };
    if (!inside && r.status === "dirty") minibar[r.id] = consume(i);
  });
  return { ...emptySmart, presence, minibar, ...seedOrders(rooms, now) };
}

/** A few requests already in the day, one of them late, so every screen has something to show. */
export function seedOrders(rooms: Room[], now: number): Pick<SmartState, "orders" | "folio"> {
  const stay = rooms.filter((r) => r.occupancy === "occupied" && r.attendantId);
  const a = stay[3];
  const b = stay[8];
  const c = stay[14];
  const orders: GuestOrder[] = [];
  const folio: SmartState["folio"] = {};
  const min = 60_000;
  if (a)
    orders.push({
      id: "GO-1003", roomId: a.id, roomNumber: a.number, category: "housekeeping", dept: "housekeeping",
      lines: [{ itemId: "towels", qty: 2 }, { itemId: "water", qty: 2 }], status: "sent",
      sentAt: now - 22 * min, staffId: a.attendantId, charge: 0,
    });
  if (b)
    orders.push({
      id: "GO-1002", roomId: b.id, roomNumber: b.number, category: "dining", dept: "housekeeping",
      lines: [{ itemId: "karak", qty: 2 }], status: "on_the_way",
      sentAt: now - 12 * min, onWayAt: now - 6 * min, staffId: b.attendantId, charge: 30,
    });
  if (c) {
    orders.push({
      id: "GO-1001", roomId: c.id, roomNumber: c.number, category: "dining", dept: "housekeeping",
      lines: [{ itemId: "machboos", qty: 1 }, { itemId: "juice", qty: 2 }], status: "delivered",
      sentAt: now - 95 * min, onWayAt: now - 88 * min, deliveredAt: now - 70 * min, staffId: c.attendantId, charge: 135,
    });
    folio[c.id] = [
      { orderId: "GO-1001", label: "Chicken machboos", qty: 1, amount: 85, at: now - 70 * min },
      { orderId: "GO-1001", label: "Fresh orange juice", qty: 2, amount: 50, at: now - 70 * min },
    ];
  }
  return { orders, folio };
}

const MINIBAR_POOL = ["Water", "Orange juice", "Cola", "Mixed nuts", "Chocolate", "Shampoo", "Body lotion"];

/** A small, believable set of items a guest took. */
export function consume(seed: number): MinibarItem[] {
  const n = 1 + (seed % 3);
  const items: MinibarItem[] = [];
  for (let k = 0; k < n; k++) {
    const item = MINIBAR_POOL[(seed * 3 + k * 5) % MINIBAR_POOL.length]!;
    if (items.some((x) => x.item === item)) continue;
    items.push({ item, qty: item === "Water" ? 2 : 1 });
  }
  return items;
}

export function minibarLine(items: MinibarItem[]) {
  return items.map((m) => `${m.qty} ${m.item}`).join(", ");
}

export function makeEvent(
  type: SmartEventType,
  detail: string,
  ctx: { room?: Room | undefined; staff?: Staff | undefined } = {},
): SmartEvent {
  return {
    id: `${type}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    type,
    at: new Date().toISOString(),
    roomId: ctx.room?.id,
    roomNumber: ctx.room?.number,
    wing: ctx.room ? wings[ctx.room.wing].name : undefined,
    staffId: ctx.staff?.id,
    staffName: ctx.staff?.name,
    detail,
  };
}

export function loadSmart(): SmartState | null {
  try {
    const raw = window.localStorage.getItem(SMART_STATE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SmartState>;
    const events = JSON.parse(window.localStorage.getItem(SMART_EVENTS_KEY) ?? "[]") as SmartEvent[];
    return { ...emptySmart, ...parsed, events };
  } catch {
    return null;
  }
}

export function saveSmart(s: SmartState) {
  try {
    const { events, ...rest } = s;
    window.localStorage.setItem(SMART_STATE_KEY, JSON.stringify(rest));
    window.localStorage.setItem(SMART_EVENTS_KEY, JSON.stringify(events.slice(0, 200)));
  } catch {
    /* private mode: keep in memory only */
  }
}

/** A shared wristband from the dock at the staff entrance. */
export function pickBandId() {
  return `B-${String(1 + Math.floor(Math.random() * 24)).padStart(2, "0")}`;
}

/** "Room 418 · Dune Wing" — where an SOS or a tap happened. */
export function roomPlace(room: Room | undefined) {
  if (!room) return "Staff entrance";
  return `${wings[room.wing].name}, level ${room.level} · near Room ${room.number}`;
}
