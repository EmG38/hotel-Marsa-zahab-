import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { cn } from "@/lib/utils";
import { Icon } from "./Icon";
import { Toaster } from "@/components/ui/sonner";
import { useRouterState } from "@tanstack/react-router";

/* iOS-style navigation: a deeper screen pushes in from the right, going back slides
 * in from the left, a tab switch cross-fades. The frame usually stays mounted across
 * routes (same place in the tree), so the direction is worked out on every path change;
 * when a new frame mounts (another persona) the last path is remembered here. */
let lastPath: string | null = null;
function directionFor(prev: string | null, path: string) {
  if (prev === null || prev === path) return "";
  const depth = (p: string) => p.split("/").filter(Boolean).length;
  return depth(path) > depth(prev) ? "ios-push" : depth(path) < depth(prev) ? "ios-pop" : "ios-fade";
}
function useIosTransition() {
  const path = useRouterState({ select: (s) => s.location.pathname });
  const memo = useRef<{ path: string; dir: string } | null>(null);
  if (!memo.current) memo.current = { path, dir: directionFor(lastPath, path) };
  else if (memo.current.path !== path) memo.current = { path, dir: directionFor(memo.current.path, path) };
  useEffect(() => {
    lastPath = path;
  }, [path]);
  return memo.current;
}

function useClock() {
  // Starts empty and fills in after mount: a wall-clock value in the first
  // render makes the server HTML and the client's first paint disagree, which
  // React reports as a hydration mismatch and re-renders the whole tree.
  const [time, setTime] = useState<Date | null>(null);
  useEffect(() => {
    setTime(new Date());
    const id = setInterval(() => setTime(new Date()), 30_000);
    return () => clearInterval(id);
  }, []);
  return time
    ? time
        .toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })
        .replace(/\s?[AP]M/i, "")
    : "";
}

/**
 * Renders the Housekeeper persona as a real phone mockup inside the desktop
 * console, rather than a separate app — this app is "one app, three role-based
 * views" (see Figma Make Prompts.md), and real housekeepers use a phone, not
 * this console, so the console shows what their phone shows.
 *
 * The notch is a separate dark layer on top of the screen (not a cutout) and
 * the bezel gets its depth from layered shadows, not a border — the two
 * details that separate a convincing phone mockup from an obvious fake.
 */
/** Lets any screen inside the frame open a full-phone sheet (account menu,
 * confirmations) that sits above the scrolling content and stays inside the
 * bezel, instead of a browser-wide modal that swallows the phone mockup. */
type PhoneOverlayApi = { open: (node: ReactNode) => void; close: () => void };
const PhoneOverlayContext = createContext<PhoneOverlayApi | null>(null);

export function usePhoneOverlay() {
  const ctx = useContext(PhoneOverlayContext);
  if (!ctx) throw new Error("usePhoneOverlay must be used inside <MobileFrame>");
  return ctx;
}

