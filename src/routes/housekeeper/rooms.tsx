import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useHotel, useNow } from "@/lib/hotel-store";
import { MobileFrame, MobileScreenHeader } from "@/components/MobileFrame";
import { RoomRow } from "@/components/housekeeper/RoomRow";
import { ResortMap, routeBetween, walkMinutes } from "@/components/housekeeper/ResortMap";
import { Icon } from "@/components/Icon";
import { aiPriority, aiSort } from "@/lib/ai-priority";
import { useHkT, type HkDictKey } from "@/lib/housekeeper-i18n";
import { statusDot } from "@/lib/housekeeper-room";
import { wings } from "@/lib/mock-data";
import { cn } from "@/lib/utils";

/** The housekeeper's rooms, AI-ordered, as a list or as a top-down map.
 * List is the default; the map is one tap away, never the main screen. */
export const Route = createFileRoute("/housekeeper/rooms")({
  validateSearch: (s: Record<string, unknown>): { view: "list" | "map" } => ({
    view: s["view"] === "map" ? "map" : "list",
  }),
  component: MyRooms,
});

function MyRooms() {
  const { view } = Route.useSearch();
  const { rooms, currentStaffId, smart } = useHotel();
  const navigate = useNavigate();
  const t = useHkT();
  const now = useNow(15_000);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const mine = useMemo(
    () => aiSort(rooms.filter((r) => r.attendantId === currentStaffId), now),
    [rooms, currentStaffId, now],
  );
  const queue = mine.filter((r) => r.status === "dirty" || r.status === "in_progress");
  const done = mine.filter((r) => r.status === "clean" || r.status === "inspected");

  const tapRoomId = Object.values(smart.taps).find((x) => x.staffId === currentStaffId)?.roomId;
  const here = mine.find((r) => r.id === tapRoomId) ?? mine.find((r) => r.status === "in_progress") ?? null;
  const next = queue.find((r) => r.id !== here?.id && aiPriority(r, now).reason !== "guest_inside" && aiPriority(r, now).reason !== "dnd") ?? null;
  const focus = mine.find((r) => r.id === selectedId) ?? next;

  const setView = (v: "list" | "map") => navigate({ to: "/housekeeper/rooms", search: { view: v }, replace: true });
  const open = (id: string) => navigate({ to: "/housekeeper/room/$roomId", params: { roomId: id } });

  return (
    <MobileFrame>
      <MobileScreenHeader
        title={t.t("myRooms")}
        subtitle={`${queue.length} ${t.t("roomsWord")} · ${t.t("aiOrdered")}`}
        onBack={() => navigate({ to: "/housekeeper" })}
        actions={
          <div className="flex rounded-full bg-surface-container p-1">
            {(["list", "map"] as const).map((v) => (
              <button
                key={v}
                onClick={() => setView(v)}
                aria-pressed={view === v}
                className={cn(
                  "flex items-center gap-1 rounded-full px-3 py-1.5 text-label-sm font-semibold transition-colors",
                  view === v ? "bg-surface-container-lowest text-on-surface shadow-soft" : "text-on-surface-variant",
                )}
              >
                <Icon name={v === "list" ? "view_agenda" : "map"} size={15} filled={view === v} />
                {t.t(v === "list" ? "listView" : "mapView")}
              </button>
            ))}
          </div>
        }
      />

      {view === "list" ? (
        <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-10 pt-1">
          {queue.length === 0 && (
            <p className="text-body mt-8 text-center text-on-surface-subtle">{t.t("allDoneQueue")}</p>
          )}
          <div className="flex flex-col gap-2.5">
            {queue.map((r, i) => (
              <div key={r.id} className="flex items-center gap-2">
                <span
                  className={cn(
                    "grid size-7 shrink-0 place-items-center rounded-full text-label-sm font-bold",
                    i === 0 ? "bg-primary text-on-primary" : "bg-surface-container text-on-surface-variant",
                  )}
                >
                  {i + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <RoomRow room={r} onClick={() => open(r.id)} />
                  <p className="text-label-sm mt-1 flex items-center gap-1 pl-2 text-on-surface-subtle">
                    <Icon name="auto_awesome" size={12} filled className="text-primary" />
                    {t.t(`reason_${aiPriority(r, now).reason}` as HkDictKey)}
                  </p>
                </div>
              </div>
            ))}
          </div>
          {done.length > 0 && (
            <>
              <p className="text-label-sm mt-6 uppercase text-on-surface-subtle">{t.t("completed")}</p>
              <div className="mt-2 flex flex-col gap-2.5 pl-9">
                {done.map((r) => (
                  <RoomRow key={r.id} room={r} onClick={() => open(r.id)} />
                ))}
              </div>
            </>
          )}
        </div>
      ) : (
        <div className="relative min-h-0 flex-1 overflow-y-auto">
          <div className="flex flex-wrap gap-x-3 gap-y-1 px-4 pb-2">
            {(["dirty", "in_progress", "inspected"] as const).map((s) => (
              <span key={s} className="text-label-sm inline-flex items-center gap-1 text-on-surface-variant">
                <span className={cn("size-2.5 rounded-sm", statusDot[s])} />
                {t.t(s === "dirty" ? "dirty" : s === "in_progress" ? "inProgressShort" : "inspectedShort")}
              </span>
            ))}
            <span className="text-label-sm inline-flex items-center gap-1 text-on-surface-variant">
              <span className="size-2.5 rounded-full bg-on-surface" />
              {t.t("guestInsideShort")}
            </span>
            <span className="text-label-sm inline-flex items-center gap-1 text-on-surface-variant">
              <span className="size-2.5 rounded-full bg-success" />
              {t.t("guestLeftShort")}
            </span>
            <span className="text-label-sm inline-flex items-center gap-1 text-on-surface-variant">
              <span className="size-2.5 rounded-sm bg-on-surface-subtle/30" />
              {t.t("othersRooms")}
            </span>
          </div>
          <div className="px-2 pb-44">
            <ResortMap
              rooms={rooms}
              staffId={currentStaffId}
              here={here}
              target={focus && (focus.status === "dirty" || focus.status === "in_progress") ? focus : null}
              selectedId={focus?.id ?? null}
              onSelect={(r) => setSelectedId(r.id)}
            />
          </div>

          {focus && (
            <div className="sticky bottom-4 mx-3 rounded-[24px] bg-surface-container-lowest p-4 shadow-[0_12px_32px_-10px_rgb(20_35_63/0.45)]">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-label-sm uppercase text-on-surface-subtle">
                    {focus.id === next?.id ? t.t("nextStop") : wings[focus.wing].name}
                  </p>
                  <p className="text-xl font-semibold tracking-tight text-on-surface">
                    {t.t("room")} {focus.number}
                    <span className="ml-2 text-label-sm font-normal text-on-surface-subtle">
                      {wings[focus.wing].name} · {focus.type}
                    </span>
                  </p>
                  <p className="text-label-sm mt-1 flex items-center gap-1 text-on-surface-variant">
                    <Icon name="auto_awesome" size={13} filled className="text-primary" />
                    {t.t(`reason_${aiPriority(focus, now).reason}` as HkDictKey)}
                    {focus.id !== here?.id && (focus.status === "dirty" || focus.status === "in_progress") && (
                      <>
                        <span className="mx-1">·</span>
                        <Icon name="directions_walk" size={13} />
                        {walkMinutes(routeBetween(here, focus))} {t.t("minWalk")}
                      </>
                    )}
                  </p>
                </div>
                <button
                  onClick={() => open(focus.id)}
                  className="shrink-0 rounded-full bg-primary px-5 py-2.5 text-label font-semibold text-on-primary shadow-soft active:scale-95"
                >
                  {t.t("open")}
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </MobileFrame>
  );
}
