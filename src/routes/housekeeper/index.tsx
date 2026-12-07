import { createFileRoute, useLocation, useNavigate } from "@tanstack/react-router";
import { useMemo } from "react";
import { useHotel, useNow } from "@/lib/hotel-store";
import type { Room } from "@/lib/hotel-types";
import { Avatar } from "@/components/ui-kit";
import { Icon } from "@/components/Icon";
import { MobileFrame } from "@/components/MobileFrame";
import { aiPriority } from "@/lib/ai-priority";
import type { HkDictKey } from "@/lib/housekeeper-i18n";
import { HousekeeperNav, useNavClearance, useScrollMemory } from "@/components/housekeeper/HousekeeperNav";
import { RoomRow } from "@/components/housekeeper/RoomRow";
import { WingDot } from "@/components/housekeeper/RoomArt";
import { wingHex } from "@/lib/wing-colors";
import { RoomsMapView } from "@/components/housekeeper/RoomsMapView";
import { LoginFlow } from "@/components/housekeeper/LoginFlow";
import { sortByPriority } from "@/lib/housekeeper-room";
import { useOnline } from "@/lib/use-online";
import { useHkT, greetingKey } from "@/lib/housekeeper-i18n";
import { wings } from "@/lib/mock-data";
import { cn } from "@/lib/utils";

/*
 * Rooms tab — the housekeeper's home. She picks any of her assigned rooms
 * (the AI order is a suggestion, not a queue), so the list is the main screen:
 * search by number, one row of status filters with counts, rooms grouped by
 * wing, and a List / Map switch. This replaced the old Home + My Rooms + Wing +
 * Needs Attention screens, which showed the same rooms four ways (2026-12-07).
 * The filter, search and view live in the URL, so Back from a room lands on the
 * same list.
 */

type Filter = "todo" | "cleaning" | "waiting" | "ready" | "all";
type Search = { view?: "map" | undefined; filter?: Filter | undefined; q?: string | undefined };

const FILTERS: { key: Filter; label: HkDictKey; match: (r: Room) => boolean }[] = [
  { key: "todo", label: "filterToDo", match: (r) => r.status === "dirty" || r.status === "in_progress" },
  { key: "cleaning", label: "filterCleaning", match: (r) => r.status === "in_progress" },
  { key: "waiting", label: "filterWaiting", match: (r) => r.status === "clean" },
  { key: "ready", label: "filterReady", match: (r) => r.status === "inspected" },
  { key: "all", label: "filterAll", match: () => true },
];

export const Route = createFileRoute("/housekeeper/")({
  head: () => ({
    meta: [{ title: "Housekeeper App — Marsa Dhahab Hotel" }],
  }),
  validateSearch: (s: Record<string, unknown>): Search => ({
    view: s["view"] === "map" ? "map" : undefined,
    filter: FILTERS.some((f) => f.key === s["filter"]) && s["filter"] !== "todo" ? (s["filter"] as Filter) : undefined,
    q: typeof s["q"] === "string" && s["q"] ? s["q"] : undefined,
  }),
  component: RoomsHome,
});

function RoomsHome() {
  const { currentStaffId, staffById } = useHotel();
  const me = staffById(currentStaffId);
  const { view } = Route.useSearch();
  const clearance = useNavClearance("rooms");

  return (
    <MobileFrame>
      {!me ? (
        <LoginFlow />
      ) : view === "map" ? (
        <div className="flex min-h-0 flex-1 flex-col">
          <TopBar />
          <RoomsMapView bottomInset={clearance === "pb-44" ? 156 : 96} />
        </div>
      ) : (
        <RoomsList />
      )}
      {me && <HousekeeperNav active="rooms" />}
    </MobileFrame>
  );
}

