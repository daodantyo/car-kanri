// ラマダン（ramadan/app.js）・共有（share/app.js）・言葉（soc/l-xx.js）・掲示板の印（talk/app.js）の、計算の試験
//   node tools/ramadan-test.js
const path = require("path"), fs = require("fs"), vm = require("vm");
const ROOT = path.join(__dirname, "..");
const R = require(path.join(ROOT, "ramadan/app.js")), S = require(path.join(ROOT, "share/app.js"));
let pass = 0, fail = 0;
function ok(name, cond, info){ if(cond) pass++; else { fail++; console.log("NG " + name + (info === undefined ? "" : " " + JSON.stringify(info))); } }
function eq(name, a, b){ ok(name, JSON.stringify(a) === JSON.stringify(b), [a, b]); }

// ---- イスラム暦（この端末の Intl を使う。アプリと同じ） ----
const f = new Intl.DateTimeFormat("en-u-ca-islamic-umalqura-nu-latn", { timeZone:"UTC", year:"numeric", month:"numeric", day:"numeric" });
function hjOf(shift){ return function(y, m, d){ const o = {}; f.formatToParts(new Date(Date.UTC(y, m - 1, d + (shift || 0)))).forEach(function(p){ if(p.type === "year" || p.type === "month" || p.type === "day") o[p.type] = parseInt(p.value, 10); }); return { y:o.year, m:o.month, d:o.day }; }; }
const hj = hjOf(0), pick = function(s){ return s && [s.state, s.hy, s.start.y + "-" + s.start.m + "-" + s.start.d, s.len, s.day, s.daysTo, s.eidDay]; };
ok("calendar is available", f.resolvedOptions().calendar === "islamic-umalqura");
eq("before: 2027-01-02", pick(R.span(2027, 1, 2, hj)), ["before", 1448, "2027-2-8", 29, 0, 37, 0]);
eq("one day before", pick(R.span(2027, 2, 7, hj)), ["before", 1448, "2027-2-8", 29, 0, 1, 0]);
eq("first day", pick(R.span(2027, 2, 8, hj)), ["on", 1448, "2027-2-8", 29, 1, 0, 0]);
eq("day 13", pick(R.span(2027, 2, 20, hj)), ["on", 1448, "2027-2-8", 29, 13, 0, 0]);
eq("last day", pick(R.span(2027, 3, 8, hj)), ["on", 1448, "2027-2-8", 29, 29, 0, 0]);
eq("Eid day 1", pick(R.span(2027, 3, 9, hj)), ["eid", 1448, "2027-2-8", 29, 0, 0, 1]);
eq("Eid day 3", pick(R.span(2027, 3, 11, hj)), ["eid", 1448, "2027-2-8", 29, 0, 0, 3]);
eq("after Eid → next year", pick(R.span(2027, 3, 12, hj)).slice(0, 3), ["before", 1449, "2028-1-28"]);
eq("a 30-day Ramadan (1447)", pick(R.span(2026, 3, 1, hj)), ["on", 1447, "2026-2-18", 30, 12, 0, 0]);
eq("date adjust +1 → starts one day earlier", pick(R.span(2027, 1, 2, hjOf(1))).slice(0, 6), ["before", 1448, "2027-2-7", 29, 0, 36]);
eq("date adjust −1 → starts one day later", pick(R.span(2027, 1, 2, hjOf(-1))).slice(0, 6), ["before", 1448, "2027-2-9", 29, 0, 38]);
ok("no calendar → null", R.span(2027, 1, 2, function(){ return null; }) === null);
for(let y = 2025; y <= 2040; y++){ const s = R.span(y, 6, 15, hj); ok("year " + y + ": span is sane", !!s && (s.len === 29 || s.len === 30) && (s.state !== "before" || (s.daysTo >= 1 && s.daysTo <= 360)), pick(s)); }
// 毎日つづけて見ても、とぎれない（1年ぶん）
(function(){ let bad = 0, prev = null; for(let i = 0; i < 400; i++){ const x = R.addDays(2027, 1, 1, i), s = R.span(x.y, x.m, x.d, hj); if(!s){ bad++; continue; } if(prev && prev.state === "on" && s.state === "on" && s.day !== prev.day + 1) bad++; if(prev && prev.state === "before" && s.state === "before" && s.daysTo !== prev.daysTo - 1 && s.hy === prev.hy) bad++; prev = s; } ok("400 days in a row are consistent", bad === 0, bad); })();
const sp = R.span(2027, 2, 20, hj), rows = R.rows(sp), rows30 = R.rows(sp, 30);
eq("rows: 29 by calculation", [rows.length, rows[0].n, rows[0].m + "/" + rows[0].d, rows[28].m + "/" + rows[28].d], [29, 1, "2/8", "3/8"]);
eq("rows: 30 shown, last one marked", [rows30.length, !!rows30[28].maybe, rows30[29].maybe, rows30[29].m + "/" + rows30[29].d, rows30[0].wd], [30, false, true, "3/9", 1]);

