/* Elarain Admin app (scope /anoir). Shows the new-order notifications and a short offline page.
   It NEVER caches orders, prices, logins or any /api answer: those always come fresh from the server. */
const CACHE = "elarain-admin-v1";
const SHELL = ["/anoir/icon-192.png", "/anoir/apple-touch-icon.png"];

/* iPhone stops notifications for good if a push shows nothing, so ALWAYS show one. */
self.addEventListener("push", (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (err) { d = {}; }
  const title = typeof d.title === "string" && d.title ? d.title.slice(0, 80) : "Nouvelle commande";
  const url = typeof d.url === "string" && d.url.startsWith("/anoir") ? d.url : "/anoir/dashboard";
  e.waitUntil(self.registration.showNotification(title, {
    body: typeof d.body === "string" ? d.body.slice(0, 180) : "Ouvrez Elarain Admin pour voir la commande.",
    icon: "/anoir/icon-192.png",
    badge: "/anoir/icon-192.png",
    tag: typeof d.tag === "string" ? d.tag.slice(0, 40) : "elarain",
    data: { url },
  }));
});

/* Tapping the notification opens (or brings back) the admin app on the right page. */
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || "/anoir/dashboard";
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => {
    for (const c of list) {
      const u = new URL(c.url);
      if (u.origin === location.origin && u.pathname.startsWith("/anoir") && "focus" in c) {
        if ("navigate" in c) c.navigate(url).catch(() => {});
        return c.focus();
      }
    }
    return self.clients.openWindow(url);
  }));
});

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith("elarain-admin-") && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  if (SHELL.includes(url.pathname)) {
    e.respondWith(caches.match(req).then((hit) => hit || fetch(req)));
    return;
  }
  if (req.mode === "navigate") {
    e.respondWith(fetch(req).catch(() => new Response(
      '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
      '<body style="margin:0;background:#0F0F14;color:#F4F2EE;font:16px -apple-system,system-ui,sans-serif;display:grid;place-items:center;height:100vh;text-align:center;padding:24px">' +
      '<div><img src="/anoir/icon-192.png" width="76" height="76" style="border-radius:20px"><p>Pas de connexion internet.<br>Reconnectez-vous puis réessayez.</p>' +
      '<button onclick="location.reload()" style="padding:12px 22px;border:0;border-radius:12px;background:linear-gradient(135deg,#FF7A59,#7A2C8C);color:#fff;font-weight:600;font-size:15px">Réessayer</button></div>',
      { headers: { "Content-Type": "text/html; charset=utf-8" } })));
  }
});
