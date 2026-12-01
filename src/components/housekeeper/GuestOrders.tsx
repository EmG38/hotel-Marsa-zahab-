import { useEffect, useMemo, useRef } from "react";
import { toast } from "sonner";
import { useHotel, useNow } from "@/lib/hotel-store";
import { Icon } from "@/components/Icon";
import { usePhoneOverlay } from "@/components/MobileFrame";
import { useHkT } from "@/lib/housekeeper-i18n";
import { categoryById, itemById, lateBy, type GuestOrder } from "@/lib/guest-services";
import { itemImage } from "@/lib/guest-images";
import { cn } from "@/lib/utils";

/** Open guest requests (from the in-room QR page) for this housekeeper's rooms, oldest first. */
function useMyOrders() {
  const { smart, currentStaffId } = useHotel();
  return useMemo(
    () =>
      smart.orders
        // No food: in-room dining is not offered (owner, 2026-12-01).
        .filter((o) => o.dept === "housekeeping" && o.category !== "dining" && o.staffId === currentStaffId && o.status !== "delivered")
        .sort((a, b) => a.sentAt - b.sentAt),
    [smart.orders, currentStaffId],
  );
}

function ItemPic({ id, size }: { id: string; size: number }) {
  const item = itemById(id);
  const src = itemImage(id);
  return (
    <span
      className="grid shrink-0 place-items-center overflow-hidden rounded-2xl bg-white ring-2 ring-surface"
      style={{ width: size, height: size }}
    >
      {src ? (
        <img src={src} alt="" className="h-full w-full object-contain" />
      ) : (
        <Icon name={item?.icon ?? "room_service"} size={Math.round(size * 0.5)} className="text-on-surface-variant" />
      )}
    </span>
  );
}

/**
 * Home: one quiet, collapsed row. Item pictures side by side; tap opens the
 * requests in a bottom sheet. Item and how many only, never money.
 */
export function GuestOrders() {
  const t = useHkT();
  const overlay = usePhoneOverlay();
  const mine = useMyOrders();
  const now = useNow(30_000);

  // A toast when a new request lands while the app is open.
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
  const pics = [...new Set(mine.flatMap((o) => o.lines.map((l) => l.itemId)))].slice(0, 3);
  const late = mine.some((o) => lateBy(o, now) > 0);
  const rooms = [...new Set(mine.map((o) => o.roomNumber))];

  return (
    <button
      onClick={() => overlay.open(<GuestOrdersSheet />)}
      className={cn(
        "mx-5 mt-5 flex w-[calc(100%-2.5rem)] items-center gap-3 rounded-[24px] bg-surface-container-lowest p-3 text-left shadow-soft active:scale-[0.98]",
        late && "ring-1 ring-error/40",
      )}
    >
      <span className="flex -space-x-3">
        {pics.map((id) => (
          <ItemPic key={id} id={id} size={44} />
        ))}
      </span>
      <span className="min-w-0 flex-1">
        <span className="text-label block font-semibold text-on-surface">
          {t.t("guestRequests")} · {mine.length}
        </span>
        <span className="text-label-sm block truncate text-on-surface-subtle">
          {t.t("room")} {rooms.join(", ")}
          {late ? ` · ${t.t("reqLate")}` : ""}
        </span>
      </span>
      <Icon name="expand_less" size={22} className="text-on-surface-variant" />
    </button>
  );
}

/** Bottom sheet with each request. Delivered removes it; the sheet closes when none are left. */
function GuestOrdersSheet() {
  const overlay = usePhoneOverlay();
  const t = useHkT();
  const { advanceOrder } = useHotel();
  const mine = useMyOrders();
  const now = useNow(30_000);

  useEffect(() => {
    if (!mine.length) overlay.close();
  }, [mine.length, overlay]);

  return (
    <div className="flex h-full flex-col justify-end bg-black/40" onClick={overlay.close}>
      <div
        className="max-h-[80%] overflow-y-auto rounded-t-[32px] bg-surface p-5 pb-9 shadow-soft"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-outline-variant" />
        <p className="text-lg font-semibold text-on-surface">{t.t("guestRequests")}</p>
        <ul className="mt-3 space-y-3">
          {mine.map((o) => (
            <OrderCard key={o.id} order={o} now={now} onAdvance={advanceOrder} />
          ))}
        </ul>
      </div>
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
    o.category === "repairs" ? t.t("callMaintenance") : null;
  return (
    <li className={cn("hk-card bg-surface-container-lowest p-3.5 shadow-soft", late && "ring-1 ring-error/40")}>
      <div className="flex items-center gap-2">
        <span className="text-title font-semibold text-on-surface">
          {t.t("room")} {o.roomNumber}
        </span>
        <span className="text-label-sm text-on-surface-subtle">
          · {o.category !== "sos" ? categoryById(o.category).name : ""} · {mins}
          {t.t("minAgo")}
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
      <ul className="mt-3 flex gap-3">
        {o.lines.map((l) => {
          const item = itemById(l.itemId);
          if (!item) return null;
          return (
            <li key={l.itemId} className="flex min-w-0 flex-1 flex-col items-center gap-1 text-center">
              <ItemPic id={item.id} size={72} />
              <span className="text-label-sm w-full truncate text-on-surface">{item.name}</span>
              {item.max > 1 && <span className="text-title font-semibold tabular-nums text-on-surface">× {l.qty}</span>}
            </li>
          );
        })}
      </ul>
      {o.note && <p className="text-label mt-2 rounded-xl bg-surface-container px-3 py-2 text-on-surface-variant">“{o.note}”</p>}
      {hint && (
        <p className="text-label-sm mt-2 flex items-center gap-1 text-on-surface-subtle">
          <Icon name="engineering" size={14} />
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
