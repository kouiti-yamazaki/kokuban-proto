// オフラインで開くための service worker（試作）
// 中身を直したら VERSION を上げる → 新しい版を入れて、古いキャッシュを消す
const VERSION = "kb-proto-0.0.3"; // index.html の APPVER と合わせる（smoke で確かめる）
const SHELL = ["./", "./index.html", "./manifest.webmanifest", "./icon.svg", "./icon-192.png", "./icon-512.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("kb-proto-") && k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== location.origin) return;
  if (req.mode === "navigate") {
    // 画面はネットが使えれば新しい版、だめならキャッシュの index.html
    // 電波が弱いときに待たされないよう、4秒でキャッシュに切り替える
    const net = fetch(req).then(r => { if (r.ok) { const c = r.clone(); caches.open(VERSION).then(k => k.put("./index.html", c)); } return r; });
    const late = new Promise(ok => setTimeout(ok, 4000)).then(() => caches.match("./index.html"));
    e.respondWith(Promise.race([net, late]).then(r => r || net).catch(() => caches.match("./index.html")));
    return;
  }
  e.respondWith(caches.match(req, { ignoreSearch: true }).then(hit => hit || fetch(req)));
});
