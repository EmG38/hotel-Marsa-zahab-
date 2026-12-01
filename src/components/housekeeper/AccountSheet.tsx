import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { useHotel, useNow } from "@/lib/hotel-store";
import { useHkT, mmss } from "@/lib/housekeeper-i18n";
import { usePhoneOverlay } from "@/components/MobileFrame";
import { Avatar } from "@/components/ui-kit";
import { Icon } from "@/components/Icon";
import { roomPlace } from "@/lib/smart-engine";
import { PinPad } from "@/components/mobile/PinLogin";
import { START_PIN, checkPin, setOwnPin } from "@/lib/staff-pins";

const HOLD_MS = 3000;

/** Opened from the avatar on Home: the paired wristband, the hidden
 * hold-to-trigger SOS, and sign off (which returns the band to the dock). */
export function AccountSheet() {
  const { currentStaffId, staffById, smart, setCurrentStaffId, raiseSos } = useHotel();
  const overlay = usePhoneOverlay();
  const t = useHkT();
  const me = staffById(currentStaffId);
  const [progress, setProgress] = useState(0);
  const start = useRef<number | null>(null);
  const raf = useRef<number | null>(null);

  const sosActive = smart.sos?.status === "active" && smart.sos.staffId === currentStaffId;

  useEffect(() => () => {
    if (raf.current) cancelAnimationFrame(raf.current);
  }, []);

  function tick() {
    if (start.current === null) return;
    const p = Math.min(1, (Date.now() - start.current) / HOLD_MS);
    setProgress(p);
    if (p >= 1) {
      start.current = null;
      navigator.vibrate?.([60, 40, 60]);
      if (currentStaffId) raiseSos(currentStaffId);
      return;
    }
    raf.current = requestAnimationFrame(tick);
  }
  function down() {
    start.current = Date.now();
    raf.current = requestAnimationFrame(tick);
  }
  function up() {
    if (start.current !== null) {
      start.current = null;
      setProgress(0);
    }
  }

  if (!me) return null;
  if (sosActive) return <SosConfirm />;

  const band = smart.band?.staffId === me.id ? smart.band : null;
  const R = 46;
  const C = 2 * Math.PI * R;

  return (
    <div className="flex h-full flex-col justify-end bg-black/40" onClick={overlay.close}>
      <div
        className="rounded-t-[32px] bg-surface p-5 pb-9 shadow-soft"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-outline-variant" />
        <div className="flex items-center gap-3">
          <Avatar staff={me} size={52} />
          <div className="min-w-0 flex-1">
            <p className="text-lg font-semibold text-on-surface">{me.name}</p>
            <p className="text-label-sm text-on-surface-subtle">{me.shift} shift</p>
          </div>
          {band && (
            <span className="text-label-sm inline-flex items-center gap-1 rounded-full bg-primary/10 px-3 py-1.5 font-semibold text-primary">
              <Icon name="contactless" size={14} filled />
              {t.t("band")} {band.bandId}
            </span>
          )}
        </div>

        <p className="text-label-sm mt-6 uppercase text-on-surface-subtle">{t.t("safety")}</p>
        <div className="mt-2 flex items-center gap-4 hk-card border border-error/25 bg-error/5 p-4">
          <button
            onPointerDown={down}
            onPointerUp={up}
            onPointerLeave={up}
            onContextMenu={(e) => e.preventDefault()}
            aria-label={t.t("sosHold")}
            className="relative grid size-[104px] shrink-0 touch-none select-none place-items-center"
          >
            <svg viewBox="0 0 104 104" className="absolute inset-0 -rotate-90">
              <circle cx="52" cy="52" r={R} fill="none" stroke="currentColor" strokeWidth="6" className="text-error/15" />
              <circle
                cx="52"
                cy="52"
                r={R}
                fill="none"
                stroke="currentColor"
                strokeWidth="6"
                strokeLinecap="round"
                strokeDasharray={C}
                strokeDashoffset={C * (1 - progress)}
                className="text-error"
              />
            </svg>
            <span
              className="grid size-[78px] place-items-center rounded-full bg-error text-lg font-bold tracking-wide text-on-primary shadow-soft transition-transform"
              style={{ transform: `scale(${1 - progress * 0.08})` }}
            >
              SOS
            </span>
          </button>
          <div>
            <p className="text-label font-semibold text-error">{t.t("sosHold")}</p>
            <p className="text-label-sm mt-1 text-on-surface-variant">{t.t("sosHint")}</p>
          </div>
        </div>

        <button
          onClick={() => overlay.open(<ChangePinSheet />)}
          className="mt-4 flex w-full items-center justify-center gap-2 hk-card border border-outline-variant bg-surface-container-lowest py-3 text-label font-semibold text-on-surface active:scale-[0.98]"
        >
          <Icon name="password" size={18} />
          {t.t("changePin")}
        </button>

        <button
          onClick={() => {
            overlay.close();
            setCurrentStaffId(null);
          }}
          className="mt-2.5 flex w-full items-center justify-center gap-2 hk-card border border-outline-variant bg-surface-container-lowest py-3 text-label font-semibold text-on-surface active:scale-[0.98]"
        >
          <Icon name="logout" size={18} />
          {band ? t.t("signOffReturnBand") : t.t("switchUser")}
        </button>
      </div>
    </div>
  );
}

