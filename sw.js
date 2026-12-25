// 最小のService Worker(キャッシュしない=常に最新を表示)
self.addEventListener('install', function(e){ self.skipWaiting(); });
self.addEventListener('activate', function(e){ self.clients.claim(); });
self.addEventListener('fetch', function(e){ /* ネットワークにそのまま任せる */ });

// ====== お祈りの時間の通知（2026-12-21） ======
// サーバー（/api/push-run）から届いた知らせを、スマホの通知にして出す。アプリを閉じていても、動く。
// 届くもの: { t:題, b:本文, k:お祈りの番号（0〜4）, at:お祈りの時刻（1970年からの分） }。ためしの通知は { t, b, test:1 }
// アプリを見ている最中なら、通知の音は鳴らさず、アプリに知らせる（アプリが、お知らせの帯を出す）。
// アザーンの音で鳴らせるアプリ（Android の新しい枠）から開いたことがあり、アザーンのスイッチが ON の人には、通知の名前（tag）に「-on」を付ける。
// その名前の通知を、新しい枠が、アザーンの音で鳴らす。ほかの人（ブラウザ・前のアプリ・iPhone・OFF の人）は、今までと、まったく同じ。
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
    readNote()
  ]).then(function(got){
    var list = got[0], note = got[1], seen = false;
    list.forEach(function(c){
      if (c.visibilityState === 'visible') { seen = true; try { c.postMessage({ type: 'adhan-push', test: data.test, k: data.k, at: data.at }); } catch (_) {} }
    });
    var name = test ? 'adhan-test' : 'adhan', sound = !!note && !seen;
    // 通知のほうでアザーンが鳴るときは、裏にあるページには、鳴らさないように伝える（二重に鳴らさない）
    if (sound && !test) {
      list.forEach(function(c){ try { c.postMessage({ type: 'adhan-bg', k: data.k, at: data.at }); } catch (_) {} });
      note.last = { k: data.k, at: data.at };
    }
    // お祈りの通知は、いつも1つだけ（新しいものが、前のものと入れかわる。「-on」の付いたものと付かないものも、いっしょに残さない）
    var other = self.registration.getNotifications ? self.registration.getNotifications({ tag: sound ? name : name + '-on' }).then(function(l){ l.forEach(function(n){ n.close(); }); }).catch(function(){}) : null;
    return Promise.all([
      self.registration.showNotification(title, { body: body, icon: '/icon-192.png', tag: sound ? name + '-on' : name, renotify: true, silent: !!seen, data: data }),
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
