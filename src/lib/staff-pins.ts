/**
 * Staff-app PINs, kept on this device (demo, no backend).
 *
 * Same rule as the Riwaq dashboard's Users page (owner, 2026-12-01): a new
 * housekeeper gets a simple 4-digit starting PIN from the manager (0000 here),
 * and the first time they sign in on the phone they choose their own. A reset
 * (from the dashboard, or "Forgot PIN?" on the phone) puts them back on the
 * starting PIN, so they choose a new one again.
 */
export const START_PIN = "0000";
/** Demo mode: any 4 digits sign straight in (owner request, 2026-12-01). Set false to restore real PIN checks. */
export const DEMO_ANY_PIN = true;
const KEY = "md-staff-pins";

function load(): Record<string, string> {
  if (typeof window === "undefined") return {};
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "{}") as Record<string, string>;
  } catch {
    return {};
  }
}

function save(pins: Record<string, string>) {
  localStorage.setItem(KEY, JSON.stringify(pins));
}

/** The person's own PIN, or null while they are still on the starting PIN. */
export function ownPin(staffId: string): string | null {
  return load()[staffId] ?? null;
}

/** "ok" signs in, "first" = right starting PIN (choose your own next), "wrong" = try again. */
export function checkPin(staffId: string, pin: string): "ok" | "first" | "wrong" {
  if (DEMO_ANY_PIN && /^\d{4}$/.test(pin)) return "ok";
  const own = ownPin(staffId);
  if (own) return pin === own ? "ok" : "wrong";
  return pin === START_PIN ? "first" : "wrong";
}

export function setOwnPin(staffId: string, pin: string) {
  save({ ...load(), [staffId]: pin });
}

export function resetToStartPin(staffId: string) {
  const pins = load();
  delete pins[staffId];
  save(pins);
}
