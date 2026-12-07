import { useCanGoBack, useNavigate, useRouter } from "@tanstack/react-router";
import { useEffect, useRef } from "react";
import { Icon } from "@/components/Icon";
import { useHkT, type HkDictKey } from "@/lib/housekeeper-i18n";
import { useHotel, useNow } from "@/lib/hotel-store";
import { sortByPriority } from "@/lib/housekeeper-room";
import { aiPriority } from "@/lib/ai-priority";
import { useGuestOrderToasts, useRequestBadge } from "@/components/housekeeper/GuestOrders";
import { wings } from "@/lib/mock-data";
import { WingDot } from "@/components/housekeeper/RoomArt";
import { cn } from "@/lib/utils";

/*
 * Housekeeper navigation (2026-12-07, see "Nuzul Mobile App - Navigation
 * Study.md" in the project folder):
 *  - Three tabs: Rooms (home, the assigned list she picks from), Requests
 *    (guest requests), Me (SOS, shift, settings). Tabs are places, never
 *    actions (Apple HIG), 3-5 destinations (Material).
 *  - The old centre "Up next" button became the current-room strip: a slim
 *    bar above the tabs, like a music app's mini player. It shows the room she
 *    is cleaning so she can get back to it from any tab, or else the AI's
 *    suggestion. She still chooses her own order.
 *  - The bar is only on tab roots. Room detail and the task flows have their
 *    own back/close (Material: navigation bar on top-level pages only).
 */

export type HkTab = "rooms" | "requests" | "me";

const TABS: { key: HkTab; icon: string; label: HkDictKey; to: "/housekeeper" | "/housekeeper/requests" | "/housekeeper/me" }[] = [
  { key: "rooms", icon: "bed", label: "tabRooms", to: "/housekeeper" },
  { key: "requests", icon: "room_service", label: "tabRequests", to: "/housekeeper/requests" },
  { key: "me", icon: "person", label: "tabMe", to: "/housekeeper/me" },
];

/** Space a tab's scroll area must leave at the bottom so the last row clears the bar (and the strip). */
export function useNavClearance(active: HkTab) {
  return useCurrentRoom(active) ? "pb-44" : "pb-28";
}

/** The room the strip shows: the one she is cleaning, else (outside the Rooms
 * tab, which already shows the suggestion) the AI's suggested next room. */
function useCurrentRoom(active: HkTab) {
  const { rooms, currentStaffId } = useHotel();
  const mine = rooms.filter((r) => r.attendantId === currentStaffId);
  const cleaning = mine.find((r) => r.status === "in_progress");
  if (cleaning) return { room: cleaning, cleaning: true };
  if (active === "rooms") return null;
  const next = sortByPriority(mine.filter((r) => r.status === "dirty"))[0];
  return next ? { room: next, cleaning: false } : null;
}

