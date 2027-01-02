// くらしの読みもの（/guide/）を作る: node tools/guide/build.js
//   本文は text1.js・text2.js（日本語と英語）。できるもの: /guide/*.html（日本語）、/guide/en/*.html（英語）、/guide/guide.css、/sitemap.xml
//   原材料の言葉・車の言葉・お祈りの計算・キブラの計算は、アプリの中（/index.html・/car/）から読むので、アプリと同じ内容になる。
//   お祈りの表とラマダンの日にちは YEAR の年。年がかわったら、YEAR・DATE と、本文の「2027」を直して、作りなおす。
const fs = require("fs"), path = require("path");
const ROOT = path.join(__dirname, "../.."), OUT = path.join(ROOT, "guide"), SITE = "https://muslimsupportjapan.com";
const YEAR = 2027, DATE = "2026-12-27";
const src = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
const cut = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i + a.length); if(i < 0 || j < 0) throw new Error("見つかりません: " + a); return src.slice(i, j); };
const IG = JSON.parse(cut("IG_WORDS = ", "\n").slice(11).trim().replace(/;$/, ""));
const P = new Function("const PMETHODS = " + cut("PMETHODS = ", "\n").slice(11).trim().replace(/;$/, "") + ";\n" + cut("function pdg(x)", "function hm(h)") + cut("function hm(h)", "\n") + "\nconst " + src.match(/KAABA\s*=\s*\[[^\]]+\]/)[0] + ";\n" + cut("function qiblaBearing(", "function qbDeg") + "\nreturn { computePrayer, hm, qiblaBearing, qiblaKm };")();
const appJs = fs.readFileSync(path.join(ROOT, "car/app.js"), "utf8"), ci = appJs.indexOf("var CXW = [");
const CXW = new Function("return " + appJs.slice(ci + 10, appJs.indexOf("\n];", ci) + 2))();
const carDef = l => { const w = {}; new Function("window", fs.readFileSync(path.join(ROOT, "car/l-" + l + ".js"), "utf8"))(w); return w.__CARL[l].w; };
const CAR = [carDef("ja"), carDef("en")];

const cities = [["札幌","Sapporo",43.06,141.35],["仙台","Sendai",38.27,140.87],["東京","Tokyo",35.68,139.65],["名古屋","Nagoya",35.18,136.90],["大阪","Osaka",34.69,135.50],["広島","Hiroshima",34.39,132.46],["福岡","Fukuoka",33.59,130.40],["那覇","Naha",26.21,127.68]].map(c => ({ ja:c[0], en:c[1], lat:c[2], lng:c[3] }));
const city = n => cities.find(c => c.ja === n);
// 計算の方式は、アプリのはじめの設定と同じ（MWL・アスルはふつう・直しなし）。アプリの computePrayer は、設定（5つ目）を、じかに受け取れる
const PS = { m:"mwl", asr:1, adj:{}, q:0 };
const at = (c, y, m, d) => P.computePrayer(c.lat, c.lng, 9, new Date(y, m - 1, d), PS);
const MON = ["January","February","March","April","May","June","July","August","September","October","November","December"], WJ = "日月火水木金土", WE = ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
// イスラム暦（アプリと同じ、ウンム・アル＝クラー暦）
const HK = { "9/1":"ramadan", "10/1":"fitr", "12/9":"arafah", "12/10":"adha", "1/1":"newyear", "1/10":"ashura" }, HD = {};
{ const f = new Intl.DateTimeFormat("en-u-ca-islamic-umalqura-nu-latn", { timeZone:"UTC", year:"numeric", month:"numeric", day:"numeric" });
  if(f.resolvedOptions().calendar !== "islamic-umalqura") throw new Error("イスラム暦を計算できません");
  for(let t = Date.UTC(YEAR, 0, 1); t < Date.UTC(YEAR + 1, 0, 1); t += 864e5){ const o = {}; f.formatToParts(t).forEach(x => o[x.type] = x.value); const k = HK[o.month + "/" + o.day]; if(k && !HD[k]) HD[k] = new Date(t); } }
const HN = { ramadan:["ラマダン（断食月）の始まり","First day of Ramadan"], fitr:["イード・アル＝フィトル（断食明けのお祭り）","Eid al-Fitr"], arafah:["アラファの日","Day of Arafah"], adha:["イード・アル＝アドハー（犠牲祭）","Eid al-Adha"], newyear:["イスラム新年","Islamic New Year"], ashura:["アーシューラー","Ashura"] };
const dayText = (d, en) => en ? WE[d.getUTCDay()] + ", " + d.getUTCDate() + " " + MON[d.getUTCMonth()] : (d.getUTCMonth() + 1) + "月" + d.getUTCDate() + "日（" + WJ[d.getUTCDay()] + "）";
const DIR = [["北","N"],["北東","NE"],["東","E"],["南東","SE"],["南","S"],["南西","SW"],["西","W"],["北西","NW"]];

