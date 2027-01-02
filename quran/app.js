// MUSLIM SUPPORT JAPAN — コーランを読む画面（2027-01）
// index.html が、「コーラン」のページを開いたときに読み込む（quranHtml → qrxLoad）。直したら、index.html の QRX_VER を1つ上げる。
// 本文: /quran/s001.js … s114.js = Tanzil Quran Text (Uthmani, Version 1.1)。tools/quran/build.js が、もとの文を、章ごとに分けただけのもの。
//   本文は、1文字も変えない（Tanzil の決まり。仕様書の決まり）。このファイルは、本文を「読んで、そのまま画面に置く」だけ。正規化・置きかえ・並べかえは、しない。
// 文字: /fonts/amiri-quran.woff2 = Amiri Quran（SIL Open Font License 1.1。fonts/OFL-AmiriQuran.txt）。本文で使う69種類の文字が、ぜんぶ入っている。
// この端末の中にだけ、しまうもの（サーバーには、送らない）:
//   car-qbm-<利用者>（しおり）・car-qlast-<利用者>（最後に読んだ所）・car-qfs（文字の大きさ）・car-qoff（全部の章を保存した印）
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

// ---------- 言葉（10の言葉） ----------
var QRL = {
ja:{ cont:"前回の続き", ayah:"{n}節", bms:"しおり", bmAdd:"しおりをつける", bmDel:"しおりを外す", bmHint:"節の横の印を押すと、しおりになります。しおりと、読んだ所は、このスマホの中だけに残ります。", bmFull:"しおりは、{n}個までです。古いしおりを外してください。", fs:"文字の大きさ", fsS:"小さく", fsL:"大きく", go:"節の番号", goBtn:"行く", back:"章の一覧", prev:"前の章", next:"次の章", ext:"訳・朗読（Quran.com）", src:"本文は、Tanzil Quran Text（Uthmani, Version 1.1）です。変えずに、そのまま出しています。", off:"全部の章を、このスマホに保存する", offSub:"電波がない所でも、読めるようになります（約1.6MB）。", offRun:"保存しています… {a} / {b}", offDone:"保存しました。電波がなくても、全部の章を読めます。", offErr:"保存できませんでした。電波のよい所で、もう一度ためしてください。", bad:"本文を、正しく読み込めませんでした。もう一度ためしてください。" },
en:{ cont:"Continue reading", ayah:"Verse {n}", bms:"Bookmarks", bmAdd:"Add bookmark", bmDel:"Remove bookmark", bmHint:"Tap the mark beside a verse to bookmark it. Bookmarks and your last-read place are kept only on this phone.", bmFull:"You can keep up to {n} bookmarks. Please remove an old one.", fs:"Text size", fsS:"Smaller", fsL:"Larger", go:"Verse number", goBtn:"Go", back:"Surah list", prev:"Previous surah", next:"Next surah", ext:"Translations & recitation (Quran.com)", src:"The text is Tanzil Quran Text (Uthmani, Version 1.1), shown exactly as published, without changes.", off:"Save all surahs on this phone", offSub:"You can then read without a connection (about 1.6 MB).", offRun:"Saving… {a} / {b}", offDone:"Saved. You can read every surah without a connection.", offErr:"Could not save. Please try again where the connection is good.", bad:"The text could not be loaded correctly. Please try again." },
ar:{ cont:"متابعة القراءة", ayah:"الآية {n}", bms:"العلامات المرجعية", bmAdd:"إضافة علامة", bmDel:"إزالة العلامة", bmHint:"اضغط على العلامة بجانب الآية لحفظها. العلامات وآخر موضع قرأته تُحفظ على هذا الهاتف فقط.", bmFull:"يمكنك حفظ {n} علامة كحدّ أقصى. يرجى إزالة علامة قديمة.", fs:"حجم الخط", fsS:"تصغير", fsL:"تكبير", go:"رقم الآية", goBtn:"اذهب", back:"قائمة السور", prev:"السورة السابقة", next:"السورة التالية", ext:"الترجمات والتلاوة (Quran.com)", src:"النص هو Tanzil Quran Text (Uthmani, Version 1.1)، ويُعرض كما نُشر دون أي تغيير.", off:"حفظ جميع السور على هذا الهاتف", offSub:"لتتمكن من القراءة دون اتصال (حوالي 1.6 ميغابايت).", offRun:"جارٍ الحفظ… {a} / {b}", offDone:"تم الحفظ. يمكنك قراءة جميع السور دون اتصال.", offErr:"تعذّر الحفظ. يرجى المحاولة مرة أخرى في مكان فيه اتصال جيد.", bad:"تعذّر تحميل النص بشكل صحيح. يرجى المحاولة مرة أخرى." },
ur:{ cont:"پڑھنا جاری رکھیں", ayah:"آیت {n}", bms:"نشانیاں", bmAdd:"نشانی لگائیں", bmDel:"نشانی ہٹائیں", bmHint:"آیت کے ساتھ والے نشان کو دبائیں تو نشانی لگ جائے گی۔ نشانیاں اور آخری پڑھی ہوئی جگہ صرف اسی فون میں محفوظ رہتی ہیں۔", bmFull:"آپ زیادہ سے زیادہ {n} نشانیاں رکھ سکتے ہیں۔ براہِ کرم کوئی پرانی نشانی ہٹائیں۔", fs:"متن کا سائز", fsS:"چھوٹا", fsL:"بڑا", go:"آیت نمبر", goBtn:"جائیں", back:"سورتوں کی فہرست", prev:"پچھلی سورت", next:"اگلی سورت", ext:"ترجمے اور تلاوت (Quran.com)", src:"متن Tanzil Quran Text (Uthmani, Version 1.1) ہے، اور بغیر کسی تبدیلی کے ویسے ہی دکھایا گیا ہے۔", off:"تمام سورتیں اس فون میں محفوظ کریں", offSub:"پھر آپ انٹرنیٹ کے بغیر بھی پڑھ سکیں گے (تقریباً 1.6 MB)۔", offRun:"محفوظ ہو رہا ہے… {a} / {b}", offDone:"محفوظ ہو گیا۔ اب آپ انٹرنیٹ کے بغیر تمام سورتیں پڑھ سکتے ہیں۔", offErr:"محفوظ نہیں ہو سکا۔ اچھے کنکشن والی جگہ پر دوبارہ کوشش کریں۔", bad:"متن درست طور پر لوڈ نہیں ہو سکا۔ دوبارہ کوشش کریں۔" },
id:{ cont:"Lanjutkan membaca", ayah:"Ayat {n}", bms:"Penanda", bmAdd:"Tambah penanda", bmDel:"Hapus penanda", bmHint:"Ketuk tanda di samping ayat untuk menandainya. Penanda dan tempat terakhir dibaca hanya disimpan di ponsel ini.", bmFull:"Anda bisa menyimpan hingga {n} penanda. Silakan hapus penanda lama.", fs:"Ukuran teks", fsS:"Perkecil", fsL:"Perbesar", go:"Nomor ayat", goBtn:"Buka", back:"Daftar surah", prev:"Surah sebelumnya", next:"Surah berikutnya", ext:"Terjemahan & murotal (Quran.com)", src:"Teksnya adalah Tanzil Quran Text (Uthmani, Version 1.1), ditampilkan persis seperti yang diterbitkan, tanpa perubahan.", off:"Simpan semua surah di ponsel ini", offSub:"Setelah itu Anda bisa membaca tanpa koneksi (sekitar 1.6 MB).", offRun:"Menyimpan… {a} / {b}", offDone:"Tersimpan. Anda bisa membaca semua surah tanpa koneksi.", offErr:"Gagal menyimpan. Silakan coba lagi di tempat dengan sinyal yang baik.", bad:"Teks tidak dapat dimuat dengan benar. Silakan coba lagi." },
bn:{ cont:"পড়া চালিয়ে যান", ayah:"আয়াত {n}", bms:"বুকমার্ক", bmAdd:"বুকমার্ক যোগ করুন", bmDel:"বুকমার্ক সরান", bmHint:"আয়াতের পাশের চিহ্নে চাপ দিলে বুকমার্ক হবে। বুকমার্ক ও শেষ পড়ার জায়গা শুধু এই ফোনেই থাকে।", bmFull:"সর্বোচ্চ {n}টি বুকমার্ক রাখা যায়। একটি পুরোনো বুকমার্ক সরান।", fs:"লেখার আকার", fsS:"ছোট", fsL:"বড়", go:"আয়াত নম্বর", goBtn:"যান", back:"সূরার তালিকা", prev:"আগের সূরা", next:"পরের সূরা", ext:"অনুবাদ ও তিলাওয়াত (Quran.com)", src:"মূল পাঠটি Tanzil Quran Text (Uthmani, Version 1.1); কোনো পরিবর্তন ছাড়া, যেমন প্রকাশিত তেমনই দেখানো হয়েছে।", off:"সব সূরা এই ফোনে সংরক্ষণ করুন", offSub:"তখন সংযোগ ছাড়াও পড়তে পারবেন (প্রায় 1.6 MB)।", offRun:"সংরক্ষণ হচ্ছে… {a} / {b}", offDone:"সংরক্ষিত হয়েছে। সংযোগ ছাড়াই সব সূরা পড়তে পারবেন।", offErr:"সংরক্ষণ করা যায়নি। ভালো সংযোগ আছে এমন জায়গায় আবার চেষ্টা করুন।", bad:"মূল পাঠ সঠিকভাবে লোড করা যায়নি। আবার চেষ্টা করুন।" },
ms:{ cont:"Sambung membaca", ayah:"Ayat {n}", bms:"Penanda", bmAdd:"Tambah penanda", bmDel:"Buang penanda", bmHint:"Ketik tanda di sebelah ayat untuk menandakannya. Penanda dan tempat terakhir dibaca hanya disimpan dalam telefon ini.", bmFull:"Anda boleh menyimpan sehingga {n} penanda. Sila buang penanda lama.", fs:"Saiz teks", fsS:"Kecilkan", fsL:"Besarkan", go:"Nombor ayat", goBtn:"Pergi", back:"Senarai surah", prev:"Surah sebelumnya", next:"Surah seterusnya", ext:"Terjemahan & bacaan (Quran.com)", src:"Teks ini ialah Tanzil Quran Text (Uthmani, Version 1.1), dipaparkan tepat seperti yang diterbitkan, tanpa perubahan.", off:"Simpan semua surah dalam telefon ini", offSub:"Selepas itu anda boleh membaca tanpa sambungan (kira-kira 1.6 MB).", offRun:"Menyimpan… {a} / {b}", offDone:"Disimpan. Anda boleh membaca semua surah tanpa sambungan.", offErr:"Tidak dapat disimpan. Sila cuba lagi di tempat yang mempunyai sambungan yang baik.", bad:"Teks tidak dapat dimuatkan dengan betul. Sila cuba lagi." },
tr:{ cont:"Okumaya devam et", ayah:"{n}. ayet", bms:"Yer imleri", bmAdd:"Yer imi ekle", bmDel:"Yer imini kaldır", bmHint:"Yer imi eklemek için ayetin yanındaki işarete dokunun. Yer imleri ve en son okuduğunuz yer yalnızca bu telefonda saklanır.", bmFull:"En fazla {n} yer imi saklayabilirsiniz. Lütfen eski bir yer imini kaldırın.", fs:"Yazı boyutu", fsS:"Küçült", fsL:"Büyüt", go:"Ayet numarası", goBtn:"Git", back:"Sure listesi", prev:"Önceki sure", next:"Sonraki sure", ext:"Meal ve tilavet (Quran.com)", src:"Metin, Tanzil Quran Text (Uthmani, Version 1.1) metnidir; yayımlandığı gibi, değiştirilmeden gösterilir.", off:"Tüm sureleri bu telefona kaydet", offSub:"Böylece bağlantı olmadan da okuyabilirsiniz (yaklaşık 1.6 MB).", offRun:"Kaydediliyor… {a} / {b}", offDone:"Kaydedildi. Tüm sureleri bağlantı olmadan okuyabilirsiniz.", offErr:"Kaydedilemedi. Lütfen bağlantının iyi olduğu bir yerde tekrar deneyin.", bad:"Metin doğru şekilde yüklenemedi. Lütfen tekrar deneyin." },
fa:{ cont:"ادامهٔ خواندن", ayah:"آیهٔ {n}", bms:"نشانه‌ها", bmAdd:"افزودن نشانه", bmDel:"برداشتن نشانه", bmHint:"برای نشانه‌گذاری، روی علامت کنار آیه بزنید. نشانه‌ها و آخرین جای خوانده‌شده فقط در همین گوشی نگه داشته می‌شوند.", bmFull:"حداکثر {n} نشانه می‌توانید نگه دارید. لطفاً یک نشانهٔ قدیمی را بردارید.", fs:"اندازهٔ متن", fsS:"کوچک‌تر", fsL:"بزرگ‌تر", go:"شمارهٔ آیه", goBtn:"برو", back:"فهرست سوره‌ها", prev:"سورهٔ قبلی", next:"سورهٔ بعدی", ext:"ترجمه و تلاوت (Quran.com)", src:"متن، Tanzil Quran Text (Uthmani, Version 1.1) است و همان‌گونه که منتشر شده، بدون تغییر نمایش داده می‌شود.", off:"ذخیرهٔ همهٔ سوره‌ها در این گوشی", offSub:"پس از آن می‌توانید بدون اتصال هم بخوانید (حدود 1.6 مگابایت).", offRun:"در حال ذخیره… {a} / {b}", offDone:"ذخیره شد. می‌توانید همهٔ سوره‌ها را بدون اتصال بخوانید.", offErr:"ذخیره نشد. لطفاً در جایی با اتصال خوب دوباره امتحان کنید.", bad:"متن به‌درستی بارگیری نشد. لطفاً دوباره امتحان کنید." },
uz:{ cont:"Oʻqishni davom ettirish", ayah:"{n}-oyat", bms:"Xatchoʻplar", bmAdd:"Xatchoʻp qoʻshish", bmDel:"Xatchoʻpni olib tashlash", bmHint:"Xatchoʻp qoʻyish uchun oyat yonidagi belgini bosing. Xatchoʻplar va oxirgi oʻqilgan joy faqat shu telefonda saqlanadi.", bmFull:"Koʻpi bilan {n} ta xatchoʻp saqlash mumkin. Eski xatchoʻpni olib tashlang.", fs:"Matn oʻlchami", fsS:"Kichraytirish", fsL:"Kattalashtirish", go:"Oyat raqami", goBtn:"Oʻtish", back:"Suralar roʻyxati", prev:"Oldingi sura", next:"Keyingi sura", ext:"Tarjima va tilovat (Quran.com)", src:"Matn — Tanzil Quran Text (Uthmani, Version 1.1); nashr etilganidek, oʻzgartirishsiz koʻrsatiladi.", off:"Barcha suralarni shu telefonga saqlash", offSub:"Shundan soʻng aloqasiz ham oʻqiy olasiz (taxminan 1.6 MB).", offRun:"Saqlanmoqda… {a} / {b}", offDone:"Saqlandi. Barcha suralarni aloqasiz oʻqishingiz mumkin.", offErr:"Saqlab boʻlmadi. Aloqa yaxshi joyda qayta urinib koʻring.", bad:"Matnni toʻgʻri yuklab boʻlmadi. Qayta urinib koʻring." }
};

