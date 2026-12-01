import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { SafariFrame } from "@/components/guest/SafariFrame";
import { Icon } from "@/components/Icon";
import { useHotel } from "@/lib/hotel-store";
import { wings } from "@/lib/mock-data";
import {
  CATEGORIES,
  ITEMS,
  categoryById,
  orderText,
  priceLines,
  pricingLabel,
  slaFor,
  statusSteps,
  type CategoryId,
  type GuestOrder,
  type ServiceItem,
} from "@/lib/guest-services";
import { itemImage } from "@/lib/guest-images";
import { cn } from "@/lib/utils";
import logoAsset from "@/assets/marsa-dhahab-emblem.png.asset.json";

export const Route = createFileRoute("/guest/$roomId")({
  head: () => ({ meta: [{ title: "Your room — Marsa Dhahab Hotel" }] }),
  component: GuestRoomPage,
});

type View =
  | { k: "home" }
  | { k: "category"; id: CategoryId }
  | { k: "review"; id: CategoryId }
  | { k: "track"; orderId: string }
  | { k: "sos" };

const clock = (ms?: number) =>
  ms ? new Date(ms).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }) : "";

function ItemArt({ item, size = 64 }: { item: ServiceItem; size?: number }) {
  const src = itemImage(item.id);
  return (
    <span
      className="grid shrink-0 place-items-center overflow-hidden rounded-2xl bg-[#f5f3ef]"
      style={{ width: size, height: size }}
    >
      {src ? (
        <img src={src} alt="" className="h-full w-full object-contain mix-blend-multiply" />
      ) : (
        <Icon name={item.icon} size={Math.round(size * 0.42)} className="text-[#8a6a3c]" />
      )}
    </span>
  );
}

function PricePill({ label }: { label: string }) {
  const included = label === "Included";
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2 py-0.5 text-[12px] font-semibold",
        included ? "bg-[#e8f4ec] text-[#1d6b3a]" : "bg-[#fdf0dc] text-[#8a5410]",
      )}
    >
      {label}
    </span>
  );
}

function Stepper({ value, max, onChange, name }: { value: number; max: number; onChange: (n: number) => void; name: string }) {
  if (max === 1)
    return (
      <button
        onClick={() => onChange(value ? 0 : 1)}
        aria-pressed={value > 0}
        className={cn(
          "h-9 shrink-0 rounded-full px-4 text-[14px] font-semibold transition-colors",
          value ? "bg-[#012947] text-white" : "border border-[#d9d4cc] text-[#012947]",
        )}
      >
        {value ? "Added" : "Add"}
      </button>
    );
  return (
    <div className="flex shrink-0 items-center gap-1 rounded-full border border-[#e4dfd7] p-0.5">
      <button
        onClick={() => onChange(Math.max(0, value - 1))}
        disabled={!value}
        aria-label={`Fewer ${name}`}
        className="grid size-8 place-items-center rounded-full text-[#012947] disabled:opacity-30"
      >
        <Icon name="remove" size={18} />
      </button>
      <span className="w-5 text-center text-[15px] font-semibold tabular-nums text-[#012947]">{value}</span>
      <button
        onClick={() => onChange(Math.min(max, value + 1))}
        disabled={value >= max}
        aria-label={`More ${name}`}
        className="grid size-8 place-items-center rounded-full bg-[#012947] text-white disabled:opacity-30"
      >
        <Icon name="add" size={18} />
      </button>
    </div>
  );
}

