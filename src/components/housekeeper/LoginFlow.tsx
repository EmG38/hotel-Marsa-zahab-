import { useEffect, useState } from "react";
import { useHotel } from "@/lib/hotel-store";
import { useHkT } from "@/lib/housekeeper-i18n";
import { PinLogin } from "@/components/mobile/PinLogin";
import { Icon } from "@/components/Icon";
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
      signInLabel={t.t("signIn")}
      pinPrompt={t.t("enterPin")}
      switchUserLabel={t.t("switchUser")}
    />
  );
}

function BandPairing({ staffId, onDone }: { staffId: string; onDone: () => void }) {
  const { pairBand, staffById } = useHotel();
  const t = useHkT();
  const me = staffById(staffId);
  const [phase, setPhase] = useState<"wait" | "pairing" | "paired">("wait");
  const [bandId, setBandId] = useState("");

  // The band "touches" the phone a moment after the screen appears.
  useEffect(() => {
    if (phase !== "wait") return;
    const id = window.setTimeout(() => setPhase("pairing"), 1800);
    return () => clearTimeout(id);
  }, [phase]);
  useEffect(() => {
    if (phase !== "pairing") return;
    const id = window.setTimeout(() => {
      setBandId(pairBand(staffId));
      setPhase("paired");
      navigator.vibrate?.(40);
    }, 1400);
    return () => clearTimeout(id);
  }, [phase, pairBand, staffId]);

  return (
    <div className="flex flex-1 flex-col items-center bg-gradient-to-b from-tertiary-container/60 via-surface to-surface px-7 pb-10 pt-10 text-center">
      <p className="text-label-sm uppercase tracking-wide text-on-surface-subtle">{me?.name}</p>
      <h1 className="mt-1 text-[26px] font-semibold tracking-tight text-on-surface">
        {phase === "paired" ? `${t.t("band")} ${bandId}` : t.t("pairBandTitle")}
      </h1>
      <p className="text-body mt-2 max-w-[18rem] text-on-surface-variant">
        {phase === "paired" ? t.t("bandPaired") : t.t("pairBandBody")}
      </p>

      <div className="relative mt-12 grid size-56 place-items-center">
        {phase !== "paired" &&
          [0, 1, 2].map((i) => (
            <span
              key={i}
              className="absolute inset-10 rounded-full border-2 border-primary/40 animate-ping"
              style={{ animationDelay: `${i * 0.5}s`, animationDuration: "2s" }}
            />
          ))}
        <span
          className={cn(
            "relative grid size-36 place-items-center rounded-full shadow-soft transition-colors duration-500",
            phase === "paired" ? "bg-success text-on-primary" : "bg-surface-container-lowest text-primary",
          )}
        >
          <Icon name={phase === "paired" ? "check" : "contactless"} size={64} filled={phase !== "paired"} />
        </span>
      </div>
      <p className="text-label mt-8 font-medium text-on-surface-variant">
        {phase === "wait" ? t.t("holdBandHere") : phase === "pairing" ? t.t("pairing") : ""}
      </p>

      <div className="mt-auto w-full">
        {phase === "paired" && (
          <button
            onClick={onDone}
            className="flex w-full items-center justify-center gap-2 hk-card bg-primary py-3.5 text-label font-semibold text-on-primary shadow-soft active:scale-[0.98]"
          >
            {t.t("continueBtn")}
            <Icon name="arrow_forward" size={18} />
          </button>
        )}
      </div>
    </div>
  );
}
