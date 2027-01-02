// MUSLIM SUPPORT JAPAN — コーランの訳に、新しい版が出ていないかを見る道具（QuranEnc.com の決まり ⑤: 新しい版が出たら、入れかえる）
//   node tools/quran/tr-check.js        （インターネットが要る。QuranEnc.com の一覧を読むだけ。何も書きかえない）
//   node tools/quran/tr-check.js <ファイル>  （先に受け取った一覧のファイルで見る。例: curl -o list.json https://quranenc.com/api/v1/translations/list）
"use strict";
var B = require("./tr-build.js"), fs = require("fs"), file = process.argv[2];
(file ? Promise.resolve(JSON.parse(fs.readFileSync(file, "utf8")))
      : fetch("https://quranenc.com/api/v1/translations/list", { headers:{ "User-Agent":"translation-version-check" } }).then(function(r){ if(!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
).then(function(d){
  var m = {}, old = 0; (d.translations || []).forEach(function(x){ m[x.key] = x; });
  B.TR.forEach(function(t){
    var x = m[t.key];
    if(!x){ old++; console.log("!! " + t.key + ": QuranEnc.com の一覧に、ない（名前が変わった？）"); return; }
    if(x.version !== t.ver){ old++; console.log("!! " + t.key + ": いま " + t.ver + " → 新しい版 " + x.version + "  " + x.csv_url); }
    else console.log("ok " + t.key + " " + t.ver);
  });
  console.log(old ? old + " 個、入れかえが要る。手順は tools/quran/tr-build.js のはじめ。" : "全部、いちばん新しい版。");
  process.exit(old ? 2 : 0);
}).catch(function(e){ console.log("読めなかった: " + (e && e.message)); process.exit(1); });
