// ドゥアーのページの試験（node tools/dua-test.js）
//   ① のせる節の一覧が、正しい形か  ② /dua/ のファイルの本文・訳・脚注が、もとのファイルと、1文字ずつ同じか
//   ③ /dua/ のファイルが、道具（tools/dua/build.js）が作るものと同じか  ④ 言葉（10の言葉）・つなぎ（index.html・sw.js・vercel.json）
"use strict";
var fs = require("fs"), path = require("path"), vm = require("vm");
var R = path.join(__dirname, ".."), A = require("./quran/build.js"), B = require("./quran/tr-build.js"), D = require("./dua/build.js"), M = require("../quran/app.js");
var pass = 0, bad = 0;
function ok(name, c, more){ if(c) pass++; else { bad++; console.log("NG " + name + (more === undefined ? "" : " " + JSON.stringify(more).slice(0, 300))); } }
function runFile(f){ var w = {}; vm.runInNewContext(fs.readFileSync(f, "utf8"), { window:w }); return w; }

// ① 一覧
var src = A.read(), ar = A.bySurah(src.rows), keys = M.duaKeys(), topics = M.DUAS.map(function(g){ return g.k; }), items = [];
M.DUAS.forEach(function(g){ g.v.forEach(function(x){ items.push(x); }); });
ok("9 topics, each with a different name", topics.length === 9 && topics.filter(function(k, i){ return topics.indexOf(k) === i; }).length === 9, topics);
ok("42 items, none listed twice", items.length === 42 && items.filter(function(x, i){ return items.indexOf(x) === i; }).length === 42, items.length);
ok("every item is a valid reference", items.every(function(x){ return !!M.duaRef(x); }));
ok("every referenced verse exists in the Qur'an text", items.every(function(x){ var r = M.duaRef(x); return r && ar[r.s] && r.b <= ar[r.s].length; }));
ok("71 verses, no verse shown twice", keys.length === 71 && items.reduce(function(n, x){ var r = M.duaRef(x); return n + r.b - r.a + 1; }, 0) === 71, keys.length);
ok("bad references are refused", ["", "0:1", "115:1", "2:0", "2:287", "2:5-5", "2:9-3", "2", "2:1-", "a:b", "2:1-2-3", " 2:1", "02:1"].every(function(x){ return M.duaRef(x) === null; }));
ok("item ids are unique (used as element ids)", items.map(function(x){ return M.duaRef(x).id; }).filter(function(x, i, a){ return a.indexOf(x) === i; }).length === 42);
// 朗読の順番
ok("recitation order: basmala first only for verse 1 of 113 and 114 (not for 1:1)", JSON.stringify(M.duaQueue(M.duaRef("113:1-5"))) === "[[113,0],[113,1],[113,2],[113,3],[113,4],[113,5]]" && JSON.stringify(M.duaQueue(M.duaRef("1:1-7"))[0]) === "[1,1]" && M.duaQueue(M.duaRef("1:1-7")).length === 7 && JSON.stringify(M.duaQueue(M.duaRef("3:191-194"))) === "[[3,191],[3,192],[3,193],[3,194]]");
ok("every step of every item has an audio address for all 5 reciters", items.every(function(x){ return M.duaQueue(M.duaRef(x)).every(function(q){ return M.RCS.every(function(rc){ return /^https:\/\/everyayah\.com\/data\/[\w\-]+\/\d{6}\.mp3$/.test(M.auUrl(rc.id, q[0], q[1], ar[q[0]].length)); }); }); }));