const table = (head, rows, jaFirst, cls) => '<div class="tw"><table' + (cls || (head.length === 3 ? ' class="t3"' : "")) + "><thead><tr>" + head.map(h => "<th>" + h + "</th>").join("") + "</tr></thead><tbody>" + rows.map(r => "<tr>" + r.map((c, i) => "<td" + (jaFirst && !i ? ' lang="ja"' : "") + ">" + c + "</td>").join("") + "</tr>").join("") + "</tbody></table></div>";
const D = L => ({   // L: 0 = 日本語、1 = 英語
  table, cities, carN: CXW.length,
  words: c => table(L ? ["Word on the label","Meaning"] : ["袋の言葉（読み方）","意味"], IG.filter(w => w.c === c).map(w => [w.j + "<small>" + w.r + "</small>", L ? w.m.en : w.m.ja]), L),
  pray: c => table(L ? ["","Fajr","Sunrise","Dhuhr","Asr","Maghrib","Isha"] : ["月","ファジュル","日の出","ズフル","アスル","マグリブ","イシャー"], MON.map((m, i) => { const T = at(c, YEAR, i + 1, 15); return [L ? m.slice(0, 3) : (i + 1) + "月"].concat(["fajr","sunrise","dhuhr","asr","maghrib","isha"].map(k => P.hm(T[k]))); }), 0, ' class="num"'),
  pt: (n, m, k) => P.hm(at(city(n), YEAR, m, 15)[k]),
  diff: (a, b) => Math.round((at(city(a), YEAR, 1, 15).dhuhr - at(city(b), YEAR, 1, 15).dhuhr) * 60),
  qb: n => P.qiblaBearing(city(n).lat, city(n).lng),
  qibla: () => table(L ? ["City","Angle","Distance"] : ["都市","角度","メッカまで"], cities.map(c => [L ? c.en : c.ja, L ? Math.round(P.qiblaBearing(c.lat, c.lng)) + "°" : "約" + Math.round(P.qiblaBearing(c.lat, c.lng)) + "度", (L ? "about " : "約") + (Math.round(P.qiblaKm(c.lat, c.lng) / 10) * 10).toLocaleString("en-US") + (L ? " km" : "km")])),
  day: (k, en) => dayText(HD[k], en),
  hijri: en => table(en ? ["Occasion","Expected date (" + YEAR + ")"] : ["大事な日",YEAR + "年の見込み"], Object.keys(HD).sort((a, b) => HD[a] - HD[b]).map(k => [HN[k][en ? 1 : 0], dayText(HD[k], en)])),
  fast: en => { const c = city("東京"), a = HD.ramadan, z = new Date(HD.fitr - 864e5), row = d => { const T = at(c, d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate()), n = Math.round((T.maghrib - T.fajr) * 60); return [dayText(d, en), P.hm(T.fajr), P.hm(T.maghrib), en ? Math.floor(n / 60) + " h " + n % 60 + " min" : Math.floor(n / 60) + "時間" + n % 60 + "分"]; }; return table(en ? ["Day","Start","End","Length"] : ["日にち","始まり","終わり","長さ"], [row(a), row(z)], 0, ' class="fast"'); },
  car: ids => table(L ? ["Word","Meaning"] : ["言葉（読み方）","意味"], ids.map(id => { const w = CXW.find(x => x[0] === id); if(!w || !CAR[L][id]) throw new Error("車の言葉がありません: " + id); return [w[2] + "<small>" + (L ? w[4] : w[3]) + "</small>", CAR[L][id]]; }), L),
});

