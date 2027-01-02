// MUSLIM SUPPORT JAPAN — コーランの朗読: EveryAyah（Quran Foundation）に、音声のファイルが、ぜんぶ あるかを、確かめる道具
//   node tools/quran/au-check.js                 … EveryAyah のフォルダの一覧（1人につき1回）を読んで、数える
//   node tools/quran/au-check.js <フォルダ>        … 先に保存した一覧のページ（<フォルダ>/<EveryAyah のフォルダ名>.html）で、数える
// 見るもの: quran/app.js の RCS の5人ぶん。どの人も、6,236 節（章3けた＋節3けた .mp3）が、ぜんぶ あること。
// 足りないファイルがあったら、その読み手は、使わない（RCS から外す）。音声そのものは、取りに行かない（一覧だけ）。
"use strict";
var fs = require("fs"), path = require("path");
var M = require("../../quran/app.js");
var N = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "..", "quran-surahs.json"), "utf8")).s.map(function(r){ return r[3]; });
function pad(n){ return ("00" + n).slice(-3); }
function want(){ var w = []; for(var s = 1; s <= 114; s++) for(var a = 1; a <= N[s - 1]; a++) w.push(pad(s) + pad(a) + ".mp3"); return w; }
// 一覧のページから、ファイルの名前（と、書いてあれば、大きさ）を読む
function names(html){
  var out = {}, re = /href="(?:[^"]*\/)?([0-9A-Za-z_]+\.mp3)"/g, m;
  while((m = re.exec(html))){ var rest = html.slice(m.index, m.index + 700), k = /data-order="(\d+)"/.exec(rest); out[m[1]] = k ? Number(k[1]) : 0; }
  return out;
}
function check(r, html){
  var have = names(html), w = want(), miss = w.filter(function(f){ return !(f in have); }), bytes = w.reduce(function(t, f){ return t + (have[f] || 0); }, 0);
  return { id:r.id, dir:r.dir, files:w.length - miss.length, missing:miss, mb:Math.round(bytes / 1e6), ok:miss.length === 0 };
}
async function main(){
  var dir = process.argv[2], bad = 0;
  for(var i = 0; i < M.RCS.length; i++){
    var r = M.RCS[i], html;
    try{
      if(dir) html = fs.readFileSync(path.join(dir, r.dir + ".html"), "utf8");
      else { var res = await fetch(M.AU_BASE + r.dir + "/", { headers:{ "user-agent":"MSJ-audio-check/1.0" } }); if(!res.ok) throw new Error("http " + res.status); html = await res.text(); }
    }catch(e){ bad++; console.log("NG  " + r.dir + ": 一覧を読めませんでした（" + (e && e.message) + "）"); continue; }
    var c = check(r, html);
    if(!c.ok) bad++;
    console.log((c.ok ? "OK  " : "NG  ") + r.dir + "（" + r.name + "）: " + c.files + " / 6236 節" + (c.mb ? "・全部で 約" + c.mb + " MB" : "") + (c.ok ? "" : "・足りない: " + c.missing.slice(0, 8).join(" ") + (c.missing.length > 8 ? " …" : "")));
  }
  console.log(bad ? bad + " 人ぶん、だめ" : "5人ぶん、ぜんぶ そろっています");
  process.exit(bad ? 1 : 0);
}
if(require.main === module) main(); else module.exports = { names:names, check:check, want:want };
