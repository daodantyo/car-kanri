// 求人・賃貸のページ（work/app.js）の、計算の試験。  node tools/work-test.js
const W = require("../work/app.js");
const fs = require("fs"), path = require("path");
let pass = 0, fail = 0;
function ok(c, name){ if(c) pass++; else { fail++; console.log("FAIL:", name); } }
function eq(a, b, name){ ok(JSON.stringify(a) === JSON.stringify(b), name + " → " + JSON.stringify(a) + " ≠ " + JSON.stringify(b)); }
const PREFS = ["北海道","東京都","大阪府","愛知県","福岡県"];
const NOW = Date.UTC(2027, 0, 2), DAY = 86400000;

// ---- 法人番号（国税庁の検査の数字） ----
function corp12(s){ let sum = 0; for(let i = 0; i < 12; i++) sum += Number(s[11 - i]) * (i % 2 === 0 ? 1 : 2); return String(9 - (sum % 9)) + s; }
const CORP = corp12("010001008844"), CORP2 = corp12("120001077461");
ok(W.corpOk(CORP) && W.corpOk(CORP2), "correct corporate numbers pass");
ok(!W.corpOk(CORP.slice(0, 12) + ((Number(CORP[12]) + 1) % 10)), "one wrong digit fails");
ok(!W.corpOk("123") && !W.corpOk("") && !W.corpOk(null) && !W.corpOk("0" + CORP.slice(1)), "bad shapes fail");

// ---- norm（サーバーから来たものを、画面の形に） ----
const j1 = W.norm({ sid:"a".repeat(16), title:" 調理 スタッフ ", company:"テスト食堂", place:"新宿区", pref:"東京都", work:"調理", perks:["prayer","dorm","zzz","prayer","noguar"], emp:"part", jp:"n4",
                    payType:"hour", payMin:1200, payMax:1500, corp:CORP, vf:"2027-01", url:"https://example.com/a", tel:"03-1234-5678", ts:NOW - 5 * DAY, checked:"2027-01" }, "jobs");
eq(j1.title, "調理 スタッフ", "title trimmed");
eq(j1.perks, ["prayer","dorm"], "unknown / repeated / other-kind perks dropped");
eq([j1.emp, j1.jp, j1.payType, j1.payMin, j1.payMax, j1.corp, j1.vf, j1.tel], ["part","n4","hour",1200,1500,CORP,"2027-01","0312345678"], "jobs fields kept");
const j2 = W.norm({ sid:"b".repeat(16), title:"工場", place:"大阪府堺市", work:"x", emp:"boss", jp:"n9", payType:"week", payMin:5, corp:"1234567890123", vf:"2027-01", url:"javascript:alert(1)", ts:"x" }, "jobs");
eq([j2.emp, j2.jp, j2.payType, j2.payMin, j2.corp, j2.vf, j2.url, j2.ts], ["","","",null,"","","",0], "bad values become empty; no number → no verified mark");
const j3 = W.norm({ title:"old post", place:"福岡県福岡市", work:"x", perks:["hijab"], tel:"0921112222" }, "jobs");
eq([j3.sid, j3.pref, j3.payType], ["","",""], "old post (no new fields) still reads");
eq(W.norm({ title:"t", payType:"hour", payMin:0 }, "jobs").payType, "", "pay 0 is treated as not given");
const r1 = W.norm({ sid:"c".repeat(16), title:"1Kアパート", place:"豊島区", pref:"東京都", rent:"5.8万円", rentYen:58000, initYen:0, layout:"1K", st:"池袋駅", stMin:8, mosqueKm:0.6, halalKm:"1.2", poster:"agent",
                    lic:"東京都知事（3）第12345号", vf:"2026-12", perks:["noguar","furnished","dorm","foreign"], ts:NOW - 100 * DAY }, "rent");
eq([r1.rentYen, r1.initYen, r1.stMin, r1.mosqueKm, r1.halalKm, r1.poster, r1.vf], [58000,0,8,0.6,1.2,"agent","2026-12"], "rent fields kept (0 yen initial cost is a real value)");
eq(r1.perks, ["noguar","furnished","foreign"], "rent perks: job-only perk dropped");
const r2 = W.norm({ sid:"d".repeat(16), title:"シェアハウス", place:"名古屋市", rent:"3万円", rentYen:-1, stMin:500, mosqueKm:"abc", lic:"なし", vf:"2027-01", poster:"x" }, "rent");
eq([r2.rentYen, r2.stMin, r2.mosqueKm, r2.lic, r2.vf, r2.poster, r2.initYen], [null,null,null,"","","",null], "bad rent values become empty");
ok(W.norm(null, "jobs").title === "" && W.norm(undefined, "rent").perks.length === 0, "null is safe");

