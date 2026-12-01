import { useState } from "react";
import { Icon } from "@/components/Icon";
import { cn } from "@/lib/utils";
import logo from "@/assets/marsa-dhahab-logo.png.asset.json";
import { SplashScreen } from "./SplashScreen";
import { START_PIN, checkPin, ownPin, resetToStartPin, setOwnPin } from "@/lib/staff-pins";

export interface PinLoginProfile {
  id: string;
  name: string;
  initials: string;
  shift: string;
}

export type PinLabels = {
  signIn: string;
  enterPin: string;
  switchUser: string;
  firstPinHint: string;
  wrongPin: string;
  choosePin: string;
  choosePinHint: string;
  confirmPin: string;
  pinMismatch: string;
  samePin: string;
  forgotPin: string;
  resetPinTitle: string;
  resetPinBody: string;
  resetPin: string;
  cancel: string;
};

const EN: PinLabels = {
  signIn: "Who's signing in?",
  enterPin: "Enter your PIN",
  switchUser: "Switch user",
  firstPinHint: "First time? Use the starting PIN your manager gave you (demo: 0000)",
  wrongPin: "Wrong PIN. Try again.",
  choosePin: "Choose your own PIN",
  choosePinHint: "4 digits only you know. You'll use it every shift.",
  confirmPin: "Enter it again",
  pinMismatch: "The two PINs didn't match. Choose again.",
  samePin: "Pick a PIN that isn't the starting one",
  forgotPin: "Forgot PIN?",
  resetPinTitle: "Reset your PIN?",
  resetPinBody: "Your manager is told, and you choose a new PIN right away.",
  resetPin: "Reset PIN",
  cancel: "Cancel",
};

type Stage = "enter" | "new" | "confirm";

/**
 * Job → face → PIN, the standard shared-device staff login pattern (retail
 * POS, hotel staff apps): fast tap-through on a shared phone, no email or
 * password. A new person signs in with the simple starting PIN the manager
 * gave them (same rule as the Riwaq dashboard, owner 2026-12-01) and then
 * chooses their own; "Forgot PIN?" puts them back to choosing a new one.
 * PINs live on this device only (demo, no backend). Auto-submits on the
 * 4th digit.
 */
export function PinLogin({
  roster,
  onComplete,
  labels: given,
}: {
  roster: PinLoginProfile[];
  onComplete: (id: string) => void;
  labels?: Partial<PinLabels>;
}) {
  const L = { ...EN, ...given };
  const [selected, setSelected] = useState<PinLoginProfile | null>(null);
  const [stage, setStage] = useState<Stage>("enter");
  const [first, setFirst] = useState("");
  const [pin, setPin] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [askReset, setAskReset] = useState(false);
  const [splash, setSplash] = useState(true);

  function pick(p: PinLoginProfile | null) {
    setSelected(p);
    setStage("enter");
    setPin("");
    setFirst("");
    setError(null);
    setSuccess(false);
    setAskReset(false);
  }

  function finish(id: string) {
    setSuccess(true);
    setTimeout(() => onComplete(id), 500);
  }

  function full(next: string) {
    if (!selected) return;
    if (stage === "enter") {
      const r = checkPin(selected.id, next);
      if (r === "wrong") return fail(L.wrongPin);
      if (r === "ok") return finish(selected.id);
      setStage("new");
      setPin("");
      return;
    }
    if (stage === "new") {
      if (next === START_PIN) return fail(L.samePin);
      setFirst(next);
      setStage("confirm");
      setPin("");
      return;
    }
    if (next !== first) {
      setStage("new");
      setFirst("");
      return fail(L.pinMismatch);
    }
    setOwnPin(selected.id, next);
    finish(selected.id);
  }

  function fail(msg: string) {
    navigator.vibrate?.(80);
    setError(msg);
    setTimeout(() => setPin(""), 350);
  }

  if (splash) return <SplashScreen onDone={() => setSplash(false)} />;

  const prompt = stage === "enter" ? L.enterPin : stage === "new" ? L.choosePin : L.confirmPin;
  const firstTime = selected ? !ownPin(selected.id) : false;
  const hint = error ?? (stage === "new" ? L.choosePinHint : stage === "enter" && firstTime ? L.firstPinHint : null);

  return (
    <div className="flex flex-1 flex-col bg-gradient-to-b from-tertiary-container/60 via-surface to-surface px-6 pb-8 pt-8">
      <div className="flex flex-col items-center">
        <div className="animate-md-rise">
          <img
            src={logo.url}
            alt="Marsa Dhahab Hotel"
            className={cn("animate-md-bob w-auto object-contain", selected ? "h-20" : "h-36")}
          />
        </div>
      </div>

      {!selected ? (
        <>
          <p className="mt-8 text-center text-title text-on-surface font-semibold">{L.signIn}</p>
          <div className="mt-6 flex flex-wrap justify-center gap-x-3 gap-y-5 overflow-y-auto pb-2">
            {roster.map((s) => (
              <button
                key={s.id}
                onClick={() => pick(s)}
                className="group flex w-[calc((100%-1.5rem)/3)] flex-col items-center gap-1.5 transition-transform active:scale-95"
              >
                <Avatar p={s} className="size-[72px]" />
                <span className="w-full truncate text-center text-label font-semibold text-on-surface">{s.name.split(" ")[0]}</span>
                <span className="-mt-1 text-label-sm text-on-surface-variant">{s.shift} shift</span>
              </button>
            ))}
          </div>
        </>
      ) : askReset ? (
        <div className="flex flex-1 flex-col items-center text-center">
          <Avatar p={selected} className="mt-2 size-20" />
          <span className="mt-6 grid size-14 place-items-center rounded-full bg-primary-container text-primary">
            <Icon name="lock_reset" size={28} />
          </span>
          <p className="mt-4 text-title font-semibold text-on-surface">{L.resetPinTitle}</p>
          <p className="text-body mt-2 max-w-[18rem] text-on-surface-variant">{L.resetPinBody}</p>
          <div className="mt-auto flex w-full flex-col gap-2.5 pt-6">
            <button
              onClick={() => {
                resetToStartPin(selected.id);
                setAskReset(false);
                setStage("new");
                setPin("");
                setError(null);
              }}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-primary text-label font-semibold text-on-primary active:scale-[0.98]"
            >
              <Icon name="lock_reset" size={18} />
              {L.resetPin}
            </button>
            <button
              onClick={() => setAskReset(false)}
              className="h-12 w-full rounded-full text-label font-semibold text-on-surface-variant active:bg-surface-container"
            >
              {L.cancel}
            </button>
          </div>
        </div>
      ) : (
        <div className="flex flex-1 flex-col items-center">
          <button
            onClick={() => pick(null)}
            className="self-start -mt-1 mb-3 flex items-center gap-1 text-label text-on-surface-variant"
          >
            <Icon name="chevron_left" size={18} />
            {L.switchUser}
          </button>

          <Avatar p={selected} className="size-16" />
          <p className="mt-2 text-title font-semibold text-on-surface">{selected.name}</p>
          <p className="mt-1 text-label font-semibold text-on-surface">{prompt}</p>
          <p
            className={cn("mt-1 min-h-[2.5em] max-w-[17rem] text-center text-label-sm", error ? "text-error" : "text-on-surface-variant")}
            aria-live="polite"
          >
            {hint}
          </p>

          <PinPad
            value={pin}
            onChange={(v) => {
              setError(null);
              setPin(v);
            }}
            onFull={full}
            success={success}
            error={!!error}
          />

          {stage === "enter" && !firstTime && !success ? (
            <button onClick={() => setAskReset(true)} className="mt-4 text-label font-semibold text-primary">
              {L.forgotPin}
            </button>
          ) : null}
        </div>
      )}
    </div>
  );
}