// ② 本文: もとの行と、1文字ずつ同じ
var q = runFile(path.join(D.OUT, "q.js")).__DQ;
ok("q.js: same keys, in the same order", q && Object.keys(q).join() === keys.join());
var diff = keys.filter(function(k){ var x = k.split(":"); return q[k] !== ar[+x[0]][+x[1] - 1][2]; });
ok("q.js: all 71 verses are identical to the Tanzil source, character by character", diff.length === 0, diff);
ok("q.js: passes the app's own check; a broken copy does not", M.duaGood(q) && !M.duaGood({}) && !M.duaGood(null) && (function(){ var c = JSON.parse(JSON.stringify(q)); delete c["2:201"]; return !M.duaGood(c); })() && (function(){ var c = JSON.parse(JSON.stringify(q)); c["2:201"] = ""; return !M.duaGood(c); })());
var qtxt = fs.readFileSync(path.join(D.OUT, "q.js"), "utf8");
ok("q.js: keeps the Tanzil copyright block", src.head.every(function(l){ return qtxt.indexOf(l) >= 0; }) && qtxt.indexOf("PLEASE DO NOT REMOVE OR CHANGE THIS COPYRIGHT BLOCK") >= 0);
// 章のはじめの節: 「ビスミッラー」と残りに分けても、つなげば、もとの文
["113:1", "114:1"].forEach(function(k){ var sp = M.split(+k.split(":")[0], q[k]); ok("verse " + k + ": basmala + rest joins back to the source text", sp && sp[0] + " " + sp[1] === q[k]); });
ok("1:1 is not split (the basmala is the verse itself)", M.split(1, q["1:1"]) === null);

// ② 訳と脚注: もとの CSV と、1文字ずつ同じ
var totalNotes = 0;
B.TR.forEach(function(tr){
  var d = B.read(tr), f = path.join(D.OUT, "t-" + tr.lang + ".js"), w = runFile(f).__DT, x = w && w[tr.lang], app = M.trFind(tr.lang);
  ok(tr.lang + ": file has this translation only, with its version", w && Object.keys(w).join() === tr.lang && x && x.v === tr.ver && app && app.ver === tr.ver);
  ok(tr.lang + ": same keys, in the same order", x && Object.keys(x.t).join() === keys.join() && Object.keys(x.f).join() === keys.join());
  var dt = keys.filter(function(k){ var y = k.split(":"), r = d.bySurah[+y[0]][+y[1] - 1]; return x.t[k] !== r[3] || x.f[k] !== r[4]; });
  ok(tr.lang + ": all 71 translations and footnotes are identical to the QuranEnc file", dt.length === 0, dt);
  ok(tr.lang + ": passes the app's own check; wrong version or a missing verse does not", M.duaTGood(x, app) && !M.duaTGood(x, { ver:"0" }) && (function(){ var c = JSON.parse(JSON.stringify(x)); delete c.t["3:8"]; return !M.duaTGood(c, app); })());
  var txt = fs.readFileSync(f, "utf8");
  ok(tr.lang + ": keeps QuranEnc's notice and terms", txt.indexOf("Translation ID: " + tr.key) >= 0 && txt.indexOf("https://quranenc.com") >= 0 && B.TERMS.every(function(l){ return txt.indexOf(l) >= 0; }));
  totalNotes += keys.filter(function(k){ return x.f[k]; }).length;
});
ok("8 translations (the same ones as the reader)", B.TR.length === 8 && B.TR.map(function(t){ return t.lang; }).join() === M.TRS.map(function(t){ return t.lang; }).join());

// ③ ファイルが、道具が作るものと同じ（手で直していない・作り直し忘れがない）
var want = D.files(), have = fs.readdirSync(D.OUT).sort();
ok("the /dua folder holds exactly the 9 built files", have.join() === want.map(function(x){ return x[0]; }).sort().join(), have);
ok("every /dua file is byte-for-byte what the build tool makes", want.every(function(x){ return fs.readFileSync(path.join(D.OUT, x[0]), "utf8") === x[1]; }));

