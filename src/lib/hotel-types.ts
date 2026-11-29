export type RoomStatus = "dirty" | "in_progress" | "clean" | "inspected";
export type RoomFlag = "ooo" | "oos" | "dnd";
export type RoomType = "Standard" | "Deluxe" | "Suite";

/** Which task template the housekeeper's in-room checklist should follow. */
export type TaskType = "departure" | "stayover" | "reclean";

/** The resort runs along the Gulf shoreline as wings, not stacked floors —
 * each wing has its own position relative to the water, which is what
 * determines which of its rooms can be sold with a Gulf view. */
export type WingId = 1 | 2 | 3 | 4 | 5;
export type WingProximity = "beachfront" | "midground" | "garden";

export interface Wing {
  id: WingId;
  name: string;
  proximity: WingProximity;
}

export type RoomView = "gulf" | "garden" | "courtyard";

/** Zones a housekeeper works through, in order, while cleaning a room. */
export type CleaningZone =
  "entry_waste" | "linen" | "dusting" | "bathroom" | "restock" | "floor" | "final_check";

export interface ChecklistItem {
  id: string;
  zone: CleaningZone;
  label: string;
  /** Must be done (or explicitly skipped with a reason) before the room can be marked clean. */
  mandatory: boolean;
  /** Can't be marked done without attaching a photo. */
  photo: boolean;
}

export interface ChecklistItemResult {
  status: "done" | "skipped";
  at: string;
  photo?: boolean;
  skipReason?: string;
}

/** Quality signals computed when a room is marked clean, surfaced to the
 * manager only — never shown to the housekeeper. */
export type CleaningAnomaly = "too_fast" | "bulk_tick" | "no_start";

/** Zones the AI photo inspection scores — a separate, weighted rubric from the
 * housekeeper's own cleaning checklist above. */
export type InspectionZone = "Bedroom" | "Bathroom" | "Amenities" | "Safety" | "View & Balcony";

export interface InspectionPoint {
  id: string;
  zone: InspectionZone;
  label: string;
  weight: 1 | 2 | 3;
  /** A critical point failing auto-fails the inspection regardless of score. */
  critical: boolean;
}

/** One point the AI checked, with where it found it on the photo (percent
 * of the frame) when the point is visible in the room shot. */
export interface AiFinding {
  pointId: string;
  label: string;
  confidence: number;
  source: "photo" | "checklist";
  /** Which guided photo the point was checked in. */
  shot?: string;
  /** False when the AI asked for this point to be redone. */
  passed?: boolean;
  box?: { x: number; y: number; w: number; h: number } | undefined;
}

export interface Inspection {
  /** Always "ai": rooms are inspected by the AI photo check, not a supervisor. */
  by: string;
  at: string;
  score: number;
  result: "passed" | "failed";
  failedPoints: string[];
  note: string | undefined;
  /** Who took the inspection photo. */
  photoBy?: string;
  /** The housekeeper's own photo, when they picked one from the gallery. */
  photo?: string | undefined;
  findings?: AiFinding[];
  /** Points the housekeeper redid and re-photographed before the room passed. */
  redos?: number;
  /** Gallery photos the housekeeper used instead of the guided frames, by shot. */
  shotPhotos?: Record<string, string>;
}

export interface Room {
  id: string;
  number: string;
  wing: WingId;
  /** Each wing is a low-rise block of 2 levels, not a tower of floors. */
  level: 1 | 2;
  view: RoomView;
  type: RoomType;
  status: RoomStatus;
  /** Independent of cleaning status — a room can be "in_progress" (stayover, guest
   * present) or "in_progress" (departure, guest gone) and these read very differently. */
  occupancy: "occupied" | "vacant";
  taskType: TaskType;
  flags: RoomFlag[];
  attendantId: string | null;
  rush: boolean;
  /** Estimated ready time, e.g. "14:20" */
  eta: string | null;
  lastUpdated: string;
  notes: string[];
  /** Real room photo, keyed by room type when available; housekeeper screens
   * fall back to an icon placeholder when this is unset. */
  photo?: string;
  /** This room's in-progress cleaning checklist state, keyed by ChecklistItem id. */
  checklist: Record<string, ChecklistItemResult>;
  cleaningStartedAt: string | undefined;
  anomalies: CleaningAnomaly[];
  inspections: Inspection[];
  /** Returning guest's remembered preferences ("Guest likes" ribbon). */
  guestPrefs?: GuestPrefs | undefined;
  /* ── Live sensor layer, merged in by the store from the smart engine ── */
  presence?: RoomPresence | undefined;
  /** Minibar / amenity items the sensors saw taken since the last restock. */
  minibarUsed?: MinibarItem[] | undefined;
  /** In-room QR request from the guest, waiting for the housekeeper. */
  guestAsk?: GuestAsk | undefined;
  /** Epoch ms when the AI auto-assignment added this room to the attendant's list. */
  aiAddedAt?: number | undefined;
}

export interface GuestPrefs {
  guest: string;
  stays: number;
  likes: string[];
}

export interface RoomPresence {
  state: "in" | "out";
  /** Epoch ms of the last change. */
  since: number;
}

export interface MinibarItem {
  item: string;
  qty: number;
}

export type GuestAskKind = "clean_now" | "towels" | "water";

export interface GuestAsk {
  kind: GuestAskKind;
  at: number;
}

export interface Staff {
  id: string;
  name: string;
  initials: string;
  shift: "Morning" | "Evening";
  roomsCompleted: number;
  avgMinutes: number;
  onTimePct: number;
  passRate: number;
}

export type IssueStatus = "open" | "maintenance" | "resolved";

export interface Issue {
  id: string;
  roomId: string;
  title: string;
  description: string;
  category: string;
  reportedBy: string;
  reportedAt: string;
  severity: "low" | "medium" | "high";
  status: IssueStatus;
  photos: string[];
}

export type ReservationStatus = "expected" | "checked_in" | "departed";

export interface Reservation {
  id: string;
  code: string;
  guestName: string;
  roomType: RoomType;
  nights: number;
  guests: number;
  arrival: string;
  expectedCheckIn: string;
  expectedCheckOut: string;
  status: ReservationStatus;
  roomId: string | null;
  vip: boolean;
}

export type Role = "manager" | "reception" | "housekeeper";

export type GuestRequestType = "towels" | "amenities" | "late_checkout" | "housekeeping" | "other";

export type GuestRequestStatus = "pending" | "acknowledged" | "completed";

/** A lightweight guest-services request routed to housekeeping — e.g. extra
 * towels or a late checkout — distinct from an Issue (which is a maintenance
 * defect, not something the guest asked for). */
export interface GuestRequest {
  id: string;
  roomId: string;
  type: GuestRequestType;
  note: string;
  requestedAt: string;
  status: GuestRequestStatus;
  assignedTo: string | null;
}
