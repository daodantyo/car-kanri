// 天気をまとめて返す入口（Vercel の関数）。アプリの上の帯（日付と天気）が使う。
//
// - 配信元: MET Norway（ノルウェー気象研究所）の Locationforecast 2.0。
//   データは、出典を書けば、商用でも使える（CC BY 4.0 / NLOD）。出典は、アプリの下に出している。
// - 利用者の場所は、受け取らない。一覧の都市ぜんぶの分を、まとめて返す
//   （どの都市を出すかは、アプリの中で決める。だから、場所は、どこにも送られない）。
// - MET Norway の決まり: (1) 名乗り（User-Agent）が要る。(2) 北欧のほかは、3時間は取り直さない。
//   → 答えを、Vercel の CDN と、この関数の中で、3時間おぼえる。
// - 「?…」の付いたアドレスは、断る（おぼえた答えを避けて、何度も取りに行かせないため）。

// index.html の CITIES と同じ場所（緯度・経度）。都市を足したら、ここにも足す。
const CITIES = [
  [35.68, 139.65], [34.69, 135.50], [35.18, 136.90], [33.59, 130.40],
  [-6.21, 106.85], [3.14, 101.69], [1.35, 103.82], [25.20, 55.27],
  [24.71, 46.68], [21.42, 39.83], [41.01, 28.98], [30.04, 31.24],
  [24.86, 67.00], [23.81, 90.41], [28.61, 77.21], [51.51, -0.13],
  [48.86, 2.35], [40.71, -74.01],
];

const UA = "CarManager/1.0 https://play.google.com/store/apps/details?id=com.sheerjp.carmanager";
const KEEP_SEC = 3 * 60 * 60;   // 3時間
const HOURS = 30;               // 1都市につき、先の30時間ぶん（1時間ごと）。いまの天気に使う（h）
const POINTS = 100;             // 1週間の天気に使う点（d）。先の約9日ぶん（はじめは1時間ごと、あとは6時間ごと）
let memo = null;                // { at, body }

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

module.exports = async function (req, res) {
  if (req.method !== "GET" && req.method !== "HEAD") {
    res.setHeader("Allow", "GET, HEAD");
    return send(res, 405, '{"error":"method"}', "no-store");
  }
  if (String(req.url || "").indexOf("?") >= 0) {
    return send(res, 400, '{"error":"no_query"}', "no-store");
  }
  const now = Date.now();
  if (!memo || now - memo.at > KEEP_SEC * 1000) {
    const cities = [];
    // 5つずつ、少し間をあけて取る（相手に、いちどに多く送らない）
    for (let i = 0; i < CITIES.length; i += 5) {
      const part = await Promise.all(CITIES.slice(i, i + 5).map(function (c) { return one(c[0], c[1]); }));
      part.forEach(function (x) { if (x) cities.push(x); });
      if (i + 5 < CITIES.length) await new Promise(function (ok) { setTimeout(ok, 300); });
    }
    if (!cities.length) {
      return send(res, 502, '{"error":"upstream"}', "no-store");
    }
    memo = { at: now, body: JSON.stringify({ v: 1, at: Math.round(now / 1000), source: "MET Norway", cities: cities }) };
  }
  return send(res, 200, memo.body, "public, max-age=0, s-maxage=" + KEEP_SEC + ", stale-while-revalidate=43200");
};
