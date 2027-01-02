// 留学のガイド（study/app.js）の、計算と、言葉の試験。  node tools/study-test.js
const S = require("../study/app.js");
const fs = require("fs"), path = require("path");
let pass = 0, fail = 0;
function ok(c, name){ if(c) pass++; else { fail++; console.log("FAIL:", name); } }
function eq(a, b, name){ ok(JSON.stringify(a) === JSON.stringify(b), name + " → " + JSON.stringify(a) + " ≠ " + JSON.stringify(b)); }

// ---- 公式の数字（2027-01-02 に JASSO「Study in Japan」で確かめたもの）。ここを変えるときは、公式ページを見て、CHECKED も変える ----
eq(S.CHECKED, "2027-01-02", "check date");
eq(S.FEES, [["grad","nat",820000],["grad","pub",900000],["grad","privOther",1100000],["grad","privMed",870000],["univ","nat",820000],["univ","pub",910000],["univ","privOther",1300000],["univ","privMed",3800000],
            ["jc","pub",600000],["jc","priv",1200000],["kosen","nat",320000],["senmon","",1300000],["jls","",[610000,1900000]]], "official first-year fees are unchanged");
eq(S.LIVING, { all:105000, rent:41000, rentTokyo:57000 }, "official living costs");
eq(S.JASSO, { high:48000, jls:30000 }, "JASSO scholarship amounts");
eq(S.MEXT, { researchMin:143000, researchMax:145000, undergrad:117000 }, "MEXT scholarship amounts");
eq(S.WORK, { week:28, day:8, share:65, avg:81000 }, "part-time work rules");
eq(S.STEPS, 7, "seven official steps");
ok(S.FEES.every(f => S.GROUPS.indexOf(f[0]) >= 0) && S.GROUPS.every(g => S.FEES.some(f => f[0] === g)), "every group has fees");

// ---- 公式ページのアドレス ----
eq(S.pageUrl("fee", "ja"), "https://www.studyinjapan.go.jp/ja/planning/academic-fees/", "Japanese page");
eq(S.pageUrl("fee", "ar"), "https://www.studyinjapan.go.jp/en/planning/academic-fees/", "other languages use the English page");
ok(Object.keys(S.PAGES).every(k => /^https:\/\/www\.studyinjapan\.go\.jp\/(ja|en)\/[a-z\-\/_.]+$/.test(S.pageUrl(k, "ja")) && !/undefined/.test(S.pageUrl(k, "en"))), "all links go to the official site only");

// ---- 数字の読み方 ----
eq([S.yenIn("70,000"), S.yenIn("７０，０００"), S.yenIn(" 1200円 "), S.yenIn("¥58000"), S.yenIn(""), S.yenIn(null)], [70000, 70000, 1200, 58000, 0, 0], "yen input: commas, full width, yen signs");
eq([S.yenIn("-5"), S.yenIn("1.5"), S.yenIn("abc"), S.yenIn("1e9"), S.yenIn("99999999999")], [0, 0, 0, 0, 0], "bad yen input counts as 0");
eq([S.hoursIn("20"), S.hoursIn("２８"), S.hoursIn("12.5"), S.hoursIn("-1"), S.hoursIn("x"), S.hoursIn("")], [20, 28, 12.5, 0, 0, 0], "hours input");
eq(S.feeOf("univ:nat"), 820000, "fee lookup");
eq(S.feeOf("jls:"), [610000, 1900000], "fee range lookup");
eq(S.feeOf("nothing"), null, "unknown type");

// ---- はじめにかかるお金 ----
eq(S.initTotal({}), { life:0, total:0 }, "empty");
eq(S.initTotal({ fee:"820000", exam:"30,000", air:"80000", visa:"10000", home:"200000", months:3, living:"105000", other:"5000" }), { life:315000, total:1460000 }, "sum with 3 months of living costs");
eq(S.initTotal({ fee:"1300000", months:"0", living:"105000" }).total, 1300000, "0 months");
eq(S.initTotal({ months:99, living:"100000" }).life, 1200000, "months are capped at 12");
eq(S.initTotal({ months:-3, living:"100000", fee:"abc" }), { life:0, total:0 }, "bad values count as 0");

