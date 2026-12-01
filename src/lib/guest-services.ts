/**
 * In-room guest services: what a guest can ask for from the room QR page, how
 * each item is priced, who receives it and how fast it should arrive.
 *
 * Owner rules (2026-12-01): one place receives almost everything, the room's
 * housekeeper. She brings housekeeping items, fetches in-room food from the
 * kitchen and calls maintenance for repairs herself, so there is no kitchen or
 * maintenance screen. Front-office asks (late checkout, taxi, wake-up call) go
 * to Reception, SOS goes to the manager / security. The housekeeper sees the
 * item and how many, never money. Paid items reach the room bill when they are
 * delivered, and Reception sees them at check-out.
 */

export type ServiceDept = "housekeeping" | "front_office" | "security";
export type CategoryId = "housekeeping" | "dining" | "repairs" | "front_office";

/** How an item is charged. */
export type Pricing =
  | { kind: "included" }
  | { kind: "paid"; price: number }
  /** The first `free` of this item during the stay are included, then `price` each. */
  | { kind: "free_first"; free: number; price: number };

export interface ServiceItem {
  id: string;
  category: CategoryId;
  name: string;
  /** One short line under the name. */
  blurb: string;
  icon: string;
  pricing: Pricing;
  /** Most a guest can order at once (1 = a yes/no ask, no counter). */
  max: number;
}

export interface ServiceCategory {
  id: CategoryId;
  name: string;
  blurb: string;
  icon: string;
  dept: ServiceDept;
  /** Minutes before an open request counts as late and the manager is alerted. */
  slaMin: number;
}

export const CATEGORIES: ServiceCategory[] = [
  { id: "housekeeping", name: "Housekeeping", blurb: "Towels, pillows, water, toiletries", icon: "dry_cleaning", dept: "housekeeping", slaMin: 15 },
  { id: "dining", name: "In-room dining", blurb: "Eat in your room instead of the buffet", icon: "room_service", dept: "housekeeping", slaMin: 35 },
  { id: "repairs", name: "Something not working", blurb: "AC, TV, lights, water, safe", icon: "build", dept: "housekeeping", slaMin: 30 },
  { id: "front_office", name: "Front desk", blurb: "Late checkout, taxi, wake-up call", icon: "concierge", dept: "front_office", slaMin: 10 },
];

export const ITEMS: ServiceItem[] = [
  // Housekeeping
  { id: "towels", category: "housekeeping", name: "Bath towels", blurb: "Fresh, folded", icon: "dry_cleaning", pricing: { kind: "included" }, max: 6 },
  { id: "pillow", category: "housekeeping", name: "Extra pillow", blurb: "Soft or firm", icon: "bed", pricing: { kind: "included" }, max: 4 },
  { id: "blanket", category: "housekeeping", name: "Blanket", blurb: "Light cotton", icon: "airline_seat_flat", pricing: { kind: "included" }, max: 3 },
  { id: "water", category: "housekeeping", name: "Water bottle", blurb: "500 ml, still", icon: "water_bottle", pricing: { kind: "free_first", free: 4, price: 8 }, max: 8 },
  { id: "toiletries", category: "housekeeping", name: "Toiletry kit", blurb: "Dental, shaving, comb", icon: "sanitizer", pricing: { kind: "included" }, max: 4 },
  { id: "slippers", category: "housekeeping", name: "Slippers", blurb: "One pair", icon: "steps", pricing: { kind: "free_first", free: 2, price: 20 }, max: 4 },
  { id: "bathrobe", category: "housekeeping", name: "Bathrobe", blurb: "Waffle cotton", icon: "checkroom", pricing: { kind: "paid", price: 120 }, max: 2 },
  { id: "clean_now", category: "housekeeping", name: "Clean my room now", blurb: "We're out, come in", icon: "cleaning_services", pricing: { kind: "included" }, max: 1 },
  // In-room dining
  { id: "machboos", category: "dining", name: "Chicken machboos", blurb: "Spiced rice, roast chicken", icon: "rice_bowl", pricing: { kind: "paid", price: 85 }, max: 6 },
  { id: "club", category: "dining", name: "Club sandwich", blurb: "With fries", icon: "lunch_dining", pricing: { kind: "paid", price: 55 }, max: 6 },
  { id: "fruit", category: "dining", name: "Fruit platter", blurb: "Seasonal, cut fresh", icon: "nutrition", pricing: { kind: "paid", price: 45 }, max: 4 },
  { id: "coffee", category: "dining", name: "Arabic coffee & dates", blurb: "For two", icon: "coffee", pricing: { kind: "paid", price: 30 }, max: 4 },
  { id: "karak", category: "dining", name: "Karak tea", blurb: "Spiced milk tea", icon: "emoji_food_beverage", pricing: { kind: "paid", price: 15 }, max: 6 },
  { id: "juice", category: "dining", name: "Fresh orange juice", blurb: "Pressed to order", icon: "local_bar", pricing: { kind: "paid", price: 25 }, max: 6 },
  // Repairs (the housekeeper calls maintenance)
  { id: "ac", category: "repairs", name: "AC not cooling", blurb: "Too warm or noisy", icon: "mode_fan", pricing: { kind: "included" }, max: 1 },
  { id: "tv", category: "repairs", name: "TV or remote", blurb: "No picture, remote dead", icon: "tv", pricing: { kind: "included" }, max: 1 },
  { id: "light", category: "repairs", name: "Light not working", blurb: "Lamp or ceiling light", icon: "lightbulb", pricing: { kind: "included" }, max: 1 },
  { id: "leak", category: "repairs", name: "Water or leak", blurb: "Tap, shower, toilet", icon: "water_drop", pricing: { kind: "included" }, max: 1 },
  { id: "safe", category: "repairs", name: "Safe or door lock", blurb: "Won't open or close", icon: "lock", pricing: { kind: "included" }, max: 1 },
  // Front desk
  { id: "late_checkout", category: "front_office", name: "Late checkout", blurb: "Keep the room until 4 pm", icon: "schedule", pricing: { kind: "paid", price: 150 }, max: 1 },
  { id: "taxi", category: "front_office", name: "Taxi", blurb: "Fare paid to the driver", icon: "local_taxi", pricing: { kind: "included" }, max: 1 },
  { id: "wakeup", category: "front_office", name: "Wake-up call", blurb: "Tell us the time in a note", icon: "alarm", pricing: { kind: "included" }, max: 1 },
];

