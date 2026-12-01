# Changelog

## 2026-12-01

### Housekeeper: wristband pairing
- The "Pick up a band" screen now shows a real wristband turning 360° in a seamless loop (Google Flow video, 430 KB, cropped tight so the band fills the screen, `src/assets/video/band-spin.mp4`). It is graded to white and multiplied onto the screen so there is no visible video box, and it turns faster while pairing. This replaces the first CSS-3D band.
- Pairing progress sits in a white card: status icon and text, a large percentage, and a bar with a moving sheen while pairing that turns green at 100%.
- At 100% the card turns green, shows "Opening your shift…" and opens the shift on its own. The Continue button is gone.
- People who ask for reduced motion see a still frame instead of the spin.
