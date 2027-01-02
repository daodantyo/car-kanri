// MUSLIM SUPPORT JAPAN — 共有（2027-01）
// index.html の shareUse が、はじめて共有を使うときに読み込む。直したら、index.html の SHARE_VER を1つ上げる。
// 言葉は /soc/l-xx.js（window.__SOCL[xx].share）。
//   ShareX.open({ title, text, url, qr })  … 共有の画面（端末の共有・WhatsApp・LINE・Telegram・Facebook・コピー・QR）
//   ShareX.image("pray" | "ramadan" | "eid", o) … 画像を作って、共有・保存する（どの画像にも、下に、ロゴと住所を入れる）
// 画像は、この端末の中で作る（サーバーには送らない）。聖句は、飾りに使わない。順位・競争は、作らない。
(function(root){
"use strict";
var SITE = "https://muslimsupportjapan.com/", HOST = "muslimsupportjapan.com", NAME = "MUSLIM SUPPORT JAPAN";

// ---------- 計算だけ（node の試験でも使う） ----------
function clean(s, max){ return String(s == null ? "" : s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, "").replace(/\r\n?/g, "\n").replace(/\n{3,}/g, "\n\n").trim().slice(0, max); }
function okUrl(u){ return typeof u === "string" && /^https:\/\/[A-Za-z0-9.-]+(?::\d+)?(?:\/[^\s<>"'`\\]{0,400})?$/.test(u); }
function pack(o){ o = o || {}; return { title:clean(o.title, 80) || NAME, text:clean(o.text, 600), url: okUrl(o.url) ? o.url : SITE }; }
function full(p){ return (p.text ? p.text + "\n" : "") + p.url; }
function links(o){
  var p = pack(o), f = encodeURIComponent(full(p));
  return { wa:"https://wa.me/?text=" + f, line:"https://line.me/R/share?text=" + f, tg:"https://t.me/share/url?url=" + encodeURIComponent(p.url) + "&text=" + encodeURIComponent(p.text), fb:"https://www.facebook.com/sharer/sharer.php?u=" + encodeURIComponent(p.url) };
}
// 場所（モスク・ハラールの店）の共有の文
function placeText(name, addr, map){ var a = [clean(name, 80)]; if(clean(addr, 120)) a.push(clean(addr, 120)); if(okUrl(map)) a.push(map); return a.join("\n"); }
var SIZES = { post:[1080, 1350], story:[1080, 1920] };

var API = { SITE:SITE, HOST:HOST, NAME:NAME, clean:clean, okUrl:okUrl, pack:pack, full:full, links:links, placeText:placeText, SIZES:SIZES };
if(typeof module !== "undefined" && module.exports){ module.exports = API; return; }

// ---------- 画面 ----------
// index.html の中のものを使う: lang・esc・t・ic・px・sx・PNAME・prayerLoc・prayerLocName・prayNow・hm・fmtDay・hijriOf・hijriText・placeOpen
var CUR = { blob:null, name:"", text:"", kind:"", o:null, size:"post", logo:null, logoSt:0 };
function T(k, v){ return sx("share", k, v); }
function el(id){ return document.getElementById(id); }
function rtl(){ return lang === "ar" || lang === "ur" || lang === "fa"; }
function css(){
  if(el("shcss")) return;
  var s = document.createElement("style"); s.id = "shcss";
  s.textContent = '#shmodal .sheet{max-height:92vh;overflow:auto}.shprev{background:var(--bg);border-radius:12px;padding:10px 12px;font-size:14px;line-height:1.55;white-space:pre-wrap;overflow-wrap:anywhere;color:var(--ink);margin:0 0 12px;max-height:150px;overflow:auto}'
  + '.shgrid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin:0 0 10px}.shgrid a,.shgrid button{display:flex;align-items:center;justify-content:center;gap:8px;min-height:52px;padding:8px 10px;border-radius:14px;border:1.5px solid var(--line);background:var(--card);color:var(--ink);font-weight:800;font-size:15px;text-decoration:none;text-align:center;line-height:1.25;box-sizing:border-box}'
  + '.shgrid .w{grid-column:1/-1;background:var(--em);border-color:var(--em);color:#fff}html[data-theme=dark] .shgrid .w{color:var(--bg)}.shgrid i{flex:none;width:12px;height:12px;border-radius:50%}'
  + '.shqr{display:flex;flex-direction:column;align-items:center;gap:6px;margin:0 0 12px;font-size:13px;color:var(--sub);text-align:center}.shqr img{width:180px;height:180px;background:#fff;border-radius:12px;padding:8px;box-sizing:border-box}'
  + '.shcv{display:block;width:100%;max-width:300px;height:auto;margin:0 auto 12px;border-radius:14px;box-shadow:0 4px 16px rgba(0,0,0,.18)}.shmsg{font-size:13.5px;color:var(--sub);line-height:1.55;margin:0 0 10px;text-align:center}.shseg{display:flex;gap:6px;margin:0 0 10px}.shseg button{flex:1;min-height:44px;border-radius:12px;border:1.5px solid var(--line);background:var(--card);color:var(--ink);font-weight:800;font-size:14px}.shseg button[aria-pressed=true]{border-color:var(--em);color:var(--emd)}';
  document.head.appendChild(s);
}
function sheet(title, body){
  css(); close();
  var d = document.createElement("div"); d.id = "shmodal";
  d.innerHTML = '<div class="overlay" onclick="shClose(event)"><div class="sheet" role="dialog" aria-modal="true" aria-label="' + esc(title) + '" onclick="event.stopPropagation()"><div class="sheethead"><h2 id="sh_title">' + esc(title) + '</h2><button class="xbtn" id="sh_x" aria-label="' + esc(t("close")) + '" onclick="shClose()">\u2715</button></div>' + body + '</div></div>';
  document.body.appendChild(d);
}
function close(){ var m = el("shmodal"); if(m) m.remove(); }
root.shClose = function(ev){ if(ev && ev.target !== ev.currentTarget) return; close(); };
function toast(msg){ var m = el("sh_msg"); if(m){ m.textContent = msg; } }
function copy(text, done){
  function fb(){ try{ var a = document.createElement("textarea"); a.value = text; a.setAttribute("readonly", ""); a.style.cssText = "position:fixed;top:0;left:0;opacity:0"; document.body.appendChild(a); a.select(); var ok = document.execCommand("copy"); a.remove(); done(ok); }catch(_){ done(false); } }
  try{ if(navigator.clipboard && navigator.clipboard.writeText){ navigator.clipboard.writeText(text).then(function(){ done(true); }, fb); return; } }catch(_){}
  fb();
}
// ---- 文とリンクの共有 ----
function open(o){
  var p = pack(o), L = links(p), h = '<div class="shprev" id="sh_prev" dir="auto">' + esc(full(p)) + '</div>';
  if(o && o.qr) h += '<div class="shqr" id="sh_qr"><img src="/share/qr.svg?v=1" width="180" height="180" alt="' + esc(T("qrAlt")) + '"><span>' + esc(T("qr")) + '</span></div>';
  h += '<div class="shgrid" id="sh_grid">';
  if(typeof navigator.share === "function") h += '<button type="button" class="w" id="sh_sys" onclick="shSys()">' + ic("next") + esc(T("sys")) + '</button>';
  h += '<a id="sh_wa" href="' + esc(L.wa) + '" target="_blank" rel="noopener"><i style="background:#25d366"></i>WhatsApp</a><a id="sh_line" href="' + esc(L.line) + '" target="_blank" rel="noopener"><i style="background:#06c755"></i>LINE</a>'
    + '<a id="sh_tg" href="' + esc(L.tg) + '" target="_blank" rel="noopener"><i style="background:#2aabee"></i>Telegram</a><a id="sh_fb" href="' + esc(L.fb) + '" target="_blank" rel="noopener"><i style="background:#1877f2"></i>Facebook</a>'
    + '<button type="button" class="w" id="sh_copy" style="background:var(--card);color:var(--emd);border-color:var(--line)" onclick="shCopy()">' + ic("doc") + esc(T("copy")) + '</button></div><div class="shmsg" id="sh_msg" role="status"></div>';
  CUR.text = full(p); CUR.pack = p;
  sheet(T("title"), h);
}
root.shSys = function(){ var p = CUR.pack; if(!p) return; try{ navigator.share({ title:p.title, text:p.text, url:p.url }).catch(function(){}); }catch(_){} };
root.shCopy = function(){ copy(CUR.text, function(ok){ toast(T(ok ? "copied" : "copyNg")); }); };

// ---- 画像 ----
var FONT = "";
function font(px, w){ return (w || 700) + " " + px + "px " + FONT; }
function fit(ctx, s, maxW, px, w, min){ var p = px; for(;;){ ctx.font = font(p, w); if(ctx.measureText(s).width <= maxW || p <= (min || 20)) break; p -= 2; } return p; }
function wrap(ctx, s, maxW, maxLines){
  var out = [], cur = "", tk = s.match(/[\u3000-\u9fff\uff00-\uffef]|[^\s\u3000-\u9fff\uff00-\uffef]+\s*|\s+/g) || [];
  tk.forEach(function(x){ if(cur && ctx.measureText((cur + x).trim()).width > maxW){ out.push(cur.trim()); cur = x; } else cur += x; });
  if(cur.trim()) out.push(cur.trim());
  if(out.length > maxLines){ out = out.slice(0, maxLines); out[maxLines - 1] = out[maxLines - 1].replace(/.$/, "\u2026"); }
  return out;
}
// 行の長さを、そろえる（最後の行に、1文字だけ残らないように）
function wrapBal(ctx, s, maxW, maxLines){
  var base = wrap(ctx, s, maxW, maxLines), best = base; if(base.length < 2) return base;
  for(var f = 0.95; f >= 0.5; f -= 0.05){ var a = wrap(ctx, s, maxW * f, maxLines + 1); if(a.length !== base.length) break; best = a; }
  return best;
}
function star8(ctx, x, y, r){ ctx.beginPath(); for(var k = 0; k < 2; k++){ for(var i = 0; i < 4; i++){ var a = Math.PI / 4 * k + Math.PI / 2 * i, px = x + r * Math.cos(a), py = y + r * Math.sin(a); if(i) ctx.lineTo(px, py); else ctx.moveTo(px, py); } ctx.closePath(); } ctx.stroke(); }
function pattern(ctx, W, H, col, alpha){ var st = 120; ctx.save(); ctx.globalAlpha = alpha; ctx.strokeStyle = col; ctx.lineWidth = 2; for(var y = 0, r = 0; y <= H + st; y += st / 2, r++) for(var x = (r % 2) * st / 2; x <= W + st; x += st) star8(ctx, x, y, st * 0.3); ctx.restore(); }
// 三日月: 別の小さなキャンバスで、丸から丸を切りぬいてから、はる（ふちに、うすい線が残らないように）
function crescent(ctx, x, y, r, col){
  var c = document.createElement("canvas"), s = Math.ceil(r * 2 + 4), g; c.width = c.height = s; g = c.getContext("2d");
  g.fillStyle = col; g.beginPath(); g.arc(s / 2, s / 2, r, 0, Math.PI * 2); g.fill();
  g.globalCompositeOperation = "destination-out"; g.beginPath(); g.arc(s / 2 + r * 0.38, s / 2 - r * 0.12, r * 0.86, 0, Math.PI * 2); g.fill();
  ctx.drawImage(c, x - s / 2, y - s / 2);
}
function dots(ctx, W, H, col, n){ ctx.save(); ctx.fillStyle = col; var s = 7; for(var i = 0; i < n; i++){ s = (s * 9301 + 49297) % 233280; var x = s / 233280 * W; s = (s * 9301 + 49297) % 233280; var y = s / 233280 * H * 0.55; s = (s * 9301 + 49297) % 233280; ctx.globalAlpha = 0.35 + s / 233280 * 0.5; ctx.beginPath(); ctx.arc(x, y, 2 + (i % 3), 0, Math.PI * 2); ctx.fill(); } ctx.restore(); }
function rrect(ctx, x, y, w, h, r){ ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
function grad(ctx, W, H, a, b, c){ var g = ctx.createLinearGradient(0, 0, W * 0.35, H); g.addColorStop(0, a); g.addColorStop(0.62, b); g.addColorStop(1, c || b); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); }
// 下の帯: ロゴ・名前・住所（どの画像にも入れる）
function footer(ctx, W, H, dark){
  var bh = 170, cy = H - bh / 2, size = 100, gap = 26;
  ctx.save(); ctx.fillStyle = dark ? "rgba(255,255,255,.10)" : "rgba(11,77,51,.09)"; ctx.fillRect(0, H - bh, W, bh);
  ctx.direction = "ltr"; ctx.textAlign = "left"; ctx.textBaseline = "middle";
  ctx.font = font(40, 800); var w1 = ctx.measureText(NAME).width; ctx.font = font(32, 600); var w2 = ctx.measureText(HOST).width;
  var logo = CUR.logoSt === 2 ? CUR.logo : null, total = (logo ? size + gap : 0) + Math.max(w1, w2), x0 = (W - total) / 2, tx = x0 + (logo ? size + gap : 0);
  if(logo){ ctx.save(); rrect(ctx, x0, cy - size / 2, size, size, 24); ctx.clip(); ctx.drawImage(logo, x0, cy - size / 2, size, size); ctx.restore(); }
  ctx.fillStyle = dark ? "#ffffff" : "#0b4d33"; ctx.font = font(40, 800); ctx.fillText(NAME, tx, cy - 24);
  ctx.fillStyle = dark ? "#f6e3a6" : "#6b4e08"; ctx.font = font(32, 600); ctx.fillText(HOST, tx, cy + 26);
  ctx.restore();
}
function center(ctx, s, y, maxW, px, w, col, min){ ctx.fillStyle = col; fit(ctx, s, maxW, px, w, min); ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(s, ctx.canvas.width / 2, y); }
// きょうの礼拝の時刻
function drawPray(ctx, W, H, o){
  grad(ctx, W, H, "#0a2a3c", "#0b4d3a", "#0d5a3f"); pattern(ctx, W, H, "#f6e3a6", 0.07); dots(ctx, W, H, "#ffffff", 26);
  var R = rtl(), top = H > 1500 ? 150 : 70; ctx.direction = R ? "rtl" : "ltr";
  crescent(ctx, W / 2, top + 60, 56, "#f6e3a6");
  center(ctx, o.title, top + 175, W - 140, 58, 800, "#ffffff", 34);
  center(ctx, o.place, top + 248, W - 160, 44, 700, "#f6e3a6", 28);
  center(ctx, o.date, top + 310, W - 160, 34, 600, "#dcebe3", 24);
  if(o.hijri) center(ctx, o.hijri, top + 358, W - 160, 34, 600, "#dcebe3", 24);
  var y0 = top + 420, avail = H - 170 - 40 - y0, rh = Math.min(118, avail / o.rows.length), px = 130, bw = W - px * 2;
  o.rows.forEach(function(r, i){
    var y = y0 + i * rh;
    ctx.fillStyle = r.next ? "rgba(246,227,166,.22)" : "rgba(255,255,255,.08)"; rrect(ctx, px, y, bw, rh - 14, 22); ctx.fill();
    ctx.textBaseline = "middle"; ctx.fillStyle = r.dim ? "#cfe0d8" : "#ffffff";
    fit(ctx, r.name, bw - 300, r.dim ? 40 : 46, 700, 26); ctx.direction = R ? "rtl" : "ltr"; ctx.textAlign = R ? "right" : "left"; ctx.fillText(r.name, R ? px + bw - 36 : px + 36, y + (rh - 14) / 2);
    ctx.direction = "ltr"; ctx.font = font(r.dim ? 48 : 56, 800); ctx.textAlign = R ? "left" : "right"; ctx.fillStyle = r.dim ? "#cfe0d8" : "#f6e3a6"; ctx.fillText(r.time, R ? px + 36 : px + bw - 36, y + (rh - 14) / 2);
  });
  footer(ctx, W, H, true);
}
// ラマダンの時刻表（30日）
function drawRamadan(ctx, W, H, o){
  grad(ctx, W, H, "#0a2a3c", "#0b4d3a", "#0d5a3f"); pattern(ctx, W, H, "#f6e3a6", 0.06);
  var R = rtl(); crescent(ctx, W / 2, 90, 44, "#f6e3a6");
  center(ctx, o.title, 185, W - 120, 56, 800, "#ffffff", 32); center(ctx, o.place, 250, W - 160, 40, 700, "#f6e3a6", 26);
  var x0 = 70, bw = W - 140, y0 = 318, rows = o.rows, foot = 170, noteH = 96, rh = Math.min(44, (H - foot - noteH - y0 - 50) / rows.length);
  var cx = R ? [x0 + bw - 20, x0 + bw - 130, x0 + 300, x0 + 20] : [x0 + 20, x0 + 130, x0 + bw - 300, x0 + bw - 20];
  function line(y, a, head, hi){
    if(hi){ ctx.fillStyle = "rgba(246,227,166,.24)"; rrect(ctx, x0, y - rh / 2, bw, rh, 10); ctx.fill(); }
    ctx.textBaseline = "middle"; var fs = Math.min(30, rh * 0.68);
    ctx.fillStyle = head ? "#f6e3a6" : "#ffffff"; ctx.font = font(head ? fs - 4 : fs, 800); ctx.direction = "ltr"; ctx.textAlign = R ? "right" : "left"; ctx.fillText(a[0], cx[0], y);
    ctx.direction = R ? "rtl" : "ltr"; ctx.font = font(head ? fs - 4 : fs, head ? 800 : 600); fit(ctx, a[1], bw - 560, head ? fs - 4 : fs, head ? 800 : 600, 18); ctx.fillText(a[1], cx[1], y);
    ctx.direction = head ? (R ? "rtl" : "ltr") : "ltr"; ctx.textAlign = R ? "left" : "right"; ctx.fillStyle = head ? "#f6e3a6" : "#ffffff";
    fit(ctx, a[2], 230, head ? fs - 4 : fs, 800, 16); ctx.fillText(a[2], cx[2], y); fit(ctx, a[3], 230, head ? fs - 4 : fs, 800, 16); if(!head) ctx.fillStyle = "#f6e3a6"; ctx.fillText(a[3], cx[3], y);
  }
  line(y0, [o.cDay, o.cDate, o.suhoor, o.iftar], true);
  ctx.fillStyle = "rgba(255,255,255,.35)"; ctx.fillRect(x0, y0 + rh / 2 + 2, bw, 2);
  rows.forEach(function(r, i){ line(y0 + rh * (i + 1) + 10, [String(r.n) + (r.maybe ? "*" : ""), r.date, r.fajr, r.maghrib], false, o.today === r.n); });
  var ny = y0 + rh * (rows.length + 1) + 36; ctx.font = font(24, 600); ctx.direction = R ? "rtl" : "ltr"; ctx.fillStyle = "#dcebe3"; ctx.textAlign = "center";
  wrapBal(ctx, o.note, W - 160, 2).forEach(function(l, i){ ctx.fillText(l, W / 2, ny + i * 34); });
  footer(ctx, W, H, true);
}
// イードのお祝い
function drawEid(ctx, W, H, o){
  var d = o.design === 2 ? 2 : (o.design === 3 ? 3 : 1), dark = d === 1, ink = dark ? "#ffffff" : (d === 2 ? "#4a3606" : "#6b1f3a"), gold = dark ? "#f6e3a6" : (d === 2 ? "#8a6a10" : "#a3365a");
  if(d === 1){ grad(ctx, W, H, "#0a2a3c", "#0b4d3a", "#0d5a3f"); pattern(ctx, W, H, "#f6e3a6", 0.08); dots(ctx, W, H, "#ffffff", 40); }
  else if(d === 2){ grad(ctx, W, H, "#fbf3dc", "#f3e4b6", "#ecd9a0"); pattern(ctx, W, H, "#8a6a10", 0.12); }
  else { grad(ctx, W, H, "#fde9ef", "#f9d3de", "#f6c6d4"); pattern(ctx, W, H, "#a3365a", 0.08);
    ctx.save(); ctx.fillStyle = "#f29ab4"; for(var i = 0, s = 11; i < 26; i++){ s = (s * 9301 + 49297) % 233280; var x = s / 233280 * W; s = (s * 9301 + 49297) % 233280; var y = s / 233280 * (H - 240); s = (s * 9301 + 49297) % 233280; ctx.globalAlpha = 0.35 + s / 233280 * 0.4; ctx.beginPath(); ctx.ellipse(x, y, 16, 9, s / 233280 * Math.PI, 0, Math.PI * 2); ctx.fill(); } ctx.restore(); }
  ctx.save(); ctx.strokeStyle = gold; ctx.lineWidth = 4; ctx.globalAlpha = 0.7; rrect(ctx, 44, 44, W - 88, H - 170 - 70, 36); ctx.stroke(); ctx.restore();
  crescent(ctx, W / 2, 300, 120, gold);
  ctx.direction = rtl() ? "rtl" : "ltr";
  center(ctx, o.greet, 560, W - 180, 112, 900, ink, 56);
  ctx.font = font(50, 600); ctx.fillStyle = ink; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  var ls = o.msg ? wrapBal(ctx, o.msg, W - 220, 3) : []; ls.forEach(function(l, i){ ctx.fillText(l, W / 2, 700 + i * 70); });
  if(o.name) center(ctx, "\u2014 " + o.name, 700 + Math.max(1, ls.length) * 70 + 50, W - 260, 46, 700, gold, 28);
  footer(ctx, W, H, dark);
}
function dataOf(kind, o){
  if(kind === "pray"){
    var P = prayerLoc ? prayNow(new Date()) : null; if(!P || !P.T) return null;
    var n = new Date(), h = null; try{ h = hijriOf(n.getFullYear(), n.getMonth() + 1, n.getDate()); }catch(_){}
    return { title:T("prayTitle"), place:prayerLocName(), date: lang === "ja" ? n.getFullYear() + "年" + (n.getMonth() + 1) + "月" + n.getDate() + "日（" + "日月火水木金土".charAt(n.getDay()) + "）" : (fmtDay(n, false, true) || ""), hijri: h ? hijriText(h) : "",
      rows:["fajr", "sunrise", "dhuhr", "asr", "maghrib", "isha"].map(function(k){ return { name: k === "sunrise" ? px("rise") : t(PNAME[k]), time:hm(P.T[k]), dim:k === "sunrise", next:k === P.k }; }) };
  }
  if(kind === "ramadan") return { title:sx("rmd", "name") + " " + o.hy, place:o.place, rows:o.rows, today:o.today, cDay:sx("rmd", "cDay"), cDate:sx("rmd", "cDate"), suhoor:sx("rmd", "suhoor"), iftar:sx("rmd", "iftar"), note:sx("rmd", "note") };
  return { design:o.design, greet:T("eidGreet"), msg:clean(o.msg, 60), name:clean(o.name, 24) };
}
function draw(){
  var cv = el("sh_cv"); if(!cv) return;
  var kind = CUR.kind, sz = kind === "ramadan" ? SIZES.story : SIZES[CUR.size] || SIZES.post, d = dataOf(kind, CUR.o); if(!d) return;
  cv.width = sz[0]; cv.height = sz[1]; FONT = getComputedStyle(document.body).fontFamily || "sans-serif";
  var ctx = cv.getContext("2d"); (kind === "pray" ? drawPray : kind === "ramadan" ? drawRamadan : drawEid)(ctx, sz[0], sz[1], d);
  CUR.blob = null; var tag = ++CUR.seq;
  try{ cv.toBlob(function(b){ if(tag !== CUR.seq) return; CUR.blob = b; var w = el("sh_img_btns"); if(w) w.hidden = !b; }, "image/png"); }catch(_){}
}
CUR.seq = 0;
function image(kind, o){
  if(kind === "pray" && !prayerLoc){ placeOpen(); return; }
  CUR.kind = kind; CUR.o = o || {}; CUR.size = "post"; CUR.name = "muslim-support-japan-" + kind + ".png"; CUR.text = kind === "eid" ? T("eidGreet") + "\n" + SITE : T(kind === "pray" ? "prayTitle" : "calText") + "\n" + SITE;
  var h = '<canvas class="shcv" id="sh_cv" width="1080" height="1350" role="img" aria-label="' + esc(T("imgAlt")) + '"></canvas>';
  if(kind === "pray") h += '<div class="shseg" role="group" id="sh_sizes"><button type="button" id="sh_sz_post" aria-pressed="true" onclick="shSize(\'post\')">' + esc(T("szPost")) + '</button><button type="button" id="sh_sz_story" aria-pressed="false" onclick="shSize(\'story\')">' + esc(T("szStory")) + '</button></div>';
  h += '<div class="shgrid" id="sh_img_btns" hidden>' + (canFiles() ? '<button type="button" class="w" id="sh_img_share" onclick="shImgShare()">' + ic("next") + esc(T("imgShare")) + '</button>' : '')
    + '<button type="button" class="w" id="sh_img_save" style="background:var(--card);color:var(--emd);border-color:var(--line)" onclick="shImgSave()">' + ic("save") + esc(T("imgSave")) + '</button></div><div class="shmsg" id="sh_msg" role="status">' + esc(T("imgNote")) + '</div>';
  sheet(T(kind === "eid" ? "eidTitle" : "imgTitle"), h);
  if(CUR.logoSt === 0){ CUR.logoSt = 1; var im = new Image(); im.onload = function(){ CUR.logo = im; CUR.logoSt = 2; draw(); }; im.onerror = function(){ CUR.logoSt = 3; draw(); }; im.src = "/icon-192.png"; }
  draw();
}
function canFiles(){ try{ return typeof navigator.share === "function" && typeof navigator.canShare === "function" && typeof File === "function" && navigator.canShare({ files:[new File([new Blob(["x"], { type:"image/png" })], "a.png", { type:"image/png" })] }); }catch(_){ return false; } }
root.shSize = function(s){ if(!SIZES[s]) return; CUR.size = s; ["post", "story"].forEach(function(x){ var b = el("sh_sz_" + x); if(b) b.setAttribute("aria-pressed", String(x === s)); }); draw(); };
root.shImgShare = function(){ if(!CUR.blob) return; try{ navigator.share({ files:[new File([CUR.blob], CUR.name, { type:"image/png" })], text:CUR.text }).catch(function(){}); }catch(_){ root.shImgSave(); } };
root.shImgSave = function(){ if(!CUR.blob) return; try{ var u = URL.createObjectURL(CUR.blob), a = document.createElement("a"); a.href = u; a.download = CUR.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function(){ URL.revokeObjectURL(u); }, 60000); toast(T("saved")); }catch(_){ toast(T("saveNg")); } };

API.open = open; API.image = image; API.close = close;
root.ShareX = API;
})(typeof window !== "undefined" ? window : this);