export function HousekeeperNav({ active }: { active: HkTab }) {
  const navigate = useNavigate();
  const t = useHkT();
  const badge = useRequestBadge();
  useGuestOrderToasts();

  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-4 z-20 flex flex-col gap-2 px-4">
      <CurrentRoomStrip active={active} />
      <nav
        aria-label="Main"
        className="pointer-events-auto flex h-[68px] items-stretch rounded-[22px] bg-surface-container-lowest px-1.5 shadow-[0_10px_28px_-8px_rgb(20_35_63/0.35)]"
      >
        {TABS.map((tab) => {
          const on = active === tab.key;
          return (
            <button
              key={tab.key}
              onClick={() => {
                // Tapping the tab you're on clears its filters and scrolls to the top.
                if (on) document.querySelector("[data-tab-scroll]")?.scrollTo({ top: 0, behavior: "smooth" });
                navigate({ to: tab.to });
              }}
              aria-label={t.t(tab.label)}
              aria-current={on ? "page" : undefined}
              className={cn(
                "flex flex-1 flex-col items-center justify-center gap-1 transition-colors active:scale-95",
                on ? "text-on-surface" : "text-on-surface-variant",
              )}
            >
              <span
                className={cn(
                  "relative grid h-8 w-16 place-items-center rounded-full transition-colors",
                  on && "bg-primary/15 text-primary",
                )}
              >
                <Icon name={tab.icon} size={24} filled={on} />
                {tab.key === "requests" && badge.count > 0 && (
                  <span
                    className={cn(
                      "absolute -top-1 right-2.5 grid h-[18px] min-w-[18px] place-items-center rounded-full px-1 text-[11px] font-bold leading-none text-on-primary ring-2 ring-surface-container-lowest",
                      badge.late ? "bg-error" : "bg-primary",
                    )}
                  >
                    {badge.count > 99 ? "99+" : badge.count}
                  </span>
                )}
              </span>
              <span className={cn("text-label-sm", on ? "font-bold" : "font-medium")}>{t.t(tab.label)}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}

function CurrentRoomStrip({ active }: { active: HkTab }) {
  const navigate = useNavigate();
  const t = useHkT();
  const now = useNow(15_000);
  const current = useCurrentRoom(active);
  if (!current) return null;
  const { room, cleaning } = current;
  const reason = aiPriority(room, now).reason;
  return (
    <button
      onClick={() => navigate({ to: "/housekeeper/room/$roomId", params: { roomId: room.id } })}
      className="pointer-events-auto flex items-center gap-3 rounded-[20px] bg-on-surface p-2 pr-3 text-left text-surface shadow-[0_10px_24px_-10px_rgb(20_35_63/0.6)] active:scale-[0.99]"
    >
      <span className={cn("grid size-10 shrink-0 place-items-center rounded-2xl text-on-primary", cleaning ? "bg-warning" : "bg-primary")}>
        <Icon name={cleaning ? "cleaning_services" : "auto_awesome"} size={20} filled />
      </span>
      <span className="min-w-0 flex-1">
        <span className="text-label-sm block uppercase tracking-wide text-surface/60">
          {cleaning ? t.t("cleaningNow") : t.t("suggestedNext")}
        </span>
        <span className="flex items-center gap-1.5 truncate text-label font-semibold">
          <WingDot wing={room.wing} />
          {t.t("room")} {room.number}
          <span className="ml-1.5 font-normal text-surface/70">
            {cleaning ? wings[room.wing].name : t.t(`reason_${reason}` as HkDictKey)}
          </span>
        </span>
      </span>
      <span className="text-label-sm inline-flex shrink-0 items-center gap-0.5 rounded-full bg-surface/15 px-3 py-1.5 font-semibold">
        {cleaning ? t.t("resume") : t.t("open")}
        <Icon name="chevron_right" size={16} className="rtl-flip" />
      </span>
    </button>
  );
}

/** Back that returns to where she came from (the list with its filter and
 * scroll, Requests, the strip's tab), not always Home. Falls back to the
 * Rooms tab when there is no history, e.g. a shared link. */
export function useHkBack() {
  const router = useRouter();
  const canGoBack = useCanGoBack();
  const navigate = useNavigate();
  return () => (canGoBack ? router.history.back() : navigate({ to: "/housekeeper" }));
}

/** Keeps a screen's scroll position per URL in this session, so coming back
 * from a room lands on the same row, and a newly opened screen starts at the
 * top instead of inheriting the previous screen's scroll (the scroll box is
 * inside the phone frame, so the router's window scroll restoration doesn't
 * reach it). */
export function useScrollMemory(key: string) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const id = `hk-scroll:${key}`;
    const saved = Number(sessionStorage.getItem(id) ?? 0);
    el.scrollTop = saved;
    const raf = requestAnimationFrame(() => {
      el.scrollTop = saved;
    });
    const onScroll = () => sessionStorage.setItem(id, String(el.scrollTop));
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      el.removeEventListener("scroll", onScroll);
    };
  }, [key]);
  return ref;
}
