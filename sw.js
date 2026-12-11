/* =========================================================
   wariraOS 分割方式 Service Worker（本番）
   - インストール時にシェル（wariraos.html）と先行読み込みアプリを先行キャッシュする
     （1件失敗しても全体が止まらないよう、個別に失敗を許容する）
   - HTML（ナビゲーション）と version.json は network-first
     （更新通知と実物のズレを防ぐ。失敗したときだけキャッシュを返す）
   - apps/*.js は開かれたときに実行時キャッシュへ入り、次回以降はオフラインでも開ける
     （cache-first + 裏でネットワークから更新）
   - 旧バージョンのキャッシュ（単体時代の 'wariraos-pwa-v1' を含む）は activate で全削除し、
     skipWaiting + clients.claim で即時に引き継ぐ
   - シェルやモジュールの構成・版を変えたら CACHE の版数を上げること
     （現在の値には OS バージョン 11.6.6 を含めている。版を上げたらここも合わせる）
   - https（または localhost）で開いたときだけ有効。file:// では登録できない
   ========================================================= */
var CACHE = 'wariraos-12.6.6-split1';
var CORE = ['./', 'wariraos.html', 'index.html', 'icon-192.png', 'icon-512.png', 'manifest.webmanifest', 'apps/notepad.js','apps/todo.js','apps/paint.js','apps/snake.js','apps/g2048.js','apps/memory.js','apps/mines.js','apps/tictac.js','apps/unit.js','apps/passgen.js','apps/timer.js','apps/habit.js','apps/flash.js','apps/quiz.js','apps/markdown.js','apps/bmi.js','apps/color.js','apps/music.js','apps/calendar.js','apps/composer.js','apps/posts.js'];

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(CACHE).then(function (c) {
      return Promise.all(CORE.map(function (u) {
        return c.add(u).catch(function () {});
      }));
    }).then(function () { return self.skipWaiting(); })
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
  var isNav = e.request.mode === 'navigate' ||
              /(^|\/)(wariraos\.html|index\.html)$/.test(url.split('?')[0]) ||
              url.replace(/\/$/, '') === self.registration.scope.replace(/\/$/, '');
  var isVersion = url.indexOf('version.json') >= 0;

  /* ナビゲーションと version.json: network-first（失敗時のみキャッシュ） */
  if (isNav || isVersion) {
    e.respondWith(
      fetch(e.request).then(function (res) {
        if (res && res.status === 200) {
          var cl = res.clone();
          caches.open(CACHE).then(function (c) { c.put(e.request, cl); });
        }
        return res;
      }).catch(function () {
        return caches.match(e.request);
      })
    );
    return;
  }

  var cacheable = url.indexOf('/apps/') >= 0;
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