if(typeof module !== "undefined" && module.exports){ module.exports = { split:split, bmClean:bmClean, bmHas:bmHas, bmToggle:bmToggle, lastClean:lastClean, sizeClean:sizeClean, pad:pad, SIZES:SIZES, SIZE0:SIZE0, BM_MAX:BM_MAX, QRL:QRL }; return; }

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
var FONT_URL = "/fonts/amiri-quran.woff2?v=" + FONT_VER;
var BM_ICON = '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 3.8h10a1 1 0 0 1 1 1v15.6l-6-4-6 4V4.8a1 1 0 0 1 1-1z"/></svg>';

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
  + '.qrv{display:flex;align-items:flex-start;gap:10px;padding:10px 0;border-bottom:1px solid var(--line);scroll-margin-top:76px}.qrv:last-child{border-bottom:0}.qrv.on{background:linear-gradient(to left,rgba(201,162,74,.16),rgba(201,162,74,0))}'
  + '.qrt{flex:1 1 auto;min-width:0;margin:0;overflow-wrap:anywhere;text-align:start}'
  + '.qrn{display:inline-flex;vertical-align:middle;align-items:center;justify-content:center;min-width:30px;height:26px;padding:0 7px;margin:0 4px;border-radius:13px;background:var(--bg);border:1px solid var(--line);color:var(--sub);font:700 13px/1 system-ui,-apple-system,"Segoe UI",sans-serif}'
  + '.qrb{flex:none;width:44px;height:44px;border:0;background:none;color:var(--sub);border-radius:12px;display:flex;align-items:center;justify-content:center}.qrb .ic{width:22px;height:22px}'
  + '.qrb[aria-pressed=true]{color:var(--gold)}.qrb[aria-pressed=true] .ic{fill:currentColor}'
  + '.qrnav{display:flex;gap:10px;margin:0 0 12px}.qrnav button{flex:1 1 0;min-width:0;min-height:48px;border-radius:14px;border:1.5px solid var(--line);background:var(--card);color:var(--ink);font-weight:700;font-size:15px;font-family:inherit;padding:6px 10px;overflow-wrap:anywhere}'
  + '.qrnav button[disabled]{visibility:hidden}'
  + '.qrsrc{font-size:13px;color:var(--sub);line-height:1.6;margin:0 4px 16px}.qrsrc a{display:inline-block;color:var(--em);font-weight:700;padding:9px 6px}'
  + '.qrmsg{padding:18px 14px;text-align:center;color:var(--ink);line-height:1.6}';
  document.head.appendChild(s);
  try{ if(document.fonts && document.fonts.load) document.fonts.load('28px "Amiri Quran"', "\u0628"); }catch(e){}   // 文字を、先に読んでおく
})();