// ④ 言葉
var need = ["duaLead", "duaNote", "duaHint", "duaOpen", "duaNav", "duaLink"].concat(topics.map(function(k){ return "duaT_" + k; }));
Object.keys(M.QRL).forEach(function(l){
  var o = M.QRL[l];
  ok(l + ": has every dua word, none empty", need.every(function(k){ return typeof o[k] === "string" && o[k].trim().length > 0; }), need.filter(function(k){ return !o[k]; }));
  ok(l + ": the hint shows the ▶ mark", o.duaHint.indexOf("▶") >= 0);
});
ok("10 languages with the same keys", Object.keys(M.QRL).length === 10 && Object.keys(M.QRL).every(function(l){ return Object.keys(M.QRL[l]).join() === Object.keys(M.QRL.ja).join(); }));
ok("topic names differ from each other in every language", Object.keys(M.QRL).every(function(l){ var a = topics.map(function(k){ return M.QRL[l]["duaT_" + k]; }); return a.filter(function(x, i){ return a.indexOf(x) === i; }).length === 9; }));

// ④ つなぎ
var html = fs.readFileSync(path.join(R, "index.html"), "utf8"), app = fs.readFileSync(path.join(R, "quran", "app.js"), "utf8"), sw = fs.readFileSync(path.join(R, "sw.js"), "utf8"), vj = JSON.parse(fs.readFileSync(path.join(R, "vercel.json"), "utf8"));
var m = /^var QURL = (\{.*\});$/m.exec(html), QU = m ? JSON.parse(m[1]) : {};
ok("index.html: the page name exists in 10 languages", Object.keys(QU).length === 10 && Object.keys(QU).every(function(l){ return typeof QU[l].dua === "string" && QU[l].dua.length > 0; }));
ok("index.html: page is registered (menu, bottom bar group, render, loader)", html.indexOf('["dua","tabDua"]') >= 0 && html.indexOf('dua:"pray"') >= 0 && html.indexOf('ui.tab==="dua"){\n    html += duaHtml();') >= 0 && html.indexOf('t2==="quran" || t2==="dua"') >= 0 && html.indexOf('if(ui.tab==="dua"){ render(); return; }') >= 0);
var ver = /var QRX_VER = (\d+)/.exec(html);
ok("index.html: reader version was raised for this change", ver && Number(ver[1]) >= 4, ver && ver[1]);
ok("index.html: the dua page is open to guests (not in the locked list)", !/GUEST_LOCKED\s*=\s*\{[^}]*\bdua\b/.test(html));
ok("app.js: leaving the page or the adhan stops the dua audio", /root\.qrStop = function\(\)\{\n  dpStop\(\);/.test(app) && /root\.qrPause = function\(\)\{ dpStop\(\);/.test(app));
ok("app.js: audio only from everyayah.com, nothing fetched before a press", app.indexOf("new Audio()") >= 0 && (app.match(/https?:\/\/[a-z0-9.\-]+/g) || []).filter(function(u){ return !/^https:\/\/(everyayah\.com|tanzil\.net|quranenc\.com|quran\.com|api-docs\.quran\.foundation)$/.test(u); }).length === 0, (app.match(/https?:\/\/[a-z0-9.\-]+/g) || []).filter(function(u, i, a){ return a.indexOf(u) === i; }));
ok("sw.js: /dua files are kept for offline use", (function(){ var K = new RegExp(/var KEEP = (\/.*\/);/.exec(sw)[1].slice(1, -1)); return K.test("/dua/t-ja.js") && K.test("/dua/q.js") && !K.test("/dua/x/y.js"); })());   // 並びの文字では、見ない（あとから、ほかのフォルダーが足されるため）
ok("vercel.json: /dua files have a long cache header", (vj.headers || []).some(function(h){ return h.source === "/dua/(.*)" && /immutable/.test(h.headers[0].value); }));
var pv = fs.readFileSync(path.join(R, "privacy.html"), "utf8");
ok("privacy.html: mentions the Duas page in English, Japanese and Arabic", pv.indexOf("Duas page:") >= 0 && pv.indexOf("ドゥアーのページ：") >= 0 && pv.indexOf("صفحة الأدعية") >= 0);

console.log("dua page: " + pass + " pass" + (bad ? ", " + bad + " FAIL" : "") + " (71 verses, 8 translations, " + totalNotes + " footnotes)");
process.exit(bad ? 1 : 0);
