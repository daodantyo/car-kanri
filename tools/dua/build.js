// ドゥアー（コーランの中の、祈りの言葉）のページで使う節だけを、もとのファイルから、そのまま写す。
//   node tools/dua/build.js        … /dua/q.js（アラビア語の本文）と /dua/t-<言葉>.js（訳と脚注。8つの言葉）を作る
// もとのファイル（このアプリに、もう入っているもの。新しく取りに行くものは、ない）:
//   本文 = tools/quran/quran-uthmani.txt（Tanzil Quran Text, Uthmani, Version 1.1）
//   訳   = tools/quran/tr/<名前>.csv.gz（QuranEnc.com の訳）
// 文字は、1文字も変えない・足さない・消さない。節は、まるごと写す（切らない）。どの節を写すかは、quran/app.js の DUAS。
// 決まりの知らせ（Tanzil の著作権の知らせ・QuranEnc の訳の知らせと決まり）は、作るファイルの頭に、そのまま入れる。
"use strict";
var fs = require("fs"), path = require("path");
var A = require("../quran/build.js"), B = require("../quran/tr-build.js"), M = require("../../quran/app.js");
var OUT = path.join(__dirname, "..", "..", "dua");

// 本文: { "章:節": もとの行の文（そのまま） }
function arabic(){
  var d = A.read(), m = A.bySurah(d.rows), o = {};
  M.duaKeys().forEach(function(k){
    var x = k.split(":"), r = m[Number(x[0])] && m[Number(x[0])][Number(x[1]) - 1];
    if(!r || r[0] !== Number(x[0]) || r[1] !== Number(x[1])) throw new Error("節がない: " + k);
    o[k] = r[2];
  });
  return { head:d.head, map:o };
}
function qText(head, map){
  if(head.join("\n").indexOf("*/") >= 0) throw new Error("著作権の知らせに */ がある");
  return "/*\n" + head.join("\n") + "\n*/\n"
    + "// MUSLIM SUPPORT JAPAN: 上の本文（Tanzil Quran Text, Uthmani, Version 1.1）から、ドゥアーのページで使う節を、まるごと、そのまま写したもの。tools/dua/build.js が作る。手で直さない。\n"
    + "window.__DQ = " + JSON.stringify(map) + ";\n";
}
// 訳: { v:版, t:{ "章:節": 訳 }, f:{ "章:節": 脚注（なければ ""） } }
function translation(tr){
  var d = B.read(tr), t = {}, f = {};
  M.duaKeys().forEach(function(k){
    var x = k.split(":"), r = d.bySurah[Number(x[0])] && d.bySurah[Number(x[0])][Number(x[1]) - 1];
    if(!r || r[1] !== x[0] || r[2] !== x[1]) throw new Error(tr.key + ": 節がない: " + k);
    t[k] = r[3]; f[k] = r[4];
  });
  return { info:d.info, data:{ v:tr.ver, t:t, f:f } };
}
function tText(tr, info, data){
  var note = info.split("\r\n").join("\n");   // ファイルのはじめの知らせ（訳の中身では、ない）。行の終わりだけ、この .js の書き方（LF）に合わせる
  if(note.indexOf("*/") >= 0) throw new Error("知らせに */ がある");
  return "/*\n" + note + "\n\n" + B.TERMS.join("\n") + "\n*/\n"
    + "// MUSLIM SUPPORT JAPAN: 上の訳（" + tr.title + "。QuranEnc.com、版 " + tr.ver + "）から、ドゥアーのページで使う節の訳（t）と脚注（f）を、そのまま写したもの。tools/dua/build.js が作る。手で直さない。\n"
    + '(function(w){(w.__DT=w.__DT||{})["' + tr.lang + '"]=' + JSON.stringify(data) + ";})(window);\n";
}
// 作るファイルの一覧: [[名前, 中身], …]
function files(){
  var a = arabic(), out = [["q.js", qText(a.head, a.map)]];
  B.TR.forEach(function(tr){ var x = translation(tr); out.push(["t-" + tr.lang + ".js", tText(tr, x.info, x.data)]); });
  return out;
}
function build(){
  if(!fs.existsSync(OUT)) fs.mkdirSync(OUT);
  files().forEach(function(x){ fs.writeFileSync(path.join(OUT, x[0]), x[1]); console.log(x[0] + ": " + Buffer.byteLength(x[1]) + " bytes"); });
}
module.exports = { OUT:OUT, arabic:arabic, translation:translation, qText:qText, tText:tText, files:files };
if(require.main === module) build();
