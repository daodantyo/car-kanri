// アーチ形の絵（/ico/n-<名前>.webp。18個）の試験。外へは、つながない。
//   node tools/icon-test.js
const path = require("path"), fs = require("fs");
const ROOT = path.join(__dirname, "..");
let pass = 0, bad = 0;
function ok(name, cond, more){ if(cond) pass++; else { bad++; console.log("NG", name, more === undefined ? "" : JSON.stringify(more).slice(0, 400)); } }
function eq(name, a, b){ ok(name, JSON.stringify(a) === JSON.stringify(b), { got:a, want:b }); }
const read = function(f){ return fs.readFileSync(path.join(ROOT, f), "utf8"); };
const html = read("index.html"), sw = read("sw.js");

// 18個の名前（ホームの9つ ＋ ほかの9つ）
const HOME = ["salah", "qibla", "mosque", "halal", "food", "card", "quran", "tasbih", "hcal"];
const MORE = ["jobs", "rent", "japan", "market", "schedule", "money", "car", "advisors", "talk"];
const ALL = HOME.concat(MORE);

// ---------- 1. 絵のファイル: ある・WebP・192×192・まわりが透明・重すぎない ----------
function webp(f){
  const b = fs.readFileSync(f); if(b.length < 30 || b.toString("latin1", 0, 4) !== "RIFF" || b.toString("latin1", 8, 12) !== "WEBP") return null;
  if(b.toString("latin1", 12, 16) !== "VP8X") return { size:b.length, ext:false };
  return { size:b.length, ext:true, alpha:!!(b[20] & 0x10), w:1 + b.readUIntLE(24, 3), h:1 + b.readUIntLE(27, 3) };
}
let total = 0;
ALL.forEach(function(k){
  const f = path.join(ROOT, "ico", "n-" + k + ".webp"), there = fs.existsSync(f); ok("file exists n-" + k, there);
  if(!there) return; const i = webp(f); total += i ? i.size : 0;
  ok("WebP 192x192 with transparency n-" + k, !!i && i.ext && i.alpha && i.w === 192 && i.h === 192, i);
  ok("not too heavy n-" + k, !!i && i.size > 4000 && i.size < 20000, i && i.size);
});
ok("all 18 together stay small", total > 0 && total < 260000, total);
eq("no other n-* picture in the folder", fs.readdirSync(path.join(ROOT, "ico")).filter(function(x){ return /^n-/.test(x); }).sort(), ALL.map(function(k){ return "n-" + k + ".webp"; }).sort());

