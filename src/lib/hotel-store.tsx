import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { toast } from "sonner";
import type {
  GuestAskKind,
  GuestRequest,
  GuestRequestStatus,
  Issue,
  IssueStatus,
  Reservation,
  Role,
  Room,
  RoomFlag,
  RoomStatus,
  Staff,
} from "./hotel-types";
import {
  buildRooms,
  guestRequests as seedGuestRequests,
  issues as seedIssues,
  reservations as seedReservations,
  staff as seedStaff,
  checklistTemplateFor,
  wings,
} from "./mock-data";
import { detectAnomalies } from "./checklist";
import type { AiResult } from "./ai-inspection";
import {
  consume,
  emptySmart,
  loadSmart,
  makeEvent,
  minibarLine,
  pickBandId,
  roomPlace,
  saveSmart,
  seedOrders,
  seedSmart,
  type SmartEvent,
  type SmartState,
} from "./smart-engine";
import { currentHkT } from "./housekeeper-i18n";
import {
  categoryById,
  ITEMS,
  orderText,
  priceLines,
  type CategoryId,
  type GuestOrder,
  type OrderLine,
  type OrderStatus,
} from "./guest-services";

function nowClock() {
  return new Date().toTimeString().slice(0, 5);
}

/** Minutes between two "HH:MM" clock strings — good enough for this demo's
 * mock clock, same simplification Riwaq's own demo clock uses. */
function minutesBetween(start: string, end: string) {
  const [sh, sm] = start.split(":").map(Number);
  const [eh, em] = end.split(":").map(Number);
  return Math.max(0, eh! * 60 + em! - (sh! * 60 + sm!));
}

interface HotelState {
  role: Role;
  setRole: (r: Role) => void;
  rooms: Room[];
  staff: Staff[];
  issues: Issue[];
  reservations: Reservation[];
  guestRequests: GuestRequest[];
  /** Set by global search to ask the Property Board to open a room's panel on next render. */
  focusRoomId: string | null;
  setFocusRoomId: (id: string | null) => void;
  /** Set by global search to ask Check-In to pre-select a reservation on next render. */
  focusReservationId: string | null;
  setFocusReservationId: (id: string | null) => void;
  /** Which housekeeper is "signed in" on the mobile app preview (shared-device style, no password).
   * Signing out (null) returns the paired wristband to the dock. */
  currentStaffId: string | null;
  setCurrentStaffId: (id: string | null) => void;
  roomById: (id: string | null) => Room | undefined;
  staffById: (id: string | null) => Staff | undefined;
  workload: (staffId: string) => number;
  assignRoom: (roomId: string, staffId: string | null) => void;
  setRoomStatus: (roomId: string, status: RoomStatus, note?: string) => void;
  toggleRush: (roomId: string) => void;
  toggleFlag: (roomId: string, flag: RoomFlag) => void;
  /** Replaces the room's single free-text note without changing its status. */
  setRoomNote: (roomId: string, note: string) => void;
  setIssueStatus: (issueId: string, status: IssueStatus) => void;
  reportIssue: (input: {
    roomId: string;
    category: string;
    description: string;
    reportedBy: string;
    severity?: Issue["severity"];
  }) => void;
  checkIn: (reservationId: string, roomId: string) => void;
  updateReservationTimes: (
    reservationId: string,
    times: { expectedCheckIn?: string; expectedCheckOut?: string },
  ) => void;
  /** ── Housekeeper cleaning checklist ── */
  startCleaning: (roomId: string, actor: string) => void;
  toggleChecklistItem: (roomId: string, itemId: string, actor: string) => void;
  skipChecklistItem: (roomId: string, itemId: string, reason: string) => void;
  attachChecklistPhoto: (roomId: string, itemId: string, actor: string) => void;
  /** ── AI photo inspection ── the housekeeper's photo is the inspection;
   * a pass makes the room Inspected straight away, with no supervisor step. */
  completeAiInspection: (
    roomId: string,
    actor: string,
    result: AiResult,
    photo?: string,
  ) => void;
  /** ── Guest requests ── */
  setGuestRequestStatus: (
    requestId: string,
    status: GuestRequestStatus,
    assignedTo?: string | null,
  ) => void;
  /** ── Smart resort layer (sensors, wristband, SOS, AI assignment) ── */
  smart: SmartState;
  events: SmartEvent[];
  /** Pairs a shared band from the staff-entrance dock to this housekeeper. */
  pairBand: (staffId: string) => string;
  /** Band tapped on the door reader: starts the cleaning timer. */
  tapIn: (roomId: string, staffId: string) => void;
  raiseSos: (staffId: string) => void;
  markSafe: () => void;
  /** ── In-room QR guest services ── */
  placeOrder: (roomId: string, category: CategoryId | "sos", lines: OrderLine[], note?: string) => GuestOrder | null;
  advanceOrder: (orderId: string, status: OrderStatus) => void;
}

