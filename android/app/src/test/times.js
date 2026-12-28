// サイト（index.html）の計算で、お祈りの時刻の「答え」を作る。アプリの計算（PrayerTimes.java）と比べるため。
//   node android/app/src/test/times.js > android/app/src/test/resources/times.txt
// サイトの計算を変えたら、作り直して、PrayerTimes.java も直す。1行 = 緯度|経度|時間帯の名前|時差|いま（ミリ秒）|最初の分|つぎとの差と番号…
const fs = require("fs"), path = require("path"), vm = require("vm");
const html = fs.readFileSync(path.join(__dirname, "../../../../index.html"), "utf8");
function cut(a, b) { const i = html.indexOf(a), j = html.indexOf(b, i); if (i < 0 || j < 0) throw new Error(a); return html.slice(i, j); }
const code = cut("const CITIES = [", "function cityLabel(") + cut("function pdg(x)", "function hm(h)") + cut("function adhanMin(h)", "\n") + "\n"
  + 'var ADHAN_PRAYERS = [["pFajr","fajr"],["pDhuhr","dhuhr"],["pAsr","asr"],["pMaghrib","maghrib"],["pIsha","isha"]], PUSH_DAYS = 3, prayerLoc = null;\n'
  + cut("function pushTimes(now){", "\nfunction pushTexts(") + "\n;({ CITIES, run: function(l, now){ prayerLoc = l; return pushTimes(now); } })";
const M = vm.runInNewContext(code, { Math, Date, Intl, Number, String, isNaN, isFinite });
const more = [[64.15, -21.94, "Atlantic/Reykjavik", 0], [69.65, 18.96, "Europe/Oslo", 1], [-33.87, 151.21, "Australia/Sydney", 10], [-36.85, 174.76, "Pacific/Auckland", 12], [27.72, 85.32, "Asia/Kathmandu", 5.75],
  [43.06, 141.35, "Asia/Tokyo", 9], [26.21, 127.68, "", 9], [41.31, 69.24, "Asia/Tashkent", 5], [35.69, 51.39, "Asia/Tehran", 3.5], [21.31, -157.86, "Pacific/Honolulu", -10]];
const places = M.CITIES.map(c => [c.lat, c.lng, c.z || "", c.tz]).concat(more);
const many = Number(process.argv[2]) || 14, out = [];
let seed = 7; const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
places.forEach(p => { for (let i = 0; i < many; i++) {
  const now = Math.floor(Date.UTC(2026, 11, 1) + (i + rnd()) * 3 * 365.25 * 86400000 / many), t = M.run({ lat: p[0], lng: p[1], z: p[2], tz: p[3], here: 1 }, new Date(now));
  out.push(p.join("|") + "|" + now + "|" + (t.length ? t[0][0] : 0) + "|" + t.map((x, j) => (j ? x[0] - t[j - 1][0] : 0) + ":" + x[1]).join(","));
} });
process.stdout.write(out.join("\n") + "\n");