export const itemById = (id: string) => ITEMS.find((i) => i.id === id);
export const categoryById = (id: CategoryId) => CATEGORIES.find((c) => c.id === id)!;

export type OrderStatus = "sent" | "on_the_way" | "delivered";

export interface OrderLine {
  itemId: string;
  qty: number;
}

export interface GuestOrder {
  id: string;
  roomId: string;
  roomNumber: string;
  category: CategoryId | "sos";
  dept: ServiceDept;
  lines: OrderLine[];
  note?: string | undefined;
  status: OrderStatus;
  /** Epoch ms. */
  sentAt: number;
  onWayAt?: number | undefined;
  deliveredAt?: number | undefined;
  /** Who it went to (the room's housekeeper); null for Reception / security. */
  staffId: string | null;
  /** QAR the guest will pay for this request, fixed when it was sent. */
  charge: number;
}

/** One extra on the room bill (folio), posted when the request is delivered. */
export interface FolioLine {
  orderId: string;
  label: string;
  qty: number;
  amount: number;
  at: number;
}

export interface PricedLine {
  item: ServiceItem;
  qty: number;
  freeQty: number;
  paidQty: number;
  amount: number;
}

/** Prices a basket against what this room already ordered (for "first N free"). */
export function priceLines(lines: OrderLine[], earlier: GuestOrder[]): PricedLine[] {
  return lines.flatMap((l) => {
    const item = itemById(l.itemId);
    if (!item || l.qty <= 0) return [];
    const p = item.pricing;
    if (p.kind === "included") return [{ item, qty: l.qty, freeQty: l.qty, paidQty: 0, amount: 0 }];
    if (p.kind === "paid") return [{ item, qty: l.qty, freeQty: 0, paidQty: l.qty, amount: l.qty * p.price }];
    const used = earlier.reduce(
      (n, o) => n + o.lines.filter((x) => x.itemId === l.itemId).reduce((m, x) => m + x.qty, 0),
      0,
    );
    const freeLeft = Math.max(0, p.free - used);
    const freeQty = Math.min(l.qty, freeLeft);
    const paidQty = l.qty - freeQty;
    return [{ item, qty: l.qty, freeQty, paidQty, amount: paidQty * p.price }];
  });
}

export function pricingLabel(p: Pricing, freeLeft?: number) {
  if (p.kind === "included") return "Included";
  if (p.kind === "paid") return `QAR ${p.price}`;
  if (freeLeft !== undefined && freeLeft <= 0) return `QAR ${p.price}`;
  return `${freeLeft ?? p.free} free · then QAR ${p.price}`;
}

/** "2 Bath towels, 1 Club sandwich" — what the housekeeper sees. No prices. */
export function orderText(o: Pick<GuestOrder, "lines" | "category">) {
  if (o.category === "sos") return "Emergency";
  return o.lines
    .map((l) => {
      const item = itemById(l.itemId);
      return item ? (item.max === 1 ? item.name : `${l.qty} × ${item.name}`) : "";
    })
    .filter(Boolean)
    .join(", ");
}

export function slaFor(o: GuestOrder) {
  return o.category === "sos" ? 3 : categoryById(o.category).slaMin;
}

/** Minutes late (0 when on time or delivered). */
export function lateBy(o: GuestOrder, now: number) {
  if (o.status === "delivered") return 0;
  const over = Math.floor((now - o.sentAt) / 60_000) - slaFor(o);
  return over > 0 ? over : 0;
}

export const statusSteps: { key: OrderStatus; label: string; icon: string }[] = [
  { key: "sent", label: "Sent", icon: "send" },
  { key: "on_the_way", label: "On the way", icon: "directions_walk" },
  { key: "delivered", label: "Delivered", icon: "task_alt" },
];
