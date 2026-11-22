// Service worker de la tarjeta del cliente.
// - La API (otro origen) nunca se cachea: los sellos siempre se piden al servidor.
// - La caja (/caja) y el panel (/panel) siempre van a la red.
// - La página va primero a la red y, sin internet, muestra la última copia guardada.
// - Los archivos con nombre único (/assets/...) se guardan la primera vez y se reutilizan.
const CACHE = "puntofiel-v1";

self.addEventListener("install", (evento) => {
  evento.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.add("/"))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (evento) => {
  evento.waitUntil(
    caches
      .keys()
      .then((nombres) => Promise.all(nombres.filter((n) => n !== CACHE).map((n) => caches.delete(n))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (evento) => {
  const peticion = evento.request;
  if (peticion.method !== "GET") return;

  const url = new URL(peticion.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/caja") || url.pathname.startsWith("/panel")) return;

  if (peticion.mode === "navigate") {
    evento.respondWith(
      fetch(peticion)
        .then((respuesta) => {
          if (respuesta.ok) {
            const copia = respuesta.clone();
            caches.open(CACHE).then((cache) => cache.put("/", copia));
          }
          return respuesta;
        })
        .catch(() => caches.match("/")),
    );
    return;
  }

  evento.respondWith(
    caches.match(peticion).then(
      (guardada) =>
        guardada ||
        fetch(peticion).then((respuesta) => {
          if (respuesta.ok && url.pathname.startsWith("/assets/")) {
            const copia = respuesta.clone();
            caches.open(CACHE).then((cache) => cache.put(peticion, copia));
          }
          return respuesta;
        }),
    ),
  );
});
