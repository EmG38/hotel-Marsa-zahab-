/**
 * Language for the Housekeeper mobile preview only. English is the default
 * (it's the mandated hiring language for this workforce) with Hindi as the
 * first additional option, since research shows Hindi/Urdu is the real
 * cross-national bridge language on a Gulf housekeeping floor — see
 * "Gulf Workforce Culture Research.md" in the project root. One language
 * per screen, never mixed, so this never touches the desktop Manager/
 * Reception console (English only).
 */
import { useSyncExternalStore } from "react";

export type HkLang = "en" | "hi";

const KEY = "hotel-hk-lang";
const listeners = new Set<() => void>();
let current: HkLang | null = null;

function read(): HkLang {
  if (current) return current;
  try {
    current = window.localStorage.getItem(KEY) === "hi" ? "hi" : "en";
  } catch {
    current = "en";
  }
  return current;
}

export function setHkLang(lang: HkLang) {
  current = lang;
  try {
    window.localStorage.setItem(KEY, lang);
  } catch {
    /* private mode: keep in memory only */
  }
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useHkLang(): HkLang {
  return useSyncExternalStore(subscribe, read, () => "en");
}

export const ISSUE_CATEGORIES = [
  { id: "maintenance", en: "Maintenance", hi: "रखरखाव" },
  { id: "lost_found", en: "Lost & Found", hi: "खोया-पाया" },
  { id: "other", en: "Other", hi: "अन्य" },
] as const;

const dict = {
  goodMorning: { en: "Good morning,", hi: "सुप्रभात," },
  goodAfternoon: { en: "Good afternoon,", hi: "नमस्ते," },
  goodEvening: { en: "Good evening,", hi: "शुभ संध्या," },
  housekeeper: { en: "Housekeeper", hi: "हाउसकीपर" },
  todaysShift: { en: "TODAY'S SHIFT", hi: "आज की शिफ्ट" },
  roomsCompleted: { en: "rooms completed", hi: "कमरे पूरे" },
  complete: { en: "complete", hi: "पूर्ण" },
  avgPerRoom: { en: "avg", hi: "औसत" },
  minPerRoom: { en: "min/room", hi: "मिनट/कमरा" },
  summary: { en: "Summary", hi: "सारांश" },
  statusOverview: { en: "Status Overview", hi: "स्थिति अवलोकन" },
  dirty: { en: "Dirty", hi: "गंदा" },
  inProgressShort: { en: "In Progress", hi: "जारी" },
  awaitingShort: { en: "Awaiting", hi: "प्रतीक्षा" },
  inspectedShort: { en: "Inspected", hi: "निरीक्षित" },
  needsAttention: { en: "Needs Attention", hi: "ध्यान चाहिए" },
  seeAll: { en: "See All", hi: "सभी देखें" },
  allRooms: { en: "All Rooms", hi: "सभी कमरे" },
  wing: { en: "Wing", hi: "विंग" },
  gulfView: { en: "Gulf View", hi: "खाड़ी व्यू" },
  ready: { en: "ready", hi: "तैयार" },
  viewAll: { en: "View all", hi: "सभी देखें" },
  roomsWord: { en: "rooms", hi: "कमरे" },
  allClear: {
    en: "All clear — nothing needs attention",
    hi: "सब ठीक है — कुछ भी ध्यान देने योग्य नहीं",
  },
  noRoomsInWing: {
    en: "No rooms assigned in this wing",
    hi: "इस विंग में कोई कमरा नहीं सौंपा गया",
  },
  justNow: { en: "just now", hi: "अभी" },
  minAgo: { en: "m ago", hi: "मि पहले" },
  hourAgo: { en: "h ago", hi: "घं पहले" },
  statusDirty: { en: "Dirty", hi: "गंदा" },
  statusInProgress: { en: "In Progress", hi: "सफ़ाई जारी" },
  statusAwaiting: { en: "Awaiting Inspection", hi: "निरीक्षण की प्रतीक्षा" },
  statusInspected: { en: "Inspected · Ready", hi: "निरीक्षित · तैयार" },
  updated: { en: "Updated", hi: "अपडेट किया गया" },
  startCleaning: { en: "Start Cleaning", hi: "सफ़ाई शुरू करें" },
  markDone: { en: "Mark Done", hi: "पूरा हुआ" },
  checklist: { en: "Checklist", hi: "सूची" },
  required: { en: "Required", hi: "ज़रूरी" },
  skip: { en: "Skip", hi: "छोड़ें" },
  whySkipItem: { en: "Why skip this item?", hi: "इस बिंदु को क्यों छोड़ें?" },
  requiredLeft: { en: "required left", hi: "ज़रूरी बाकी" },
  readyToMarkClean: { en: "Ready to mark clean", hi: "साफ़ के रूप में चिह्नित करने के लिए तैयार" },
  markCleanBtn: { en: "Mark Clean", hi: "साफ़ के रूप में चिह्नित करें" },
  confirmMarkClean: { en: "Mark this room clean?", hi: "क्या इस कमरे को साफ़ के रूप में चिह्नित करें?" },
  confirmMarkCleanBtn: { en: "Confirm — Mark Clean", hi: "पुष्टि करें — साफ़" },
  itemsDone: { en: "Items done", hi: "पूरे किए गए बिंदु" },
  skippedWord: { en: "Skipped", hi: "छोड़े गए" },
  timeWord: { en: "Time", hi: "समय" },
  photoProof: { en: "Photo proof", hi: "फ़ोटो सबूत" },
  photoSaved: { en: "Photo saved", hi: "फ़ोटो सुरक्षित" },
  startCleaningFirst: { en: "Tap Start Cleaning first", hi: "पहले सफ़ाई शुरू करें दबाएँ" },
  checklistClosed: { en: "This checklist is closed", hi: "यह सूची बंद है" },
  startedCleaning: { en: "Started — checklist unlocked", hi: "शुरू हुआ — सूची खुल गई" },
  awaitingBanner: {
    en: "Cleaning done — take the AI inspection photo",
    hi: "सफ़ाई पूरी — AI निरीक्षण की फ़ोटो लें",
  },
  inspectedBanner: {
    en: "Inspected and ready for guests",
    hi: "निरीक्षित और मेहमानों के लिए तैयार",
  },
  reportIssue: { en: "Report an Issue", hi: "समस्या बताएं" },
  notes: { en: "NOTES", hi: "टिप्पणियाँ" },
  notesPlaceholder: { en: "Add notes about this room…", hi: "इस कमरे के बारे में टिप्पणी लिखें…" },
  category: { en: "Category", hi: "श्रेणी" },
  photo: { en: "Photo", hi: "फ़ोटो" },
  camera: { en: "Camera", hi: "कैमरा" },
  upload: { en: "Upload", hi: "अपलोड" },
  photoRequired: { en: "Photo required to submit", hi: "भेजने के लिए फ़ोटो ज़रूरी है" },
  photoAttached: { en: "1 photo attached", hi: "1 फ़ोटो जोड़ी गई" },
  description: { en: "Description", hi: "विवरण" },
  descriptionPlaceholder: {
    en: "Briefly describe the issue…",
    hi: "समस्या के बारे में संक्षेप में लिखें…",
  },
  submitReport: { en: "Submit Report", hi: "रिपोर्ट भेजें" },
  reportSent: { en: "Report Sent", hi: "रिपोर्ट भेज दी गई" },
  reportSentBody: {
    en: "Maintenance has been notified and will follow up shortly.",
    hi: "रखरखाव टीम को सूचित कर दिया गया है, वे जल्द ही संपर्क करेंगे।",
  },
  yourPerformanceToday: { en: "Your performance today", hi: "आज आपका प्रदर्शन" },
  avgPerRoomStat: { en: "Avg / room", hi: "औसत / कमरा" },
  passRate: { en: "Pass rate", hi: "पास दर" },
  roomsAssigned: { en: "Rooms assigned", hi: "सौंपे गए कमरे" },
  completed: { en: "Completed", hi: "पूरे हुए" },
  awaitingInspection: { en: "Awaiting inspection", hi: "निरीक्षण की प्रतीक्षा में" },
  dndSkipped: { en: "DND / skipped", hi: "DND / छोड़े गए" },
  issuesReported: { en: "Issues reported", hi: "दर्ज समस्याएँ" },
  yourTimes: { en: "YOUR TIMES", hi: "आपका समय" },
  shiftStart: { en: "Shift start", hi: "शिफ्ट शुरू" },
  shiftEnd: { en: "Shift end", hi: "शिफ्ट खत्म" },
  fastestRoom: { en: "Fastest room", hi: "सबसे तेज़ कमरा" },
  longestRoom: { en: "Longest room", hi: "सबसे धीमा कमरा" },
  averageTime: { en: "Average time", hi: "औसत समय" },
  personalStatsNote: {
    en: "Personal stats only — no team ranking or comparison is shown. Great work today",
    hi: "यह केवल आपका व्यक्तिगत आँकड़ा है — कोई टीम रैंकिंग या तुलना नहीं दिखाई जाती। आज शानदार काम किया",
  },
  doneSignOff: { en: "Done — Sign Off", hi: "पूरा हुआ — साइन ऑफ़" },
  signIn: { en: "Who's signing in?", hi: "कौन साइन इन कर रहा है?" },
  enterPin: { en: "Enter your PIN", hi: "अपना पिन डालें" },
  switchUser: { en: "Switch user", hi: "उपयोगकर्ता बदलें" },
  firstPinHint: { en: "Demo: any 4-digit PIN works", hi: "डेमो: कोई भी 4 अंकों का पिन चलेगा" },
  wrongPin: { en: "Wrong PIN. Try again.", hi: "गलत पिन। फिर कोशिश करें।" },
  choosePin: { en: "Choose your own PIN", hi: "अपना पिन चुनें" },
  choosePinHint: { en: "4 digits only you know. You'll use it every shift.", hi: "4 अंक जो सिर्फ़ आप जानते हैं। हर शिफ्ट में यही डालें।" },
  confirmPin: { en: "Enter it again", hi: "फिर से डालें" },
  pinMismatch: { en: "The two PINs didn't match. Choose again.", hi: "दोनों पिन अलग थे। फिर से चुनें।" },
  samePin: { en: "Pick a PIN that isn't the starting one", hi: "शुरुआती पिन के अलावा कोई पिन चुनें" },
  pinSaved: { en: "Your new PIN is saved", hi: "आपका नया पिन सेव हो गया" },
  forgotPin: { en: "Forgot PIN?", hi: "पिन भूल गए?" },
  resetPinTitle: { en: "Reset your PIN?", hi: "पिन रीसेट करें?" },
  resetPinBody: {
    en: "Your manager is told, and you choose a new PIN right away. (Simulated: in the hotel the manager approves it from the dashboard.)",
    hi: "मैनेजर को सूचना जाती है और आप तुरंत नया पिन चुनते हैं। (डेमो: होटल में मैनेजर डैशबोर्ड से मंज़ूरी देता है।)",
  },
  resetPin: { en: "Reset PIN", hi: "पिन रीसेट करें" },
  changePin: { en: "Change PIN", hi: "पिन बदलें" },
  currentPin: { en: "Enter your current PIN", hi: "अपना मौजूदा पिन डालें" },
  offline: { en: "Offline", hi: "ऑफ़लाइन" },
  offlineBanner: {
    en: "You're offline — changes are saved here and will sync automatically",
    hi: "आप ऑफ़लाइन हैं — बदलाव यहीं सुरक्षित हैं और वापस आने पर अपने आप सिंक होंगे",
  },
  home: { en: "Home", hi: "होम" },
  scan: { en: "Scan", hi: "स्कैन" },
  scanRoom: { en: "Scan Room", hi: "कमरा स्कैन करें" },
  pointAtCode: {
    en: "Point your camera at the door's QR code",
    hi: "दरवाज़े के QR कोड पर कैमरा रखें",
  },
  searching: { en: "Searching…", hi: "खोज रहे हैं…" },
  roomFound: { en: "Room found", hi: "कमरा मिल गया" },
  enterRoomInstead: { en: "Enter room number instead", hi: "इसके बजाय कमरा नंबर डालें" },
  roomNumber: { en: "Room number", hi: "कमरा नंबर" },
  go: { en: "Go", hi: "जाएँ" },
  roomNotFound: { en: "No room found with that number", hi: "यह नंबर किसी कमरे का नहीं है" },
  cancel: { en: "Cancel", hi: "रद्द करें" },
  /* ── AI photo inspection ── */
  aiInspectBtn: { en: "Inspect with AI", hi: "AI से जाँच करें" },
  aiInspectHint: {
    en: "Bed, TV and two bathroom photos. AI marks anything to redo in red — fix it and retake.",
    hi: "बिस्तर, टीवी और बाथरूम की दो फ़ोटो। AI दोबारा करने वाली चीज़ें लाल में दिखाएगा।",
  },
  aiTitle: { en: "AI Inspection", hi: "AI निरीक्षण" },
  aiFrameGuide: {
    en: "Stand at the door. Fit the bed, floor and window in the frame.",
    hi: "दरवाज़े पर खड़े हों। बिस्तर, फ़र्श और खिड़की फ़्रेम में रखें।",
  },
  aiBedInFrame: { en: "Bed in frame", hi: "बिस्तर फ़्रेम में" },
  aiLightGood: { en: "Light good", hi: "रोशनी ठीक" },
  aiLevel: { en: "Level", hi: "सीधा" },
  aiGallery: { en: "Gallery", hi: "गैलरी" },
  aiAnalysing: { en: "Analysing photo…", hi: "फ़ोटो की जाँच हो रही है…" },
  aiStep1: { en: "Detecting furniture and fixtures", hi: "फ़र्नीचर और फ़िटिंग पहचान रहे हैं" },
  aiStep2: { en: "Checking bed and linen", hi: "बिस्तर और चादर जाँच रहे हैं" },
  aiStep3: { en: "Checking surfaces and floor", hi: "सतह और फ़र्श जाँच रहे हैं" },
  aiStep4: { en: "Cross-checking your checklist photos", hi: "आपकी सूची की फ़ोटो से मिला रहे हैं" },
  aiStep5: { en: "Scoring against the hotel standard", hi: "होटल मानक से स्कोर कर रहे हैं" },
  aiRoomReady: { en: "Room ready", hi: "कमरा तैयार" },
  aiQualityScore: { en: "Quality score", hi: "गुणवत्ता स्कोर" },
  aiPointsPassed: { en: "points passed", hi: "बिंदु पास" },
  aiSeenInPhoto: { en: "Seen in your photo", hi: "आपकी फ़ोटो में दिखा" },
  aiFromChecklist: { en: "From your checklist photos", hi: "आपकी सूची की फ़ोटो से" },
  aiInspectedBy: { en: "Inspected by", hi: "निरीक्षक" },
  aiDone: { en: "Done", hi: "हो गया" },
  aiAllClear: { en: "All clear", hi: "सब ठीक" },
  aiReadyToast: { en: "Inspected by AI · ready for guests", hi: "AI से निरीक्षित · मेहमानों के लिए तैयार" },
  aiScoreAvg: { en: "Avg AI score", hi: "औसत AI स्कोर" },
  aiScoreShort: { en: "AI score", hi: "AI स्कोर" },
  aiStartBtn: { en: "Start AI inspection", hi: "AI निरीक्षण शुरू करें" },
  aiFourPhotos: { en: "4 guided photos · AI checks each one", hi: "4 फ़ोटो · AI हर एक जाँचेगा" },
  shotBed: { en: "Bed view", hi: "बिस्तर" },
  shotTv: { en: "TV view", hi: "टीवी" },
  shotVanity: { en: "Bathroom · sink", hi: "बाथरूम · सिंक" },
  shotShower: { en: "Bathroom · shower", hi: "बाथरूम · शावर" },
  shotBedShort: { en: "Bed", hi: "बिस्तर" },
  shotTvShort: { en: "TV", hi: "टीवी" },
  shotVanityShort: { en: "Sink", hi: "सिंक" },
  shotShowerShort: { en: "Shower", hi: "शावर" },
  shotBedGuide: { en: "Stand at the door. Fit the whole bed, floor and window in the frame.", hi: "दरवाज़े पर खड़े हों। पूरा बिस्तर, फ़र्श और खिड़की फ़्रेम में रखें।" },
  shotTvGuide: { en: "Face the TV wall. Fit the screen, console and floor lamp in the frame.", hi: "टीवी की दीवार की ओर मुड़ें। स्क्रीन, कंसोल और लैंप फ़्रेम में रखें।" },
  shotVanityGuide: { en: "From the bathroom door, fit the mirror, both sinks and towels in the frame.", hi: "बाथरूम के दरवाज़े से शीशा, दोनों सिंक और तौलिये फ़्रेम में रखें।" },
  shotShowerGuide: { en: "Turn to the shower. Fit the glass, toilet and towel rail in the frame.", hi: "शावर की ओर मुड़ें। काँच, टॉयलेट और तौलिया रेल फ़्रेम में रखें।" },
  aiPhotoOf: { en: "Photo", hi: "फ़ोटो" },
  aiOf: { en: "of", hi: "में से" },
  aiScanDetect: { en: "Detecting objects in the photo", hi: "फ़ोटो में चीज़ें पहचान रहे हैं" },
  aiScanCheck: { en: "Checking against the hotel standard", hi: "होटल मानक से मिला रहे हैं" },
  aiScanMark: { en: "Marking what passed and what to redo", hi: "क्या ठीक है और क्या दोबारा करना है" },
  aiToRedo: { en: "to redo", hi: "दोबारा करें" },
  aiRedoHint: { en: "Fix the red areas, then retake this photo.", hi: "लाल हिस्से ठीक करें, फिर यह फ़ोटो दोबारा लें।" },
  aiRetake: { en: "I fixed it · Retake photo", hi: "ठीक कर दिया · फ़ोटो दोबारा लें" },
  aiShotPassed: { en: "All good in this photo", hi: "इस फ़ोटो में सब ठीक" },
  aiNextPhoto: { en: "Next photo", hi: "अगली फ़ोटो" },
  aiFinish: { en: "Finish inspection", hi: "निरीक्षण पूरा करें" },
  aiRedone: { en: "redone · retaken", hi: "दोबारा किया · फ़ोटो ली" },
  aiNoRedo: { en: "Passed first time", hi: "पहली बार में पास" },
  aiPhotosPassed: { en: "photos passed", hi: "फ़ोटो पास" },
  aiRetakeN: { en: "Retake", hi: "दोबारा" },
  aiChecklistAuto: { en: "Fills in automatically after the AI scan", hi: "AI स्कैन के बाद अपने आप भर जाएगी" },
  aiChecklistFilled: { en: "Filled in by the AI scan", hi: "AI स्कैन से भरी गई" },
  /* ── Smart resort: sensors, wristband, AI queue, map ── */
  room: { en: "Room", hi: "कमरा" },
  guestInside: { en: "Guest inside, don't knock", hi: "मेहमान अंदर हैं, दस्तक न दें" },
  guestInsideShort: { en: "Guest inside", hi: "मेहमान अंदर" },
  guestJustLeft: { en: "Guest just left, room is free", hi: "मेहमान अभी निकले, कमरा खाली है" },
  guestLeftShort: { en: "Guest just left", hi: "मेहमान निकले" },
  lockedGuestInside: { en: "Locked · guest inside", hi: "बंद · मेहमान अंदर" },
  lockedDnd: { en: "Locked · Do Not Disturb", hi: "बंद · परेशान न करें" },
  presenceSensor: { en: "Presence sensor", hi: "उपस्थिति सेंसर" },
  tapBand: { en: "Tap your band on the door", hi: "दरवाज़े पर बैंड टैप करें" },
  holdBand: { en: "Hold your band to the door reader", hi: "बैंड को दरवाज़े के रीडर से लगाएँ" },
  tappedIn: { en: "Tapped in", hi: "टैप इन" },
  tappedInHint: { en: "Cleaning timer started", hi: "सफ़ाई टाइमर शुरू" },
  tappedOut: { en: "Band tapped out", hi: "बैंड टैप आउट" },
  bandTimer: { en: "Band timer", hi: "बैंड टाइमर" },
  pairBandTitle: { en: "Pick up a band", hi: "एक बैंड उठाएँ" },
  pairBandBody: {
    en: "Take any free band from the dock at the staff entrance and hold it to the back of this phone.",
    hi: "स्टाफ़ प्रवेश पर डॉक से कोई भी खाली बैंड लें और इसे फ़ोन के पीछे लगाएँ।",
  },
  pairing: { en: "Pairing…", hi: "जोड़ रहे हैं…" },
  bandPaired: { en: "Paired to you for this shift", hi: "इस शिफ्ट के लिए आपसे जुड़ा" },
  continueBtn: { en: "Continue", hi: "आगे बढ़ें" },
  openingShift: { en: "Opening your shift…", hi: "आपकी शिफ्ट खुल रही है…" },
  holdBandHere: { en: "Hold band here", hi: "बैंड यहाँ लगाएँ" },
  band: { en: "Band", hi: "बैंड" },
  sosHold: { en: "Hold 3 seconds for SOS", hi: "SOS के लिए 3 सेकंड दबाएँ" },
  sosHint: {
    en: "Sends a silent alert with your location to security and your manager.",
    hi: "आपकी लोकेशन के साथ सुरक्षा और मैनेजर को चुपचाप अलर्ट भेजता है।",
  },
  sosSent: { en: "Help is coming", hi: "मदद आ रही है" },
  sosSentBody: {
    en: "Security and your manager have your location. Stay where you are if it is safe.",
    hi: "सुरक्षा और आपके मैनेजर को आपकी लोकेशन मिल गई है। सुरक्षित हो तो वहीं रहें।",
  },
  sosSentAgo: { en: "Alert sent", hi: "अलर्ट भेजा गया" },
  imSafe: { en: "I'm safe now", hi: "मैं अब सुरक्षित हूँ" },
  callSecurity: { en: "Call security", hi: "सुरक्षा को कॉल करें" },
  callingSecurity: { en: "Calling security…", hi: "सुरक्षा को कॉल कर रहे हैं…" },
  signOffReturnBand: { en: "Sign off · return band", hi: "साइन ऑफ़ · बैंड लौटाएँ" },
  safety: { en: "Safety", hi: "सुरक्षा" },
  minibarRestock: { en: "Minibar sensor · restock", hi: "मिनीबार सेंसर · फिर से भरें" },
  restocked: { en: "Restocked", hi: "भर दिया" },
  guestLikes: { en: "Guest likes", hi: "मेहमान को पसंद" },
  staysWord: { en: "stays", hi: "बार ठहरे" },
  guestAsk_clean_now: { en: "Guest requested cleaning now", hi: "मेहमान ने अभी सफ़ाई माँगी" },
  guestAsk_towels: { en: "Guest asked for fresh towels", hi: "मेहमान ने नए तौलिए माँगे" },
  guestAsk_water: { en: "Guest asked for more water", hi: "मेहमान ने और पानी माँगा" },
  viaRoomQr: { en: "via in-room QR", hi: "कमरे के QR से" },
  guestRequests: { en: "Guest requests", hi: "मेहमान की माँग" },
  onMyWay: { en: "On my way", hi: "आ रही हूँ" },
  markDelivered: { en: "Delivered", hi: "पहुँचा दिया" },
  reqSent: { en: "New", hi: "नई" },
  reqOnWay: { en: "On the way", hi: "रास्ते में" },
  reqLate: { en: "Late", hi: "देर" },
  fromKitchen: { en: "Pick up from the kitchen", hi: "रसोई से लाएँ" },
  callMaintenance: { en: "Call maintenance", hi: "मेंटेनेंस को बुलाएँ" },
  newGuestRequest: { en: "New guest request", hi: "मेहमान की नई माँग" },
  newRoomAdded: { en: "New room added to your list", hi: "आपकी सूची में नया कमरा जुड़ा" },
  aiBalanced: { en: "AI balanced the team's workload", hi: "AI ने टीम का काम संतुलित किया" },
  newBadge: { en: "New", hi: "नया" },
  upNext: { en: "Up next", hi: "अगला" },
  aiOrdered: { en: "AI ordered", hi: "AI क्रम" },
  reason_in_progress: { en: "Started · finish it", hi: "शुरू किया · पूरा करें" },
  reason_guest_ask: { en: "Guest asked", hi: "मेहमान ने माँगा" },
  reason_arrival: { en: "Arrival waiting", hi: "आगमन इंतज़ार में" },
  reason_just_left: { en: "Guest just left", hi: "मेहमान निकले" },
  reason_departure: { en: "Departure", hi: "चेक-आउट" },
  reason_stayover: { en: "Stayover", hi: "ठहराव" },
  reason_guest_inside: { en: "Guest inside", hi: "मेहमान अंदर" },
  reason_dnd: { en: "Do Not Disturb", hi: "परेशान न करें" },
  reason_done: { en: "Done", hi: "पूरा" },
  open: { en: "Open", hi: "खोलें" },
  listView: { en: "List", hi: "सूची" },
  mapView: { en: "Map", hi: "नक्शा" },
  myRooms: { en: "My rooms", hi: "मेरे कमरे" },
  minWalk: { en: "min walk", hi: "मिनट पैदल" },
  you: { en: "You", hi: "आप" },
  nextStop: { en: "Next stop", hi: "अगला पड़ाव" },
  theGulf: { en: "The Gulf", hi: "खाड़ी" },
  beach: { en: "Beach", hi: "समुद्र तट" },
  staffEntrance: { en: "Staff entrance", hi: "स्टाफ़ प्रवेश" },
  allDoneQueue: { en: "All your rooms are done", hi: "आपके सभी कमरे पूरे" },
  mine: { en: "Mine", hi: "मेरे" },
  othersRooms: { en: "Other attendants", hi: "अन्य स्टाफ़" },
  legendNext: { en: "Next", hi: "अगला" },
  legendToDo: { en: "To do", hi: "बाकी" },
  legendDone: { en: "Done", hi: "पूरा" },
  wholeRoute: { en: "Whole route", hi: "पूरा रास्ता" },
  // Navigation (2026-12-07): Rooms / Requests / Me tabs.
  tabRooms: { en: "Rooms", hi: "कमरे" },
  tabRequests: { en: "Requests", hi: "माँगें" },
  tabMe: { en: "Me", hi: "मैं" },
  findRoom: { en: "Find room number", hi: "कमरा नंबर खोजें" },
  clearSearch: { en: "Clear search", hi: "खोज हटाएँ" },
  filterToDo: { en: "To do", hi: "बाकी" },
  filterCleaning: { en: "Cleaning", hi: "सफ़ाई जारी" },
  filterWaiting: { en: "Awaiting check", hi: "जाँच बाकी" },
  filterReady: { en: "Ready", hi: "तैयार" },
  filterAll: { en: "All", hi: "सभी" },
  suggestedNext: { en: "Suggested next", hi: "सुझाया अगला" },
  youPickOrder: { en: "Pick any room. This is only a suggestion.", hi: "कोई भी कमरा चुनें। यह सिर्फ़ सुझाव है।" },
  cleaningNow: { en: "Cleaning now", hi: "अभी सफ़ाई" },
  resume: { en: "Resume", hi: "जारी रखें" },
  noRequests: { en: "No guest requests right now", hi: "अभी मेहमान की कोई माँग नहीं" },
  noRequestsHint: { en: "New requests from your rooms appear here.", hi: "आपके कमरों की नई माँगें यहाँ दिखेंगी।" },
  noRoomsMatch: { en: "No rooms match", hi: "कोई कमरा नहीं मिला" },
  language: { en: "Language", hi: "भाषा" },
  account: { en: "Account", hi: "खाता" },
  back: { en: "Back", hi: "वापस" },
} as const;

export type HkDictKey = keyof typeof dict;

export function makeHkT(lang: HkLang) {
  return {
    lang,
    t: (key: HkDictKey) => dict[key][lang],
    category: (id: string) => ISSUE_CATEGORIES.find((c) => c.id === id)?.[lang] ?? id,
  };
}

export type HkTranslator = ReturnType<typeof makeHkT>;

export function useHkT(): HkTranslator {
  return makeHkT(useHkLang());
}

/** For code outside React render (e.g. the store's sensor toasts). */
export function currentHkT(): HkTranslator {
  return makeHkT(typeof window === "undefined" ? "en" : read());
}

/** "3:07" from milliseconds. */
export function mmss(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/** Greeting key by local hour, e.g. "goodMorning". */
export function greetingKey(): "goodMorning" | "goodAfternoon" | "goodEvening" {
  const h = new Date().getHours();
  if (h < 12) return "goodMorning";
  if (h < 17) return "goodAfternoon";
  return "goodEvening";
}

/** "lastUpdated" is a clock time like "14:32" (no date). Renders "Xm ago"/"Xh ago"/"just now". */
export function timeAgo(lastUpdated: string, t: HkTranslator): string {
  const [h, m] = lastUpdated.split(":").map(Number);
  const then = new Date();
  then.setHours(h ?? 0, m ?? 0, 0, 0);
  const now = new Date();
  let diffMin = Math.round((now.getTime() - then.getTime()) / 60000);
  if (diffMin < 0) diffMin += 24 * 60;
  if (diffMin < 1) return t.t("justNow");
  if (diffMin < 60) return `${diffMin}${t.t("minAgo")}`;
  return `${Math.round(diffMin / 60)}${t.t("hourAgo")}`;
}