// ---- つぎの区切り ----
eq("before Fajr → suhoor", R.nextEvent(3, 5.25, 17.5, 5.2), { k:"suhoor", sec:8100 });
eq("daytime → iftar", R.nextEvent(12, 5.25, 17.5, 5.2), { k:"iftar", sec:19800 });
eq("at Fajr exactly → iftar", R.nextEvent(5.25, 5.25, 17.5, 5.2).k, "iftar");
eq("night → tomorrow's suhoor", R.nextEvent(20, 5.25, 17.5, 5.2), { k:"suhoor", sec:33120 });
ok("no times → null", R.nextEvent(20, null, NaN, undefined) === null);
eq("hms", [R.hms(0), R.hms(59), R.hms(3725), R.hms(-5), R.hms(86399.9)], ["00:00:00", "00:00:59", "01:02:05", "00:00:00", "23:59:59"]);

// ---- 断食の記録 ----
eq("tap cycle", [0, 1, 2, 3].map(R.fastNext), [1, 2, 3, 0]);
eq("clean", R.fastClean({ 1:1, 2:2, 3:3, 4:0, 5:9, 31:1, x:1, 6:"1" }, 30), { 1:1, 2:2, 3:3 });
eq("clean bad input", [R.fastClean(null), R.fastClean("x"), R.fastClean([])], [{}, {}, {}]);
eq("sum", R.fastSum({ 1:1, 2:1, 3:2, 4:3 }), { done:2, miss:1, made:1 });

// ---- ザカート ----
eq("rate and nisab grams", [R.RATE, R.NISAB.gold, R.NISAB.silver], [0.025, [85, 87.48], [595, 612.36]]);
eq("yen input", [R.yenIn(""), R.yenIn("1,200,000"), R.yenIn("１２００"), R.yenIn("٣٠٠"), R.yenIn("۵۰۰"), R.yenIn("1 000"), R.yenIn("-5"), R.yenIn("1.5"), R.yenIn("abc"), R.yenIn("99999999999999")], [0, 1200000, 1200, 300, 500, 1000, null, null, null, null]);
eq("price input", [R.priceIn(""), R.priceIn("180.5"), R.priceIn("20,000"), R.priceIn("1.2345"), R.priceIn("x")], [0, 180.5, 20000, null, null]);
const z1 = R.zakat({ cash:"1,200,000", gold:"300000", debt:"200000", basis:"silver", grams:595, price:"180.5" });
eq("silver example", [z1.total, z1.debt, z1.net, z1.nisab, z1.due, z1.amount], [1500000, 200000, 1300000, 107398, true, 32500]);
const z2 = R.zakat({ cash:"1000000", basis:"gold", grams:85, price:"20000" });
eq("gold: below nisab → nothing due", [z2.nisab, z2.due, z2.amount], [1700000, false, 0]);
eq("exactly at nisab → due", R.zakat({ cash:"1700000", basis:"gold", grams:85, price:"20000" }).amount, 42500);
eq("no price → cannot judge", [R.zakat({ cash:"5000000" }).nisab, R.zakat({ cash:"5000000" }).due, R.zakat({ cash:"5000000" }).amount], [null, false, 0]);
eq("debts larger than assets → 0", R.zakat({ cash:"100", debt:"500", price:"100" }).net, 0);
eq("unknown grams → first figure of that basis", [R.zakat({ basis:"gold", grams:1, price:"1" }).grams, R.zakat({ basis:"silver", grams:85, price:"1" }).grams, R.zakat({ basis:"x", price:"1" }).basis], [85, 595, "silver"]);
eq("other figure", R.zakat({ cash:"0", basis:"silver", grams:612.36, price:"180.5" }).nisab, 110531);
eq("bad number names the field", [R.zakat({ cash:"abc" }).err, R.zakat({ debt:"1.5" }).err, R.zakat({ price:"-" }).err], ["cash", "debt", "price"]);
eq("all six kinds are added", R.zakat({ cash:"1", gold:"2", silver:"4", invest:"8", goods:"16", lent:"32", price:"1" }).total, 63);

