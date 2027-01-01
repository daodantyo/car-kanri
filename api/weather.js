// 天気をまとめて返す入口（Vercel の関数）。アプリの上の帯（日付と天気）が使う。
//
// - 配信元: MET Norway（ノルウェー気象研究所）の Locationforecast 2.0。
//   データは、出典を書けば、商用でも使える（CC BY 4.0 / NLOD）。出典は、アプリの下に出している。
// - 利用者の場所は、受け取らない。一覧の都市ぜんぶの分を、まとめて返す
//   （どの都市を出すかは、アプリの中で決める。だから、場所は、どこにも送られない）。
// - MET Norway の決まり: (1) 名乗り（User-Agent）が要る。(2) 北欧のほかは、3時間は取り直さない。
//   → 答えを、Vercel の CDN と、この関数の中で、3時間おぼえる。
// - 「?jp」は、日本の47の都道府県庁のある都市の分（2027-01-02）。これも、いつも47の都市ぜんぶを返すので、利用者の場所は分からない。
//   1日ずつの天気（w）は、日本の日付で、ここでまとめる（送る量を、小さくするため）。
// - ほかの「?…」の付いたアドレスは、断る（おぼえた答えを避けて、何度も取りに行かせないため）。

// index.html の CITIES と同じ場所（緯度・経度）。都市を足したら、ここにも足す。
const CITIES = [
  [35.68, 139.65], [34.69, 135.50], [35.18, 136.90], [33.59, 130.40],
  [-6.21, 106.85], [3.14, 101.69], [1.35, 103.82], [25.20, 55.27],
  [24.71, 46.68], [21.42, 39.83], [41.01, 28.98], [30.04, 31.24],
  [24.86, 67.00], [23.81, 90.41], [28.61, 77.21], [51.51, -0.13],
  [48.86, 2.35], [40.71, -74.01],
];

// 都道府県の番号（01 北海道 〜 47 沖縄県）の順。index.html の JP_CAPS と、同じ場所・同じ順番
const JP = [
  [43.06, 141.35], [40.82, 140.74], [39.70, 141.15], [38.27, 140.87], [39.72, 140.10], [38.24, 140.36], [37.75, 140.47], [36.34, 140.45],
  [36.57, 139.88], [36.39, 139.06], [35.86, 139.65], [35.61, 140.12], [35.68, 139.65], [35.45, 139.64], [37.90, 139.02], [36.70, 137.21],
  [36.59, 136.63], [36.07, 136.22], [35.66, 138.57], [36.65, 138.18], [35.39, 136.72], [34.98, 138.38], [35.18, 136.90], [34.73, 136.51],
  [35.00, 135.87], [35.02, 135.76], [34.69, 135.50], [34.69, 135.18], [34.69, 135.83], [34.23, 135.17], [35.50, 134.24], [35.47, 133.05],
  [34.66, 133.93], [34.40, 132.46], [34.19, 131.47], [34.07, 134.56], [34.34, 134.04], [33.84, 132.77], [33.56, 133.53], [33.59, 130.40],
  [33.25, 130.30], [32.74, 129.87], [32.79, 130.74], [33.24, 131.61], [31.91, 131.42], [31.56, 130.56], [26.21, 127.68],
];

const UA = "CarManager/1.0 https://play.google.com/store/apps/details?id=com.sheerjp.carmanager";
const KEEP_SEC = 3 * 60 * 60;   // 3時間
const HOURS = 30;               // 1都市につき、先の30時間ぶん（1時間ごと）。いまの天気に使う（h）
const POINTS = 100;             // 1週間の天気に使う点（d）。先の約9日ぶん（はじめは1時間ごと、あとは6時間ごと）
const memo = { world: null, jp: null };   // それぞれ { at, body }