function StatusTrack({ order, compact = false }: { order: GuestOrder; compact?: boolean }) {
  const idx = statusSteps.findIndex((s) => s.key === order.status);
  const times = [order.sentAt, order.onWayAt, order.deliveredAt];
  if (compact)
    return (
      <div className="flex items-center gap-1.5">
        {statusSteps.map((s, i) => (
          <span key={s.key} className={cn("h-1.5 flex-1 rounded-full", i <= idx ? "bg-[#e99023]" : "bg-[#ece8e1]")} />
        ))}
      </div>
    );
  return (
    <ol className="space-y-0">
      {statusSteps.map((s, i) => {
        const done = i <= idx;
        const current = i === idx;
        return (
          <li key={s.key} className="flex gap-3">
            <div className="flex flex-col items-center">
              <span
                className={cn(
                  "grid size-9 place-items-center rounded-full",
                  done ? "bg-[#e99023] text-white" : "bg-[#f1ede6] text-[#a39b8e]",
                  current && order.status !== "delivered" && "guest-pulse",
                )}
              >
                <Icon name={s.icon} size={18} filled={done} />
              </span>
              {i < statusSteps.length - 1 && (
                <span className={cn("my-1 h-8 w-0.5 rounded-full", i < idx ? "bg-[#e99023]" : "bg-[#ece8e1]")} />
              )}
            </div>
            <div className="pt-1.5">
              <p className={cn("text-[16px] font-semibold", done ? "text-[#012947]" : "text-[#a39b8e]")}>{s.label}</p>
              <p className="text-[13px] text-[#7d766b]">{done ? clock(times[i]) : "—"}</p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

function GuestRoomPage() {
  const { roomId } = Route.useParams();
  const { roomById, reservations, smart, placeOrder, staffById } = useHotel();
  const room = roomById(roomId);
  const [view, setViewRaw] = useState<View>({ k: "home" });
  // iOS motion between the page's own screens: deeper pushes in, back slides in from the left.
  const [motion, setMotion] = useState("");
  const depth = (v: View) => (v.k === "home" ? 0 : v.k === "category" || v.k === "sos" ? 1 : 2);
  const setView = (next: View) => {
    setMotion(depth(next) > depth(view) ? "ios-push" : depth(next) < depth(view) ? "ios-pop" : "ios-fade");
    setViewRaw(next);
  };
  const screenKey = view.k + ("id" in view ? view.id : "") + ("orderId" in view ? view.orderId : "");
  const [basket, setBasket] = useState<Record<string, number>>({});
  const [note, setNote] = useState("");

  const myOrders = useMemo(() => smart.orders.filter((o) => o.roomId === roomId), [smart.orders, roomId]);
  const guest =
    reservations.find((r) => r.roomId === roomId && r.status === "checked_in")?.guestName ?? room?.guestPrefs?.guest;
  const attendant = staffById(room?.attendantId ?? null);
  const hk = attendant?.name.split(" ")[0] ?? "Your housekeeper";

  if (!room)
    return (
      <SafariFrame>
        <div className="p-8 text-center text-[#012947]">
          <p className="text-lg font-semibold">This room code isn't active</p>
          <Link to="/guest" className="mt-4 inline-block text-[#e99023] underline">
            Scan again
          </Link>
        </div>
      </SafariFrame>
    );

  const freeLeft = (item: ServiceItem) => {
    if (item.pricing.kind !== "free_first") return undefined;
    const used = myOrders.reduce(
      (n, o) => n + o.lines.filter((l) => l.itemId === item.id).reduce((m, l) => m + l.qty, 0),
      0,
    );
    return Math.max(0, item.pricing.free - used);
  };

  const basketLines = (cat: CategoryId) =>
    ITEMS.filter((i) => i.category === cat && (basket[i.id] ?? 0) > 0).map((i) => ({ itemId: i.id, qty: basket[i.id]! }));

  const send = (cat: CategoryId) => {
    const order = placeOrder(room.id, cat, basketLines(cat), note);
    if (!order) return;
    setBasket({});
    setNote("");
    setView({ k: "track", orderId: order.id });
  };

  const header = (title: string, back: View, sub?: string) => (
    <div className="sticky top-0 z-10 flex items-center gap-3 border-b border-black/5 bg-white/90 px-4 py-3 backdrop-blur">
      <button
        onClick={() => setView(back)}
        aria-label="Back"
        className="grid size-9 place-items-center rounded-full bg-[#f5f3ef] text-[#012947]"
      >
        <Icon name="arrow_back" size={20} />
      </button>
      <div className="min-w-0">
        <p className="truncate text-[17px] font-semibold text-[#012947]">{title}</p>
        {sub && <p className="truncate text-[12px] text-[#7d766b]">{sub}</p>}
      </div>
    </div>
  );

  /* ───────── Category: items with − / + ───────── */
  if (view.k === "category") {
    const cat = categoryById(view.id);
    const lines = basketLines(cat.id);
    const priced = priceLines(lines, myOrders);
    const total = priced.reduce((n, l) => n + l.amount, 0);
    const count = lines.reduce((n, l) => n + l.qty, 0);
    return (
      <SafariFrame screenKey={screenKey} motion={motion}>
        {header(cat.name, { k: "home" }, `Room ${room.number}`)}
        <ul className="space-y-2 px-4 pb-28 pt-3">
          {ITEMS.filter((i) => i.category === cat.id).map((item) => (
            <li key={item.id} className="flex items-center gap-3 rounded-3xl border border-[#efebe4] bg-white p-2.5 pe-3">
              <ItemArt item={item} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[15px] font-semibold text-[#012947]">{item.name}</p>
                <p className="truncate text-[12px] text-[#7d766b]">{item.blurb}</p>
                <div className="mt-1">
                  <PricePill label={pricingLabel(item.pricing, freeLeft(item))} />
                </div>
              </div>
              <Stepper
                name={item.name}
                value={basket[item.id] ?? 0}
                max={item.max}
                onChange={(n) => setBasket((b) => ({ ...b, [item.id]: n }))}
              />
            </li>
          ))}
        </ul>
        {count > 0 && (
          <div className="sticky bottom-0 z-10 bg-gradient-to-t from-white via-white to-white/0 px-4 pb-3 pt-6">
            <button
              onClick={() => setView({ k: "review", id: cat.id })}
              className="flex h-14 w-full items-center justify-between rounded-full bg-[#012947] px-5 text-white shadow-lg active:scale-[0.99]"
            >
              <span className="text-[15px] font-semibold">Review · {count} {count === 1 ? "item" : "items"}</span>
              <span className="text-[15px] font-semibold">{total ? `QAR ${total}` : "Included"}</span>
            </button>
          </div>
        )}
      </SafariFrame>
    );
  }

  /* ───────── Review: price before confirming ───────── */
  if (view.k === "review") {
    const cat = categoryById(view.id);
    const priced = priceLines(basketLines(cat.id), myOrders);
    const total = priced.reduce((n, l) => n + l.amount, 0);
    const who =
      cat.dept === "front_office"
        ? "The front desk takes care of it"
        : cat.id === "dining"
          ? `${hk} brings it from the kitchen`
          : cat.id === "repairs"
            ? `${hk} sends our maintenance team`
            : `${hk}, your housekeeper, brings it`;
    return (
      <SafariFrame screenKey={screenKey} motion={motion}>
        {header("Check your request", { k: "category", id: cat.id }, cat.name)}
        <div className="space-y-4 px-4 pb-6 pt-4">
          <ul className="divide-y divide-[#f1ede6] rounded-3xl border border-[#efebe4] bg-white px-3">
            {priced.map((l) => (
              <li key={l.item.id} className="flex items-center gap-3 py-3">
                <ItemArt item={l.item} size={44} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[15px] font-semibold text-[#012947]">
                    {l.item.max === 1 ? l.item.name : `${l.qty} × ${l.item.name}`}
                  </p>
                  {l.freeQty > 0 && l.paidQty > 0 && (
                    <p className="text-[12px] text-[#7d766b]">
                      {l.freeQty} included · {l.paidQty} charged
                    </p>
                  )}
                </div>
                <span className={cn("text-[15px] font-semibold", l.amount ? "text-[#012947]" : "text-[#1d6b3a]")}>
                  {l.amount ? `QAR ${l.amount}` : "Included"}
                </span>
              </li>
            ))}
          </ul>

          <div className="rounded-3xl bg-[#f8f5f0] p-4">
            <div className="flex items-baseline justify-between">
              <span className="text-[15px] font-semibold text-[#012947]">Total</span>
              <span className="text-[22px] font-semibold tracking-tight text-[#012947]">
                {total ? `QAR ${total}` : "Included"}
              </span>
            </div>
            <p className="mt-1 text-[13px] text-[#7d766b]">
              {total ? "Added to your room bill when it's delivered. Pay at check-out." : "Nothing to pay."}
            </p>
          </div>

          <label className="block">
            <span className="text-[13px] font-medium text-[#7d766b]">Note (optional)</span>
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={2}
              placeholder={cat.id === "front_office" ? "e.g. wake-up at 6:30, taxi to the airport" : "e.g. no onions, firm pillow"}
              className="mt-1 w-full resize-none rounded-2xl border border-[#e4dfd7] bg-white px-3 py-2.5 text-[15px] text-[#012947] outline-none focus:border-[#e99023]"
            />
          </label>

          <p className="flex items-center gap-2 text-[13px] text-[#7d766b]">
            <Icon name="schedule" size={16} />
            {who} · usually within {cat.slaMin} min
          </p>

          <button
            onClick={() => send(cat.id)}
            className="flex h-14 w-full items-center justify-center gap-2 rounded-full bg-[#e99023] text-[16px] font-semibold text-white shadow-lg active:scale-[0.99]"
          >
            <Icon name="send" size={18} />
            {total ? `Confirm · QAR ${total}` : "Send request"}
          </button>
        </div>
      </SafariFrame>
    );
  }

  /* ───────── Tracking ───────── */
  if (view.k === "track") {
    const order = myOrders.find((o) => o.id === view.orderId);
    if (order) {
      const sos = order.category === "sos";
      const title = sos
        ? order.status === "delivered"
          ? "Help has arrived"
          : "Help is coming"
        : order.status === "delivered"
          ? "Delivered"
          : order.status === "on_the_way"
            ? "On the way"
            : "Request sent";
      const priced = priceLines(order.lines, myOrders.filter((o) => o.sentAt < order.sentAt));
      return (
        <SafariFrame screenKey={screenKey} motion={motion}>
          {header(sos ? "Emergency" : "Your request", { k: "home" }, `Room ${room.number} · ${order.id}`)}
          <div className="space-y-4 px-4 pb-6 pt-4">
            <div className={cn("rounded-3xl p-5", sos ? "bg-[#fdecea]" : "bg-[#f8f5f0]")}>
              <p className={cn("text-[26px] font-semibold tracking-tight", sos ? "text-[#a3261c]" : "text-[#012947]")}>
                {title}
              </p>
              <p className="mt-1 text-[14px] text-[#7d766b]">
                {sos
                  ? "Security and the duty manager are on their way to your room. Stay where you are if it's safe."
                  : order.status === "delivered"
                    ? `Delivered at ${clock(order.deliveredAt)}. Enjoy.`
                    : order.dept === "front_office"
                      ? "The front desk has your request."
                      : `${staffById(order.staffId)?.name.split(" ")[0] ?? "Your housekeeper"} has it · usually within ${slaFor(order)} min`}
              </p>
            </div>
            <div className="rounded-3xl border border-[#efebe4] bg-white p-4">
              <StatusTrack order={order} />
            </div>
            {!sos && (
              <ul className="divide-y divide-[#f1ede6] rounded-3xl border border-[#efebe4] bg-white px-3">
                {priced.map((l) => (
                  <li key={l.item.id} className="flex items-center gap-3 py-2.5">
                    <ItemArt item={l.item} size={40} />
                    <span className="min-w-0 flex-1 truncate text-[14px] font-medium text-[#012947]">
                      {l.item.max === 1 ? l.item.name : `${l.qty} × ${l.item.name}`}
                    </span>
                    <span className="text-[14px] text-[#7d766b]">{l.amount ? `QAR ${l.amount}` : "Included"}</span>
                  </li>
                ))}
              </ul>
            )}
            <button
              onClick={() => setView({ k: "home" })}
              className="h-12 w-full rounded-full border border-[#d9d4cc] text-[15px] font-semibold text-[#012947]"
            >
              Back to my room page
            </button>
          </div>
        </SafariFrame>
      );
    }
  }

  /* ───────── SOS confirm ───────── */
  if (view.k === "sos") {
    return (
      <SafariFrame screenKey={screenKey} motion={motion}>
        {header("Emergency", { k: "home" }, `Room ${room.number}`)}
        <div className="flex flex-col items-center px-6 pb-8 pt-10 text-center">
          <span className="grid size-24 place-items-center rounded-full bg-[#fdecea] text-[#c62828]">
            <Icon name="emergency_home" size={48} filled />
          </span>
          <p className="mt-6 text-[24px] font-semibold tracking-tight text-[#012947]">Call for help now?</p>
          <p className="mt-2 text-[15px] text-[#7d766b]">
            Security and the duty manager come straight to Room {room.number}. For fire or a medical emergency, also call 999.
          </p>
          <button
            onClick={() => {
              const o = placeOrder(room.id, "sos", []);
              if (o) setView({ k: "track", orderId: o.id });
            }}
            className="mt-8 h-14 w-full rounded-full bg-[#c62828] text-[16px] font-semibold text-white shadow-lg active:scale-[0.99]"
          >
            Yes, send help
          </button>
          <button onClick={() => setView({ k: "home" })} className="mt-3 h-12 w-full text-[15px] font-semibold text-[#012947]">
            Cancel
          </button>
        </div>
      </SafariFrame>
    );
  }

  /* ───────── Home ───────── */
  const open = myOrders.filter((o) => o.status !== "delivered");
  const done = myOrders.filter((o) => o.status === "delivered").slice(0, 4);
  return (
    <SafariFrame screenKey={screenKey} motion={motion}>
      <div className="relative overflow-hidden bg-[#012947] px-5 pb-7 pt-5 text-white">
        <div className="pointer-events-none absolute -right-16 -top-20 size-56 rounded-full bg-[#e99023]/25 blur-3xl" />
        <div className="relative flex items-center gap-2">
          <img src={logoAsset.url} alt="" className="size-8 object-contain" />
          <span className="text-[13px] font-medium tracking-[0.18em] text-white/80">MARSA DHAHAB</span>
        </div>
        <p className="relative mt-5 text-[14px] text-white/70">{guest ? `Welcome, ${guest}` : "Welcome"}</p>
        <p className="relative text-[34px] font-semibold leading-tight tracking-tight">Room {room.number}</p>
        <p className="relative text-[14px] text-white/70">{wings[room.wing].name}</p>
      </div>

      <div className="space-y-5 px-4 pb-8 pt-4">
        {open.length > 0 && (
          <section className="space-y-2">
            <p className="text-[13px] font-semibold uppercase tracking-wide text-[#7d766b]">In progress</p>
            {open.map((o) => (
              <button
                key={o.id}
                onClick={() => setView({ k: "track", orderId: o.id })}
                className="w-full rounded-3xl border border-[#efebe4] bg-white p-4 text-left shadow-[0_1px_2px_rgba(0,0,0,0.04)]"
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="min-w-0 truncate text-[15px] font-semibold text-[#012947]">{orderText(o)}</span>
                  <span className="shrink-0 text-[13px] font-semibold text-[#e99023]">
                    {statusSteps.find((s) => s.key === o.status)?.label}
                  </span>
                </div>
                <div className="mt-3">
                  <StatusTrack order={o} compact />
                </div>
              </button>
            ))}
          </section>
        )}

        <section>
          <p className="mb-2 text-[13px] font-semibold uppercase tracking-wide text-[#7d766b]">How can we help?</p>
          <div className="grid grid-cols-2 gap-2.5">
            {/* In-room dining is not offered (owner, 2026-12-01). */}
            {CATEGORIES.filter((c) => c.id !== "dining").map((c) => (
              <button
                key={c.id}
                onClick={() => setView({ k: "category", id: c.id })}
                className="odd:last:col-span-2 flex min-h-[132px] flex-col justify-between rounded-3xl border border-[#efebe4] bg-white p-4 text-left shadow-[0_1px_2px_rgba(0,0,0,0.04)] active:scale-[0.98]"
              >
                <span className="grid size-11 place-items-center rounded-2xl bg-[#fdf0dc] text-[#b8701a]">
                  <Icon name={c.icon} size={22} filled />
                </span>
                <span>
                  <span className="block text-[15px] font-semibold leading-tight text-[#012947]">{c.name}</span>
                  <span className="mt-0.5 block text-[12px] leading-snug text-[#7d766b]">{c.blurb}</span>
                </span>
              </button>
            ))}
          </div>
        </section>

        {done.length > 0 && (
          <section>
            <p className="mb-2 text-[13px] font-semibold uppercase tracking-wide text-[#7d766b]">Delivered</p>
            <ul className="divide-y divide-[#f1ede6] rounded-3xl border border-[#efebe4] bg-white px-4">
              {done.map((o) => (
                <li key={o.id}>
                  <button onClick={() => setView({ k: "track", orderId: o.id })} className="flex w-full items-center gap-3 py-3 text-left">
                    <Icon name="task_alt" size={20} filled className="text-[#1d6b3a]" />
                    <span className="min-w-0 flex-1 truncate text-[14px] text-[#012947]">{orderText(o)}</span>
                    <span className="text-[12px] text-[#7d766b]">{clock(o.deliveredAt)}</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}

        <button
          onClick={() => setView({ k: "sos" })}
          className="flex w-full items-center gap-3 rounded-3xl border border-[#f3c9c4] bg-[#fdf3f2] p-4 text-left"
        >
          <span className="grid size-11 place-items-center rounded-2xl bg-[#c62828] text-white">
            <Icon name="emergency_home" size={22} filled />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[15px] font-semibold text-[#a3261c]">Emergency</span>
            <span className="block text-[12px] text-[#7d766b]">Security and the duty manager come to your room</span>
          </span>
          <Icon name="chevron_right" size={20} className="text-[#a3261c]" />
        </button>
        <p className="text-center text-[11px] text-[#a39b8e]">
          Marsa Dhahab Hotel · In-room services
        </p>
      </div>
    </SafariFrame>
  );
}