// ---- 都道府県 ----
eq(W.prefOf(j1, PREFS), "東京都", "pref from the field");
eq(W.prefOf(j2, PREFS), "大阪府", "pref found in the place text (old posts)");
eq(W.prefOf(r2, PREFS), "", "pref unknown");
eq(W.prefOf(W.norm({ title:"t", pref:"火星", place:"愛知県豊田市" }, "jobs"), PREFS), "愛知県", "unknown pref value falls back to the place text");

// ---- 古さ ----
eq(W.ageDays(j1, NOW), 5, "age in days");
eq(W.ageDays(j3, NOW), -1, "no date → -1");
ok(!W.isOld(j1, NOW) && W.isOld(r1, NOW) && !W.isOld(j3, NOW), "old only after 90 days; entries without a date are not called old");
ok(!W.isOld({ ts:NOW - 90 * DAY }, NOW) && W.isOld({ ts:NOW - 91 * DAY }, NOW), "boundary: 90 days is not old, 91 is");

// ---- しぼりこみ ----
const jobs = [j1, j2, j3], m = (x, F, fav, skip) => W.match(x, F, fav || [], PREFS, skip);
ok(jobs.every(x => m(x, {})), "no filter → all");
eq(jobs.filter(x => m(x, { pref:"東京都" })).length, 1, "prefecture");
eq(jobs.filter(x => m(x, { pref:"大阪府" })).map(x => x.title), ["工場"], "prefecture from text");
eq(jobs.filter(x => m(x, { q:"ちょうり" })).length, 0, "keyword: no fuzzy match");
eq(jobs.filter(x => m(x, { q:"調理　食堂" })).length, 1, "keyword: all words, full-width space");
eq(jobs.filter(x => m(x, { q:"ＯＬＤ" })).length, 1, "keyword: width and case ignored");
eq(jobs.filter(x => m(x, { f:{ prayer:true } })).length, 1, "perk");
eq(jobs.filter(x => m(x, { f:{ prayer:true, hijab:true } })).length, 0, "perks are AND");
eq(jobs.filter(x => m(x, { f:{ prayer:false } })).length, 3, "perk switched off is ignored");
eq(jobs.filter(x => m(x, { vf:true })).length, 1, "verified only");
eq(jobs.filter(x => m(x, { fav:true }, ["b".repeat(16)])).map(x => x.title), ["工場"], "favourites only");
eq(jobs.filter(x => m(x, { fav:true }, [])).length, 0, "favourites: none saved");
eq(jobs.filter(x => m(x, { emp:"part" })).length, 1, "employment type");
eq(jobs.filter(x => m(x, { jp:"n5" })).length, 0, "my level N5: a job needing N4 is hidden; unknown level hidden");
eq(jobs.filter(x => m(x, { jp:"n4" })).length, 1, "my level N4: job needing N4 shows");
eq(jobs.filter(x => m(x, { jp:"n1" })).length, 1, "my level N1: still only jobs that state a level");
ok(W.match(W.norm({ title:"t", jp:"none" }, "jobs"), { jp:"none" }, [], PREFS), "no Japanese: job needing none shows");
eq(jobs.filter(x => m(x, { payType:"hour" })).length, 1, "pay type");
eq(jobs.filter(x => m(x, { payType:"hour", payMin:1500 })).length, 1, "pay: upper amount reaches the wish");
eq(jobs.filter(x => m(x, { payType:"hour", payMin:1501 })).length, 0, "pay: too low");
eq(jobs.filter(x => m(x, { payType:"month", payMin:1 })).length, 0, "pay: other type");
ok(W.match(W.norm({ title:"t", payType:"hour", payMin:1300 }, "jobs"), { payType:"hour", payMin:1300 }, [], PREFS), "pay: no upper amount → lower amount is used");
const rents = [r1, r2];
eq(rents.filter(x => m(x, { rentMax:60000 })).length, 1, "rent max (unknown rent hidden)");
eq(rents.filter(x => m(x, { rentMax:57999 })).length, 0, "rent max: over");
eq(rents.filter(x => m(x, { walk:10 })).length, 1, "walk minutes");
eq(rents.filter(x => m(x, { walk:5 })).length, 0, "walk minutes: too far");
eq(rents.filter(x => m(x, { mosque:1 })).length, 1, "mosque distance");
eq(rents.filter(x => m(x, { mosque:1, f:{ furnished:true }, vf:true, pref:"東京都", q:"池袋" })).length, 1, "several conditions together");
ok(m(j1, { pref:"大阪府" }, [], "pref") && !m(j1, { pref:"大阪府" }), "skip: one condition can be left out (for the counts)");
ok(m(j1, { f:{ hijab:true } }, [], "f_hijab") && !m(j1, { f:{ hijab:true, dorm:true, meal:true } }, [], "f_hijab"), "skip works per perk");
ok(m(W.norm({ title:"wo", stMin:0, mosqueKm:0 }, "rent"), { walk:5, mosque:1 }), "0 minutes / 0 km are real values");

