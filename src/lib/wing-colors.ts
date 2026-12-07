/**
 * One colour per wing: the only place wing colours are defined. Every
 * housekeeper screen that shows a room or a wing uses it (room cards, wing
 * headers, the room header, the map, the current-room strip, requests), so a
 * colour always means the same group of rooms (owner, 2026-12-07).
 * Status never uses these: it stays in the dot and the pill.
 */
export const WING_TONE: Record<number, { hex: string; name: string }> = {
  1: { hex: "#3B82C4", name: "Marina" }, // sea blue
  2: { hex: "#1FA39C", name: "Lagoon" }, // teal
  3: { hex: "#5BA35F", name: "Palm" }, // palm green
  4: { hex: "#E3A23B", name: "Dune" }, // sand gold
  5: { hex: "#E2725B", name: "Oasis" }, // coral
};

export const wingHex = (wing: number) => WING_TONE[wing]?.hex ?? "#8E8E93";
