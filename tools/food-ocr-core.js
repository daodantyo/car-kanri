// 写真から文字を読む（スマホの中だけで動く）。文字の場所をさがす → 1行ずつ切り出す → 読む。
// ort（onnxruntime-web）と、2つのモデル、文字の表をつかう。
var OCR = (function () {
  var det = null, rec = null, dict = null, ort = null;
  var DET_MIN = 736, DET_MAX = 1536, TH = 0.3, BOX_TH = 0.5, UNCLIP = 1.6, REC_H = 48, REC_MAXW = 1600;
  function cv(w, h) { return new OffscreenCanvas(Math.max(1, w | 0), Math.max(1, h | 0)); }
  function chw(img, w, h, padW) {
    var d = img.data, W = padW || w, n = W * h, o = new Float32Array(3 * n), x, y, i, j;
    for (y = 0; y < h; y++) for (x = 0; x < w; x++) { i = (y * w + x) * 4; j = y * W + x; o[j] = d[i] / 127.5 - 1; o[n + j] = d[i + 1] / 127.5 - 1; o[2 * n + j] = d[i + 2] / 127.5 - 1; }
    return o;
  }
  // 点の集まりを、いちばん小さく包む、ななめの四角（回転キャリパー）
  function hull(p) {
    p.sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; });
    var cr = function (o, a, b) { return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]); }, lo = [], up = [], i;
    for (i = 0; i < p.length; i++) { while (lo.length > 1 && cr(lo[lo.length - 2], lo[lo.length - 1], p[i]) <= 0) lo.pop(); lo.push(p[i]); }
    for (i = p.length - 1; i >= 0; i--) { while (up.length > 1 && cr(up[up.length - 2], up[up.length - 1], p[i]) <= 0) up.pop(); up.push(p[i]); }
    lo.pop(); up.pop(); return lo.concat(up);
  }
  function minRect(pts) {
    var h = hull(pts), n = h.length, best = null, i, j;
    if (n < 3) { var xs = pts.map(function (q) { return q[0]; }), ys = pts.map(function (q) { return q[1]; }); var x0 = Math.min.apply(0, xs), x1 = Math.max.apply(0, xs), y0 = Math.min.apply(0, ys), y1 = Math.max.apply(0, ys); return { c: [(x0 + x1) / 2, (y0 + y1) / 2], u: [1, 0], w: x1 - x0, h: y1 - y0 }; }
    for (i = 0; i < n; i++) {
      var a = h[i], b = h[(i + 1) % n], ex = b[0] - a[0], ey = b[1] - a[1], l = Math.hypot(ex, ey); if (!l) continue; ex /= l; ey /= l;
      var mn = 1e9, mx = -1e9, mn2 = 1e9, mx2 = -1e9;
      for (j = 0; j < n; j++) { var t = h[j][0] * ex + h[j][1] * ey, s = -h[j][0] * ey + h[j][1] * ex; if (t < mn) mn = t; if (t > mx) mx = t; if (s < mn2) mn2 = s; if (s > mx2) mx2 = s; }
      var ar = (mx - mn) * (mx2 - mn2);
      if (!best || ar < best.ar) { var ct = (mn + mx) / 2, cs = (mn2 + mx2) / 2; best = { ar: ar, c: [ct * ex - cs * ey, ct * ey + cs * ex], u: [ex, ey], w: mx - mn, h: mx2 - mn2 }; }
    }
    return best;
  }
  function corners(r) { // 左上・右上・右下・左下（長い辺が横）
    var u = r.u, w = r.w, h = r.h; if (h > w) { u = [-u[1], u[0]]; var t = w; w = h; h = t; }
    if (u[0] < 0 || (Math.abs(u[0]) < 1e-6 && u[1] < 0)) u = [-u[0], -u[1]];
    var v = [-u[1], u[0]], c = r.c, hw = w / 2, hh = h / 2;
    return { p: [[c[0] - u[0] * hw - v[0] * hh, c[1] - u[1] * hw - v[1] * hh], [c[0] + u[0] * hw - v[0] * hh, c[1] + u[1] * hw - v[1] * hh], [c[0] + u[0] * hw + v[0] * hh, c[1] + u[1] * hw + v[1] * hh], [c[0] - u[0] * hw + v[0] * hh, c[1] - u[1] * hw + v[1] * hh]], w: w, h: h, u: u, v: v, c: c };
  }
  function boxes(prob, W, H, sx, sy) {
    var n = W * H, m = new Uint8Array(n), i, x, y;
    for (i = 0; i < n; i++) if (prob[i] > TH) m[i] = 1;
    var d = new Uint8Array(n); // 2x2 でふくらませる
    for (y = 0; y < H; y++) for (x = 0; x < W; x++) { i = y * W + x; if (m[i] || (x + 1 < W && m[i + 1]) || (y + 1 < H && m[i + W]) || (x + 1 < W && y + 1 < H && m[i + W + 1])) d[i] = 1; }
    var lab = new Int32Array(n), st = new Int32Array(n), out = [], id = 0;
    for (i = 0; i < n; i++) {
      if (!d[i] || lab[i]) continue; id++; var sp = 0, pts = [], sum = 0, cnt = 0; st[sp++] = i; lab[i] = id;
      while (sp) {
        var q = st[--sp], qx = q % W, qy = (q / W) | 0; sum += prob[q]; cnt++;
        var edge = qx === 0 || qy === 0 || qx === W - 1 || qy === H - 1 || !d[q - 1] || !d[q + 1] || !d[q - W] || !d[q + W];
        if (edge) pts.push([qx, qy]);
        if (qx > 0 && d[q - 1] && !lab[q - 1]) { lab[q - 1] = id; st[sp++] = q - 1; }
        if (qx < W - 1 && d[q + 1] && !lab[q + 1]) { lab[q + 1] = id; st[sp++] = q + 1; }
        if (qy > 0 && d[q - W] && !lab[q - W]) { lab[q - W] = id; st[sp++] = q - W; }
        if (qy < H - 1 && d[q + W] && !lab[q + W]) { lab[q + W] = id; st[sp++] = q + W; }
      }
      if (cnt < 9 || out.length >= 1000) continue;
      var r = minRect(pts); if (!r || Math.min(r.w, r.h) < 3) continue;
      if (sum / cnt < BOX_TH) continue;
      var dist = (r.w * r.h) * UNCLIP / (2 * (r.w + r.h)); r.w += 2 * dist; r.h += 2 * dist; // まわりを広げる
      if (Math.min(r.w, r.h) < 5) continue;
      var k = corners(r), ex, t, inb = function (c) { return c.p.every(function (p) { return p[0] >= 0 && p[1] >= 0 && p[0] <= W - 1 && p[1] <= H - 1; }); };
      for (ex = 0.6; ex > 0; ex -= 0.2) { t = corners({ c: k.c, u: k.u, w: k.w + ex * k.h, h: k.h }); if (inb(t)) { k = t; break; } }   // 行のはしの字（「ー」や、へんの左がわ）が切れないように、横に少し広げる（写真の外に出ないとき）
      k.p = k.p.map(function (p) { return [p[0] * sx, p[1] * sy]; });
      k.w = Math.hypot(k.p[1][0] - k.p[0][0], k.p[1][1] - k.p[0][1]); k.h = Math.hypot(k.p[3][0] - k.p[0][0], k.p[3][1] - k.p[0][1]);
      if (k.w <= 3 || k.h <= 3) continue; out.push(k);
    }
    return out;
  }
  function order(bs) { // 上から下、左から右。ななめの写真でも、同じ行にまとめる
    if (!bs.length) return [];
    var an = bs.map(function (b) { return Math.atan2(b.p[1][1] - b.p[0][1], b.p[1][0] - b.p[0][0]); }).sort(function (a, b) { return a - b; }), th = an[an.length >> 1], co = Math.cos(th), si = Math.sin(th);
    bs.forEach(function (b) { var x = (b.p[0][0] + b.p[2][0]) / 2, y = (b.p[0][1] + b.p[2][1]) / 2; b.cx = x * co + y * si; b.cy = -x * si + y * co; });
    bs.sort(function (a, b) { return a.cy - b.cy; });
    var rows = [], i; for (i = 0; i < bs.length; i++) { var b = bs[i], r = rows[rows.length - 1]; if (r && Math.abs(b.cy - r.cy) < Math.max(6, 0.5 * Math.min(b.h, r.h))) { r.it.push(b); r.cy = (r.cy * (r.it.length - 1) + b.cy) / r.it.length; r.h = Math.min(r.h, b.h); } else rows.push({ cy: b.cy, h: b.h, it: [b] }); }
    return rows.map(function (r) { return r.it.sort(function (a, b) { return a.cx - b.cx; }); });
  }
  function crop(src, b) { // ななめの四角を、まっすぐに切り出して、高さ48にそろえる
    var w = Math.max(1, Math.round(b.w)), h = Math.max(1, Math.round(b.h)), tall = h / w >= 1.5;
    var s = REC_H / (tall ? w : h), ow = Math.min(REC_MAXW, Math.max(8, Math.ceil((tall ? h : w) * s))), c = cv(ow, REC_H), g = c.getContext("2d", { willReadFrequently: true });
    var p0 = b.p[0], ux = (b.p[1][0] - p0[0]) / b.w, uy = (b.p[1][1] - p0[1]) / b.w, vx = (b.p[3][0] - p0[0]) / b.h, vy = (b.p[3][1] - p0[1]) / b.h, kx = ow / (tall ? h : w);
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = "high";
    if (!tall) g.setTransform(ux * kx, vx * s, uy * kx, vy * s, -(p0[0] * ux + p0[1] * uy) * kx, -(p0[0] * vx + p0[1] * vy) * s);
    else { var p3 = b.p[3]; g.setTransform(-vx * kx, ux * s, -vy * kx, uy * s, (p3[0] * vx + p3[1] * vy) * kx, -(p3[0] * ux + p3[1] * uy) * s); }
    g.drawImage(src, 0, 0); return { d: g.getImageData(0, 0, ow, REC_H), w: ow };
  }
  function decode(t) { // CTC：同じ文字のつづきを1つにして、空白の印を捨てる
    var dm = t.dims, T = dm[1], C = dm[2], a = t.data, s = "", last = 0, ps = 0, pn = 0, i, c;
    for (i = 0; i < T; i++) { var o = i * C, bi = 0, bv = a[o]; for (c = 1; c < C; c++) if (a[o + c] > bv) { bv = a[o + c]; bi = c; } if (bi && bi !== last) { s += bi === C - 1 ? " " : (dict[bi - 1] || ""); ps += bv; pn++; } last = bi; }
    return { t: s, p: pn ? ps / pn : 0 };
  }
  return {
    unpack: function (f) { // f = {g: 形, w16: 16ビットの重み} か {g, w8, q: [[数, チャンネル数]…], lo, sc}
      var out, i;
      if (f.w16) {
        var u = new Uint16Array(f.w16.buffer, f.w16.byteOffset, f.w16.byteLength >> 1), n = u.length, pw = new Float32Array(32); out = new Float32Array(n);
        for (i = 0; i < 32; i++) pw[i] = Math.pow(2, i - 15);
        for (i = 0; i < n; i++) { var h = u[i], e = (h >> 10) & 31, mm = h & 1023, v = e === 0 ? mm * 5.960464477539063e-8 : e === 31 ? (mm ? NaN : Infinity) : (1 + mm / 1024) * pw[e]; out[i] = h & 32768 ? -v : v; }
      } else {
        var q = f.w8, p = 0, k = 0, t, c; out = new Float32Array(q.length);
        for (t = 0; t < f.q.length; t += 2) { var cnt = f.q[t], ch = f.q[t + 1], per = cnt / ch; for (c = 0; c < ch; c++, k++) { var lo = f.lo[k], sc = f.sc[k], end = p + per; for (; p < end; p++) out[p] = lo + q[p] * sc; } }
      }
      return new Uint8Array(out.buffer);
    },
    init: async function (o, base, files) {
      ort = o; ort.env.wasm.numThreads = 1; if(files.wasm) ort.env.wasm.wasmBinary = files.wasm; else ort.env.wasm.wasmPaths = base;
      var me = this, mk = function (f) { var so = { executionProviders: ["wasm"], graphOptimizationLevel: "all" }; if (f.g) { so.externalData = [{ path: "w.bin", data: me.unpack(f) }]; return ort.InferenceSession.create(f.g, so); } return ort.InferenceSession.create(f, so); };
      det = await mk(files.det); rec = await mk(files.rec); dict = files.dict.split("\n");
    },
    read: async function (bmp, onp) {
      var W0 = bmp.width, H0 = bmp.height, k = 1, mn = Math.min(W0, H0), mx = Math.max(W0, H0);
      if (mn < DET_MIN) k = DET_MIN / mn; if (mx * k > DET_MAX) k = DET_MAX / mx;
      var w = Math.max(32, Math.round(W0 * k / 32) * 32), h = Math.max(32, Math.round(H0 * k / 32) * 32), c = cv(w, h), g = c.getContext("2d", { willReadFrequently: true });
      g.imageSmoothingQuality = "high"; g.drawImage(bmp, 0, 0, w, h);
      var out = await det.run({ x: new ort.Tensor("float32", chw(g.getImageData(0, 0, w, h), w, h), [1, 3, h, w]) }), pm = out[det.outputNames[0]];
      var rows = order(boxes(pm.data, pm.dims[3], pm.dims[2], W0 / pm.dims[3], H0 / pm.dims[2])), total = rows.reduce(function (s, r) { return s + r.length; }, 0), done = 0, lines = [], ps = 0, pn = 0;
      for (var i = 0; i < rows.length; i++) {
        var parts = [];
        for (var j = 0; j < rows[i].length; j++) {
          var cr = crop(bmp, rows[i][j]), r = await rec.run({ x: new ort.Tensor("float32", chw(cr.d, cr.w, REC_H), [1, 3, REC_H, cr.w]) }), dd = decode(r[rec.outputNames[0]]);
          if (dd.t && dd.p >= 0.5) { parts.push(dd.t); ps += dd.p; pn++; }
          done++; if (onp) onp(done, total);
        }
        if (parts.length) lines.push(parts.join(" "));
      }
      return { text: lines.join("\n"), lines: lines.length, boxes: total, conf: pn ? ps / pn : 0 };
    }
  };
})();
