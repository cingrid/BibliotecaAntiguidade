// Pinakes — service worker: deixa o app abrir sem internet.
// Estratégia "rede primeiro": com internet, sempre busca a versão nova (e atualiza a cópia guardada);
// sem internet, usa a última cópia guardada. Os dados pessoais (/api/) nunca entram neste cache:
// eles ficam no armazenamento do app (pk-cache) e as mudanças na fila (pk-fila).
const VERSAO = "pinakes-v23";
const ARQUIVOS = ["/", "/index.html", "/app.js", "/app.css", "/catalog.json", "/projetos.json", "/manifest.webmanifest", "/icons/favicon.svg", "/fonts/titulo.woff2", "/fonts/instrument-sans.woff2", "/img/base.svg", "/img/louro.svg", "/img/russo.svg", "/img/shake.svg", "/img/fem.svg", "/img/escr.svg", "/img/ingl.svg", "/img/ingl-elmo.svg", "/img/ingl-vitoriana.svg", "/img/ingl-louro.svg", "/img/ingl-renascimento.svg", "/img/ingl-peruca.svg", "/img/ingl-anos20.svg", "/img/ingl-boina.svg", "/img/ingl-fones.svg", "/img/ingl-livros.svg", "/img/bra-camelia.svg", "/img/bra-couro.svg", "/img/bra-faixa.svg", "/img/bra-fones.svg", "/img/bra-livros.svg", "/img/bra-palheta.svg", "/img/bra-peruca.svg", "/img/bra-renda.svg", "/img/bra-tear.svg", "/img/bra-vitoriana.svg", "/img/bra.svg", "/img/lat-lenco.svg", "/img/lat-palha.svg", "/img/lat-peineta.svg", "/img/lat-tear.svg", "/img/lat-veu.svg", "/img/lat.svg", "/img/icone.svg", "/img/icone-p.svg", "/icons/icon-192.png", "/icons/apple-touch-icon.png"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(VERSAO).then((c) => c.addAll(ARQUIVOS)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSAO).map((k) => caches.delete(k)))).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // capas, fontes e APIs de livros: o navegador cuida
  if (url.pathname.startsWith("/api/")) return; // dados pessoais: nunca no cache do service worker
  const chave = req.mode === "navigate" ? "/" : url.pathname;
  e.respondWith(
    fetch(req)
      .then((res) => {
        if (res.ok && res.type === "basic") {
          const copia = res.clone();
          caches.open(VERSAO).then((c) => c.put(chave, copia));
        }
        return res;
      })
      .catch(() => caches.match(chave).then((r) => r || caches.match("/")))
  );
});
