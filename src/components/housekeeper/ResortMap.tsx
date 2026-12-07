import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { wingHex } from "@/lib/wing-colors";
import type { Room, WingId } from "@/lib/hotel-types";
import { isGuestInside } from "@/lib/ai-priority";
import { useHkT } from "@/lib/housekeeper-i18n";
import { resortWings, type Pt } from "@/lib/resort-layout";
import {
  CHANNEL,
  ENTRANCE,
  LAGOON,
  RECEPTION,
  WALKWAYS,
  WALL,
  curve,
  promenadeZ,
  roomPoint,
  shoreZ,
  walkPath,
} from "@/lib/resort-walk";

export { walkMinutes } from "@/lib/resort-walk";

/**
 * Light top-down resort map for the housekeeper, drawn on the same layout as
 * the dashboard Live Board map (room positions and wing outlines come from the
 * Blender model, see resort-layout.ts). Sea at the top, gate at the bottom.
 *
 * Only the attendant's own rooms are coloured and numbered (AI order); every
 * other room is a plain grey block. The whole route is drawn in order along
 * the real walkways: legs already walked are faded, the leg to the next room
 * is highlighted. Pure SVG, so it stays fast on a phone.
 */

/* ───────────── Camera: fit a box into the frame, smooth zoom ───────────── */

type Box = { minX: number; minZ: number; maxX: number; maxZ: number };
type VB = { x: number; y: number; w: number; h: number };

const boxOf = (pts: Pt[], pad: number): Box => ({
  minX: Math.min(...pts.map((p) => p[0])) - pad,
  maxX: Math.max(...pts.map((p) => p[0])) + pad,
  minZ: Math.min(...pts.map((p) => p[1])) - pad,
  maxZ: Math.max(...pts.map((p) => p[1])) + pad,
});

/** The viewBox that shows `box` inside the free part of the frame (above the
 * bottom card, below the zoom switch). */
function fit(
  box: Box,
  size: { w: number; h: number },
  inset: { t: number; b: number; l: number; r: number },
): VB {
  const iw = Math.max(1, size.w - inset.l - inset.r);
  const ih = Math.max(1, size.h - inset.t - inset.b);
  const bw = Math.max(60, box.maxX - box.minX);
  const bh = Math.max(60, box.maxZ - box.minZ);
  const s = Math.min(iw / bw, ih / bh); // px per metre
  const cx = (box.minX + box.maxX) / 2;
  const cz = (box.minZ + box.maxZ) / 2;
  let y = cz - (inset.t + ih / 2) / s;
  // Spare height goes to the resort, not to the sand outside the gate.
  const bottom = y + (size.h - inset.b) / s;
  const shift = Math.min(bottom - (WALL.maxZ + 4), bottom - box.maxZ);
  if (shift > 0) y -= shift;
  return { x: cx - (inset.l + iw / 2) / s, y, w: size.w / s, h: size.h / s };
}