// ---------- 2. index.html: 決まり（SUP_ICO）と、絵の出し方 ----------
const m = /var SUP_ICO = (\{[^}]*\}), SUP_ICO_VER = (\d+);/.exec(html); ok("SUP_ICO found", !!m);
const SUP = m ? new Function("return " + m[1])() : {}, VER = m ? +m[2] : 0;
eq("SUP_ICO has exactly the 18 names", Object.keys(SUP).sort(), ALL.slice().sort());
ok("version went up (the browser keeps /ico/ for 30 days)", VER >= 3, VER);
ok("pictures come from /ico/n-<name>.webp with the version", html.indexOf("'<img class=\"supimg\" src=\"/ico/n-'+k+'.webp?v='+SUP_ICO_VER+'\" alt=\"\" draggable=\"false\">'") > 0);
ok("the old frame and the old arch pictures are not used any more", !/pgIco\(|archIco\(|\.arch\b|\/ico\/arch\.svg|\/ico\/a-[a-z]+\.svg|\/ico\/m-'/.test(html));
// ホームの「すぐに使える」の6つと、「イスラム生活」の3つ
const q = /var QUICK = (\[\[.*?\]\]);/.exec(html), QUICK = q ? new Function("CARD_TAB", "return " + q[1])("jcard") : [];
eq("the six quick buttons", QUICK.map(function(x){ return x[0]; }), HOME.slice(0, 6));
ok("every quick button has a picture", QUICK.every(function(x){ return SUP[x[0]] === 1; }));
ok("quick buttons use the new pictures", html.indexOf('return qBtn(q[0], q[1], supIco(q[0]), ') > 0);
ok("Islamic-life row uses the new pictures", html.indexOf('[["quran","tabQuran"],["tasbih","tabTasbih"],["hcal","tabHcal"]].map(function(q){ return qBtn(q[0], q[0], lazyImg(supIco(q[0])), ') > 0);
const lc = /var LIV_CARDS = (\[\[.*?\]\]);/.exec(html), LIV = lc ? JSON.parse(lc[1]) : [];
ok("life-support cards have pictures", LIV.length === 4 && LIV.every(function(c){ return SUP[c[1]] === 1; }), LIV);
// マイページの一覧: 絵の名前は、18個のどれか（「life」だけは、線の絵）
const mg = /var ME_GROUPS = (\[[\s\S]*?\n\];)/.exec(html), ME = mg ? new Function("return " + mg[1].replace(/;$/, ""))() : [];
const meKeys = []; ME.forEach(function(g){ g[1].forEach(function(d){ meKeys.push(d[1]); }); });
ok("My Page items use known pictures", meKeys.length >= 15 && meKeys.every(function(k){ return k === "life" || SUP[k] === 1; }), meKeys.filter(function(k){ return k !== "life" && !SUP[k]; }));
ok("sizes: 62px (quick), 52px (small row)", html.indexOf(".qb .supimg { width:62px; height:62px; }") > 0 && html.indexOf(".qgrid.sm .qb .supimg { width:52px; height:52px; }") > 0);
// ページの上の小さい絵・キブラの針の絵は、前のまま（背景が透明の絵）
const pm = /var PAGE_ICO = (\{[^}]*\}), PAGE_ICO_VER = (\d+);/.exec(html), PAGE = pm ? new Function("return " + pm[1])() : {};
Object.keys(PAGE).forEach(function(k){ ok("page-head picture still there " + k, fs.existsSync(path.join(ROOT, "ico", k + ".webp"))); });
ok("the compass still uses the Kaaba picture", html.indexOf('<image href="/ico/qibla.webp?v=1"') > 0);

// ---------- 3. sw.js: 電波がなくても出るように、18個を、先に取っておく。書いてある絵は、ぜんぶ、ある ----------
const first = /var FIRST = (\[[\s\S]*?\]);/.exec(sw), FIRST = first ? new Function("return " + first[1])() : [];
ALL.forEach(function(k){ ok("kept for offline n-" + k, FIRST.indexOf("/ico/n-" + k + ".webp") >= 0); });
const gone = FIRST.filter(function(u){ return /^\/(ico|fonts|lib|geo)\//.test(u) && !fs.existsSync(path.join(ROOT, u)); });
eq("every picture in the offline list exists", gone, []);
ok("the offline list no longer asks for the old arch pictures", !FIRST.some(function(u){ return /\/ico\/(m-|a-|arch)/.test(u); }));
ok("sw keeps /ico/", (function(){ var K = new RegExp(/var KEEP = (\/.*\/);/.exec(sw)[1].slice(1, -1)); return K.test("/ico/n-salah.webp"); })());

// ---------- 4. 読みもの（/guide/）: 出てくる絵は、ぜんぶ、ある。一覧の絵は、新しい絵 ----------
let pages = 0, imgs = 0; const missing = [], oldOnes = [];
(function walk(d){ fs.readdirSync(d, { withFileTypes:true }).forEach(function(e){ const f = path.join(d, e.name);
  if(e.isDirectory()) return walk(f); if(!/\.html$/.test(e.name)) return; pages++;
  const t = fs.readFileSync(f, "utf8"), re = /<img src="(\/ico\/[^"?]+)/g; let x;
  while((x = re.exec(t))){ imgs++; if(!fs.existsSync(path.join(ROOT, x[1]))) missing.push(x[1]); if(/\/ico\/(m-|salah|qibla|mosque|hcal)/.test(x[1])) oldOnes.push(e.name + " " + x[1]); } }); })(path.join(ROOT, "guide"));
ok("guide pages were read", pages >= 20 && imgs >= 60, [pages, imgs]);
eq("every picture on the guide pages exists", missing, []);
eq("guide lists use the new pictures", oldOnes, []);
const t1 = read("tools/guide/text1.js") + read("tools/guide/text2.js"), icos = []; t1.replace(/ico:"([^"]*)"/g, function(a, b){ icos.push(b); return a; });
ok("guide source names the new pictures", icos.length === 9 && icos.every(function(k){ return k === "" || (/^n-/.test(k) && ALL.indexOf(k.slice(2)) >= 0); }), icos);

// ---------- 5. 道具 ----------
const cut = read("tools/icon-cut.py");
ok("the cutting tool never goes online", !/urllib|requests|http\.client|socket|subprocess|os\.system/.test(cut));
ok("/ico/ is cached for 30 days, so names or versions must change", /"source": "\/ico\/\(\.\*\)", "headers": \[\{ "key": "Cache-Control", "value": "public, max-age=2592000, immutable" \}\]/.test(read("vercel.json")));

console.log("icon: " + pass + " pass, " + bad + " fail");
process.exit(bad ? 1 : 0);
