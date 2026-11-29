import { useEffect, useState } from "react";
import type { Room } from "@/lib/hotel-types";
import { useHotel, useNow } from "@/lib/hotel-store";
import { usePhoneOverlay } from "@/components/MobileFrame";
import { Icon } from "@/components/Icon";
import { useHkT, mmss, timeAgo, type HkDictKey } from "@/lib/housekeeper-i18n";
import { guestJustLeft, isGuestInside, isLocked } from "@/lib/ai-priority";
import { cn } from "@/lib/utils";

/** Sensor banners on the room screen: guest inside / just left / guest asked. */
export function PresenceBanners({ room }: { room: Room }) {
  const t = useHkT();
  const now = useNow(30_000);
  if (room.status !== "dirty") return null;
  const mins = room.presence ? Math.max(1, Math.round((now - room.presence.since) / 60_000)) : 0;
  return (
    <div className="mt-3 space-y-2">
      {room.guestAsk && (
        <div className="flex items-center gap-2.5 hk-card bg-primary/10 px-3.5 py-3 text-primary">
          <Icon name="qr_code_2" size={20} />
          <div className="min-w-0 flex-1">
            <p className="text-label font-semibold">{t.t(`guestAsk_${room.guestAsk.kind}` as HkDictKey)}</p>
            <p className="text-label-sm text-on-surface-variant">
              {t.t("viaRoomQr")} · {timeAgo(new Date(room.guestAsk.at).toTimeString().slice(0, 5), t)}
            </p>
          </div>
        </div>
      )}
      {isGuestInside(room) && (
        <div className="flex items-center gap-2.5 hk-card bg-on-surface px-3.5 py-3 text-surface">
          <Icon name="front_hand" size={20} filled />
          <div className="min-w-0 flex-1">
            <p className="text-label font-semibold">{t.t("guestInside")}</p>
            <p className="text-label-sm text-surface/70">
              {t.t("presenceSensor")} · {mins}
              {t.t("minAgo")}
            </p>
          </div>
        </div>
      )}
      {guestJustLeft(room, now) && (
        <div className="flex items-center gap-2.5 hk-card bg-success/10 px-3.5 py-3 text-success">
          <Icon name="directions_walk" size={20} />
          <div className="min-w-0 flex-1">
            <p className="text-label font-semibold">{t.t("guestJustLeft")}</p>
            <p className="text-label-sm text-on-surface-variant">
              {t.t("presenceSensor")} · {mins}
              {t.t("minAgo")}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

/** "Guest likes" ribbon for returning guests. */
export function GuestLikes({ room }: { room: Room }) {
  const t = useHkT();
  if (!room.guestPrefs) return null;
  const p = room.guestPrefs;
  return (
    <div className="mt-3 hk-card border border-primary/25 bg-primary-container/60 p-3.5">
      <p className="text-label-sm flex items-center gap-1.5 font-semibold uppercase text-primary">
        <Icon name="favorite" size={14} filled />
        {t.t("guestLikes")}
        <span className="font-normal normal-case text-on-surface-variant">
          · {p.guest} · {p.stays} {t.t("staysWord")}
        </span>
      </p>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {p.likes.map((l) => (
          <span key={l} className="text-label-sm rounded-full bg-surface-container-lowest px-2.5 py-1 font-medium text-on-surface">
            {l}
          </span>
        ))}
      </div>
    </div>
  );
}

/** Minibar sensor ribbon on the checklist: exactly what to restock. */
export function MinibarRibbon({ room, restocked }: { room: Room; restocked: boolean }) {
  const t = useHkT();
  if (!room.minibarUsed?.length) return null;
  return (
    <div
      className={cn(
        "mt-4 flex items-start gap-2.5 hk-card border px-3.5 py-3",
        restocked ? "border-success/30 bg-success/5" : "border-info/30 bg-info/5",
      )}
    >
      <Icon name={restocked ? "check_circle" : "sensors"} size={20} filled={restocked} className={restocked ? "text-success" : "text-info"} />
      <div className="min-w-0 flex-1">
        <p className="text-label-sm font-semibold uppercase text-on-surface-subtle">
          {restocked ? t.t("restocked") : t.t("minibarRestock")}
        </p>
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          {room.minibarUsed.map((m) => (
            <span
              key={m.item}
              className={cn(
                "text-label-sm rounded-full px-2.5 py-1 font-semibold",
                restocked ? "bg-success/10 text-success line-through" : "bg-surface-container-lowest text-on-surface",
              )}
            >
              {m.qty} × {m.item}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

/** Live band timer while tapped in. */
export function BandTimer({ room }: { room: Room }) {
  const { smart } = useHotel();
  const t = useHkT();
  const now = useNow();
  const tap = smart.taps[room.id];
  if (!tap) return null;
  return (
    <span className="text-label-sm inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-1 font-semibold tabular-nums text-primary">
      <Icon name="contactless" size={13} filled />
      {t.t("bandTimer")} {mmss(now - tap.at)}
    </span>
  );
}

/** Replaces "Start Cleaning": tap the wristband on the door reader. Locked
 * while the guest is inside or DND is on. */
export function TapBandButton({ room }: { room: Room }) {
  const { currentStaffId, smart, startCleaning } = useHotel();
  const overlay = usePhoneOverlay();
  const t = useHkT();
  const locked = isLocked(room);
  const paired = smart.band?.staffId === currentStaffId;

  if (locked) {
    return (
      <button
        aria-disabled
        className="mt-4 flex w-full cursor-not-allowed items-center justify-center gap-2 hk-card bg-surface-container py-3.5 text-label font-semibold text-on-surface-variant"
      >
        <Icon name="lock" size={18} filled />
        {room.flags.includes("dnd") ? t.t("lockedDnd") : t.t("lockedGuestInside")}
      </button>
    );
  }
  return (
    <button
      onClick={() => {
        if (!paired) {
          startCleaning(room.id, currentStaffId ?? "");
          return;
        }
        overlay.open(<TapInOverlay room={room} />);
      }}
      className="mt-4 flex w-full items-center justify-center gap-2 hk-card bg-primary py-3.5 text-label font-semibold text-on-primary shadow-soft active:scale-[0.98]"
    >
      <Icon name="contactless" size={20} filled />
      {paired ? t.t("tapBand") : t.t("startCleaning")}
    </button>
  );
}

function TapInOverlay({ room }: { room: Room }) {
  const { tapIn, currentStaffId, smart } = useHotel();
  const overlay = usePhoneOverlay();
  const t = useHkT();
  const [phase, setPhase] = useState<"reading" | "done">("reading");

  useEffect(() => {
    const a = window.setTimeout(() => {
      setPhase("done");
      navigator.vibrate?.(35);
      tapIn(room.id, currentStaffId ?? "");
    }, 1300);
    const b = window.setTimeout(() => overlay.close(), 2600);
    return () => {
      clearTimeout(a);
      clearTimeout(b);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="flex h-full flex-col items-center justify-center bg-on-surface/95 px-8 text-center text-surface">
      <div className="relative grid size-52 place-items-center">
        {phase === "reading" &&
          [0, 1, 2].map((i) => (
            <span
              key={i}
              className="absolute inset-0 rounded-full border-2 border-primary/60 animate-ping"
              style={{ animationDelay: `${i * 0.35}s`, animationDuration: "1.4s" }}
            />
          ))}
        <span
          className={cn(
            "relative grid size-32 place-items-center rounded-full transition-colors duration-300",
            phase === "done" ? "bg-success text-on-primary" : "bg-primary text-on-primary",
          )}
        >
          <Icon name={phase === "done" ? "check" : "contactless"} size={60} filled />
        </span>
      </div>
      <p className="mt-8 text-[28px] font-semibold tracking-tight">
        {phase === "done" ? `${t.t("tappedIn")} · ${t.t("room")} ${room.number}` : t.t("holdBand")}
      </p>
      <p className="text-label mt-2 text-surface/70">
        {phase === "done" ? t.t("tappedInHint") : `${t.t("band")} ${smart.band?.bandId ?? ""}`}
      </p>
    </div>
  );
}