// ---- ならび・しぼりこみの数 ----
eq(W.sortItems([{ ts:1, k:"a" }, { ts:0, k:"op1" }, { ts:5, k:"b" }, { ts:0, k:"op2" }, { ts:5, k:"c" }]).map(x => x.k), ["op1","op2","b","c","a"], "operator entries first, then newest first, stable");
eq(W.active({}), 0, "no active filters");
eq(W.active({ q:"a", pref:"東京都", f:{ prayer:true, hijab:false }, vf:true, payType:"hour", payMin:1000, open:true, n:40 }), 5, "active filter count (pay counts once; open / n are not filters)");

// ---- 送る前の確かめ（サーバーと同じ決まり） ----
const jd = o => Object.assign({ kind:"jobs", payType:"", payMin:"", payMax:"", corp:"" }, o);
const rd = o => Object.assign({ kind:"rent", rentYen:"", initYen:"", stMin:"", mosqueKm:"", halalKm:"", lic:"", poster:"" }, o);
eq(W.check(jd({})), "", "jobs: all optional fields empty is fine");
eq(W.check(jd({ payType:"hour", payMin:"1200" })), "", "pay ok");
eq(W.check(jd({ payType:"hour", payMin:"1200", payMax:"1200" })), "", "pay: same upper amount ok");
eq(W.check(jd({ payMin:"1200" })), "alPay", "pay amount without type");
eq(W.check(jd({ payType:"hour" })), "alPay", "pay type without amount");
eq(W.check(jd({ payType:"hour", payMin:"0" })), "alPay", "pay 0");
eq(W.check(jd({ payType:"hour", payMin:"1200", payMax:"1000" })), "alPay", "upper lower than lower");
eq(W.check(jd({ payType:"hour", payMin:"12a" })), "alPay", "not a number");
eq(W.check(jd({ corp:CORP })), "", "corp ok");
eq(W.check(jd({ corp:"1234567890123" })), "alCorp", "corp wrong");
eq(W.check(rd({})), "", "rent: all optional fields empty is fine");
eq(W.check(rd({ rentYen:"58000", initYen:"0", stMin:"0", mosqueKm:"0.6", halalKm:"12" })), "", "rent numbers ok");
eq(W.check(rd({ rentYen:"0" })), "alRentYen", "rent 0");
eq(W.check(rd({ initYen:"1.5" })), "alNum", "initial cost not an integer");
eq(W.check(rd({ stMin:"121" })), "alNum", "walk too long");
eq(W.check(rd({ mosqueKm:"0.65" })), "alKm", "km: two decimals");
eq(W.check(rd({ halalKm:"100" })), "alKm", "km too far");
eq(W.check(rd({ lic:"12345" })), "alLic", "licence shape");
eq(W.check(rd({ poster:"agent" })), "alLicNeed", "agent needs a licence number");
eq(W.check(rd({ poster:"agent", lic:"国土交通大臣(2)第9876号" })), "", "agent with licence ok");
eq(W.check(rd({ poster:"owner" })), "", "owner needs no licence");
eq(W.payload({ kind:"jobs", title:"t", payType:"hour", payMin:"1200", payMax:"", corp:"", perks:[], emp:"" }), { kind:"jobs", title:"t", payType:"hour", payMin:1200, perks:[] }, "payload: empty dropped, numbers as numbers");
eq(W.payload({ kind:"rent", rentYen:"58000", initYen:"0", stMin:"0", mosqueKm:"0.6", halalKm:"" }), { kind:"rent", rentYen:58000, initYen:0, stMin:0, mosqueKm:0.6 }, "payload: zero values are sent");

