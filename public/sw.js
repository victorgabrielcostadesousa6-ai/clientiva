// Service worker da Clientiva: mostra as notificações recebidas por push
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
