import type { Room, WingId } from "@/lib/hotel-types";
import { wings } from "@/lib/mock-data";
import { guestJustLeft, isGuestInside } from "@/lib/ai-priority";
import { useHkT } from "@/lib/housekeeper-i18n";

/**
 * Lightweight top-down resort map (maps-app style, no 3D): the five wings as
 * blocks of room cells coloured by status, the housekeeper as a live dot and
 * a dashed walking route to the next room. Pure SVG, so it stays fast on a
 * housekeeper's phone.
 */

const W = 360;
const H = 600;
const CELL_W = 26;
const CELL_H = 20;
const GAP = 3;
const PAD = 4;
const HEAD = 16;
const BLOCK_W = PAD * 2 + CELL_W * 5 + GAP * 4; // 150
const BLOCK_H = HEAD + PAD * 2 + CELL_H * 4 + GAP * 3; // 113
const SPINE_X = 180;
const ENTRANCE = { x: SPINE_X, y: 574 };


const BLOCKS: Record<WingId, { x: number; y: number }> = {
  1: { x: 16, y: 100 },
  2: { x: 194, y: 100 },
  3: { x: 16, y: 262 },
  4: { x: 194, y: 262 },
  5: { x: 105, y: 424 },
};

const STATUS_FILL: Record<Room["status"], string> = {
  dirty: "var(--color-error)",
  in_progress: "var(--color-warning)",
  clean: "var(--color-info)",
  inspected: "var(--color-success)",
};

function unit(room: Room) {
  return Number(room.number.slice(1));
}

export function cellOf(room: Room) {
  const b = BLOCKS[room.wing];
  const i = unit(room) - 1;
  const col = i % 5;
  const row = Math.floor(i / 5);
  const x = b.x + PAD + col * (CELL_W + GAP);
  const y = b.y + HEAD + PAD + row * (CELL_H + GAP);
  return { x, y, cx: x + CELL_W / 2, cy: y + CELL_H / 2 };
}

type Pt = { x: number; y: number };

/** Walkways each wing opens onto (the middle wings sit between two). */
const EXITS: Record<WingId, number[]> = { 1: [238], 2: [238], 3: [238, 400], 4: [238, 400], 5: [400] };

function pathLength(points: Pt[]) {
  let d = 0;
  for (let i = 1; i < points.length; i++) {
    d += Math.abs(points[i]!.x - points[i - 1]!.x) + Math.abs(points[i]!.y - points[i - 1]!.y);
  }
  return d;
}

/** Shortest walk along the paths: out to a walkway, along the spine if
 * needed, and in to the room. */
export function routeBetween(from: Room | null, to: Room): Pt[] {
  const a: Pt = from ? { x: cellOf(from).cx, y: cellOf(from).cy } : ENTRANCE;
  const b: Pt = { x: cellOf(to).cx, y: cellOf(to).cy };
  if (from && from.wing === to.wing) return [a, { x: b.x, y: a.y }, b];
  const outs = from ? EXITS[from.wing] : [ENTRANCE.y];
  let best: Pt[] | null = null;
  for (const ya of outs) {
    for (const yb of EXITS[to.wing]) {
      const p: Pt[] =
        ya === yb
          ? [a, { x: a.x, y: ya }, { x: b.x, y: ya }, b]
          : [a, { x: a.x, y: ya }, { x: SPINE_X, y: ya }, { x: SPINE_X, y: yb }, { x: b.x, y: yb }, b];
      if (!best || pathLength(p) < pathLength(best)) best = p;
    }
  }
  return best!;
}

export function walkMinutes(points: Pt[]) {
  return Math.max(1, Math.round(pathLength(points) / 110));
}

