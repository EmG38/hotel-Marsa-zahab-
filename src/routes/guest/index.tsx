import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { MobileFrame } from "@/components/MobileFrame";
import { Icon } from "@/components/Icon";
import { useHotel } from "@/lib/hotel-store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/guest/")({
  head: () => ({ meta: [{ title: "Guest · Scan the room QR — Marsa Dhahab Hotel" }] }),
  component: GuestScan,
});

/** A QR-looking pattern (finder squares + stable noise). Decorative only. */
function QrArt({ seed }: { seed: string }) {
  const n = 25;
  const cells = useMemo(() => {
    let h = 2166136261;
    for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
    const out: [number, number][] = [];
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const finder = (x < 8 && y < 8) || (x > n - 9 && y < 8) || (x < 8 && y > n - 9);
        if (finder) continue;
        h = Math.imul(h ^ (x * 31 + y), 16777619);
        if ((h >>> 0) % 100 < 46) out.push([x, y]);
      }
    return out;
  }, [seed]);
  const finder = (x: number, y: number) => (
    <g key={`${x}-${y}`}>
      <rect x={x} y={y} width={7} height={7} fill="#012947" />
      <rect x={x + 1} y={y + 1} width={5} height={5} fill="#fff" />
      <rect x={x + 2} y={y + 2} width={3} height={3} fill="#012947" />
    </g>
  );
  return (
    <svg viewBox={`0 0 ${n} ${n}`} className="h-full w-full" shapeRendering="crispEdges" aria-hidden>
      {cells.map(([x, y]) => (
        <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill="#012947" />
      ))}
      {finder(0, 0)}
      {finder(n - 7, 0)}
      {finder(0, n - 7)}
    </svg>
  );
}

function GuestScan() {
  const { rooms, currentStaffId } = useHotel();
  const navigate = useNavigate();
  const [phase, setPhase] = useState<"scan" | "found">("scan");

  // The guest's room: one of the signed-in housekeeper's stayovers when there is
  // one, so a request shows up on her phone straight away.
  const room = useMemo(() => {
    const stay = rooms.filter((r) => r.occupancy === "occupied" && r.attendantId && !r.flags.includes("dnd"));
    return stay.find((r) => r.attendantId === currentStaffId) ?? stay.find((r) => r.wing === 1) ?? stay[0];
  }, [rooms, currentStaffId]);

  useEffect(() => {
    if (!room) return;
    const a = window.setTimeout(() => setPhase("found"), 1700);
    const b = window.setTimeout(
      () => navigate({ to: "/guest/$roomId", params: { roomId: room.id } }),
      2600,
    );
    return () => {
      clearTimeout(a);
      clearTimeout(b);
    };
  }, [room, navigate]);

  return (
    <MobileFrame dark>
      <div className="relative flex flex-1 flex-col items-center justify-center overflow-hidden bg-[#0b0d10] pt-11 text-white">
        {/* Out-of-focus room behind the card */}
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_30%_20%,#5b4a36_0%,transparent_55%),radial-gradient(ellipse_at_80%_90%,#2c3c4a_0%,transparent_60%)] opacity-80 blur-2xl" />

        <p className="relative mb-6 rounded-full bg-black/40 px-3 py-1 text-[13px] font-medium tracking-wide backdrop-blur">
          QR CODE
        </p>

        <div className="relative size-64">
          {/* The table card in the room */}
          <div className="absolute inset-6 rotate-[-4deg] rounded-2xl bg-white p-4 shadow-2xl">
            <QrArt seed={room?.number ?? "room"} />
          </div>
          {/* Viewfinder corners */}
          {["left-0 top-0 border-l-4 border-t-4 rounded-tl-3xl", "right-0 top-0 border-r-4 border-t-4 rounded-tr-3xl", "left-0 bottom-0 border-l-4 border-b-4 rounded-bl-3xl", "right-0 bottom-0 border-r-4 border-b-4 rounded-br-3xl"].map((c) => (
            <span
              key={c}
              className={cn(
                "absolute size-12 transition-colors duration-300",
                c,
                phase === "found" ? "border-[#ffd60a]" : "border-white/90",
              )}
            />
          ))}
          {phase === "scan" && (
            <span className="guest-scanline absolute inset-x-4 h-0.5 rounded-full bg-[#ffd60a] shadow-[0_0_12px_2px_rgba(255,214,10,0.7)]" />
          )}
        </div>

        <div
          className={cn(
            "relative mt-8 flex items-center gap-2 rounded-2xl bg-[#ffd60a] px-4 py-2.5 text-[#1c1c1e] shadow-lg transition-all duration-300",
            phase === "found" ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0",
          )}
        >
          <Icon name="language" size={18} />
          <span className="text-[14px] font-semibold">marsadhahab.com · Room {room?.number}</span>
        </div>

        <p className="relative mt-6 text-center text-[14px] text-white/70">
          {phase === "scan" ? "Point the camera at the card in your room" : "Opening your room page…"}
        </p>

        {room && (
          <button
            onClick={() => navigate({ to: "/guest/$roomId", params: { roomId: room.id } })}
            className="relative mt-10 text-[14px] font-medium text-white/80 underline-offset-4 hover:underline"
          >
            Open now
          </button>
        )}
      </div>
    </MobileFrame>
  );
}
