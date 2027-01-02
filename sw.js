// ====== 電波がなくても、開けるようにする（2026-12-25） ======
// いつも、まずインターネットから読む（新しい版が、すぐ出るように）。読めたら、写しを、このスマホの中に取っておく。
// 読めなかったとき（電波がない・サーバーが答えない）だけ、写しを出す。写しもないときは、「つながりません」の画面。
// 写しを取るもの: アプリのページ（/）・住所の引っ越しのページ（/move.html。とちゅうで電波が切れても、止まらないように）・部品（/lib）・言葉・絵・字の形。取らないもの: /api（天気・通知・応募など）・記録（Firebase）・音。
var SHELL = 'msj-shell-1', SLOW_MS = 5000;
var FIRST = ['/', '/move.html', '/lib/firebase-app-compat-10.12.5.js', '/lib/firebase-auth-compat-10.12.5.js', '/car/app.js', '/food/app.js', '/food/l-en.js', '/halal/app.js', '/halal/l-en.js', '/work/app.js', '/work/l-en.js', '/study/app.js', '/study/l-en.js', '/ramadan/app.js', '/quran/app.js', '/share/app.js', '/share/qr.svg', '/soc/l-en.js', '/quran-surahs.json', '/ico/app-120.webp', '/ico/logo-720.webp', '/icon-192.png', '/manifest.json', '/fonts/cinzel-latin.woff2',
  '/geo/jp-cities.json', '/ico/salah.webp', '/ico/mosque.webp', '/ico/quran.webp', '/ico/qibla.webp', '/ico/tasbih.webp', '/ico/hcal.webp',
  '/ico/n-salah.webp', '/ico/n-qibla.webp', '/ico/n-mosque.webp', '/ico/n-halal.webp', '/ico/n-food.webp', '/ico/n-card.webp', '/ico/n-quran.webp', '/ico/n-tasbih.webp', '/ico/n-hcal.webp',
  '/ico/n-jobs.webp', '/ico/n-rent.webp', '/ico/n-japan.webp', '/ico/n-market.webp', '/ico/n-schedule.webp', '/ico/n-money.webp', '/ico/n-car.webp', '/ico/n-advisors.webp', '/ico/n-talk.webp'];   // n-* = アーチ形の絵（2027-01 の新しい絵）
var KEEP = /^\/(lib|lang|car|talk|food|halal|work|study|ramadan|share|soc|fonts|ico|geo|quran|qtr|dua|life)\/[\w.\-]+$|^\/(logo|icon-192|icon-512)\.png$|^\/bg\.jpg$|^\/manifest\.json$|^\/quran-surahs\.json$/;
var NOTHING = '<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>MUSLIM SUPPORT JAPAN</title></head><body style="margin:0;background:#f4f0e4;color:#0b4d33;font-family:sans-serif;text-align:center;line-height:1.8;padding:80px 24px;"><h1 style="font-size:20px;">MUSLIM SUPPORT JAPAN</h1><p>No internet connection.<br>インターネットに、つながっていません。</p><p dir="rtl">لا يوجد اتصال بالإنترنت.<br>انٹرنیٹ کنکشن نہیں ہے۔</p><p><button type="button" onclick="location.reload()" style="padding:14px 26px;font-size:16px;font-weight:700;border:0;border-radius:12px;background:#0b4d33;color:#fff;">↻ Try again / もう一度</button></p></body></html>';

// 写しの入れ物が使えないブラウザでも、止まらない（そのときは、写しなしで、ふつうに動く）
function box(f){ return Promise.resolve().then(function(){ return self.caches.open(SHELL); }).then(f); }

