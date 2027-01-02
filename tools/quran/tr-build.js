// MUSLIM SUPPORT JAPAN — コーランの訳（意味）を、章ごとのファイル（/qtr/ja-001.js … uz-114.js）に分ける道具
//   node tools/quran/tr-build.js
// もとのファイル: tools/quran/tr/<キー>.csv.gz = QuranEnc.com（https://quranenc.com）から受け取った CSV を、そのまま gzip でたたんだもの（中身は、1バイトも変えていない）。
//   一覧（題名・版）は tools/quran/tr/quranenc-list.json（https://quranenc.com/api/v1/translations/list を、受け取ったまま）。
// 決まり（QuranEnc.com。各ページに書いてある）:
//   1. No modification, addition, or deletion of the content.          → 訳も脚注も、1文字も変えない・足さない・消さない
//   2. Clearly referring to the publisher and the source (QuranEnc.com). → 読む画面に、題名（訳した人・出した所）と QuranEnc.com を出す
//   3. Mentioning the version number when re-publishing the translation. → 版の番号を出す
//   4. Notifying the source (QuranEnc.com) of any note on the translation. → 気づいたことは、QuranEnc.com に知らせる（読む画面にリンク）
//   5. Updating the translation according to the latest version issued from the source (QuranEnc.com). → node tools/quran/tr-check.js で新しい版を見て、入れかえる
// この道具は、CSV を読んで、章ごとに、そのまま並べるだけ。文字の正規化・空白の直し・置きかえは、しない。
// 入れかえるとき: 新しい CSV を gzip -9 -n で tools/quran/tr/ に置く → 下の ver と sha を書き直す → この道具 → node tools/quran-tr-test.js
//   → quran/app.js の TRS の版も直す（試験が、合っているかを見る）。
"use strict";
var fs = require("fs"), path = require("path"), crypto = require("crypto"), zlib = require("zlib");
var DIR = path.join(__dirname, "tr"), OUT = path.join(__dirname, "..", "..", "qtr");
var TERMS = [
  "Contents of the translations can be downloaded and re-published, with the following terms and conditions:",
  "1. No modification, addition, or deletion of the content.",
  "2. Clearly referring to the publisher and the source (QuranEnc.com).",
  "3. Mentioning the version number when re-publishing the translation.",
  "4. Notifying the source (QuranEnc.com) of any note on the translation.",
  "5. Updating the translation according to the latest version issued from the source (QuranEnc.com)."
];
// lang = このアプリの言葉の印 / key = QuranEnc の訳の名前 / ver = 版 / sha = 受け取った CSV の SHA-256 / title = QuranEnc の一覧の題名（そのまま）
// name = えらぶ欄に出す名前 / dir = 文字の向き / tag = 画面の lang の印（ウズベク語の訳は、キリル文字）
var TR = [
  { lang:"ja", key:"japanese_saeedsato", ver:"1.0.13", sha:"84dff07649273d3316ea802f7da83f4e29be749267f91e2c0c909e16261804e2", title:"Japanese Translation - Saeed Sato", name:"日本語", dir:"ltr", tag:"ja" },
  { lang:"en", key:"english_saheeh", ver:"1.1.2", sha:"6029cb17db0365e93856f2fec15561db64f3609dba90e28c72358ce71cacbc5e", title:"English Translation - Noor International Center", name:"English", dir:"ltr", tag:"en" },
  { lang:"id", key:"indonesian_affairs", ver:"1.0.1", sha:"2128f33fe41e683af4abe78090f0e35b5283514260896c7f1ba9eefe0b31a80d", title:"Indonesian Translation - Ministry of Religious Affairs", name:"Bahasa Indonesia", dir:"ltr", tag:"id" },
  { lang:"ur", key:"urdu_junagarhi", ver:"1.1.3", sha:"027cd258d87285bdb8afbffa60fd141c450a1d029b14c16501355ab24481fec4", title:"Urdu Translation - Muhammad Junagarhi", name:"اردو", dir:"rtl", tag:"ur" },
  { lang:"bn", key:"bengali_rwwad", ver:"1.1.4", sha:"c298065a3f0319839be9afe8a3fa0c75c38bc0c1c7c4a7c5a14d773d71cf9fd2", title:"Bengali Translation - Rowwad Translation Center", name:"বাংলা", dir:"ltr", tag:"bn" },
  { lang:"tr", key:"turkish_rwwad", ver:"1.0.4", sha:"bacef45dea37e88b0f99ef192f6419bc19f04cd243eead143cf7e0f7bcb624cf", title:"Turkish Translation - Rowwad Translation Center", name:"Türkçe", dir:"ltr", tag:"tr" },
  { lang:"fa", key:"persian_ih", ver:"1.1.3", sha:"bbf52e2304af12fed6bc47eedd30ed286b15f52987f4c21682187fd4d866352e", title:"Persian Translation - Rowwad Translation Center", name:"فارسی", dir:"rtl", tag:"fa" },
  { lang:"uz", key:"uzbek_rwwad", ver:"1.0.5", sha:"a110c6f4c8f716aa2ccdc1a72b3ca4ca4c54d5baa311396185e0970d395e61bc", title:"Uzbek Translation - Rowwad Translation Center", name:"Ўзбекча", dir:"ltr", tag:"uz-Cyrl" }
];

