import { createFileRoute, useLocation, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo } from "react";
import { useHotel } from "@/lib/hotel-store";
import { Avatar } from "@/components/ui-kit";
import { Icon } from "@/components/Icon";
import { MobileFrame, usePhoneOverlay } from "@/components/MobileFrame";
import { HousekeeperNav, useNavClearance, useScrollMemory } from "@/components/housekeeper/HousekeeperNav";
import { ChangePinSheet, SosConfirm, SosHoldCard } from "@/components/housekeeper/SafetySheets";
import { averageAiScore } from "@/lib/ai-inspection";
import { setHkLang, useHkLang, useHkT } from "@/lib/housekeeper-i18n";
import { cn } from "@/lib/utils";

/*
 * Me tab: SOS first (safety one tap from any tab, no longer hidden behind the
 * avatar), then her own shift numbers (was the Shift Summary tab), then
 * settings: language, change PIN, sign off. Personal stats only, never a
 * leaderboard.
 */
export const Route = createFileRoute("/housekeeper/me")({
  head: () => ({ meta: [{ title: "Me — Housekeeper App" }] }),
  component: MeTab,
});

const shiftTimes = {
  Morning: { start: "07:00 AM", end: "03:00 PM" },
  Evening: { start: "03:00 PM", end: "11:00 PM" },
} as const;

function MeTab() {
  const { rooms, issues, currentStaffId, setCurrentStaffId, staffById, smart } = useHotel();
  const navigate = useNavigate();
  const t = useHkT();
  const clearance = useNavClearance("me");
  const scrollRef = useScrollMemory(useLocation().href);
  const me = staffById(currentStaffId);
  const myRooms = useMemo(() => rooms.filter((r) => r.attendantId === currentStaffId), [rooms, currentStaffId]);

  // Signed out (e.g. after a reload): back to the sign-in on the Rooms tab.
  useEffect(() => {
    if (!me) navigate({ to: "/housekeeper", replace: true });
  }, [me, navigate]);

  if (!me) return null;
  if (smart.sos?.status === "active" && smart.sos.staffId === currentStaffId) {
    return (
      <MobileFrame dark>
        <SosConfirm />
      </MobileFrame>
    );
  }

  const band = smart.band?.staffId === me.id ? smart.band : null;
  const total = myRooms.length;
  const completed = myRooms.filter((r) => r.status === "inspected").length;
  const pct = total ? Math.round((completed / total) * 100) : 0;
  const aiScore = averageAiScore(myRooms, currentStaffId ?? "");
  const myIssues = issues.filter((i) => i.reportedBy === currentStaffId).length;
  const dndSkipped = myRooms.filter((r) => r.flags.includes("dnd")).length;
  const times = shiftTimes[me.shift];

  return (
    <MobileFrame>
      <div ref={scrollRef} data-tab-scroll className={cn("min-h-0 flex-1 overflow-y-auto px-4 pt-5", clearance)}>
        <div className="flex items-center gap-3 px-1">
          <Avatar staff={me} size={56} />
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-xl font-semibold tracking-tight text-on-surface">{me.name}</h1>
            <p className="text-label-sm text-on-surface-subtle">
              {me.shift} shift · {times.start} – {times.end}
            </p>
          </div>
          {band && (
            <span className="text-label-sm inline-flex items-center gap-1 rounded-full bg-primary/10 px-3 py-1.5 font-semibold text-primary">
              <Icon name="contactless" size={14} filled />
              {band.bandId}
            </span>
          )}
        </div>

        <SectionLabel>{t.t("safety")}</SectionLabel>
        <SosHoldCard />

        <SectionLabel>{t.t("yourPerformanceToday")}</SectionLabel>
        <div className="rounded-[24px] bg-secondary p-4 text-on-primary shadow-soft">
          <div className="flex items-end justify-between">
            <p className="text-4xl font-semibold leading-none tracking-tight">
              {completed}
              <span className="text-xl font-normal opacity-60"> / {total}</span>
            </p>
            <span className="rounded-full bg-primary px-3 py-1 text-label font-semibold">{pct}%</span>
          </div>
          <p className="text-label mt-1 opacity-80">{t.t("roomsCompleted")}</p>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/15">
            <div className="h-full rounded-full bg-primary" style={{ width: `${pct}%` }} />
          </div>
          <div className="mt-3 grid grid-cols-3 gap-2 text-center">
            <Stat value={`${me.avgMinutes}m`} label={t.t("avgPerRoomStat")} />
            <Stat value={`${me.passRate}%`} label={t.t("passRate")} />
            <Stat value={aiScore ?? "–"} label={t.t("aiScoreAvg")} />
          </div>
        </div>
        <div className="mt-2.5 grid grid-cols-2 gap-2.5">
          <MiniStat icon="report" tone="text-error" value={myIssues} label={t.t("issuesReported")} />
          <MiniStat icon="do_not_disturb_on" tone="text-on-surface-variant" value={dndSkipped} label={t.t("dndSkipped")} />
        </div>
        <p className="text-label-sm mt-2.5 flex items-start gap-2 rounded-2xl bg-tertiary-container px-3 py-2.5 text-on-surface-variant">
          <Icon name="lock" size={16} className="mt-0.5 shrink-0 text-tertiary" />
          {t.t("personalStatsNote")} {me.name.split(" ")[0]}.
        </p>

        <SectionLabel>{t.t("account")}</SectionLabel>
        <div className="divide-y divide-outline-variant/60 rounded-[22px] bg-surface-container-lowest shadow-soft">
          <div className="flex min-h-14 items-center gap-3 px-4">
            <Icon name="translate" size={20} className="text-on-surface-variant" />
            <span className="text-body flex-1 text-on-surface">{t.t("language")}</span>
            <LangSwitch />
          </div>
          <ChangePinRow />
        </div>

        <button
          onClick={() => {
            setCurrentStaffId(null);
            navigate({ to: "/housekeeper" });
          }}
          className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-primary py-3.5 text-label font-semibold text-on-primary shadow-soft active:scale-[0.98]"
        >
          <Icon name="logout" size={18} />
          {band ? t.t("signOffReturnBand") : t.t("doneSignOff")}
        </button>
      </div>
      <HousekeeperNav active="me" />
    </MobileFrame>
  );
}