async function one(lat, lon) {
  const ctl = new AbortController();
  const timer = setTimeout(function () { ctl.abort(); }, 6000);
  try {
    const r = await fetch(
      "https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=" + lat + "&lon=" + lon,
      { headers: { "User-Agent": UA, "Accept": "application/json" }, signal: ctl.signal }
    );
    if (!r.ok) return null;
    const j = await r.json();
    const ts = j && j.properties && j.properties.timeseries;
    if (!Array.isArray(ts)) return null;
    const h = [], pts = [];
    for (const e of ts) {
      const d = e && e.data;
      const t = Date.parse(e && e.time);
      const temp = d && d.instant && d.instant.details && d.instant.details.air_temperature;
      if (!isFinite(t) || typeof temp !== "number") continue;
      const tt = Math.round(t / 1000), tp = Math.round(temp * 10) / 10;
      // h: いまの天気（前と同じ形）。次の1時間の天気がある点だけ、先の30時間ぶん
      const code = d.next_1_hours && d.next_1_hours.summary && d.next_1_hours.summary.symbol_code;
      if (typeof code === "string" && h.length < HOURS) h.push([tt, tp, code.slice(0, 40)]);
      // d: 1週間の天気。気温と、次の12時間（なければ6時間）の天気。あわせて、風（m/s）・湿度（%）と、
      // この点が受け持つ時間の雨の量（mm）。1時間ごとの点は1時間ぶん、6時間ごとの点は6時間ぶん。
      const c12 = (d.next_12_hours && d.next_12_hours.summary && d.next_12_hours.summary.symbol_code)
        || (d.next_6_hours && d.next_6_hours.summary && d.next_6_hours.summary.symbol_code) || "";
      const inst = (d.instant && d.instant.details) || {};
      const wind = typeof inst.wind_speed === "number" ? Math.round(inst.wind_speed * 10) / 10 : null;
      const hum = typeof inst.relative_humidity === "number" ? Math.round(inst.relative_humidity) : null;
      const p1 = d.next_1_hours && d.next_1_hours.details, p6 = d.next_6_hours && d.next_6_hours.details;
      const rainRaw = (p1 && typeof p1.precipitation_amount === "number") ? p1.precipitation_amount
        : ((p6 && typeof p6.precipitation_amount === "number") ? p6.precipitation_amount : null);
      const rain = rainRaw === null ? null : Math.round(rainRaw * 10) / 10;
      if (pts.length < POINTS) pts.push([tt, tp, typeof c12 === "string" ? c12.slice(0, 40) : "", wind, hum, rain]);
    }
    return (h.length || pts.length) ? { lat: lat, lon: lon, h: h, d: pts } : null;
  } catch (_) {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function send(res, status, body, cache) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", cache);
  res.end(body);
}

// 日本の都市の、1日ずつの天気: [日付, 最高, 最低, 昼の天気, 風の平均, 湿度の平均, 雨の合計]。index.html の wxWeek と、同じまとめ方
function days(pts) {
  const by = {}, order = [];
  pts.forEach(function (e) {
    const loc = new Date((e[0] + 9 * 3600) * 1000), key = loc.toISOString().slice(0, 10), hr = loc.getUTCHours();
    let g = by[key];
    if (!g) { g = by[key] = { hi: -Infinity, lo: Infinity, c: "", sd: 99, w: [0, 0], m: [0, 0], r: [0, 0] }; order.push(key); }
    if (e[1] > g.hi) g.hi = e[1];
    if (e[1] < g.lo) g.lo = e[1];
    if (e[2] && Math.abs(hr - 9) < g.sd) { g.sd = Math.abs(hr - 9); g.c = e[2]; }
    [["w", 3], ["m", 4], ["r", 5]].forEach(function (x) { if (typeof e[x[1]] === "number") { g[x[0]][0] += e[x[1]]; g[x[0]][1]++; } });
  });
  const avg = function (a, d) { return a[1] ? Math.round(a[0] / a[1] * d) / d : null; };
  return order.slice(0, 8).map(function (k) { const g = by[k]; return [k, g.hi, g.lo, g.c, avg(g.w, 10), avg(g.m, 1), g.r[1] ? Math.round(g.r[0] * 10) / 10 : null]; });
}

module.exports = async function (req, res) {
  if (req.method !== "GET" && req.method !== "HEAD") {
    res.setHeader("Allow", "GET, HEAD");
    return send(res, 405, '{"error":"method"}', "no-store");
  }
  const q = String(req.url || "").split("?");
  const jp = q.length === 2 && (q[1] === "jp" || q[1] === "jp=");   // CDN が「jp=」と書きかえることがある
  if (q.length > 1 && !jp) {
    return send(res, 400, '{"error":"no_query"}', "no-store");
  }
  const now = Date.now();
  const name = jp ? "jp" : "world";
  let m = memo[name];
  if (!m || now - m.at > KEEP_SEC * 1000) {
    const cities = [], list = jp ? JP : CITIES, n = jp ? 8 : 5;
    // 5つ（日本は8つ）ずつ、少し間をあけて取る（相手に、いちどに多く送らない。決まりは、1秒に20回まで）
    for (let i = 0; i < list.length; i += n) {
      const part = await Promise.all(list.slice(i, i + n).map(function (c) { return one(c[0], c[1]); }));
      part.forEach(function (x, j) { if (x) cities.push(jp ? { i: i + j, h: x.h, w: days(x.d) } : x); });
      if (i + n < list.length) await new Promise(function (ok) { setTimeout(ok, jp ? 450 : 300); });
    }
    if (!cities.length) {
      return send(res, 502, '{"error":"upstream"}', "no-store");
    }
    m = memo[name] = { at: now, body: JSON.stringify({ v: 1, at: Math.round(now / 1000), source: "MET Norway", cities: cities }) };
  }
  return send(res, 200, m.body, "public, max-age=0, s-maxage=" + KEEP_SEC + ", stale-while-revalidate=43200");
};