const REF = {
  caaAllergy:["https://www.caa.go.jp/policies/policy/food_labeling/food_sanitation/allergy/assets/food_labeling_cms204_260401_02.pdf","消費者庁「加工食品の食物アレルギー表示ハンドブック」","Consumer Affairs Agency: handbook on allergy labelling (Japanese, PDF)"],
  caaAdditive:["https://www.caa.go.jp/policies/policy/food_labeling/food_sanitation/food_additive/assets/food_labeling_cms204_210408_01.pdf","消費者庁「食品添加物表示」","Consumer Affairs Agency: labelling of food additives (Japanese, PDF)"],
  mlitRoom:["https://www.mlit.go.jp/common/001317843.pdf","国土交通省「部屋探しのガイドブック」","MLIT: Apartment Search Guidebook (Japanese, PDF)"],
  mojRights:["https://www.moj.go.jp/JINKEN/jinken21","法務省「外国人のための人権相談」","Ministry of Justice: human rights counselling for foreigners"],
  isaAddress:["https://www.moj.go.jp/isa/applications/procedures/nyuukokukanri10_00023.html","出入国在留管理庁「住居地の変更届出」","Immigration Services Agency: reporting a change of address"],
  mlitTransfer:["https://www.jidoushatouroku-portal.mlit.go.jp/jidousha/kensatoroku/transfer/document/index.html","国土交通省「車を売買等により名義変更するために必要な書類」","MLIT: papers for transfer of ownership (Japanese)"],
  mlitShaken:["https://www.jidoushatouroku-portal.mlit.go.jp/jidousha/kensatoroku/about/inspect/validity-period/index.html","国土交通省「自動車検査証の有効期間」","MLIT: validity period of vehicle inspection (Japanese)"],
  mlitJibai:["https://wwwtb.mlit.go.jp/hokkaido/sapporo/hoken/index.htm","札幌運輸支局「自動車損害賠償責任保険証明書（自賠責）」","Sapporo Transport Branch: compulsory insurance (Japanese)"],
  mhlwOver:["https://www.check-roudou.mhlw.go.jp/study/roudousya_jikangai.html","厚生労働省「時間外・休日労働と割増賃金」","MHLW: overtime, holiday work and extra pay (Japanese)"],
  mhlwBreak:["https://www.mhlw.go.jp/bunya/roudoukijun/faq_kijyunhou_13.html","厚生労働省「休憩時間は法律で決まっていますか」","MHLW: rules on breaks (Japanese)"],
  mhlwMin:["https://www.mhlw.go.jp/stf/seisakunitsuite/bunya/koyou_roudou/roudoukijun/chingin/newpage_43880.html","厚生労働省「最低賃金制度とは」","MHLW: the minimum wage system (Japanese)"],
  taxChiba:["https://www.pref.chiba.lg.jp/zeimu/faq/170.html","千葉県「自動車を譲渡したのに、納税通知書が届くのはなぜですか」","Chiba Prefecture: why a car tax bill arrives after you sold the car (Japanese)"],
  police:["https://www.keishicho.metro.tokyo.lg.jp/tetsuzuki/kotsu/hokan/syako_tetsuzuki/jidousha_syomei.html","警視庁「保管場所証明申請手続」","Tokyo Metropolitan Police: applying for a parking certificate (Japanese)"],
  mhlwLeave:["https://www.check-roudou.mhlw.go.jp/qa/roudousya/yukyu/q1.html","厚生労働省「年次有給休暇をとる条件は？」","MHLW: conditions for annual paid leave (Japanese)"],
  mhlwTel:["https://www.check-roudou.mhlw.go.jp/soudan/foreigner_eng.html","厚生労働省「外国語の相談窓口・電話番号」（英語）","MHLW: counselling services and hotlines in foreign languages"],
  mhlwGuide:["https://www.mhlw.go.jp/content/001261965.pdf","厚生労働省「外国人を雇う事業主が守るルール」","MHLW: rules for employers of foreign workers (Japanese, PDF)"],
  isaPermit:["https://www.moj.go.jp/isa/applications/procedures/nyuukokukanri07_00003.html","出入国在留管理庁「留学生の資格外活動許可」","Immigration Services Agency: work permission for students (Japanese)"],
};
const UI = [
  { lang:"ja", dir:"/guide/", site:"くらしの読みもの", app:"アプリを開く", other:"English", ref:"参考にしたページ", more:"ほかの読みもの", by:YEAR && DATE.replace(/^(\d+)-0?(\d+)-0?(\d+)$/, "$1年$2月$3日") + " ／ 合同会社SHEER", about:"このサイトについて", priv:"プライバシー", terms:"利用規約",
    h:"日本でくらすムスリムのための、くらしの読みもの", desc:"食べもの・お祈り・部屋・車・仕事。日本でくらすムスリムがよく困ることを、やさしい日本語と英語でまとめた、無料の読みものです。", lead:"食べもの・お祈り・部屋・車・仕事。日本のくらしで、よく困ることを、やさしい言葉でまとめました。だれでも、無料で読めます。" },
  { lang:"en", dir:"/guide/en/", site:"Guides", app:"Open the app", other:"日本語", ref:"References", more:"More guides", by:DATE.replace(/^(\d+)-(\d+)-0?(\d+)$/, (_, y, m, d) => d + " " + MON[m - 1] + " " + y) + " / SHEER LLC", about:"About", priv:"Privacy", terms:"Terms",
    h:"Guides to daily life in Japan for Muslims", desc:"Free guides in English and easy Japanese for Muslims living in Japan: food labels, prayer times, qibla, Ramadan, renting, cars and work.", lead:"Food, prayer, housing, cars and work: practical answers to things that are often difficult in Japan. Free for everyone." },
];
const ALL = require("./text1.js").concat(require("./text2.js")), ART = ALL.filter(a => a.slug !== "about");
const esc = s => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
const url = (L, slug) => UI[L].dir + (slug ? slug + ".html" : "");
const item = (a, L) => '<a href="' + url(L, a.slug) + '"><img src="/ico/' + a.ico + '.webp" alt="" width="52" height="52" loading="lazy"><span><b>' + a.s[L] + "</b><small>" + a.k[L] + "</small></span></a>";
function page(L, slug, title, desc, h1, crumb, body){
  const u = UI[L];
  return `<!DOCTYPE html>
<html lang="${u.lang}">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title} | MUSLIM SUPPORT JAPAN</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${SITE}${url(L, slug)}">
<link rel="alternate" hreflang="ja" href="${SITE}${url(0, slug)}">
<link rel="alternate" hreflang="en" href="${SITE}${url(1, slug)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:image" content="${SITE}/icon-512.png">
<meta property="og:type" content="${slug && slug !== "about" ? "article" : "website"}">
<meta name="theme-color" content="#0b4d33">
<link rel="icon" href="/icon-192.png">
<link rel="stylesheet" href="/guide/guide.css">
</head>
<body>
<header><div class="in"><a href="/"><img src="/ico/app-120.webp?v=1" alt="MUSLIM SUPPORT JAPAN" width="40" height="40"></a><a class="nm" href="${u.dir}">MUSLIM SUPPORT JAPAN</a><a class="app" href="/">${u.app}</a></div></header>
<main>
<div class="top"><span>${slug ? `<a href="${u.dir}">${u.site}</a> › ${crumb}` : u.site}</span><a class="lg" lang="${UI[1 - L].lang}" hreflang="${UI[1 - L].lang}" href="${url(1 - L, slug)}">${u.other}</a></div>
<h1>${h1}</h1>
${body.trim()}
</main>
<footer><a href="${u.dir}">${u.site}</a><a href="${url(L, "about")}">${u.about}</a><a href="/privacy.html#${u.lang}">${u.priv}</a><a href="/terms.html#${u.lang}">${u.terms}</a><br>© SHEER LLC（<span lang="ja">合同会社SHEER</span>）</footer>
</body>
</html>
`;
}
fs.mkdirSync(path.join(OUT, "en"), { recursive:true });
const put = (L, slug, html) => fs.writeFileSync(path.join(ROOT, url(L, slug || "index")), html);
[0, 1].forEach(L => {
  const u = UI[L];
  put(L, "", page(L, "", u.h, u.desc, u.h, "", "<p>" + u.lead + '</p>\n<div class="list">' + ART.map(a => item(a, L)).join("\n") + "</div>"));
  ALL.forEach(a => {
    const i = ART.indexOf(a);
    let b = '<div class="d">' + u.by + "</div>\n" + a.b(D(L))[L].trim();
    if(a.src.length) b += '\n<h2>' + u.ref + '</h2><ul class="ref">' + a.src.map(k => '<li><a href="' + REF[k][0] + '" target="_blank" rel="noopener">' + REF[k][1 + L] + "</a></li>").join("") + "</ul>";
    if(i >= 0) b += "\n<h2>" + u.more + '</h2><div class="list">' + [1, 2, 3].map(n => item(ART[(i + n) % ART.length], L)).join("\n") + "</div>";
    put(L, a.slug, page(L, a.slug, a.t[L], a.d[L], a.t[L], a.c[L], b));
  });
});
fs.copyFileSync(path.join(__dirname, "guide.css"), path.join(OUT, "guide.css"));
const urls = ["/"].concat([].concat(...[0, 1].map(L => [url(L, "")].concat(ALL.map(a => url(L, a.slug))))), ["/privacy.html", "/terms.html"]);
fs.writeFileSync(path.join(ROOT, "sitemap.xml"), '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + urls.map(x => "<url><loc>" + SITE + x + "</loc></url>").join("\n") + "\n</urlset>\n");
console.log("できました: " + urls.length + "ページ");
