import { createFileRoute, useLocation, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { useHotel, useNow } from "@/lib/hotel-store";
import { Icon } from "@/components/Icon";
import { MobileFrame } from "@/components/MobileFrame";
import { HousekeeperNav, useNavClearance, useScrollMemory } from "@/components/housekeeper/HousekeeperNav";
import { OrderCard, useMyOrders } from "@/components/housekeeper/GuestOrders";
import { useHkT } from "@/lib/housekeeper-i18n";
import { lateBy } from "@/lib/guest-services";
import { cn } from "@/lib/utils";

/** Requests tab: open guest requests for her rooms (from the in-room QR page),
 * late ones first. Replaces the bottom sheet that was only reachable from a
 * card on Home; the tab badge shows how many are open (red when one is late). */
export const Route = createFileRoute("/housekeeper/requests")({
  head: () => ({ meta: [{ title: "Requests — Housekeeper App" }] }),
  component: RequestsTab,
});

function RequestsTab() {
  const { currentStaffId, staffById, advanceOrder } = useHotel();
  const t = useHkT();
  const now = useNow(30_000);
  const mine = useMyOrders();
  const clearance = useNavClearance("requests");
  const scrollRef = useScrollMemory(useLocation().href);
  const navigate = useNavigate();
  const signedIn = !!staffById(currentStaffId);
  // Signed out (e.g. after a reload): back to the sign-in on the Rooms tab.
  useEffect(() => {
    if (!signedIn) navigate({ to: "/housekeeper", replace: true });
  }, [signedIn, navigate]);
  if (!signedIn) return null;

  const sorted = [...mine].sort((a, b) => Number(lateBy(b, now) > 0) - Number(lateBy(a, now) > 0) || a.sentAt - b.sentAt);

  return (
    <MobileFrame>
      <div ref={scrollRef} data-tab-scroll className={cn("min-h-0 flex-1 overflow-y-auto px-4 pt-5", clearance)}>
        <h1 className="px-1 text-[26px] font-semibold tracking-tight text-on-surface">{t.t("tabRequests")}</h1>
        <p className="text-label-sm px-1 text-on-surface-subtle">
          {t.t("guestRequests")} · {mine.length}
        </p>
        {sorted.length === 0 ? (
          <div className="mt-16 flex flex-col items-center gap-2 px-6 text-center">
            <span className="grid size-16 place-items-center rounded-full bg-surface-container text-on-surface-subtle">
              <Icon name="room_service" size={30} />
            </span>
            <p className="text-label mt-2 font-semibold text-on-surface">{t.t("noRequests")}</p>
            <p className="text-label-sm text-on-surface-subtle">{t.t("noRequestsHint")}</p>
          </div>
        ) : (
          <ul className="mt-4 space-y-3">
            {sorted.map((o) => (
              <OrderCard key={o.id} order={o} now={now} onAdvance={advanceOrder} />
            ))}
          </ul>
        )}
      </div>
      <HousekeeperNav active="requests" />
    </MobileFrame>
  );
}