/** Four dots and a phone-style keypad; calls `onFull` on the 4th digit. Shared by sign-in and Change PIN. */
export function PinPad({
  value,
  onChange,
  onFull,
  success = false,
  error = false,
}: {
  value: string;
  onChange: (v: string) => void;
  onFull: (v: string) => void;
  success?: boolean;
  error?: boolean;
}) {
  function press(digit: string) {
    if (value.length >= 4 || success) return;
    const next = value + digit;
    onChange(next);
    if (next.length === 4) onFull(next);
  }
  return (
    <>
      <div className={cn("mt-4 flex gap-4", error && "pin-shake")}>
        {[0, 1, 2, 3].map((i) => (
          <span
            key={i}
            className={cn(
              "size-3.5 rounded-full border-2 transition-all",
              success
                ? "border-success bg-success"
                : error
                  ? "border-error bg-error"
                  : i < value.length
                    ? "border-primary bg-primary"
                    : "border-outline-variant bg-transparent",
            )}
          />
        ))}
      </div>

      {success ? (
        <span className="mt-10 grid size-14 place-items-center rounded-full bg-success/20 text-success">
          <Icon name="check" size={28} />
        </span>
      ) : (
        <div className="mt-6 grid grid-cols-3 gap-4" dir="ltr">
          {["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", "back"].map((k, i) =>
            k === "" ? (
              <span key={i} />
            ) : (
              <button
                key={i}
                aria-label={k === "back" ? "Delete" : k}
                onClick={() => (k === "back" ? onChange(value.slice(0, -1)) : press(k))}
                className="grid size-16 place-items-center rounded-full bg-surface-container-lowest text-title-lg font-semibold text-on-surface shadow-sm active:bg-surface-container"
              >
                {k === "back" ? <Icon name="backspace" size={22} /> : k}
              </button>
            ),
          )}
        </div>
      )}
    </>
  );
}

function Avatar({ p, className }: { p: PinLoginProfile; className?: string }) {
  const [failed, setFailed] = useState(false);
  return (
    <span
      className={cn(
        "grid shrink-0 place-items-center overflow-hidden rounded-full bg-tertiary-container text-title font-semibold text-tertiary ring-2 ring-surface-container-lowest shadow-md",
        className,
      )}
    >
      {failed ? (
        p.initials
      ) : (
        <img
          src={photoFor(p)}
          alt={p.name}
          loading="lazy"
          onError={() => setFailed(true)}
          className="size-full object-cover"
        />
      )}
    </span>
  );
}

/** Placeholder portrait matched to the person's gender by first name. Swap
 * for real staff photos when wiring real data. */
const MALE_FIRST_NAMES = new Set(["khalid", "ahmed", "omar", "ali", "raj", "jose", "mohammed"]);
function photoFor(p: PinLoginProfile) {
  const first = (p.name.split(" ")[0] ?? "").toLowerCase();
  const set = MALE_FIRST_NAMES.has(first) ? "men" : "women";
  let h = 0;
  for (const c of p.id) h = (h * 31 + c.charCodeAt(0)) % 90;
  return `https://randomuser.me/api/portraits/${set}/${h + 1}.jpg`;
}
