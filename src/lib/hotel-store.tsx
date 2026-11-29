import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import type {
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
} from "./mock-data";
import { detectAnomalies } from "./checklist";
import type { AiResult } from "./ai-inspection";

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
  /** Which housekeeper is "signed in" on the mobile app preview (shared-device style, no password). */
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
}

const HotelContext = createContext<HotelState | null>(null);

export function HotelProvider({ children }: { children: ReactNode }) {
  const [role, setRole] = useState<Role>("manager");
  const [rooms, setRooms] = useState<Room[]>(() => buildRooms());
  const [staff] = useState<Staff[]>(seedStaff);
  const [issues, setIssues] = useState<Issue[]>(seedIssues);
  const [reservations, setReservations] = useState<Reservation[]>(seedReservations);
  const [guestRequests, setGuestRequests] = useState<GuestRequest[]>(seedGuestRequests);
  const [focusRoomId, setFocusRoomId] = useState<string | null>(null);
  const [focusReservationId, setFocusReservationId] = useState<string | null>(null);
  const [currentStaffId, setCurrentStaffId] = useState<string | null>(null);

  const patchRoom = useCallback((roomId: string, patch: (r: Room) => Room) => {
    setRooms((prev) => prev.map((r) => (r.id === roomId ? patch(r) : r)));
  }, []);

  const completeAiInspection = useCallback(
    (roomId: string, actor: string, result: AiResult, photo?: string) => {
      patchRoom(roomId, (r) => {
        const at = nowClock();
        const minutes = r.cleaningStartedAt ? minutesBetween(r.cleaningStartedAt, at) : undefined;
        return {
          ...r,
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
            },
          ],
        };
      });
    },
    [patchRoom],
  );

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
      staffById: (id) => (id ? staff.find((s) => s.id === id) : undefined),
      workload: (staffId) =>
        rooms.filter(
          (r) => r.attendantId === staffId && (r.status === "dirty" || r.status === "in_progress"),
        ).length,
      assignRoom: (roomId, staffId) => patchRoom(roomId, (r) => ({ ...r, attendantId: staffId })),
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

      startCleaning: (roomId, actor) =>
        patchRoom(roomId, (r) => ({
          ...r,
          status: "in_progress",
          attendantId: r.attendantId ?? actor,
          cleaningStartedAt: nowClock(),
        })),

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
    };
  }, [
    role,
    rooms,
    staff,
    issues,
    reservations,
    guestRequests,
    patchRoom,
    completeAiInspection,
    focusRoomId,
    focusReservationId,
    currentStaffId,
  ]);

  return <HotelContext.Provider value={value}>{children}</HotelContext.Provider>;
}

export function useHotel() {
  const ctx = useContext(HotelContext);
  if (!ctx) throw new Error("useHotel must be used inside HotelProvider");
  return ctx;
}