// ---- 共有のリンク ----
const P = S.pack({ title:"T", text:"モスク\r\n\r\n\r\n\r\n東京", url:"https://muslimsupportjapan.com/" });
eq("pack cleans text", P.text, "モスク\n\n東京");
eq("bad URLs fall back to the app address", ["javascript:alert(1)", "http://a.example/", "https://a.example/<x>", "https://a.example/ b", "", null, "https://a.example/\"x"].map(function(u){ return S.pack({ url:u }).url; }), Array(7).fill("https://muslimsupportjapan.com/"));
ok("good URL is kept", S.pack({ url:"https://www.google.com/maps/search/?api=1&query=35.69%2C139.70" }).url === "https://www.google.com/maps/search/?api=1&query=35.69%2C139.70");
const K = S.links({ text:"A&B #1\n東京", url:"https://muslimsupportjapan.com/" });
eq("WhatsApp", K.wa, "https://wa.me/?text=" + encodeURIComponent("A&B #1\n東京\nhttps://muslimsupportjapan.com/"));
eq("LINE", K.line, "https://line.me/R/share?text=" + encodeURIComponent("A&B #1\n東京\nhttps://muslimsupportjapan.com/"));
eq("Telegram", K.tg, "https://t.me/share/url?url=" + encodeURIComponent("https://muslimsupportjapan.com/") + "&text=" + encodeURIComponent("A&B #1\n東京"));
eq("Facebook", K.fb, "https://www.facebook.com/sharer/sharer.php?u=" + encodeURIComponent("https://muslimsupportjapan.com/"));
ok("links carry no tracking id", !/ref=|utm_|uid=|from=/.test(K.wa + K.line + K.tg + K.fb + S.SITE));
eq("text limits", [S.pack({ text:"x".repeat(900) }).text.length, S.pack({ title:"y".repeat(200) }).title.length, S.pack({}).title], [600, 80, "MUSLIM SUPPORT JAPAN"]);
eq("direction marks are removed", S.clean("a\u202eb\u200fc", 10), "abc");
eq("place text", [S.placeText("東京ジャーミイ", "渋谷区", "https://www.google.com/maps/search/?api=1&query=x"), S.placeText("A", "", "javascript:1"), S.placeText("A", "B")], ["東京ジャーミイ\n渋谷区\nhttps://www.google.com/maps/search/?api=1&query=x", "A", "A\nB"]);
eq("image sizes", S.SIZES, { post:[1080, 1350], story:[1080, 1920] });
// QR の絵: アプリの住所が入っている
const qr = fs.readFileSync(path.join(ROOT, "share/qr.svg"), "utf8");
ok("QR file names the app address and is plain black on white", qr.includes("<title>https://muslimsupportjapan.com/</title>") && /fill="#fff"/.test(qr) && /fill="#000"/.test(qr) && !/<script|href=|<image/i.test(qr));

