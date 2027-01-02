// MUSLIM SUPPORT JAPAN — コーランの本文を、章ごとのファイル（/quran/s001.js … s114.js）に分ける道具
//   node tools/quran/build.js
// もとの文: tools/quran/quran-uthmani.txt = Tanzil Quran Text (Uthmani, Version 1.1)。https://tanzil.net/download/ から、
//   「Uthmani」「Text (with aya numbers)」・pause marks・sajdah signs・superscript alefs・tatweel（はじめの設定のまま）で受け取ったもの。
// 決まり（Tanzil の Terms of Use）: 本文を変えない。出典（Tanzil Project）を書いて tanzil.net へリンクする。著作権の知らせを、本文を含むファイルに入れる。
// この道具は、行を「章|節|本文」で分けて、本文を、そのまま（1文字も変えずに）並べるだけ。文字の正規化（normalize）・空白の直し・置きかえは、しない。
// 本文を入れ直したら: SHA を下に書き直す → この道具を動かす → node tools/quran-test.js → index.html の QTXT_VER を1つ上げる。
"use strict";
var fs = require("fs"), path = require("path"), crypto = require("crypto");
var SRC = path.join(__dirname, "quran-uthmani.txt"), OUT = path.join(__dirname, "..", "..", "quran");
var SHA = "5ba24a52d33169831cc8af99d987af143d839144f837b1fbaadd0bd77661853a";   // 受け取ったファイルの SHA-256（2027-01-02）

function read(){
  var buf = fs.readFileSync(SRC), sha = crypto.createHash("sha256").update(buf).digest("hex");
  if(sha !== SHA) throw new Error("quran-uthmani.txt が、受け取ったときと違います: " + sha);
  var lines = buf.toString("utf8").split("\n"), head = [], rows = [];
  lines.forEach(function(l){
    if(l === "") return;
    if(l.charAt(0) === "#"){ head.push(l); return; }
    var i = l.indexOf("|"), j = l.indexOf("|", i + 1); if(i < 1 || j < 0) throw new Error("形が違う行: " + l.slice(0, 20));
    rows.push([Number(l.slice(0, i)), Number(l.slice(i + 1, j)), l.slice(j + 1)]);
  });
  return { head:head, rows:rows, sha:sha };
}
function bySurah(rows){
  var m = {}; rows.forEach(function(r){ (m[r[0]] = m[r[0]] || []).push(r); });
  for(var s = 1; s <= 114; s++){ if(!m[s]) throw new Error("章がない: " + s); m[s].forEach(function(r, k){ if(r[1] !== k + 1) throw new Error("節の番号がとんでいる: " + s + ":" + r[1]); }); }
  if(Object.keys(m).length !== 114 || rows.length !== 6236) throw new Error("章・節の数が違う");
  return m;
}
function pad(n){ return ("00" + n).slice(-3); }
function fileText(head, s, list){
  if(head.join("\n").indexOf("*/") >= 0) throw new Error("著作権の知らせに */ がある");
  return "/*\n" + head.join("\n") + "\n*/\n"
    + "// MUSLIM SUPPORT JAPAN: 上の本文（Tanzil Quran Text, Uthmani, Version 1.1）の、第" + s + "章を、そのまま並べたもの。tools/quran/build.js が作る。手で直さない。\n"
    + "(window.__QS = window.__QS || {})[" + s + "] = " + JSON.stringify(list.map(function(r){ return r[2]; })) + ";\n";
}
function build(){
  var d = read(), m = bySurah(d.rows), n = 0;
  if(!fs.existsSync(OUT)) fs.mkdirSync(OUT);
  for(var s = 1; s <= 114; s++){ fs.writeFileSync(path.join(OUT, "s" + pad(s) + ".js"), fileText(d.head, s, m[s])); n++; }
  return n;
}
module.exports = { read:read, bySurah:bySurah, pad:pad, fileText:fileText, SHA:SHA, SRC:SRC, OUT:OUT };
if(require.main === module){ console.log("made " + build() + " files in /quran"); }
