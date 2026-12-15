// Service worker de Al Día: guarda los archivos de la app para que funcione sin conexión.
// Solo guarda ARCHIVOS (HTML, CSS, JS, iconos). No puede leer ni tocar localStorage,
// así que las tareas no se ven afectadas.

// Versión de la caché. Súbela (v2, v3...) si añades, quitas o renombras archivos de la lista.
// Al cambiarla, el navegador instala este service worker de nuevo y borra la caché vieja.
const CACHE = "al-dia-v3";

// Archivos de la app (rutas relativas: la web vive en una subcarpeta de GitHub Pages)
const ARCHIVOS = [
  "./",
  "index.html",
  "style.css",
  "app.js",
  "manifest.webmanifest",
  "icons/icon-180.png",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "icons/favicon.ico",
  "icons/icono.svg",
];

// Al instalarse: descarga y guarda todos los archivos
self.addEventListener("install", (evento) => {
  // cache: "reload" → descarga de GitHub, sin usar copias viejas guardadas por el navegador
  const peticiones = ARCHIVOS.map((archivo) => new Request(archivo, { cache: "reload" }));
  evento.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(peticiones)));
  self.skipWaiting(); // activarse ya, sin esperar a que se cierren las pestañas abiertas
});

// Al activarse: borra las cachés de versiones anteriores
self.addEventListener("activate", (evento) => {
  evento.waitUntil(
    caches.keys().then((nombres) =>
      Promise.all(nombres.filter((n) => n !== CACHE).map((n) => caches.delete(n)))
    )
  );
  self.clients.claim(); // controlar ya las páginas abiertas
});

// Cada vez que la app pide un archivo: primero la red, y si no hay conexión, la caché.
// Así, con internet siempre se ve la última versión publicada (aunque no subas CACHE),
// y sin internet la app sigue funcionando con la última copia guardada.
self.addEventListener("fetch", (evento) => {
  if (evento.request.method !== "GET") return;

  evento.respondWith(
    // cache: "no-cache" → pregunta siempre a GitHub si hay versión nueva
    // (sin esto, el navegador podía usar su copia hasta 10 minutos)
    fetch(evento.request.url, { cache: "no-cache" })
      .then((respuesta) => {
        // Guardamos una copia de lo descargado para la próxima vez sin conexión
        if (respuesta.ok && new URL(evento.request.url).origin === location.origin) {
          const copia = respuesta.clone();
          caches.open(CACHE).then((cache) => cache.put(evento.request, copia));
        }
        return respuesta;
      })
      .catch(() =>
        // Sin conexión: buscamos en la caché (ignoreSearch: "index.html?x" también vale)
        caches.match(evento.request, { ignoreSearch: true }).then(
          (guardada) => guardada || caches.match("./")
        )
      )
  );
});
