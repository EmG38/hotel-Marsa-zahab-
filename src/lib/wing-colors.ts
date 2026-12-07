/**
 * One colour per wing: the only place wing colours are defined. Every
 * housekeeper screen that shows a room or a wing uses it (room cards, wing
 * headers, the room header, the map, the current-room strip, requests), so a
 * colour always means the same group of rooms (owner, 2026-12-07).
 * Status never uses these: it stays in the dot and the pill.
 *
 * Chosen away from the status colours (owner, 2026-12-07): no wing is red,
 * orange, teal or sky blue, because those mean Dirty, In progress / brand,
 * Ready and Awaiting check. Every wing is at least ΔE 35 (CIELAB) from every
 * status colour and at least ΔE 32 from every other wing.
 */
export const WING_TONE: Record<number, { hex: string; name: string }> = {
  1: { hex: "#4458D0", name: "Marina" }, // indigo
  2: { hex: "#A23FB8", name: "Lagoon" }, // purple
  3: { hex: "#5E9A2C", name: "Palm" }, // leaf green
  4: { hex: "#9A8A1C", name: "Dune" }, // olive sand
  5: { hex: "#C93F8D", name: "Oasis" }, // magenta
};

export const wingHex = (wing: number) => WING_TONE[wing]?.hex ?? "#8E8E93";