/** Lives inside MobileFrame, which provides the sheet overlay. */
function ChangePinRow() {
  const overlay = usePhoneOverlay();
  const t = useHkT();
  return (
    <button onClick={() => overlay.open(<ChangePinSheet />)} className="flex min-h-14 w-full items-center gap-3 px-4 text-left active:bg-surface-container">
      <Icon name="password" size={20} className="text-on-surface-variant" />
      <span className="text-body flex-1 text-on-surface">{t.t("changePin")}</span>
      <Icon name="chevron_right" size={20} className="rtl-flip text-on-surface-subtle" />
    </button>
  );
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return <p className="text-label-sm mb-2 mt-6 px-1 font-semibold uppercase tracking-wide text-on-surface-subtle">{children}</p>;
}

function Stat({ value, label }: { value: string | number; label: string }) {
  return (
    <div className="rounded-2xl bg-white/10 px-2 py-2">
      <p className="text-lg font-semibold leading-tight">{value}</p>
      <p className="text-label-sm leading-tight opacity-75">{label}</p>
    </div>
  );
}

function MiniStat({ icon, tone, value, label }: { icon: string; tone: string; value: number; label: string }) {
  return (
    <div className="flex items-center gap-2.5 rounded-[20px] bg-surface-container-lowest p-3 shadow-soft">
      <span className={cn("grid size-9 shrink-0 place-items-center rounded-xl", tone)} style={{ backgroundColor: "color-mix(in oklab, currentColor 12%, transparent)" }}>
        <Icon name={icon} size={20} filled />
      </span>
      <span className="min-w-0">
        <span className="block text-lg font-semibold leading-none text-on-surface">{value}</span>
        <span className="text-label-sm block truncate text-on-surface-subtle">{label}</span>
      </span>
    </div>
  );
}

function LangSwitch() {
  const lang = useHkLang();
  return (
    <div className="flex rounded-full bg-surface-container p-0.5 text-label-sm">
      {(["en", "hi"] as const).map((l) => (
        <button
          key={l}
          onClick={() => setHkLang(l)}
          aria-pressed={lang === l}
          className={cn(
            "min-h-8 rounded-full px-3 transition-colors",
            lang === l ? "bg-surface-container-lowest font-semibold text-on-surface shadow-soft" : "text-on-surface-variant",
          )}
        >
          {l === "en" ? "English" : "हिन्दी"}
        </button>
      ))}
      {/* Placeholder only — Urdu translation isn't wired up yet. */}
      <button type="button" disabled title="Urdu — coming soon" className="cursor-not-allowed rounded-full px-3 text-on-surface-subtle opacity-60">
        اردو
      </button>
    </div>
  );
}