self.addEventListener('install', function(e){
  self.skipWaiting();
  // 1つ読めなくても、ほかは取っておく（ここで失敗しても、アプリは、ふつうに動く）
  e.waitUntil(box(function(c){
    return Promise.all(FIRST.map(function(u){ return fetch(u, { cache: 'no-cache' }).then(function(r){ return r.ok ? c.put(u, r) : null; }).catch(function(){}); }));
  }).catch(function(){}));
});
self.addEventListener('activate', function(e){
  e.waitUntil(Promise.resolve().then(function(){ return self.caches.keys(); }).then(function(ks){ return Promise.all(ks.map(function(k){ return (k.indexOf('msj-shell-') === 0 && k !== SHELL) ? self.caches.delete(k) : null; })); }).catch(function(){}).then(function(){ return self.clients.claim(); }));
});
// 写しを取っておく（名前は、「?v=…」を取ったもの。だから、いつも1つだけ）
function keepCopy(name, res){ return box(function(c){ return c.put(name, res); }).catch(function(){}); }
function copyOf(name){ return box(function(c){ return c.match(name); }).catch(function(){ return undefined; }); }
self.addEventListener('fetch', function(e){
  var r = e.request, u; if (r.method !== 'GET') return;
  try { u = new URL(r.url); } catch (_) { return; }
  if (u.origin !== self.location.origin) return;
  var page = r.mode === 'navigate', top = u.pathname === '/' || u.pathname === '/index.html' || u.pathname === '/move.html';
  if (page && u.pathname.indexOf('/__/') === 0) return;   // Google でログインの、とちゅうのページ
  if (!page && !KEEP.test(u.pathname)) return;
  var name = u.pathname === '/index.html' ? '/' : u.pathname;
  var net = fetch(r).then(function(res){
    if (res.ok && res.type === 'basic' && !res.redirected && (top || !page)) { var copy = res.clone(); e.waitUntil(keepCopy(name, copy)); }
    if (res.status >= 500 && (top || !page)) return copyOf(name).then(function(c){ return c || res; });
    return res;
  }, function(err){
    return (page && !top ? Promise.resolve(undefined) : copyOf(name)).then(function(c){
      if (c) return c;
      if (page) return new Response(NOTHING, { status: 503, headers: { 'content-type': 'text/html; charset=utf-8' } });
      throw err;
    });
  });
  if (!(page && top)) { e.respondWith(net); return; }
  // 電波が、とても遅い・止まっているとき（2027-01）: アプリのページは、SLOW_MS 待っても返事がなければ、しまってある写しを、先に出す。
  // 読みこみは、うしろで続けて、届いたら、写しを新しくする（次に開いたとき、新しい版になる）。写しがないときは、今までどおり、待つ。
  // 部品（/car・/talk など）は、今までどおり（ページと部品の版が、食いちがわないように、ここでは早めに切らない）。
  e.waitUntil(net.then(function(){}, function(){}));
  e.respondWith(new Promise(function(resolve, reject){
    var done = false, timer = setTimeout(function(){ copyOf(name).then(function(c){ if (c && !done) { done = true; resolve(c); } }); }, SLOW_MS);
    net.then(function(x){ clearTimeout(timer); if (!done) { done = true; resolve(x); } }, function(err){ clearTimeout(timer); if (!done) { done = true; reject(err); } });
  }));
});