const HotelContext = createContext<HotelState | null>(null);

export function HotelProvider({ children }: { children: ReactNode }) {
  const [role, setRole] = useState<Role>("manager");
  const [baseRooms, setRooms] = useState<Room[]>(() => buildRooms());
  const [staff] = useState<Staff[]>(seedStaff);
  const [issues, setIssues] = useState<Issue[]>(seedIssues);
  const [reservations, setReservations] = useState<Reservation[]>(seedReservations);
  const [guestRequests, setGuestRequests] = useState<GuestRequest[]>(seedGuestRequests);
  const [focusRoomId, setFocusRoomId] = useState<string | null>(null);
  const [focusReservationId, setFocusReservationId] = useState<string | null>(null);
  const [currentStaffId, setStaffIdRaw] = useState<string | null>(null);
  const [smart, setSmart] = useState<SmartState>(emptySmart);
  const [hydrated, setHydrated] = useState(false);

  // Live layer loads after mount so the server HTML and first paint agree.
  useEffect(() => {
    const saved = loadSmart();
    setSmart(
      saved
        ? {
            ...saved,
            taps: {},
            // No in-room dining (owner, 2026-12-01): food requests saved earlier never reach the housekeeper.
            orders: saved.orders.filter((o) => o.category !== "dining" && !o.lines.some((l) => ITEMS.some((i) => i.category === "dining" && i.id === l.itemId))),
            // Saved before guest services existed, or before in-room food became included (no food on a bill):
            // start the day's requests again.
            ...((saved.orders.length === 0 && Object.keys(saved.folio).length === 0) ||
            Object.values(saved.folio).flat().some((l) => ITEMS.some((i) => i.name === l.label && i.pricing.kind === "included"))
              ? seedOrders(baseRooms, Date.now())
              : {}),
          }
        : seedSmart(baseRooms),
    );
    setHydrated(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (hydrated) saveSmart(smart);
  }, [smart, hydrated]);

  /** Rooms with the sensor layer merged in — what every screen reads. */
  const rooms = useMemo<Room[]>(
    () =>
      baseRooms.map((r) => {
        const added = smart.aiAdded[r.id];
        return {
          ...r,
          attendantId: added ? added.staffId : r.attendantId,
          presence: smart.presence[r.id],
          minibarUsed: smart.minibar[r.id],
          guestAsk: smart.asks[r.id],
          aiAddedAt: added?.at,
        };
      }),
    [baseRooms, smart.aiAdded, smart.presence, smart.minibar, smart.asks],
  );

  const roomsRef = useRef(rooms);
  roomsRef.current = rooms;
  const smartRef = useRef(smart);
  smartRef.current = smart;
  const staffById = useCallback((id: string | null) => (id ? staff.find((s) => s.id === id) : undefined), [staff]);

  const log = useCallback((...events: SmartEvent[]) => {
    setSmart((s) => ({ ...s, events: [...events, ...s.events].slice(0, 200) }));
  }, []);

  const patchRoom = useCallback((roomId: string, patch: (r: Room) => Room) => {
    setRooms((prev) => prev.map((r) => (r.id === roomId ? patch(r) : r)));
  }, []);

  const startCleaning = useCallback(
    (roomId: string, actor: string) => {
      patchRoom(roomId, (r) => ({
        ...r,
        status: "in_progress",
        attendantId: r.attendantId ?? actor,
        cleaningStartedAt: nowClock(),
        lastUpdated: nowClock(),
      }));
      setSmart((s) => {
        if (!s.asks[roomId]) return s;
        const asks = { ...s.asks };
        delete asks[roomId];
        return { ...s, asks };
      });
    },
    [patchRoom],
  );

  const completeAiInspection = useCallback(
    (roomId: string, actor: string, result: AiResult, photo?: string) => {
      patchRoom(roomId, (r) => {
        const at = nowClock();
        const minutes = r.cleaningStartedAt ? minutesBetween(r.cleaningStartedAt, at) : undefined;
        // The AI photos decide; the cleaning checklist is filled in from them.
        const checklist = { ...r.checklist };
        for (const it of checklistTemplateFor(r.taskType === "reclean" ? "departure" : r.taskType)) {
          if (!checklist[it.id]) checklist[it.id] = { status: "done", at, ...(it.photo ? { photo: true } : {}) };
          else if (it.photo && checklist[it.id]?.status === "done") checklist[it.id] = { ...checklist[it.id]!, photo: true };
        }
        return {
          ...r,
          checklist,
          status: "inspected" as const,
          rush: false,
          eta: null,
          lastUpdated: at,
          attendantId: r.attendantId ?? actor,
          anomalies: detectAnomalies(r, minutes),
          inspections: [
            ...r.inspections,
            {
              by: "ai",
              at,
              score: result.score,
              result: "passed" as const,
              failedPoints: [],
              note: undefined,
              photoBy: actor,
              photo,
              findings: result.findings,
              redos: result.redos,
              shotPhotos: result.shotPhotos,
            },
          ],
        };
      });
      // Band taps out on the way out; the restock clears the minibar sensor.
      const room = roomsRef.current.find((r) => r.id === roomId);
      const who = staffById(actor);
      setSmart((s) => {
        const taps = { ...s.taps };
        const tap = taps[roomId];
        delete taps[roomId];
        const minibar = { ...s.minibar };
        const had = minibar[roomId];
        delete minibar[roomId];
        const asks = { ...s.asks };
        delete asks[roomId];
        const events: SmartEvent[] = [];
        if (tap) {
          const mins = Math.max(1, Math.round((Date.now() - tap.at) / 60_000));
          events.push(
            makeEvent("band.tap_out", `${who?.name ?? "Housekeeper"} tapped out of Room ${room?.number} after ${mins} min`, {
              room,
              staff: who,
            }),
          );
        }
        if (had?.length) {
          events.push(
            makeEvent("minibar.restocked", `Room ${room?.number} minibar restocked: ${minibarLine(had)}`, {
              room,
              staff: who,
            }),
          );
        }
        return { ...s, taps, minibar, asks, events: [...events, ...s.events].slice(0, 200) };
      });
    },
    [patchRoom, staffById],
  );

  const setCurrentStaffId = useCallback(
    (id: string | null) => {
      if (id === null) {
        setSmart((s) => {
          if (!s.band) return s;
          const who = staffById(s.band.staffId);
          return {
            ...s,
            band: null,
            events: [
              makeEvent("band.returned", `${who?.name ?? "Housekeeper"} returned band ${s.band.bandId} to the dock`, {
                staff: who,
              }),
              ...s.events,
            ].slice(0, 200),
          };
        });
      }
      setStaffIdRaw(id);
    },
    [staffById],
  );

  const pairBand = useCallback(
    (staffId: string) => {
      const bandId = pickBandId();
      const who = staffById(staffId);
      setSmart((s) => ({
        ...s,
        band: { bandId, staffId, pairedAt: Date.now() },
        events: [
          makeEvent("band.paired", `Band ${bandId} paired to ${who?.name ?? "housekeeper"} at the staff entrance`, {
            staff: who,
          }),
          ...s.events,
        ].slice(0, 200),
      }));
      return bandId;
    },
    [staffById],
  );

  const tapIn = useCallback(
    (roomId: string, staffId: string) => {
      const room = roomsRef.current.find((r) => r.id === roomId);
      const who = staffById(staffId);
      startCleaning(roomId, staffId);
      setSmart((s) => ({
        ...s,
        taps: { ...s.taps, [roomId]: { roomId, staffId, at: Date.now() } },
        events: [
          makeEvent("band.tap_in", `${who?.name ?? "Housekeeper"} tapped in · Room ${room?.number} · cleaning started`, {
            room,
            staff: who,
          }),
          ...s.events,
        ].slice(0, 200),
      }));
    },
    [startCleaning, staffById],
  );

  const raiseSos = useCallback(
    (staffId: string) => {
      const who = staffById(staffId);
      const mine = roomsRef.current.filter((r) => r.attendantId === staffId);
      const tapRoomId = Object.values(smartRef.current.taps).find((t) => t.staffId === staffId)?.roomId;
      const room =
        mine.find((r) => r.id === tapRoomId) ?? mine.find((r) => r.status === "in_progress") ?? mine[0];
      setSmart((s) => ({
        ...s,
        sos: { staffId, roomId: room?.id ?? null, at: Date.now(), status: "active" },
        events: [
          makeEvent("sos.raised", `SOS · ${who?.name ?? "Housekeeper"} · ${roomPlace(room)}`, { room, staff: who }),
          ...s.events,
        ].slice(0, 200),
      }));
    },
    [staffById],
  );

  const markSafe = useCallback(() => {
    setSmart((s) => {
      if (!s.sos) return s;
      const who = staffById(s.sos.staffId);
      return {
        ...s,
        sos: { ...s.sos, status: "safe" },
        events: [makeEvent("sos.safe", `${who?.name ?? "Housekeeper"} marked themselves safe`, { staff: who }), ...s.events].slice(0, 200),
      };
    });
  }, [staffById]);

  /* ───────────────────────── Guest services (in-room QR) ───────────────────────── */

  const placeOrder = useCallback(
    (roomId: string, category: CategoryId | "sos", lines: OrderLine[], note?: string) => {
      const room = roomsRef.current.find((r) => r.id === roomId);
      if (!room) return null;
      // In-room dining is not offered (owner, 2026-12-01).
      if (category === "dining") return null;
      lines = lines.filter((l) => !ITEMS.some((i) => i.category === "dining" && i.id === l.itemId));
      if (!lines.length) return null;
      const dept = category === "sos" ? "security" : categoryById(category).dept;
      const earlier = smartRef.current.orders.filter((o) => o.roomId === roomId);
      const charge = priceLines(lines, earlier).reduce((n, l) => n + l.amount, 0);
      const order: GuestOrder = {
        id: `GO-${1004 + smartRef.current.orders.length}`,
        roomId,
        roomNumber: room.number,
        category,
        dept,
        lines: lines.filter((l) => l.qty > 0),
        note: note?.trim() || undefined,
        status: "sent",
        sentAt: Date.now(),
        staffId: dept === "housekeeping" ? room.attendantId : null,
        charge,
      };
      const who = staffById(order.staffId);
      const to = dept === "housekeeping" ? (who?.name ?? "Housekeeping") : dept === "front_office" ? "Reception" : "Security";
      setSmart((s) => ({
        ...s,
        orders: [order, ...s.orders],
        events: [
          makeEvent("guest.request", `Guest in Room ${room.number}: ${orderText(order)} (in-room QR) · sent to ${to}`, {
            room,
            staff: who,
          }),
          ...s.events,
        ].slice(0, 200),
      }));
      return order;
    },
    [staffById],
  );

  const advanceOrder = useCallback(
    (orderId: string, status: OrderStatus) => {
      setSmart((s) => {
        const o = s.orders.find((x) => x.id === orderId);
        if (!o || o.status === status) return s;
        const now = Date.now();
        const next: GuestOrder = {
          ...o,
          status,
          onWayAt: status !== "sent" ? (o.onWayAt ?? now) : o.onWayAt,
          deliveredAt: status === "delivered" ? now : o.deliveredAt,
        };
        const room = roomsRef.current.find((r) => r.id === o.roomId);
        const who = staffById(o.staffId);
        const events: SmartEvent[] = [];
        let folio = s.folio;
        if (status === "delivered") {
          events.push(makeEvent("guest.delivered", `Room ${o.roomNumber}: ${orderText(o)} delivered`, { room, staff: who }));
          if (o.charge > 0) {
            // Price again against the requests before this one, so "first N free" holds.
            const earlier = s.orders.filter((x) => x.roomId === o.roomId && x.sentAt < o.sentAt);
            const lines = priceLines(o.lines, earlier)
              .filter((l) => l.amount > 0)
              .map((l) => ({ orderId: o.id, label: l.item.name, qty: l.paidQty, amount: l.amount, at: now }));
            folio = { ...s.folio, [o.roomId]: [...(s.folio[o.roomId] ?? []), ...lines] };
            events.push(makeEvent("folio.posted", `QAR ${o.charge} posted to Room ${o.roomNumber}'s bill`, { room }));
          }
        } else if (status === "on_the_way") {
          events.push(makeEvent("guest.on_the_way", `Room ${o.roomNumber}: ${orderText(o)} on the way`, { room, staff: who }));
        }
        return {
          ...s,
          orders: s.orders.map((x) => (x.id === orderId ? next : x)),
          folio,
          events: [...events, ...s.events].slice(0, 200),
        };
      });
    },
    [staffById],
  );

  /* ───────────────────────── Event engine ─────────────────────────
   * Timed, believable sensor events while a housekeeper is signed in: a guest
   * asks for cleaning from the in-room QR, a stayover guest leaves (minibar
   * sensors log what was taken), the AI auto-assignment adds a room, and
   * guests come and go around the resort following the daily curve. */
  useEffect(() => {
    if (!hydrated || !currentStaffId) return;
    const staffId = currentStaffId;
    const me = staffById(staffId);

    // Signing in: one small guest request is waiting on her list (towels and water), so the flow is visible.
    setSmart((s) => {
      if (s.orders.some((o) => o.staffId === staffId && o.status !== "delivered")) return s;
      const room = roomsRef.current.find((r) => r.attendantId === staffId && r.occupancy === "occupied");
      if (!room) return s;
      const order: GuestOrder = {
        id: `GO-${1004 + s.orders.length}`,
        roomId: room.id,
        roomNumber: room.number,
        category: "housekeeping",
        dept: "housekeeping",
        lines: [{ itemId: "towels", qty: 2 }, { itemId: "water", qty: 2 }],
        status: "sent",
        sentAt: Date.now() - 4 * 60_000,
        staffId,
        charge: 0,
      };
      return { ...s, orders: [order, ...s.orders] };
    });
    const mine = () => roomsRef.current.filter((r) => r.attendantId === staffId);
    const t = () => currentHkT();

    const guestLeaves = (room: Room, notify: boolean) => {
      const items = consume(Number(room.number) + new Date().getMinutes());
      setSmart((s) => ({
        ...s,
        presence: { ...s.presence, [room.id]: { state: "out", since: Date.now() } },
        minibar: { ...s.minibar, [room.id]: [...(s.minibar[room.id] ?? []), ...items] },
        events: [
          makeEvent("minibar.consumed", `Room ${room.number} minibar: ${minibarLine(items)} taken`, { room }),
          makeEvent("presence.left", `Guest left Room ${room.number}`, { room }),
          ...s.events,
        ].slice(0, 200),
      }));
      if (notify)
        toast.success(`${t().t("room")} ${room.number} · ${t().t("guestJustLeft")}`, {
          description: `${t().t("presenceSensor")} · ${t().t("minibarRestock")}: ${minibarLine(items)}`,
          duration: 6000,
        });
    };

    const guestReturns = (room: Room) => {
      setSmart((s) => ({
        ...s,
        presence: { ...s.presence, [room.id]: { state: "in", since: Date.now() } },
        events: [makeEvent("presence.returned", `Guest back in Room ${room.number}`, { room }), ...s.events].slice(0, 200),
      }));
    };

    const fireLeft = () => {
      const c = mine().filter((r) => r.status === "dirty" && r.presence?.state === "in" && !r.flags.includes("dnd"));
      const room = c[0] ?? mine().find((r) => r.status === "dirty" && r.occupancy === "occupied" && !r.presence);
      if (room) guestLeaves(room, true);
    };

    const fireAsk = (kind: GuestAskKind) => {
      const c = mine().filter((r) => r.status === "dirty" && !r.guestAsk && !r.flags.includes("dnd"));
      const free = c.filter((r) => r.presence?.state !== "in");
      // A guest inside who presses "clean my room now" is on the way out.
      const room = free.find((r) => r.occupancy === "occupied") ?? free[0] ?? c[0];
      if (!room) return;
      setSmart((s) => ({
        ...s,
        presence:
          room.presence?.state === "in"
            ? { ...s.presence, [room.id]: { state: "out", since: Date.now() } }
            : s.presence,
        asks: { ...s.asks, [room.id]: { kind, at: Date.now() } },
        events: [
          makeEvent("guest.request", `Guest in Room ${room.number}: ${kind.replace("_", " ")} (in-room QR)`, { room }),
          ...s.events,
        ].slice(0, 200),
      }));
      toast.warning(`${t().t("room")} ${room.number} · ${t().t(`guestAsk_${kind}`)}`, {
        description: `${t().t("viaRoomQr")} · ${t().t("upNext")}`,
        duration: 6000,
      });
    };

    const fireAssign = () => {
      const myWings = new Set(mine().map((r) => r.wing));
      const open = roomsRef.current.filter(
        (r) => !r.attendantId && r.status === "dirty" && !r.flags.includes("ooo") && !r.flags.includes("oos"),
      );
      // Prefer the same wing, and a stayover with the guest still inside, so
      // the presence sensor can free it up later in the shift.
      const room =
        open.find((r) => myWings.has(r.wing) && r.presence?.state === "in") ??
        open.find((r) => r.presence?.state === "in") ??
        open.find((r) => myWings.has(r.wing)) ??
        open[0];
      if (!room) return;
      setSmart((s) => ({
        ...s,
        aiAdded: { ...s.aiAdded, [room.id]: { staffId, at: Date.now() } },
        events: [
          makeEvent("ai.assigned", `AI added Room ${room.number} to ${me?.name ?? "housekeeper"} to balance ${wings[room.wing].name}`, {
            room,
            staff: me,
          }),
          ...s.events,
        ].slice(0, 200),
      }));
      toast.info(t().t("newRoomAdded"), {
        description: `${t().t("room")} ${room.number} · ${wings[room.wing].name} · ${t().t("aiBalanced")}`,
        duration: 6000,
      });
    };

    /** Guests elsewhere in the resort: silent, feeds the dashboard. */
    const ambient = () => {
      const h = new Date().getHours();
      const pLeave = h >= 8 && h < 12 ? 0.75 : h >= 16 && h < 20 ? 0.25 : 0.5;
      const others = roomsRef.current.filter(
        (r) => r.attendantId !== staffId && r.occupancy === "occupied" && r.status !== "in_progress",
      );
      const leaving = Math.random() < pLeave;
      const pool = others.filter((r) => (leaving ? r.presence?.state !== "out" : r.presence?.state === "out"));
      const room = pool[Math.floor(Math.random() * pool.length)];
      if (!room) return;
      if (leaving) guestLeaves(room, false);
      else guestReturns(room);
    };

    const ids: number[] = [];
    const at = (ms: number, fn: () => void) => ids.push(window.setTimeout(fn, ms));
    at(12_000, fireAssign);
    at(30_000, () => fireAsk("clean_now"));
    at(50_000, fireLeft);
    const loop = window.setInterval(() => {
      const r = Math.random();
      if (r < 0.3) fireLeft();
      else if (r < 0.5) fireAsk(Math.random() < 0.5 ? "towels" : "water");
      else if (r < 0.6) fireAssign();
      else {
        const back = mine().filter((x) => x.status === "dirty" && x.presence?.state === "out" && !x.guestAsk);
        if (back[0] && Math.random() < 0.3) guestReturns(back[0]);
      }
    }, 75_000);
    const amb = window.setInterval(ambient, 20_000);
    return () => {
      ids.forEach(clearTimeout);
      clearInterval(loop);
      clearInterval(amb);
    };
  }, [hydrated, currentStaffId, staffById]);

  const value = useMemo<HotelState>(() => {
    return {
      role,
      setRole,
      rooms,
      staff,
      issues,
      reservations,
      guestRequests,
      focusRoomId,
      setFocusRoomId,
      focusReservationId,
      setFocusReservationId,
      currentStaffId,
      setCurrentStaffId,
      roomById: (id) => (id ? rooms.find((r) => r.id === id) : undefined),
      staffById,
      workload: (staffId) =>
        rooms.filter(
          (r) => r.attendantId === staffId && (r.status === "dirty" || r.status === "in_progress"),
        ).length,
      assignRoom: (roomId, staffId) => {
        patchRoom(roomId, (r) => ({ ...r, attendantId: staffId }));
        setSmart((s) => {
          if (!s.aiAdded[roomId]) return s;
          const aiAdded = { ...s.aiAdded };
          delete aiAdded[roomId];
          return { ...s, aiAdded };
        });
      },
      setRoomStatus: (roomId, status, note) =>
        patchRoom(roomId, (r) => ({
          ...r,
          status,
          notes: note ? [note, ...r.notes] : r.notes,
          rush: status === "inspected" ? false : r.rush,
        })),
      toggleRush: (roomId) => patchRoom(roomId, (r) => ({ ...r, rush: !r.rush })),
      toggleFlag: (roomId, flag) =>
        patchRoom(roomId, (r) => ({
          ...r,
          flags: r.flags.includes(flag) ? r.flags.filter((f) => f !== flag) : [...r.flags, flag],
        })),
      setRoomNote: (roomId, note) =>
        patchRoom(roomId, (r) => ({ ...r, notes: note ? [note] : [] })),
      setIssueStatus: (issueId, status) =>
        setIssues((prev) => prev.map((i) => (i.id === issueId ? { ...i, status } : i))),
      reportIssue: ({ roomId, category, description, reportedBy, severity = "medium" }) =>
        setIssues((prev) => [
          {
            id: `i${prev.length + 1}-${roomId}`,
            roomId,
            title: category,
            description,
            category,
            reportedBy,
            reportedAt: new Date().toTimeString().slice(0, 5),
            severity,
            status: "open" as IssueStatus,
            photos: [],
          },
          ...prev,
        ]),
      checkIn: (reservationId, roomId) => {
        setReservations((prev) =>
          prev.map((b) =>
            b.id === reservationId ? { ...b, status: "checked_in" as const, roomId } : b,
          ),
        );
      },
      updateReservationTimes: (reservationId, times) =>
        setReservations((prev) =>
          prev.map((b) => (b.id === reservationId ? { ...b, ...times } : b)),
        ),

      startCleaning,

      toggleChecklistItem: (roomId, itemId) =>
        patchRoom(roomId, (r) => {
          const checklist = { ...r.checklist };
          if (checklist[itemId]) delete checklist[itemId];
          else checklist[itemId] = { status: "done", at: nowClock() };
          return { ...r, checklist };
        }),

      skipChecklistItem: (roomId, itemId, reason) =>
        patchRoom(roomId, (r) => ({
          ...r,
          checklist: {
            ...r.checklist,
            [itemId]: { status: "skipped", at: nowClock(), skipReason: reason },
          },
        })),

      attachChecklistPhoto: (roomId, itemId) =>
        patchRoom(roomId, (r) => ({
          ...r,
          checklist: { ...r.checklist, [itemId]: { status: "done", at: nowClock(), photo: true } },
        })),

      completeAiInspection,

      setGuestRequestStatus: (requestId, status, assignedTo) =>
        setGuestRequests((prev) =>
          prev.map((g) =>
            g.id === requestId
              ? { ...g, status, assignedTo: assignedTo !== undefined ? assignedTo : g.assignedTo }
              : g,
          ),
        ),

      smart,
      events: smart.events,
      placeOrder,
      advanceOrder,
      pairBand,
      tapIn,
      raiseSos,
      markSafe,
    };
  }, [
    role,
    rooms,
    staff,
    issues,
    reservations,
    guestRequests,
    patchRoom,
    startCleaning,
    completeAiInspection,
    focusRoomId,
    focusReservationId,
    currentStaffId,
    setCurrentStaffId,
    staffById,
    smart,
    pairBand,
    tapIn,
    raiseSos,
    markSafe,
    placeOrder,
    advanceOrder,
  ]);

  return <HotelContext.Provider value={value}>{children}</HotelContext.Provider>;
}

export function useHotel() {
  const ctx = useContext(HotelContext);
  if (!ctx) throw new Error("useHotel must be used inside HotelProvider");
  return ctx;
}

/** Live clock for sensor timers ("guest left 3 min ago", band timer). */
export function useNow(intervalMs = 1000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);
  return now;
}
