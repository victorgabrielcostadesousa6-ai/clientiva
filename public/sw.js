// Service worker da Clientiva: deixa o app instalável, mostra aviso sem internet e recebe notificações push
const VERSAO = "clientiva-v1";
self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(VERSAO).then((c) => c.add("/offline.html")).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (event) => {
  event.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSAO).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
// Só páginas navegadas ganham a tela de "sem internet"; dados e telas nunca são guardados (cada empresa vê só o seu)
self.addEventListener("fetch", (event) => {
  if (event.request.mode === "navigate") {
    event.respondWith(fetch(event.request).catch(() => caches.match("/offline.html")));
  }
});
self.addEventListener("push", (event) => {
  let d = { titulo: "Clientiva", corpo: "", link: "/" };
  try { d = { ...d, ...event.data.json() }; } catch {}
  event.waitUntil(self.registration.showNotification(d.titulo, { body: d.corpo, icon: "/icone-192.svg", badge: "/icone-192.svg", data: { link: d.link } }));
});
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const link = (event.notification.data && event.notification.data.link) || "/";
  event.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((lista) => {
    for (const c of lista) { if ("focus" in c) { c.navigate(link); return c.focus(); } }
    return self.clients.openWindow(link);
  }));
});