var ST = { st:{}, offRun:false, offMsg:"", saveT:null, lastSaved:"" };
function sName(s){ var r = quranData && quranData[s - 1]; return r ? r[0] + ". " + r[1] : String(s); }

// ---------- 一覧のページの上（前回の続き・しおり・全部の章を保存） ----------
root.quranTop = function(){
  if(!quranData) return "";
  var h = "", last = lastLoad(), bms = bmLoad();
  if(last) h += '<button type="button" class="qcont" id="q_cont" onclick="quranOpen(' + last.s + ',' + last.a + ')">' + ic("book") + '<span><b>' + esc(T("cont")) + '</b><small dir="auto">' + esc(sName(last.s)) + ' ・ ' + esc(T("ayah", { n:last.a })) + '</small></span>' + ic("next", "nx flip") + '</button>';
  if(bms.length){
    h += '<div class="hh" id="q_bmhead">' + esc(T("bms")) + '</div><div class="card qbl" id="q_bms">';
    bms.forEach(function(x){
      h += '<div class="qbr"><button type="button" class="qbo" id="q_bm_' + x[0] + '_' + x[1] + '" onclick="quranOpen(' + x[0] + ',' + x[1] + ')"><b dir="ltr">' + x[0] + ':' + x[1] + '</b><span dir="ltr">' + esc(quranData[x[0] - 1][1]) + '</span></button>'
        + '<button type="button" class="qbx" aria-label="' + esc(T("bmDel")) + ' (' + x[0] + ':' + x[1] + ')" onclick="qrBmDel(' + x[0] + ',' + x[1] + ')">✕</button></div>';
    });
    h += '</div>';
  }
  if(offCan()) h += '<div class="card qoff" id="q_off"><button type="button" id="q_offbtn" onclick="qrOff()"' + (ST.offRun ? ' disabled' : '') + '>' + esc(T("off")) + '</button><small>' + esc(T("offSub")) + '</small><div class="qoffst" id="q_offst" role="status">' + esc(ST.offMsg || (lsGet("car-qoff") === String(txtVer()) ? T("offDone") : "")) + '</div></div>';
  return h;
};
function topFill(){ var e = el("q_top"); if(e) e.innerHTML = root.quranTop(); }
root.qrBmDel = function(s, a){ var r = bmToggle(bmLoad(), s, a, Date.now()); if(!r.on) lsSet(bmKey(), JSON.stringify(r.list)); topFill(); };