export function MobileFrame({ children, dark = false }: { children: ReactNode; dark?: boolean }) {
  const time = useClock();
  const transition = useIosTransition();
  const [overlay, setOverlay] = useState<ReactNode>(null);
  const overlayApi = useMemo(() => ({ open: setOverlay, close: () => setOverlay(null) }), []);
  const frameRef = useRef<HTMLDivElement>(null);
  const previewRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  // Keep a full-size phone layout; resize the whole device, not its content.
  const deviceWidth = 422;
  const deviceHeight = 894;
  useEffect(() => {
    const preview = previewRef.current;
    const container = preview?.parentElement;
    if (!preview || !container) return;
    const resize = () => {
      const styles = getComputedStyle(container);
      const availableHeight = container.clientHeight
        - parseFloat(styles.paddingTop) - parseFloat(styles.paddingBottom) - 16;
      setScale(Math.max(0.01, Math.min(1, preview.clientWidth / deviceWidth, availableHeight / deviceHeight)));
    };
    const observer = new ResizeObserver(resize);
    observer.observe(preview);
    observer.observe(container);
    resize();
    return () => observer.disconnect();
  }, []);
  // The console window is often shorter than the phone mockup, so a sheet
  // anchored to the bottom of the screen can land below the fold. Pull the
  // device up when a sheet opens so its actions are on screen, not off it.
  useEffect(() => {
    if (overlay) frameRef.current?.scrollIntoView({ block: "end", behavior: "smooth" });
  }, [overlay]);
  return (
    <div ref={previewRef} className="flex w-full justify-center py-2">
      <div className="relative shrink-0" style={{ width: deviceWidth * scale, height: deviceHeight * scale }}>
      <div
        ref={frameRef}
        style={{ width: deviceWidth, height: deviceHeight, transform: `scale(${scale})`, transformOrigin: "top left" }}
        className="mobile-frame relative rounded-[54px] bg-gradient-to-b from-[#2a2b2e] to-[#17181a] p-[10px] shadow-[0_1px_0_rgba(255,255,255,0.08)_inset,0_30px_60px_-12px_rgba(0,0,0,0.5),0_18px_36px_-18px_rgba(0,0,0,0.6)]"
      >
        {/* Side button nubs */}
        <span className="absolute -left-[2px] top-28 h-14 w-[3px] rounded-l-sm bg-[#111214]" />
        <span className="absolute -left-[2px] top-44 h-9 w-[3px] rounded-l-sm bg-[#111214]" />
        <span className="absolute -right-[2px] top-36 h-20 w-[3px] rounded-r-sm bg-[#111214]" />

        <div
          className={cn(
            "hk-frame relative flex aspect-[402/874] w-full flex-col overflow-hidden rounded-[44px] bg-surface",
            // Its 402 × 874 screen stays identical at every preview size.
          )}
        >
          {/* Notch */}
          <div className="absolute left-1/2 top-0 z-30 h-[26px] w-[114px] -translate-x-1/2 rounded-b-2xl bg-[#17181a]" />

          {/* Status bar */}
          <div
            className={cn(
              "relative z-20 flex h-11 shrink-0 items-center justify-between px-7 pt-1",
              dark ? "bg-transparent text-white" : "bg-surface text-on-surface",
            )}
          >
            <span className="text-label font-semibold">{time}</span>
            <div className="flex items-center gap-1">
              <Icon name="signal_cellular_alt" size={15} filled />
              <Icon name="wifi" size={15} filled />
              <Icon name="battery_full" size={17} filled />
            </div>
          </div>

          <PhoneOverlayContext.Provider value={overlayApi}>
            <div
              key={transition.path}
              className={cn("ios-screen flex min-h-0 flex-1 flex-col overflow-y-auto", dark && "-mt-11", transition.dir)}
            >
              {children}
            </div>
            {overlay ? (
              <div className="phone-overlay absolute inset-0 z-40" role="dialog" aria-modal="true">
                {overlay}
              </div>
            ) : null}
          </PhoneOverlayContext.Provider>

          <div className="phone-toaster">
            <Toaster position="top-center" richColors expand={false} offset={52} />
          </div>

          {/* Home indicator */}
          <div className="pointer-events-none absolute inset-x-0 bottom-1.5 z-30 flex justify-center">
            <span
              className={cn("h-1.5 w-32 rounded-full", dark ? "bg-white/40" : "bg-on-surface/30")}
            />
          </div>
        </div>
      </div>
      </div>
    </div>
  );
}

export function MobileScreenHeader({
  title,
  subtitle,
  onBack,
  actions,
}: {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  actions?: ReactNode;
}) {
  return (
    <header className="flex shrink-0 items-center gap-3 bg-surface px-4 pb-3 pt-2">
      {onBack ? (
        <button
          onClick={onBack}
          className={cn(
            "grid size-10 shrink-0 place-items-center rounded-full bg-surface-container-lowest text-on-surface shadow-soft active:scale-95",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
          )}
          aria-label="Back"
        >
          <span className="material-symbols-rounded">chevron_left</span>
        </button>
      ) : null}
      <div className="min-w-0 flex-1">
        <p className="truncate text-2xl font-semibold tracking-tight text-on-surface">{title}</p>
        {subtitle ? (
          <p className="text-label-sm truncate text-on-surface-subtle">{subtitle}</p>
        ) : null}
      </div>
      {actions}
    </header>
  );
}
