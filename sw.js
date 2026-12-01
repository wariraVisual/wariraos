/* =========================================================
   wariraOS 分割方式 Service Worker（本番）
   - インストール時にシェル（wariraos.html）と先行読み込みアプリを先行キャッシュする
   - apps/*.js は開かれたときに実行時キャッシュへ入り、次回以降はオフラインでも開ける
   - 戦略: cache-first（あればキャッシュを返し、裏でネットワークから更新）
   - シェルやモジュールの構成・版を変えたら CACHE の版数を上げること
     （現在の値には OS バージョン 11.3.6 を含めている。版を上げたらここも合わせる）
   - https（または localhost）で開いたときだけ有効。file:// では登録できない
   ========================================================= */
var CACHE = 'wariraos-11.3.6-split1';
var CORE = ['./', 'wariraos.html', 'apps/notepad.js','apps/todo.js','apps/paint.js','apps/snake.js','apps/g2048.js','apps/memory.js','apps/mines.js','apps/tictac.js','apps/unit.js','apps/passgen.js','apps/timer.js','apps/habit.js','apps/flash.js','apps/quiz.js','apps/markdown.js','apps/bmi.js','apps/color.js','apps/music.js','apps/calendar.js','apps/composer.js','apps/posts.js'];

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(CACHE).then(function (c) { return c.addAll(CORE); })
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (ks) {
      return Promise.all(ks.map(function (k) { if (k !== CACHE) return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET') return;
  var url = e.request.url;
  var cacheable = url.indexOf('wariraos.html') >= 0 ||
                  url.indexOf('/apps/') >= 0 ||
                  url.replace(/\/$/, '').endsWith(self.registration.scope.replace(/\/$/, ''));
  e.respondWith(
    caches.match(e.request).then(function (hit) {
      var net = fetch(e.request).then(function (res) {
        if (res && res.status === 200 && cacheable) {
          var cl = res.clone();
          caches.open(CACHE).then(function (c) { c.put(e.request, cl); });
        }
        return res;
      }).catch(function () { return hit; });
      return hit || net;
    })
  );
});
