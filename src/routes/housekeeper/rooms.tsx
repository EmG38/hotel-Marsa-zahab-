import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useHotel, useNow } from "@/lib/hotel-store";
import { MobileFrame, MobileScreenHeader } from "@/components/MobileFrame";
import { RoomRow } from "@/components/housekeeper/RoomRow";
import { ResortMap, walkMinutes, type MapZoom } from "@/components/housekeeper/ResortMap";
import { Icon } from "@/components/Icon";
import { aiPriority, aiSort } from "@/lib/ai-priority";
import { useHkT, type HkDictKey } from "@/lib/housekeeper-i18n";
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

  const tapRoomId = Object.values(smart.taps).find((x) => x.staffId === currentStaffId)?.roomId;
  // Urgent rooms first, then the shortest walk from the room she is in.
  const mine = useMemo(
    () =>
      aiSort(
        rooms.filter((r) => r.attendantId === currentStaffId),
        now,
        rooms.find((r) => r.id === tapRoomId) ?? null,
      ),
    [rooms, currentStaffId, now, tapRoomId],
  );
  const queue = mine.filter((r) => r.status === "dirty" || r.status === "in_progress");
  const done = mine.filter((r) => r.status === "clean" || r.status === "inspected");

  const here =
    mine.find((r) => r.id === tapRoomId) ?? mine.find((r) => r.status === "in_progress") ?? null;
  const next =
    queue.find(
      (r) =>
        r.id !== here?.id &&
        aiPriority(r, now).reason !== "guest_inside" &&
        aiPriority(r, now).reason !== "dnd",
    ) ?? null;
  const focus = mine.find((r) => r.id === selectedId) ?? next;
  const others = useMemo(
    () => rooms.filter((r) => r.attendantId !== currentStaffId),
    [rooms, currentStaffId],
  );
  // Where the walk starts from: the room I'm in, else the last room I finished, else the staff gate.
  const from = here ?? done.at(-1) ?? null;
  const target =
    focus && (focus.status === "dirty" || focus.status === "in_progress") ? focus : null;
  const queueNo = (r: { id: string }) => queue.findIndex((q) => q.id === r.id) + 1;
  // Zoom to the wing when the walk to the next room stays inside it, else show the whole route.
  const [zoomPick, setZoomPick] = useState<MapZoom | null>(null);
  const zoom: MapZoom =
    zoomPick ?? (target && from && from.wing === target.wing ? "wing" : "route");

  const setView = (v: "list" | "map") =>
    navigate({ to: "/housekeeper/rooms", search: { view: v }, replace: true });
  const open = (id: string) =>
    navigate({ to: "/housekeeper/room/$roomId", params: { roomId: id } });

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
                  view === v
                    ? "bg-surface-container-lowest text-on-surface shadow-soft"
                    : "text-on-surface-variant",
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
            <p className="text-body mt-8 text-center text-on-surface-subtle">
              {t.t("allDoneQueue")}
            </p>
          )}
          <div className="flex flex-col gap-2.5">
            {queue.map((r, i) => (
              <div key={r.id} className="flex items-center gap-2">
                <span
                  className={cn(
                    "grid size-7 shrink-0 place-items-center rounded-full text-label-sm font-bold",
                    i === 0
                      ? "bg-primary text-on-primary"
                      : "bg-surface-container text-on-surface-variant",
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
              <p className="text-label-sm mt-6 uppercase text-on-surface-subtle">
                {t.t("completed")}
              </p>
              <div className="mt-2 flex flex-col gap-2.5 pl-9">
                {done.map((r) => (
                  <RoomRow key={r.id} room={r} onClick={() => open(r.id)} />
                ))}
              </div>
            </>
          )}
        </div>
      ) : (
        <div className="flex min-h-0 flex-1 flex-col">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 pb-2">
            <span className="text-label-sm inline-flex items-center gap-1 text-on-surface-variant">
              <span className="size-3 rounded-full bg-primary" />
              {t.t("legendNext")}
            </span>
            <span className="text-label-sm inline-flex items-center gap-1 text-on-surface-variant">
              <span className="size-3 rounded-full border-2 border-primary bg-surface-container-lowest" />
              {t.t("legendToDo")}
            </span>
            <span className="text-label-sm inline-flex items-center gap-1 text-on-surface-variant">
              <span className="grid size-3 place-items-center rounded-full bg-success/60">
                <Icon name="check" size={9} className="text-white" />
              </span>
              {t.t("legendDone")}
            </span>
            <span className="text-label-sm inline-flex items-center gap-1 text-on-surface-variant">
              <span className="size-2.5 rounded-full bg-on-surface ring-2 ring-surface-container-lowest" />
              {t.t("guestInsideShort")}
            </span>
          </div>

          <div className="relative min-h-0 flex-1">
            <ResortMap
              myRooms={mine}
              otherRooms={others}
              done={done}
              queue={queue}
              here={here}
              target={target}
              zoom={zoom}
              onSelect={(r) => setSelectedId(r.id)}
              insetTop={56}
              insetBottom={focus ? 112 : 0}
            />

            {target && (
              <div className="absolute right-4 top-4 flex rounded-full bg-surface-container p-1 shadow-soft">
                {(["route", "wing"] as const).map((z) => (
                  <button
                    key={z}
                    onClick={() => setZoomPick(z)}
                    aria-pressed={zoom === z}
                    className={cn(
                      "flex items-center gap-1 rounded-full px-3 py-2 text-label-sm font-semibold transition-colors",
                      zoom === z
                        ? "bg-surface-container-lowest text-on-surface shadow-soft"
                        : "text-on-surface-variant",
                    )}
                  >
                    <Icon
                      name={z === "route" ? "route" : "zoom_in_map"}
                      size={15}
                      filled={zoom === z}
                    />
                    {z === "route"
                      ? t.t("wholeRoute")
                      : wings[target.wing].name.replace(" Wing", "")}
                  </button>
                ))}
              </div>
            )}

            {focus && (
              <div className="absolute inset-x-4 bottom-4 rounded-[24px] bg-surface-container-lowest p-4 shadow-[0_12px_32px_-10px_rgb(20_35_63/0.45)]">
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-label-sm uppercase text-on-surface-subtle">
                      {focus.id === next?.id
                        ? t.t("nextStop")
                        : queueNo(focus)
                          ? `${t.t("legendToDo")} · ${queueNo(focus)}`
                          : wings[focus.wing].name}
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
                      {focus.id !== here?.id &&
                        (focus.status === "dirty" || focus.status === "in_progress") && (
                          <>
                            <span className="mx-1">·</span>
                            <Icon name="directions_walk" size={13} />
                            {walkMinutes(from, focus)} {t.t("minWalk")}
                          </>
                        )}
                    </p>
                  </div>
                  <button
                    onClick={() => open(focus.id)}
                    className="shrink-0 rounded-full bg-primary px-4 py-2 text-label font-semibold text-on-primary shadow-soft active:scale-95"
                  >
                    {t.t("open")}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </MobileFrame>
  );
}
