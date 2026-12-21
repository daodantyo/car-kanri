// 最小のService Worker(キャッシュしない=常に最新を表示)
self.addEventListener('install', function(e){ self.skipWaiting(); });
self.addEventListener('activate', function(e){ self.clients.claim(); });
self.addEventListener('fetch', function(e){ /* ネットワークにそのまま任せる */ });

// ====== お祈りの時間の通知（2026-12-21） ======
// サーバー（/api/push-run）から届いた知らせを、スマホの通知にして出す。アプリを閉じていても、動く。
// 届くもの: { t:題, b:本文, k:お祈りの番号（0〜4）, at:お祈りの時刻（1970年からの分） }。ためしの通知は { t, b, test:1 }
// アプリを見ている最中なら、通知の音は鳴らさず、アプリに知らせる（アプリが、お知らせの帯を出す）。
self.addEventListener('push', function(e){
  var d = {};
  try { d = e.data ? e.data.json() : {}; } catch (_) { d = {}; }
  if (!d || typeof d !== 'object') d = {};
  var test = d.test ? 1 : 0;
  var title = (typeof d.t === 'string' && d.t) ? d.t.slice(0, 120) : 'MUSLIM SUPPORT JAPAN';
  var body = (typeof d.b === 'string') ? d.b.slice(0, 200) : '';
  var data = { test: test, k: (typeof d.k === 'number' ? d.k : -1), at: (typeof d.at === 'number' ? d.at : 0) };
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function(list){
    var seen = false;
    list.forEach(function(c){
      if (c.visibilityState === 'visible') { seen = true; try { c.postMessage({ type: 'adhan-push', test: data.test, k: data.k, at: data.at }); } catch (_) {} }
    });
    return seen;
  }, function(){ return false; }).then(function(seen){
    // お祈りの通知は、いつも1つだけ（新しいものが、前のものと入れかわる）
    return self.registration.showNotification(title, { body: body, icon: '/icon-192.png', tag: test ? 'adhan-test' : 'adhan', renotify: true, silent: !!seen, data: data });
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
