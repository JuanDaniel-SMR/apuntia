// Service worker: guarda la app para usarla sin Internet.
// Las páginas se piden primero a la red (así se ven los cambios nuevos) y, si no hay conexión, salen de la caché.
const CACHE = "apuntia-v36";
const FILES = ["./", "index.html", "manifest.webmanifest", "redes/ftp.html", "redes/dhcp.html", "redes/dns.html", "redes/http.html", "redes/redes.html", "ipe/empleo.html", "ipe/competencias.html", "ipe/emprendimiento.html", "ipe/cliente.html", "ipe/entorno.html", "proyecto/index.html", "twec/css.html", "twec/html.html", "twec/ej-css.js", "twec/q-examen.js", "twec/ej-html.js", "twec/desarrolla.js", "aw/intro.html", "aw/wordpress.html", "sor/linux.html", "sor/scripts.html", "sor/redes-windows.html", "sor/dominio.html", "seg/conceptos.html", "seg/freefilesync.html", "seg/equipos.html", "seg/almacenamiento.html", "assets/practica.js", "assets/ejercicios.js", "assets/explica.js", "assets/quiz.js", "assets/tarjetas.js", "sor/tj-dominio.js", "sor/tj-redeswin.js", "redes/q-redes.js", "redes/q-dhcp.js", "redes/q-dns.js", "redes/q-http.js", "assets/bash.js", "assets/scripts-ej.js", "sor/ej-scripts.js",
  "assets/apuntia.css", "assets/config.js", "assets/sync.js", "assets/fx.js", "icons/icon-192.png", "icons/icon-512.png", "icons/apple-touch-icon.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: "reload" })))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  const fonts = url.host === "fonts.googleapis.com" || url.host === "fonts.gstatic.com";
  if (url.origin !== location.origin && !fonts) return;
  if (fonts) {   // fuentes: de la caché si ya están
    e.respondWith(caches.match(req).then(r => r || fetch(req).then(res => { const cp = res.clone(); caches.open(CACHE).then(c => c.put(req, cp)); return res; })));
    return;
  }
  // no-cache: pregunta siempre al servidor si hay versión nueva (si no, el navegador da la vieja hasta 10 min)
  e.respondWith(fetch(req.mode === "navigate" ? req.url : req, { cache: "no-cache" }).then(res => {
    if (res.ok) { const cp = res.clone(); caches.open(CACHE).then(c => c.put(req, cp)); }
    return res;
  }).catch(() => caches.match(req, { ignoreSearch: true }).then(r => r || caches.match("index.html"))));
});

// Avisos diarios: el servidor de Supabase manda el mensaje y aquí se muestra.
self.addEventListener("push", e => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch (err) { d = { body: e.data && e.data.text() }; }
  e.waitUntil(self.registration.showNotification(d.title || "Apuntia", {
    body: d.body || "¡Vuelve a estudiar un poco hoy!", icon: "icons/icon-192.png", badge: "icons/icon-192.png",
    tag: d.tag || "apuntia-diario", data: { url: d.url || "./" }
  }));
});
self.addEventListener("notificationclick", e => {
  e.notification.close();
  const url = new URL(e.notification.data && e.notification.data.url || "./", self.registration.scope).href;
  e.waitUntil(clients.matchAll({ type: "window", includeUncontrolled: true }).then(ws => {
    const w = ws.find(c => c.url.startsWith(self.registration.scope));
    return w ? w.focus().then(c => c.navigate ? c.navigate(url) : c) : clients.openWindow(url);
  }));
});