// CSV を読む（RFC 4180: 行の終わりは CRLF。"…" の中では、"" が " 1つ。"…" の中の改行は、そのまま）
function parseCsv(text){
  var rows = [], row = [], i = 0, n = text.length, f, j;
  while(i < n){
    if(text.charAt(i) === '"'){
      f = ""; i++;
      for(;;){
        j = text.indexOf('"', i); if(j < 0) throw new Error("csv: 閉じていない \" がある");
        f += text.slice(i, j);
        if(text.charAt(j + 1) === '"'){ f += '"'; i = j + 2; } else { i = j + 1; break; }
      }
    } else {
      j = i; while(j < n && text.charAt(j) !== "," && text.charAt(j) !== "\r" && text.charAt(j) !== "\n") j++;
      f = text.slice(i, j); i = j;
    }
    row.push(f);
    if(text.charAt(i) === ","){ i++; if(i >= n || text.charAt(i) === "\r" || text.charAt(i) === "\n"){ row.push(""); } else continue; }
    if(text.charAt(i) === "\r" && text.charAt(i + 1) === "\n") i += 2; else if(text.charAt(i) === "\n") i++; else if(i < n) throw new Error("csv: 形が違う（" + i + " 文字目）");
    rows.push(row); row = [];
  }
  if(row.length) rows.push(row);
  return rows;
}
// 読んだものを、もとの書き方で、書き直す（試験用: もとのファイルと、1バイトも違わなければ、読み方が正しい）
function writeCsv(rows){
  var q = function(x){ return '"' + x.split('"').join('""') + '"'; };
  return rows.map(function(r, k){
    if(k === 0) return q(r[0]) + ",,,,";
    if(k === 1) return r.join(",");
    return r[0] + "," + r[1] + "," + r[2] + "," + q(r[3]) + "," + q(r[4]);
  }).join("\r\n") + "\r\n";
}
function read(tr){
  var buf = zlib.gunzipSync(fs.readFileSync(path.join(DIR, tr.key + ".csv.gz"))), sha = crypto.createHash("sha256").update(buf).digest("hex");
  if(sha !== tr.sha) throw new Error(tr.key + ".csv が、受け取ったときと違います: " + sha);
  var text = buf.toString("utf8"); if(Buffer.from(text, "utf8").length !== buf.length) throw new Error(tr.key + ": UTF-8 として読めない所がある");
  var rows = parseCsv(text), head = rows[0], cols = rows[1], body = rows.slice(2);
  if(head.length !== 5 || head.slice(1).join("") !== "" || cols.join() !== "id,sura,aya,translation,footnotes") throw new Error(tr.key + ": はじめの2行の形が違う");
  if(head[0].indexOf("Translation ID: " + tr.key + "\r\n") < 0 || head[0].indexOf("(v" + tr.ver + "-csv.") < 0) throw new Error(tr.key + ": 名前か版が、ファイルの中の知らせと違う");
  if(body.length !== 6236) throw new Error(tr.key + ": 節の数が違う: " + body.length);
  var m = {}, id = 0;
  body.forEach(function(r){
    if(r.length !== 5) throw new Error(tr.key + ": 列の数が違う行がある");
    id++; if(Number(r[0]) !== id || String(id) !== r[0]) throw new Error(tr.key + ": 通し番号がとんでいる: " + r[0]);
    var s = Number(r[1]), a = Number(r[2]); if(String(s) !== r[1] || String(a) !== r[2]) throw new Error(tr.key + ": 章・節の番号の形が違う");
    (m[s] = m[s] || []).push(r); if(m[s].length !== a) throw new Error(tr.key + ": 節の番号がとんでいる: " + s + ":" + a);
    if(!r[3].length) throw new Error(tr.key + ": 訳が、からの節がある: " + s + ":" + a);
  });
  if(Object.keys(m).length !== 114) throw new Error(tr.key + ": 章の数が違う");
  return { text:text, rows:rows, info:head[0], bySurah:m, sha:sha };
}
function pad(n){ return ("00" + n).slice(-3); }
function fileText(tr, info, s, list){
  var note = info.split("\r\n").join("\n");   // ファイルのはじめの知らせ（訳の中身では、ない）。行の終わりだけ、この .js の書き方（LF）に合わせる
  if(note.indexOf("*/") >= 0) throw new Error("知らせに */ がある");
  return "/*\n" + note + "\n\n" + TERMS.join("\n") + "\n*/\n"
    + "// MUSLIM SUPPORT JAPAN: 上の訳（" + tr.title + "。QuranEnc.com、版 " + tr.ver + "）の、第" + s + "章の訳（t）と脚注（f）を、そのまま並べたもの。tools/quran/tr-build.js が作る。手で直さない。\n"
    + '(function(w){var q=w.__QT=w.__QT||{};(q["' + tr.lang + '"]=q["' + tr.lang + '"]||{})[' + s + "]="
    + JSON.stringify({ v:tr.ver, t:list.map(function(r){ return r[3]; }), f:list.map(function(r){ return r[4]; }) }) + ";})(window);\n";
}
function build(){
  if(!fs.existsSync(OUT)) fs.mkdirSync(OUT);
  var total = 0;
  TR.forEach(function(tr){
    var d = read(tr), bytes = 0;
    if(writeCsv(d.rows) !== d.text) throw new Error(tr.key + ": 読んで、書き直したものが、もとのファイルと違う（読み方が正しくない）");
    for(var s = 1; s <= 114; s++){ var t = fileText(tr, d.info, s, d.bySurah[s]); fs.writeFileSync(path.join(OUT, tr.lang + "-" + pad(s) + ".js"), t); bytes += Buffer.byteLength(t); }
    total += 114; console.log(tr.lang + " " + tr.key + " v" + tr.ver + ": 114 files, " + bytes + " bytes");
  });
  console.log("wrote " + total + " files to /qtr");
}
module.exports = { TR:TR, TERMS:TERMS, DIR:DIR, OUT:OUT, parseCsv:parseCsv, writeCsv:writeCsv, read:read, pad:pad, fileText:fileText };
if(require.main === module) build();
