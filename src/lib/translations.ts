/**
 * Platform-wide UI strings, English + Urdu. The Housekeeper mobile app keeps
 * its own dictionary (housekeeper-i18n.ts, en/hi/ur) because a shared floor
 * phone picks its language per-device; everything else — the desktop console
 * follows this one.
 */
export type Lang = "en" | "ur";

export const dict = {
  /* ── Brand & shell ── */
  "app.name": { en: "Marsa Dhahab", ur: "گولڈن سینڈز" },
  "app.tag": { en: "Hotel · Ops", ur: "ہوٹل · آپریشنز" },
  "role.manager": { en: "Manager", ur: "مینیجر" },
  "role.reception": { en: "Reception", ur: "استقبالیہ" },
  "role.housekeeper": { en: "Housekeeper", ur: "ہاؤس کیپر" },
  "nav.propertyBoard": { en: "Property Board", ur: "پراپرٹی بورڈ" },
  "nav.issues": { en: "Issues", ur: "مسائل" },
  "nav.performance": { en: "Performance", ur: "کارکردگی" },
  "nav.availability": { en: "Availability", ur: "دستیابی" },
  "nav.checkIn": { en: "Check-In", ur: "چیک اِن" },
  "nav.reservations": { en: "Reservations", ur: "ریزرویشنز" },
  "nav.housekeeperApp": { en: "Housekeeper App", ur: "ہاؤس کیپر ایپ" },
  "shell.collapse": { en: "Collapse", ur: "سکیڑیں" },
  "shell.rushCount": { en: "{n} rush", ur: "{n} فوری" },
  "shell.searchPlaceholder": {
    en: "Search room, guest or reservation",
    ur: "کمرہ، مہمان یا بکنگ تلاش کریں",
  },
  "shell.noMatch": {
    en: "No rooms or reservations match “{q}”",
    ur: "“{q}” سے کوئی کمرہ یا بکنگ نہیں ملی",
  },
  "shell.inHouse": { en: "In house", ur: "موجود" },
  "shell.expectedAt": { en: "Expected {t}", ur: "متوقع {t}" },

  /* ── Common ── */
  "common.cancel": { en: "Cancel", ur: "منسوخ" },
  "common.rush": { en: "Rush", ur: "فوری" },
  "common.room": { en: "Room", ur: "کمرہ" },
  "common.roomN": { en: "Room {n}", ur: "کمرہ {n}" },
  "common.rooms": { en: "rooms", ur: "کمرے" },
  "common.roomsCount": { en: "{n} rooms", ur: "{n} کمرے" },
  "common.allWings": { en: "All wings", ur: "تمام ونگز" },
  "common.allTypes": { en: "All types", ur: "تمام اقسام" },
  "common.allStatuses": { en: "All statuses", ur: "تمام حیثیتیں" },
  "common.allShifts": { en: "All shifts", ur: "تمام شفٹیں" },
  "common.anyone": { en: "Anyone", ur: "کوئی بھی" },
  "common.unassigned": { en: "Unassigned", ur: "غیر تفویض" },
  "common.eta": { en: "ETA {t}", ur: "متوقع وقت {t}" },
  "common.guests": { en: "guests", ur: "مہمان" },
  "common.nights": { en: "nights", ur: "راتیں" },
  "common.nightsShort": { en: "{n}n", ur: "{n} راتیں" },
  "common.open": { en: "Open", ur: "کھلے" },
  "common.all": { en: "All", ur: "سب" },
  "common.resolved": { en: "Resolved", ur: "حل شدہ" },
  "common.withMaintenance": { en: "With maintenance", ur: "مرمت میں" },
  "common.morning": { en: "Morning", ur: "صبح" },
  "common.evening": { en: "Evening", ur: "شام" },
  "common.shift": { en: "shift", ur: "شفٹ" },
  "common.shiftN": { en: "{s} shift", ur: "{s} شفٹ" },
  "common.updated": { en: "Updated {t}", ur: "اپڈیٹ {t}" },
  "common.vip": { en: "VIP", ur: "وی آئی پی" },
  "common.occupied": { en: "Occupied", ur: "مقبوضہ" },
  "common.vacant": { en: "Vacant", ur: "خالی" },
  "common.min": { en: "min", ur: "منٹ" },
  "common.severity.high": { en: "high", ur: "زیادہ" },
  "common.severity.medium": { en: "medium", ur: "درمیانہ" },
  "common.severity.low": { en: "low", ur: "کم" },

  /* ── Room status & flags ── */
  "status.dirty": { en: "Dirty", ur: "گندا" },
  "status.dirty.short": { en: "Dirty", ur: "گندا" },
  "status.in_progress": { en: "In Progress", ur: "صفائی جاری" },
  "status.in_progress.short": { en: "In Prog.", ur: "جاری" },
  "status.clean": { en: "Clean, awaiting AI photo", ur: "صاف، AI تصویر باقی" },
  "status.clean.short": { en: "Awaiting insp.", ur: "معائنہ باقی" },
  "status.inspected": { en: "Inspected / Ready", ur: "معائنہ شدہ / تیار" },
  "status.inspected.short": { en: "Ready", ur: "تیار" },
  "flag.ooo": { en: "Out of Order", ur: "ناکارہ" },
  "flag.oos": { en: "Out of Service", ur: "غیر فعال" },
  "flag.dnd": { en: "Do Not Disturb", ur: "خلل نہ ڈالیں" },
  "flag.dnd.short": { en: "DND", ur: "DND" },

  /* ── Room types, views, wings ── */
  "type.Standard": { en: "Standard", ur: "اسٹینڈرڈ" },
  "type.Deluxe": { en: "Deluxe", ur: "ڈیلکس" },
  "type.Suite": { en: "Suite", ur: "سوئٹ" },
  "view.gulf": { en: "Gulf View", ur: "خلیج منظر" },
  "view.garden": { en: "Garden View", ur: "باغ منظر" },
  "view.courtyard": { en: "Courtyard View", ur: "صحن منظر" },
  "wing.1": { en: "Marina Wing", ur: "مارینا ونگ" },
  "wing.2": { en: "Lagoon Wing", ur: "لگون ونگ" },
  "wing.3": { en: "Palm Wing", ur: "پام ونگ" },
  "wing.4": { en: "Dune Wing", ur: "ڈیون ونگ" },
  "wing.5": { en: "Oasis Wing", ur: "اوایسس ونگ" },

  /* ── Property Board ── */
  "pb.title": { en: "Property Board", ur: "پراپرٹی بورڈ" },
  "pb.subtitle": {
    en: "{total} rooms · {shown} shown · {rush} rush flagged",
    ur: "{total} کمرے · {shown} دکھائے گئے · {rush} فوری",
  },
  "pb.ofProperty": { en: "{n}% of property", ur: "پراپرٹی کا {n}٪" },
  "pb.wing": { en: "Wing", ur: "ونگ" },
  "pb.status": { en: "Status", ur: "حیثیت" },
  "pb.attendant": { en: "Attendant", ur: "ملازم" },
  "pb.rushOnly": { en: "Rush only", ur: "صرف فوری" },

  /* ── Assign panel ── */
  "ap.subtitle": {
    en: "{wing} · {type} · updated {t}",
    ur: "{wing} · {type} · اپڈیٹ {t}",
  },
  "ap.assign": { en: "Assign room", ur: "کمرہ سونپیں" },
  "ap.reassign": { en: "Reassign room", ur: "کمرہ دوبارہ سونپیں" },
  "ap.housekeeper": { en: "Housekeeper", ur: "ہاؤس کیپر" },
  "ap.openRooms": {
    en: "{shift} shift · {n} open {rooms}",
    ur: "{shift} شفٹ · {n} کھلے کمرے",
  },
  "ap.openRooms.one": { en: "room", ur: "" },
  "ap.openRooms.other": { en: "rooms", ur: "" },
  "ap.overrideStatus": { en: "Override status", ur: "حیثیت بدلیں" },
  "ap.flags": { en: "Flags", ur: "نشانات" },
  "ap.openIssues": { en: "Open issues", ur: "کھلے مسائل" },
  "ap.activity": { en: "Activity", ur: "سرگرمی" },
  "ap.toastAssigned": {
    en: "Room {n} assigned to {name}",
    ur: "کمرہ {n} {name} کو سونپا گیا",
  },
  "ap.toastMarked": {
    en: "Room {n} marked {status}",
    ur: "کمرہ {n} کی حیثیت: {status}",
  },
  "ap.toastRush": { en: "Room {n} flagged Rush", ur: "کمرہ {n} فوری کر دیا گیا" },
  "ap.toastUnrush": {
    en: "Rush flag removed from Room {n}",
    ur: "کمرہ {n} سے فوری نشان ہٹا دیا گیا",
  },
  "ap.toastFlag": {
    en: "{flag} {action} Room {n}",
    ur: "کمرہ {n}: {flag} {action}",
  },
  "ap.flagAdded": { en: "added to", ur: "لگایا گیا" },
  "ap.flagCleared": { en: "cleared from", ur: "ہٹایا گیا" },

  /* ── Availability ── */
  "av.title": { en: "Availability Board", ur: "دستیابی بورڈ" },
  "av.subtitle": {
    en: "Out of Order and Out of Service rooms are excluded from the sellable count",
    ur: "ناکارہ اور غیر فعال کمرے فروخت کے شمار میں شامل نہیں",
  },
  "av.showAll": { en: "Showing all statuses", ur: "تمام حیثیتیں دکھائی جا رہی ہیں" },
  "av.readyOnly": { en: "Ready rooms only", ur: "صرف تیار کمرے" },
  "av.sellableNow": { en: "Rooms sellable now", ur: "ابھی فروخت کے قابل کمرے" },
  "av.of": { en: "of", ur: "میں سے" },
  "av.blocked": { en: "{n} blocked", ur: "{n} بلاک" },
  "av.roomType": { en: "Room type", ur: "کمرے کی قسم" },
  "av.listed": { en: "{n} rooms listed", ur: "{n} کمرے درج" },
  "av.noMatch": { en: "No rooms match", ur: "کوئی کمرہ نہیں ملا" },
  "av.noMatchBody": {
    en: "Widen the filters or switch to all statuses.",
    ur: "فلٹر وسیع کریں یا تمام حیثیتیں منتخب کریں۔",
  },
  "av.col.room": { en: "Room", ur: "کمرہ" },
  "av.col.wing": { en: "Wing", ur: "ونگ" },
  "av.col.type": { en: "Type", ur: "قسم" },
  "av.col.view": { en: "View", ur: "منظر" },
  "av.col.status": { en: "Status", ur: "حیثیت" },
  "av.col.flags": { en: "Flags", ur: "نشانات" },
  "av.col.eta": { en: "ETA", ur: "وقت" },
  "av.col.sellable": { en: "Sellable", ur: "فروخت" },

  /* ── Check-In ── */
  "ci.title": { en: "Check-In", ur: "چیک اِن" },
  "ci.subtitle": {
    en: "Only Inspected / Ready rooms can be assigned — everything else is shown with its real status",
    ur: "صرف معائنہ شدہ / تیار کمرے دیے جا سکتے ہیں — باقی اپنی اصل حیثیت کے ساتھ دکھائے گئے ہیں",
  },
  "ci.lookup": { en: "Reservation lookup", ur: "بکنگ تلاش" },
  "ci.searchPh": {
    en: "Guest name or reservation code",
    ur: "مہمان کا نام یا بکنگ کوڈ",
  },
  "ci.noRes": { en: "No reservation found", ur: "کوئی بکنگ نہیں ملی" },
  "ci.selectRes": { en: "Select a reservation", ur: "بکنگ منتخب کریں" },
  "ci.selectResBody": {
    en: "Pick a guest on the left to choose a room and complete check-in.",
    ur: "کمرہ منتخب کرنے اور چیک اِن مکمل کرنے کے لیے مہمان چنیں۔",
  },
  "ci.checkedInTo": { en: "Checked in to {room}", ur: "کمرہ {room} میں چیک اِن" },
  "ci.onlyType": { en: "{type} only", ur: "صرف {type}" },
  "ci.allAlternates": { en: "All alternates", ur: "تمام متبادل" },
  "ci.readyOf": {
    en: "{ready} ready of {total} shown",
    ur: "{total} میں سے {ready} تیار",
  },
  "ci.notReady": { en: "Room {n} is not ready", ur: "کمرہ {n} تیار نہیں" },
  "ci.assignedTo": { en: "Assigned to {name}", ur: "{name} کو سونپا گیا" },
  "ci.flagRush": { en: "Flag as Rush", ur: "فوری نشان لگائیں" },
  "ci.rushActive": { en: "Rush flag active — remove", ur: "فوری نشان فعال — ہٹائیں" },
  "ci.offerAlternate": { en: "Offer alternate room", ur: "متبادل کمرہ پیش کریں" },
  "ci.rushNote": {
    en: "Rush flags appear immediately on the housekeeper's phone and the manager's Property Board.",
    ur: "فوری نشان فوراً ہاؤس کیپر کے فون اور مینیجر کے پراپرٹی بورڈ پر ظاہر ہوتا ہے۔",
  },
  "ci.readyMsg": {
    en: "Room {n} is inspected and ready.",
    ur: "کمرہ {n} معائنہ شدہ اور تیار ہے۔",
  },
  "ci.cannotAssign": {
    en: "Room {n} cannot be assigned yet.",
    ur: "کمرہ {n} ابھی نہیں دیا جا سکتا۔",
  },
  "ci.chooseReady": {
    en: "Choose a ready room to continue.",
    ur: "جاری رکھنے کے لیے تیار کمرہ چنیں۔",
  },
  "ci.checkGuestIn": { en: "Check Guest In", ur: "مہمان کو چیک اِن کریں" },
  "ci.toastRush": {
    en: "Room {n} flagged Rush — housekeeper notified",
    ur: "کمرہ {n} فوری — ہاؤس کیپر کو مطلع کر دیا گیا",
  },
  "ci.toastCheckedIn": {
    en: "{name} checked in to Room {n}",
    ur: "{name} کمرہ {n} میں چیک اِن ہو گئے",
  },
  "ci.toastWelcome": {
    en: "Welcome them in — have a great stay!",
    ur: "خوش آمدید کہیں — اچھا قیام ہو!",
  },
  "ci.arriving": {
    en: "arriving {date} at {t}",
    ur: "آمد {date} بوقت {t}",
  },
  "ci.resLine": {
    en: "{code} · {type} · {nights} nights · {guests} guests",
    ur: "{code} · {type} · {nights} راتیں · {guests} مہمان",
  },
  "ci.in": { en: "In", ur: "موجود" },

  /* ── Reservations ── */
  "res.title": { en: "Reservations", ur: "ریزرویشنز" },
  "res.subtitle": {
    en: "Early check-in and late checkout changes reprioritise the housekeeping order for that room",
    ur: "جلد چیک اِن اور دیر سے چیک آؤٹ کی تبدیلی اس کمرے کی صفائی کی ترتیب بدل دیتی ہے",
  },
  "res.arrivalsToday": { en: "Arrivals today", ur: "آج کی آمد" },
  "res.inHouse": { en: "In house", ur: "موجود مہمان" },
  "res.lateCheckouts": { en: "Late checkouts", ur: "دیر سے چیک آؤٹ" },
  "res.arrivals": { en: "Arrivals", ur: "آمد" },
  "res.expectedCheckIn": { en: "Expected check-in", ur: "متوقع چیک اِن" },
  "res.expectedCheckOut": { en: "Expected check-out", ur: "متوقع چیک آؤٹ" },
  "res.earlyHint": {
    en: "Early arrival — room prioritised",
    ur: "جلد آمد — کمرہ ترجیح پر",
  },
  "res.lateHint": {
    en: "Late checkout — clean scheduled later",
    ur: "دیر سے چیک آؤٹ — صفائی بعد میں",
  },
  "res.timesUpdated": {
    en: "Times updated and sent to housekeeping",
    ur: "اوقات اپڈیٹ ہو کر ہاؤس کیپنگ کو بھجوا دیے گئے",
  },
  "res.removeRush": { en: "Remove rush flag", ur: "فوری نشان ہٹائیں" },
  "res.flagRush": { en: "Flag room as Rush", ur: "کمرہ فوری کریں" },
  "res.update": { en: "Update reservation", ur: "بکنگ اپڈیٹ کریں" },
  "res.toastUpdated": { en: "{name}'s times updated", ur: "{name} کے اوقات اپڈیٹ ہو گئے" },
  "res.toastDesc": {
    en: "Housekeeping priority order refreshed",
    ur: "ہاؤس کیپنگ ترجیحی ترتیب تازہ ہو گئی",
  },
  "res.expected": { en: "expected", ur: "متوقع" },

  /* ── Issue Triage ── */
  "iss.title": { en: "Issue Triage", ur: "مسائل کی ترتیب" },
  "iss.subtitle": {
    en: "Reported from the housekeeping mobile app during cleaning rounds",
    ur: "صفائی کے دوران ہاؤس کیپنگ موبائل ایپ سے رپورٹ شدہ",
  },
  "iss.resolvedToday": { en: "Resolved today", ur: "آج حل ہوئے" },
  "iss.allIssues": { en: "All issues", ur: "تمام مسائل" },
  "iss.nothingHere": { en: "Nothing here", ur: "یہاں کچھ نہیں" },
  "iss.noMatch": { en: "No issues match this filter.", ur: "اس فلٹر سے کوئی مسئلہ نہیں ملا۔" },
  "iss.clearOos": { en: "Clear Out of Service", ur: "غیر فعال ہٹائیں" },
  "iss.clearOoo": { en: "Clear Out of Order", ur: "ناکارہ ہٹائیں" },
  "iss.assignMaintenance": { en: "Assign to maintenance", ur: "مرمت کو سونپیں" },
  "iss.markResolved": { en: "Mark resolved", ur: "حل شدہ کریں" },
  "iss.reopen": { en: "Reopen", ur: "دوبارہ کھولیں" },
  "iss.toastOos": { en: "Room {n} marked Out of Service", ur: "کمرہ {n} غیر فعال کر دیا گیا" },
  "iss.toastOosClear": {
    en: "Room {n} cleared from Out of Service",
    ur: "کمرہ {n} غیر فعال سے ہٹایا گیا",
  },
  "iss.toastOoo": { en: "Room {n} marked Out of Order", ur: "کمرہ {n} ناکارہ کر دیا گیا" },
  "iss.toastOooClear": {
    en: "Room {n} cleared from Out of Order",
    ur: "کمرہ {n} ناکارہ سے ہٹایا گیا",
  },
  "iss.toastAssigned": {
    en: "“{title}” assigned to maintenance",
    ur: "“{title}” مرمت کو سونپا گیا",
  },
  "iss.toastResolved": { en: "“{title}” marked resolved", ur: "“{title}” حل شدہ" },

  /* ── Performance (desktop) ── */
  "perf.title": { en: "Performance", ur: "کارکردگی" },
  "perf.subtitle": {
    en: "Aggregate shift metrics and AI inspection scores. No public ranking — per-attendant data is manager-only.",
    ur: "مجموعی شفٹ اعداد اور AI معائنہ اسکور۔ کوئی عوامی درجہ بندی نہیں — تفصیل صرف مینیجر کے لیے۔",
  },
  "perf.roomsCompleted": { en: "Rooms completed", ur: "مکمل کمرے" },
  "perf.ofAssigned": { en: "{n}% of assigned", ur: "تفویض شدہ کا {n}٪" },
  "perf.avgTime": { en: "Avg time per room", ur: "اوسط وقت فی کمرہ" },
  "perf.target": { en: "Target 28 min", ur: "ہدف 28 منٹ" },
  "perf.onTime": { en: "On-time completion", ur: "بروقت تکمیل" },
  "perf.onTimeHint": {
    en: "Against expected ready time",
    ur: "متوقع وقت کے مقابلے میں",
  },
  "perf.passRate": { en: "AI inspection pass rate", ur: "AI معائنہ پاس شرح" },
  "perf.passRateHint": { en: "Passed on first photo", ur: "پہلی تصویر پر پاس" },
  "perf.perAttendant": { en: "Per-attendant detail", ur: "فی ملازم تفصیل" },
  "perf.refOnly": {
    en: "{shift} shift · reference only, not a leaderboard",
    ur: "{shift} شفٹ · صرف حوالہ، درجہ بندی نہیں",
  },
  "perf.supOnly": {
    en: "Manager only — not shown to housekeepers",
    ur: "صرف مینیجر — ہاؤس کیپرز کو نہیں دکھایا جاتا",
  },
  "perf.col.attendant": { en: "Attendant", ur: "ملازم" },
  "perf.col.roomsCompleted": { en: "Rooms completed", ur: "مکمل کمرے" },
  "perf.col.avgTime": { en: "Avg time", ur: "اوسط وقت" },
  "perf.col.onTime": { en: "On-time", ur: "بروقت" },
  "perf.col.passRate": { en: "Pass rate", ur: "پاس شرح" },
  "perf.col.openNow": { en: "Open now", ur: "ابھی کھلے" },
  "perf.minN": { en: "{n} min", ur: "{n} منٹ" },

  /* ── Guest request types ── */
  "req.towels": { en: "Towels", ur: "تولیے" },
  "req.amenities": { en: "Amenities", ur: "سہولتیں" },
  "req.late_checkout": { en: "Late checkout", ur: "دیر سے چیک آؤٹ" },
  "req.housekeeping": { en: "Housekeeping", ur: "ہاؤس کیپنگ" },
  "req.other": { en: "Other", ur: "دیگر" },
} as const;

export type DictKey = keyof typeof dict;
