// MUSLIM SUPPORT JAPAN — コーランを読む画面（2027-01）
// index.html が、「コーラン」か「ドゥアー」のページを開いたときに読み込む（quranHtml・duaHtml → qrxLoad）。直したら、index.html の QRX_VER を1つ上げる。
// ドゥアー: /dua/q.js（本文）・/dua/t-<言葉>.js（訳）= 上と同じ本文・訳から、ドゥアーのページで使う節だけを、まるごと、そのまま写したもの（tools/dua/build.js）。
// 本文: /quran/s001.js … s114.js = Tanzil Quran Text (Uthmani, Version 1.1)。tools/quran/build.js が、もとの文を、章ごとに分けただけのもの。
//   本文は、1文字も変えない（Tanzil の決まり。仕様書の決まり）。このファイルは、本文を「読んで、そのまま画面に置く」だけ。正規化・置きかえ・並べかえは、しない。
// 文字: /fonts/amiri-quran.woff2 = Amiri Quran（SIL Open Font License 1.1。fonts/OFL-AmiriQuran.txt）。本文で使う69種類の文字が、ぜんぶ入っている。
// この端末の中にだけ、しまうもの（サーバーには、送らない）:
//   car-qbm-<利用者>（しおり）・car-qlast-<利用者>（最後に読んだ所）・car-qfs（文字の大きさ）・car-qoff（全部の章を保存した印）・car-qtr（訳の言葉）・car-qrc（朗読の読み手）
// 朗読: 音声は、Quran Foundation が動かしている EveryAyah（https://everyayah.com）から、▶ を押したときに、節ごとに、流すだけ。
//   このアプリのサーバーにも、この端末にも、音声の写しは、置かない（sw.js は、よそのサイトのファイルを、しまわない）。
//   決まり（Quran Foundation Developer Terms, 2026-12-28 版。https://api-docs.quran.foundation/legal/developer-terms/）:
//   「Credit Quran Foundation and the reciter, keep downloaded files no longer than 1 week …, and do not rehost them.」
(function(root){
"use strict";
var SIZES = [20, 24, 28, 32, 38, 44, 52], SIZE0 = 2, BM_MAX = 100, NO_BSM = { 1:1, 9:1 }, FONT_VER = 1;

// ---------- 計算だけ（node の試験でも使う） ----------
// 章のはじめの節の、頭の「ビスミッラー」（4語）と、残りに分ける。見せ方のためだけ: [0] + " " + [1] が、もとの文と同じ（文字は、変えない・並べかえない）。
// 第1章（ビスミッラーが、第1節そのもの）と、第9章（ビスミッラーが、ない）は、分けない。
function split(s, text){
  if(NO_BSM[s]) return null;
  var i = -1, k; for(k = 0; k < 4; k++){ i = text.indexOf(" ", i + 1); if(i < 0) return null; }
  return [text.slice(0, i), text.slice(i + 1)];
}
function okS(s){ return typeof s === "number" && s === Math.floor(s) && s >= 1 && s <= 114; }
function okA(a, max){ return typeof a === "number" && a === Math.floor(a) && a >= 1 && a <= (max || 286); }
// しまってあるしおり（こわれていても、落ちない）: [[章, 節, 時刻], …]。新しい順。counts = 章ごとの節の数
function bmClean(v, counts){
  var out = [], seen = {}; if(!Array.isArray(v)) return out;
  v.forEach(function(x){
    if(!Array.isArray(x)) return; var s = Number(x[0]), a = Number(x[1]), t = Number(x[2]); if(!(t > 0)) t = 0;
    if(!okS(s) || !okA(a, counts ? counts[s - 1] : 286)) return;
    var k = s + ":" + a; if(seen[k]) return; seen[k] = 1; out.push([s, a, t]);
  });
  out.sort(function(p, q){ return q[2] - p[2] || p[0] - q[0] || p[1] - q[1]; });
  return out.slice(0, BM_MAX);
}
function bmHas(list, s, a){ return list.some(function(x){ return x[0] === s && x[1] === a; }); }
// つける・外す。いっぱい（BM_MAX）のときは、つけない
function bmToggle(list, s, a, now){
  if(bmHas(list, s, a)) return { list:list.filter(function(x){ return !(x[0] === s && x[1] === a); }), on:false, full:false };
  if(list.length >= BM_MAX) return { list:list, on:false, full:true };
  return { list:[[s, a, now]].concat(list), on:true, full:false };
}
function lastClean(v, counts){
  if(!v || typeof v !== "object") return null; var s = Number(v.s), a = Number(v.a), t = Number(v.t);
  if(!okS(s) || !okA(a, counts ? counts[s - 1] : 286)) return null; return { s:s, a:a, t: t > 0 ? t : 0 };
}
function sizeClean(v){ var n = (v === null || v === undefined || v === "") ? NaN : Number(v); return (n === Math.floor(n) && n >= 0 && n < SIZES.length) ? n : SIZE0; }
function pad(n){ return ("00" + n).slice(-3); }
// 訳（意味）の一覧。QuranEnc.com（https://quranenc.com）の訳を、変えずに、そのまま使う（tools/quran/tr-build.js が /qtr/<言葉>-001.js … に分ける）。
// key = QuranEnc の訳の名前 / ver = 版 / title = QuranEnc の一覧の題名（そのまま。訳した人・出した所が入っている）/ name = えらぶ欄の名前
// tag = 画面の lang の印（ウズベク語の訳は、キリル文字）/ mb = 114章ぶんの大きさ（MB。試験が、本当の大きさと合うかを見る）
// マレー語の訳は、QuranEnc.com に、ない（2027-01）。
var TRS = [
  { lang:"ja", key:"japanese_saeedsato", ver:"1.0.13", title:"Japanese Translation - Saeed Sato", name:"日本語", dir:"ltr", tag:"ja", mb:"2.8" },
  { lang:"en", key:"english_saheeh", ver:"1.1.2", title:"English Translation - Noor International Center", name:"English", dir:"ltr", tag:"en", mb:"1.2" },
  { lang:"id", key:"indonesian_affairs", ver:"1.0.1", title:"Indonesian Translation - Ministry of Religious Affairs", name:"Bahasa Indonesia", dir:"ltr", tag:"id", mb:"1.4" },
  { lang:"ur", key:"urdu_junagarhi", ver:"1.1.3", title:"Urdu Translation - Muhammad Junagarhi", name:"اردو", dir:"rtl", tag:"ur", mb:"6.0" },
  { lang:"bn", key:"bengali_rwwad", ver:"1.1.4", title:"Bengali Translation - Rowwad Translation Center", name:"বাংলা", dir:"ltr", tag:"bn", mb:"3.0" },
  { lang:"tr", key:"turkish_rwwad", ver:"1.0.4", title:"Turkish Translation - Rowwad Translation Center", name:"Türkçe", dir:"ltr", tag:"tr", mb:"1.1" },
  { lang:"fa", key:"persian_ih", ver:"1.1.3", title:"Persian Translation - Rowwad Translation Center", name:"فارسی", dir:"rtl", tag:"fa", mb:"1.7" },
  { lang:"uz", key:"uzbek_rwwad", ver:"1.0.5", title:"Uzbek Translation - Rowwad Translation Center", name:"Ўзбекча", dir:"ltr", tag:"uz-Cyrl", mb:"1.6" }
], TRF = 1;   // TRF = /qtr/ のファイルの形の番号（形を変えたら、1つ上げる）
function trFind(l){ for(var i = 0; i < TRS.length; i++) if(TRS[i].lang === l) return TRS[i]; return null; }
// どの訳を出すか。stored = しまってある えらび（"" = 訳なし）。まだ えらんでいない人は、アプリの言葉の訳（あれば）
function trPick(stored, appLang){
  if(stored === "") return "";
  if(typeof stored === "string" && trFind(stored)) return stored;
  return trFind(appLang) ? appLang : "";
}
// 読み込んだ訳のファイルの形を、確かめる（節の数が合う・版が合う・訳が、からでない）
function trGood(d, tr, n){
  return !!d && !!tr && d.v === tr.ver && Array.isArray(d.t) && Array.isArray(d.f) && d.t.length === n && d.f.length === n
    && d.t.every(function(x){ return typeof x === "string" && x.length > 0; }) && d.f.every(function(x){ return typeof x === "string"; });
}

// ---------- 朗読（音声）。計算だけ ----------
// dir = EveryAyah のフォルダの名前。どのフォルダにも、6,236 節のファイル（章3けた＋節3けた .mp3）が、ぜんぶある（tools/quran/au-check.js で確かめる）。
// 読み方は、どれも、ハフス（EveryAyah の一覧で、ワルシュなどは、別の名前になっている）。name = 読み手の名前 / ar = アラビア文字の名前
var AU_BASE = "https://everyayah.com/data/", AU_SITE = "https://everyayah.com/";
var RCS = [
  { id:"alafasy", dir:"Alafasy_64kbps", name:"Mishary Rashid Alafasy", ar:"مشاري راشد العفاسي" },
  { id:"husary", dir:"Husary_64kbps", name:"Mahmoud Khalil Al-Husary", ar:"محمود خليل الحصري" },
  { id:"basit", dir:"Abdul_Basit_Murattal_64kbps", name:"Abdul Basit Abdus Samad", ar:"عبد الباسط عبد الصمد" },
  { id:"minshawi", dir:"Minshawy_Murattal_128kbps", name:"Mohamed Siddiq Al-Minshawi", ar:"محمد صديق المنشاوي" },
  { id:"sudais", dir:"Abdurrahmaan_As-Sudais_64kbps", name:"Abdur-Rahman As-Sudais", ar:"عبد الرحمن السديس" }
];
function rcFind(id){ for(var i = 0; i < RCS.length; i++) if(RCS[i].id === id) return RCS[i]; return null; }
function rcPick(stored){ return (typeof stored === "string" && rcFind(stored)) ? stored : RCS[0].id; }   // えらんでいない・こわれているときは、はじめの読み手
// 節の音声の場所。a = 0 は、章のはじめのビスミッラー（第1章の第1節＝ビスミッラーの録音を使う）。n = その章の節の数
function auUrl(id, s, a, n){
  var r = rcFind(id); if(!r || !okS(s) || !(a === 0 ? !NO_BSM[s] : okA(a, n || 286))) return "";
  return AU_BASE + r.dir + "/" + (a === 0 ? "001001" : pad(s) + pad(a)) + ".mp3";
}
// 流しはじめる所: 第1節から流すときは、先に、ビスミッラー（0）。第1章（第1節がビスミッラー）と、第9章（ビスミッラーが、ない）は、そのまま
function auFirst(s, a){ return (a === 1 && !NO_BSM[s]) ? 0 : a; }
// 次に流す節。章の終わりなら -1
function auNext(a, n){ return (a >= 0 && a < n) ? a + 1 : -1; }
// 前の節。第1節の前は、ビスミッラー（0）。それより前は、ない（-1）
function auPrev(s, a){ if(!(a >= 1)) return -1; if(a === 1) return NO_BSM[s] ? -1 : 0; return a - 1; }

// ---------- ドゥアー（コーランの中の、祈りの言葉）。計算だけ ----------
// k = 話題（名前は QRL の duaT_<k>）/ v = 節（"章:節" か "章:節-節"）。節は、まるごと、変えずに出す（切らない）。
// どの節をのせるか・どう分けるかは、このアプリが決めた（本文と訳は、出どころのまま）。
// 直したら、node tools/dua/build.js を動かして（/dua/ のファイルを作り直す）、DUA_VER を1つ上げる。
var DUAS = [
  { k:"guide",   v:["1:1-7", "3:8", "18:10", "2:127-128", "3:53", "12:101"] },
  { k:"forgive", v:["7:23", "2:285-286", "3:16", "23:109", "23:118", "28:16", "21:87", "59:10", "66:8", "11:47"] },
  { k:"both",    v:["2:201", "3:191-194", "25:65-66"] },
  { k:"family",  v:["17:24", "14:40-41", "25:74", "3:38", "37:100", "21:89"] },
  { k:"know",    v:["20:114", "20:25-28", "26:83-85"] },
  { k:"hard",    v:["7:126", "21:83", "28:24", "3:173", "9:129"] },
  { k:"thanks",  v:["27:19", "46:15"] },
  { k:"travel",  v:["43:13-14", "11:41", "23:29", "17:80"] },
  { k:"refuge",  v:["23:97-98", "113:1-5", "114:1-6"] }
], DUA_VER = 1;
function duaRef(x){
  var m = /^([1-9]\d{0,2}):([1-9]\d{0,2})(?:-([1-9]\d{0,2}))?$/.exec(String(x)); if(!m) return null;
  var s = Number(m[1]), a = Number(m[2]), b = m[3] ? Number(m[3]) : a;
  return (okS(s) && a <= 286 && b <= 286 && b >= a && !(m[3] && b === a)) ? { s:s, a:a, b:b, id:s + "_" + a } : null;
}
// のせる節の鍵（"章:節"）を、出てくる順に、ぜんぶ
function duaKeys(){
  var out = [], seen = {};
  DUAS.forEach(function(g){ g.v.forEach(function(x){ var r = duaRef(x); if(!r) return; for(var a = r.a; a <= r.b; a++){ var k = r.s + ":" + a; if(!seen[k]){ seen[k] = 1; out.push(k); } } }); });
  return out;
}
// 読み込んだファイルの形を、確かめる（鍵が、ぜんぶある・からでない・訳は、版が合う）
function duaGood(d){ return !!d && typeof d === "object" && duaKeys().every(function(k){ return typeof d[k] === "string" && d[k].length > 0; }); }
function duaTGood(d, tr){
  return !!d && !!tr && d.v === tr.ver && !!d.t && !!d.f && typeof d.t === "object" && typeof d.f === "object"
    && duaKeys().every(function(k){ return typeof d.t[k] === "string" && d.t[k].length > 0 && typeof d.f[k] === "string"; });
}
// 朗読の順番: [[章, 節], …]。第1節からで、ビスミッラーのある章は、先に [章, 0]（読む画面と同じ）
function duaQueue(r){ var q = []; if(auFirst(r.s, r.a) === 0) q.push([r.s, 0]); for(var a = r.a; a <= r.b; a++) q.push([r.s, a]); return q; }

// ---------- 言葉（10の言葉） ----------
var QRL = {
ja:{ cont:"前回の続き", ayah:"{n}節", bms:"しおり", bmAdd:"しおりをつける", bmDel:"しおりを外す", bmHint:"節の横の印を押すと、しおりになります。しおりと、読んだ所は、このスマホの中だけに残ります。", bmFull:"しおりは、{n}個までです。古いしおりを外してください。", fs:"文字の大きさ", fsS:"小さく", fsL:"大きく", go:"節の番号", goBtn:"行く", back:"章の一覧", prev:"前の章", next:"次の章", ext:"訳・朗読（Quran.com）", src:"本文は、Tanzil Quran Text（Uthmani, Version 1.1）です。変えずに、そのまま出しています。", off:"全部の章を、このスマホに保存する", offSub:"電波がない所でも、読めるようになります（約1.6MB）。", offRun:"保存しています… {a} / {b}", offDone:"保存しました。電波がなくても、全部の章を読めます。", offErr:"保存できませんでした。電波のよい所で、もう一度ためしてください。", bad:"本文を、正しく読み込めませんでした。もう一度ためしてください。", tr:"訳", trNone:"訳なし", trErr:"訳を読み込めませんでした。", fn:"注", trSrc:"訳は、QuranEnc.com の「{t}」（版 {v}）です。変えずに、そのまま出しています。", trTell:"訳について気づいたことは、QuranEnc.com にお知らせください。", offT:"訳（{l}）も、このスマホに保存する（約{n}MB）", au:"読み手", auBar:"朗読", auPlay:"朗読を聞く", auStop:"朗読を止める", auPause:"一時停止", auResume:"つづきを流す", auPrev:"前の節", auNext:"次の節", auFrom:"ここから朗読を流す", auHint:"節の番号を押すと、そこから朗読が流れます。朗読は、データ通信を使います（Wi‑Fi がおすすめです）。", auErr:"音声を読み込めませんでした。電波を確かめて、▶ を押してください。", auSrc:"朗読: {r}。音声は、Quran Foundation（EveryAyah）のものを、そのまま流しています。", duaLead:"コーランの中にある、祈りの言葉（ドゥアー）です。節は、まるごと、変えずに出しています。", duaNote:"どの節をのせるか、どう分けるかは、このアプリがえらびました。アラビア語の本文と訳は、出どころのものを、そのまま使っています。", duaHint:"▶ を押すと、その節の朗読が流れます。朗読は、データ通信を使います。", duaOpen:"読む画面で開く", duaNav:"話題をえらぶ", duaLink:"コーランの中の祈りの言葉（ドゥアー）", duaT_guide:"導きと信仰", duaT_forgive:"ゆるしと慈悲", duaT_both:"この世と来世のよいこと", duaT_family:"親・家族・子ども", duaT_know:"知識と、ことば", duaT_hard:"苦しいとき・アッラーにまかせる", duaT_thanks:"感謝", duaT_travel:"乗り物・旅", duaT_refuge:"守りを願う" },
en:{ cont:"Continue reading", ayah:"Verse {n}", bms:"Bookmarks", bmAdd:"Add bookmark", bmDel:"Remove bookmark", bmHint:"Tap the mark beside a verse to bookmark it. Bookmarks and your last-read place are kept only on this phone.", bmFull:"You can keep up to {n} bookmarks. Please remove an old one.", fs:"Text size", fsS:"Smaller", fsL:"Larger", go:"Verse number", goBtn:"Go", back:"Surah list", prev:"Previous surah", next:"Next surah", ext:"Translations & recitation (Quran.com)", src:"The text is Tanzil Quran Text (Uthmani, Version 1.1), shown exactly as published, without changes.", off:"Save all surahs on this phone", offSub:"You can then read without a connection (about 1.6 MB).", offRun:"Saving… {a} / {b}", offDone:"Saved. You can read every surah without a connection.", offErr:"Could not save. Please try again where the connection is good.", bad:"The text could not be loaded correctly. Please try again.", tr:"Translation", trNone:"No translation", trErr:"The translation could not be loaded.", fn:"Notes", trSrc:"The translation is “{t}” (version {v}) from QuranEnc.com, shown without changes.", trTell:"If you notice anything about the translation, please tell QuranEnc.com.", offT:"Also save the translation ({l}) on this phone (about {n} MB)", au:"Reciter", auBar:"Recitation", auPlay:"Listen", auStop:"Stop recitation", auPause:"Pause", auResume:"Resume", auPrev:"Previous verse", auNext:"Next verse", auFrom:"Play from here", auHint:"Tap a verse number to listen from that verse. Listening uses mobile data (Wi‑Fi is recommended).", auErr:"The audio could not be loaded. Check your connection and press ▶ again.", auSrc:"Recitation: {r}. The audio is streamed as it is from Quran Foundation (EveryAyah).", duaLead:"Supplications (duas) from the Qur'an. Each verse is shown whole and unchanged.", duaNote:"The choice of verses and the grouping were made by this app. The Arabic text and the translations are used exactly as they are in their sources.", duaHint:"Press ▶ to hear the recitation of the verses. Recitation uses mobile data.", duaOpen:"Open in the reader", duaNav:"Choose a topic", duaLink:"Duas from the Qur'an", duaT_guide:"Guidance and faith", duaT_forgive:"Forgiveness and mercy", duaT_both:"Good in this world and the Hereafter", duaT_family:"Parents, family and children", duaT_know:"Knowledge and speech", duaT_hard:"Hardship and trust in Allah", duaT_thanks:"Gratitude", duaT_travel:"Riding and travel", duaT_refuge:"Seeking protection" },
ar:{ cont:"متابعة القراءة", ayah:"الآية {n}", bms:"العلامات المرجعية", bmAdd:"إضافة علامة", bmDel:"إزالة العلامة", bmHint:"اضغط على العلامة بجانب الآية لحفظها. العلامات وآخر موضع قرأته تُحفظ على هذا الهاتف فقط.", bmFull:"يمكنك حفظ {n} علامة كحدّ أقصى. يرجى إزالة علامة قديمة.", fs:"حجم الخط", fsS:"تصغير", fsL:"تكبير", go:"رقم الآية", goBtn:"اذهب", back:"قائمة السور", prev:"السورة السابقة", next:"السورة التالية", ext:"الترجمات والتلاوة (Quran.com)", src:"النص هو Tanzil Quran Text (Uthmani, Version 1.1)، ويُعرض كما نُشر دون أي تغيير.", off:"حفظ جميع السور على هذا الهاتف", offSub:"لتتمكن من القراءة دون اتصال (حوالي 1.6 ميغابايت).", offRun:"جارٍ الحفظ… {a} / {b}", offDone:"تم الحفظ. يمكنك قراءة جميع السور دون اتصال.", offErr:"تعذّر الحفظ. يرجى المحاولة مرة أخرى في مكان فيه اتصال جيد.", bad:"تعذّر تحميل النص بشكل صحيح. يرجى المحاولة مرة أخرى.", tr:"الترجمة", trNone:"بدون ترجمة", trErr:"تعذّر تحميل الترجمة.", fn:"الحواشي", trSrc:"الترجمة هي «{t}» (الإصدار {v}) من موقع QuranEnc.com، وتُعرض دون أي تغيير.", trTell:"إذا كانت لديك ملاحظة على الترجمة، يرجى إبلاغ موقع QuranEnc.com.", offT:"حفظ الترجمة ({l}) أيضًا على هذا الهاتف (حوالي {n} ميغابايت)", au:"القارئ", auBar:"التلاوة", auPlay:"استمع إلى التلاوة", auStop:"إيقاف التلاوة", auPause:"إيقاف مؤقت", auResume:"متابعة", auPrev:"الآية السابقة", auNext:"الآية التالية", auFrom:"التشغيل من هنا", auHint:"اضغط على رقم الآية للاستماع ابتداءً منها. الاستماع يستهلك بيانات الإنترنت (يُفضَّل استخدام Wi‑Fi).", auErr:"تعذّر تحميل الصوت. تحقّق من الاتصال ثم اضغط ▶ مرة أخرى.", auSrc:"التلاوة: {r}. يُبثّ الصوت كما هو من Quran Foundation (EveryAyah).", duaLead:"أدعية من القرآن الكريم. تُعرض كل آية كاملةً دون تغيير.", duaNote:"اختيار الآيات وتصنيفها من عمل هذا التطبيق. النص العربي والترجمات منقولة كما هي من مصادرها.", duaHint:"اضغط ▶ لسماع تلاوة الآيات. التلاوة تستهلك بيانات الإنترنت.", duaOpen:"فتح في صفحة القراءة", duaNav:"اختر موضوعًا", duaLink:"أدعية من القرآن", duaT_guide:"الهداية والإيمان", duaT_forgive:"المغفرة والرحمة", duaT_both:"خير الدنيا والآخرة", duaT_family:"الوالدان والأهل والذرية", duaT_know:"العلم والبيان", duaT_hard:"الشدة والتوكل على الله", duaT_thanks:"الشكر", duaT_travel:"الركوب والسفر", duaT_refuge:"الاستعاذة" },
ur:{ cont:"پڑھنا جاری رکھیں", ayah:"آیت {n}", bms:"نشانیاں", bmAdd:"نشانی لگائیں", bmDel:"نشانی ہٹائیں", bmHint:"آیت کے ساتھ والے نشان کو دبائیں تو نشانی لگ جائے گی۔ نشانیاں اور آخری پڑھی ہوئی جگہ صرف اسی فون میں محفوظ رہتی ہیں۔", bmFull:"آپ زیادہ سے زیادہ {n} نشانیاں رکھ سکتے ہیں۔ براہِ کرم کوئی پرانی نشانی ہٹائیں۔", fs:"متن کا سائز", fsS:"چھوٹا", fsL:"بڑا", go:"آیت نمبر", goBtn:"جائیں", back:"سورتوں کی فہرست", prev:"پچھلی سورت", next:"اگلی سورت", ext:"ترجمے اور تلاوت (Quran.com)", src:"متن Tanzil Quran Text (Uthmani, Version 1.1) ہے، اور بغیر کسی تبدیلی کے ویسے ہی دکھایا گیا ہے۔", off:"تمام سورتیں اس فون میں محفوظ کریں", offSub:"پھر آپ انٹرنیٹ کے بغیر بھی پڑھ سکیں گے (تقریباً 1.6 MB)۔", offRun:"محفوظ ہو رہا ہے… {a} / {b}", offDone:"محفوظ ہو گیا۔ اب آپ انٹرنیٹ کے بغیر تمام سورتیں پڑھ سکتے ہیں۔", offErr:"محفوظ نہیں ہو سکا۔ اچھے کنکشن والی جگہ پر دوبارہ کوشش کریں۔", bad:"متن درست طور پر لوڈ نہیں ہو سکا۔ دوبارہ کوشش کریں۔", tr:"ترجمہ", trNone:"ترجمہ نہیں", trErr:"ترجمہ لوڈ نہیں ہو سکا۔", fn:"حواشی", trSrc:"یہ ترجمہ QuranEnc.com کا ”{t}“ (ورژن {v}) ہے، اور بغیر کسی تبدیلی کے دکھایا گیا ہے۔", trTell:"اگر ترجمے کے بارے میں کوئی بات نظر آئے تو براہِ کرم QuranEnc.com کو بتائیں۔", offT:"ترجمہ ({l}) بھی اس فون میں محفوظ کریں (تقریباً {n} MB)", au:"قاری", auBar:"تلاوت", auPlay:"تلاوت سنیں", auStop:"تلاوت بند کریں", auPause:"وقفہ", auResume:"جاری رکھیں", auPrev:"پچھلی آیت", auNext:"اگلی آیت", auFrom:"یہاں سے چلائیں", auHint:"آیت کے نمبر کو دبائیں تو وہیں سے تلاوت شروع ہوگی۔ تلاوت سننے میں موبائل ڈیٹا استعمال ہوتا ہے (Wi‑Fi بہتر ہے)۔", auErr:"آواز لوڈ نہیں ہو سکی۔ کنکشن چیک کریں اور ▶ دوبارہ دبائیں۔", auSrc:"تلاوت: {r}۔ آواز Quran Foundation (EveryAyah) سے بغیر کسی تبدیلی کے چلائی جاتی ہے۔", duaLead:"قرآن مجید کی دعائیں۔ ہر آیت پوری اور بغیر کسی تبدیلی کے دکھائی گئی ہے۔", duaNote:"آیات کا انتخاب اور ان کی تقسیم اس ایپ نے کی ہے۔ عربی متن اور ترجمے اپنے ماخذ سے جوں کے توں لیے گئے ہیں۔", duaHint:"آیات کی تلاوت سننے کے لیے ▶ دبائیں۔ تلاوت میں موبائل ڈیٹا استعمال ہوتا ہے۔", duaOpen:"پڑھنے کے صفحے میں کھولیں", duaNav:"موضوع منتخب کریں", duaLink:"قرآنی دعائیں", duaT_guide:"ہدایت اور ایمان", duaT_forgive:"مغفرت اور رحمت", duaT_both:"دنیا اور آخرت کی بھلائی", duaT_family:"والدین، گھر والے اور اولاد", duaT_know:"علم اور بیان", duaT_hard:"مشکل وقت اور اللہ پر توکل", duaT_thanks:"شکر", duaT_travel:"سواری اور سفر", duaT_refuge:"پناہ مانگنا" },
id:{ cont:"Lanjutkan membaca", ayah:"Ayat {n}", bms:"Penanda", bmAdd:"Tambah penanda", bmDel:"Hapus penanda", bmHint:"Ketuk tanda di samping ayat untuk menandainya. Penanda dan tempat terakhir dibaca hanya disimpan di ponsel ini.", bmFull:"Anda bisa menyimpan hingga {n} penanda. Silakan hapus penanda lama.", fs:"Ukuran teks", fsS:"Perkecil", fsL:"Perbesar", go:"Nomor ayat", goBtn:"Buka", back:"Daftar surah", prev:"Surah sebelumnya", next:"Surah berikutnya", ext:"Terjemahan & murotal (Quran.com)", src:"Teksnya adalah Tanzil Quran Text (Uthmani, Version 1.1), ditampilkan persis seperti yang diterbitkan, tanpa perubahan.", off:"Simpan semua surah di ponsel ini", offSub:"Setelah itu Anda bisa membaca tanpa koneksi (sekitar 1.6 MB).", offRun:"Menyimpan… {a} / {b}", offDone:"Tersimpan. Anda bisa membaca semua surah tanpa koneksi.", offErr:"Gagal menyimpan. Silakan coba lagi di tempat dengan sinyal yang baik.", bad:"Teks tidak dapat dimuat dengan benar. Silakan coba lagi.", tr:"Terjemahan", trNone:"Tanpa terjemahan", trErr:"Terjemahan tidak dapat dimuat.", fn:"Catatan", trSrc:"Terjemahan ini adalah “{t}” (versi {v}) dari QuranEnc.com, ditampilkan tanpa perubahan.", trTell:"Jika Anda menemukan sesuatu tentang terjemahan ini, mohon sampaikan kepada QuranEnc.com.", offT:"Simpan juga terjemahan ({l}) di ponsel ini (sekitar {n} MB)", au:"Qari", auBar:"Tilawah", auPlay:"Dengarkan tilawah", auStop:"Hentikan tilawah", auPause:"Jeda", auResume:"Lanjutkan", auPrev:"Ayat sebelumnya", auNext:"Ayat berikutnya", auFrom:"Putar dari sini", auHint:"Ketuk nomor ayat untuk mendengarkan mulai dari ayat itu. Mendengarkan tilawah memakai data internet (disarankan Wi‑Fi).", auErr:"Audio tidak dapat dimuat. Periksa koneksi Anda lalu tekan ▶ lagi.", auSrc:"Tilawah: {r}. Audio diputar apa adanya dari Quran Foundation (EveryAyah).", duaLead:"Doa-doa dari Al-Qur'an. Setiap ayat ditampilkan utuh dan tanpa perubahan.", duaNote:"Pemilihan ayat dan pengelompokannya dibuat oleh aplikasi ini. Teks Arab dan terjemahan digunakan persis seperti pada sumbernya.", duaHint:"Tekan ▶ untuk mendengar bacaan ayat. Bacaan menggunakan data seluler.", duaOpen:"Buka di halaman baca", duaNav:"Pilih topik", duaLink:"Doa-doa dari Al-Qur'an", duaT_guide:"Petunjuk dan iman", duaT_forgive:"Ampunan dan rahmat", duaT_both:"Kebaikan dunia dan akhirat", duaT_family:"Orang tua, keluarga, dan anak", duaT_know:"Ilmu dan ucapan", duaT_hard:"Kesulitan dan tawakal kepada Allah", duaT_thanks:"Syukur", duaT_travel:"Kendaraan dan perjalanan", duaT_refuge:"Memohon perlindungan" },
bn:{ cont:"পড়া চালিয়ে যান", ayah:"আয়াত {n}", bms:"বুকমার্ক", bmAdd:"বুকমার্ক যোগ করুন", bmDel:"বুকমার্ক সরান", bmHint:"আয়াতের পাশের চিহ্নে চাপ দিলে বুকমার্ক হবে। বুকমার্ক ও শেষ পড়ার জায়গা শুধু এই ফোনেই থাকে।", bmFull:"সর্বোচ্চ {n}টি বুকমার্ক রাখা যায়। একটি পুরোনো বুকমার্ক সরান।", fs:"লেখার আকার", fsS:"ছোট", fsL:"বড়", go:"আয়াত নম্বর", goBtn:"যান", back:"সূরার তালিকা", prev:"আগের সূরা", next:"পরের সূরা", ext:"অনুবাদ ও তিলাওয়াত (Quran.com)", src:"মূল পাঠটি Tanzil Quran Text (Uthmani, Version 1.1); কোনো পরিবর্তন ছাড়া, যেমন প্রকাশিত তেমনই দেখানো হয়েছে।", off:"সব সূরা এই ফোনে সংরক্ষণ করুন", offSub:"তখন সংযোগ ছাড়াও পড়তে পারবেন (প্রায় 1.6 MB)।", offRun:"সংরক্ষণ হচ্ছে… {a} / {b}", offDone:"সংরক্ষিত হয়েছে। সংযোগ ছাড়াই সব সূরা পড়তে পারবেন।", offErr:"সংরক্ষণ করা যায়নি। ভালো সংযোগ আছে এমন জায়গায় আবার চেষ্টা করুন।", bad:"মূল পাঠ সঠিকভাবে লোড করা যায়নি। আবার চেষ্টা করুন।", tr:"অনুবাদ", trNone:"অনুবাদ ছাড়া", trErr:"অনুবাদ লোড করা যায়নি।", fn:"টীকা", trSrc:"এই অনুবাদটি QuranEnc.com-এর “{t}” (সংস্করণ {v}); কোনো পরিবর্তন ছাড়া দেখানো হয়েছে।", trTell:"অনুবাদ সম্পর্কে কিছু লক্ষ্য করলে অনুগ্রহ করে QuranEnc.com-কে জানান।", offT:"অনুবাদও ({l}) এই ফোনে সংরক্ষণ করুন (প্রায় {n} MB)", au:"ক্বারী", auBar:"তিলাওয়াত", auPlay:"তিলাওয়াত শুনুন", auStop:"তিলাওয়াত বন্ধ করুন", auPause:"বিরতি", auResume:"আবার চালু করুন", auPrev:"আগের আয়াত", auNext:"পরের আয়াত", auFrom:"এখান থেকে চালান", auHint:"আয়াতের নম্বরে চাপ দিলে সেখান থেকে তিলাওয়াত শুরু হবে। তিলাওয়াত শুনতে মোবাইল ডেটা খরচ হয় (Wi‑Fi ব্যবহার করা ভালো)।", auErr:"অডিও লোড করা যায়নি। সংযোগ দেখে আবার ▶ চাপুন।", auSrc:"তিলাওয়াত: {r}। অডিওটি Quran Foundation (EveryAyah) থেকে কোনো পরিবর্তন ছাড়াই চালানো হয়।", duaLead:"কুরআনের দোয়াসমূহ। প্রতিটি আয়াত সম্পূর্ণ ও অপরিবর্তিতভাবে দেখানো হয়েছে।", duaNote:"আয়াত বাছাই ও ভাগ করা এই অ্যাপের কাজ। আরবি পাঠ ও অনুবাদ উৎস থেকে হুবহু নেওয়া হয়েছে।", duaHint:"আয়াতের তিলাওয়াত শুনতে ▶ চাপুন। তিলাওয়াতে মোবাইল ডেটা খরচ হয়।", duaOpen:"পড়ার পাতায় খুলুন", duaNav:"বিষয় বেছে নিন", duaLink:"কুরআনের দোয়া", duaT_guide:"হিদায়াত ও ঈমান", duaT_forgive:"ক্ষমা ও রহমত", duaT_both:"দুনিয়া ও আখিরাতের কল্যাণ", duaT_family:"মা-বাবা, পরিবার ও সন্তান", duaT_know:"জ্ঞান ও কথা", duaT_hard:"কষ্টের সময় ও আল্লাহর উপর ভরসা", duaT_thanks:"শুকরিয়া", duaT_travel:"যানবাহন ও সফর", duaT_refuge:"আশ্রয় চাওয়া" },
ms:{ cont:"Sambung membaca", ayah:"Ayat {n}", bms:"Penanda", bmAdd:"Tambah penanda", bmDel:"Buang penanda", bmHint:"Ketik tanda di sebelah ayat untuk menandakannya. Penanda dan tempat terakhir dibaca hanya disimpan dalam telefon ini.", bmFull:"Anda boleh menyimpan sehingga {n} penanda. Sila buang penanda lama.", fs:"Saiz teks", fsS:"Kecilkan", fsL:"Besarkan", go:"Nombor ayat", goBtn:"Pergi", back:"Senarai surah", prev:"Surah sebelumnya", next:"Surah seterusnya", ext:"Terjemahan & bacaan (Quran.com)", src:"Teks ini ialah Tanzil Quran Text (Uthmani, Version 1.1), dipaparkan tepat seperti yang diterbitkan, tanpa perubahan.", off:"Simpan semua surah dalam telefon ini", offSub:"Selepas itu anda boleh membaca tanpa sambungan (kira-kira 1.6 MB).", offRun:"Menyimpan… {a} / {b}", offDone:"Disimpan. Anda boleh membaca semua surah tanpa sambungan.", offErr:"Tidak dapat disimpan. Sila cuba lagi di tempat yang mempunyai sambungan yang baik.", bad:"Teks tidak dapat dimuatkan dengan betul. Sila cuba lagi.", tr:"Terjemahan", trNone:"Tanpa terjemahan", trErr:"Terjemahan tidak dapat dimuatkan.", fn:"Nota", trSrc:"Terjemahan ini ialah “{t}” (versi {v}) daripada QuranEnc.com, dipaparkan tanpa perubahan.", trTell:"Jika anda mendapati sesuatu tentang terjemahan ini, sila maklumkan kepada QuranEnc.com.", offT:"Simpan juga terjemahan ({l}) dalam telefon ini (kira-kira {n} MB)", au:"Qari", auBar:"Bacaan", auPlay:"Dengar bacaan", auStop:"Hentikan bacaan", auPause:"Jeda", auResume:"Sambung", auPrev:"Ayat sebelumnya", auNext:"Ayat seterusnya", auFrom:"Main dari sini", auHint:"Ketik nombor ayat untuk mendengar bermula dari ayat itu. Mendengar bacaan menggunakan data internet (Wi‑Fi disyorkan).", auErr:"Audio tidak dapat dimuatkan. Semak sambungan anda dan tekan ▶ sekali lagi.", auSrc:"Bacaan: {r}. Audio dimainkan seadanya daripada Quran Foundation (EveryAyah).", duaLead:"Doa-doa daripada Al-Quran. Setiap ayat dipaparkan sepenuhnya tanpa perubahan.", duaNote:"Pemilihan ayat dan pengelompokannya dibuat oleh aplikasi ini. Teks Arab dan terjemahan digunakan tepat seperti dalam sumbernya.", duaHint:"Tekan ▶ untuk mendengar bacaan ayat. Bacaan menggunakan data mudah alih.", duaOpen:"Buka di halaman bacaan", duaNav:"Pilih topik", duaLink:"Doa-doa daripada Al-Quran", duaT_guide:"Petunjuk dan iman", duaT_forgive:"Keampunan dan rahmat", duaT_both:"Kebaikan dunia dan akhirat", duaT_family:"Ibu bapa, keluarga dan anak", duaT_know:"Ilmu dan pertuturan", duaT_hard:"Kesusahan dan tawakal kepada Allah", duaT_thanks:"Syukur", duaT_travel:"Kenderaan dan perjalanan", duaT_refuge:"Memohon perlindungan" },
tr:{ cont:"Okumaya devam et", ayah:"{n}. ayet", bms:"Yer imleri", bmAdd:"Yer imi ekle", bmDel:"Yer imini kaldır", bmHint:"Yer imi eklemek için ayetin yanındaki işarete dokunun. Yer imleri ve en son okuduğunuz yer yalnızca bu telefonda saklanır.", bmFull:"En fazla {n} yer imi saklayabilirsiniz. Lütfen eski bir yer imini kaldırın.", fs:"Yazı boyutu", fsS:"Küçült", fsL:"Büyüt", go:"Ayet numarası", goBtn:"Git", back:"Sure listesi", prev:"Önceki sure", next:"Sonraki sure", ext:"Meal ve tilavet (Quran.com)", src:"Metin, Tanzil Quran Text (Uthmani, Version 1.1) metnidir; yayımlandığı gibi, değiştirilmeden gösterilir.", off:"Tüm sureleri bu telefona kaydet", offSub:"Böylece bağlantı olmadan da okuyabilirsiniz (yaklaşık 1.6 MB).", offRun:"Kaydediliyor… {a} / {b}", offDone:"Kaydedildi. Tüm sureleri bağlantı olmadan okuyabilirsiniz.", offErr:"Kaydedilemedi. Lütfen bağlantının iyi olduğu bir yerde tekrar deneyin.", bad:"Metin doğru şekilde yüklenemedi. Lütfen tekrar deneyin.", tr:"Meal", trNone:"Meal yok", trErr:"Meal yüklenemedi.", fn:"Notlar", trSrc:"Bu meal, QuranEnc.com sitesindeki “{t}” (sürüm {v}) mealidir; değiştirilmeden gösterilir.", trTell:"Meal hakkında bir şey fark ederseniz lütfen QuranEnc.com'a bildirin.", offT:"Meali ({l}) de bu telefona kaydet (yaklaşık {n} MB)", au:"Kâri", auBar:"Tilavet", auPlay:"Tilaveti dinle", auStop:"Tilaveti durdur", auPause:"Duraklat", auResume:"Devam et", auPrev:"Önceki ayet", auNext:"Sonraki ayet", auFrom:"Buradan çal", auHint:"Bir ayet numarasına dokunursanız tilavet o ayetten başlar. Dinlemek mobil veri kullanır (Wi‑Fi önerilir).", auErr:"Ses yüklenemedi. Bağlantınızı kontrol edip ▶ düğmesine tekrar basın.", auSrc:"Tilavet: {r}. Ses, Quran Foundation (EveryAyah) kaynağından olduğu gibi çalınır.", duaLead:"Kur'an'daki dualar. Her ayet, tam ve değiştirilmeden gösterilir.", duaNote:"Ayetlerin seçimi ve gruplandırılması bu uygulamaya aittir. Arapça metin ve çeviriler, kaynaklarındaki gibi aynen kullanılmıştır.", duaHint:"Ayetlerin tilavetini dinlemek için ▶ düğmesine basın. Tilavet mobil veri kullanır.", duaOpen:"Okuma sayfasında aç", duaNav:"Konu seç", duaLink:"Kur'an'daki dualar", duaT_guide:"Hidayet ve iman", duaT_forgive:"Bağışlanma ve rahmet", duaT_both:"Dünya ve ahiret iyiliği", duaT_family:"Anne baba, aile ve çocuklar", duaT_know:"İlim ve söz", duaT_hard:"Sıkıntı ve Allah'a tevekkül", duaT_thanks:"Şükür", duaT_travel:"Binek ve yolculuk", duaT_refuge:"Sığınma" },
fa:{ cont:"ادامهٔ خواندن", ayah:"آیهٔ {n}", bms:"نشانه‌ها", bmAdd:"افزودن نشانه", bmDel:"برداشتن نشانه", bmHint:"برای نشانه‌گذاری، روی علامت کنار آیه بزنید. نشانه‌ها و آخرین جای خوانده‌شده فقط در همین گوشی نگه داشته می‌شوند.", bmFull:"حداکثر {n} نشانه می‌توانید نگه دارید. لطفاً یک نشانهٔ قدیمی را بردارید.", fs:"اندازهٔ متن", fsS:"کوچک‌تر", fsL:"بزرگ‌تر", go:"شمارهٔ آیه", goBtn:"برو", back:"فهرست سوره‌ها", prev:"سورهٔ قبلی", next:"سورهٔ بعدی", ext:"ترجمه و تلاوت (Quran.com)", src:"متن، Tanzil Quran Text (Uthmani, Version 1.1) است و همان‌گونه که منتشر شده، بدون تغییر نمایش داده می‌شود.", off:"ذخیرهٔ همهٔ سوره‌ها در این گوشی", offSub:"پس از آن می‌توانید بدون اتصال هم بخوانید (حدود 1.6 مگابایت).", offRun:"در حال ذخیره… {a} / {b}", offDone:"ذخیره شد. می‌توانید همهٔ سوره‌ها را بدون اتصال بخوانید.", offErr:"ذخیره نشد. لطفاً در جایی با اتصال خوب دوباره امتحان کنید.", bad:"متن به‌درستی بارگیری نشد. لطفاً دوباره امتحان کنید.", tr:"ترجمه", trNone:"بدون ترجمه", trErr:"ترجمه بارگیری نشد.", fn:"پانویس‌ها", trSrc:"این ترجمه «{t}» (نسخهٔ {v}) از QuranEnc.com است و بدون تغییر نمایش داده می‌شود.", trTell:"اگر نکته‌ای دربارهٔ ترجمه دیدید، لطفاً به QuranEnc.com اطلاع دهید.", offT:"ترجمه ({l}) را هم در این گوشی ذخیره کن (حدود {n} مگابایت)", au:"قاری", auBar:"تلاوت", auPlay:"شنیدن تلاوت", auStop:"توقف تلاوت", auPause:"مکث", auResume:"ادامه", auPrev:"آیهٔ قبلی", auNext:"آیهٔ بعدی", auFrom:"پخش از اینجا", auHint:"روی شمارهٔ آیه بزنید تا تلاوت از همان آیه پخش شود. شنیدن تلاوت از اینترنت همراه استفاده می‌کند (Wi‑Fi بهتر است).", auErr:"صدا بارگیری نشد. اتصال را بررسی کنید و دوباره ▶ را بزنید.", auSrc:"تلاوت: {r}. صدا بدون تغییر از Quran Foundation (EveryAyah) پخش می‌شود.", duaLead:"دعاهایی از قرآن کریم. هر آیه کامل و بدون تغییر نمایش داده می‌شود.", duaNote:"انتخاب آیه‌ها و دسته‌بندی آن‌ها کار این برنامه است. متن عربی و ترجمه‌ها همان‌گونه که در منبع هستند آورده شده‌اند.", duaHint:"برای شنیدن تلاوت آیه‌ها ▶ را بزنید. تلاوت از دادهٔ همراه استفاده می‌کند.", duaOpen:"باز کردن در صفحهٔ خواندن", duaNav:"انتخاب موضوع", duaLink:"دعاهای قرآنی", duaT_guide:"هدایت و ایمان", duaT_forgive:"آمرزش و رحمت", duaT_both:"خیر دنیا و آخرت", duaT_family:"پدر و مادر، خانواده و فرزندان", duaT_know:"دانش و سخن", duaT_hard:"سختی و توکل بر الله", duaT_thanks:"شکر", duaT_travel:"سواری و سفر", duaT_refuge:"پناه خواستن" },
uz:{ cont:"Oʻqishni davom ettirish", ayah:"{n}-oyat", bms:"Xatchoʻplar", bmAdd:"Xatchoʻp qoʻshish", bmDel:"Xatchoʻpni olib tashlash", bmHint:"Xatchoʻp qoʻyish uchun oyat yonidagi belgini bosing. Xatchoʻplar va oxirgi oʻqilgan joy faqat shu telefonda saqlanadi.", bmFull:"Koʻpi bilan {n} ta xatchoʻp saqlash mumkin. Eski xatchoʻpni olib tashlang.", fs:"Matn oʻlchami", fsS:"Kichraytirish", fsL:"Kattalashtirish", go:"Oyat raqami", goBtn:"Oʻtish", back:"Suralar roʻyxati", prev:"Oldingi sura", next:"Keyingi sura", ext:"Tarjima va tilovat (Quran.com)", src:"Matn — Tanzil Quran Text (Uthmani, Version 1.1); nashr etilganidek, oʻzgartirishsiz koʻrsatiladi.", off:"Barcha suralarni shu telefonga saqlash", offSub:"Shundan soʻng aloqasiz ham oʻqiy olasiz (taxminan 1.6 MB).", offRun:"Saqlanmoqda… {a} / {b}", offDone:"Saqlandi. Barcha suralarni aloqasiz oʻqishingiz mumkin.", offErr:"Saqlab boʻlmadi. Aloqa yaxshi joyda qayta urinib koʻring.", bad:"Matnni toʻgʻri yuklab boʻlmadi. Qayta urinib koʻring.", tr:"Tarjima", trNone:"Tarjimasiz", trErr:"Tarjimani yuklab boʻlmadi.", fn:"Izohlar", trSrc:"Bu tarjima — QuranEnc.com saytidagi “{t}” (versiya {v}); oʻzgartirishsiz koʻrsatiladi.", trTell:"Tarjima boʻyicha biror narsani payqasangiz, QuranEnc.com ga xabar bering.", offT:"Tarjimani ({l}) ham shu telefonga saqlash (taxminan {n} MB)", au:"Qori", auBar:"Tilovat", auPlay:"Tilovatni tinglash", auStop:"Tilovatni toʻxtatish", auPause:"Pauza", auResume:"Davom ettirish", auPrev:"Oldingi oyat", auNext:"Keyingi oyat", auFrom:"Shu yerdan tinglash", auHint:"Oyat raqamini bossangiz, tilovat oʻsha oyatdan boshlanadi. Tilovatni tinglash mobil internetdan foydalanadi (Wi‑Fi tavsiya etiladi).", auErr:"Audioni yuklab boʻlmadi. Aloqani tekshirib, ▶ ni yana bosing.", auSrc:"Tilovat: {r}. Audio Quran Foundation (EveryAyah) manbasidan oʻzgartirishsiz eshittiriladi.", duaLead:"Qurʼondagi duolar. Har bir oyat toʻliq va oʻzgartirilmasdan koʻrsatiladi.", duaNote:"Oyatlarni tanlash va guruhlash ushbu ilova tomonidan qilingan. Arabcha matn va tarjimalar manbadagidek, oʻzgarishsiz olingan.", duaHint:"Oyatlar tilovatini eshitish uchun ▶ tugmasini bosing. Tilovat mobil internetdan foydalanadi.", duaOpen:"Oʻqish sahifasida ochish", duaNav:"Mavzuni tanlang", duaLink:"Qurʼondagi duolar", duaT_guide:"Hidoyat va iymon", duaT_forgive:"Magʻfirat va rahmat", duaT_both:"Dunyo va oxirat yaxshiligi", duaT_family:"Ota-ona, oila va farzandlar", duaT_know:"Ilm va soʻz", duaT_hard:"Qiyinchilik va Allohga tavakkul", duaT_thanks:"Shukr", duaT_travel:"Ulov va safar", duaT_refuge:"Panoh soʻrash" }
};

if(typeof module !== "undefined" && module.exports){ module.exports = { split:split, bmClean:bmClean, bmHas:bmHas, bmToggle:bmToggle, lastClean:lastClean, sizeClean:sizeClean, pad:pad, TRS:TRS, TRF:TRF, trFind:trFind, trPick:trPick, trGood:trGood, SIZES:SIZES, SIZE0:SIZE0, BM_MAX:BM_MAX, QRL:QRL, RCS:RCS, AU_BASE:AU_BASE, AU_SITE:AU_SITE, rcFind:rcFind, rcPick:rcPick, auUrl:auUrl, auFirst:auFirst, auNext:auNext, auPrev:auPrev, DUAS:DUAS, DUA_VER:DUA_VER, duaRef:duaRef, duaKeys:duaKeys, duaGood:duaGood, duaTGood:duaTGood, duaQueue:duaQueue }; return; }

// ---------- ここから、画面 ----------
function T(k, v){ var s = (QRL[lang] || QRL.en)[k]; if(s == null) s = QRL.en[k] || ""; if(v) Object.keys(v).forEach(function(x){ s = s.split("{" + x + "}").join(String(v[x])); }); return s; }
function Q(k){ var o = QURL[lang] || QURL.en; return o[k] == null ? QURL.en[k] : o[k]; }
function el(id){ return document.getElementById(id); }
function lsGet(k){ try{ return localStorage.getItem(k); }catch(e){ return null; } }
function lsSet(k, v){ try{ localStorage.setItem(k, v); return true; }catch(e){ return false; } }
function lsJson(k){ try{ return JSON.parse(lsGet(k) || "null"); }catch(e){ return null; } }
function counts(){ return (quranData || []).map(function(r){ return r[3]; }); }
function bmKey(){ return "car-qbm-" + localUid(); }
function lastKey(){ return "car-qlast-" + localUid(); }
function bmLoad(){ return bmClean(lsJson(bmKey()), counts()); }
function lastLoad(){ return lastClean(lsJson(lastKey()), counts()); }
function sizeNow(){ return sizeClean(lsGet("car-qfs")); }
function txtVer(){ return root.QTXT_VER || 1; }
function sUrl(s){ return "/quran/s" + pad(s) + ".js?v=" + txtVer(); }
function trNow(){ return trPick(lsGet("car-qtr"), lang); }   // いま出す訳の言葉（"" = 訳なし）
function tUrl(l, s){ return "/qtr/" + l + "-" + pad(s) + ".js?v=" + encodeURIComponent(trFind(l).ver + "-" + TRF); }
function nOf(s){ return quranData && quranData[s - 1] ? quranData[s - 1][3] : -1; }
var UI_FONT = '-apple-system,BlinkMacSystemFont,"Segoe UI","Hiragino Kaku Gothic ProN","Meiryo",sans-serif';
var FONT_URL = "/fonts/amiri-quran.woff2?v=" + FONT_VER;
var BM_ICON = '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 3.8h10a1 1 0 0 1 1 1v15.6l-6-4-6 4V4.8a1 1 0 0 1 1-1z"/></svg>';
var I_PLAY = '<svg class="ic" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.2v13.6L19 12z"/></svg>';
var I_PAUSE = '<svg class="ic" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 5h3.6v14H7zM13.4 5H17v14h-3.6z"/></svg>';
var I_PREV = '<svg class="ic" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6 5h2.4v14H6zM19 5.5v13L9.6 12z"/></svg>';
var I_NEXT = '<svg class="ic" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M15.6 5H18v14h-2.4zM5 5.5v13L14.4 12z"/></svg>';
var I_STOP = '<svg class="ic" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6.5 6.5h11v11h-11z"/></svg>';

(function css(){
  if(el("qrxcss")) return;
  var s = document.createElement("style"); s.id = "qrxcss";
  s.textContent = '@font-face{font-family:"Amiri Quran";src:url(' + FONT_URL + ') format("woff2");font-weight:400;font-style:normal;font-display:swap}'
  + '.qcont{display:flex;align-items:center;gap:12px;width:100%;text-align:start;background:var(--em);color:#fff;border:0;border-radius:16px;padding:12px 14px;margin:0 0 12px;min-height:64px;font-family:inherit}'
  + '.qcont .ic{width:24px;height:24px;flex:none}.qcont span{flex:1 1 auto;min-width:0;display:flex;flex-direction:column}.qcont b{font-size:16px}.qcont small{font-size:14px;opacity:.92;margin-top:2px;overflow-wrap:anywhere}'
  + 'html[data-theme=dark] .qcont{color:var(--bg)}'
  + '.qbl{padding:4px 12px;margin:0 0 12px}.qbr{display:flex;align-items:center;gap:8px;border-bottom:1px solid var(--line)}.qbr:last-child{border-bottom:0}'
  + '.qbo{flex:1 1 auto;min-width:0;display:flex;align-items:center;gap:10px;background:none;border:0;padding:10px 2px;min-height:48px;text-align:start;color:var(--ink);font-family:inherit;font-size:15px}'
  + '.qbo b{flex:none;min-width:58px;color:var(--em);font-size:15px}.qbo span{flex:1 1 auto;min-width:0;overflow-wrap:anywhere}'
  + '.qbx{flex:none;width:44px;height:44px;border:0;background:none;color:var(--sub);font-size:18px;border-radius:10px;font-family:inherit}'
  + '.qoff{padding:12px 14px;margin:0 0 12px}.qoff button{width:100%;min-height:46px;border-radius:12px;border:1.5px solid var(--em);background:var(--card);color:var(--em);font-weight:700;font-size:15px;font-family:inherit;padding:8px 12px}'
  + '.qoff button[disabled]{opacity:.6}.qoff small{display:block;font-size:13px;color:var(--sub);line-height:1.5;margin-top:8px}.qoffst{font-size:14px;color:var(--ink);line-height:1.5;margin-top:8px}.qoffst:empty{display:none}'
  + '.qrtop{padding:12px 14px;margin:0 0 12px}.qrback{display:inline-flex;align-items:center;gap:6px;background:none;border:0;color:var(--em);font-weight:700;font-size:15px;min-height:44px;padding:0 6px 0 0;font-family:inherit}'
  + '.qrback .ic{width:20px;height:20px;transform:scaleX(-1)}[dir="rtl"] .qrback .ic{transform:none}'
  + '.qrtitle{display:flex;align-items:center;gap:12px;margin:4px 0 10px}.qrtitle .qn{flex:none}.qrtitle div{flex:1 1 auto;min-width:0;display:flex;flex-direction:column}.qrtitle b{font-size:18px;color:var(--ink);overflow-wrap:anywhere}'
  + '.qrtitle small{font-size:13px;color:var(--sub);margin-top:2px}.qrtitle .qar{flex:none;font-size:24px}'
  + '.qrtools{display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px}.qrfs{display:flex;align-items:center;gap:6px}.qrfs button{position:relative}.qrsr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}'
  + '.qrtools button,.qrtools a.qrext{min-height:44px;min-width:44px;border-radius:12px;border:1.5px solid var(--line);background:var(--card);color:var(--ink);font-weight:700;font-family:inherit;font-size:15px;padding:0 12px;display:inline-flex;align-items:center;justify-content:center;text-decoration:none}'
  + '.qrtools button[disabled]{opacity:.45}.qrfs .sm{font-size:14px}.qrfs .lg{font-size:19px}'
  + '.qrgo{display:flex;align-items:center;gap:6px}.qrgo input{margin:0;width:84px;min-height:44px;font-size:16px;border-radius:12px;border:1.5px solid var(--line);background:var(--card);color:var(--ink);padding:0 10px;font-family:inherit}'
  + '.qrhint{font-size:13px;color:var(--sub);line-height:1.55;margin:10px 0 0}'
  + '.qrbody{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:6px 12px 10px;margin:0 0 12px;font-family:"Amiri Quran","Noto Naskh Arabic","Scheherazade New","Traditional Arabic","Geeza Pro",serif;color:var(--ink);line-height:2.15}'
  + '.qrbsm{text-align:center;padding:10px 0 12px;border-bottom:1px solid var(--line);color:var(--em)}'
  + '.qrv{padding:10px 0;border-bottom:1px solid var(--line);scroll-margin-top:76px}.qrvh{display:flex;align-items:flex-start;gap:10px}.qrv:last-child{border-bottom:0}.qrv.on{background:linear-gradient(to left,rgba(201,162,74,.16),rgba(201,162,74,0))}'
  + '.qrt{flex:1 1 auto;min-width:0;margin:0;overflow-wrap:anywhere;text-align:start}'
  // 節の番号は、ボタン（押すと、そこから朗読が流れる）
  + '.qrn{display:inline-flex;vertical-align:middle;align-items:center;justify-content:center;min-width:38px;height:34px;padding:0 8px;margin:0 4px;border-radius:17px;background:var(--bg);border:1px solid var(--line);color:var(--sub);font:700 13px/1 system-ui,-apple-system,"Segoe UI",sans-serif;cursor:pointer;-webkit-appearance:none;appearance:none;position:relative}'
  // 朗読: 流れている節（.pl）・上の行（.qrau）・下の帯（.qrpl）
  + '.qrv.pl,.qrbsm.pl{background:rgba(16,122,87,.12);box-shadow:-6px 0 0 rgba(16,122,87,.12),6px 0 0 rgba(16,122,87,.12),10px 0 0 var(--em)}html[data-theme=dark] .qrv.pl,html[data-theme=dark] .qrbsm.pl{background:rgba(127,224,182,.14);box-shadow:-6px 0 0 rgba(127,224,182,.14),6px 0 0 rgba(127,224,182,.14),10px 0 0 var(--em)}.qrv.pl .qrn{background:var(--em);border-color:var(--em);color:#fff}html[data-theme=dark] .qrv.pl .qrn{color:var(--bg)}'
  + '.qrau{margin-top:10px}.qrtools button.qrplay{background:var(--em);border-color:var(--em);color:#fff;gap:6px;padding:0 14px}html[data-theme=dark] .qrtools button.qrplay{color:var(--bg)}.qrplay .ic{width:20px;height:20px;flex:none}'
  + '.qrplsp{height:124px}'
  + '.qrpl{position:fixed;z-index:14;left:8px;right:8px;bottom:calc(var(--nav) + env(safe-area-inset-bottom) + 8px);max-width:624px;margin:0 auto;box-sizing:border-box;display:flex;flex-wrap:wrap;align-items:center;gap:4px 8px;background:var(--card);color:var(--ink);border:1.5px solid var(--em);border-radius:16px;padding:6px 6px 6px 12px;box-shadow:0 6px 22px rgba(6,53,33,.24);font-family:' + UI_FONT + '}'
  + '[dir="rtl"] .qrpl{padding:6px 12px 6px 6px}'
  + '.qrplx{flex:1 1 150px;min-width:0;display:flex;flex-direction:column;text-align:start}.qrplx b{font-size:15px;line-height:1.3;overflow-wrap:anywhere}'
  + '.qrplx small{font-size:12.5px;line-height:1.35;color:var(--sub);overflow-wrap:anywhere}.qrpl.err .qrplx small{color:var(--ink)}'
  + '.qrplc{flex:none;display:flex;align-items:center;gap:2px;margin-inline-start:auto}.qrplc button{width:44px;height:44px;border:0;border-radius:12px;background:none;color:var(--ink);display:flex;align-items:center;justify-content:center;padding:0}'
  + '.qrplc button .ic{width:24px;height:24px}.qrplc button[disabled]{opacity:.35}.qrplc button.go{background:var(--em);color:#fff;border-radius:50%}html[data-theme=dark] .qrplc button.go{color:var(--bg)}'
  + '.qrb{flex:none;width:44px;height:44px;border:0;background:none;color:var(--sub);border-radius:12px;display:flex;align-items:center;justify-content:center}.qrb .ic{width:22px;height:22px}'
  + '.qrb[aria-pressed=true]{color:var(--gold)}.qrb[aria-pressed=true] .ic{fill:currentColor}'
  + '.qrtr,.qrfn,.qrterr{font-family:' + UI_FONT + '}'
  + '.qrtr{margin:6px 0 0;padding:0 2px;font-size:clamp(15px,.58em,24px);line-height:1.75;color:var(--ink);white-space:pre-wrap;overflow-wrap:anywhere;text-align:start}'
  + '.qrfn{margin:6px 0 2px;padding:0 2px;font-size:clamp(13.5px,.5em,20px);line-height:1.7;color:var(--sub);text-align:start}'
  + '.qrfn summary{display:inline-flex;align-items:center;min-height:36px;padding:0 12px;border:1px solid var(--line);border-radius:10px;color:var(--em);font-weight:700;font-size:13.5px;cursor:pointer;list-style:none}.qrfn summary::-webkit-details-marker{display:none}'
  + '.qrfn summary::after{content:"+";margin-inline-start:8px;font-weight:700}.qrfn[open] summary::after{content:"−"}'
  + '.qrfnt{white-space:pre-wrap;overflow-wrap:anywhere;padding:8px 2px 2px}'
  + '.qrterr{margin:0 0 12px;padding:12px 14px;font-size:14px;line-height:1.5;color:var(--ink);display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px}'
  + '.qrterr button{min-height:40px;border-radius:10px;border:1.5px solid var(--em);background:var(--card);color:var(--em);font-weight:700;font-family:inherit;font-size:14px;padding:0 14px}'
  + '.qrtrsel{display:flex;align-items:center;gap:6px;min-width:0}.qrtrsel label{font-size:13.5px;color:var(--sub);flex:none}'
  + '.qrtrsel select{width:auto;max-width:100%;min-width:0;min-height:44px;margin:0;padding:0 10px;font-size:15px;border-radius:12px;border:1.5px solid var(--line);background:var(--card);color:var(--ink);font-family:inherit;font-weight:700}'
  + '.qoff button + .qoffst + button,.qoff .qofft{margin-top:10px}'
  + '.qrnav{display:flex;gap:10px;margin:0 0 12px}.qrnav button{flex:1 1 0;min-width:0;min-height:48px;border-radius:14px;border:1.5px solid var(--line);background:var(--card);color:var(--ink);font-weight:700;font-size:15px;font-family:inherit;padding:6px 10px;overflow-wrap:anywhere}'
  + '.qrnav button[disabled]{visibility:hidden}'
  + '.qrsrc{font-size:13px;color:var(--sub);line-height:1.6;margin:0 4px 16px}.qrsrc a{display:inline-block;color:var(--em);font-weight:700;padding:9px 6px}'
  + '.qrmsg{padding:18px 14px;text-align:center;color:var(--ink);line-height:1.6}'
  // ドゥアー: 一覧への入口（.qdual）・話題のボタン（.duanav）・見出しの行（.duahd）・本文の枠（.duab）
  + '.qdual{display:flex;align-items:center;gap:10px;width:100%;text-align:start;background:var(--card);color:var(--ink);border:1px solid var(--line);border-radius:16px;padding:10px 14px;margin:0 0 12px;min-height:52px;font-family:inherit;font-size:15px;font-weight:700}'
  + '.qdual .ic{width:22px;height:22px;flex:none;color:var(--em)}.qdual span{flex:1 1 auto;min-width:0;overflow-wrap:anywhere}'
  + '.duanav{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 14px}.duanav button{min-height:40px;border-radius:20px;border:1.5px solid var(--line);background:var(--card);color:var(--ink);font-weight:700;font-family:inherit;font-size:14px;line-height:1.3;padding:6px 14px;text-align:start}'
  + '.duah{scroll-margin-top:76px}'
  + '.duahd{display:flex;flex-wrap:wrap;align-items:center;gap:6px 8px;margin:0 2px 6px;scroll-margin-top:76px}.duahd b{flex:1 1 120px;min-width:0;font-size:15px;line-height:1.4;color:var(--ink);overflow-wrap:anywhere;text-align:start}'
  + '.duahd button{flex:none;max-width:100%;min-height:40px;border-radius:12px;border:1.5px solid var(--line);background:var(--card);color:var(--ink);font-weight:700;font-family:inherit;font-size:14px;line-height:1.3;padding:4px 12px;display:inline-flex;align-items:center;gap:6px;text-align:start}'
  + '.duahd button.duap{background:var(--em);border-color:var(--em);color:#fff}html[data-theme=dark] .duahd button.duap{color:var(--bg)}.duahd .ic{width:18px;height:18px;flex:none}'
  + '.duab.pl{border-color:var(--em);box-shadow:0 0 0 1.5px var(--em)}.duan{cursor:default}'
  + '.duaerr{font-family:' + UI_FONT + ';font-size:14px;line-height:1.5;color:var(--ink);margin:0 2px 8px}.duaerr:empty{display:none}';
  document.head.appendChild(s);
  try{ if(document.fonts && document.fonts.load) document.fonts.load('28px "Amiri Quran"', "\u0628"); }catch(e){}   // 文字を、先に読んでおく
})();

var ST = { st:{}, tst:{}, offRun:false, offMsg:"", offTMsg:"", saveT:null, lastSaved:"" };
// 朗読の状態。on = 流している（一時停止も入る）/ s = 章 / a = 節（0 = ビスミッラー）/ st = "load" 読み込み中・"play" 流れている・"pause" 一時停止・"err" だめ
var PL = { on:false, s:0, a:0, paused:false, st:"", au:null, warm:null, seq:0, t:null, userAt:0 };
// ドゥアーのページ。DS = 読み込み（0 まだ / 1 読み込み中 / 2 できた / 3 だめ）。DP = 朗読（ref = 流している項目。q = 流す順番。k = いま何番目）
var DS = { q:0, t:{} };
var DP = { on:false, ref:"", q:[], k:0, st:"", au:null, t:null, seq:0, sw:false };
function sName(s){ var r = quranData && quranData[s - 1]; return r ? r[0] + ". " + r[1] : String(s); }

// ---------- 一覧のページの上（前回の続き・しおり・全部の章を保存） ----------
root.quranTop = function(){
  if(!quranData) return "";
  var h = "", last = lastLoad(), bms = bmLoad();
  if(last) h += '<button type="button" class="qcont" id="q_cont" onclick="quranOpen(' + last.s + ',' + last.a + ')">' + ic("book") + '<span><b>' + esc(T("cont")) + '</b><small dir="auto">' + esc(sName(last.s)) + ' ・ ' + esc(T("ayah", { n:last.a })) + '</small></span>' + ic("next", "nx flip") + '</button>';
  h += '<button type="button" class="qdual" id="q_dua" onclick="navTo(\'dua\')">' + ic("book") + '<span>' + esc(T("duaLink")) + '</span>' + ic("next", "nx flip") + '</button>';
  if(bms.length){
    h += '<div class="hh" id="q_bmhead">' + esc(T("bms")) + '</div><div class="card qbl" id="q_bms">';
    bms.forEach(function(x){
      h += '<div class="qbr"><button type="button" class="qbo" id="q_bm_' + x[0] + '_' + x[1] + '" onclick="quranOpen(' + x[0] + ',' + x[1] + ')"><b dir="ltr">' + x[0] + ':' + x[1] + '</b><span dir="ltr">' + esc(quranData[x[0] - 1][1]) + '</span></button>'
        + '<button type="button" class="qbx" aria-label="' + esc(T("bmDel")) + ' (' + x[0] + ':' + x[1] + ')" onclick="qrBmDel(' + x[0] + ',' + x[1] + ')">✕</button></div>';
    });
    h += '</div>';
  }
  if(offCan()){
    var tl = trNow(), tt = tl ? trFind(tl) : null;
    h += '<div class="card qoff" id="q_off"><button type="button" id="q_offbtn" onclick="qrOff()"' + (ST.offRun ? ' disabled' : '') + '>' + esc(T("off")) + '</button><small>' + esc(T("offSub")) + '</small><div class="qoffst" id="q_offst" role="status">' + esc(ST.offMsg || (lsGet("car-qoff") === String(txtVer()) ? T("offDone") : "")) + '</div>'
      // 訳を出している人には、その訳も保存するボタン
      + (tt ? '<button type="button" class="qofft" id="q_offtbtn" onclick="qrOffT()"' + (ST.offRun ? ' disabled' : '') + '>' + esc(T("offT", { l:tt.name, n:tt.mb })) + '</button><div class="qoffst" id="q_offtst" role="status">' + esc(ST.offTMsg || (lsGet("car-qofft") === tl + ":" + tt.ver + "-" + TRF ? T("offDone") : "")) + '</div>' : '')
      + '</div>';
  }
  return h;
};
function topFill(){ var e = el("q_top"); if(e) e.innerHTML = root.quranTop(); }
root.qrBmDel = function(s, a){ var r = bmToggle(bmLoad(), s, a, Date.now()); if(!r.on) lsSet(bmKey(), JSON.stringify(r.list)); topFill(); };

// ---------- 全部の章を、この端末に保存する（sw.js が、読んだファイルの写しを、しまう） ----------
function offCan(){ try{ return "serviceWorker" in navigator && typeof fetch === "function"; }catch(e){ return false; } }
function offSay(id, m){ if(id === "q_offst") ST.offMsg = m; else ST.offTMsg = m; var e = el(id); if(e) e.textContent = m; }
function offBtns(on){ ["q_offbtn", "q_offtbtn"].forEach(function(i){ var b = el(i); if(b) b.disabled = on; }); }
// list のファイルを、4本ずつ読む（読むと、sw.js が、写しをしまう）。全部読めたら done()
function offSave(list, id, done){
  if(ST.offRun) return;
  var ok = 0, bad = 0, next = 0;
  ST.offRun = true; offBtns(true); offSay(id, T("offRun", { a:0, b:list.length }));
  function one(){
    if(next >= list.length) return Promise.resolve();
    var u = list[next++];
    return fetch(u).then(function(r){ if(!r.ok) throw new Error("http"); return r.text(); }).then(function(){ ok++; }, function(){ bad++; })
      .then(function(){ if(ST.offRun) offSay(id, T("offRun", { a:ok, b:list.length })); return one(); });
  }
  Promise.all([one(), one(), one(), one()]).then(function(){
    ST.offRun = false; offBtns(false);
    if(bad){ offSay(id, T("offErr")); return; }
    done(); offSay(id, T("offDone"));
  });
}
root.qrOff = function(){
  var list = [FONT_URL], i; for(i = 1; i <= 114; i++) list.push(sUrl(i));
  offSave(list, "q_offst", function(){ lsSet("car-qoff", String(txtVer())); });
};
root.qrOffT = function(){
  var l = trNow(), t = l ? trFind(l) : null, list = [], i; if(!t) return;
  for(i = 1; i <= 114; i++) list.push(tUrl(l, i));
  offSave(list, "q_offtst", function(){ lsSet("car-qofft", l + ":" + t.ver + "-" + TRF); });
};

// ---------- 読む画面 ----------
function load(s){
  if(ST.st[s]) return;   // 1 読み込み中 / 2 できた / 3 だめ（「もう一度」を押すまで、くり返さない）
  ST.st[s] = 1;
  carxLoad(sUrl(s), function(ok){
    var d = root.__QS && root.__QS[s], n = quranData && quranData[s - 1] ? quranData[s - 1][3] : -1;
    // 形と、節の数が合っているときだけ、出す（合わないものは、出さない）
    ST.st[s] = (ok && Array.isArray(d) && d.length === n && d.every(function(x){ return typeof x === "string" && x.length > 0; })) ? 2 : 3;
    if(ui.tab === "quran" && ui.quranS === s){ render(); root.quranShown(); }
  });
}
// 訳（l の言葉の、第 s 章）を読み込む。形・節の数・版が合うときだけ、出す
function loadT(l, s){
  var k = l + ":" + s; if(ST.tst[k]) return;
  ST.tst[k] = 1;
  carxLoad(tUrl(l, s), function(ok){
    ST.tst[k] = (ok && trGood(root.__QT && root.__QT[l] && root.__QT[l][s], trFind(l), nOf(s))) ? 2 : 3;
    if(ui.tab === "quran" && ui.quranS === s && trNow() === l){ render(); root.quranShown(); }
  });
}
// 読む画面を出せるか（本文が読めていて、訳を出す人は、訳も、読めたか・だめと分かったか）
function ready(s){ var l = trNow(), x = l ? ST.tst[l + ":" + s] : 2; return ST.st[s] === 2 && (x === 2 || x === 3); }
function headHtml(s){
  var r = quranData[s - 1], fs = sizeNow();
  return '<div class="card qrtop" id="qr_top"><button type="button" class="qrback" id="qr_back" onclick="quranClose()">' + ic("next", "back") + '<span>' + esc(T("back")) + '</span></button>'
    + '<div class="qrtitle"><span class="qn">' + r[0] + '</span><div><b dir="ltr" id="qr_name">' + esc(r[1]) + '</b><small>' + esc(Q("verses").replace("{n}", String(r[3]))) + '</small></div><span class="qar" lang="ar" dir="rtl">' + esc(r[2]) + '</span></div>'
    + '<div class="qrtools"><div class="qrfs" role="group" aria-label="' + esc(T("fs")) + '">'
    // 見える字（A−・A+）は、読み上げには出さず、かわりに、見えない字（.qrsr）を読ませる
    + '<button type="button" class="sm" id="qr_fs_s" onclick="qrFs(-1)"' + (fs <= 0 ? ' disabled' : '') + '><span aria-hidden="true" dir="ltr">A−</span><span class="qrsr">' + esc(T("fs") + ": " + T("fsS")) + '</span></button>'
    + '<button type="button" class="lg" id="qr_fs_l" onclick="qrFs(1)"' + (fs >= SIZES.length - 1 ? ' disabled' : '') + '><span aria-hidden="true" dir="ltr">A+</span><span class="qrsr">' + esc(T("fs") + ": " + T("fsL")) + '</span></button></div>'
    + '<div class="qrtrsel"><label for="qr_tr">' + esc(T("tr")) + '</label><select id="qr_tr" onchange="qrTr(this.value)"><option value=""' + (trNow() ? '' : ' selected') + '>' + esc(T("trNone")) + '</option>'
    + TRS.map(function(x){ return '<option value="' + x.lang + '" lang="' + x.tag + '"' + (trNow() === x.lang ? ' selected' : '') + '>' + esc(x.name) + '</option>'; }).join("") + '</select></div>'
    + (r[3] > 10 ? '<div class="qrgo"><input type="number" id="qr_go" inputmode="numeric" min="1" max="' + r[3] + '" placeholder="1–' + r[3] + '" aria-label="' + esc(T("go")) + '" dir="ltr" onkeydown="if(event.key===\'Enter\')qrGo()"><button type="button" id="qr_gobtn" onclick="qrGo()">' + esc(T("goBtn")) + '</button></div>' : '')
    + '<a class="qrext" id="qr_ext" href="https://quran.com/' + r[0] + '" target="_blank" rel="noopener">' + esc(T("ext")) + ' ↗</a></div>'
    // 朗読: 「朗読を聞く」（いま見えている節から）と、読み手をえらぶ欄。音声は、押したときに、はじめて、取りに行く
    + '<div class="qrtools qrau"><button type="button" class="qrplay" id="qr_play" onclick="qrMain()">' + playInner() + '</button>'
    + '<div class="qrtrsel"><label for="qr_rc">' + esc(T("au")) + '</label><select id="qr_rc" onchange="qrRc(this.value)">'
    + RCS.map(function(x){ return '<option value="' + x.id + '"' + (rcNow() === x.id ? ' selected' : '') + '>' + esc(rcName(x)) + '</option>'; }).join("") + '</select></div></div>'
    + '<p class="qrhint">' + esc(T("bmHint")) + '</p><p class="qrhint" id="qr_auhint">' + esc(T("auHint")) + '</p></div>';
}
function navHtml(s){
  return '<div class="qrnav">'
    + '<button type="button" id="qr_prev" onclick="quranOpen(' + (s - 1) + ')"' + (s <= 1 ? ' disabled' : '') + '>‹ ' + esc(T("prev")) + (s > 1 ? '<br><small dir="ltr">' + esc(sName(s - 1)) + '</small>' : '') + '</button>'
    + '<button type="button" id="qr_next" onclick="quranOpen(' + (s + 1) + ')"' + (s >= 114 ? ' disabled' : '') + '>' + esc(T("next")) + ' ›' + (s < 114 ? '<br><small dir="ltr">' + esc(sName(s + 1)) + '</small>' : '') + '</button></div>';
}
function srcHtml(tr){
  return '<p class="qrsrc" id="qr_src">' + esc(T("src")) + ' <a href="https://tanzil.net/" target="_blank" rel="noopener" dir="ltr">tanzil.net</a></p>'
    // 訳の出どころ（QuranEnc.com の決まり: 出した所と出どころを書く・版の番号を書く・気づいたことは知らせる）
    // 朗読の出どころ（Quran Foundation の決まり: Quran Foundation と、読み手の名前を書く）
    + '<p class="qrsrc" id="qr_ausrc"><span id="qr_aur">' + esc(T("auSrc", { r:rcName(rcFind(rcNow())) })) + '</span> <a href="' + AU_SITE + '" target="_blank" rel="noopener" dir="ltr">everyayah.com</a></p>'
    + (tr ? '<p class="qrsrc" id="qr_trsrc">' + esc(T("trSrc", { t:tr.title, v:tr.ver })) + ' <a href="https://quranenc.com/en/browse/' + tr.key + '" target="_blank" rel="noopener" dir="ltr">QuranEnc.com</a><br>' + esc(T("trTell")) + '</p>' : '');
}
root.quranReader = function(){
  var s = ui.quranS, h = '<div class="listhead ph" id="quranhead">' + pageIco("quran") + '<span>' + esc(Q("tab")) + '</span></div>';
  if(!quranData || !okS(s)) return h;
  h += headHtml(s);
  load(s);
  var l = trNow(), tr = l ? trFind(l) : null; if(l) loadT(l, s);
  if(ST.st[s] === 1 || (ST.st[s] === 2 && !ready(s))) return h + '<div class="card qrmsg" id="qr_load">' + esc(Q("loading")) + '</div>';
  if(ST.st[s] !== 2) return h + '<div class="card qrmsg" id="qr_err">' + esc(T("bad")) + '<br><button type="button" class="qretry" id="qr_retry" onclick="qrRetry(' + s + ')">' + esc(Q("retry")) + '</button></div>' + srcHtml(null);
  var d = root.__QS[s], bms = bmLoad(), sp = split(s, d[0]), b = "";
  var td = (l && ST.tst[l + ":" + s] === 2) ? root.__QT[l][s] : null;   // 訳（読めたときだけ）
  if(l && !td) b += '<div class="card qrterr" id="qr_trerr"><span>' + esc(T("trErr")) + '</span><button type="button" id="qr_trretry" onclick="qrTrRetry()">' + esc(Q("retry")) + '</button></div>';
  // 本文は、esc() で「画面に置ける形」にするだけ（& < > " を、記号の書き方に直す。本文には、これらの文字は、ない）。文字そのものは、変えない。
  b += '<div class="qrbody" id="qr_body" lang="ar" dir="rtl" style="font-size:' + SIZES[sizeNow()] + 'px">';
  var pa = (PL.on && PL.s === s) ? PL.a : -1;   // いま流れている節（なければ -1）
  if(sp) b += '<div class="qrbsm' + (pa === 0 ? ' pl' : '') + '" id="qr_bsm">' + esc(sp[0]) + '</div>';
  d.forEach(function(text, k){
    var a = k + 1, on = bmHas(bms, s, a);
    // .qrx = 本文（そのまま）。.qrn = 節の番号（本文ではない。このアプリが、あとに置く印）
    b += '<div class="qrv' + (on ? ' on' : '') + (pa === a ? ' pl' : '') + '" id="qr_v' + a + '" data-a="' + a + '"><div class="qrvh"><p class="qrt"><span class="qrx">' + esc(a === 1 && sp ? sp[1] : text) + '</span> <button type="button" class="qrn" id="qr_n' + a + '" dir="ltr" onclick="qrPlay(' + a + ')"><span aria-hidden="true">' + a + '</span><span class="qrsr">' + esc(T("auFrom")) + ' (' + s + ':' + a + ')</span></button></p>'
      + '<button type="button" class="qrb" id="qr_b' + a + '" aria-pressed="' + on + '" aria-label="' + esc(T(on ? "bmDel" : "bmAdd")) + ' (' + s + ':' + a + ')" onclick="qrBm(' + s + ',' + a + ')">' + BM_ICON + '</button></div>';
    // 訳（.qrtr）と脚注（.qrfnt）も、esc() で画面に置ける形にするだけ。文字は、変えない・足さない・消さない（QuranEnc.com の決まり）
    if(td){
      b += '<p class="qrtr" id="qr_t' + a + '" lang="' + tr.tag + '" dir="' + tr.dir + '">' + esc(td.t[k]) + '</p>';
      if(td.f[k]) b += '<details class="qrfn" id="qr_f' + a + '" dir="' + tr.dir + '"><summary>' + esc(T("fn")) + '</summary><div class="qrfnt" lang="' + tr.tag + '">' + esc(td.f[k]) + '</div></details>';
    }
    b += '</div>';
  });
  return h + b + '</div>' + navHtml(s) + srcHtml(td ? tr : null) + '<div id="qr_plbox">' + plBarHtml() + '</div>';
};
root.qrRetry = function(s){ ST.st[s] = 0; render(); };
// 描いたあとで、開きたい節まで動かす（なければ、いちばん上）
root.quranShown = function(){
  var a = ui.quranA, e = a ? el("qr_v" + a) : null;
  if(!ready(ui.quranS)){ try{ window.scrollTo(0, 0); }catch(_){} return; }
  ui.quranA = 0;
  try{ if(e && a > 1) e.scrollIntoView({ block:"start" }); else window.scrollTo(0, 0); }catch(_){}
  saveLast(ui.quranS, a > 0 && e ? a : 1);
};
function saveLast(s, a){
  var k = s + ":" + a; if(ST.lastSaved === k) return; ST.lastSaved = k;
  lsSet(lastKey(), JSON.stringify({ s:s, a:a, t:Date.now() }));
}
// いま読んでいる節（画面の上から、はじめに見えている節）を、覚える
function track(){
  ST.saveT = null;
  if(ui.tab !== "quran" || !ui.quranS || !ready(ui.quranS)) return;
  if(PL.on && PL.s === ui.quranS && PL.a > 0) return;   // 朗読が流れている間は、聞いている節を、覚えている
  var a = topVerse(); if(a) saveLast(ui.quranS, a);
}
// いま、画面のいちばん上に見えている節の番号（なければ 0）
function topVerse(){
  var body = el("qr_body"); if(!body) return 0;
  var list = body.querySelectorAll(".qrv"), top = 84, i, r;
  for(i = 0; i < list.length; i++){ r = list[i].getBoundingClientRect(); if(r.bottom > top) return Number(list[i].getAttribute("data-a")) || 1; }
  return 0;
}
// 訳をえらぶ（"" = 訳なし）。えらびは、この端末の中にだけ、しまう（car-qtr）。読んでいた節に、もどる
root.qrTr = function(v){
  var a = topVerse();
  lsSet("car-qtr", trFind(v) ? v : "");
  if(ui.tab === "quran" && ui.quranS){ ui.quranA = a; render(); root.quranShown(); }
};
root.qrTrRetry = function(){
  var l = trNow(), s = ui.quranS; if(!l || !s) return;
  ui.quranA = topVerse(); ST.tst[l + ":" + s] = 0; render(); root.quranShown();
};
try{ window.addEventListener("scroll", function(){ if(!ST.saveT) ST.saveT = setTimeout(track, 350); }, { passive:true }); }catch(e){}
root.qrBm = function(s, a){
  var r = bmToggle(bmLoad(), s, a, Date.now());
  if(r.full){ alert(T("bmFull", { n:BM_MAX })); return; }
  if(!lsSet(bmKey(), JSON.stringify(r.list))) return;
  var b = el("qr_b" + a), v = el("qr_v" + a);
  if(b){ b.setAttribute("aria-pressed", String(r.on)); b.setAttribute("aria-label", T(r.on ? "bmDel" : "bmAdd") + " (" + s + ":" + a + ")"); }
  if(v) v.classList.toggle("on", r.on);
};
root.qrFs = function(d){
  var n = Math.max(0, Math.min(SIZES.length - 1, sizeNow() + (d > 0 ? 1 : -1))); lsSet("car-qfs", String(n));
  var b = el("qr_body"), s = el("qr_fs_s"), l = el("qr_fs_l");
  if(b) b.style.fontSize = SIZES[n] + "px"; if(s) s.disabled = n <= 0; if(l) l.disabled = n >= SIZES.length - 1;
};
root.qrGo = function(){
  var i = el("qr_go"); if(!i) return; var a = Number(String(i.value).trim()), e = okA(a, 286) ? el("qr_v" + a) : null;
  if(!e){ try{ i.focus(); i.select(); }catch(_){} return; }
  try{ i.blur(); e.scrollIntoView({ block:"start" }); }catch(_){}
  saveLast(ui.quranS, a);
};

// ---------- 朗読（音声） ----------
// ▶ を押したときに、はじめて、EveryAyah（Quran Foundation）から、その節の音声を取りに行く。押さなければ、何も取りに行かない。
// 流れるのは、開いている章だけ。章を閉じる・ほかのページへ行く・ほかの章を開くと、止まる。章の終わりで、止まる。
function rcNow(){ return rcPick(lsGet("car-qrc")); }
function rcName(r){ return (lang === "ar" || lang === "ur" || lang === "fa") ? r.ar : r.name; }
function playInner(){ var on = PL.on && PL.s === ui.quranS; return (on ? I_STOP : I_PLAY) + '<span>' + esc(T(on ? "auStop" : "auPlay")) + '</span>'; }
function plLabel(){ var r = quranData && quranData[PL.s - 1]; return r ? r[1] + (PL.a ? " " + PL.s + ":" + PL.a : "") : ""; }
function plNote(){ return PL.st === "err" ? T("auErr") : PL.st === "load" ? Q("loading") : rcName(rcFind(rcNow())); }
function auHere(){ return ui.tab === "quran" && ui.quranS === PL.s; }
function auClearT(){ if(PL.t){ clearTimeout(PL.t); PL.t = null; } }
// 下の帯（流している間だけ）
function plBarHtml(){
  if(!PL.on || PL.s !== ui.quranS) return "";
  var pz = PL.paused || PL.st === "err";
  return '<div class="qrplsp" aria-hidden="true"></div><div class="qrpl' + (PL.st === "err" ? ' err' : '') + '" id="qr_pl" role="region" aria-label="' + esc(T("auBar")) + '">'
    + '<div class="qrplx"><b id="qr_plt" dir="ltr">' + esc(plLabel()) + '</b><small id="qr_pls">' + esc(plNote()) + '</small></div>'
    + '<div class="qrplc" dir="ltr">'   // 前・流す/止める・次・おわり の並びは、どの言葉でも、同じ向き
    + '<button type="button" id="qr_plprev" aria-label="' + esc(T("auPrev")) + '" onclick="qrSkip(-1)"' + (auPrev(PL.s, PL.a) < 0 ? ' disabled' : '') + '>' + I_PREV + '</button>'
    + '<button type="button" class="go" id="qr_plgo" aria-label="' + esc(T(pz ? "auResume" : "auPause")) + '" onclick="qrToggle()">' + (pz ? I_PLAY : I_PAUSE) + '</button>'
    + '<button type="button" id="qr_plnext" aria-label="' + esc(T("auNext")) + '" onclick="qrSkip(1)"' + (auNext(PL.a, nOf(PL.s)) < 0 ? ' disabled' : '') + '>' + I_NEXT + '</button>'
    + '<button type="button" id="qr_plstop" aria-label="' + esc(T("auStop")) + '" onclick="qrStop()">' + I_STOP + '</button></div></div>';
}
// 流れている節が、画面の外なら、見える所まで動かす（いま、指で動かしている間は、動かさない）
function plFollow(e){
  if(Date.now() - PL.userAt < 4000) return;
  try{
    var r = e.getBoundingClientRect(), H = window.innerHeight || 800; if(r.top >= 84 && r.bottom <= H - 170) return;
    var calm = root.matchMedia && root.matchMedia("(prefers-reduced-motion: reduce)").matches;
    e.scrollIntoView({ block:(r.height > H - 260 ? "start" : "center"), behavior:(calm ? "auto" : "smooth") });
  }catch(_){}
}
// 画面を、いまの状態に合わせる（帯・上のボタン・流れている節の色）。move = 流れている節まで動かす
function plSync(move){
  var box = el("qr_plbox"), act = document.activeElement, fid = (act && act.id && /^qr_pl/.test(act.id)) ? act.id : "";
  if(box){
    box.innerHTML = plBarHtml();
    if(fid){ var f = el(fid) || el("qr_play"); if(f && f.disabled) f = el("qr_plgo"); try{ if(f) f.focus({ preventScroll:true }); }catch(_){} }   // 押していたボタンに、しるしを戻す
  }
  var pb = el("qr_play"); if(pb) pb.innerHTML = playInner();
  var body = el("qr_body"); if(!body) return;
  var old = body.querySelectorAll(".pl"), i; for(i = 0; i < old.length; i++) old[i].classList.remove("pl");
  var cur = (PL.on && PL.s === ui.quranS) ? (PL.a ? el("qr_v" + PL.a) : el("qr_bsm")) : null;
  if(cur){ cur.classList.add("pl"); if(move) plFollow(cur); }
}
// スマホの、かぎの画面・通知の所の ボタン（あれば）
function msSet(){
  try{
    if(!("mediaSession" in navigator)) return; var ms = navigator.mediaSession;
    if(root.MediaMetadata) ms.metadata = new root.MediaMetadata({ title:plLabel(), artist:rcName(rcFind(rcNow())), album:Q("tab") });
    ms.setActionHandler("play", function(){ if(PL.on && (PL.paused || PL.st === "err")) root.qrToggle(); });
    ms.setActionHandler("pause", function(){ if(PL.on && !PL.paused) root.qrToggle(); });
    ms.setActionHandler("previoustrack", function(){ root.qrSkip(-1); });
    ms.setActionHandler("nexttrack", function(){ root.qrSkip(1); });
    try{ ms.setActionHandler("stop", function(){ root.qrStop(); }); }catch(_){}
  }catch(_){}
}
function msClear(){
  try{
    if(!("mediaSession" in navigator)) return; navigator.mediaSession.metadata = null;
    ["play", "pause", "previoustrack", "nexttrack", "stop"].forEach(function(k){ try{ navigator.mediaSession.setActionHandler(k, null); }catch(_){} });
  }catch(_){}
}
function auFail(){ auClearT(); PL.st = "err"; PL.paused = true; try{ PL.au.pause(); }catch(_){} plSync(); }
function auEl(){
  if(PL.au) return PL.au;
  var a = PL.au = new Audio(); a.preload = "auto";
  a.addEventListener("ended", function(){ if(PL.on) auStep(1); });   // 終わったら、次の節へ
  a.addEventListener("playing", function(){ if(PL.on){ auClearT(); PL.st = "play"; PL.paused = false; plSync(); } });
  a.addEventListener("waiting", function(){ if(PL.on && !PL.paused && PL.st === "play"){ PL.st = "load"; plSync(); } });
  a.addEventListener("pause", function(){ if(PL.on && !PL.sw && !a.ended && PL.st !== "err" && !PL.paused){ PL.paused = true; PL.st = "pause"; plSync(); } });   // 電話・ほかのアプリなどで、止まったとき
  a.addEventListener("error", function(){ if(PL.on && !PL.sw) auFail(); });
  a.addEventListener("timeupdate", function(){ if(PL.on && !auHere()) root.qrStop(); });   // 章を出たのに、流れていたら、止める（念のため）
  return a;
}
// 次の節を、先に、取り寄せておく（間が、あかないように）。流しは、しない
function auWarm(a){
  var n = auNext(a, nOf(PL.s)); if(n < 0) return;
  try{ var w = PL.warm || (PL.warm = new Audio()); w.preload = "auto"; w.src = auUrl(rcNow(), PL.s, n, nOf(PL.s)); }catch(_){}
}
// 節 a（0 = ビスミッラー）を、流す
function auGo(a){
  var url = auUrl(rcNow(), PL.s, a, nOf(PL.s)), au = auEl(), seq = ++PL.seq, p = null;
  if(!url){ root.qrStop(); return; }
  PL.a = a; PL.paused = false; PL.st = "load"; auClearT();
  PL.t = setTimeout(function(){ if(PL.on && PL.seq === seq && PL.st === "load") auFail(); }, 25000);   // 25秒たっても流れなければ、だめ
  PL.sw = true;
  try{ au.src = url; p = au.play(); }catch(_){ p = null; }
  PL.sw = false;
  if(p && typeof p.then === "function") p.then(null, function(e){ if(!PL.on || PL.seq !== seq || (e && e.name === "AbortError")) return; auFail(); });
  if(a > 0) saveLast(PL.s, a);   // 「前回の続き」は、聞いていた節
  plSync(true); msSet(); auWarm(a);
}
function auStep(d){
  if(!PL.on) return;
  if(!auHere()){ root.qrStop(); return; }
  var n = d > 0 ? auNext(PL.a, nOf(PL.s)) : auPrev(PL.s, PL.a);
  if(n < 0){ if(d > 0) root.qrStop(); return; }   // 章の終わりで、止まる
  auGo(n);
}
// アザーンが流れていたら、止める（音を、重ねない。自分で ▶ を押した人の えらびを、先にする）
function auQuiet(){ try{ if(root.adhanPlaying && typeof root.adhanStop === "function") root.adhanStop(); }catch(_){} }
// a の節から流す（a がなければ、いま画面の上に見えている節から）。第1節からのときは、先に、ビスミッラー
root.qrPlay = function(a){
  var s = ui.quranS; if(ui.tab !== "quran" || !s || !ready(s)) return;
  auQuiet();
  var from = okA(Number(a), nOf(s)) ? Number(a) : (topVerse() || 1);
  PL.on = true; PL.s = s;
  auGo(auFirst(s, from));
};
// 上のボタン: 流していなければ、流す。流していれば、止める
root.qrMain = function(){ if(PL.on && PL.s === ui.quranS) root.qrStop(); else root.qrPlay(); };
// 帯のまんなかのボタン: 流す ⇄ 一時停止（だめだったときは、同じ節を、もう一度）
root.qrToggle = function(){
  if(!PL.on){ root.qrPlay(); return; }
  if(PL.st === "err"){ auQuiet(); auGo(PL.a); return; }
  var au = auEl(), p = null, seq = PL.seq;
  if(PL.paused){
    auQuiet(); PL.paused = false; PL.st = "load"; plSync();
    try{ p = au.play(); }catch(_){ p = null; }
    if(p && typeof p.then === "function") p.then(null, function(e){ if(!PL.on || PL.seq !== seq || (e && e.name === "AbortError")) return; auFail(); });
  } else { PL.paused = true; PL.st = "pause"; try{ au.pause(); }catch(_){} plSync(); }
};
// アザーンが流れるとき（index.html が呼ぶ）: 朗読を、一時停止にする
root.qrPause = function(){ dpStop(); if(PL.on && !PL.paused && PL.st !== "err"){ PL.paused = true; PL.st = "pause"; try{ PL.au.pause(); }catch(_){} plSync(); } };
root.qrSkip = function(d){ auStep(d > 0 ? 1 : -1); };
root.qrStop = function(){
  dpStop();   // ドゥアーのページの朗読も、止める
  if(!PL.on) return;
  PL.on = false; PL.seq++; PL.st = ""; PL.paused = false; auClearT();
  PL.sw = true;
  try{ PL.au.pause(); PL.au.removeAttribute("src"); PL.au.load(); }catch(_){}   // 取り寄せも、やめる
  try{ if(PL.warm){ PL.warm.removeAttribute("src"); PL.warm.load(); } }catch(_){}
  PL.sw = false;
  plSync(); msClear();
};
// 読み手をえらぶ。えらびは、この端末の中にだけ、しまう（car-qrc）。流している間なら、同じ節を、新しい読み手で
root.qrRc = function(v){
  var id = rcPick(v); lsSet("car-qrc", id);
  var e = el("qr_aur"), sel = el("qr_rc"); if(e) e.textContent = T("auSrc", { r:rcName(rcFind(id)) }); if(sel && sel.value !== id) sel.value = id;
  if(PL.on && auHere()) auGo(PL.a);
};
// ---------- ドゥアー（コーランの中の、祈りの言葉）のページ ----------
// 本文（/dua/q.js）と訳（/dua/t-<言葉>.js）は、読む画面と同じ出どころのものを、節ごと、そのまま写したもの。ここでは「読んで、そのまま画面に置く」だけ。
// 訳の言葉（car-qtr）・文字の大きさ（car-qfs）・読み手（car-qrc）は、読む画面と同じ えらび。
function dLoad(){
  if(DS.q) return; DS.q = 1;
  carxLoad("/dua/q.js?v=" + DUA_VER + "-" + txtVer(), function(ok){ DS.q = (ok && duaGood(root.__DQ)) ? 2 : 3; if(ui.tab === "dua") render(); });
}
function dLoadT(l){
  if(DS.t[l]) return; DS.t[l] = 1;
  carxLoad("/dua/t-" + l + ".js?v=" + encodeURIComponent(trFind(l).ver + "-" + DUA_VER), function(ok){
    DS.t[l] = (ok && duaTGood(root.__DT && root.__DT[l], trFind(l))) ? 2 : 3;
    if(ui.tab === "dua" && trNow() === l) render();
  });
}
function dReady(){ var l = trNow(), x = l ? DS.t[l] : 2; return DS.q === 2 && (x === 2 || x === 3); }
function dLabel(r){ var q = quranData && quranData[r.s - 1]; return (q ? q[1] + " " : "") + r.s + ":" + r.a + (r.b > r.a ? "–" + r.b : ""); }
function dRefText(r){ return r.s + ":" + r.a + (r.b > r.a ? "-" + r.b : ""); }
function dpShown(ref){ return DP.on && DP.ref === ref && DP.st !== "err"; }   // ボタンを「止める」にするか（だめだったときは、▶ に戻す）
function dpInner(on){ return (on ? I_STOP : I_PLAY) + '<span>' + esc(T(on ? "auStop" : "auPlay")) + '</span>'; }
function dpNow(){ var x = DP.on ? DP.q[DP.k] : null; return x ? (x[1] === 0 ? "dua_bs_" + x[0] : "dua_v_" + x[0] + "_" + x[1]) : ""; }   // いま流れている節の id
function dHead(){
  var fs = sizeNow();
  return '<div class="card qrtop" id="dua_top"><div class="qrtools"><div class="qrfs" role="group" aria-label="' + esc(T("fs")) + '">'
    + '<button type="button" class="sm" id="dua_fs_s" onclick="duaFs(-1)"' + (fs <= 0 ? ' disabled' : '') + '><span aria-hidden="true" dir="ltr">A−</span><span class="qrsr">' + esc(T("fs") + ": " + T("fsS")) + '</span></button>'
    + '<button type="button" class="lg" id="dua_fs_l" onclick="duaFs(1)"' + (fs >= SIZES.length - 1 ? ' disabled' : '') + '><span aria-hidden="true" dir="ltr">A+</span><span class="qrsr">' + esc(T("fs") + ": " + T("fsL")) + '</span></button></div>'
    + '<div class="qrtrsel"><label for="dua_tr">' + esc(T("tr")) + '</label><select id="dua_tr" onchange="duaTr(this.value)"><option value=""' + (trNow() ? '' : ' selected') + '>' + esc(T("trNone")) + '</option>'
    + TRS.map(function(x){ return '<option value="' + x.lang + '" lang="' + x.tag + '"' + (trNow() === x.lang ? ' selected' : '') + '>' + esc(x.name) + '</option>'; }).join("") + '</select></div>'
    + '<div class="qrtrsel"><label for="dua_rc">' + esc(T("au")) + '</label><select id="dua_rc" onchange="duaRc(this.value)">'
    + RCS.map(function(x){ return '<option value="' + x.id + '"' + (rcNow() === x.id ? ' selected' : '') + '>' + esc(rcName(x)) + '</option>'; }).join("") + '</select></div></div>'
    + '<p class="qrhint" id="dua_hint">' + esc(T("duaHint")) + '</p></div>';
}
root.duaPage = function(){
  var h = '<div class="listhead ph" id="duahead">' + pageIco("dua") + '<span>' + esc(Q("dua")) + '</span></div>'
    + '<div class="card advlead qlead" id="dua_lead">' + esc(T("duaLead")) + '<div class="free">' + esc(T("duaNote")) + '</div></div>';
  if(!quranData) return h;
  dLoad();
  var l = trNow(), tr = l ? trFind(l) : null; if(l) dLoadT(l);
  h += dHead();
  if(DS.q === 1 || (DS.q === 2 && !dReady())) return h + '<div class="card qrmsg" id="dua_load">' + esc(Q("loading")) + '</div>';
  if(DS.q !== 2) return h + '<div class="card qrmsg" id="dua_err">' + esc(T("bad")) + '<br><button type="button" class="qretry" id="dua_retry" onclick="duaRetry()">' + esc(Q("retry")) + '</button></div>' + srcHtml(null);
  var dq = root.__DQ, td = (l && DS.t[l] === 2) ? root.__DT[l] : null, fs = SIZES[sizeNow()], now = dpNow(), b = "";
  if(l && !td) b += '<div class="card qrterr" id="dua_trerr"><span>' + esc(T("trErr")) + '</span><button type="button" id="dua_trretry" onclick="duaTrRetry()">' + esc(Q("retry")) + '</button></div>';
  b += '<div class="duanav" id="dua_nav" role="group" aria-label="' + esc(T("duaNav")) + '">'
    + DUAS.map(function(g){ return '<button type="button" id="dua_n_' + g.k + '" onclick="duaGo(\'' + g.k + '\')">' + esc(T("duaT_" + g.k)) + '</button>'; }).join("") + '</div>';
  DUAS.forEach(function(g){
    b += '<div class="hh duah" id="dua_h_' + g.k + '">' + esc(T("duaT_" + g.k)) + '</div>';
    g.v.forEach(function(x){
      var r = duaRef(x); if(!r) return;
      var ref = dRefText(r), on = dpShown(ref), a, k, text, sp;
      // 見出しの行（このアプリの言葉）: 章の名前と節の番号・「朗読を聞く」・「読む画面で開く」
      b += '<div class="duahd" id="dua_i_' + r.id + '"><b dir="ltr">' + esc(dLabel(r)) + '</b>'
        + '<button type="button" class="duap" id="dua_p_' + r.id + '" data-r="' + ref + '" aria-label="' + esc(T(on ? "auStop" : "auPlay")) + ' (' + ref + ')" onclick="duaPlay(\'' + ref + '\')">' + dpInner(on) + '</button>'
        + '<button type="button" class="duao" id="dua_o_' + r.id + '" aria-label="' + esc(T("duaOpen")) + ' (' + ref + ')" onclick="duaOpen(' + r.s + ',' + r.a + ')"><span>' + esc(T("duaOpen")) + '</span></button></div>'
        + '<div class="duaerr" id="dua_e_' + r.id + '" data-r="' + ref + '" role="status">' + (DP.on && DP.ref === ref && DP.st === "err" ? esc(T("auErr")) : '') + '</div>';
      // 本文は、esc() で「画面に置ける形」にするだけ。文字そのものは、変えない（読む画面と同じ）
      b += '<div class="qrbody duab' + (DP.on && DP.ref === ref ? ' pl' : '') + '" id="dua_b_' + r.id + '" data-r="' + ref + '" lang="ar" dir="rtl" style="font-size:' + fs + 'px">';
      for(a = r.a; a <= r.b; a++){
        k = r.s + ":" + a; text = dq[k]; sp = a === 1 ? split(r.s, text) : null;
        if(sp) b += '<div class="qrbsm' + (now === "dua_bs_" + r.s ? ' pl' : '') + '" id="dua_bs_' + r.s + '">' + esc(sp[0]) + '</div>';
        b += '<div class="qrv' + (now === "dua_v_" + r.s + "_" + a ? ' pl' : '') + '" id="dua_v_' + r.s + '_' + a + '"><div class="qrvh"><p class="qrt"><span class="qrx">' + esc(sp ? sp[1] : text) + '</span> <span class="qrn duan" dir="ltr">' + a + '</span></p></div>';
        // 訳と脚注も、そのまま（QuranEnc.com の決まり）
        if(td){
          b += '<p class="qrtr" id="dua_t_' + r.s + '_' + a + '" lang="' + tr.tag + '" dir="' + tr.dir + '">' + esc(td.t[k]) + '</p>';
          if(td.f[k]) b += '<details class="qrfn" id="dua_f_' + r.s + '_' + a + '" dir="' + tr.dir + '"><summary>' + esc(T("fn")) + '</summary><div class="qrfnt" lang="' + tr.tag + '">' + esc(td.f[k]) + '</div></details>';
        }
        b += '</div>';
      }
      b += '</div>';
    });
  });
  return h + b + srcHtml(td ? tr : null);
};
root.duaRetry = function(){ DS.q = 0; render(); };
root.duaTrRetry = function(){ var l = trNow(); if(!l) return; DS.t[l] = 0; render(); };
root.duaTr = function(v){ lsSet("car-qtr", trFind(v) ? v : ""); if(ui.tab === "dua") render(); };
root.duaFs = function(d){
  var n = Math.max(0, Math.min(SIZES.length - 1, sizeNow() + (d > 0 ? 1 : -1))); lsSet("car-qfs", String(n));
  Array.prototype.forEach.call(document.querySelectorAll(".duab"), function(e){ e.style.fontSize = SIZES[n] + "px"; });
  var s = el("dua_fs_s"), l = el("dua_fs_l"); if(s) s.disabled = n <= 0; if(l) l.disabled = n >= SIZES.length - 1;
};
root.duaGo = function(k){ var e = el("dua_h_" + k); try{ if(e) e.scrollIntoView({ block:"start" }); }catch(_){} };
// 読む画面で、その節を開く（ページを変えるので、朗読は止まる）
root.duaOpen = function(s, a){ navTo("quran"); quranOpen(s, a); };
// --- ドゥアーの朗読: 1つの項目の節を、順に流して、終わったら止まる（一時停止は、ない。もう一度押すと、止まる）
function dpClearT(){ if(DP.t){ clearTimeout(DP.t); DP.t = null; } }
// ボタン・色・知らせを、いまの状態に合わせる（ページを、かき直さない）
function dpSync(){
  if(typeof document === "undefined") return;
  var now = dpNow();
  Array.prototype.forEach.call(document.querySelectorAll(".duap"), function(b){
    var ref = b.getAttribute("data-r"), on = dpShown(ref);
    b.innerHTML = dpInner(on); b.setAttribute("aria-label", T(on ? "auStop" : "auPlay") + " (" + ref + ")");
  });
  Array.prototype.forEach.call(document.querySelectorAll(".duab"), function(e){ e.classList.toggle("pl", DP.on && DP.ref === e.getAttribute("data-r")); });
  Array.prototype.forEach.call(document.querySelectorAll(".duab .qrv,.duab .qrbsm"), function(e){ e.classList.toggle("pl", !!now && e.id === now); });
  Array.prototype.forEach.call(document.querySelectorAll(".duaerr"), function(e){ var t = (DP.on && DP.st === "err" && DP.ref === e.getAttribute("data-r")) ? T("auErr") : ""; if(e.textContent !== t) e.textContent = t; });
}
function dpFail(){ dpClearT(); DP.st = "err"; DP.sw = true; try{ DP.au.pause(); }catch(_){} DP.sw = false; dpSync(); }
function dpEl(){
  if(DP.au) return DP.au;
  var a = DP.au = new Audio(); a.preload = "auto";
  a.addEventListener("ended", function(){ if(!DP.on) return; if(DP.k + 1 < DP.q.length){ DP.k++; dpGo(); } else dpStop(); });   // 次の節へ。最後なら、止まる
  a.addEventListener("playing", function(){ if(DP.on){ dpClearT(); DP.st = "play"; dpSync(); } });
  a.addEventListener("pause", function(){ if(DP.on && !DP.sw && !a.ended && DP.st === "play") dpStop(); });   // 電話・ほかのアプリなどで止まったら、止める
  a.addEventListener("error", function(){ if(DP.on && !DP.sw) dpFail(); });
  a.addEventListener("timeupdate", function(){ if(DP.on && ui.tab !== "dua") dpStop(); });   // ページを出たのに、流れていたら、止める（念のため）
  return a;
}
function dpGo(){
  var x = DP.q[DP.k], url = x ? auUrl(rcNow(), x[0], x[1], nOf(x[0])) : "", au = dpEl(), seq = ++DP.seq, p = null;
  if(!url){ dpStop(); return; }
  DP.st = "load"; dpClearT();
  DP.t = setTimeout(function(){ if(DP.on && DP.seq === seq && DP.st === "load") dpFail(); }, 25000);   // 25秒たっても流れなければ、だめ
  DP.sw = true;
  try{ au.src = url; p = au.play(); }catch(_){ p = null; }
  DP.sw = false;
  if(p && typeof p.then === "function") p.then(null, function(e){ if(!DP.on || DP.seq !== seq || (e && e.name === "AbortError")) return; dpFail(); });
  dpSync();
}
function dpStop(){
  if(!DP.on) return;
  DP.on = false; DP.seq++; DP.st = ""; dpClearT();
  DP.sw = true;
  try{ DP.au.pause(); DP.au.removeAttribute("src"); DP.au.load(); }catch(_){}   // 取り寄せも、やめる
  DP.sw = false;
  DP.ref = ""; DP.q = []; DP.k = 0; dpSync();
}
// 項目の「朗読を聞く」: 流す。流している項目を、もう一度押すと、止まる。だめだったときは、同じ節を、もう一度
root.duaPlay = function(ref){
  var r = duaRef(ref); if(ui.tab !== "dua" || !r || DS.q !== 2 || !quranData) return;
  ref = dRefText(r);
  if(DP.on && DP.ref === ref){
    if(DP.st === "err"){ auQuiet(); dpGo(); } else dpStop();
    return;
  }
  dpStop(); root.qrStop(); auQuiet();
  DP.on = true; DP.ref = ref; DP.q = duaQueue(r); DP.k = 0; dpGo();
};
// 読み手をえらぶ（読む画面と同じ えらび）。流している間なら、同じ節を、新しい読み手で
root.duaRc = function(v){ root.qrRc(v); var sel = el("dua_rc"), id = rcNow(); if(sel && sel.value !== id) sel.value = id; if(DP.on) dpGo(); };
root.duaAuState = function(){ return { on:DP.on, ref:DP.ref, k:DP.k, n:DP.q.length, st:DP.st, now:dpNow(), rc:rcNow(), src:(DP.au ? (DP.au.getAttribute("src") || "") : "") }; };   // 試験が、状態を見るため
root.qrAuState = function(){ return { on:PL.on, s:PL.s, a:PL.a, st:PL.st, paused:PL.paused, rc:rcNow(), aup:(PL.au ? PL.au.paused : null), src:(PL.au ? (PL.au.getAttribute("src") || "") : "") }; };   // 試験が、状態を見るため
try{
  ["touchmove", "wheel"].forEach(function(k){ window.addEventListener(k, function(){ PL.userAt = Date.now(); }, { passive:true }); });
  window.addEventListener("keydown", function(e){ if(/^(PageUp|PageDown|ArrowUp|ArrowDown|Home|End)$/.test(e.key || "")) PL.userAt = Date.now(); });
}catch(e){}
})(typeof window !== "undefined" ? window : this);