// ---- 毎月のお金 ----
let m = S.monthly({ rent:"41000", life:"64000" });
eq([m.cost, m.income, m.balance, m.over], [105000, 0, -105000, false], "default costs = official average total");
m = S.monthly({ rent:"57000", life:"64000", tuitionYear:"1200000", wage:"1200", hours:"20", sch:"48000", home:"30000" });
eq([m.tuition, m.job, m.cost, m.income, m.balance], [100000, 103200, 221000, 181200, -39800], "full example");
m = S.monthly({ wage:"1200", hours:"40" });
eq([m.job, m.over], [Math.round(1200 * 28 * 4.3), true], "more than 28 hours: calculated with 28, with a warning");
eq(S.monthly({ wage:"1200", hours:"28" }).over, false, "exactly 28 hours is allowed");
eq(S.monthly({ rent:"30000", sch:"30000" }).balance, 0, "balance zero");
ok(S.monthly({ wage:"1000", hours:"28" }).job === 120400, "28 h × 1,000 yen × 4.3 weeks");

// ---- 進みぐあいの印 ----
eq(S.stepsIn(null), [0,0,0,0,0,0,0], "no data");
eq(S.stepsIn("[1,0,1]"), [1,0,1,0,0,0,0], "short list is padded");
eq(S.stepsIn("[1,1,1,1,1,1,1,1,1]"), [1,1,1,1,1,1,1], "long list is cut");
eq(S.stepsIn("{broken"), [0,0,0,0,0,0,0], "broken data");
eq(S.stepsIn('{"a":1}'), [0,0,0,0,0,0,0], "wrong shape");

// ---- 言葉のファイル ----
const LANGS = ["en","ja","ar","ur","id","bn","ms","tr","fa","uz"], L = {};
LANGS.forEach(l => { const window = {}; eval(fs.readFileSync(path.join(__dirname, "../study/l-" + l + ".js"), "utf8")); L[l] = window.__STUDYL[l].ui; });
const keys = Object.keys(L.en).sort();
ok(keys.length >= 120, "language file has the words (" + keys.length + ")");
LANGS.forEach(l => {
  eq(Object.keys(L[l]).sort(), keys, l + ": same keys");
  ok(keys.every(k => typeof L[l][k] === "string" && L[l][k].trim()), l + ": no empty text");
  ok(keys.every(k => JSON.stringify((L[l][k].match(/\{[a-z]\}/g) || []).sort()) === JSON.stringify((L.en[k].match(/\{[a-z]\}/g) || []).sort())), l + ": same placeholders");
  ok(keys.every(k => !/[<>]/.test(L[l][k])), l + ": no tags in the text");
  // 金額は、言葉のファイルに書かない（表の数字を、あとから入れる）。数字を書きまちがえないため
  ok(keys.every(k => !/\d{2},?\d{3}/.test(L[l][k].normalize("NFKC").replace(/[٠-٩۰-۹০-৯]/g, "0")) || false), l + ": no yen amounts are typed into the texts");
});
const src = fs.readFileSync(path.join(__dirname, "../study/app.js"), "utf8");
const used = new Set((src.match(/\bTY?\("([A-Za-z0-9_]+)"/g) || []).map(s => s.replace(/^TY?\("/, "").slice(0, -1)).filter(k => !/_$/.test(k) && k !== "st"));
(src.match(/"d_[A-Za-z0-9]+"/g) || []).forEach(s => used.add(s.slice(1, -1)));
ok([...used].every(k => k in L.en), "every word the page asks for exists: " + [...used].filter(k => !(k in L.en)).join(","));
S.GROUPS.forEach(g => ok(("g_" + g) in L.en, "g_" + g)); S.FEES.forEach(f => ok(!f[1] || ("t_" + f[1]) in L.en, "t_" + f[1]));
for(let i = 1; i <= S.STEPS; i++) ok(("st" + i) in L.en && ("st" + i + "d") in L.en, "step " + i);
ok(!/fetch\(|XMLHttpRequest|sendBeacon/.test(src), "the guide sends nothing to any server");
ok(/only on this device/i.test(L.en.stepsLead) && /この端末の中だけ/.test(L.ja.stepsLead) && /stays on this device/i.test(L.en.calcLead), "“stays on this device” is written");
ok(/does not yet have/.test(L.en.noList) && /まだありません/.test(L.ja.noList), "the missing school list is stated honestly");

console.log("study guide: " + pass + " pass" + (fail ? ", " + fail + " FAIL" : ""));
process.exit(fail ? 1 : 0);