function useTween(target: VB) {
  const [vb, setVb] = useState(target);
  const from = useRef(target);
  const cur = useRef(target);
  useEffect(() => {
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    from.current = cur.current;
    if (reduce) {
      cur.current = target;
      setVb(target);
      return;
    }
    const t0 = performance.now();
    let raf = 0;
    const step = (t: number) => {
      const k = Math.min(1, (t - t0) / 500);
      const e = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
      const f = from.current;
      const v = {
        x: f.x + (target.x - f.x) * e,
        y: f.y + (target.y - f.y) * e,
        w: f.w + (target.w - f.w) * e,
        h: f.h + (target.h - f.h) * e,
      };
      cur.current = v;
      setVb(v);
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target.x, target.y, target.w, target.h]); // eslint-disable-line react-hooks/exhaustive-deps
  return vb;
}

/* ───────────── The map ───────────── */

export type MapZoom = "route" | "wing";

const C = {
  ground: "#eef4ec",
  zone: "#ffffff",
  zoneLine: "#dfe6dc",
  water: "#b5dcec",
  waterLine: "#9fd0e4",
  beach: "#f4e8cc",
  pool: "#cdeefa",
  path: "#ffffff",
  pathCase: "#d9e1e7",
  boardwalk: "#e6d7bb",
  otherRoom: "#d7dde3",
  wall: "#cdbf9f",
  label: "#7a8797",
};

export function ResortMap({
  myRooms,
  otherRooms,
  done,
  queue,
  here,
  target,
  zoom,
  onSelect,
  insetBottom = 0,
  insetTop = 0,
}: {
  /** All of the attendant's rooms. */
  myRooms: Room[];
  /** Everybody else's rooms: grey, no numbers. */
  otherRooms: Room[];
  /** Rooms already finished, in the order they were done. */
  done: Room[];
  /** Rooms still to do, in AI order (numbered 1..n like the list). */
  queue: Room[];
  /** Where the housekeeper is now, or null when at the staff gate. */
  here: Room | null;
  /** The room the highlighted leg goes to (the next stop, or the one picked). */
  target: Room | null;
  zoom: MapZoom;
  onSelect: (room: Room) => void;
  insetBottom?: number;
  insetTop?: number;
}) {
  const t = useHkT();
  const frame = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 360, h: 560 });
  useLayoutEffect(() => {
    const el = frame.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => {
      const r = e!.contentRect;
      if (r.width > 0 && r.height > 0) setSize({ w: r.width, h: r.height });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const at = here ?? done.at(-1) ?? null; // the room I'm in, else the last one I finished
  const me: Pt = at ? roomPoint(at) : ENTRANCE;
  const number = useMemo(() => new Map(queue.map((r, i) => [r.id, i + 1])), [queue]);
  const doneIds = useMemo(() => new Set(done.map((r) => r.id)), [done]);

  // Route: gate → rooms already done (walked) → where I am → target → the rest in AI order.
  const { walked, current, ahead } = useMemo(() => {
    const walkedStops: Pt[] = [ENTRANCE, ...done.map(roomPoint)];
    if (here) walkedStops.push(roomPoint(here));
    const rest = queue.filter((r) => r.id !== here?.id && r.id !== target?.id);
    const legs = (stops: Pt[]) => stops.slice(1).map((p, i) => walkPath(stops[i]!, p));
    return {
      walked: legs(walkedStops),
      current: target && target.id !== here?.id ? walkPath(me, roomPoint(target)) : null,
      ahead: legs([
        target && target.id !== here?.id ? roomPoint(target) : me,
        ...rest.map(roomPoint),
      ]),
    };
  }, [done, here, queue, target, me]);

  // Which way the arrow points: along the first step of the walk to the target (north when there is none).
  const heading = useMemo(() => {
    const next = current?.find((p) => Math.hypot(p[0] - me[0], p[1] - me[1]) > 0.5);
    return next ? (Math.atan2(next[1] - me[1], next[0] - me[0]) * 180) / Math.PI + 90 : 0;
  }, [current, me]);

  const goal = useMemo<VB>(() => {
    const inset = { t: insetTop + 16, b: insetBottom + 16, l: 16, r: 16 };
    if (zoom === "wing" && target) {
      const wing = resortWings.find((w) => w.no === target.wing)!;
      const pts: Pt[] = [...wing.hulls.flat(), ...(current ?? [])];
      return fit(boxOf(pts, 8), size, inset);
    }
    const pts: Pt[] = [me, ...myRooms.map(roomPoint), ...(current ?? [])];
    return fit(boxOf(pts, 14), size, inset);
  }, [zoom, target, current, me, myRooms, size, insetTop, insetBottom]);

  const vb = useTween(goal);
  const k = vb.w / size.w; // metres per screen pixel, keeps marks the same size at any zoom
  const line = (pts: Pt[]) => pts.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" ");

  const seaTop = WALL.minZ - 400;
  const shore = curve(shoreZ, 300, -300, 10);
  const prom = curve(promenadeZ, -125, 125, 10);
  const labels: { w: WingId; at: Pt }[] = [
    { w: 1, at: [0, -93] },
    { w: 2, at: [0, -38] },
    { w: 5, at: [-52, 13] },
    { w: 3, at: [-36, 31.7] },
    { w: 4, at: [-61, 67.6] },
  ];
  const wingName = (w: WingId) => resortWings.find((x) => x.no === w)!.name.replace(" Wing", "");

  return (
    <div ref={frame} className="absolute inset-0 overflow-hidden" style={{ background: C.ground }}>
      <svg
        viewBox={`${vb.x} ${vb.y} ${vb.w} ${vb.h}`}
        className="block size-full select-none"
        role="img"
        aria-label="Resort map with your route"
      >
        {/* Sand outside the wall, ground inside */}
        <rect x={-600} y={-600} width={1200} height={1200} fill="#f1e8d6" />
        <rect
          x={WALL.minX}
          y={WALL.minZ - 40}
          width={WALL.maxX - WALL.minX}
          height={WALL.maxZ - WALL.minZ + 40}
          fill={C.ground}
        />
        <path
          d={`M${WALL.minX} ${WALL.maxZ} H ${WALL.maxX} V ${WALL.minZ - 20} M${WALL.minX} ${WALL.maxZ} V ${WALL.minZ - 20}`}
          fill="none"
          stroke={C.wall}
          strokeWidth={2}
        />

        {/* Beach, then the sea on top */}
        <polygon
          points={`-300,${seaTop} 300,${seaTop} ${line(curve((x) => promenadeZ(x) + 1, 300, -300, 10))}`}
          fill={C.beach}
        />
        <polygon points={`-300,${seaTop} 300,${seaTop} ${line(shore)}`} fill={C.water} />
        <polyline
          points={line(curve((x) => shoreZ(x) - 6, -300, 300, 10))}
          fill="none"
          stroke="#ffffff"
          strokeOpacity={0.55}
          strokeWidth={0.8}
        />
        {/* Sea restaurant jetty */}
        <path d={`M0 ${shoreZ(0)} V -150`} stroke={C.boardwalk} strokeWidth={2.2} />
        <rect
          x={-8}
          y={-160}
          width={16}
          height={11}
          rx={1.5}
          fill="#ffffff"
          stroke={C.pathCase}
          strokeWidth={0.6}
        />

        {/* Lagoon + channel to the sea (same water colour as the sea) */}
        <rect
          x={CHANNEL.x}
          y={shoreZ(CHANNEL.x + CHANNEL.w / 2) + 2}
          width={CHANNEL.w}
          height={LAGOON.cz - shoreZ(CHANNEL.x) + 2}
          fill={C.water}
        />
        <ellipse
          cx={LAGOON.cx}
          cy={LAGOON.cz}
          rx={LAGOON.rx}
          ry={LAGOON.rz}
          fill={C.water}
          stroke={C.waterLine}
          strokeWidth={0.6}
        />

        {/* Wing grounds */}
        {resortWings.map((w) =>
          w.hulls.map((h, i) =>
            w.no === 2 ? null : (
              <polygon
                key={`${w.no}-${i}`}
                points={line(h)}
                fill={wingHex(w.no)}
                fillOpacity={0.16}
                stroke={wingHex(w.no)}
                strokeOpacity={0.55}
                strokeWidth={0.8}
                strokeLinejoin="round"
              />
            ),
          ),
        )}

        {/* Pools: main pool + the two Oasis courtyard pools */}
        <rect
          x={-18}
          y={-19}
          width={36}
          height={16}
          rx={3}
          fill={C.pool}
          stroke="#ffffff"
          strokeWidth={1}
        />
        <rect
          x={-58.5}
          y={-13}
          width={13}
          height={8}
          rx={2}
          fill={C.pool}
          stroke="#ffffff"
          strokeWidth={0.8}
        />
        <rect
          x={45.5}
          y={-13}
          width={13}
          height={8}
          rx={2}
          fill={C.pool}
          stroke="#ffffff"
          strokeWidth={0.8}
        />

        {/* Reception + back of house */}
        <rect
          x={RECEPTION.x}
          y={RECEPTION.z}
          width={RECEPTION.w}
          height={RECEPTION.h}
          rx={2}
          fill="#ffffff"
          stroke={C.zoneLine}
          strokeWidth={0.6}
        />
        <rect
          x={82}
          y={86}
          width={22}
          height={12}
          rx={1.5}
          fill="#ffffff"
          stroke={C.zoneLine}
          strokeWidth={0.6}
        />

        {/* Walkways (boardwalks over the lagoon in wood) */}
        <g fill="none" strokeLinecap="round" strokeLinejoin="round">
          {WALKWAYS.map((l, i) => (
            <polyline key={`c${i}`} points={line(l)} stroke={C.pathCase} strokeWidth={4.2} />
          ))}
          {WALKWAYS.map((l, i) => (
            <polyline
              key={`p${i}`}
              points={line(l)}
              stroke={i >= 2 && i <= 6 ? C.boardwalk : C.path}
              strokeWidth={3}
            />
          ))}
          <polyline points={line(prom)} stroke={C.path} strokeWidth={3} />
        </g>

        {/* Everybody else's rooms: grey blocks, no numbers */}
        {otherRooms.map((r) => {
          const [x, z] = roomPoint(r);
          return (
            <rect key={r.id} x={x - 3} y={z - 2.5} width={6} height={5} rx={1} fill={C.otherRoom} />
          );
        })}

        {/* Wing names */}
        {labels.map(({ w, at }) => (
          <text
            key={w}
            x={at[0]}
            y={at[1]}
            fontSize={9 * k}
            fontWeight={600}
            letterSpacing={1.2 * k}
            textAnchor="middle"
            dominantBaseline="middle"
            fill={`color-mix(in oklab, ${wingHex(w)} 80%, #1b2530)`}
            stroke="#ffffff"
            strokeWidth={3 * k}
            strokeOpacity={0.85}
            paintOrder="stroke"
          >
            {wingName(w).toUpperCase()}
          </text>
        ))}
        <text
          x={-WALL.maxX + 6}
          y={shoreZ(-114) - 10}
          fontSize={9 * k}
          fontWeight={600}
          letterSpacing={1.2 * k}
          fill="#ffffff"
        >
          {t.t("theGulf").toUpperCase()}
        </text>

        {/* Route: walked legs faded, the leg to the next room highlighted, the rest after it */}
        <g fill="none" strokeLinecap="round" strokeLinejoin="round">
          {walked.map((l, i) => (
            <polyline
              key={`w${i}`}
              points={line(l)}
              stroke="var(--color-on-surface)"
              strokeOpacity={0.18}
              strokeWidth={2.5 * k}
              strokeDasharray={`${1 * k} ${5 * k}`}
            />
          ))}
          {ahead.map((l, i) => (
            <polyline
              key={`a${i}`}
              points={line(l)}
              stroke="var(--color-primary)"
              strokeOpacity={0.3}
              strokeWidth={2 * k}
              strokeDasharray={`${4 * k} ${4 * k}`}
            />
          ))}
          {current && (
            <>
              <polyline points={line(current)} stroke="#ffffff" strokeWidth={8 * k} />
              <polyline points={line(current)} stroke="var(--color-primary)" strokeWidth={5 * k} />
              <polyline
                points={line(current)}
                stroke="#ffffff"
                strokeWidth={2 * k}
                strokeDasharray={`${3 * k} ${7 * k}`}
              >
                <animate
                  attributeName="stroke-dashoffset"
                  from={`${20 * k}`}
                  to="0"
                  dur="1s"
                  repeatCount="indefinite"
                />
              </polyline>
            </>
          )}
        </g>

        {/* Staff gate */}
        <g transform={`translate(${ENTRANCE[0]} ${ENTRANCE[1]})`}>
          <rect
            x={-5 * k}
            y={-5 * k}
            width={10 * k}
            height={10 * k}
            rx={2.5 * k}
            fill="#ffffff"
            stroke={C.label}
            strokeWidth={1.2 * k}
          />
          <text
            y={-9 * k}
            fontSize={9 * k}
            textAnchor="end"
            x={4 * k}
            fill={C.label}
            stroke="#ffffff"
            strokeWidth={3 * k}
            paintOrder="stroke"
          >
            {t.t("staffEntrance")}
          </text>
        </g>

        {/* My rooms */}
        {myRooms.map((r) => {
          const [x, z] = roomPoint(r);
          const isDone = doneIds.has(r.id);
          const isNext = r.id === target?.id;
          const n = number.get(r.id);
          const R = (isNext ? 12 : isDone ? 7.5 : 9.5) * k;
          return (
            <g
              key={r.id}
              transform={`translate(${x} ${z})`}
              onClick={() => onSelect(r)}
              style={{ cursor: "pointer" }}
            >
              <circle r={22 * k} fill="transparent" />
              {isNext && (
                <circle r={R} fill="var(--color-primary)" fillOpacity={0.3}>
                  <animate
                    attributeName="r"
                    values={`${R};${R * 1.9};${R}`}
                    dur="2s"
                    repeatCount="indefinite"
                  />
                  <animate
                    attributeName="fill-opacity"
                    values="0.35;0;0.35"
                    dur="2s"
                    repeatCount="indefinite"
                  />
                </circle>
              )}
              <circle
                r={R}
                fill={isDone ? "var(--color-success)" : isNext ? "var(--color-primary)" : "#ffffff"}
                fillOpacity={isDone ? 0.55 : 1}
                stroke={isDone ? "#ffffff" : isNext ? "#ffffff" : "var(--color-primary)"}
                strokeWidth={(isNext ? 2.5 : 2) * k}
              />
              {isDone ? (
                <path
                  d={`M${-3 * k} 0 L${-0.9 * k} ${2.3 * k} L${3.4 * k} ${-2.6 * k}`}
                  fill="none"
                  stroke="#ffffff"
                  strokeWidth={2 * k}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              ) : (
                <text
                  y={0.5 * k}
                  fontSize={(isNext ? 12 : 10.5) * k}
                  fontWeight={700}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fill={isNext ? "#ffffff" : "var(--color-primary)"}
                >
                  {n ?? ""}
                </text>
              )}
              {!isDone && isGuestInside(r) && (
                <circle
                  cx={R * 0.75}
                  cy={-R * 0.75}
                  r={3.6 * k}
                  fill="var(--color-on-surface)"
                  stroke="#ffffff"
                  strokeWidth={1.4 * k}
                />
              )}
            </g>
          );
        })}

        {/* You: a Google-Maps-style navigation arrow pointing along the route to the next room. */}
        <g
          transform={`translate(${me[0] - (at ? 9 * k : 0)} ${me[1] + (at ? 9 * k : 0)}) rotate(${heading})`}
          pointerEvents="none"
        >
          <defs>
            <radialGradient id="hk-beam" cx="0.5" cy="1" r="1">
              <stop offset="0" stopColor="#2563eb" stopOpacity="0.45" />
              <stop offset="1" stopColor="#2563eb" stopOpacity="0" />
            </radialGradient>
          </defs>
          {/* heading beam */}
          <path d={`M0 0 L${-11 * k} ${-26 * k} A${28 * k} ${28 * k} 0 0 1 ${11 * k} ${-26 * k} Z`} fill="url(#hk-beam)" />
          <circle r={11 * k} fill="#2563eb" fillOpacity={0.18}>
            <animate attributeName="r" values={`${10 * k};${16 * k};${10 * k}`} dur="2s" repeatCount="indefinite" />
            <animate attributeName="fill-opacity" values="0.3;0;0.3" dur="2s" repeatCount="indefinite" />
          </circle>
          <path
            d={`M0 ${-9 * k} L${7.5 * k} ${7.5 * k} L0 ${3.5 * k} L${-7.5 * k} ${7.5 * k} Z`}
            fill="#2563eb"
            stroke="#ffffff"
            strokeWidth={2 * k}
            strokeLinejoin="round"
            style={{ filter: "drop-shadow(0 1px 1.5px rgba(0,0,0,0.35))" }}
          />
        </g>
      </svg>
    </div>
  );
}
