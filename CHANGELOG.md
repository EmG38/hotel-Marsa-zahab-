# Changelog

## 2026-12-01

### Housekeeper: My rooms map
- The map is now drawn on the real resort layout, the same one as the dashboard Live Board map (room positions and wing outlines copied from the Riwaq dashboard into `src/lib/resort-layout.ts`). Sea at the top with the beach and jetty, Marina villas along the bay, the Lagoon chalets on their two boardwalk rings, the Oasis courtyards with their pools beside the main pool, the Palm rows, the Dune houses, reception, and the staff gate in the south-east.
- Only the housekeeper's own rooms are coloured and numbered in AI order (1, 2, 3… like the list). Every other room is a plain light grey block with no number.
- The whole route is drawn in order along the real walkways: legs already walked are faded, the walk to the next room is highlighted and animated, and the rooms after it follow in AI order. Walking time in the card uses the same walkways.
- Legend cut to four marks: Next, To do, Done, Guest inside.
- The map zooms to the wing when the walk to the next room stays inside it, and a switch on the map moves between "Whole route" and that wing. The Next stop card stays at the bottom.

### Housekeeper: wristband pairing
- The "Pick up a band" screen now shows a real wristband turning 360° in a seamless loop (Google Flow video, 430 KB, cropped tight so the band fills the screen, `src/assets/video/band-spin.mp4`). It is graded to white and multiplied onto the screen so there is no visible video box, and it turns faster while pairing. This replaces the first CSS-3D band.
- Pairing progress sits in a white card: status icon and text, a large percentage, and a bar with a moving sheen while pairing that turns green at 100%.
- At 100% the card turns green, shows "Opening your shift…" and opens the shift on its own. The Continue button is gone.
- People who ask for reduced motion see a still frame instead of the spin.
