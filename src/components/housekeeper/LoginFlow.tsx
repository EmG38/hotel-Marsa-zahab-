import { useEffect, useRef, useState } from "react";
import { useHotel } from "@/lib/hotel-store";
import { useHkT } from "@/lib/housekeeper-i18n";
import { PinLogin } from "@/components/mobile/PinLogin";
import { Progress } from "@/components/ui/progress";
import { Icon } from "@/components/Icon";
import { BandVideo } from "@/components/housekeeper/BandVideo";
import { cn } from "@/lib/utils";

/** Housekeeper-specific wrapper around the shared PinLogin: supplies the
 * attendant roster and the EN/HI translated copy, then pairs one of the
 * shared, unnamed wristbands from the staff-entrance dock to this person
 * for the shift. */
export function LoginFlow() {
  const { staff, setCurrentStaffId } = useHotel();
  const t = useHkT();
  const [pending, setPending] = useState<string | null>(null);

  if (pending) return <BandPairing staffId={pending} onDone={() => setCurrentStaffId(pending)} />;

  return (
    <PinLogin
      roster={staff}
      onComplete={setPending}
      labels={{
        signIn: t.t("signIn"),
        enterPin: t.t("enterPin"),
        switchUser: t.t("switchUser"),
        firstPinHint: t.t("firstPinHint"),
        wrongPin: t.t("wrongPin"),
        choosePin: t.t("choosePin"),
        choosePinHint: t.t("choosePinHint"),
        confirmPin: t.t("confirmPin"),
        pinMismatch: t.t("pinMismatch"),
        samePin: t.t("samePin"),
        forgotPin: t.t("forgotPin"),
        resetPinTitle: t.t("resetPinTitle"),
        resetPinBody: t.t("resetPinBody"),
        resetPin: t.t("resetPin"),
        cancel: t.t("cancel"),
      }}
    />
  );
}

function BandPairing({ staffId, onDone }: { staffId: string; onDone: () => void }) {
  const { pairBand, staffById } = useHotel();
  const t = useHkT();
  const me = staffById(staffId);
  const [phase, setPhase] = useState<"wait" | "pairing" | "paired">("wait");
  const [progress, setProgress] = useState(0);
  const [bandId, setBandId] = useState("");
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;

  // The band "touches" the phone a moment after the screen appears.
  useEffect(() => {
    if (phase !== "wait") return;
    const id = window.setTimeout(() => setPhase("pairing"), 1800);
    return () => clearTimeout(id);
  }, [phase]);

  // Pairing fills 0 → 100 % with an ease-out curve, like a real handshake.
  useEffect(() => {
    if (phase !== "pairing") return;
    const DURATION = 2400;
    const start = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const x = Math.min(1, (now - start) / DURATION);
      setProgress(Math.round((1 - Math.pow(1 - x, 3)) * 100));
      if (x < 1) {
        raf = requestAnimationFrame(tick);
      } else {
        setBandId(pairBand(staffId));
        setPhase("paired");
        navigator.vibrate?.(40);
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [phase, pairBand, staffId]);

  // At 100 % the shift opens on its own: no Continue tap.
  useEffect(() => {
    if (phase !== "paired") return;
    const id = window.setTimeout(() => onDoneRef.current(), 1200);
    return () => clearTimeout(id);
  }, [phase]);

  const status =
    phase === "wait" ? t.t("holdBandHere") : phase === "pairing" ? t.t("pairing") : t.t("openingShift");

  return (
    <div className="flex flex-1 flex-col items-center bg-gradient-to-b from-tertiary-container/60 via-surface to-surface px-8 pb-8 pt-8 text-center">
      <p className="text-label-sm uppercase tracking-wide text-on-surface-subtle">{me?.name}</p>
      <h1 className="mt-2 text-[26px] font-semibold tracking-tight text-on-surface">
        {phase === "paired" ? `${t.t("band")} ${bandId}` : t.t("pairBandTitle")}
      </h1>
      <p className="text-body mt-2 max-w-[18rem] text-on-surface-variant">
        {phase === "paired" ? t.t("bandPaired") : t.t("pairBandBody")}
      </p>

      <div className="my-4 flex min-h-0 w-full flex-1 items-center justify-center">
        <BandVideo className="aspect-[2/3] h-full max-h-[28rem] max-w-full" pairing={phase === "pairing"} />
      </div>

      <div className="w-full hk-card bg-surface-container-lowest p-4 text-left shadow-soft" aria-live="polite">
        <div className="flex items-center gap-2">
          <span
            className={cn(
              "grid size-8 shrink-0 place-items-center rounded-full transition-colors duration-300",
              phase === "paired" ? "bg-success text-on-primary" : "bg-primary-container text-primary",
            )}
          >
            <Icon name={phase === "paired" ? "check" : "contactless"} size={18} filled={phase !== "paired"} />
          </span>
          <span className="text-label min-w-0 flex-1 truncate font-semibold text-on-surface">{status}</span>
          <span
            className={cn(
              "text-title font-semibold tabular-nums",
              phase === "paired" ? "text-success" : "text-on-surface",
            )}
          >
            {progress}%
          </span>
        </div>
        <Progress
          value={progress}
          aria-label={t.t("pairing")}
          className={cn(
            "hk-progress mt-4 h-2 bg-surface-container",
            phase === "pairing" && "hk-progress-live",
            phase === "paired" && "[&>div]:bg-success",
          )}
        />
      </div>
    </div>
  );
}
