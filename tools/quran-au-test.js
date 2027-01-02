// MUSLIM SUPPORT JAPAN — コーランの朗読（音声）の試験（計算と、つなぎ）
//   node tools/quran-au-test.js
"use strict";
var fs = require("fs"), path = require("path");
var ROOT = path.join(__dirname, ".."), M = require("../quran/app.js"), C = require("./quran/au-check.js");
var pass = 0, fail = 0;
function ok(name, cond, more){ if(cond) pass++; else { fail++; console.log("NG " + name + (more === undefined ? "" : " " + JSON.stringify(more).slice(0, 300))); } }
function read(p){ return fs.readFileSync(path.join(ROOT, p), "utf8"); }
var N = JSON.parse(read("quran-surahs.json")).s.map(function(r){ return r[3]; });
function pad(n){ return ("00" + n).slice(-3); }

// 読み手の一覧
ok("5 reciters", M.RCS.length === 5);
ok("ids and folders are different from each other", new Set(M.RCS.map(function(r){ return r.id; })).size === 5 && new Set(M.RCS.map(function(r){ return r.dir; })).size === 5);
M.RCS.forEach(function(r){
  ok(r.id + ": id, folder and names have the right shape", /^[a-z]+$/.test(r.id) && /^[A-Za-z0-9_-]+$/.test(r.dir) && /^[A-Za-z][A-Za-z .-]+$/.test(r.name) && /^[\u0600-\u06FF ]+$/.test(r.ar), r);
  ok(r.id + ": found by id", M.rcFind(r.id) === r);
});
ok("the audio comes from EveryAyah (Quran Foundation), over https", M.AU_BASE === "https://everyayah.com/data/" && M.AU_SITE === "https://everyayah.com/");
ok("choice: stored reciter, or the first one when missing or broken", M.rcPick("sudais") === "sudais" && M.rcPick(null) === "alafasy" && M.rcPick("") === "alafasy" && M.rcPick("<img>") === "alafasy" && M.rcPick(3) === "alafasy" && M.rcPick("constructor") === "alafasy");

// 音声の場所: 5人 × 6,236 節
M.RCS.forEach(function(r){
  var seen = new Set(), bad = 0;
  for(var s = 1; s <= 114; s++) for(var a = 1; a <= N[s - 1]; a++){
    var u = M.auUrl(r.id, s, a, N[s - 1]);
    if(u !== "https://everyayah.com/data/" + r.dir + "/" + pad(s) + pad(a) + ".mp3") bad++;
    seen.add(u);
  }
  ok(r.id + ": 6236 different addresses, all of the form <folder>/SSSAAA.mp3", bad === 0 && seen.size === 6236, [bad, seen.size]);
  ok(r.id + ": the opening phrase uses the recording of 1:1, and only for surahs that have it", M.auUrl(r.id, 2, 0) === "https://everyayah.com/data/" + r.dir + "/001001.mp3" && M.auUrl(r.id, 114, 0) === M.auUrl(r.id, 2, 0) && M.auUrl(r.id, 1, 0) === "" && M.auUrl(r.id, 9, 0) === "");
});
ok("no address for a wrong surah, verse or reciter", ["", M.auUrl("alafasy", 0, 1), M.auUrl("alafasy", 115, 1), M.auUrl("alafasy", 1, 8, 7), M.auUrl("alafasy", 2, 287, 286), M.auUrl("alafasy", 1.5, 1), M.auUrl("alafasy", 1, 1.5), M.auUrl("alafasy", "1", 1), M.auUrl("nobody", 1, 1), M.auUrl("alafasy", 1, -1)].every(function(x){ return x === ""; }));

// 流れる順番: 章を第1節から流すと、（ビスミッラー）→ 1 → 2 → … → 終わり
var steps = 0, wrong = 0;
for(var s = 1; s <= 114; s++){
  var n = N[s - 1], a = M.auFirst(s, 1), seq = [];
  while(a >= 0 && seq.length < 400){ seq.push(a); a = M.auNext(a, n); }
  var want = (s === 1 || s === 9 ? [] : [0]); for(var k = 1; k <= n; k++) want.push(k);
  if(seq.join() !== want.join()) wrong++;
  steps += seq.length;
  // 後ろへ: 終わりの節から、前へ、前へ
  var b = n, back = []; while(b >= 0 && back.length < 400){ back.push(b); b = M.auPrev(s, b); }
  if(back.join() !== want.slice().reverse().join()) wrong++;
}
ok("order for all 114 surahs: (opening phrase) then every verse once, forward and backward", wrong === 0 && steps === 6236 + 112, [wrong, steps]);
ok("starting in the middle does not play the opening phrase", M.auFirst(2, 5) === 5 && M.auFirst(2, 286) === 286 && M.auFirst(1, 1) === 1 && M.auFirst(9, 1) === 1 && M.auFirst(2, 1) === 0);
ok("nothing before the opening phrase / before 1:1 / before 9:1, nothing after the last verse", M.auPrev(2, 0) === -1 && M.auPrev(1, 1) === -1 && M.auPrev(9, 1) === -1 && M.auNext(7, 7) === -1 && M.auNext(286, 286) === -1);

