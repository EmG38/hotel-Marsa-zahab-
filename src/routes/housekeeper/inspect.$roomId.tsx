import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useHkBack } from "@/components/housekeeper/HousekeeperNav";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { useHotel } from "@/lib/hotel-store";
import { Icon } from "@/components/Icon";
import { MobileFrame } from "@/components/MobileFrame";
import { useHkT, type HkDictKey } from "@/lib/housekeeper-i18n";
import {
  AI_INSPECTOR,
  SHOTS,
  analyseShot,
  passedReport,
  scoreRoom,
  shotAspect,
  shotPhoto,
  type ShotId,
  type ShotResult,
} from "@/lib/ai-inspection";
import type { AiFinding, Room } from "@/lib/hotel-types";
import { cn } from "@/lib/utils";

/**
 * AI photo inspection — the first thing the housekeeper does after cleaning.
 * Four guided photos in order: bed, TV, bathroom sink, bathroom shower. The
 * model marks every point green (passed) or red (redo). A photo with red
 * areas must be retaken after the fix; once all four pass, the room is
 * Inspected and the cleaning checklist fills itself in.
 */
export const Route = createFileRoute("/housekeeper/inspect/$roomId")({
  component: AiInspection,
});

type Phase = "capture" | "analysing" | "review" | "result";

const SCAN_STEPS: HkDictKey[] = ["aiScanDetect", "aiScanCheck", "aiScanMark"];
const STEP_MS = 700;

function groupByShot(room: Room, findings: AiFinding[] | undefined): ShotResult[] {
  if (!findings?.some((f) => f.shot)) return passedReport(room);
  return SHOTS.map((s) => ({
    shot: s.id,
    attempt: 1,
    passed: true,
    findings: findings.filter((f) => f.shot === s.id),
  }));
}

