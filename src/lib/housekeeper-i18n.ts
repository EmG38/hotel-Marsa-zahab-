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
    en: "Take one photo from the door. AI checks every point and marks the room ready.",
    hi: "दरवाज़े से एक फ़ोटो लें। AI हर बिंदु जाँचकर कमरे को तैयार कर देगा।",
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
