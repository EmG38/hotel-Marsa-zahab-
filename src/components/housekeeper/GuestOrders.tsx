import { useEffect, useMemo, useRef } from "react";
import { toast } from "sonner";
import { useHotel, useNow } from "@/lib/hotel-store";
import { Icon } from "@/components/Icon";
import { useHkT } from "@/lib/housekeeper-i18n";
import { categoryById, itemById, lateBy, type GuestOrder } from "@/lib/guest-services";
import { itemImage } from "@/lib/guest-images";
import { cn } from "@/lib/utils";

/**
 * What guests asked for from the in-room QR page, for the rooms on this
 * housekeeper's list. Item and how many only: prices are Reception's business.
 * Food: she collects it from the kitchen. Repairs: she calls maintenance.
 */
export function GuestOrders() {
  const { smart, currentStaffId, advanceOrder } = useHotel();
  const t = useHkT();
  const now = useNow(30_000);

  const mine = useMemo(
    () =>
      smart.orders
        .filter((o) => o.dept === "housekeeping" && o.staffId === currentStaffId && o.status !== "delivered")
        .sort((a, b) => a.sentAt - b.sentAt),
    [smart.orders, currentStaffId],
  );

  // A chime-style toast when a new request lands while the app is open.
  const seen = useRef<Set<string> | null>(null);
  useEffect(() => {
    if (!seen.current) {
      seen.current = new Set(mine.map((o) => o.id));
      return;
    }
    for (const o of mine)
      if (!seen.current.has(o.id)) {
        seen.current.add(o.id);
        toast.warning(`${t.t("room")} ${o.roomNumber} · ${t.t("newGuestRequest")}`, {
          description: o.lines.map((l) => `${l.qty} × ${itemById(l.itemId)?.name ?? ""}`).join(", "),
          duration: 6000,
        });
      }
  }, [mine, t]);

  if (!mine.length) return null;

  return (
    <div className="pt-6">
      <div className="flex items-center gap-2 px-5">
        <p className="text-lg font-semibold tracking-tight text-on-surface">{t.t("guestRequests")}</p>
        <span className="grid size-6 place-items-center rounded-full bg-primary text-label-sm font-bold text-on-primary">
          {mine.length}
        </span>
      </div>
      <ul className="mt-3 space-y-2.5 px-5">
        {mine.map((o) => (
          <OrderCard key={o.id} order={o} now={now} onAdvance={advanceOrder} />
        ))}
      </ul>
    </div>
  );
}

function OrderCard({
  order: o,
  now,
  onAdvance,
}: {
  order: GuestOrder;
  now: number;
  onAdvance: (id: string, s: GuestOrder["status"]) => void;
}) {
  const t = useHkT();
  const late = lateBy(o, now) > 0;
  const mins = Math.max(0, Math.floor((now - o.sentAt) / 60_000));
  const hint =
    o.category === "dining" ? t.t("fromKitchen") : o.category === "repairs" ? t.t("callMaintenance") : null;
  return (
    <li className={cn("rounded-[22px] bg-surface-container-lowest p-3.5 shadow-soft", late && "ring-1 ring-error/40")}>
      <div className="flex items-center gap-2">
        <span className="text-title font-semibold text-on-surface">
          {t.t("room")} {o.roomNumber}
        </span>
        <span className="text-label-sm text-on-surface-subtle">
          · {o.category !== "sos" ? categoryById(o.category).name : ""} · {mins}{t.t("minAgo")}
        </span>
        <span
          className={cn(
            "text-label-sm ms-auto rounded-full px-2 py-0.5 font-semibold",
            late ? "bg-error/10 text-error" : o.status === "on_the_way" ? "bg-warning/10 text-warning" : "bg-primary-container text-primary",
          )}
        >
          {late ? t.t("reqLate") : o.status === "on_the_way" ? t.t("reqOnWay") : t.t("reqSent")}
        </span>
      </div>
      <ul className="mt-2.5 space-y-1.5">
        {o.lines.map((l) => {
          const item = itemById(l.itemId);
          if (!item) return null;
          const img = itemImage(item.id);
          return (
            <li key={l.itemId} className="flex items-center gap-2.5">
              <span className="grid size-9 shrink-0 place-items-center overflow-hidden rounded-xl bg-surface-container">
                {img ? (
                  <img src={img} alt="" className="h-full w-full object-contain mix-blend-multiply" />
                ) : (
                  <Icon name={item.icon} size={18} className="text-on-surface-variant" />
                )}
              </span>
              <span className="text-body min-w-0 flex-1 truncate text-on-surface">{item.name}</span>
              {item.max > 1 && <span className="text-title font-semibold tabular-nums text-on-surface">× {l.qty}</span>}
            </li>
          );
        })}
      </ul>
      {o.note && <p className="text-label mt-2 rounded-xl bg-surface-container px-3 py-2 text-on-surface-variant">“{o.note}”</p>}
      {hint && (
        <p className="text-label-sm mt-2 flex items-center gap-1 text-on-surface-subtle">
          <Icon name={o.category === "dining" ? "restaurant" : "engineering"} size={14} />
          {hint}
        </p>
      )}
      <button
        onClick={() => onAdvance(o.id, o.status === "sent" ? "on_the_way" : "delivered")}
        className={cn(
          "text-label mt-3 flex h-11 w-full items-center justify-center gap-2 rounded-full font-semibold active:scale-[0.98]",
          o.status === "sent" ? "bg-primary text-on-primary" : "bg-success text-on-primary",
        )}
      >
        <Icon name={o.status === "sent" ? "directions_walk" : "task_alt"} size={18} />
        {o.status === "sent" ? t.t("onMyWay") : t.t("markDelivered")}
      </button>
    </li>
  );
}