// ---------- 全部の章を、この端末に保存する（sw.js が、読んだファイルの写しを、しまう） ----------
function offCan(){ try{ return "serviceWorker" in navigator && typeof fetch === "function"; }catch(e){ return false; } }
function offSay(m){ ST.offMsg = m; var e = el("q_offst"); if(e) e.textContent = m; }
root.qrOff = function(){
  if(ST.offRun) return;
  var list = [FONT_URL], i, done = 0, bad = 0, next = 0, b = el("q_offbtn");
  for(i = 1; i <= 114; i++) list.push(sUrl(i));
  ST.offRun = true; if(b) b.disabled = true; offSay(T("offRun", { a:0, b:list.length }));
  function one(){
    if(next >= list.length) return Promise.resolve();
    var u = list[next++];
    return fetch(u).then(function(r){ if(!r.ok) throw new Error("http"); return r.text(); }).then(function(){ done++; }, function(){ bad++; })
      .then(function(){ if(ST.offRun) offSay(T("offRun", { a:done, b:list.length })); return one(); });
  }
  Promise.all([one(), one(), one(), one()]).then(function(){
    ST.offRun = false; var x = el("q_offbtn"); if(x) x.disabled = false;
    if(bad){ offSay(T("offErr")); return; }
    lsSet("car-qoff", String(txtVer())); offSay(T("offDone"));
  });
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
function headHtml(s){
  var r = quranData[s - 1], fs = sizeNow();
  return '<div class="card qrtop" id="qr_top"><button type="button" class="qrback" id="qr_back" onclick="quranClose()">' + ic("next", "back") + '<span>' + esc(T("back")) + '</span></button>'
    + '<div class="qrtitle"><span class="qn">' + r[0] + '</span><div><b dir="ltr" id="qr_name">' + esc(r[1]) + '</b><small>' + esc(Q("verses").replace("{n}", String(r[3]))) + '</small></div><span class="qar" lang="ar" dir="rtl">' + esc(r[2]) + '</span></div>'
    + '<div class="qrtools"><div class="qrfs" role="group" aria-label="' + esc(T("fs")) + '">'
    // 見える字（A−・A+）は、読み上げには出さず、かわりに、見えない字（.qrsr）を読ませる
    + '<button type="button" class="sm" id="qr_fs_s" onclick="qrFs(-1)"' + (fs <= 0 ? ' disabled' : '') + '><span aria-hidden="true" dir="ltr">A−</span><span class="qrsr">' + esc(T("fs") + ": " + T("fsS")) + '</span></button>'
    + '<button type="button" class="lg" id="qr_fs_l" onclick="qrFs(1)"' + (fs >= SIZES.length - 1 ? ' disabled' : '') + '><span aria-hidden="true" dir="ltr">A+</span><span class="qrsr">' + esc(T("fs") + ": " + T("fsL")) + '</span></button></div>'
    + (r[3] > 10 ? '<div class="qrgo"><input type="number" id="qr_go" inputmode="numeric" min="1" max="' + r[3] + '" placeholder="1–' + r[3] + '" aria-label="' + esc(T("go")) + '" dir="ltr" onkeydown="if(event.key===\'Enter\')qrGo()"><button type="button" id="qr_gobtn" onclick="qrGo()">' + esc(T("goBtn")) + '</button></div>' : '')
    + '<a class="qrext" id="qr_ext" href="https://quran.com/' + r[0] + '" target="_blank" rel="noopener">' + esc(T("ext")) + ' ↗</a></div>'
    + '<p class="qrhint">' + esc(T("bmHint")) + '</p></div>';
}
function navHtml(s){
  return '<div class="qrnav">'
    + '<button type="button" id="qr_prev" onclick="quranOpen(' + (s - 1) + ')"' + (s <= 1 ? ' disabled' : '') + '>‹ ' + esc(T("prev")) + (s > 1 ? '<br><small dir="ltr">' + esc(sName(s - 1)) + '</small>' : '') + '</button>'
    + '<button type="button" id="qr_next" onclick="quranOpen(' + (s + 1) + ')"' + (s >= 114 ? ' disabled' : '') + '>' + esc(T("next")) + ' ›' + (s < 114 ? '<br><small dir="ltr">' + esc(sName(s + 1)) + '</small>' : '') + '</button></div>';
}
function srcHtml(){ return '<p class="qrsrc" id="qr_src">' + esc(T("src")) + ' <a href="https://tanzil.net/" target="_blank" rel="noopener" dir="ltr">tanzil.net</a></p>'; }
root.quranReader = function(){
  var s = ui.quranS, h = '<div class="listhead ph" id="quranhead">' + pageIco("quran") + '<span>' + esc(Q("tab")) + '</span></div>';
  if(!quranData || !okS(s)) return h;
  h += headHtml(s);
  load(s);
  if(ST.st[s] === 1) return h + '<div class="card qrmsg" id="qr_load">' + esc(Q("loading")) + '</div>';
  if(ST.st[s] !== 2) return h + '<div class="card qrmsg" id="qr_err">' + esc(T("bad")) + '<br><button type="button" class="qretry" id="qr_retry" onclick="qrRetry(' + s + ')">' + esc(Q("retry")) + '</button></div>' + srcHtml();
  var d = root.__QS[s], bms = bmLoad(), sp = split(s, d[0]), b = "";
  // 本文は、esc() で「画面に置ける形」にするだけ（& < > " を、記号の書き方に直す。本文には、これらの文字は、ない）。文字そのものは、変えない。
  b += '<div class="qrbody" id="qr_body" lang="ar" dir="rtl" style="font-size:' + SIZES[sizeNow()] + 'px">';
  if(sp) b += '<div class="qrbsm" id="qr_bsm">' + esc(sp[0]) + '</div>';
  d.forEach(function(text, k){
    var a = k + 1, on = bmHas(bms, s, a);
    // .qrx = 本文（そのまま）。.qrn = 節の番号（本文ではない。このアプリが、あとに置く印）
    b += '<div class="qrv' + (on ? ' on' : '') + '" id="qr_v' + a + '" data-a="' + a + '"><p class="qrt"><span class="qrx">' + esc(a === 1 && sp ? sp[1] : text) + '</span> <span class="qrn" dir="ltr">' + a + '</span></p>'
      + '<button type="button" class="qrb" id="qr_b' + a + '" aria-pressed="' + on + '" aria-label="' + esc(T(on ? "bmDel" : "bmAdd")) + ' (' + s + ':' + a + ')" onclick="qrBm(' + s + ',' + a + ')">' + BM_ICON + '</button></div>';
  });
  return h + b + '</div>' + navHtml(s) + srcHtml();
};
root.qrRetry = function(s){ ST.st[s] = 0; render(); };
// 描いたあとで、開きたい節まで動かす（なければ、いちばん上）
root.quranShown = function(){
  var a = ui.quranA, e = a ? el("qr_v" + a) : null;
  if(ST.st[ui.quranS] !== 2){ try{ window.scrollTo(0, 0); }catch(_){} return; }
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
  if(ui.tab !== "quran" || !ui.quranS || ST.st[ui.quranS] !== 2) return;
  var body = el("qr_body"); if(!body) return;
  var list = body.querySelectorAll(".qrv"), top = 84, i, r;
  for(i = 0; i < list.length; i++){ r = list[i].getBoundingClientRect(); if(r.bottom > top){ saveLast(ui.quranS, Number(list[i].getAttribute("data-a")) || 1); return; } }
}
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
})(typeof window !== "undefined" ? window : this);
