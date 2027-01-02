// MUSLIM SUPPORT JAPAN — コーランの本文が、もとの文（Tanzil Quran Text, Uthmani, Version 1.1）と、1文字も違わないことの試験
//   node tools/quran-test.js
"use strict";
var fs = require("fs"), path = require("path"), vm = require("vm"), crypto = require("crypto");
var ROOT = path.join(__dirname, ".."), B = require("./quran/build.js"), M = require("../quran/app.js");
var pass = 0, fail = 0;
function ok(name, cond, more){ if(cond) pass++; else { fail++; console.log("NG " + name + (more === undefined ? "" : " " + JSON.stringify(more).slice(0, 300))); } }
function read(p){ return fs.readFileSync(path.join(ROOT, p), "utf8"); }

// 1. もとの文
var d = B.read(), by = B.bySurah(d.rows), head = d.head.join("\n");
ok("source file is the one received from tanzil.net (sha256)", d.sha === B.SHA);
ok("source: 114 surahs, 6236 verses", Object.keys(by).length === 114 && d.rows.length === 6236);
ok("source header names the text, the version and the terms", /Tanzil Quran Text \(Uthmani, Version 1\.1\)/.test(head) && /CHANGING IT IS NOT ALLOWED/.test(head) && /Creative Commons Attribution 3\.0/.test(head) && /tanzil\.net/.test(head));
var surahs = JSON.parse(read("quran-surahs.json")).s;
ok("the app's surah list has 114 rows", surahs.length === 114);

// 2. 章ごとのファイル: 著作権の知らせが、そのまま入っている。本文が、もとの文と、1文字も違わない
var verses = 0, chars = 0, files = fs.readdirSync(B.OUT).filter(function(f){ return /^s\d{3}\.js$/.test(f); });
ok("114 surah files", files.length === 114, files.length);
for(var s = 1; s <= 114; s++){
  var src = read("quran/s" + B.pad(s) + ".js");
  ok("s" + s + ": copyright block is included verbatim", src.indexOf("/*\n" + head + "\n*/\n") === 0);
  var box = { window:{} }; vm.runInNewContext(src, box);
  var got = box.window.__QS && box.window.__QS[s], want = by[s].map(function(r){ return r[2]; });
  ok("s" + s + ": only this surah is defined", box.window.__QS && Object.keys(box.window.__QS).join() === String(s) && Object.keys(box.window).join() === "__QS");
  ok("s" + s + ": verse count = source = the app's list", Array.isArray(got) && got.length === want.length && want.length === surahs[s - 1][3], [got && got.length, want.length, surahs[s - 1][3]]);
  var same = Array.isArray(got) && got.length === want.length && got.every(function(x, i){ return x === want[i]; });
  ok("s" + s + ": every verse is identical to the source, character by character", same);
  // ファイルの中の文字の並び（UTF-8 のバイト）としても、もとの行と同じものが入っている
  ok("s" + s + ": the raw bytes of each verse appear in the file", want.every(function(x){ return src.indexOf(JSON.stringify(x)) >= 0; }));
  if(same){ verses += got.length; got.forEach(function(x){ chars += x.length; }); }
  // 3. はじめの節の分け方（見せ方だけ）
  var sp = M.split(s, want[0]);
  if(s === 1 || s === 9) ok("s" + s + ": first verse is not split", sp === null);
  else {
    var letters = function(x){ return x.replace(/[^\u0621-\u063A\u0641-\u064A\u0671 ]/g, ""); };   // 文字だけ（記号を外す）。比べるためだけ。本文は、さわらない
    ok("s" + s + ": split keeps every character in order", sp && sp[0] + " " + sp[1] === want[0]);
    ok("s" + s + ": the first part is the basmala (same letters as 1:1)", sp && letters(sp[0]) === letters(by[1][0][2]) && sp[1].length > 0, sp && sp[0]);
  }
}
ok("all 6236 verses compared", verses === 6236, verses);
ok("total characters = source (714,313)", chars === 714313, chars);
ok("no other files in /quran", fs.readdirSync(B.OUT).sort().join() === files.concat(["app.js"]).sort().join());

