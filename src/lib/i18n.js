// Words on the staff screens in English, Hindi and Odia. Each phone keeps its own language
// (picked once with the 🌐 button); numbers, dates and icons stay the same in every language,
// so a weak reader can still follow a screen by its pictures and numbers.

export const LANGS = [
  { id: 'en', name: 'English' },
  { id: 'hi', name: 'हिंदी' },
  { id: 'or', name: 'ଓଡ଼ିଆ' },
];

const LANG_KEY = 'tashi-lang';

const WORDS = {
  en: {
    appName: 'Tashi Creation',
    production: 'Production',
    salary: 'Salary',
    tabToday: 'Today',
    tabSheet: 'Sheet',
    tabMeter: 'Meter',
    tabBeams: 'Beams',
    tabChallan: 'Challan',
    tabPay: 'Pay',
    tabUpad: 'Upad',
    tabMore: 'More',
    language: 'Language',
    whoPhone: 'Who is using this phone?',
    whoPhoneNote: 'Every change from this phone will show this name.',
    noAccess: 'No access',
    noAccessNote: "This login can't open this app. The master login ticks what each login may do in the P&L app › Setup › Logins.",
    signOut: 'Sign out',
    // The Today checklist
    todayWork: "Today's work",
    yesterday: 'Yesterday',
    today: 'Today',
    allDone: 'All done',
    leftCount: '{n} left',
    done: 'Done',
    notDone: 'Not done',
    jobReading: 'Meter reading',
    jobReadingHelp: 'DGVCL meter, in the morning',
    jobMeters: 'Meters of every loom',
    jobMetersHelp: '{done} of {all} looms',
    jobAttendance: 'Attendance',
    jobAttendanceHelp: '{done} of {all} staff',
    jobBeams: 'Beam finished reports',
    jobBeamsHelp: '{n} waiting',
    jobBeamsNone: 'None waiting',
    jobDesign: 'Design changes',
    jobDesignHelp: 'Changed today, or no change',
    jobChallan: 'Challans',
    jobChallanHelp: 'Written today, or none',
    open: 'Open',
    noChange: 'No change',
    changedDone: 'Changed ✓',
    none: 'None today',
    writtenDone: 'Written ✓',
    undo: 'Undo',
    loomsStopped: 'Looms with no meters',
    loomsStoppedHelp: 'Tap a loom and pick why it did not run.',
    allLoomsRan: 'Every loom has meters.',
    whyStopped: 'Why did {loom} not run?',
    lowMeters: 'Low meters',
    lowMetersHelp: 'Less than half of its usual',
    usual: 'usual {m} m',
    clear: 'Clear',
    saved: 'Saved',
    // Stop reasons
    stop_beam: 'No beam',
    stop_repair: 'Repair',
    stop_worker: 'No worker',
    stop_design: 'Design change',
    stop_power: 'No power',
    stop_yarn: 'No yarn',
    stop_other: 'Other',
  },
  hi: {
    appName: 'Tashi Creation',
    production: 'प्रोडक्शन',
    salary: 'सैलरी',
    tabToday: 'आज',
    tabSheet: 'शीट',
    tabMeter: 'मीटर',
    tabBeams: 'बीम',
    tabChallan: 'चालान',
    tabPay: 'पगार',
    tabUpad: 'उपाड़',
    tabMore: 'और',
    language: 'भाषा',
    whoPhone: 'यह फ़ोन कौन चला रहा है?',
    whoPhoneNote: 'इस फ़ोन से हर बदलाव पर यही नाम दिखेगा।',
    noAccess: 'अनुमति नहीं',
    noAccessNote: 'यह लॉगिन यह ऐप नहीं खोल सकता। मालिक से पूछें।',
    signOut: 'लॉग आउट',
    todayWork: 'आज का काम',
    yesterday: 'कल',
    today: 'आज',
    allDone: 'सब हो गया',
    leftCount: '{n} बाकी',
    done: 'हो गया',
    notDone: 'नहीं हुआ',
    jobReading: 'मीटर रीडिंग',
    jobReadingHelp: 'DGVCL मीटर, सुबह',
    jobMeters: 'हर लूम का मीटर',
    jobMetersHelp: '{all} में से {done} लूम',
    jobAttendance: 'हाज़िरी',
    jobAttendanceHelp: '{all} में से {done} स्टाफ',
    jobBeams: 'बीम खत्म की रिपोर्ट',
    jobBeamsHelp: '{n} बाकी',
    jobBeamsNone: 'कोई बाकी नहीं',
    jobDesign: 'डिज़ाइन बदलना',
    jobDesignHelp: 'आज बदला, या कोई बदलाव नहीं',
    jobChallan: 'चालान',
    jobChallanHelp: 'आज लिखा, या कोई नहीं',
    open: 'खोलें',
    noChange: 'कोई बदलाव नहीं',
    changedDone: 'बदला ✓',
    none: 'आज कोई नहीं',
    writtenDone: 'लिखा ✓',
    undo: 'वापस',
    loomsStopped: 'जिन लूम का मीटर नहीं है',
    loomsStoppedHelp: 'लूम दबाएँ और बताएँ क्यों नहीं चला।',
    allLoomsRan: 'हर लूम का मीटर भरा है।',
    whyStopped: '{loom} क्यों नहीं चला?',
    lowMeters: 'कम मीटर',
    lowMetersHelp: 'रोज़ से आधे से कम',
    usual: 'रोज़ {m} मी',
    clear: 'हटाएँ',
    saved: 'सेव हो गया',
    stop_beam: 'बीम नहीं',
    stop_repair: 'रिपेयर',
    stop_worker: 'कारीगर नहीं',
    stop_design: 'डिज़ाइन बदलना',
    stop_power: 'बिजली नहीं',
    stop_yarn: 'धागा नहीं',
    stop_other: 'और कुछ',
  },
  or: {
    appName: 'Tashi Creation',
    production: 'ପ୍ରଡକ୍ସନ',
    salary: 'ଦରମା',
    tabToday: 'ଆଜି',
    tabSheet: 'ସିଟ୍',
    tabMeter: 'ମିଟର',
    tabBeams: 'ବିମ୍',
    tabChallan: 'ଚାଲାନ',
    tabPay: 'ଦରମା',
    tabUpad: 'ଉପାଡ଼',
    tabMore: 'ଅଧିକ',
    language: 'ଭାଷା',
    whoPhone: 'ଏହି ଫୋନ୍ କିଏ ଚଳାଉଛନ୍ତି?',
    whoPhoneNote: 'ଏହି ଫୋନରୁ ହେଉଥିବା ପ୍ରତ୍ୟେକ ପରିବର୍ତ୍ତନରେ ଏହି ନାମ ଦେଖାଯିବ।',
    noAccess: 'ଅନୁମତି ନାହିଁ',
    noAccessNote: 'ଏହି ଲଗଇନ୍ ଏହି ଆପ୍ ଖୋଲିପାରିବ ନାହିଁ। ମାଲିକଙ୍କୁ ପଚାରନ୍ତୁ।',
    signOut: 'ଲଗ୍ ଆଉଟ୍',
    todayWork: 'ଆଜିର କାମ',
    yesterday: 'ଗତକାଲି',
    today: 'ଆଜି',
    allDone: 'ସବୁ ହୋଇଗଲା',
    leftCount: '{n} ବାକି',
    done: 'ହୋଇଗଲା',
    notDone: 'ହୋଇନାହିଁ',
    jobReading: 'ମିଟର ରିଡିଂ',
    jobReadingHelp: 'DGVCL ମିଟର, ସକାଳେ',
    jobMeters: 'ପ୍ରତ୍ୟେକ ଲୁମ୍‌ର ମିଟର',
    jobMetersHelp: '{all} ରୁ {done} ଲୁମ୍',
    jobAttendance: 'ହାଜିରା',
    jobAttendanceHelp: '{all} ରୁ {done} ଷ୍ଟାଫ୍',
    jobBeams: 'ବିମ୍ ଶେଷ ରିପୋର୍ଟ',
    jobBeamsHelp: '{n} ବାକି',
    jobBeamsNone: 'କିଛି ବାକି ନାହିଁ',
    jobDesign: 'ଡିଜାଇନ୍ ବଦଳ',
    jobDesignHelp: 'ଆଜି ବଦଳିଲା, କିମ୍ବା ବଦଳ ନାହିଁ',
    jobChallan: 'ଚାଲାନ',
    jobChallanHelp: 'ଆଜି ଲେଖାଗଲା, କିମ୍ବା ନାହିଁ',
    open: 'ଖୋଲନ୍ତୁ',
    noChange: 'ବଦଳ ନାହିଁ',
    changedDone: 'ବଦଳିଲା ✓',
    none: 'ଆଜି ନାହିଁ',
    writtenDone: 'ଲେଖାଗଲା ✓',
    undo: 'ଫେରାନ୍ତୁ',
    loomsStopped: 'ଯେଉଁ ଲୁମ୍‌ର ମିଟର ନାହିଁ',
    loomsStoppedHelp: 'ଲୁମ୍ ଦବାନ୍ତୁ ଏବଂ କାହିଁକି ଚାଲିଲା ନାହିଁ ବାଛନ୍ତୁ।',
    allLoomsRan: 'ପ୍ରତ୍ୟେକ ଲୁମ୍‌ର ମିଟର ଅଛି।',
    whyStopped: '{loom} କାହିଁକି ଚାଲିଲା ନାହିଁ?',
    lowMeters: 'କମ୍ ମିଟର',
    lowMetersHelp: 'ସାଧାରଣରୁ ଅଧା ଠାରୁ କମ୍',
    usual: 'ସାଧାରଣ {m} ମି',
    clear: 'ହଟାନ୍ତୁ',
    saved: 'ସେଭ୍ ହୋଇଗଲା',
    stop_beam: 'ବିମ୍ ନାହିଁ',
    stop_repair: 'ମରାମତି',
    stop_worker: 'କାରିଗର ନାହିଁ',
    stop_design: 'ଡିଜାଇନ୍ ବଦଳ',
    stop_power: 'ବିଦ୍ୟୁତ୍ ନାହିଁ',
    stop_yarn: 'ସୂତା ନାହିଁ',
    stop_other: 'ଅନ୍ୟ',
  },
};

export function validLang(id) {
  return LANGS.some((l) => l.id === id) ? id : 'en';
}

export function storedLang() {
  try {
    return validLang(localStorage.getItem(LANG_KEY) || 'en');
  } catch (e) {
    return 'en';
  }
}

export function storeLang(id) {
  try {
    localStorage.setItem(LANG_KEY, validLang(id));
  } catch (e) {
    /* private mode: kept for this visit only */
  }
}

// The words in one language, with {name} filled in. A word missing in Hindi or Odia shows in English.
export function words(lang) {
  const own = WORDS[validLang(lang)];
  return (key, vars) => {
    let s = own[key] ?? WORDS.en[key] ?? key;
    if (vars) for (const [k, v] of Object.entries(vars)) s = s.split('{' + k + '}').join(String(v));
    return s;
  };
}

// Every key that English has, for the tests: Hindi and Odia should have them all.
export const WORD_KEYS = Object.keys(WORDS.en);
export const HAS_WORD = (lang, key) => key in WORDS[validLang(lang)];
