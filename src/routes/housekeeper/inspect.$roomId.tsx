import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { useHotel } from "@/lib/hotel-store";
import { Icon } from "@/components/Icon";
import { MobileFrame } from "@/components/MobileFrame";
import { useHkT, type HkDictKey } from "@/lib/housekeeper-i18n";
import { AI_INSPECTOR, analyseRoom, type AiResult } from "@/lib/ai-inspection";
import type { AiFinding } from "@/lib/hotel-types";
import { cn } from "@/lib/utils";

/**
 * AI photo inspection. The housekeeper takes one guided photo of the room
 * from the door; the model checks every inspection point (what it can see in
 * the photo, plus the photos already taken on the checklist), scores the room
 * and marks it Inspected. There is no supervisor step.
 */
export const Route = createFileRoute("/housekeeper/inspect/$roomId")({
  component: AiInspection,
});

type Phase = "capture" | "analysing" | "result";

const STEPS: HkDictKey[] = ["aiStep1", "aiStep2", "aiStep3", "aiStep4", "aiStep5"];
const STEP_MS = 750;

function AiInspection() {
  const { roomId } = Route.useParams();
  const { roomById, currentStaffId, completeAiInspection } = useHotel();
  const navigate = useNavigate();
  const t = useHkT();
  const room = roomById(roomId);
  const actor = currentStaffId ?? "";

  // An inspected room opens straight on its AI report.
  const previous = room?.status === "inspected" ? room.inspections.at(-1) : undefined;
  const [phase, setPhase] = useState<Phase>(previous ? "result" : "capture");
  const [ownPhoto, setOwnPhoto] = useState<string | undefined>(previous?.photo);
  const [result, setResult] = useState<AiResult | null>(() =>
    previous && room
      ? {
          score: previous.score,
          findings: previous.findings ?? analyseRoom(room, Boolean(previous.photo)).findings,
        }
      : null,
  );
  const [inspectedAt, setInspectedAt] = useState(previous?.at ?? "");
  const [step, setStep] = useState(0);
  const [assist, setAssist] = useState(0);
  const [flash, setFlash] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const committed = useRef(Boolean(previous));

  // Live framing assist: level, light, bed — ticks in as the camera settles.
  useEffect(() => {
    if (phase !== "capture") return;
    const ids = [600, 1200, 1800].map((ms, i) => setTimeout(() => setAssist(i + 1), ms));
    return () => ids.forEach(clearTimeout);
  }, [phase]);

  useEffect(() => {
    if (phase !== "analysing") return;
    const ids = STEPS.map((_, i) => setTimeout(() => setStep(i + 1), STEP_MS * (i + 1)));
    ids.push(setTimeout(() => setPhase("result"), STEP_MS * STEPS.length + 400));
    return () => ids.forEach(clearTimeout);
  }, [phase]);

  useEffect(() => {
    if (phase !== "result" || committed.current || !room || !result) return;
    committed.current = true;
    completeAiInspection(room.id, actor, result, ownPhoto);
    setInspectedAt(new Date().toTimeString().slice(0, 5));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  const photoFindings = useMemo(
    () => result?.findings.filter((f) => f.source === "photo") ?? [],
    [result],
  );
  const checklistFindings = useMemo(
    () => result?.findings.filter((f) => f.source === "checklist") ?? [],
    [result],
  );

  if (!room) {
    return (
      <MobileFrame dark>
        <div className="flex flex-1 items-center justify-center bg-[#0b0e11]">
          <button
            onClick={() => navigate({ to: "/housekeeper" })}
            className="rounded-full bg-white/15 px-5 py-2.5 text-label text-white"
          >
            {t.t("home")}
          </button>
        </div>
      </MobileFrame>
    );
  }

  function capture(photo?: string) {
    setOwnPhoto(photo);
    setResult(analyseRoom(room!, Boolean(photo)));
    setFlash(true);
    setStep(0);
    setPhase("analysing");
  }

  function pickPhoto(file: File | undefined) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => capture(String(reader.result));
    reader.readAsDataURL(file);
  }

  const shownPhoto = ownPhoto ?? room.photo;
  const aspect = ownPhoto ? "aspect-[4/3]" : room.type === "Suite" ? "aspect-[4/3]" : "aspect-[3/2]";
  const visibleBoxes =
    phase === "analysing" ? photoFindings.slice(0, Math.max(0, step + 1)) : phase === "result" ? photoFindings : [];

  return (
    <MobileFrame dark>
      <div className="relative flex flex-1 flex-col overflow-y-auto bg-[#0b0e11] text-white">
        {/* Header */}
        <div className="flex shrink-0 items-center gap-3 px-4 pb-3 pt-12">
          <button
            onClick={() =>
              phase === "result"
                ? navigate({ to: "/housekeeper" })
                : navigate({ to: "/housekeeper/room/$roomId", params: { roomId: room.id } })
            }
            aria-label={t.t("cancel")}
            className="grid size-10 shrink-0 place-items-center rounded-full bg-white/15"
          >
            <Icon name={phase === "result" ? "close" : "chevron_left"} size={22} className="rtl-flip" />
          </button>
          <div className="min-w-0 flex-1">
            <p className="text-label-sm inline-flex items-center gap-1 text-primary">
              <Icon name="auto_awesome" size={13} filled />
              {t.t("aiTitle")}
            </p>
            <p className="text-title truncate">
              Room {room.number} · {room.type}
            </p>
          </div>
        </div>

        {/* Viewfinder / photo */}
        <div className="shrink-0 px-3">
          {phase === "capture" && (
            <div className="mb-2 flex justify-center gap-1.5">
              {(["aiLevel", "aiLightGood", "aiBedInFrame"] as const).map((key, i) => (
                <span
                  key={key}
                  className={cn(
                    "text-label-sm inline-flex items-center gap-1 rounded-full px-2.5 py-1 transition-colors",
                    assist > i ? "bg-success/90 text-on-primary" : "bg-white/10 text-white/50",
                  )}
                >
                  <Icon name={assist > i ? "check" : "more_horiz"} size={12} />
                  {t.t(key)}
                </span>
              ))}
            </div>
          )}

          <div className={cn("relative w-full overflow-hidden rounded-2xl bg-black", aspect)}>
            {shownPhoto ? (
              <img
                src={shownPhoto}
                alt={`Room ${room.number}`}
                className={cn(
                  "absolute inset-0 h-full w-full object-cover",
                  phase === "capture" && "animate-ai-drift",
                )}
              />
            ) : (
              <div className="absolute inset-0 grid place-items-center bg-white/5">
                <Icon name="bed" size={64} className="text-white/30" />
              </div>
            )}

            {phase === "capture" && (
              <>
                {/* Rule-of-thirds grid */}
                <div className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3">
                  {Array.from({ length: 9 }).map((_, i) => (
                    <span key={i} className="border-[0.5px] border-white/20" />
                  ))}
                </div>
                <FrameCorners tone="border-white" />
              </>
            )}

            {phase === "analysing" && (
              <>
                <div className="pointer-events-none absolute inset-0 bg-primary/10" />
                <span className="pointer-events-none absolute inset-x-0 h-0.5 animate-ai-scan bg-primary shadow-[0_0_18px_4px_rgba(34,197,94,0.75)]" />
              </>
            )}

            {visibleBoxes.map((f, i) =>
              f.box ? <FindingBox key={f.pointId} finding={f} n={i + 1} /> : null,
            )}

            {ownPhoto && phase === "result" && (
              <>
                <FrameCorners tone="border-success" />
                <div className="absolute inset-0 grid place-items-center">
                  <span className="text-label inline-flex animate-ai-pop items-center gap-1.5 rounded-full bg-success px-3.5 py-1.5 font-semibold text-on-primary shadow-soft">
                    <Icon name="verified" size={16} filled />
                    {t.t("aiAllClear")}
                  </span>
                </div>
              </>
            )}

            {flash && (
              <div
                className="pointer-events-none absolute inset-0 animate-ai-flash bg-white"
                onAnimationEnd={() => setFlash(false)}
              />
            )}
          </div>
        </div>

        {/* Capture controls */}
        {phase === "capture" && (
          <div className="flex flex-1 flex-col justify-between px-5 pb-8 pt-4">
            <p className="text-body text-center text-white/80">{t.t("aiFrameGuide")}</p>
            <div className="mt-6 flex items-center justify-between">
              <button
                onClick={() => fileRef.current?.click()}
                className="flex w-16 flex-col items-center gap-1 text-white/80"
              >
                <span className="grid size-11 place-items-center rounded-xl bg-white/15">
                  <Icon name="photo_library" size={22} />
                </span>
                <span className="text-label-sm">{t.t("aiGallery")}</span>
              </button>
              <button
                onClick={() => capture()}
                aria-label={t.t("aiInspectBtn")}
                className="grid size-20 place-items-center rounded-full border-4 border-white/90 active:scale-95"
              >
                <span className="size-15 rounded-full bg-white" />
              </button>
              <span className="w-16" />
            </div>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              capture="environment"
              className="hidden"
              onChange={(e) => pickPhoto(e.target.files?.[0])}
            />
          </div>
        )}

        {/* Analysis steps */}
        {phase === "analysing" && (
          <div className="flex-1 px-5 pb-8 pt-5">
            <p className="text-title-lg">{t.t("aiAnalysing")}</p>
            <ul className="mt-3 space-y-2.5">
              {STEPS.map((key, i) => {
                const done = step > i;
                const active = step === i;
                return (
                  <li
                    key={key}
                    className={cn(
                      "text-body flex items-center gap-2.5 transition-opacity",
                      done || active ? "opacity-100" : "opacity-35",
                    )}
                  >
                    <span
                      className={cn(
                        "grid size-6 shrink-0 place-items-center rounded-full",
                        done ? "bg-success text-on-primary" : "bg-white/10",
                      )}
                    >
                      {done ? (
                        <Icon name="check" size={15} />
                      ) : active ? (
                        <span className="size-3 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                      ) : null}
                    </span>
                    {t.t(key)}
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        {/* Result */}
        {phase === "result" && result && (
          <div className="flex-1 animate-ai-pop px-4 pb-8 pt-4">
            <div className="flex items-center gap-4 rounded-[22px] bg-white/[0.07] p-4">
              <ScoreRing score={result.score} />
              <div className="min-w-0">
                <p className="text-title-lg inline-flex items-center gap-1.5 text-success">
                  <Icon name="verified" size={20} filled />
                  {t.t("aiRoomReady")}
                </p>
                <p className="text-label mt-0.5 text-white/80">
                  {result.findings.length}/{result.findings.length} {t.t("aiPointsPassed")}
                </p>
                <p className="text-label-sm mt-1 text-white/55">
                  {t.t("aiInspectedBy")} {AI_INSPECTOR}
                  {inspectedAt && ` · ${inspectedAt}`}
                </p>
              </div>
            </div>

            <p className="text-label-sm mt-5 uppercase tracking-wide text-white/55">
              {t.t("aiSeenInPhoto")}
            </p>
            <ul className="mt-2 space-y-1.5">
              {photoFindings.map((f, i) => (
                <li key={f.pointId} className="flex items-center gap-2.5 rounded-xl bg-white/[0.05] px-3 py-2">
                  {ownPhoto ? (
                    <Icon name="check_circle" size={18} filled className="shrink-0 text-success" />
                  ) : (
                    <span className="grid size-5 shrink-0 place-items-center rounded-full bg-success text-[11px] font-bold text-on-primary">
                      {i + 1}
                    </span>
                  )}
                  <span className="text-label min-w-0 flex-1">{f.label}</span>
                  <span className="text-label-sm tabular-nums text-white/55">{f.confidence.toFixed(1)}%</span>
                </li>
              ))}
            </ul>

            <p className="text-label-sm mt-5 uppercase tracking-wide text-white/55">
              {t.t("aiFromChecklist")}
            </p>
            <ul className="mt-2 grid grid-cols-1 gap-1">
              {checklistFindings.map((f) => (
                <li key={f.pointId} className="text-label-sm flex items-center gap-2 text-white/80">
                  <Icon name="check_circle" size={15} filled className="shrink-0 text-success" />
                  <span className="min-w-0 flex-1 truncate">{f.label}</span>
                  <span className="tabular-nums text-white/45">{f.confidence.toFixed(1)}%</span>
                </li>
              ))}
            </ul>

            <button
              onClick={() => {
                toast.success(`Room ${room.number} · ${t.t("aiReadyToast")}`);
                navigate({ to: "/housekeeper" });
              }}
              className="mt-6 w-full rounded-full bg-primary py-3.5 text-label font-semibold text-on-primary shadow-soft active:scale-[0.98]"
            >
              {t.t("aiDone")}
            </button>
          </div>
        )}
      </div>
    </MobileFrame>
  );
}

function FrameCorners({ tone }: { tone: string }) {
  return (
    <>
      {[
        "left-3 top-3 border-l-[3px] border-t-[3px] rounded-tl-lg",
        "right-3 top-3 border-r-[3px] border-t-[3px] rounded-tr-lg",
        "left-3 bottom-3 border-l-[3px] border-b-[3px] rounded-bl-lg",
        "right-3 bottom-3 border-r-[3px] border-b-[3px] rounded-br-lg",
      ].map((cls) => (
        <span key={cls} className={cn("pointer-events-none absolute size-7", tone, cls)} />
      ))}
    </>
  );
}

function FindingBox({ finding, n }: { finding: AiFinding; n: number }) {
  const b = finding.box!;
  return (
    <div
      className="pointer-events-none absolute animate-ai-pop rounded-md border-2 border-success bg-success/10 shadow-[0_0_0_1px_rgba(0,0,0,0.25)]"
      style={{ left: `${b.x}%`, top: `${b.y}%`, width: `${b.w}%`, height: `${b.h}%` }}
    >
      <span className="absolute -left-0.5 -top-0.5 inline-flex items-center gap-0.5 rounded-br-md rounded-tl-md bg-success px-1 text-[10px] font-bold leading-4 text-on-primary">
        <Icon name="check" size={10} />
        {n}
      </span>
    </div>
  );
}

function ScoreRing({ score }: { score: number }) {
  const r = 30;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative size-[76px] shrink-0">
      <svg viewBox="0 0 76 76" className="size-full -rotate-90">
        <circle cx="38" cy="38" r={r} fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="7" />
        <circle
          cx="38"
          cy="38"
          r={r}
          fill="none"
          stroke="currentColor"
          strokeWidth="7"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - score / 100)}
          className="text-success transition-[stroke-dashoffset] duration-700"
        />
      </svg>
      <span className="absolute inset-0 grid place-items-center text-center leading-none">
        <span>
          <span className="block text-2xl font-semibold tabular-nums">{score}</span>
          <span className="text-[10px] text-white/55">/100</span>
        </span>
      </span>
    </div>
  );
}