// 言葉
var KEYS = ["au", "auBar", "auPlay", "auStop", "auPause", "auResume", "auPrev", "auNext", "auFrom", "auHint", "auErr", "auSrc"];
Object.keys(M.QRL).forEach(function(l){
  var w = M.QRL[l];
  ok("words " + l + ": all recitation words are there", KEYS.every(function(k){ return typeof w[k] === "string" && w[k].trim().length > 0; }));
  ok("words " + l + ": the credit names the reciter, Quran Foundation and EveryAyah", w.auSrc.indexOf("{r}") >= 0 && w.auSrc.indexOf("Quran Foundation") >= 0 && w.auSrc.indexOf("EveryAyah") >= 0);
  ok("words " + l + ": the error text and the hint mention the ▶ button / mobile data", w.auErr.indexOf("▶") >= 0 && /Wi‑Fi/.test(w.auHint));
});

// つなぎ
var app = read("quran/app.js"), idx = read("index.html"), sw = read("sw.js"), pv = read("privacy.html");
ok("reader: credit line with the reciter and a link to everyayah.com", /id="qr_ausrc"><span id="qr_aur">' \+ esc\(T\("auSrc", \{ r:rcName\(rcFind\(rcNow\(\)\)\) \}\)\)/.test(app) && /<a href="' \+ AU_SITE \+ '"/.test(app));
ok("only three audio players (reader: the one that plays, and one that fetches the next verse ahead; dua page: one)", (app.match(/new Audio\(/g) || []).length === 3);
ok("reader: audio addresses are made in one place only", (app.match(/everyayah\.com/g) || []).length >= 3 && (app.match(/AU_BASE \+/g) || []).length === 1);
ok("reader: the audio is never stored (no cache / storage call with an audio address)", !/caches\.[a-z]+\([^)]*au/i.test(app) && !/lsSet\([^)]*auUrl/.test(app) && !/fetch\([^)]*(auUrl|AU_BASE)/.test(app));
ok("sw.js does not handle or keep files of other sites", /if \(u\.origin !== self\.location\.origin\) return;/.test(sw) && sw.indexOf("everyayah") < 0);
ok("index.html: reader version raised", /var QRX_VER = (\d+)/.test(idx) && Number(/var QRX_VER = (\d+)/.exec(idx)[1]) >= 3);
ok("index.html: leaving the surah stops the recitation (tab change, close, another surah)", (idx.match(/window\.qrStop\(\)/g) || []).length === 3 && /if\(window\.qrStop && ui\.quranS!==s\) window\.qrStop\(\);/.test(idx));
ok("index.html: the adhan pauses the recitation", /function adhanStart\(\)\{\n  try\{ if\(window\.qrPause\) window\.qrPause\(\); \}catch\(_\)\{\}/.test(idx));
ok("privacy: English and Japanese explain the recitation and name everyayah.com / Quran Foundation", (pv.match(/everyayah\.com/g) || []).length >= 5 && (pv.match(/Quran Foundation/g) || []).length >= 5 && /朗読：/.test(pv) && /Recitation:/.test(pv));

// ファイルを数える道具（tools/quran/au-check.js）が、足りないファイルを見つけるか
var all = C.want(), page = all.map(function(f){ return '<a href="/data/X/' + f + '">' + f + '</a><td data-order="1000">1 KB</td>'; }).join("\n");
var r0 = M.RCS[0], c1 = C.check(r0, page), c2 = C.check(r0, page.replace('<a href="/data/X/002255.mp3">', '<a href="/data/X/zzz.mp3">'));
ok("file counter: a complete list passes (6236 files)", all.length === 6236 && c1.ok && c1.files === 6236 && c1.mb === 6);
ok("file counter: one missing file is found", !c2.ok && c2.files === 6235 && c2.missing.join() === "002255.mp3");

console.log("quran recitation: " + pass + " pass" + (fail ? ", " + fail + " FAIL" : ""));
process.exit(fail ? 1 : 0);