function AiInspection() {
  const { roomId } = Route.useParams();
  const { roomById, currentStaffId, completeAiInspection } = useHotel();
  const back = useHkBack();
  const navigate = useNavigate();
  const t = useHkT();
  const room = roomById(roomId);
  const actor = currentStaffId ?? "";

  // An inspected room opens straight on its AI report.
  const previous = room?.status === "inspected" ? room.inspections.at(-1) : undefined;
  const [phase, setPhase] = useState<Phase>(previous ? "result" : "capture");
  const [shotIndex, setShotIndex] = useState(0);
  const [attempts, setAttempts] = useState<Partial<Record<ShotId, number>>>({});
  const [current, setCurrent] = useState<ShotResult | null>(null);
  const [currentOwn, setCurrentOwn] = useState<string | undefined>();
  const [passed, setPassed] = useState<ShotResult[]>(() =>
    previous && room ? groupByShot(room, previous.findings) : [],
  );
  const [ownPhotos, setOwnPhotos] = useState<Partial<Record<ShotId, string>>>(
    () => (previous?.shotPhotos as Partial<Record<ShotId, string>>) ?? {},
  );
  const [redos, setRedos] = useState(previous?.redos ?? 0);
  const [redoByShot, setRedoByShot] = useState<Partial<Record<ShotId, number>>>({});
  const [score, setScore] = useState(previous?.score ?? 0);
  const [inspectedAt, setInspectedAt] = useState(previous?.at ?? "");
  const [step, setStep] = useState(0);
  const [assist, setAssist] = useState(0);
  const [flash, setFlash] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const committed = useRef(Boolean(previous));

  const shot = SHOTS[Math.min(shotIndex, SHOTS.length - 1)]!;

  // Live framing assist ticks in as the camera settles on each shot.
  useEffect(() => {
    if (phase !== "capture") return;
    setAssist(0);
    const ids = [500, 1000, 1500].map((ms, i) => setTimeout(() => setAssist(i + 1), ms));
    return () => ids.forEach(clearTimeout);
  }, [phase, shotIndex]);

  useEffect(() => {
    if (phase !== "analysing") return;
    const ids = SCAN_STEPS.map((_, i) => setTimeout(() => setStep(i + 1), STEP_MS * (i + 1)));
    ids.push(setTimeout(() => setPhase("review"), STEP_MS * SCAN_STEPS.length + 300));
    return () => ids.forEach(clearTimeout);
  }, [phase]);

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
    const attempt = (attempts[shot.id] ?? 0) + 1;
    setAttempts((a) => ({ ...a, [shot.id]: attempt }));
    setCurrentOwn(photo);
    setCurrent(analyseShot(room!, shot.id, attempt, Boolean(photo)));
    setFlash(true);
    setStep(0);
    setPhase("analysing");
  }

  function pickPhoto(file: File | undefined) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => capture(String(reader.result));
    reader.readAsDataURL(file);
    if (fileRef.current) fileRef.current.value = "";
  }

  function retake() {
    const failed = current?.findings.filter((f) => f.passed === false).length ?? 0;
    setRedos((n) => n + failed);
    setRedoByShot((r) => ({ ...r, [shot.id]: (r[shot.id] ?? 0) + failed }));
    setCurrent(null);
    setPhase("capture");
  }

  function acceptShot() {
    if (!current) return;
    const nextPassed = [...passed, current];
    const nextOwn = currentOwn ? { ...ownPhotos, [shot.id]: currentOwn } : ownPhotos;
    setPassed(nextPassed);
    setOwnPhotos(nextOwn);
    setCurrent(null);
    setCurrentOwn(undefined);
    if (shotIndex < SHOTS.length - 1) {
      setShotIndex((i) => i + 1);
      setPhase("capture");
      return;
    }
    const final = scoreRoom(room!, nextPassed, redos, nextOwn);
    setScore(final.score);
    if (!committed.current) {
      committed.current = true;
      completeAiInspection(room!.id, actor, final, nextOwn.bed);
      setInspectedAt(new Date().toTimeString().slice(0, 5));
    }
    setPhase("result");
  }

  const ownPhoto = phase === "capture" ? undefined : currentOwn;
  const framePhoto = ownPhoto ?? shotPhoto(room, shot.id);
  const aspect = shotAspect(room, shot.id, Boolean(ownPhoto));
  const findings = current?.findings ?? [];
  const failed = findings.filter((f) => f.passed === false);
  const revealCount =
    phase === "analysing" ? Math.ceil(((step + 1) / (SCAN_STEPS.length + 1)) * findings.length) : findings.length;
  const visibleBoxes = phase === "analysing" || phase === "review" ? findings.slice(0, revealCount) : [];

  return (
    <MobileFrame dark>
      <div className="relative flex flex-1 flex-col overflow-y-auto bg-[#0b0e11] text-white">
        {/* Header */}
        <div className="flex shrink-0 items-center gap-3 px-4 pb-3 pt-12">
          <button
            onClick={() =>
              phase === "result"
                ? navigate({ to: "/housekeeper", replace: true })
                : back()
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

        {/* Step tracker */}
        <div className="grid shrink-0 grid-cols-4 gap-1.5 px-3 pb-3">
          {SHOTS.map((s, i) => {
            const done = phase === "result" || i < shotIndex;
            const active = phase !== "result" && i === shotIndex;
            const redo = active && phase === "review" && failed.length > 0;
            return (
              <div key={s.id} className="min-w-0">
                <div
                  className={cn(
                    "h-1 rounded-full transition-colors",
                    done ? "bg-success" : redo ? "bg-error" : active ? "bg-primary" : "bg-white/15",
                  )}
                />
                <p
                  className={cn(
                    "text-label-sm mt-1.5 flex items-center gap-1 truncate",
                    done ? "text-success" : redo ? "text-error" : active ? "text-white" : "text-white/40",
                  )}
                >
                  <Icon name={done ? "check_circle" : redo ? "error" : s.icon} size={13} filled={done || redo} />
                  <span className="truncate">{t.t(s.shortKey)}</span>
                </p>
              </div>
            );
          })}
        </div>

        {phase !== "result" && (
          <>
            {/* Viewfinder / photo */}
            <div className="shrink-0 px-3">
              <div className="mb-2 flex items-center justify-between">
                <p className="text-label font-semibold">
                  {t.t("aiPhotoOf")} {shotIndex + 1} {t.t("aiOf")} {SHOTS.length} · {t.t(shot.nameKey)}
                </p>
                {(attempts[shot.id] ?? 0) > (phase === "capture" ? 0 : 1) && (
                  <span className="text-label-sm rounded-full bg-warning/20 px-2 py-0.5 font-medium text-warning">
                    {t.t("aiRetakeN")}
                  </span>
                )}
              </div>
              {phase === "capture" && (
                <div className="mb-2 flex flex-wrap justify-center gap-1.5">
                  {(["aiLevel", "aiLightGood", shot.nameKey] as const).map((key, i) => (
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
                {framePhoto ? (
                  <img
                    key={framePhoto}
                    src={framePhoto}
                    alt={t.t(shot.nameKey)}
                    className={cn(
                      "absolute inset-0 h-full w-full object-cover",
                      phase === "capture" && "animate-ai-drift",
                    )}
                  />
                ) : (
                  <div className="absolute inset-0 grid place-items-center bg-white/5">
                    <Icon name={shot.icon} size={64} className="text-white/30" />
                  </div>
                )}

                {phase === "capture" && (
                  <>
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
                    <span className="pointer-events-none absolute inset-x-0 h-0.5 animate-ai-scan bg-primary shadow-[0_0_18px_4px_rgba(233,144,35,0.75)]" />
                  </>
                )}

                {visibleBoxes.map((f, i) =>
                  f.box ? (
                    <FindingBox
                      key={f.pointId}
                      finding={f}
                      n={i + 1}
                      tone={phase === "analysing" ? "scan" : f.passed === false ? "fail" : "pass"}
                    />
                  ) : null,
                )}

                {ownPhoto && phase === "review" && (
                  <>
                    <FrameCorners tone={failed.length ? "border-error" : "border-success"} />
                    <div className="absolute inset-0 grid place-items-center">
                      <span
                        className={cn(
                          "text-label inline-flex animate-ai-pop items-center gap-1.5 rounded-full px-3.5 py-1.5 font-semibold text-on-primary shadow-soft",
                          failed.length ? "bg-error" : "bg-success",
                        )}
                      >
                        <Icon name={failed.length ? "error" : "verified"} size={16} filled />
                        {failed.length ? `${failed.length} ${t.t("aiToRedo")}` : t.t("aiAllClear")}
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
                <p className="text-body text-center text-white/80">{t.t(shot.guideKey)}</p>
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
                    aria-label={`${t.t("aiInspectBtn")} · ${t.t(shot.nameKey)}`}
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
                  {SCAN_STEPS.map((key, i) => {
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

            {/* Shot review: green passed, red redo */}
            {phase === "review" && current && (
              <div className="flex-1 animate-ai-pop px-4 pb-8 pt-4">
                {failed.length > 0 ? (
                  <div className="rounded-[22px] border border-error/40 bg-error/10 p-4">
                    <p className="text-title inline-flex items-center gap-1.5 text-error">
                      <Icon name="error" size={20} filled />
                      {failed.length} {t.t("aiToRedo")}
                    </p>
                    <p className="text-label-sm mt-0.5 text-white/70">{t.t("aiRedoHint")}</p>
                    <ul className="mt-3 space-y-1.5">
                      {findings.map((f, i) =>
                        f.passed === false ? (
                          <li key={f.pointId} className="flex items-center gap-2.5 rounded-xl bg-black/25 px-3 py-2">
                            <span className="grid size-5 shrink-0 place-items-center rounded-full bg-error text-[11px] font-bold text-on-primary">
                              {ownPhoto ? "!" : i + 1}
                            </span>
                            <span className="text-label min-w-0 flex-1">{f.label}</span>
                          </li>
                        ) : null,
                      )}
                    </ul>
                  </div>
                ) : (
                  <div className="flex items-center gap-3 rounded-[22px] bg-success/15 p-4">
                    <span className="grid size-10 shrink-0 place-items-center rounded-full bg-success text-on-primary">
                      <Icon name="check" size={22} />
                    </span>
                    <div className="min-w-0">
                      <p className="text-title text-success">{t.t("aiShotPassed")}</p>
                      <p className="text-label-sm text-white/70">
                        {findings.length}/{findings.length} {t.t("aiPointsPassed")}
                      </p>
                    </div>
                  </div>
                )}

                <ul className="mt-3 space-y-1">
                  {findings.map((f, i) =>
                    f.passed === false ? null : (
                      <li key={f.pointId} className="text-label-sm flex items-center gap-2 text-white/80">
                        {ownPhoto ? (
                          <Icon name="check_circle" size={15} filled className="shrink-0 text-success" />
                        ) : (
                          <span className="grid size-4 shrink-0 place-items-center rounded-full bg-success text-[10px] font-bold text-on-primary">
                            {i + 1}
                          </span>
                        )}
                        <span className="min-w-0 flex-1 truncate">{f.label}</span>
                        <span className="tabular-nums text-white/45">{f.confidence.toFixed(1)}%</span>
                      </li>
                    ),
                  )}
                </ul>

                {failed.length > 0 ? (
                  <button
                    onClick={retake}
                    className="mt-5 flex w-full items-center justify-center gap-2 rounded-full bg-error py-3.5 text-label font-semibold text-on-primary shadow-soft active:scale-[0.98]"
                  >
                    <Icon name="photo_camera" size={18} filled />
                    {t.t("aiRetake")}
                  </button>
                ) : (
                  <button
                    onClick={acceptShot}
                    className="mt-5 flex w-full items-center justify-center gap-2 rounded-full bg-primary py-3.5 text-label font-semibold text-on-primary shadow-soft active:scale-[0.98]"
                  >
                    {shotIndex < SHOTS.length - 1 ? (
                      <>
                        {t.t("aiNextPhoto")} · {t.t(SHOTS[shotIndex + 1]!.nameKey)}
                        <Icon name="arrow_forward" size={18} className="rtl-flip" />
                      </>
                    ) : (
                      <>
                        <Icon name="verified" size={18} filled />
                        {t.t("aiFinish")}
                      </>
                    )}
                  </button>
                )}
              </div>
            )}
          </>
        )}

        {/* Final report */}
        {phase === "result" && (
          <div className="flex-1 animate-ai-pop px-4 pb-8">
            <div className="flex items-center gap-4 rounded-[22px] bg-white/[0.07] p-4">
              <ScoreRing score={score} />
              <div className="min-w-0">
                <p className="text-title-lg inline-flex items-center gap-1.5 text-success">
                  <Icon name="verified" size={20} filled />
                  {t.t("aiRoomReady")}
                </p>
                <p className="text-label mt-0.5 text-white/80">
                  {SHOTS.length}/{SHOTS.length} {t.t("aiPhotosPassed")}
                </p>
                <p className="text-label-sm mt-1 text-white/55">
                  {t.t("aiInspectedBy")} {AI_INSPECTOR}
                  {inspectedAt && ` · ${inspectedAt}`}
                </p>
              </div>
            </div>

            <ul className="mt-4 grid grid-cols-2 gap-2">
              {SHOTS.map((s) => {
                const res = passed.find((p) => p.shot === s.id);
                const photo = ownPhotos[s.id] ?? shotPhoto(room, s.id);
                const redone = redoByShot[s.id] ?? 0;
                return (
                  <li key={s.id} className="overflow-hidden rounded-2xl bg-white/[0.06]">
                    <div className="relative aspect-[3/2] bg-black">
                      {photo && <img src={photo} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover" />}
                      <span className="absolute right-1.5 top-1.5 grid size-6 place-items-center rounded-full bg-success text-on-primary shadow-soft">
                        <Icon name="check" size={15} />
                      </span>
                    </div>
                    <div className="px-2.5 py-2">
                      <p className="text-label truncate font-medium">{t.t(s.nameKey)}</p>
                      <p className="text-label-sm truncate text-white/55">
                        {res?.findings.length ?? 0} {t.t("aiPointsPassed")}
                      </p>
                      <p className={cn("text-label-sm truncate", redone ? "text-warning" : "text-success")}>
                        {redone ? `${redone} ${t.t("aiRedone")}` : t.t("aiNoRedo")}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ul>

            <p className="text-label-sm mt-4 flex items-center gap-1.5 text-white/60">
              <Icon name="checklist" size={15} className="text-primary" />
              {t.t("aiChecklistFilled")}
            </p>

            <button
              onClick={() => {
                toast.success(`Room ${room.number} · ${t.t("aiReadyToast")}`);
                // Done: back to the Rooms list to pick the next room.
                navigate({ to: "/housekeeper", replace: true });
              }}
              className="mt-5 w-full rounded-full bg-primary py-3.5 text-label font-semibold text-on-primary shadow-soft active:scale-[0.98]"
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

const boxTone = {
  scan: { box: "border-white/80 bg-white/10 border-dashed", tag: "bg-white text-on-surface", icon: "center_focus_weak" },
  pass: { box: "border-success bg-success/10", tag: "bg-success text-on-primary", icon: "check" },
  fail: { box: "border-error bg-error/25 animate-pulse", tag: "bg-error text-on-primary", icon: "priority_high" },
} as const;

function FindingBox({ finding, n, tone }: { finding: AiFinding; n: number; tone: keyof typeof boxTone }) {
  const b = finding.box!;
  const s = boxTone[tone];
  return (
    <div
      className={cn(
        "pointer-events-none absolute animate-ai-pop rounded-md border-2 shadow-[0_0_0_1px_rgba(0,0,0,0.25)] transition-colors",
        s.box,
        tone === "fail" && "z-10",
      )}
      style={{ left: `${b.x}%`, top: `${b.y}%`, width: `${b.w}%`, height: `${b.h}%` }}
    >
      <span
        className={cn(
          "absolute -left-0.5 -top-0.5 inline-flex items-center gap-0.5 rounded-br-md rounded-tl-md px-1 text-[10px] font-bold leading-4",
          s.tag,
        )}
      >
        <Icon name={s.icon} size={10} />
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