function SosConfirm() {
  const { smart, roomById, markSafe } = useHotel();
  const overlay = usePhoneOverlay();
  const t = useHkT();
  const now = useNow();
  const sos = smart.sos!;
  const room = roomById(sos.roomId);

  return (
    <div className="flex h-full flex-col bg-error px-6 pb-10 pt-16 text-white">
      <div className="relative mx-auto mt-6 grid size-40 place-items-center">
        {[0, 1].map((i) => (
          <span
            key={i}
            className="absolute inset-0 rounded-full border-2 border-white/40 animate-ping"
            style={{ animationDelay: `${i * 0.7}s`, animationDuration: "2.2s" }}
          />
        ))}
        <span className="grid size-28 place-items-center rounded-full bg-white text-error">
          <Icon name="shield_person" size={56} filled />
        </span>
      </div>
      <h1 className="mt-8 text-center text-[30px] font-semibold tracking-tight">{t.t("sosSent")}</h1>
      <p className="text-body mx-auto mt-2 max-w-[19rem] text-center text-white/85">{t.t("sosSentBody")}</p>

      <div className="mt-6 rounded-2xl bg-white/15 p-4">
        <p className="text-label flex items-center gap-2 font-semibold">
          <Icon name="location_on" size={18} filled />
          {roomPlace(room)}
        </p>
        <p className="text-label-sm mt-1 text-white/80">
          {t.t("sosSentAgo")} · {mmss(now - sos.at)}
        </p>
      </div>

      <div className="mt-auto flex flex-col gap-2.5">
        <button
          onClick={() => toast.info(t.t("callingSecurity"))}
          className="flex w-full items-center justify-center gap-2 rounded-2xl bg-white py-3.5 text-label font-semibold text-error active:scale-[0.98]"
        >
          <Icon name="call" size={18} filled />
          {t.t("callSecurity")}
        </button>
        <button
          onClick={() => {
            markSafe();
            overlay.close();
          }}
          className="flex w-full items-center justify-center gap-2 rounded-2xl border border-white/50 py-3.5 text-label font-semibold text-white active:scale-[0.98]"
        >
          {t.t("imSafe")}
        </button>
      </div>
    </div>
  );
}

/** Current PIN → new PIN → same again. Saved on this device (demo). */
function ChangePinSheet() {
  const { currentStaffId } = useHotel();
  const overlay = usePhoneOverlay();
  const t = useHkT();
  const [stage, setStage] = useState<"current" | "new" | "confirm">("current");
  const [pin, setPin] = useState("");
  const [first, setFirst] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  function fail(msg: string) {
    navigator.vibrate?.(80);
    setError(msg);
    setTimeout(() => setPin(""), 350);
  }
  function full(next: string) {
    if (!currentStaffId) return;
    if (stage === "current") {
      if (checkPin(currentStaffId, next) === "wrong") return fail(t.t("wrongPin"));
      setStage("new");
      setPin("");
      return;
    }
    if (stage === "new") {
      if (next === START_PIN) return fail(t.t("samePin"));
      setFirst(next);
      setStage("confirm");
      setPin("");
      return;
    }
    if (next !== first) {
      setStage("new");
      return fail(t.t("pinMismatch"));
    }
    setOwnPin(currentStaffId, next);
    setDone(true);
    toast.success(t.t("pinSaved"));
    setTimeout(overlay.close, 700);
  }

  const prompt = stage === "current" ? t.t("currentPin") : stage === "new" ? t.t("choosePin") : t.t("confirmPin");
  return (
    <div className="flex h-full flex-col justify-end bg-black/40" onClick={overlay.close}>
      <div className="flex flex-col items-center rounded-t-[32px] bg-surface p-5 pb-9 shadow-soft" onClick={(e) => e.stopPropagation()}>
        <div className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-outline-variant" />
        <p className="text-lg font-semibold text-on-surface">{t.t("changePin")}</p>
        <p className="text-label mt-1 font-semibold text-on-surface">{prompt}</p>
        <p className={`text-label-sm mt-1 min-h-[1.5em] text-center ${error ? "text-error" : "text-on-surface-variant"}`} aria-live="polite">
          {error ?? (stage === "new" ? t.t("choosePinHint") : "")}
        </p>
        <PinPad
          value={pin}
          onChange={(v) => {
            setError(null);
            setPin(v);
          }}
          onFull={full}
          success={done}
          error={!!error}
        />
      </div>
    </div>
  );
}