export function ResortMap({
  rooms,
  staffId,
  here,
  target,
  selectedId,
  onSelect,
}: {
  rooms: Room[];
  staffId: string | null;
  /** Where the housekeeper is now (tapped-in room), or null for the staff entrance. */
  here: Room | null;
  target: Room | null;
  selectedId: string | null;
  onSelect: (room: Room) => void;
}) {
  const t = useHkT();
  const route = target ? routeBetween(here, target) : null;
  const me = here ? { x: cellOf(here).cx, y: cellOf(here).cy } : ENTRANCE;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full select-none" role="img" aria-label="Resort map">
      <defs>
        <linearGradient id="md-sea" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#7cc3e0" />
          <stop offset="1" stopColor="#a9dbee" />
        </linearGradient>
        <pattern id="md-grass" width="8" height="8" patternUnits="userSpaceOnUse">
          <rect width="8" height="8" fill="#e3f1e4" />
          <circle cx="2" cy="2" r="0.8" fill="#c8e3cb" />
        </pattern>
      </defs>

      {/* Ground, sea and beach */}
      <rect width={W} height={H} fill="url(#md-grass)" />
      <rect width={W} height={62} fill="url(#md-sea)" />
      <path
        d={`M0 58 Q 30 52 60 58 T 120 58 T 180 58 T 240 58 T 300 58 T 360 58 V 84 H 0 Z`}
        fill="#f4e4c1"
      />
      <path d="M0 40 Q 30 34 60 40 T 120 40 T 180 40 T 240 40 T 300 40 T 360 40" fill="none" stroke="#ffffff" strokeOpacity="0.5" strokeWidth="1.5" />
      <text x={14} y={26} fontSize="11" fontWeight={600} fill="#ffffff" letterSpacing="1.5">
        {t.t("theGulf").toUpperCase()}
      </text>
      <text x={W - 14} y={76} fontSize="8.5" textAnchor="end" fill="#a07c3b">
        {t.t("beach")}
      </text>

      {/* Walkways */}
      <g stroke="#ffffff" strokeWidth="9" strokeLinecap="round" fill="none">
        <path d={`M${SPINE_X} 88 V ${ENTRANCE.y}`} />
        <path d={`M16 238 H 344`} />
        <path d={`M60 400 H 300`} />
      </g>
      <g stroke="#d9e4ec" strokeWidth="1" fill="none" strokeDasharray="3 4">
        <path d={`M${SPINE_X} 88 V ${ENTRANCE.y}`} />
        <path d={`M16 238 H 344`} />
        <path d={`M60 400 H 300`} />
      </g>

      {/* Pool between the beachfront wings */}
      <rect x={168} y={134} width={24} height={52} rx={10} fill="#8fd0ea" stroke="#ffffff" strokeWidth="2" />

      {/* Wing blocks */}
      {(Object.keys(BLOCKS) as unknown as WingId[]).map((w) => {
        const b = BLOCKS[w];
        return (
          <g key={w}>
            <rect x={b.x} y={b.y} width={BLOCK_W} height={BLOCK_H} rx={10} fill="#ffffff" stroke="#cfdbe6" />
            <text x={b.x + 8} y={b.y + 12} fontSize="8.5" fontWeight={600} fill="var(--color-on-surface-variant)">
              {wings[Number(w) as WingId].name.toUpperCase()}
            </text>
          </g>
        );
      })}

      {/* Rooms */}
      {rooms.map((r) => {
        const c = cellOf(r);
        const mine = r.attendantId === staffId;
        const selected = r.id === selectedId;
        const isTarget = r.id === target?.id;
        return (
          <g
            key={r.id}
            onClick={() => mine && onSelect(r)}
            style={{ cursor: mine ? "pointer" : "default" }}
          >
            <rect
              x={c.x}
              y={c.y}
              width={CELL_W}
              height={CELL_H}
              rx={4}
              fill={STATUS_FILL[r.status]}
              fillOpacity={mine ? 1 : 0.16}
              stroke={selected || isTarget ? "var(--color-on-surface)" : "none"}
              strokeWidth={selected || isTarget ? 2 : 0}
            />
            <text
              x={c.cx}
              y={c.cy + 3}
              fontSize="8.5"
              fontWeight={mine ? 700 : 500}
              textAnchor="middle"
              fill={mine ? "#ffffff" : "var(--color-on-surface-subtle)"}
            >
              {r.number}
            </text>
            {mine && r.status === "dirty" && isGuestInside(r) && (
              <circle cx={c.x + CELL_W - 2} cy={c.y + 2} r={3.2} fill="var(--color-on-surface)" stroke="#fff" strokeWidth="1" />
            )}
            {mine && r.status === "dirty" && guestJustLeft(r) && (
              <circle cx={c.x + CELL_W - 2} cy={c.y + 2} r={3.2} fill="var(--color-success)" stroke="#fff" strokeWidth="1" />
            )}
            {mine && r.status === "dirty" && r.guestAsk && (
              <circle cx={c.x + CELL_W - 2} cy={c.y + 2} r={3.4} fill="var(--color-primary)" stroke="#fff" strokeWidth="1">
                <animate attributeName="r" values="3.4;4.6;3.4" dur="1.4s" repeatCount="indefinite" />
              </circle>
            )}
          </g>
        );
      })}

      {/* Route to the next room */}
      {route && (
        <>
          <polyline
            points={route.map((p) => `${p.x},${p.y}`).join(" ")}
            fill="none"
            stroke="var(--color-on-surface)"
            strokeOpacity="0.18"
            strokeWidth="7"
            strokeLinejoin="round"
            strokeLinecap="round"
          />
          <polyline
            points={route.map((p) => `${p.x},${p.y}`).join(" ")}
            fill="none"
            stroke="var(--color-primary)"
            strokeWidth="3.5"
            strokeLinejoin="round"
            strokeLinecap="round"
            strokeDasharray="7 6"
          >
            <animate attributeName="stroke-dashoffset" from="26" to="0" dur="1s" repeatCount="indefinite" />
          </polyline>
          <g transform={`translate(${route.at(-1)!.x} ${route.at(-1)!.y - 12})`}>
            <path d="M0 0 C -7 -8 -7 -16 0 -16 C 7 -16 7 -8 0 0 Z" fill="var(--color-primary)" stroke="#fff" strokeWidth="1.5" />
            <circle cy={-10.5} r={2.6} fill="#fff" />
          </g>
        </>
      )}

      {/* Staff entrance + band dock */}
      <g>
        <rect x={SPINE_X - 46} y={ENTRANCE.y - 2} width={92} height={20} rx={10} fill="#ffffff" stroke="#cfdbe6" />
        <text x={SPINE_X} y={ENTRANCE.y + 11.5} fontSize="8.5" textAnchor="middle" fill="var(--color-on-surface-variant)">
          {t.t("staffEntrance")}
        </text>
      </g>

      {/* You */}
      <g transform={`translate(${me.x} ${me.y})`}>
        <circle r={9} fill="var(--color-info)" fillOpacity="0.25">
          <animate attributeName="r" values="8;16;8" dur="2s" repeatCount="indefinite" />
          <animate attributeName="fill-opacity" values="0.35;0;0.35" dur="2s" repeatCount="indefinite" />
        </circle>
        <circle r={7} fill="#2563eb" stroke="#ffffff" strokeWidth="2.5" />
      </g>
    </svg>
  );
}
