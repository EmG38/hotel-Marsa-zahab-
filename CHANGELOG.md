# Changelog

## 2026-12-07

### Housekeeper app: room photo in the room header
- The room screen's header now shows a photo of the room's type (Standard, Deluxe, Suite) instead of a large plain block of wing colour, and it is shorter (256px, was 320px). A dark fade keeps the room number readable; the wing stays in a white chip with its colour dot. Rooms with no photo fall back to the wing colour. Eman, 2026-12-07.
- New photos for the three room types, picked by Eman to fit a bright Red Sea resort: Standard is a light twin room onto a garden, Deluxe opens onto turquoise sea, Suite is a lounge with a tall arched window. They replace the old placeholders (one showed another brand's logo, one a city view). All three are free under the Unsplash License; photographers are credited in `src/lib/mock-data.ts`. Eman, 2026-12-07.

### Housekeeper app: wing colours moved away from status colours
- The old wing colours sat on top of the status colours (Lagoon teal looked like Ready, Marina blue like Awaiting check, Dune gold like In progress, Oasis coral like Dirty), so a status dot could vanish on its card. New wing colours: Marina indigo #4458D0, Lagoon purple #A23FB8, Palm leaf green #5E9A2C, Dune olive #9A8A1C, Oasis magenta #C93F8D. Each is at least ΔE 35 from every status colour and ΔE 32 from every other wing. Eman, 2026-12-07.

### Housekeeper app: one colour per wing, no room icons
- Room cards keep only the wing-colour band (the room-type icons are gone), and the wing colour is the same everywhere a room or wing appears: room cards, the wing headings on Rooms, the room header, the map (each wing's grounds and name), the current-room strip, the Suggested next card and the Requests cards. Colours are defined once in `src/lib/wing-colors.ts`. Eman, 2026-12-07.

### Housekeeper app: new navigation (Rooms / Requests / Me)
- The bottom bar is now three tabs. **Rooms** is the home screen: the housekeeper picks any of her assigned rooms, so the list comes first, with a room-number search, status filters with counts (To do, Cleaning, Awaiting check, Ready, All), a "Suggested next" card marked as only a suggestion, rooms grouped by wing, and a List / Map switch. **Requests** lists open guest requests, late first, with a badge on the tab (red when one is late). **Me** has SOS first, then her shift numbers, language, change PIN and sign off.
- A "current room" strip above the tabs replaces the centre Up next button: it shows the room she is cleaning ("Resume"), or the suggested next room outside the Rooms tab.
- Back now returns to the screen she came from, with the same filter, search and scroll. It no longer always goes Home. Screens open at the top instead of inheriting the last screen's scroll.
- Removed the Wing page and Needs Attention (now filters on Rooms), the unused Scan screen, the bell icon and the avatar account sheet. Old `/housekeeper/rooms` and `/housekeeper/summary` links redirect.
- Study and sources: "Nuzul Mobile App - Navigation Study.md" in the project folder. Eman, 2026-12-07.

## 2026-12-01

### No food in the housekeeper's guest requests
- Food requests saved before in-room dining was removed are dropped when the app loads, the store refuses new food orders, and the housekeeper's Guest requests sheet never lists a dining order (the "Pick up from the kitchen" hint is gone). Abdul, 2026-12-01.

### Splash: a real beach at the bottom
- The splash's bottom is redrawn as one scene: open sea from a hazy horizon down to the shore (lighter far away, deeper near the beach, three slow swells), a white foam line that washes in and out, then wet and dry sand in front. The sea runs behind the sand, so the old gaps and the dark navy band are gone; the sky is blue at the top and a warm sunlit haze at the horizon (no white band in the middle), and the beach scene takes the bottom 40%. Abdul, 2026-12-01.

### Map: you are a navigation arrow
- On the housekeeper's resort map, the blue "you" dot is now a Google-Maps-style navigation arrow (blue with a white edge, a soft heading beam and the pulse). It points along the first step of the walk to the next room, or north when there is none. Abdul, 2026-12-01.

### Home's big cards in the same style as the room cards
- Today's shift is now a compact white card with an orange wave and a cleaning icon (count, progress bar, % and minutes per room). Needs attention cards are smaller white cards with a wave in the wing's colour across the top, the room-type disc, Dirty pill, room number, type and wing. Abdul: the big gradient cards didn't look good; the small cards did.

### Room cards without photos: one colour per wing
- Room photos are gone from the housekeeper app. Each room card now has a soft wave in its wing's colour with a white disc and a line icon for the room type (Standard bed, Deluxe king bed, Suite sofa), like a habit-app card. Marina blue, Lagoon teal, Palm green, Dune sand, Oasis coral (`components/housekeeper/RoomArt.tsx`). The big cards (Today's shift, Needs attention) and the room header use the same wing colour as a full gradient with a large faint icon. The status dot and pill are unchanged.
- Why: Abdul, 2026-12-01: replace room photos with something graphic where each colour stands for its wing.

### No in-room dining; the centre button is Up next
- The guest room page no longer offers In-room dining (Housekeeping, Something not working, Front desk, Emergency remain; the odd last card spans the row).
- The housekeeper's raised centre button is now **Up next**: it shows the AI's next room number and opens that room (Summary when nothing is left). It replaced the QR Scan button, since the wristband tap already tells the app which room she is in. The scan screen still exists but is no longer in the bar.
- Why: Abdul, 2026-12-01.

### No vendor name on screen
- The AI photo check is called **Ai Vision** (was Riwaq Vision), the same name as the dashboard. Nothing on screen names an outside product: the system is presented as Marsa Dhahab's own (Abdul, 2026-12-01).

### Staff PIN: starting PIN, then your own; Forgot PIN and Change PIN; in-room food included
- First sign-in: a housekeeper enters the simple starting PIN the manager gave them (0000 in this demo, shown as a hint) and then chooses their own 4-digit PIN, entered twice. Later sign-ins need their own PIN; a wrong PIN shakes the dots and says so.
- "Forgot PIN?" on the PIN screen resets them to choosing a new PIN (simulated manager approval). "Change PIN" in the account sheet asks for the current PIN, then the new one twice.
- PINs are kept on this device in `md-staff-pins` (`src/lib/staff-pins.ts`); `PinLogin` now has a reusable `PinPad`. English and Hindi copy added.
- In-room dining is Included (no price on any food item), so food never reaches the room bill. The seeded delivered order is now a bathrobe (QAR 120 on the bill); a saved state that still has food on a bill starts the day's requests again.
- Why: Abdul wants the staff app and the Riwaq dashboard to match: the dashboard gives a 4-digit starting PIN (e.g. 0000 or 1234) and the phone asks for a new PIN at the first sign-in, with a PIN reset in the app. He also said in-room food should be included.

### iPhone motion everywhere in the phone apps
- Screen push / pop now really plays: the phone frame stays mounted across routes, so the direction is worked out on every path change and the screen is re-keyed to replay it (it only played on the first screen before). Deeper screen pushes in from the right, back slides in from the left, a tab switch cross-fades.
- The guest page's own screens (home → category → review → tracking, emergency) push and pop the same way inside Safari.
- Every screen's blocks rise in one after another (40 ms apart), the active tab icon bounces when you land on it, pressed buttons dim slightly like iOS rows. Bottom sheets keep their spring. Reduced motion turns all of it off. (`MobileFrame.tsx`, `SafariFrame.tsx`, `guest/$roomId.tsx`, `styles.css`)

### Housekeeper: guest requests collapsed into one row, iPhone motion
- Home no longer shows the guest requests open. It shows one quiet row: the item pictures side by side, "Guest requests · N" and the room numbers (red outline when one is late). Tapping it opens a bottom sheet with each request: room, how long ago, New / On the way / Late, each item as a large picture with × quantity, the guest's note, kitchen / maintenance hint, and On my way → Delivered. Delivered removes the request; the sheet closes and the row disappears when nothing is left.
- Kept small: when a housekeeper signs in she gets one request on one of her occupied rooms (2 Bath towels, 2 Water bottles) if she has none open. The busier seed (karak tea on the way) is gone.
- iPhone motion across the phone apps (housekeeper and guest): a deeper screen pushes in from the right, going back slides in from the left, other changes fade, all on iOS's curve (cubic-bezier(.32,.72,0,1)); every bottom sheet springs up from the bottom over a fading backdrop. Reduced-motion users get no animation. (`MobileFrame.tsx`, `styles.css`)

### Only the phone apps in the menu, phone fits the screen height
- The left menu now offers only **Housekeeper** and **Guest**. Manager and Reception are hidden (their code stays) because the Riwaq dashboard covers both desks; opening `/` goes to the housekeeper app. The guest-request panels on those desks (late alerts, guest emergencies, front-desk requests, extras on room bills) are no longer reachable here.
- The phone mockup always fits the height of the window it's shown in (width follows the 402:874 screen plus bezel, capped at 410 px), so the whole phone is visible without scrolling the page. Checked at 1366×700 and 1440×1000.

### Guest: in-room QR page, connected to the housekeeper, reception and manager
- New **Guest** persona in the left menu. It opens the phone camera scanning the QR card in the room, then the room's page in Safari (`/guest`, `/guest/$roomId`).
- Room page: hotel name, room number, wing and the guest's name, four category cards (Housekeeping, In-room dining, Something not working, Front desk), each item with − / + (or Add for a yes/no item) and a price tag: Included, QAR price, or "N free · then QAR x" (water 4 free, slippers 2 free). The review screen shows what is included, what is charged and the total before the guest confirms ("Added to your room bill when it's delivered"). After sending, the guest tracks it: Sent → On the way → Delivered, with times. Emergency button sends security and the duty manager.
- Routing, kept simple (owner): housekeeping items, food and repairs all go to the room's housekeeper. She picks the food up from the kitchen and calls maintenance herself, so there is no kitchen or maintenance screen. Front-desk asks go to Reception, emergencies to the manager.
- Housekeeper Home: new **Guest requests** card for her rooms, item and quantity only, no money, the guest's note, "Pick up from the kitchen" / "Call maintenance" hints, and one button: On my way → Delivered. Late requests turn red. New requests pop up while the app is open.
- Paid items post to the room bill automatically when delivered (first-N-free counted across the stay). Reception's Availability board shows **Front desk requests** (Done) and **Extras on room bills**, charged at check-out.
- Manager's Property Board shows guest emergencies (Send security → Resolved) and every request past its time (housekeeping 15 min, dining 35, repairs 30, front desk 10) with who has it.
- Data: `src/lib/guest-services.ts` (catalogue, prices, times), `orders` + `folio` added to the shared smart state (`md-smart-state`), store actions `placeOrder` / `advanceOrder`, events `guest.on_the_way`, `guest.delivered`, `folio.posted`. Item pictures: 22 product images made in Google Flow (Nano Banana, 3D studio style on pure white, cream and brushed-gold accents like the wristband), 512 px WebP in `src/assets/guest/<item id>.webp`, loaded by `src/lib/guest-images.ts`; an item without a picture shows its icon. The housekeeper's request card shows the same pictures.

### Housekeeper: shorter walking order
- The AI order now saves walking. Urgent rooms still come first by priority (guest asked, the room in progress, arrival waiting, guest just left). After that, the rest go in the shortest walking order along the real walkways, starting from the room she is in, so she finishes the rooms around her before crossing the resort. Rooms with the guest inside or DND wait at the end. The same order is used by the list, the map, the wing screen and the "Up next" card on Home.
- On the map, only the walk to the next room is drawn strong. The rest of the route is a light dashed line so it no longer crowds the screen.
- The resort geometry and walking routes moved to `src/lib/resort-walk.ts` so the AI order and the map share them.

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