// ---- サーバー（api/curated.js）と、同じ決まりか ----
const api = fs.readFileSync(path.join(__dirname, "../api/curated.js"), "utf8");
const arr = (re) => { const mm = api.match(re); return mm ? JSON.parse(mm[1].replace(/'/g, '"')) : null; };
eq(W.PERKS_OLD, arr(/const PERKS = (\[[^\]]+\])/), "base perks same as the server");
eq(W.PERKS.jobs.filter(p => W.PERKS_OLD.indexOf(p) < 0), arr(/jobs: (\[[^\]]+\])/), "job perks same as the server");
eq(W.PERKS.rent.filter(p => W.PERKS_OLD.indexOf(p) < 0), arr(/rent: (\[[^\]]+\])/), "rent perks same as the server");
eq(W.EMP, arr(/emp: (\[[^\]]+\])/), "employment types same as the server");
eq(W.JP, arr(/jp: (\[[^\]]+\])/), "Japanese levels same as the server");
eq(W.PAY, arr(/payType: (\[[^\]]+\])/), "pay types same as the server");
eq(W.POSTER, arr(/poster: (\[[^\]]+\])/), "poster types same as the server");

// ---- 言葉のファイル: 10の言葉で、同じ名前・同じ {…} ----
const LANGS = ["en","ja","ar","ur","id","bn","ms","tr","fa","uz"], L = {};
LANGS.forEach(l => { const window = {}; eval(fs.readFileSync(path.join(__dirname, "../work/l-" + l + ".js"), "utf8")); L[l] = window.__WORKL[l].ui; });
const keys = Object.keys(L.en).sort();
ok(keys.length >= 100, "language file has the words (" + keys.length + ")");
LANGS.forEach(l => {
  eq(Object.keys(L[l]).sort(), keys, l + ": same keys");
  ok(keys.every(k => typeof L[l][k] === "string" && L[l][k].trim()), l + ": no empty text");
  ok(keys.every(k => JSON.stringify((L[l][k].match(/\{[a-z]\}/g) || []).sort()) === JSON.stringify((L.en[k].match(/\{[a-z]\}/g) || []).sort())), l + ": same placeholders");
  ok(keys.every(k => !/[<>]/.test(L[l][k])), l + ": no tags in the text");
});
const src = fs.readFileSync(path.join(__dirname, "../work/app.js"), "utf8");
const used = new Set((src.match(/\bT\("([A-Za-z0-9_]+)"/g) || []).map(s => s.slice(3, -1)).filter(k => !/_$/.test(k)));
ok([...used].every(k => k in L.en), "every word the page asks for exists: " + [...used].filter(k => !(k in L.en)).join(","));
[].concat(W.PERKS.jobs, W.PERKS.rent).filter(p => W.PERKS_OLD.indexOf(p) < 0).forEach(p => ok(("p_" + p) in L.en, "perk word p_" + p));
W.EMP.forEach(e => ok(("emp_" + e) in L.en, "emp_" + e)); W.PAY.forEach(e => ok(("pay_" + e) in L.en, "pay_" + e)); W.POSTER.forEach(e => ok(("poster_" + e) in L.en, "poster_" + e));
W.JP.forEach(e => ok(("jp_" + e) in L.en && ("jpMy_" + e) in L.en, "jp_" + e));
// 求職者の情報を集めない（応募フォームを作らない）という決まりが、文に入っているか
ok(/no application form/i.test(L.en.directJobs) && /応募フォームはありません/.test(L.ja.directJobs), "the 'no application form' promise is written");
ok(/only on this device/i.test(L.en.directJobs) && /この端末の中だけ/.test(L.ja.directJobs), "favourites stay on the device — written");
ok(!/fetch\(|XMLHttpRequest|sendBeacon/.test(src), "the page itself sends nothing (all requests go through curApi)");
ok(!/curApi\([^)]*fav/i.test(src), "favourites are never sent");

console.log("work page: " + pass + " pass" + (fail ? ", " + fail + " FAIL" : ""));
process.exit(fail ? 1 : 0);