// ---- 言葉（10の言葉で、同じキー・同じ {…}） ----
const LANGS = ["en", "ja", "ar", "ur", "id", "bn", "ms", "tr", "fa", "uz"], W = {};
LANGS.forEach(function(l){ const sb = { window:{} }; vm.runInNewContext(fs.readFileSync(path.join(ROOT, "soc/l-" + l + ".js"), "utf8"), sb); W[l] = sb.window.__SOCL[l]; });
["share", "rmd", "talk"].forEach(function(sec){
  const base = Object.keys(W.en[sec]).sort();
  LANGS.forEach(function(l){
    eq(l + " " + sec + ": same keys", Object.keys(W[l][sec]).sort(), base);
    base.forEach(function(k){ const a = (W.en[sec][k].match(/\{[a-z]+\}/g) || []).sort().join(), b = (String(W[l][sec][k]).match(/\{[a-z]+\}/g) || []).sort().join(); if(a !== b || !String(W[l][sec][k]).trim() || /[<>]/.test(W[l][sec][k])) ok(l + " " + sec + "." + k, false, W[l][sec][k]); else pass++; });
  });
});
// 画面が使うキーが、ぜんぶ、ある
function used(file, re){ const s = fs.readFileSync(path.join(ROOT, file), "utf8"), out = new Set(); let m; while((m = re.exec(s))) out.add(m[1]); return [...out]; }
used("ramadan/app.js", /\bT\("([A-Za-z0-9_]+)"/g).filter(function(k){ return k !== "f"; }).forEach(function(k){ ok("rmd word exists: " + k, k in W.en.rmd); });
used("share/app.js", /\bT\("([A-Za-z0-9_]+)"/g).forEach(function(k){ ok("share word exists: " + k, k in W.en.share); });
["talk/app.js", "index.html", "halal/app.js", "share/app.js", "ramadan/app.js"].forEach(function(file){ const s = fs.readFileSync(path.join(ROOT, file), "utf8"), re = /sx\("(share|rmd|talk)", *"([A-Za-z0-9_]+)"/g; let m; while((m = re.exec(s))){ if(/_$/.test(m[2])) continue; ok(file + " uses " + m[1] + "." + m[2], m[2] in W.en[m[1]]); } });
["f0", "f1", "f2", "f3"].forEach(function(k){ ok("rmd word exists: " + k, k in W.en.rmd); });
["tp_all", "tp_ge", "tp_ev", "tp_if", "tp_fr", "tp_li", "tp_fg", "tp_lo", "r_spam", "r_hate", "r_harass", "r_pii", "r_scam", "r_other"].forEach(function(k){ ok("talk word exists: " + k, k in W.en.talk); });
// 宗教のことば: 聖句を入れていない（飾りに使わない）。順位・競争のことばも、ない
LANGS.forEach(function(l){ const all = JSON.stringify(W[l]); ok(l + ": no ranking words", !/ランキング|順位|ranking|leaderboard|streak|連続記録/i.test(all)); });

// ---- 掲示板の印（talk/app.js を、そのまま読む） ----
const sb = { JP_AREAS:[{ ja:["北海道", "青森県"] }, { ja:["東京都"] }], lang:"ja", console:console, window:{} };
vm.createContext(sb); vm.runInContext(fs.readFileSync(path.join(ROOT, "talk/app.js"), "utf8"), sb);
eq("tag: make", [sb.tkTagMake("if", "東京都", "ur"), sb.tkTagMake("xx", "", "zz"), sb.tkTagMake("ge", "北海道", "ja")], ["#msj:if.03.ur\n", "#msj:ge.00.en\n", "#msj:ge.01.ja\n"]);
ok("tag: always 14 characters", ["if", "ge", "lo"].every(function(t){ return sb.tkTagMake(t, "青森県", "bn").length === sb.TK_TAGLEN; }));
eq("tag: read", JSON.parse(JSON.stringify(sb.tkTagOf("#msj:if.03.ur\nこんにちは\n2行目"))), { tp:"if", pf:"東京都", lg:"ur", body:"こんにちは\n2行目" });
eq("tag: no area / unknown language", JSON.parse(JSON.stringify(sb.tkTagOf("#msj:lo.00.xx\na"))), { tp:"lo", pf:"", lg:"", body:"a" });
eq("tag: area number out of range", sb.tkTagOf("#msj:ev.99.ja\na").pf, "");
["前からの書きこみ", "#msj:zz.01.ja\nx", "#msj:if.1.ja\nx", " #msj:if.01.ja\nx", "#msj:if.01.ja x", "x\n#msj:if.01.ja\ny"].forEach(function(t){ eq("not a tag: " + JSON.stringify(t), JSON.parse(JSON.stringify(sb.tkTagOf(t))), { tp:"ge", pf:"", lg:"", body:t }); });
eq("round trip", sb.tkTagOf(sb.tkTagMake("fg", "青森県", "tr") + "body").body, "body");
eq("personal information: caught", ["090-1234-5678", "+81 90 1234 5678", "０９０１２３４５６７８", "tel 03 (1234) 5678 9", "me@example.com", "٠٩٠١٢٣٤٥٦٧٨", "۰۹۰۱۲۳۴۵۶۷۸"].map(sb.tkPii), Array(7).fill(true));
eq("personal information: not caught", ["2027-02-08 18:30 に集まります", "3月9日 10:00〜12:00 会費 1,500円", "ID 12345", "家賃 ¥65,000 / 2027/03/01 から", "100000 yen per month", "", "郵便番号 160-0022"].map(sb.tkPii), Array(7).fill(false));
eq("links", [sb.tkLinks("a https://a.b c http://d.e www.f.g"), sb.tkLinks("no links"), sb.tkLinks("")], [3, 0, 0]);
ok("same text → same hash; different text → different", sb.tkHash("Hello  World") === sb.tkHash("hello world ") && sb.tkHash("a") !== sb.tkHash("b"));
ok("translate link", sb.tkTrUrl("こんにちは & <b>") === "https://translate.google.com/?sl=auto&tl=ja&text=" + encodeURIComponent("こんにちは & <b>") + "&op=translate" && sb.tkTrUrl("x".repeat(900)).length < 700);
eq("report reason label parsing", [sb.tkReasonCut("[hate] abc"), sb.tkReasonCut("abc"), sb.tkReasonCut("[unknown] abc")], ["abc", "abc", "[unknown] abc"]);

console.log("ramadan / share / board: " + pass + " pass" + (fail ? ", " + fail + " FAIL" : ""));
process.exit(fail ? 1 : 0);
