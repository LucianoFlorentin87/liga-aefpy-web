self.addEventListener("push", (event) => {
  const { body, tab } = event.data.json();
  event.waitUntil(
    self.registration.showNotification("Liga AEFPY · Comunidad", {
      body,
      icon: "/logo-liga-aefpy.png",
      data: { tab },
    }),
  );
});
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const tab = event.notification.data?.tab === "torneos" ? "torneos" : "perfil";
  event.waitUntil(self.clients.openWindow("/comunidad#" + tab));
});