/** Avatar (opens Me) and the List / Map switch. */
function TopBar() {
  const { currentStaffId, staffById, smart } = useHotel();
  const navigate = useNavigate();
  const t = useHkT();
  const { view } = Route.useSearch();
  const me = staffById(currentStaffId);
  if (!me) return null;
  const band = smart.band?.staffId === me.id ? smart.band : null;
  const setView = (v: "list" | "map") =>
    navigate({ to: "/housekeeper", search: (s: Search): Search => ({ ...s, view: v === "map" ? ("map" as const) : undefined }), replace: true });
  return (
    <div className="flex items-center justify-between px-5 pb-2 pt-3">
      <button onClick={() => navigate({ to: "/housekeeper/me" })} aria-label={t.t("tabMe")} className="flex items-center gap-2">
        <span className="relative">
          <Avatar staff={me} size={44} />
          <span className="absolute bottom-0 right-0 size-3 rounded-full border-2 border-surface bg-success" />
        </span>
        {band && (
          <span className="text-label-sm inline-flex items-center gap-1 rounded-full bg-surface-container-lowest px-2.5 py-1 font-semibold text-on-surface shadow-soft">
            <Icon name="contactless" size={14} filled className="text-primary" />
            {band.bandId}
          </span>
        )}
      </button>
      <div className="flex rounded-full bg-surface-container p-1" role="group" aria-label={`${t.t("listView")} / ${t.t("mapView")}`}>
        {(["list", "map"] as const).map((v) => {
          const on = (view ?? "list") === v;
          return (
            <button
              key={v}
              onClick={() => setView(v)}
              aria-pressed={on}
              className={cn(
                "flex min-h-9 items-center gap-1 rounded-full px-3 text-label-sm font-semibold transition-colors",
                on ? "bg-surface-container-lowest text-on-surface shadow-soft" : "text-on-surface-variant",
              )}
            >
              <Icon name={v === "list" ? "view_agenda" : "map"} size={15} filled={on} />
              {t.t(v === "list" ? "listView" : "mapView")}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function RoomsList() {
  const { rooms, currentStaffId, staffById } = useHotel();
  const navigate = useNavigate();
  const t = useHkT();
  const online = useOnline();
  const location = useLocation();
  const { filter = "todo", q = "" } = Route.useSearch();
  const me = staffById(currentStaffId)!;
  const scrollRef = useScrollMemory(location.href);
  const clearance = useNavClearance("rooms");

  const mine = useMemo(() => rooms.filter((r) => r.attendantId === currentStaffId), [rooms, currentStaffId]);
  const total = mine.length;
  const ready = mine.filter((r) => r.status === "inspected").length;
  const toGo = mine.filter((r) => r.status === "dirty" || r.status === "in_progress").length;
  const pct = total ? Math.round((ready / total) * 100) : 0;

  const active = FILTERS.find((f) => f.key === filter)!;
  const query = q.trim();
  const shown = mine.filter((r) => active.match(r) && (!query || r.number.includes(query)));
  const groups = useMemo(() => {
    const map = new Map<number, Room[]>();
    shown.forEach((r) => map.set(r.wing, [...(map.get(r.wing) ?? []), r]));
    return [...map.entries()]
      .sort(([a], [b]) => a - b)
      .map(([wing, list]) => ({
        wing,
        list: sortByPriority(list),
        ready: mine.filter((r) => r.wing === wing && r.status === "inspected").length,
        total: mine.filter((r) => r.wing === wing).length,
      }));
  }, [shown, mine]);

  const setSearch = (patch: Partial<Search>) =>
    navigate({
      to: "/housekeeper",
      search: (s: Search) => {
        const next = { ...s, ...patch };
        if (next.filter === "todo") next.filter = undefined;
        if (!next.q) next.q = undefined;
        return next;
      },
      replace: true,
    });
  const open = (id: string) => navigate({ to: "/housekeeper/room/$roomId", params: { roomId: id } });

  return (
    <div ref={scrollRef} data-tab-scroll className={cn("min-h-0 flex-1 overflow-y-auto", clearance)}>
      {!online && (
        <div className="flex items-center gap-2 bg-warning/15 px-4 py-2.5 text-label text-warning">
          <Icon name="cloud_off" size={18} filled />
          <span>{t.t("offlineBanner")}</span>
        </div>
      )}
      <TopBar />

      <div className="px-5 pt-2">
        <p className="text-label text-on-surface-subtle">{t.t(greetingKey())}</p>
        <h1 className="text-[26px] font-semibold leading-[1.15] tracking-tight text-on-surface">
          {me.name.split(" ")[0]}, {toGo} {t.t("roomsWord")} to go
        </h1>
        <div className="mt-3 flex items-center gap-3">
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-container">
            <div className="h-full rounded-full bg-primary" style={{ width: `${pct}%` }} />
          </div>
          <span className="text-label-sm shrink-0 text-on-surface-variant">
            {ready}/{total} {t.t("filterReady").toLowerCase()} · {pct}%
          </span>
        </div>
      </div>

      {/* Search and filters stay pinned while the list scrolls. */}
      <div className="sticky top-0 z-10 bg-surface/95 pb-2 pt-3 backdrop-blur">
        <label className="mx-5 flex h-12 items-center gap-2 rounded-full bg-surface-container-lowest px-4 shadow-soft focus-within:ring-2 focus-within:ring-primary/40">
          <Icon name="search" size={20} className="text-on-surface-variant" />
          <input
            value={q}
            onChange={(e) => setSearch({ q: e.target.value.replace(/\D/g, "").slice(0, 4) })}
            inputMode="numeric"
            enterKeyHint="search"
            placeholder={t.t("findRoom")}
            aria-label={t.t("findRoom")}
            className="min-w-0 flex-1 bg-transparent text-body text-on-surface outline-none placeholder:text-on-surface-subtle"
          />
          {q && (
            <button onClick={() => setSearch({ q: undefined })} aria-label={t.t("clearSearch")} className="grid size-8 place-items-center rounded-full text-on-surface-variant">
              <Icon name="close" size={18} />
            </button>
          )}
        </label>
        <div className="mt-3 flex gap-2 overflow-x-auto px-5 pb-1" role="tablist" aria-label="Filter">
          {FILTERS.map((f) => {
            const on = f.key === filter;
            const count = mine.filter(f.match).length;
            return (
              <button
                key={f.key}
                role="tab"
                aria-selected={on}
                onClick={() => setSearch({ filter: f.key })}
                className={cn(
                  "flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-label-sm font-semibold transition-colors",
                  on ? "border-on-surface bg-on-surface text-surface" : "border-outline-variant bg-surface-container-lowest text-on-surface-variant",
                )}
              >
                {t.t(f.label)}
                <span className={cn("tabular-nums", on ? "text-surface/70" : "text-on-surface-subtle")}>{count}</span>
              </button>
            );
          })}
        </div>
      </div>

      {filter === "todo" && !query && <SuggestedNext />}

      <div className="px-5 pt-2">
        {groups.map(({ wing, list, ready, total }) => (
          <section key={wing} className="mt-4" aria-label={wings[wing as 1 | 2 | 3 | 4 | 5]?.name}>
            <div className="flex items-center justify-between py-1">
              <p
                className="text-label-sm flex items-center gap-2 font-bold uppercase tracking-wide"
                style={{ color: `color-mix(in oklab, ${wingHex(wing)} 80%, #1b2530)` }}
              >
                <WingDot wing={wing} className="size-3" />
                {wings[wing as 1 | 2 | 3 | 4 | 5]?.name ?? `${t.t("wing")} ${wing}`}
              </p>
              <p className="text-label-sm text-on-surface-subtle">
                {ready}/{total} {t.t("ready")}
              </p>
            </div>
            <div className="mt-1.5 flex flex-col gap-2.5">
              {list.map((r) => (
                <RoomRow key={r.id} room={r} onClick={() => open(r.id)} />
              ))}
            </div>
          </section>
        ))}
        {groups.length === 0 && (
          <div className="mt-10 flex flex-col items-center gap-2 text-center">
            <Icon name={query ? "search_off" : "task_alt"} size={36} className="text-on-surface-subtle" />
            <p className="text-body text-on-surface-subtle">
              {query ? `${t.t("noRoomsMatch")} “${query}”` : filter === "todo" ? t.t("allDoneQueue") : t.t("noRoomsMatch")}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

/** The AI's suggestion. She can pick any room; this only saves her thinking. */
function SuggestedNext() {
  const { rooms, currentStaffId } = useHotel();
  const navigate = useNavigate();
  const t = useHkT();
  const now = useNow(15_000);
  const next = sortByPriority(rooms.filter((r) => r.attendantId === currentStaffId && r.status === "dirty"))[0];
  if (!next) return null;
  const reason = aiPriority(next, now).reason;
  return (
    <div className="mx-5 mt-2">
      <div className="flex items-center gap-3 rounded-[24px] bg-on-surface p-3 pr-3.5 text-surface shadow-soft">
        <button
          onClick={() => navigate({ to: "/housekeeper/room/$roomId", params: { roomId: next.id } })}
          className="flex min-w-0 flex-1 items-center gap-3 text-left active:opacity-80"
        >
          <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-primary text-on-primary">
            <Icon name="auto_awesome" size={22} filled />
          </span>
          <span className="min-w-0">
            <span className="text-label-sm block uppercase tracking-wide text-surface/60">{t.t("suggestedNext")}</span>
            <span className="block text-lg font-semibold leading-tight">
              {t.t("room")} {next.number}
              <span className="ml-1.5 inline-flex items-center gap-1 text-label-sm font-normal text-surface/70">
                <WingDot wing={next.wing} />
                {wings[next.wing].name}
              </span>
            </span>
            <span className="text-label-sm block text-primary">{t.t(`reason_${reason}` as HkDictKey)}</span>
          </span>
        </button>
        <button
          onClick={() => navigate({ to: "/housekeeper", search: { view: "map" } })}
          aria-label={t.t("mapView")}
          className="grid size-11 shrink-0 place-items-center rounded-full bg-surface/15 text-surface active:scale-95"
        >
          <Icon name="near_me" size={20} filled />
        </button>
      </div>
      <p className="text-label-sm mt-1.5 flex items-center gap-1 px-1 text-on-surface-subtle">
        <Icon name="touch_app" size={13} />
        {t.t("youPickOrder")}
      </p>
    </div>
  );
}
