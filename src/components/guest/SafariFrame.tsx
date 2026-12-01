import type { ReactNode } from "react";
import { MobileFrame } from "@/components/MobileFrame";
import { Icon } from "@/components/Icon";

/**
 * The guest's own phone: an iPhone with the room page open in Safari, the way
 * a guest sees it after scanning the QR card in the room (no app to install).
 * Safari's address bar and toolbar sit at the bottom, as on iOS.
 */
export function SafariFrame({
  children,
  host = "marsadhahab.com",
  screenKey,
  motion = "",
}: {
  children: ReactNode;
  host?: string;
  /** Changes when the page shows another of its screens, so the motion replays. */
  screenKey?: string;
  motion?: string;
}) {
  return (
    <MobileFrame>
      <div className="flex min-h-0 flex-1 flex-col bg-white">
        <div key={screenKey} className={`ios-screen relative min-h-0 flex-1 overflow-y-auto ${motion}`}>
          {children}
        </div>
        <div className="shrink-0 border-t border-black/5 bg-[#f6f6f7]/95 px-3 pb-7 pt-2 backdrop-blur">
          <div className="flex items-center gap-2">
            <span className="grid size-9 place-items-center rounded-full bg-white text-[#1c1c1e] shadow-[0_1px_3px_rgba(0,0,0,0.12)]">
              <Icon name="chevron_left" size={22} />
            </span>
            <div className="flex h-10 min-w-0 flex-1 items-center gap-2 rounded-full bg-white px-3 shadow-[0_1px_3px_rgba(0,0,0,0.12)]">
              <span className="text-[13px] font-semibold text-[#1c1c1e]">
                a<span className="text-[16px]">A</span>
              </span>
              <span className="flex min-w-0 flex-1 items-center justify-center gap-1 text-[14px] text-[#1c1c1e]">
                <Icon name="lock" size={12} filled className="text-[#8e8e93]" />
                <span className="truncate">{host}</span>
              </span>
              <Icon name="refresh" size={17} className="text-[#1c1c1e]" />
            </div>
            <span className="grid size-9 place-items-center rounded-full bg-white text-[#1c1c1e] shadow-[0_1px_3px_rgba(0,0,0,0.12)]">
              <Icon name="more_horiz" size={20} />
            </span>
          </div>
        </div>
      </div>
    </MobileFrame>
  );
}
