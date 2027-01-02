// MUSLIM SUPPORT JAPAN — コーランの訳（QuranEnc.com）が、受け取ったファイルと、1文字も違わないことの試験
//   node tools/quran-tr-test.js
"use strict";
var fs = require("fs"), path = require("path"), vm = require("vm");
var ROOT = path.join(__dirname, ".."), B = require("./quran/tr-build.js"), M = require("../quran/app.js");
var pass = 0, fail = 0;
function ok(name, cond, more){ if(cond) pass++; else { fail++; console.log("NG " + name + (more === undefined ? "" : " " + JSON.stringify(more).slice(0, 300))); } }
function read(p){ return fs.readFileSync(path.join(ROOT, p), "utf8"); }
var surahs = JSON.parse(read("quran-surahs.json")).s;
var list = {}; JSON.parse(read("tools/quran/tr/quranenc-list.json")).translations.forEach(function(x){ list[x.key] = x; });

ok("8 translations", B.TR.length === 8 && M.TRS.length === 8);
var files = fs.readdirSync(B.OUT).sort(), want = [], verses = 0;
B.TR.forEach(function(tr, i){
  var L = tr.lang + " ", d;
  try { d = B.read(tr); } catch(e){ ok(L + "source file is readable and is the one received (sha256, shape, numbering)", false, String(e && e.message)); return; }
  ok(L + "source file is the one received from QuranEnc.com (sha256)", d.sha === tr.sha);
  ok(L + "reading and writing back gives the same bytes (the reader is lossless)", B.writeCsv(d.rows) === d.text);
  ok(L + "6236 verses, 114 surahs", d.rows.length === 6238 && Object.keys(d.bySurah).length === 114);
  ok(L + "the file's own notice names this translation and this version", d.info.indexOf("Translation ID: " + tr.key) >= 0 && d.info.indexOf("(v" + tr.ver + "-csv.") >= 0 && d.info.indexOf("Source: https://quranenc.com") >= 0 && /DON'T REMOVE THIS IMPORTANT INFORMATION/.test(d.info));
  // 一覧（QuranEnc.com）と同じ題名・版・言葉・向き
  var x = list[tr.key];
  ok(L + "title / version / language / direction are those of the QuranEnc.com list", !!x && x.title === tr.title && x.version === tr.ver && x.language_iso_code === tr.lang && x.direction === tr.dir, x && [x.title, x.version, x.language_iso_code, x.direction]);
  // 読む画面の一覧（quran/app.js の TRS）と同じ
  var m = M.TRS[i];
  ok(L + "the reader's table matches the builder's table", !!m && m.lang === tr.lang && m.key === tr.key && m.ver === tr.ver && m.title === tr.title && m.name === tr.name && m.dir === tr.dir && m.tag === tr.tag, m);
  var head = "/*\n" + d.info.split("\r\n").join("\n") + "\n\n" + B.TERMS.join("\n") + "\n*/\n", bytes = 0, same = 0, notes = 0, chars = 0;
  for(var s = 1; s <= 114; s++){
    var name = tr.lang + "-" + B.pad(s) + ".js", src; want.push(name);
    try { src = fs.readFileSync(path.join(B.OUT, name), "utf8"); } catch(e){ ok(L + name + " exists", false); continue; }
    bytes += Buffer.byteLength(src);
    var box = { window:{} }; vm.runInNewContext(src, box);
    var q = box.window.__QT, got = q && q[tr.lang] && q[tr.lang][s], rows = d.bySurah[s];
    var good = src.indexOf(head) === 0 && Object.keys(box.window).join() === "__QT" && Object.keys(q).join() === tr.lang && Object.keys(q[tr.lang]).join() === String(s)
      && !!got && got.v === tr.ver && Object.keys(got).join() === "v,t,f" && got.t.length === rows.length && got.f.length === rows.length && rows.length === surahs[s - 1][3]
      && rows.every(function(r, k){ return got.t[k] === r[3] && got.f[k] === r[4]; })
      && M.trGood(got, m, surahs[s - 1][3]);
    if(good){ same += rows.length; rows.forEach(function(r){ chars += r[3].length + r[4].length; if(r[4]) notes++; }); }
    else ok(L + name + ": notice kept, and every translation and footnote identical to the source", false);
  }
  ok(L + "all 6236 translations and footnotes are identical to the source, character by character", same === 6236, same);
  ok(L + "size shown to the user (MB) matches the real size", !!m && m.mb === (bytes / 1e6).toFixed(1), [m && m.mb, (bytes / 1e6).toFixed(1)]);
  verses += same;
  console.log("   " + tr.lang + " " + tr.key + " v" + tr.ver + ": verses " + same + ", with footnotes " + notes + ", characters " + chars);
});
ok("all 8 × 6236 compared", verses === 8 * 6236, verses);
ok("/qtr holds exactly these 912 files", files.join() === want.sort().join(), [files.length, want.length]);

// 道具と、読む画面は、訳を「直す」ことを、しない
var app = read("quran/app.js"), build = read("tools/quran/tr-build.js");
ok("no normalize() / trim() / replace() on the translation text (builder)", !/\.normalize\s*\(|\.trim\s*\(|\.replace\s*\(/.test(build));
ok("no normalize() in the reader", !/\.normalize\s*\(/.test(app));
ok("the five conditions of QuranEnc.com are written in every file", B.TERMS.length === 6 && /No modification, addition, or deletion/.test(B.TERMS[1]) && /QuranEnc\.com/.test(B.TERMS[2]) && /version number/.test(B.TERMS[3]) && /Notifying the source/.test(B.TERMS[4]) && /latest version/.test(B.TERMS[5]));
ok("reader shows the title, QuranEnc.com, the version and a link", /T\("trSrc", \{ t:tr\.title, v:tr\.ver \}\)/.test(app) && /https:\/\/quranenc\.com\/en\/browse\/' \+ tr\.key/.test(app) && /T\("trTell"\)/.test(app));
ok("reader refuses a translation file whose verse count or version is wrong", /trGood\(root\.__QT && root\.__QT\[l\] && root\.__QT\[l\]\[s\], trFind\(l\), nOf\(s\)\)/.test(app));

// えらび方
ok("choice: not chosen yet → the app's language, if there is one", M.trPick(null, "ja") === "ja" && M.trPick(undefined, "uz") === "uz" && M.trPick(null, "ms") === "" && M.trPick(null, "ar") === "");
ok("choice: stored choice wins; \"\" = none; unknown → default", M.trPick("ur", "ja") === "ur" && M.trPick("", "ja") === "" && M.trPick("xx", "en") === "en" && M.trPick("xx", "ms") === "");
var T0 = M.TRS[0];
ok("shape check: good / wrong count / wrong version / empty translation / not strings", M.trGood({ v:T0.ver, t:["a", "b"], f:["", "x"] }, T0, 2) && !M.trGood({ v:T0.ver, t:["a"], f:[""] }, T0, 2) && !M.trGood({ v:"0", t:["a", "b"], f:["", ""] }, T0, 2) && !M.trGood({ v:T0.ver, t:["a", ""], f:["", ""] }, T0, 2) && !M.trGood({ v:T0.ver, t:["a", 1], f:["", ""] }, T0, 2) && !M.trGood(null, T0, 2) && !M.trGood({ v:T0.ver, t:"ab", f:"cd" }, T0, 2));

// 言葉
Object.keys(M.QRL).forEach(function(l){
  var w = M.QRL[l];
  ok("words " + l + ": the credit names QuranEnc.com, the title and the version", /QuranEnc\.com/.test(w.trSrc) && w.trSrc.indexOf("{t}") >= 0 && w.trSrc.indexOf("{v}") >= 0 && /QuranEnc\.com/.test(w.trTell));
  ok("words " + l + ": translation words are there", ["tr", "trNone", "trErr", "fn", "offT"].every(function(k){ return typeof w[k] === "string" && w[k].trim().length > 0; }) && w.offT.indexOf("{l}") >= 0 && w.offT.indexOf("{n}") >= 0);
});

// つなぎ
var sw = read("sw.js"), KEEP = new RegExp(/var KEEP = \/(.*)\/;/.exec(sw)[1]);
ok("sw.js keeps translation files for offline", KEEP.test("/qtr/ja-001.js") && KEEP.test("/qtr/uz-114.js") && !KEEP.test("/qtr/x/y.js"));
var vj = JSON.parse(read("vercel.json"));
ok("vercel.json: translation files can be kept by the browser", vj.headers.some(function(h){ return h.source === "/qtr/(.*)" && /immutable/.test(h.headers[0].value); }));
ok("tools/ is not deployed", /^tools$/m.test(read(".vercelignore")));

console.log("quran translations: " + pass + " pass" + (fail ? ", " + fail + " FAIL" : ""));
process.exit(fail ? 1 : 0);