// 4. 道具と、読む画面の部品は、本文を「直す」ことを、しない
var app = read("quran/app.js"), build = read("tools/quran/build.js");
ok("no normalize() on the text (module / builder)", !/\.normalize\s*\(/.test(app) && !/\.normalize\s*\(/.test(build));
ok("module shows the source and links to tanzil.net", /https:\/\/tanzil\.net\//.test(app) && /Tanzil Quran Text/.test(app));
ok("module refuses a file whose verse count is wrong", /d\.length === n/.test(app));

// 5. しおり・前回の続き・文字の大きさ（計算だけ）
var C = surahs.map(function(r){ return r[3]; });
ok("bookmarks: bad data is dropped", JSON.stringify(M.bmClean([[2, 255, 5], [2, 255, 9], [0, 1, 1], [115, 1, 1], [2, 287, 1], [1, 7.5, 1], "x", null, [3, "4", "6"]], C)) === "[[3,4,6],[2,255,5]]");
ok("bookmarks: not an array → empty", M.bmClean({ a:1 }, C).length === 0 && M.bmClean(null, C).length === 0);
var t1 = M.bmToggle([], 2, 255, 10), t2 = M.bmToggle(t1.list, 2, 255, 11);
ok("bookmarks: add then remove", t1.on && t1.list.length === 1 && !t2.on && t2.list.length === 0);
var full = []; for(var i = 1; i <= M.BM_MAX; i++) full.push([2, i, i]);
var t3 = M.bmToggle(full, 3, 1, 999);
ok("bookmarks: limit " + M.BM_MAX, t3.full && !t3.on && t3.list.length === M.BM_MAX && M.bmClean(full.concat([[3, 1, 0]]), C).length === M.BM_MAX);
ok("last read: good / bad", JSON.stringify(M.lastClean({ s:2, a:255, t:7 }, C)) === '{"s":2,"a":255,"t":7}' && M.lastClean({ s:2, a:300 }, C) === null && M.lastClean("x", C) === null && M.lastClean({ s:"2", a:"3" }, C).a === 3);
ok("text size: bad value → default", M.sizeClean("9") === M.SIZE0 && M.sizeClean(null) === M.SIZE0 && M.sizeClean("") === M.SIZE0 && M.sizeClean("0") === 0 && M.sizeClean(String(M.SIZES.length - 1)) === M.SIZES.length - 1 && M.sizeClean("1.5") === M.SIZE0);

// 6. 言葉（10の言葉）
var LANGS = ["ja", "en", "ar", "ur", "id", "bn", "ms", "tr", "fa", "uz"], keys = Object.keys(M.QRL.ja);
ok("words: 10 languages", Object.keys(M.QRL).sort().join() === LANGS.slice().sort().join());
LANGS.forEach(function(l){
  ok("words " + l + ": same keys", Object.keys(M.QRL[l]).join() === keys.join());
  keys.forEach(function(k){
    var a = (M.QRL.ja[k].match(/\{[a-z]+\}/g) || []).sort().join(), b = (String(M.QRL[l][k]).match(/\{[a-z]+\}/g) || []).sort().join();
    ok("words " + l + "." + k + ": not empty, same placeholders", typeof M.QRL[l][k] === "string" && M.QRL[l][k].trim().length > 0 && a === b);
  });
  ok("words " + l + ": the source line names the text exactly", M.QRL[l].src.indexOf("Tanzil Quran Text") >= 0 && M.QRL[l].src.indexOf("Uthmani, Version 1.1") >= 0);
});
var idx = read("index.html"), QURL = JSON.parse(/var QURL = (\{.*\});\n/.exec(idx)[1]);
LANGS.forEach(function(l){ ok("list lead " + l + " mentions Quran.com and ↗", QURL[l] && /Quran\.com/.test(QURL[l].lead) && QURL[l].lead.indexOf("↗") >= 0); });

// 7. つなぎ
var sw = read("sw.js"), KEEP = new RegExp(/var KEEP = \/(.*)\/;/.exec(sw)[1]);
ok("sw.js keeps the reader and the surah files for offline", KEEP.test("/quran/app.js") && KEEP.test("/quran/s001.js") && KEEP.test("/quran/s114.js") && KEEP.test("/fonts/amiri-quran.woff2") && !KEEP.test("/quran/x/y.js") && /'\/quran\/app\.js'/.test(sw));
var vj = JSON.parse(read("vercel.json"));
ok("vercel.json: surah files can be kept by the browser", vj.headers.some(function(h){ return h.source === "/quran/s(.*)" && /immutable/.test(h.headers[0].value); }));
ok("tools/ is not deployed (the source file stays in the repository only)", /^tools$/m.test(read(".vercelignore")));
ok("account deletion removes bookmarks and last-read", /"car-qbm-", "car-qlast-"\]\.forEach/.test(idx));
ok("font: Amiri Quran with its licence", crypto.createHash("sha256").update(fs.readFileSync(path.join(ROOT, "fonts/amiri-quran.woff2"))).digest("hex") === "8e38360ed9f75923227c7ee65393190b3f75470062c8b7ec1da50dd39417a207" && /SIL OPEN FONT LICENSE Version 1\.1/.test(read("fonts/OFL-AmiriQuran.txt")) && /Amiri Quran/.test(read("fonts/OFL-AmiriQuran.txt")));
ok("index.html loads the reader and the text by version", /var QRX_VER = \d+, QTXT_VER = \d+/.test(idx) && /"\/quran\/app\.js\?v="\+QRX_VER/.test(idx));

console.log("quran text: " + pass + " pass" + (fail ? ", " + fail + " FAIL" : ""));
process.exit(fail ? 1 : 0);