// ====== お祈りの時間の通知（2026-12-21） ======
// サーバー（/api/push-run）から届いた知らせを、スマホの通知にして出す。アプリを閉じていても、動く。
// 届くもの: { t:題, b:本文, k:お祈りの番号（0〜4。5〜9 は、その前ぶれ、10 は、金曜日の知らせ）, at:お祈りの時刻（1970年からの分） }。ためしの通知は { t, b, test:1 }
// アプリを見ている最中なら、通知の音は鳴らさず、アプリに知らせる（アプリが、お知らせの帯を出して、アザーンを流す）。
// アザーンの音で鳴らせるアプリ（Android の新しい枠）から開いたことがあり、アザーンのスイッチが ON の人には、通知の名前（tag）に「-on」を付ける。
// その名前の通知を、新しい枠が、アザーンの音で鳴らす。アプリを見ている最中でも、同じ（ページには ring:1 を付けて知らせ、ページは、帯だけ出す）。
// （2026-12-26: 前は、見ている最中だけ、ページから鳴らしていた。ページの音は「音楽の音量」なので、そこが小さいと、何も聞こえない）ほかの人（ブラウザ・前のアプリ・iPhone・OFF の人）は、今までと、まったく同じ。
var NOTE_CACHE = 'msj-cfg', NOTE_URL = '/__adhan', NOTE_MS = 31 * 86400000;
// ページ（index.html の adhanNote）が書いた、このスマホの中だけの覚え書き。{ on:スイッチ, app:新しい枠から開いた時刻, last:さいごに通知で鳴らしたお祈り }
function readNote(){
  try {
    return self.caches.match(NOTE_URL, { cacheName: NOTE_CACHE }).then(function(r){ return r ? r.json() : null; })
      .then(function(o){ return (o && o.on === 1 && typeof o.app === 'number' && o.app > 0 && Date.now() - o.app < NOTE_MS) ? o : null; })
      .catch(function(){ return null; });
  } catch (_) { return Promise.resolve(null); }
}
function writeNote(o){
  return self.caches.open(NOTE_CACHE).then(function(c){ return c.put(NOTE_URL, new Response(JSON.stringify(o), { headers: { 'content-type': 'application/json' } })); }).catch(function(){});
}
// 静かにする時間（2027-01-02）。ページ（index.html の quietNote）が書いた、このスマホの中だけの覚え書き { q:1, qf:はじまり, qt:おわり（0時からの分）, qd:曜日 }
function quietNow(){
  try {
    return self.caches.match('/__quiet', { cacheName: NOTE_CACHE }).then(function(r){ return r ? r.json() : null; }).then(function(s){
      if (!s || s.q !== 1 || typeof s.qf !== 'number' || typeof s.qt !== 'number' || s.qf === s.qt) return false;
      var d = new Date(), m = d.getHours() * 60 + d.getMinutes(), w = d.getDay(), on = function(x){ return String(s.qd).indexOf(String((x + 7) % 7)) >= 0; };
      return s.qf < s.qt ? (m >= s.qf && m < s.qt && on(w)) : ((m >= s.qf && on(w)) || (m < s.qt && on(w - 1)));
    }).catch(function(){ return false; });
  } catch (_) { return Promise.resolve(false); }
}
self.addEventListener('push', function(e){
  var d = {};
  try { d = e.data ? e.data.json() : {}; } catch (_) { d = {}; }
  if (!d || typeof d !== 'object') d = {};
  var test = d.test ? 1 : 0;
  var title = (typeof d.t === 'string' && d.t) ? d.t.slice(0, 120) : 'MUSLIM SUPPORT JAPAN';
  var body = (typeof d.b === 'string') ? d.b.slice(0, 200) : '';
  var data = { test: test, k: (typeof d.k === 'number' ? d.k : -1), at: (typeof d.at === 'number' ? d.at : 0) };
  e.waitUntil(Promise.all([
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).catch(function(){ return []; }),
    readNote(), quietNow()
  ]).then(function(got){
    var quiet = got[2] && !test, pre = data.k > 4 && !test;
    // 前ぶれ（番号 5〜9）と、金曜日の知らせ（10）: ふつうの通知。アザーンは鳴らさない。ページにも、伝えない
    if (pre) return self.registration.showNotification(title, { body: body, icon: '/icon-192.png', tag: 'adhan-pre', renotify: !quiet, silent: quiet, data: data });
    var list = got[0], note = quiet ? null : got[1], seen = false, sound = !!note, name = test ? 'adhan-test' : 'adhan';
    list.forEach(function(c){
      var m = null;
      if (c.visibilityState === 'visible') { seen = true; m = { type: 'adhan-push', test: data.test, k: data.k, at: data.at }; if (sound) m.ring = 1; }
      else if (sound && !test) m = { type: 'adhan-bg', k: data.k, at: data.at };   // 通知のほうでアザーンが鳴るときは、裏にあるページには、鳴らさないように伝える（二重に鳴らさない）
      if (m) { try { c.postMessage(m); } catch (_) {} }
    });
    if (sound && !test) note.last = { k: data.k, at: data.at };
    // お祈りの通知は、いつも1つだけ（新しいものが、前のものと入れかわる。「-on」の付いたものと付かないものも、いっしょに残さない）
    var other = self.registration.getNotifications ? self.registration.getNotifications({ tag: sound ? name : name + '-on' }).then(function(l){ l.forEach(function(n){ n.close(); }); }).catch(function(){}) : null;
    return Promise.all([
      self.registration.showNotification(title, { body: body, icon: '/icon-192.png', tag: sound ? name + '-on' : name, renotify: !quiet, silent: quiet || (seen && !sound), data: data }),
      other,
      sound && !test ? writeNote(note) : null
    ]);
  }));
});

// 通知を押したとき: アプリが開いていれば、それを前に出す。なければ、開く（アドレスに、どのお祈りかを付ける）
self.addEventListener('notificationclick', function(e){
  var d = e.notification.data || {};
  e.notification.close();
  var url = '/';
  if (d.test) url = '/?pushtest=1';
  else if (typeof d.at === 'number' && d.at > 0 && d.k >= 0 && d.k <= 4) url = '/?adhan=' + Math.floor(d.k) + '&at=' + Math.floor(d.at);
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function(list){
    for (var i = 0; i < list.length; i++) {
      var c = list[i];
      if ('focus' in c) {
        try { c.postMessage({ type: 'adhan-open', test: d.test ? 1 : 0, k: d.k, at: d.at }); } catch (_) {}
        return c.focus();
      }
    }
    return self.clients.openWindow(url);
  }));
});
