"use strict";
/* Pinakes — app pessoal de projetos de leitura.
   Dados: catalog.json (catálogo fixo) + /api/dados (marcações, notas, livros, projetos, trilhas e perfil).
   Segurança no cliente: todo texto passa por esc(); só URLs https entram em <img>; sem HTML vindo de fora. */
(() => {
const $ = (s, r = document) => r.querySelector(s);
const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const safeUrl = u => /^https:\/\/[^\s"'<>]+$/.test(String(u || "")) ? String(u) : "";
const safeImg = u => /^data:image\/(jpeg|webp|png);base64,[A-Za-z0-9+/=]+$/.test(String(u || "")) ? String(u) : safeUrl(u);
const plural = (n, a, b) => n + " " + (n === 1 ? a : b);
const today = () => { const d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); };
const fmtD = s => s ? s.split("-").reverse().join("/") : "";
const ANO = String(new Date().getFullYear());
const newId = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const norm = x => String(x || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const ls = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} }, del: k => { try { localStorage.removeItem(k); } catch (e) {} } };

/* ---------- ícones ---------- */
const UI = {
  projetos: "M4 9h16M12 3L3 8v1h18V8zM6 9v9M10 9v9M14 9v9M18 9v9M3 20h18",
  curso: "M2 9l10-5 10 5-10 5zM6 11v5c3 3 9 3 12 0v-5M22 9v6",
  camera: "M4 8h3l2-3h6l2 3h3v11H4zM12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8z",
  check: "M5 12l5 5 9-10", grafico: "M4 20h16M7 16v-4M12 16V7M17 16v-7",
  inicio: "M4 20V10l8-6 8 6v10h-5v-6H9v6z", buscar: "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4", add: "M12 5v14M5 12h14",
  notas: "M7 7h4v4c0 3-2 5-4 6M15 7h4v4c0 3-2 5-4 6", perfil: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c1-4 4.5-6 8-6s7 2 8 6",
  compras: "M6 8h12l-1 12H7zM9 8a3 3 0 0 1 6 0", estante: "M3 20h18M5 20V7h4v13M11 20V4h4v16M17 20V9h3v11", back: "M15 5l-7 7 7 7", next: "M9 5l7 7-7 7", x: "M6 6l12 12M18 6L6 18",
  gear: "M12.2 2h-.4a2 2 0 0 0-2 2v.2a2 2 0 0 1-1 1.7l-.4.3a2 2 0 0 1-2 0l-.2-.1a2 2 0 0 0-2.7.7l-.2.4a2 2 0 0 0 .7 2.7l.2.1a2 2 0 0 1 1 1.7v.5a2 2 0 0 1-1 1.7l-.2.1a2 2 0 0 0-.7 2.7l.2.4a2 2 0 0 0 2.7.7l.2-.1a2 2 0 0 1 2 0l.4.3a2 2 0 0 1 1 1.7v.2a2 2 0 0 0 2 2h.4a2 2 0 0 0 2-2v-.2a2 2 0 0 1 1-1.7l.4-.3a2 2 0 0 1 2 0l.2.1a2 2 0 0 0 2.7-.7l.2-.4a2 2 0 0 0-.7-2.7l-.2-.1a2 2 0 0 1-1-1.7v-.5a2 2 0 0 1 1-1.7l.2-.1a2 2 0 0 0 .7-2.7l-.2-.4a2 2 0 0 0-2.7-.7l-.2.1a2 2 0 0 1-2 0l-.4-.3a2 2 0 0 1-1-1.7V4a2 2 0 0 0-2-2zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z", sol: "M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4",
  edit: "M4 20h4L19 9l-4-4L4 16zM14 6l4 4", lock: "M6 11h12v9H6zM8 11V8a4 4 0 0 1 8 0v3", down: "M12 4v11M7 10l5 5 5-5M5 20h14",
  up: "M12 20V9M7 14l5-5 5 5M5 4h14", copy: "M8 8h11v12H8zM5 16V4h11", img: "M4 5h16v14H4zM4 15l5-5 5 5 3-3 3 3", out: "M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10",
  moon: "M20 14A8 8 0 0 1 10 4a8 8 0 1 0 10 10z", scan: "M4 7V5a1 1 0 0 1 1-1h2M17 4h2a1 1 0 0 1 1 1v2M20 17v2a1 1 0 0 1-1 1h-2M7 20H5a1 1 0 0 1-1-1v-2M8 8v8M11 8v8M14 8v8M17 8v8",
  trash: "M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13", wifi: "M3 3l18 18M8.5 16.5a5 5 0 0 1 7 0M5 13a10 10 0 0 1 5-2.7M19 13a10 10 0 0 0-2.2-1.6M12 20h.01"
};
const PICON = {
  ant: "M14 52h36M18 52V26M26 52V26M38 52V26M46 52V26M12 26h40L32 14z", esc: "M44 12L22 46l-4 8 8-4 34-22zM18 54h28",
  sha: "M12 46h40M14 46l-4-24 12 10 10-16 10 16 12-10-4 24", casa: "M10 30L32 12l22 18M16 26v26h32V26M28 52V38h8v14",
  estrela: "M32 10l6 14 15 1-12 10 4 15-13-8-13 8 4-15-12-10 15-1z", onda: "M8 26c6-6 10-6 16 0s10 6 16 0 10-6 16 0M8 40c6-6 10-6 16 0s10 6 16 0 10-6 16 0",
  livro: "M10 14h18a4 4 0 0 1 4 4v32a4 4 0 0 0-4-4H10zM54 14H36a4 4 0 0 0-4 4v32a4 4 0 0 1 4-4h18z", globo: "M32 54a22 22 0 1 0 0-44 22 22 0 0 0 0 44zM10 32h44M32 10c7 7 7 37 0 44M32 10c-7 7-7 37 0 44"
};
const CORES = ["#6D3DF2", "#CFB8FF", "#FF4B2B", "#FFB81C", "#FF9CCB", "#1A7A62", "#2F6BFF", "#1F0B3D"];
const svg = (d, cls = "") => `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"></path></svg>`;
const psvg = (k, cls = "") => `<svg class="${cls}" viewBox="0 0 64 64" aria-hidden="true"><path d="${PICON[k] || PICON.livro}"></path></svg>`;
const logo = size => `<img class="logo" src="/img/${size < 60 ? "icone-p" : "icone"}.svg" width="${size}" height="${size}" alt="Pinakes">`;
/* Texto escuro ou branco sobre uma cor, o que tiver mais contraste. */
const tinta = c => { const l = [1, 3, 5].map(i => { const v = parseInt(String(c).slice(i, i + 2), 16) / 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }), y = .2126 * l[0] + .7152 * l[1] + .0722 * l[2]; return 1.05 / (y + .05) >= 4.4 ? "#FFFFFF" : "#1F0B3D"; };
const vc = c => "--c:" + esc(c) + ";--cf:" + tinta(c);
/* Roupa da menina em cada projeto: desenho, cor de fundo e cor da roupa (que continua na seção de baixo). */
const ROUPA = { antiguidade: ["louro", "#CFB8FF", "#FFFFFF"], shakespeare: ["shake", "#1A7A62", "#1F0B3D"], feminismo: ["fem", "#6D3DF2", "#FFB81C"], escritoras: ["escr", "#FF4B2B", "#6D3DF2"], russos: ["russo", "#FFB81C", "#6D3DF2"], inglesa: ["ingl", "#2F6BFF", "#FF4B2B"], latina: ["lat", "#0FB5A6", "#FF4B2B"], brasileira: ["bra", "#B6E34B", "#6D3DF2"] };
const roupaDe = p => !p ? ["base", "#6D3DF2", "#FFB81C"] : ROUPA[p.id] || (/russ/i.test(p.nome || "") ? ROUPA.russos : ["base", p.cor, String(p.cor).toUpperCase() === "#FFB81C" ? "#6D3DF2" : "#FFB81C"]);
const menina = (qual, cls = "") => `<img class="menina ${cls}" src="/img/${qual}.svg" alt="" width="520" height="510">`;

/* ---------- estado ---------- */
const API = "/api/dados";
let CAT = [], TRILHAS0 = [], PROJ0 = [], TOKEN = "", syncMsg = "";
const S = { est: {}, notas: {}, extras: {}, projetos: {}, trilhas: {}, perfil: {}, cursos: {}, cnotas: {}, diplomas: {} };
const V = { auth: false, route: ["inicio"], q: {}, st: "", sort: "ord", tipo: {}, ptab: {}, nt: "", ntype: "citacao", err: "", showpw: false, comprasTab: "quero", buscaTipo: "tudo" };
const PREF = { tema: ls.get("pk-tema") || "auto", capas: ls.get("pk-capas") !== "0" };
let ADD = {}, COL = { itens: [] }, TR = null, scan = null, zxingP = null;

const escuro = () => PREF.tema === "escuro" || (PREF.tema === "auto" && matchMedia("(prefers-color-scheme: dark)").matches);
function aplicaTema() {
  const dark = escuro();
  document.documentElement.dataset.theme = dark ? "dark" : "light";
  const m = $('meta[name="theme-color"]'); if (m) m.content = dark ? "#150729" : "#FFFFFF";
}
matchMedia("(prefers-color-scheme: dark)").addEventListener("change", aplicaTema);
aplicaTema();

/* ---------- dados derivados ---------- */
/* O que a pessoa mudou na ficha (título, autoria, projetos, categoria) fica em est e vale por cima do original. */
const ajusta = b => {
  const e = S.est[b.id]; if (!e || !(e.ti || e.au || e.projs || e.trp)) return b;
  const x = { ...b }; if (e.ti) x.ti = e.ti; if (e.au) x.au = e.au; if (e.projs) x.projs = e.projs;
  if (e.trp) { x.trp = { ...b.trp, ...e.trp }; x.sub = ""; }
  return x;
};
/* Apagar não some com os dados: o item ganha a marca "apagado" (a data) e pode voltar em Configurações > Apagados. */
const todos = () => CAT.concat(Object.values(S.extras)).map(ajusta);
const apagadoEm = b => (S.est[b.id] || {}).apagado;
const all = () => todos().filter(b => !apagadoEm(b));
const byId = id => all().find(b => b.id === id);
const stOf = b => { const e = S.est[b.id]; const st = e && ("status" in e) ? e.status : (b.st0 || ""); return st || (e && e.tem ? "Tenho" : ""); };
/* "Tenho" é independente da leitura: um livro pode estar Lendo ou Lido e também na estante (campo tem). */
const temOf = b => { const e = S.est[b.id] || {}; return stOf(b) === "Tenho" || e.tem === true; };
const projsOf = b => Array.isArray(b.projs) ? b.projs : ["antiguidade"]; // livros antigos (sem projs) eram da Antiguidade
const todosProjetos = () => {
  const m = new Map();
  PROJ0.forEach((p, i) => m.set(p.id, { ...p, ord: i, fixo: true }));
  Object.values(S.projetos).forEach(p => { if (p && p.id) m.set(p.id, { ...(m.get(p.id) || {}), ...p }); });
  m.forEach(p => { if (!/^#[0-9A-Fa-f]{6}$/.test(p.cor || "")) p.cor = "#6D3DF2"; if (!p.corEsc) p.cor = roupaDe(p)[1]; if (!PICON[p.icone]) p.icone = "livro"; if (!["cat", "autor", "nenhum"].includes(p.org)) p.org = "cat"; });
  return [...m.values()].sort((a, b) => (a.ord ?? 99) - (b.ord ?? 99) || (a.ts || 0) - (b.ts || 0));
};
const projetos = () => todosProjetos().filter(p => !p.apagado);
const proj = id => projetos().find(p => p.id === id);
/* O Pinakes é dos projetos: Início, Estante e contagens olham só livros que estão em algum projeto. */
const emProjeto = b => projsOf(b).some(proj);
const dosProjetos = () => { const P = new Set(projetos().map(p => p.id)); return all().filter(b => projsOf(b).some(x => P.has(x))); };
const livrosDe = pid => all().filter(b => projsOf(b).includes(pid));
/* Livro adicionado pelo app não tem tipo: conta como fonte, para não sumir das categorias. */
/* tpp: o mesmo livro pode ter outro tipo em outro projeto. */
const tpOf = (b, pid) => (b.tpp && b.tpp[pid]) || b.tp || "F";
/* cats: ordem fixa das categorias de um projeto (opcional); as que não estão na lista vão para o fim. */
const ordemCats = (p, G) => { const i = k => { const n = (p.cats || []).indexOf(k); return n < 0 ? 999 : n; }; return p.cats ? G.sort((x, y) => i(x[0]) - i(y[0])) : G; };
const catOf = (b, pid) => (b.trp && b.trp[pid]) || b.tr || "Sem categoria";
/* Livros em leitura, do começado há menos tempo para o mais antigo. */
const lendoDe = L => L.filter(b => stOf(b) === "Lendo").sort((a, b) => String((S.est[b.id] || {}).ini || "").localeCompare(String((S.est[a.id] || {}).ini || "")));
/* Projeto com "epocas": o desenho da menina muda conforme a divisão do livro (sem livro, vale o que está em leitura). */
const desenhoDe = (p, b) => { const D = roupaDe(p)[0]; if (!p || !p.epocas) return D; const x = b || lendoDe(livrosDe(p.id))[0]; return (x && p.epocas[catOf(x, p.id)]) || D; };
/* A versão salva pela pessoa vale por cima da trilha que veio pronta (mesmo id). */
const todasTrilhas = () => {
  const m = new Map(TRILHAS0.map(t => [t.id, { ...t, proj: t.proj || "antiguidade" }]));
  Object.values(S.trilhas).forEach(t => { if (t && t.id) m.set(t.id, { ...(m.get(t.id) || {}), ...t }); });
  return [...m.values()].filter(t => Array.isArray(t.itens));
};
const trilhas = pid => todasTrilhas().filter(t => !t.apagada && (!pid || t.proj === pid));
const trilha = id => trilhas().find(t => t.id === id);
const corDe = b => { const cc = (S.est[b.id] || {}).capaCor; if (/^#[0-9a-f]{6}$/i.test(cc || "")) return cc; const p = proj(projsOf(b)[0]); return p ? p.cor : "#5B4B78"; };
/* Capa escolhida à mão: cor lisa (capaCor) ou imagem enviada (capaImg) ganham da capa da edição. */
const capaDe = b => { const e = S.est[b.id] || {}; return e.capaCor ? "" : safeImg(e.capaImg) || safeUrl(e.capa || b.capa); };
const contar = L => { const c = { Lido: 0, Lendo: 0, Tenho: 0, Quero: 0, Tem: 0 }; L.forEach(b => { const s = stOf(b); if (s in c) c[s]++; if (temOf(b)) c.Tem++; }); return c; };
const semLer = () => dosProjetos().filter(b => temOf(b) && stOf(b) !== "Lido").sort((a, b) => (stOf(a) === "Lendo" ? 0 : 1) - (stOf(b) === "Lendo" ? 0 : 1) || a.ti.localeCompare(b.ti, "pt"));
const lidosSemTenho = () => all().filter(b => stOf(b) === "Lido" && !temOf(b)).sort((a, b) => a.ti.localeCompare(b.ti, "pt"));
const lidosAno = () => dosProjetos().filter(b => stOf(b) === "Lido" && String((S.est[b.id] || {}).fim || "").startsWith(ANO));
const perfil = () => Object.assign({ nome: "Ingrid", usuario: "", bio: "", meta: 0, mostrarMeta: true }, S.perfil.me || {});

/* ---------- servidor ---------- */
/* Sessão: a senha só é enviada uma vez para /api/sessao, que devolve um token assinado (30 dias).
   O aparelho guarda só o token em pk-sess. */
const SESS = "/api/sessao", LIVROS = "/api/livros";
function guardaToken(t) { if (t && typeof t.token === "string") { TOKEN = t.token; ls.set("pk-sess", JSON.stringify({ token: t.token, exp: t.exp })); } }
function lerSessao() { try { const o = JSON.parse(ls.get("pk-sess") || "null"); return o && typeof o.token === "string" && (!o.exp || o.exp * 1000 > Date.now()) ? o.token : ""; } catch (e) { return ""; } }
async function abrirSessao(senha) {
  const r = await fetch(SESS, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ senha }) });
  if (!r.ok) { const e = new Error("http"); e.code = r.status; throw e; }
  guardaToken(await r.json());
}
async function api(method, body, url = API) {
  const r = await fetch(url, { method, headers: { "content-type": "application/json", authorization: "Bearer " + TOKEN }, body: body ? JSON.stringify(body) : undefined });
  if (!r.ok) { const e = new Error("http"); e.code = r.status; throw e; }
  return r.json();
}
const cache = () => ls.set("pk-cache", JSON.stringify(S));

/* Fila de mudanças: cada gravação entra em pk-fila (no aparelho) e é enviada quando houver internet.
   Se a mesma coisa mudar de novo antes do envio, vale só a última versão. */
let FILA = {}; try { FILA = JSON.parse(ls.get("pk-fila") || "{}") || {}; } catch (e) { FILA = {}; }
const salvaFila = () => ls.set("pk-fila", JSON.stringify(FILA));
const pendentes = () => Object.keys(FILA).length;
function aplicaFila() { for (const k in FILA) { const { coll, id, value } = FILA[k]; if (!S[coll]) continue; if (value === null) delete S[coll][id]; else { S[coll][id] = value; if (coll !== "est" && coll !== "perfil" && value && typeof value === "object") value.id = id; } } }
let enviando = false, tentaDeNovo;
async function enviaFila() {
  if (enviando || !TOKEN || !V.auth) return;
  enviando = true; clearTimeout(tentaDeNovo);
  try {
    for (const k of Object.keys(FILA)) {
      const item = FILA[k], json = JSON.stringify(item.value);
      try { await api("POST", { coll: item.coll, id: item.id, value: item.value }); }
      catch (e) {
        if (e.code === 401) { enviando = false; return sessaoTerminou(); }
        if (e.code === 400 || e.code === 413) { delete FILA[k]; salvaFila(); toast("Uma mudança foi recusada pelo servidor (grande demais ou inválida)"); continue; }
        syncMsg = "offline"; render(); tentaDeNovo = setTimeout(enviaFila, 30000); return;
      }
      if (FILA[k] && JSON.stringify(FILA[k].value) === json) { delete FILA[k]; salvaFila(); }
    }
    if (syncMsg) { syncMsg = ""; render(); }
  } finally { enviando = false; }
  if (pendentes()) enviaFila();
}
addEventListener("online", () => enviaFila());
document.addEventListener("visibilitychange", () => { if (!document.hidden && pendentes()) enviaFila(); });

async function pull() {
  const d = await api("GET");
  if (d._sessao) guardaToken(d._sessao);
  Object.keys(S).forEach(k => { S[k] = d[k] || {}; for (const id in S[k]) if (S[k][id] && typeof S[k][id] === "object" && k !== "est" && k !== "perfil") S[k][id].id = id; });
  aplicaFila();
  syncMsg = pendentes() ? "offline" : ""; cache(); render();
  if (pendentes()) enviaFila();
}
function put(coll, id, obj) {
  if (obj === null) delete S[coll][id]; else S[coll][id] = obj;
  FILA[coll + "/" + id] = { coll, id, value: obj === null ? null : obj }; salvaFila();
  cache(); render(); enviaFila();
}
const setEst = (id, patch) => put("est", id, Object.assign({}, S.est[id] || {}, patch));

/* ---------- navegação ---------- */
function go(...route) { const h = "#" + route.map(encodeURIComponent).join("/"); if (location.hash !== h) { indo = true; location.hash = h; } else { V.route = route; render(); } }
function readHash() { const h = location.hash.slice(1); V.route = h ? h.split("/").map(decodeURIComponent) : ["inicio"]; }
/* Abrir uma tela começa no topo; voltar devolve a pessoa para onde estava (página e fileiras de capas). */
let indo = false; const LUGAR = {};
if ("scrollRestoration" in history) history.scrollRestoration = "manual";
const fileiras = () => [...document.querySelectorAll("#main .rola,#main .chips,#main .hscroll,#main .pgrid")];
addEventListener("hashchange", () => { LUGAR[V.route.join("/")] = { y: scrollY, x: fileiras().map(f => f.scrollLeft) };
  stopScan(); edFecha(); lvFecha(); if (fechaConfirma) fechaConfirma(false); readHash(); render();
  const p = indo ? null : LUGAR[V.route.join("/")]; indo = false; if (p) fileiras().forEach((f, i) => { if (p.x[i]) f.scrollLeft = p.x[i]; }); scrollTo(0, p ? p.y : 0); if (V.route[0] === "colocar" && V.auth) startScan(); });
const back = () => history.length > 1 ? history.back() : go("inicio");
const TAB_OF = { inicio: "inicio", projetos: "projetos", projeto: "projetos", lista: "projetos", trilhas: "projetos", trilha: "projetos", livro: "projetos", buscar: "buscar", adicionar: "add", notas: "notas", perfil: "perfil", "perfil-editar": "perfil", config: "config", compras: "perfil", "sem-projeto": "fisica", "projeto-novo": "projetos", "projeto-editar": "projetos", "trilha-editar": "projetos", estante: "perfil", fisica: "fisica", colocar: "fisica", "marcar-tenho": "config", apagados: "config", cursos: "cursos", curso: "cursos", "curso-editar": "cursos", "curso-livros": "cursos", cnota: "cursos", mural: "cursos", diploma: "cursos", "diploma-editar": "cursos" };

let toastT;
function toast(m) { const t = $("#toast"); t.innerHTML = `<i></i>${esc(m)}`; t.classList.add("on"); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("on"), 2400); }

/* ---------- peças de interface ---------- */
/* Livro sem foto: capa ilustrada. Cores e desenho saem do id, então são sempre os mesmos para o mesmo livro. */
const PAL = [["#FF4B2B", "#1F0B3D", "#FFB81C", "#1F0B3D"], ["#6D3DF2", "#FFFFFF", "#FF9CCB", "#FFB81C"], ["#FFB81C", "#1F0B3D", "#FF4B2B", "#6D3DF2"], ["#1F0B3D", "#FFFFFF", "#6D3DF2", "#FF9CCB"], ["#FF9CCB", "#1F0B3D", "#FF4B2B", "#FFFFFF"], ["#1A7A62", "#FFFFFF", "#FFB81C", "#1F0B3D"], ["#CFB8FF", "#1F0B3D", "#6D3DF2", "#FF4B2B"]];
const MOT = [
  ['M8 100V54A42 42 0 0 1 92 54V100Z', 'M32 100V58A18 18 0 0 1 68 58V100Z'],
  ['M50 6A30 30 0 1 1 49.9 6Z', 'M0 60Q12.500 46 25 60T50 60T75 60T100 60V100H0Z'],
  ['M0 56Q50 -4 100 56Q50 116 0 56Z', 'M50 34A22 22 0 1 1 49.9 34Z'],
  ['M-6 100L32 24L70 100Z', 'M34 100L72 8L110 100Z'],
  ['M34 4H66V13Q61 20 66 29Q95 44 84 72Q75 90 61 95V100H39V95Q25 90 16 72Q5 44 34 29Q39 20 34 13Z', 'M12 48H88V62H12Z'],
  ['M0 0H50A50 50 0 0 1 0 50ZM50 50H100A50 50 0 0 1 50 100Z', 'M50 0H100V50A50 50 0 0 1 50 0ZM0 50A50 50 0 0 1 50 100H0Z'],
  ['M50 4L98 34H2ZM8 40H22V90H8ZM32 40H46V90H32ZM56 40H70V90H56ZM80 40H94V90H80Z', 'M0 90H100V100H0ZM50 14A8 8 0 1 1 49.9 14Z'],
  ['M8 90L0 26L28 52L50 10L72 52L100 26L92 90Z', 'M8 82H92V100H8Z'],
  ['M22 6Q8 50 26 78Q50 104 74 78Q92 50 78 6L66 10Q76 48 62 66Q50 76 38 66Q24 48 34 10Z', 'M44 20H47V74H44ZM53 20H56V74H53ZM24 18H76V26H24Z']
];
const hashId = id => { let h = 7; for (const c of String(id)) h = (h * 31 + c.charCodeAt(0)) >>> 0; h ^= h >>> 15; return Math.imul(h, 2654435761) >>> 0; };
/* evita: cores em volta da capa (fundo e roupa), para ela não sumir. */
const arteDe = (id, cor, evita) => { const h = hashId(id), k0 = h % PAL.length, k = [0, 3, 6, 2].map(n => (k0 + n) % PAL.length).find(n => ![].concat(evita || []).includes(PAL[n][0])), [bg, fg, m1, m2] = PAL[k], [d1, d2] = MOT[(h >>> 8) % MOT.length];
  if (!cor) return { bg, fg, m1, m2, d1, d2 };
  const m = ["#FFB81C", "#FF4B2B", "#1F0B3D", "#FFFFFF"].filter(x => x !== String(cor).toUpperCase()); return { bg: cor, fg: tinta(cor), m1: m[0], m2: m[1], d1, d2 }; };
const desenho = a => `<svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMax meet" aria-hidden="true"><path d="${a.d1}" fill="${a.m1}"></path><path d="${a.d2}" fill="${a.m2}"></path></svg>`;
function arteCapa(id, ti, au, cor, mini, evita) {
  const a = arteDe(id, cor, evita), t = String(ti || "?").split(/\s*[(:;]/)[0] || String(ti), m = Math.max(...t.split(/[\s-]+/).map(x => x.length)), fs = Math.min(t.length > 44 ? 10.5 : t.length > 30 ? 12 : t.length > 20 ? 14 : t.length > 11 ? 17 : 22, 200 / m);
  return `<span class="arte${mini ? " mini" : ""}" style="background:${esc(a.bg)};color:${a.fg}">${mini ? "" : `<b style="font-size:${fs.toFixed(1)}cqw">${esc(t)}</b><small>${esc(String(au || "").split(/[,;(]/)[0])}</small>`}${desenho(a)}</span>`;
}
function cover(b, w, h, evita) {
  const url = capaDe(b), cor = (S.est[b.id] || {}).capaCor, c = /^#[0-9a-f]{6}$/i.test(cor || "") ? cor : "", mini = w <= 64;
  return `<span class="cover" style="width:${w}px;height:${h}px"${url ? ` data-i="${esc(b.id)}" data-t="${esc(b.ti)}" data-u="${esc(b.au)}"${mini ? ` data-m="1"` : ""}` : ""}>${url ? `<img src="${esc(url)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : arteCapa(b.id, b.ti, b.au, c, mini, evita)}</span>`;
}
/* Capa que é botão, usada nas fileiras. */
const capaBt = (b, w = 122, acao = "livro", evita = "") => { const s = stOf(b), p = s === "Lido" || s === "Lendo" ? s : ""; return `<button class="capabt" data-a="${acao}" data-id="${esc(b.id)}" aria-label="${esc([b.ti, b.au, p].filter(Boolean).join(", "))}">${cover(b, w, Math.round(w * 1.5), evita)}${p ? `<span class="selo">${p}</span>` : ""}</button>`; };
const retrato = (qual, dentro = "") => `<div class="retrato">${menina(qual)}${dentro}</div>`;
const pill = s => s ? `<span class="pill ${esc(s)}">${esc(s)}</span>` : "";
/* Progresso de leitura: páginas (pag de pags) ou porcentagem direta (pmodo "pct", para e-book e audiolivro). */
const progOf = b => {
  const e = S.est[b.id] || {}, s = stOf(b);
  if (s === "Lido") return { pct: 100, pag: e.pags || 0, pags: e.pags || 0, modo: e.pmodo || "pag" };
  const modo = e.pmodo === "pct" ? "pct" : "pag";
  if (modo === "pct") return e.pct ? { pct: Math.max(0, Math.min(100, +e.pct)), modo } : null;
  if (e.pag && e.pags) return { pct: Math.min(100, Math.round(e.pag / e.pags * 100)), pag: +e.pag, pags: +e.pags, modo };
  if (e.pag) return { pct: null, pag: +e.pag, pags: 0, modo };
  return null;
};
const progTxt = pr => !pr ? "" : pr.modo === "pct" || !pr.pag ? (pr.pct != null ? pr.pct + "%" : "") : `pág. ${pr.pag}${pr.pags ? " de " + pr.pags : ""}${pr.pct != null ? " · " + pr.pct + "%" : ""}`;
const pills = b => { const s = stOf(b), pr = s === "Lendo" ? progOf(b) : null;
  const p1 = s === "Lendo" && pr && pr.pct != null ? `<span class="pill Lendo">Lendo · ${pr.pct}%</span>` : pill(s);
  return (s && s !== "Tenho" && temOf(b) ? `<span class="pills">${p1}${pill("Tenho")}</span>` : p1); };
function salvaProg(id, patch) {
  const b = byId(id); if (!b) return;
  const e0 = S.est[id] || {}, p = Object.assign({}, patch), hoje = today();
  if (stOf(b) !== "Lendo" && stOf(b) !== "Lido") { p.status = "Lendo"; p.tem = temOf(b); if (!e0.ini) p.ini = hoje; }
  const novo = Object.assign({}, e0, p), pr = (() => { const tmp = S.est[id]; S.est[id] = novo; const r = progOf(b); S.est[id] = tmp; return r; })();
  const hist = (Array.isArray(e0.hist) ? e0.hist : []).filter(h => h && h[0] !== hoje);
  hist.push([hoje, novo.pmodo === "pct" ? 0 : +novo.pag || 0, pr && pr.pct != null ? pr.pct : 0]);
  p.hist = hist.slice(-30);
  setEst(id, p);
  if (pr && pr.pct >= 100 && stOf(b) !== "Lido") toast("Chegou ao fim! Toque em “Lido” para concluir."); else toast("Progresso salvo" + (pr && pr.pct != null ? " · " + pr.pct + "%" : ""));
}
function progCard(b) {
  const e = S.est[b.id] || {}, s = stOf(b), pr = progOf(b), modo = e.pmodo === "pct" ? "pct" : "pag", id = esc(b.id);
  if (s !== "Lendo" && s !== "Lido" && !pr && !V.progAberto) return `<button class="card between progopen" data-a="progabre" style="margin-top:8px;padding:12px 16px;width:100%;color:var(--ink);text-align:left"><span><b style="font-size:15px">Registrar progresso</b><br><span class="small muted">Página em que você está ou porcentagem</span></span>${svg(UI.next, "i")}</button>`;
  const h = Array.isArray(e.hist) ? e.hist : [], ult = h[h.length - 1], ant = h[h.length - 2];
  let delta = "";
  if (ult && ant && modo === "pag" && ult[1] > ant[1]) delta = `+${ult[1] - ant[1]} páginas desde ${fmtD(ant[0])}`;
  else if (ult && ant && ult[2] > ant[2]) delta = `+${ult[2] - ant[2]}% desde ${fmtD(ant[0])}`;
  const pct = pr && pr.pct != null ? pr.pct : null;
  return `<div class="card prog" style="margin-top:8px;padding:14px 16px">
  <div class="between"><span class="small muted" style="font-weight:600">Progresso</span><b class="disp" style="font-size:26px;color:var(--acc)">${pct != null ? pct + "%" : "—"}</b></div>
  <span class="bar" style="height:10px;margin-top:8px"><i style="width:${pct || 0}%;background:var(--acc)"></i></span>
  ${s === "Lido" ? `<p class="small muted" style="margin:8px 0 0">Livro concluído${e.pags ? " · " + e.pags + " páginas" : ""}.</p>` : `
  <div class="seg small" style="margin-top:12px">${[["pag", "Páginas"], ["pct", "Porcentagem"]].map(([k, n]) => `<button data-a="pmodo" data-id="${id}" data-v="${k}" aria-pressed="${modo === k}">${n}</button>`).join("")}</div>
  ${modo === "pag" ? `<div class="pgrow"><label class="field">Estou na página<input type="number" inputmode="numeric" min="0" max="20000" data-a="prog" data-id="${id}" data-k="pag" value="${e.pag || ""}" placeholder="0"></label><span class="muted" style="padding-bottom:14px">de</span><label class="field">Total de páginas<input type="number" inputmode="numeric" min="1" max="20000" data-a="prog" data-id="${id}" data-k="pags" value="${e.pags || ""}" placeholder="${e.pagsSug ? "≈ " + +e.pagsSug : "ex.: 320"}"></label></div>
  ${!e.pags && e.pagsSug ? `<button class="link" data-a="usasug" data-id="${id}" style="padding:0;min-height:32px">Usar ${+e.pagsSug} páginas (Open Library; confira se é a sua edição)</button>` : ""}
  <div class="pgmais">${[1, 10, 25, 50].map(n => `<button class="chip" data-a="progmais" data-id="${id}" data-n="${n}">+${n} pág.</button>`).join("")}</div>`
  : `<div class="pgrow"><label class="field" style="flex:1">Quanto já li (%)<input type="range" min="0" max="100" step="1" data-a="prog" data-id="${id}" data-k="pct" value="${e.pct || 0}" aria-label="Porcentagem lida"></label><label class="field" style="width:96px">&nbsp;<input type="number" inputmode="numeric" min="0" max="100" data-a="prog" data-id="${id}" data-k="pct" value="${e.pct || ""}" placeholder="0"></label></div>`}
  <p class="small muted" style="margin:10px 0 0">${pct >= 100 ? `<button class="btn" data-a="status" data-id="${id}" data-st="Lido" style="min-height:40px;font-size:14px">Marcar como Lido</button>` : ult ? `Atualizado ${ult[0] === today() ? "hoje" : "em " + fmtD(ult[0])}${delta ? " · " + delta : ""}.` : "Salva sozinho quando você sai do campo."}</p>`}</div>`;
}
function bookRow(b) {
  return `<button class="bk" data-a="livro" data-id="${esc(b.id)}">${cover(b, 42, 60)}<span class="t"><b>${esc(b.ti)}</b><span>${esc(b.au)}${b.dt ? " · " + esc(b.dt) : ""}</span>${pills(b) ? `<span class="tags">${pills(b)}</span>` : ""}</span></button>`;
}
function ring(lidos, total, size, cor, track, txt) {
  const r = size / 2 - 6, C = 2 * Math.PI * r, f = total ? lidos / total : 0, v = f ? Math.max(f * C, 4) : 0;
  return `<svg class="ring" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" role="img" aria-label="${lidos} de ${total} lidos"><circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${track}" stroke-width="${size > 70 ? 8 : 6}"></circle>${v ? `<circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${cor}" stroke-width="${size > 70 ? 8 : 6}" stroke-linecap="round" stroke-dasharray="${v.toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 ${size / 2} ${size / 2})"></circle>` : ""}${txt}</svg>`;
}
function top(title, opts = {}) {
  return `<div class="page-top">${opts.back ? `<div class="row" style="margin-bottom:12px"><button class="iconbtn" data-a="back" aria-label="Voltar">${svg(UI.back)}</button>${opts.backLabel ? `<span class="muted small" style="font-weight:600">${esc(opts.backLabel)}</span>` : ""}</div>` : ""}<div class="between"><h1 class="disp" style="font-size:${opts.size || 40}px">${esc(title)}</h1>${opts.right || ""}</div>${opts.sub ? `<p class="muted" style="margin:8px 0 0">${esc(opts.sub)}</p>` : ""}${syncMsg ? offline() : ""}</div>`;
}
const offline = () => `<div class="offline" role="status"><span style="width:32px;height:32px;border-radius:16px;background:#FF4B2B;display:flex;align-items:center;justify-content:center;flex:none;color:#fff">${svg(UI.wifi, "i")}</span><span style="flex:1;font-size:14px"><b>Sem conexão</b><span>${pendentes() ? plural(pendentes(), "mudança guardada", "mudanças guardadas") + " neste aparelho. Vão ser enviadas sozinhas quando a internet voltar." : "Mostrando a última cópia guardada neste aparelho."}</span></span></div>`;
const formBar = (title, saveAction, saveLabel = "Salvar") => `<div class="page-top between narrow" style="padding-bottom:6px"><button class="link" data-a="back" style="color:var(--mut)">Cancelar</button><h1 style="font-size:16px;font-weight:700">${esc(title)}</h1><button class="link" data-a="${saveAction}">${esc(saveLabel)}</button></div>`;

/* ---------- login ---------- */
function loginView() {
  return `<section class="login"><div class="lgtopo"><h1 class="disp">Pinakes</h1>${retrato("base")}</div>
  <form id="lg-form" autocomplete="on"><input type="text" name="username" value="pinakes" autocomplete="username" hidden>
  <label for="lg-pw" style="font-size:13px;font-weight:600;">Senha</label>
  <div class="pw"><input id="lg-pw" type="${V.showpw ? "text" : "password"}" autocomplete="current-password" required><button type="button" data-a="showpw">${V.showpw ? "Ocultar" : "Mostrar"}</button></div>
  <p class="err" role="alert">${esc(V.err)}</p>
  <button class="btn wide" id="lg-go" type="submit" style="min-height:56px;font-size:17px">Entrar</button></form></section>`;
}
async function login(p) {
  V.err = "";
  const btn = $("#lg-go"); if (btn) { btn.disabled = true; btn.textContent = "Entrando…"; }
  try { await abrirSessao(p); V.auth = true; await pull(); render(); toast("Bem-vinda de volta"); }
  catch (e) {
    TOKEN = ""; V.auth = false; ls.del("pk-sess");
    V.err = e.code === 401 ? "Senha incorreta." : e.code === 429 ? "Muitas tentativas. Espere 15 minutos." : e.code === 500 ? "O servidor não está configurado." : "Não consegui falar com o servidor. Confira a internet.";
    render(); setTimeout(() => $("#lg-pw") && $("#lg-pw").focus(), 30);
  }
}
/* sessão venceu ou foi encerrada: as mudanças não enviadas continuam guardadas para depois do novo login */
function sessaoTerminou() { TOKEN = ""; ls.del("pk-sess"); V.auth = false; V.err = pendentes() ? "Sua sessão terminou. Entre de novo para enviar as mudanças guardadas." : "Sua sessão terminou. Entre de novo."; render(); }
function logout(msg) { TOKEN = ""; ["pk-sess", "pk-pass", "ba-pass", "pk-cache", "pk-fila"].forEach(ls.del); FILA = {}; Object.keys(S).forEach(k => S[k] = {}); DIMG.clear(); FORM = null; V.auth = false; V.err = msg || ""; render(); }

/* ---------- início ---------- */
const bloco = c => `background:${esc(c)};color:${tinta(c)}`;
/* O próximo livro não lido de cada trilha. Trilhas já começadas primeiro; depois uma de cada projeto. */
function proximos(max = 8) {
  const T = trilhas().map(t => { const it = t.itens.map(byId).filter(Boolean); return { t, lid: it.filter(b => stOf(b) === "Lido").length, n: it.length, nx: it.find(b => !["Lido", "Lendo"].includes(stOf(b))) }; }).filter(x => x.nx);
  const com = T.filter(x => x.lid).sort((a, b) => b.lid / b.n - a.lid / a.n), sem = T.filter(x => !x.lid), vez = {}, usados = new Set();
  sem.forEach(x => { x.v = vez[x.t.proj] = (vez[x.t.proj] || 0) + 1; }); sem.sort((a, b) => a.v - b.v);
  return com.concat(sem).filter(x => !usados.has(x.nx.id) && usados.add(x.nx.id)).slice(0, max);
}
const mosaico = () => `<div class="mosaico">${projetos().map(p => { const L = livrosDe(p.id), c = contar(L); return `<button data-a="projeto" data-id="${esc(p.id)}" style="${bloco(p.cor)}"><b class="disp"${p.nome.length > 13 ? ` style="font-size:22px"` : ""}>${esc(p.nome)}</b><span>${c.Lido} de ${plural(L.length, "lido", "lidos")}</span>${menina(desenhoDe(p))}</button>`; }).join("")}</div>`;
function inicio() {
  const L = lendoDe(dosProjetos()), b = L.find(x => x.id === V.lendo) || L[0], X = proximos();
  let topo;
  if (b) { const pr = progOf(b);
    /* a menina segura o livro, com a roupa e o adereço do projeto dele */
    const p = proj(projsOf(b).find(proj)), R = roupaDe(p), fundo = p ? p.cor : R[1];
    topo = `<div class="palco segura" style="${bloco(fundo)};--roupa:${R[2]}"><h1 class="disp"${fundo === "#6D3DF2" ? ` style="color:#CFB8FF"` : ""}>Lendo agora</h1>${retrato(desenhoDe(p, b), `<button class="namao" data-a="livro" data-id="${esc(b.id)}" aria-label="Abrir ${esc(b.ti)}">${cover(b, 124, 186, [fundo, R[2]])}${MAO("e")}${MAO("d")}</button>`)}</div>
    <div class="fala" style="${bloco(R[2])}"><h2 class="disp"><button data-a="livro" data-id="${esc(b.id)}">${esc(b.ti)}</button></h2><p>${esc(b.au)}${(S.est[b.id] || {}).ini ? `, desde ${esc(fmtD(S.est[b.id].ini))}` : ""}</p>
    ${pr && pr.pct != null ? `<div><span class="bar"><i style="width:${pr.pct}%;background:currentColor"></i></span><p class="small" style="margin:6px 0 0">${esc(progTxt(pr))}</p></div>` : ""}
    <div class="grid2"><button class="btn ink" data-a="marcapag" data-id="${esc(b.id)}">Marcar página</button><button class="btn vazado" data-a="terminei" data-id="${esc(b.id)}">Terminei</button></div>
    ${L.length > 1 ? `<div><p class="small" style="margin:6px 0 8px;font-weight:700">Também lendo</p><div class="rola">${L.filter(x => x !== b).map(x => capaBt(x, 64, "lendover", roupaDe(proj(projsOf(b).find(proj)))[2]).replace(/<span class="selo">.*?<\/span>/, "")).join("")}</div></div>` : ""}</div>`;
  } else topo = `<div class="palco" style="${bloco("#6D3DF2")};--roupa:#FFB81C"><h1 class="disp" style="color:#CFB8FF">Pinakes</h1>${retrato("base")}</div>
    <div class="fala" style="${bloco("#FFB81C")}"><h2 class="disp">Nada em leitura</h2><p>Escolha um livro e marque “Lendo”.</p><button class="btn ink" data-a="go" data-r="fisica">Escolher na estante</button></div>`;
  const pf = perfil(), la = lidosAno(), meta = +pf.meta || 0, tudo = contar(dosProjetos());
  const num = (n, t, r) => `<${r ? `button data-a="go" data-r="${r}"` : "div"}><b class="disp">${n}</b><span>${t}</span></${r ? "button" : "div"}>`;
  const ano = `<section class="faixa ano"><div class="faixa-h"><h2 class="disp">${esc(pf.nome.split(" ")[0] || "Seu ano")} em ${ANO}</h2><button class="iconbtn" data-a="tematroca" aria-label="${escuro() ? "Usar tema claro" : "Usar tema escuro"}">${svg(escuro() ? UI.sol : UI.moon)}</button></div>
  <div class="nums">${num(la.length, "lidos no ano")}${num(L.length, "lendo agora")}${num(tudo.Tem, "na estante", "fisica")}${num(quero().length, "quero ler", "compras")}</div>
  ${meta ? `<div><span class="bar"><i style="width:${Math.min(100, la.length / meta * 100)}%;background:#FFB81C"></i></span><p style="margin:6px 0 0">${la.length} de ${meta} da meta</p></div>` : `<button class="link" style="align-self:flex-start" data-a="go" data-r="perfil-editar">Definir meta do ano</button>`}</section>`;
  return `${syncMsg ? `<div class="aviso">${offline()}</div>` : ""}<section class="abre${b ? " ficha2 agora" : ""}">${topo}</section>
  ${X.length ? `<section class="faixa" style="${bloco("#FF9CCB")}"><div class="faixa-h"><h2 class="disp">Próximos</h2></div><div class="rola">${X.map(({ t, nx, lid, n }) => `<div class="prox">${capaBt(nx, 150, "livro", "#FF9CCB")}<button data-a="trilha" data-id="${esc(t.id)}">Trilha: ${esc(t.nome)}${lid ? ` (${lid} de ${n})` : ""}</button></div>`).join("")}</div></section>` : ""}
  <section aria-label="Projetos">${mosaico()}</section>${ano}<div class="dentro" style="padding-top:8px;padding-bottom:30px">${inicioCursos()}</div>`;
}
function projetosView() {
  return `<div class="dentro">${top("Projetos", { right: `<button class="btn ink" data-a="go" data-r="projeto-novo">Novo projeto</button>` })}
  <button class="search" data-a="go" data-r="buscar" style="width:100%;margin:18px 0 22px;text-align:left">${svg(UI.buscar)}<span>Buscar livros, autores e trilhas</span></button></div>${mosaico()}<div class="dentro" style="padding-top:26px;padding-bottom:30px">${inicioCursos()}</div>`;
}

/* ---------- projeto ---------- */
function projetoView(pid) {
  const p = proj(pid); if (!p) return notFound();
  const L = livrosDe(pid), c = contar(L), tipos = [...new Set(L.map(b => tpOf(b, pid)))].sort((x, y) => "FERL".indexOf(x) - "FERL".indexOf(y));
  const TIPOS = { F: "Fontes", E: "Estudos", R: "Recepção", L: "Literatura" };
  const tipo = tipos.length > 1 ? (V.tipo[pid] || tipos[0]) : "";
  const tab = V.ptab[pid] || "cat";
  const base = tipo ? L.filter(b => tpOf(b, pid) === tipo) : L;
  const grupos = new Map(); base.forEach(b => { const k = p.org === "autor" ? (b.au || "Sem autor") : p.org === "nenhum" ? "Todos os livros" : catOf(b, pid); if (!grupos.has(k)) grupos.set(k, []); grupos.get(k).push(b); });
  const T = trilhas(pid);
  let body = "";
  if (tab === "cat") {
    body = (tipos.length > 1 ? `<div class="chips" style="margin-top:14px">${tipos.map(t => `<button class="chip" data-a="tipo" data-p="${esc(pid)}" data-v="${t}" aria-pressed="${t === tipo}">${TIPOS[t] || t}</button>`).join("")}</div>` : "") +
      (base.length ? "" 
        : `<div class="dark" style="margin-top:18px;padding:20px;display:flex;flex-direction:column;gap:12px"><span class="kicker" style="color:var(--lime)">Monte este projeto</span><span class="disp" style="font-size:24px;font-weight:700;line-height:1.1">Adicione livros pelo código de barras ou pela busca.</span><div class="grid2"><button class="btn lime" data-a="go" data-r="adicionar" data-p="${esc(pid)}">Escanear ISBN</button><button class="btn" style="background:none;border:1.5px solid rgb(255 255 255/.3)" data-a="go" data-r="buscar">Buscar livro</button></div></div>`);
  } else if (tab === "tri") {
    body = `<div style="margin-top:14px;display:flex;flex-direction:column;gap:10px">${T.map(trilhaCard).join("") || `<div class="card empty"><b class="disp">Nenhuma trilha</b><span class="muted">Monte uma sequência de leitura com ordem e motivo.</span></div>`}<button class="btn ghost wide" data-a="trilha-nova" data-p="${esc(pid)}">+ Nova trilha</button></div>`;
  } else {
    body = `<div class="card list" style="margin-top:14px">${L.map(bookRow).join("") || `<p class="muted" style="padding:16px 0;margin:0">Nenhum livro ainda.</p>`}</div>`;
  }
  const R = roupaDe(p), abas = [["cat", p.org === "autor" ? "Autoria" : p.org === "nenhum" ? "Livros" : (p.catLabel || "Categorias")], ["tri", "Trilhas"], ["todos", "Todos"]].filter(x => !(p.org === "nenhum" && x[0] === "todos"));
  const FX = ["#6D3DF2", "#FF4B2B", "#FFB81C", "#1A7A62", "#FF9CCB", "#1F0B3D"].filter(c => c !== R[2]);
  const faixas = tab === "cat" && base.length ? ordemCats(p, [...grupos]).map(([k, it], i) => { const cc = contar(it); return `<section class="faixa" style="${bloco(FX[i % FX.length])}"><div class="faixa-h"><h2 class="disp">${esc(k)}</h2><button data-a="lista" data-p="${esc(pid)}" data-c="${esc(k)}" data-t="${esc(tipo)}" aria-label="Ver os ${it.length} de ${esc(k)}">Ver ${it.length}</button></div><p>${[`${cc.Lido} de ${plural(it.length, "lido", "lidos")}`, cc.Lendo && cc.Lendo + " lendo", cc.Tem && cc.Tem + " na estante"].filter(Boolean).join(", ")}</p><div class="rola">${it.slice(0, 14).map(b => capaBt(b, 122, "livro", FX[i % FX.length])).join("")}</div></section>`; }).join("") : "";
  return `<section class="abre"><div class="palco" style="${bloco(p.cor)};--roupa:${R[2]}"><div class="acoes"><button class="iconbtn" data-a="back" aria-label="Voltar">${svg(UI.back)}</button><button class="btn alvo" data-a="go" data-r="projeto-editar" data-id="${esc(pid)}">Editar</button></div><h1 class="disp baixo"${p.nome.length > 13 ? ` style="font-size:44px"` : ""}>${esc(p.nome)}</h1>${retrato(desenhoDe(p))}</div>
  <div class="fala" style="${bloco(R[2])}"><p class="forte">${plural(L.length, "livro", "livros")}${p.sub ? ". " + esc(p.sub) : ""}</p><p>${plural(c.Lido, "lido", "lidos")}, ${c.Lendo} lendo, ${c.Tem} na estante, ${plural(T.length, "trilha", "trilhas")}</p>
  <div class="chips">${abas.map(([k, n]) => `<button class="chip" data-a="ptab" data-p="${esc(pid)}" data-v="${k}" aria-pressed="${tab === k}">${esc(n)}</button>`).join("")}</div></div></section>
  ${syncMsg ? `<div class="aviso">${offline()}</div>` : ""}${body ? `<div class="dentro" style="padding-top:4px;padding-bottom:22px">${body}</div>` : ""}${faixas}`;
}
function trilhaCard(t) {
  const it = t.itens.map(byId).filter(Boolean), lid = it.filter(b => stOf(b) === "Lido").length;
  return `<button class="card" data-a="trilha" data-id="${esc(t.id)}" style="text-align:left;color:var(--ink);padding:16px;display:flex;flex-direction:column;gap:8px"><span class="disp" style="font-size:21px;font-weight:700;line-height:1.05">${esc(t.nome)}</span>${t.para ? `<span class="muted small">${esc(t.para)}</span>` : ""}<span class="bar" style="height:6px"><i style="width:${it.length ? lid / it.length * 100 : 0}%;background:var(--acc)"></i></span><span class="small" style="font-weight:700">${lid} de ${it.length}</span></button>`;
}

/* ---------- lista ---------- */
function listaView(pid, catName, tipo) {
  const p = proj(pid); if (!p) return notFound();
  const key = pid + "|" + catName + "|" + tipo;
  let L = livrosDe(pid).filter(b => (!tipo || tpOf(b, pid) === tipo) && (catName === "*" || (p.org === "autor" ? (b.au || "Sem autor") : p.org === "nenhum" ? "Todos os livros" : catOf(b, pid)) === catName));
  const c = contar(L), total = L.length, q = norm(V.q[key] || "");
  L = L.filter(b => (!V.st || (V.st === "-" ? !stOf(b) : V.st === "Tenho" ? temOf(b) : stOf(b) === V.st)) && (!q || norm(`${b.ti} ${b.au} ${b.ed || ""} ${(S.est[b.id] || {}).edicao || ""}`).includes(q)));
  if (V.sort === "ti") L.sort((a, b) => a.ti.localeCompare(b.ti, "pt"));
  if (V.sort === "pr") L.sort((a, b) => (a.pr || 9) - (b.pr || 9));
  if (V.sort === "fim") L = L.filter(b => stOf(b) === "Lido").sort((a, b) => ((S.est[b.id] || {}).fim || "").localeCompare((S.est[a.id] || {}).fim || ""));
  const groups = new Map(); L.forEach(b => { const k = V.sort === "ord" ? (b.sub || "") : ""; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(b); });
  return `${top(catName === "*" ? "Todos os livros" : catName, { back: 1, backLabel: p.nome, size: 36 })}
  <div class="chips" style="margin-top:12px"><span class="pill" style="background:var(--card);border:1px solid var(--line);color:var(--ink)">${plural(total, "livro", "livros")}</span><span class="pill Lido">${c.Lido} lido${c.Lido === 1 ? "" : "s"}</span><span class="pill Lendo">${c.Lendo} lendo</span><span class="pill">${c.Tem} na estante</span></div>
  <label class="search" style="margin-top:14px">${svg(UI.buscar)}<span class="sr">Buscar nesta lista</span><input id="lq" type="search" data-k="${esc(key)}" value="${esc(V.q[key] || "")}" placeholder="Buscar título, autor ou edição" autocomplete="off"></label>
  <div class="chips" style="margin-top:10px">${[["", "Todos"], ["Quero", "Quero"], ["Tenho", "Tenho"], ["Lendo", "Lendo"], ["Lido", "Lido"], ["-", "Sem status"]].map(([k, n]) => `<button class="chip" data-a="st" data-v="${k}" aria-pressed="${V.st === k}">${n}</button>`).join("")}</div>
  <div class="between" style="margin-top:10px"><span class="muted small" style="font-weight:700">${plural(L.length, "resultado", "resultados")}</span><label class="small" style="font-weight:700;color:var(--acc)"><span class="sr">Ordenar</span><select id="sortf" style="border:0;background:none;color:inherit;font-weight:700;font-size:16px;min-height:44px"><option value="ord"${V.sort === "ord" ? " selected" : ""}>Ordem do catálogo</option><option value="ti"${V.sort === "ti" ? " selected" : ""}>Título A–Z</option><option value="pr"${V.sort === "pr" ? " selected" : ""}>Prioridade</option><option value="fim"${V.sort === "fim" ? " selected" : ""}>Lidos por último</option></select></label></div>
  <div id="lres">${listResults(groups)}</div>`;
}
const listResults = groups => [...groups].map(([k, it]) => `${k ? `<p class="grp">${esc(k)}</p>` : ""}<div class="card list" style="margin-top:6px">${it.map(bookRow).join("")}</div>`).join("") || `<div class="card empty" style="margin-top:12px"><b class="disp">Nada encontrado</b><span class="muted">Mude os filtros ou a busca.</span></div>`;

/* ---------- livro ---------- */
const capaTentada = new Set();
const pagTentada = new Set();
async function buscaPaginas(b) {
  const e = S.est[b.id] || {};
  if (e.pags || e.pagsSug || e.pagsT || pagTentada.has(b.id) || stOf(b) !== "Lendo") return;
  pagTentada.add(b.id);
  try {
    const ti = String(b.ti).split(/[(:;]/)[0].trim(), au = String(b.au || "").split(/[,;(]/)[0].trim();
    const r = await fetch(`https://openlibrary.org/search.json?title=${encodeURIComponent(ti)}${au && !/an[oô]nimo|v[aá]rios/i.test(au) ? "&author=" + encodeURIComponent(au) : ""}&fields=number_of_pages_median&limit=1`);
    const j = await r.json(), n = j.docs && j.docs[0] && +j.docs[0].number_of_pages_median;
    setEst(b.id, n > 0 && n < 20000 ? { pagsSug: n } : { pagsT: 1 });
  } catch (err) {}
}
/* Capa. Com ISBN: só a capa daquela edição (capaI guarda o ISBN já conferido, e isso também troca
   capas erradas que a versão antiga salvou pelo título). Sem ISBN: a capa mais provável pelo título. */
const capaPronta = b => { const e = S.est[b.id] || {}, isbn = e.isbn || b.isbn; return isbn ? e.capaI === isbn : !!(capaDe(b) || e.capaT); };
async function buscaCapa(b) {
  buscaPaginas(b);
  if (!PREF.capas || !TOKEN || capaPronta(b) || capaTentada.has(b.id)) return;
  capaTentada.add(b.id);
  try {
    const isbn = (S.est[b.id] || {}).isbn || b.isbn;
    if (isbn) {
      const { livro, conferido } = await api("GET", null, LIVROS + "?isbn=" + encodeURIComponent(isbn)), capa = safeUrl((livro || {}).capa);
      if (isbnDe(byId(b.id) || {}) !== isbn) return; // a edição mudou enquanto a resposta vinha
      if (capa) setEst(b.id, { capa, capaI: isbn, capaT: 0 });
      else if (conferido) setEst(b.id, { capaI: isbn });
      return;
    }
    const ti = String(b.ti).split(/[(:;]/)[0].trim(), au = String(b.au || "").split(/[,;(]/)[0].trim();
    const r = await fetch(`https://openlibrary.org/search.json?title=${encodeURIComponent(ti)}${au && !/an[oô]nimo|v[aá]rios/i.test(au) ? "&author=" + encodeURIComponent(au) : ""}&fields=cover_i&limit=1`); const j = await r.json(); const id = j.docs && j.docs[0] && j.docs[0].cover_i;
    setEst(b.id, id ? { capa: `https://covers.openlibrary.org/b/id/${+id}-M.jpg?default=false` } : { capaT: 1 });
  } catch (e) {}
}
const MAO = l => `<svg class="mao ${l}" viewBox="0 0 54 70" aria-hidden="true"><path d="M0 14Q22 0 42 6Q56 12 50 22Q58 28 50 36Q56 44 46 50Q48 60 34 60Q14 66 0 58Z" fill="#FF9CCB"></path><path d="M26 22H49M26 36H49M24 50H45" stroke="#F0679F" stroke-width="3" stroke-linecap="round"></path><path d="M-2 8H9V66H-2Z" fill="#FF4B2B"></path></svg>`;
function livroView(id) {
  const b = byId(id); if (!b) return notFound();
  buscaCapa(b);
  const e = S.est[b.id] || {}, s = stOf(b), av = e.av || 0, P = projsOf(b).map(proj).filter(Boolean);
  const info = [["Título original", b.orig], ["Edição sugerida", b.ed], ["Por que ler", b.why], ["Fonte antiga", b.src], ["Nível", b.nv], ["Gênero", b.gen], ["Língua", b.lg], ["Subdivisão", b.sub], ["Prioridade", b.pr ? ["", "1 · Núcleo", "2 · Essencial", "3 · Aprofundar", "4 · Hiperfoco"][b.pr] : ""], ["Indicado por", b.ind], ["Situação da edição", b.cf], ["Bilíngue", b.bi], ["ISBN", e.isbn || b.isbn]].filter(x => x[1]);
  const estudos = all().filter(x => (x.liga || []).includes(b.id)), sobre = (b.liga || []).map(byId).filter(Boolean);
  const T = trilhas().filter(t => t.itens.includes(b.id));
  const edicao = e.edicao || (String(b.id).startsWith("X") ? b.ed : "") || "";
  const temTr = T.length || sobre.length || estudos.length;
  const secao = (k, titulo, corpo) => { const on = !!(V.sec || {})[k]; return `<div class="card dobra"><button data-a="dobra" data-v="${k}" aria-expanded="${on}"><span>${titulo}</span><span aria-hidden="true">${on ? "−" : "+"}</span></button>${on ? `<div class="corpo">${corpo}</div>` : ""}</div>`; };
  const R = roupaDe(P[0]), idh = esc(b.id), liso = P[0] ? P[0].cor : R[1];
  return `<section class="abre ficha2"><div class="palco segura" style="${bloco(liso)};--roupa:${R[2]}"><div class="acoes"><button class="iconbtn" data-a="back" aria-label="Voltar">${svg(UI.back)}</button><button class="btn alvo" data-a="lvabre" data-id="${idh}">Editar</button></div>${retrato(desenhoDe(P[0], b), `<span class="namao">${cover(b, 154, 231, [liso, R[2]])}${MAO("e")}${MAO("d")}</span>`)}</div>
  <div class="fala" style="${bloco(R[2])}"><h1 class="disp">${esc(b.ti)}</h1><p>${esc(b.au)}${b.dt ? ", " + esc(b.dt) : ""}</p>
  <div class="seg escura">${["Quero", "Tenho", "Lendo", "Lido"].map(x => `<button data-a="status" data-id="${idh}" data-st="${x}" aria-pressed="${x === "Tenho" ? temOf(b) : s === x}">${x}</button>`).join("")}</div>
  ${edicao ? `<p class="small">Sua edição: ${esc(edicao)}</p>` : ""}</div></section>
  ${syncMsg ? `<div class="aviso">${offline()}</div>` : ""}
  <div class="dentro"><div class="wide2" style="margin-top:20px"><div>
  <div class="chips" style="flex-wrap:wrap;margin-bottom:12px">${P.map(p => `<button class="chip pj" aria-pressed="true" style="${vc(p.cor)}" data-a="projeto" data-id="${esc(p.id)}">${esc(p.nome)}</button>`).join("")}${(c => c !== "Sem categoria" ? `<span class="pill" style="align-self:center">${esc(c)}</span>` : "")(P[0] ? catOf(b, P[0].id) : b.tr || "Sem categoria")}</div>
  ${progCard(b)}
  <div class="chips" style="flex-wrap:wrap;margin-top:12px"><button class="chip" data-a="edabre" data-id="${idh}">Editar edição</button>${capaDe(b) ? `<button class="chip" data-a="tiracapa" data-id="${idh}">Remover capa</button>` : ""}<button class="chip" data-a="delbook" data-id="${idh}">Apagar livro</button></div>
  </div><div class="dobras">
  ${secao("datas", "Datas e avaliação", `<div class="grid2" style="margin-top:12px"><label class="field card" style="padding:10px 14px;gap:2px">Comecei<input type="date" data-a="data" data-id="${esc(b.id)}" data-k="ini" value="${esc(e.ini || "")}" style="border:0;padding:0;min-height:30px;background:none;font-weight:700"></label><label class="field card" style="padding:10px 14px;gap:2px">Terminei<input type="date" data-a="data" data-id="${esc(b.id)}" data-k="fim" value="${esc(e.fim || "")}" style="border:0;padding:0;min-height:30px;background:none;font-weight:700"></label></div>
  <div class="card between" style="margin-top:8px;padding:4px 8px 4px 16px"><span class="small muted" style="font-weight:600">Avaliação</span><span class="stars">${[1, 2, 3, 4, 5].map(n => `<button data-a="av" data-id="${esc(b.id)}" data-n="${n}" class="${n <= av ? "on" : ""}" aria-label="${n} de 5" aria-pressed="${n <= av}">★</button>`).join("")}</span></div>`)}
  ${info.length ? secao("obra", "Sobre a obra", `<div style="padding:0 0 4px">${info.map(([k, v]) => `<div style="display:flex;flex-direction:column;gap:3px;padding:12px 0;border-bottom:1px solid var(--line2)"><span class="small muted" style="font-weight:600">${esc(k)}</span><span style="font-size:15px">${esc(v)}</span></div>`).join("")}</div>`) : ""}
  ${temTr ? secao("trilhas", "Trilhas e estudos", `${T.length ? `<div class="sec"><div class="sec-h"><h2>Nas trilhas</h2></div><div class="tgrid">${T.map((t, i) => { const it = t.itens.map(byId).filter(Boolean), lid = it.filter(x => stOf(x) === "Lido").length; return `<button data-a="trilha" data-id="${esc(t.id)}" class="${i === 0 ? "dark" : "card"} tcard" style="text-align:left;display:flex;flex-direction:column;gap:10px;color:${i === 0 ? "" : "var(--ink)"};border-radius:22px"><span class="small" style="font-weight:700;letter-spacing:.04em;text-transform:uppercase;opacity:.7">Trilha</span><span class="disp" style="font-size:clamp(22px,2vw,28px);font-weight:700;line-height:1.05">${esc(t.nome)}</span><span class="bar" style="height:8px;background:${i === 0 ? "rgb(255 255 255/.15)" : ""}"><i style="width:${it.length ? lid / it.length * 100 : 0}%;background:${i === 0 ? "var(--lime)" : "var(--acc)"}"></i></span><span class="small" style="opacity:.8">${lid} de ${it.length}</span></button>`; }).join("")}</div></div>` : ""}
  ${sobre.length ? `<div class="sec"><div class="sec-h"><h2>Estuda estas obras</h2></div><div class="card list">${sobre.map(bookRow).join("")}</div></div>` : ""}
  ${estudos.length ? `<div class="sec"><div class="sec-h"><h2>Estudos sobre esta obra</h2></div><div class="card list">${estudos.map(bookRow).join("")}</div></div>` : ""}`) : ""}
  </div></div></div>`;
}
function noteHtml(n, showBook) {
  const b = byId(n.livro), c = b ? corDe(b) : "#6D3DF2", q = n.tipo === "citacao";
  return `<div class="note ${q ? "q" : ""}" style="${vc(c)}">${q ? `<svg width="30" height="24" viewBox="0 0 30 24" aria-hidden="true" fill="#FFB81C"><path d="M0 24V13C0 5 4 1 11 0l1 4c-4 1-6 4-6 8h6v12zM17 24V13c0-8 4-12 11-13l1 4c-4 1-6 4-6 8h6v12z"></path></svg><span class="qt">${esc(n.texto)}</span>` : `<span class="kicker" style="color:var(--pink)">Nota</span><p>${esc(n.texto)}</p>`}
  <div class="nm"><span class="onde">${showBook && b ? `<button data-a="livro" data-id="${esc(b.id)}" style="font-weight:800;opacity:1">${esc(b.ti)}</button>` : ""}${n.ref ? `<span>${esc(n.ref)}</span>` : ""}</span><span class="row quando"><span style="opacity:.75">${esc(fmtD(n.criado))}</span><button data-a="delnote" data-id="${esc(n.id)}">Apagar</button></span></div></div>`;
}

/* ---------- trilhas ---------- */
function trilhaView(id) {
  const t = trilha(id); if (!t) return notFound();
  const it = t.itens.map(byId).filter(Boolean), lid = it.filter(b => stOf(b) === "Lido").length, nx = it.find(b => stOf(b) !== "Lido");
  return `${top(t.nome, { back: 1, backLabel: (proj(t.proj) || {}).nome || "Trilhas", size: 36, right: `<button class="iconbtn" data-a="trilha-editar" data-id="${esc(t.id)}" aria-label="Editar trilha">${svg(UI.edit)}</button>`, sub: t.para })}
  <div class="dark" style="margin-top:16px;padding:20px;display:flex;flex-direction:column;gap:14px"><div class="between"><span class="kicker" style="color:var(--lime)">${lid === it.length && it.length ? "Trilha concluída" : "Progresso"}</span><b>${lid} de ${it.length}</b></div>
  <span class="trail">${it.map(b => `<i style="--c:${stOf(b) === "Lido" ? "#FFB81C" : "#5B3A94"}"></i>`).join("")}</span>${nx ? `<span class="small" style="opacity:.8">Próximo: <b>${esc(nx.ti)}</b></span>` : ""}</div>
  <div class="card list" style="margin-top:14px">${it.map((b, i) => `<button class="bk" data-a="livro" data-id="${esc(b.id)}"><span class="step" style="border:0;padding:0"><span class="n">${i + 1}</span></span>${cover(b, 38, 54)}<span class="t"><b>${esc(b.ti)}</b><span>${esc(b.au)}</span></span>${pills(b)}</button>`).join("")}</div>`;
}
function trilhaEditor() {
  if (!TR) return notFound();
  const P = projetos(), it = TR.itens.map(byId).filter(Boolean), q = norm(TR.q || "");
  const res = q.length > 1 ? all().filter(b => !TR.itens.includes(b.id) && norm(`${b.ti} ${b.au}`).includes(q)).sort((a, b) => (projsOf(b).includes(TR.proj) ? 1 : 0) - (projsOf(a).includes(TR.proj) ? 1 : 0)).slice(0, 8) : [];
  const c = contar(it);
  return `${formBar(TR.id ? "Editar trilha" : "Nova trilha", "salvatrilha")}<div class="narrow">
  <div style="display:flex;flex-direction:column;gap:14px;margin-top:8px">
  <div class="field">Projeto<div class="chips">${P.map(p => `<button class="chip pj" style="${vc(p.cor)}" data-a="trproj" data-id="${esc(p.id)}" aria-pressed="${TR.proj === p.id}">${esc(p.nome)}</button>`).join("")}</div></div>
  <label class="field">Nome<input type="text" id="tr-nome" maxlength="80" value="${esc(TR.nome)}" placeholder="Ex.: Troia pelas mulheres"></label>
  <label class="field">Para que serve<input type="text" id="tr-para" maxlength="200" value="${esc(TR.para)}" placeholder="Uma frase sobre o caminho desta trilha"></label></div>
  <div class="sec"><div class="sec-h"><h2>Ordem de leitura</h2><span class="muted small">Use as setas para reordenar</span></div>
  <div class="card" style="padding:0 12px">${it.map((b, i) => `<div class="step"><span class="n">${i + 1}</span><span style="flex:1;display:flex;flex-direction:column;min-width:0"><b style="font-size:15px">${esc(b.ti)}</b><span class="small muted">${esc(b.au)}</span></span>${pills(b)}<button class="mv" data-a="trmove" data-i="${i}" data-d="-1" aria-label="Subir ${esc(b.ti)}"${i === 0 ? " disabled" : ""}>↑</button><button class="mv" data-a="trmove" data-i="${i}" data-d="1" aria-label="Descer ${esc(b.ti)}"${i === it.length - 1 ? " disabled" : ""}>↓</button><button class="mv" data-a="trdel" data-i="${i}" aria-label="Tirar ${esc(b.ti)} da trilha">✕</button></div>`).join("") || `<p class="muted" style="padding:16px 4px;margin:0">Nenhum livro ainda. Busque abaixo.</p>`}</div>
  <label class="search" style="margin-top:12px">${svg(UI.add)}<span class="sr">Adicionar livro à trilha</span><input id="tr-q" type="search" value="${esc(TR.q || "")}" placeholder="Adicionar livro: busque título ou autor" autocomplete="off"></label>
  <div id="tr-res">${res.length ? `<div class="card list" style="margin-top:8px">${res.map(b => `<button class="bk" data-a="tradd" data-id="${esc(b.id)}">${cover(b, 34, 48)}<span class="t"><b>${esc(b.ti)}</b><span>${esc(b.au)}</span></span><span class="pill">+ Adicionar</span></button>`).join("")}</div>` : ""}</div></div>
  <div class="dark" style="margin-top:18px;padding:16px;display:flex;gap:14px;align-items:center"><span class="disp" style="font-size:34px;color:var(--lime)">${it.length}</span><span class="small" style="opacity:.8">livros na trilha. ${c.Lido} já lido${c.Lido === 1 ? "" : "s"} e ${c.Tenho + c.Lendo} na sua estante.</span></div>
  ${TR.id ? `<button class="btn danger wide" style="margin-top:14px" data-a="apagatrilha">Apagar trilha</button>` : ""}</div>`;
}

/* ---------- buscar ---------- */
function buscarView() {
  return `${top("Buscar")}<label class="search" style="margin-top:14px;border:2px solid var(--acc)">${svg(UI.buscar)}<span class="sr">Buscar livros e trilhas</span><input id="gq" type="search" value="${esc(V.q.g || "")}" placeholder="Livros, autores, trilhas" autocomplete="off"></label>
  <div class="chips" style="margin-top:12px">${[["tudo", "Tudo"], ["livros", "Livros"], ["trilhas", "Trilhas"]].map(([k, n]) => `<button class="chip" data-a="btipo" data-v="${k}" aria-pressed="${V.buscaTipo === k}">${n}</button>`).join("")}</div><div id="gres">${buscaRes()}</div>`;
}
function buscaRes() {
  const q = norm(V.q.g || "").trim(), T = V.buscaTipo;
  if (q.length < 2) return `<div class="empty"><span class="muted">Digite pelo menos 2 letras.</span></div>`;
  const tr = T === "tudo" || T === "trilhas" ? trilhas().filter(t => norm(`${t.nome} ${t.para}`).includes(q)) : [];
  const L = T === "tudo" || T === "livros" ? all().filter(b => norm(`${b.ti} ${b.au} ${b.ed || ""} ${b.tr || ""}`).includes(q)) : [];
  if (!tr.length && !L.length) return `<div class="card empty" style="margin-top:16px"><b class="disp">Nada encontrado</b><span class="muted">Tente outro termo ou adicione o livro pelo ISBN.</span><button class="btn" data-a="go" data-r="adicionar">Adicionar livro</button></div>`;
  return (tr.length ? `<div class="sec"><p class="kicker muted">Trilhas</p><div style="display:flex;flex-direction:column;gap:10px">${tr.map(t => `<button data-a="trilha" data-id="${esc(t.id)}" style="all:unset;cursor:pointer;border-radius:24px;background:var(--acc);color:#fff;padding:18px;display:flex;align-items:center;gap:14px"><span style="flex:1;display:flex;flex-direction:column;gap:4px"><span class="disp" style="font-size:24px;font-weight:700">${esc(t.nome)}</span><span class="small" style="opacity:.85">${esc(t.para || "")} · ${plural(t.itens.filter(byId).length, "livro", "livros")}</span></span><span style="width:44px;height:44px;border-radius:22px;background:var(--lime);color:#1F0B3D;display:flex;align-items:center;justify-content:center;flex:none">${svg(UI.next, "i")}</span></button>`).join("")}</div></div>` : "")
    + (L.length ? `<div class="sec"><p class="kicker muted">Livros · ${L.length}</p><div class="card list">${L.slice(0, 60).map(bookRow).join("")}</div></div>` : "");
}

const quero = () => dosProjetos().filter(b => stOf(b) === "Quero");

function semProjetoView() {
  const L = all().filter(b => !emProjeto(b)).sort((a, b) => a.ti.localeCompare(b.ti, "pt"));
  const G = todosProjetos().filter(p => p.apagado).map(p => ({ p, n: L.filter(b => projsOf(b).includes(p.id)).length })).filter(x => x.n), R = L.filter(b => !G.some(x => projsOf(b).includes(x.p.id)));
  return `${top("Sem projeto", { back: 1, backLabel: "Estante física", size: 36, sub: L.length ? "Estes livros não aparecem no Início nem na Estante." : "" })}<div class="narrow">
  ${G.map(({ p }) => `<div class="card" style="margin-top:14px;padding:18px;display:flex;flex-direction:column;gap:12px"><b class="disp" style="font-size:24px">${esc(p.nome)}</b><span>${plural(livrosDe(p.id).length, "livro deste projeto", "livros deste projeto")}. Você apagou o projeto, e os livros continuam ligados a ele.</span><button class="btn" data-a="voltaproj" data-id="${esc(p.id)}">Restaurar o projeto ${esc(p.nome)}</button></div>`).join("")}
  ${R.length ? `<div class="sec"><div class="sec-h"><h2>${G.length ? "Outros livros" : "Livros"}</h2><span class="muted small">${R.length}</span></div><p class="muted" style="margin:0 0 8px">Abra um livro e toque em Editar para colocar em um projeto.</p><div class="card list">${R.map(bookRow).join("")}</div></div>` : ""}
  ${L.length ? "" : `<div class="card empty" style="margin-top:14px"><b class="disp">Nenhum livro sem projeto</b></div>`}</div>`;
}
function comprasView() {
  const L = quero().sort((a, b) => a.ti.localeCompare(b.ti, "pt"));
  return `${top("Quero ler", { back: 1, size: 36, sub: plural(L.length, "livro marcado", "livros marcados") + " como “Quero”." })}<div class="narrow">${L.length ? `<div class="card list" style="margin-top:14px">${L.map(bookRow).join("")}</div>` : `<div class="card empty" style="margin-top:14px"><b class="disp">Nenhum livro ainda</b><span class="muted">Marque “Quero” na ficha de um livro.</span></div>`}</div>`;
}
function adicionarView() {
  const d = ADD, P = projetos();
  if (d.proj === undefined) d.proj = V.route[1] || (P[0] && P[0].id) || "";
  const passo = d.passo || "busca", cats = d.proj ? [...new Set(livrosDe(d.proj).map(b => catOf(b, d.proj)))] : [];
  const cab = `${top("Adicionar livro", { size: 32, right: `<button class="iconbtn" data-a="back" aria-label="Fechar">${svg(UI.x)}</button>` })}<div class="narrow">`;
  if (passo === "busca") return `${cab}
  <label class="field" for="a-q" style="margin-top:14px">Título, autoria ou ISBN</label>
  <div style="display:flex;gap:8px;margin-top:6px"><label class="search" style="flex:1;border:2px solid var(--acc)">${svg(UI.buscar)}<input id="a-q" type="search" maxlength="120" value="${esc(d.q || "")}" autocomplete="off" enterkeyhint="search"></label><button class="btn" data-a="asearch"${d.busy ? " disabled" : ""}>${d.busy ? "…" : "Buscar"}</button></div>
  <button class="btn ink wide" data-a="scan" style="margin-top:10px"${scan ? " hidden" : ""}>${svg(UI.scan, "i")} Ler código de barras</button>
  <div id="scan"${scan ? "" : " hidden"}><div class="scanbox"><video id="scan-v" playsinline muted autoplay></video><div class="scanframe"></div><div class="scanline"></div></div><p class="muted small" id="scan-msg" style="text-align:center">Aponte para o código de barras do livro.</p><button class="btn ghost wide" data-a="scanstop">Cancelar leitura</button></div>
  <p class="muted small" style="margin:10px 0 0" role="status">${esc(d.msg || "")}</p>
  ${buscaAddRes(d)}
  <button class="link" data-a="amao" style="display:block;margin:10px auto 0">Não achei: preencher à mão</button></div>`;
  const destino = `<div class="field">Status<div class="seg">${["Quero", "Tenho", "Lendo", "Lido"].map(x => `<button data-a="ast" data-st="${x}" aria-pressed="${x === "Tenho" ? d.tem !== false && d.st !== "Quero" : (d.st || "") === x}">${x}</button>`).join("")}</div></div>
  <div class="field">Projeto<div class="chips" style="flex-wrap:wrap">${P.map(p => `<button class="chip pj" style="${vc(p.cor)}" data-a="aproj" data-id="${esc(p.id)}" aria-pressed="${d.proj === p.id}">${esc(p.nome)}</button>`).join("")}<button class="chip" data-a="aproj" data-id="" aria-pressed="${!d.proj}">Nenhum</button></div></div>
  ${d.proj ? `<label class="field">Categoria no projeto (opcional)<input type="text" id="a-cat" maxlength="80" list="a-cats" value="${esc(d.cat || "")}" placeholder="Escolha ou escreva uma nova"><datalist id="a-cats">${cats.map(c => `<option value="${esc(c)}"></option>`).join("")}</datalist></label>` : ""}
  <button class="btn wide" style="min-height:56px;font-size:17px" data-a="saveadd">Adicionar à biblioteca</button>`;
  return `${cab}<button class="link" data-a="avoltar">← Voltar para a busca</button>
  <div style="display:flex;flex-direction:column;gap:16px">
  ${passo === "confirma" ? `<div class="row" style="gap:16px;align-items:flex-end">${cover({ id: "_", ti: d.ti, au: d.au, capa: d.capa, projs: d.proj ? [d.proj] : [] }, 104, 152)}<div><b class="disp" style="font-size:26px;overflow-wrap:anywhere">${esc(d.ti)}</b><p class="muted" style="margin:6px 0 0">${esc(d.au || "Autoria não informada")}</p>${d.ed ? `<p class="muted small" style="margin:2px 0 0">${esc(d.ed)}</p>` : ""}<button class="link" data-a="amao">Corrigir dados</button></div></div>
  ${d.match && d.match.length ? `<div class="card" style="padding:12px 14px"><p class="small" style="margin:0 0 6px;font-weight:700">Já está no catálogo? Toque para marcar como “Tenho”.</p>${d.match.map(id => { const b = byId(id); return b ? `<button class="bk" data-a="claim" data-id="${esc(b.id)}">${cover(b, 34, 48)}<span class="t"><b>${esc(b.ti)}</b><span>${esc(b.au)}</span></span></button>` : ""; }).join("")}</div>` : ""}`
  : `<label class="field">Título<input type="text" id="a-ti" maxlength="200" value="${esc(d.ti || "")}"></label>
  <label class="field">Autor(a)<input type="text" id="a-au" maxlength="160" value="${esc(d.au || "")}"></label>
  <label class="field">Edição<input type="text" id="a-ed" maxlength="200" placeholder="Tradutor, editora, ano" value="${esc(d.ed || "")}"></label>
  <label class="field">ISBN (opcional)<input type="text" id="a-isbn" inputmode="numeric" maxlength="20" value="${esc(d.isbn || "")}"></label>`}
  ${destino}</div></div>`;
}
const isIsbn = c => { c = String(c || "").replace(/\D/g, ""); if (!/^97[89]\d{10}$/.test(c)) return false; let t = 0; for (let i = 0; i < 12; i++) t += (+c[i]) * (i % 2 ? 3 : 1); return (10 - t % 10) % 10 === +c[12]; };
const isbnFrom = v => { const c = String(v || "").replace(/[^\dXx]/g, ""); if (isIsbn(c)) return c; if (/^\d{9}[\dXx]$/.test(c)) { const b = "978" + c.slice(0, 9); let t = 0; for (let i = 0; i < 12; i++) t += (+b[i]) * (i % 2 ? 3 : 1); return b + ((10 - t % 10) % 10); } return ""; };
function buscaAddRes(d) {
  if (!d.res && !d.loc) return "";
  const loc = (d.loc || []).map(byId).filter(Boolean);
  const res = d.res || [];
  return (loc.length ? `<div class="card" style="margin-top:12px;padding:10px 14px"><p class="small" style="margin:0 0 4px;font-weight:700">Já na sua biblioteca</p>${loc.map(b => `<button class="bk" data-a="livro" data-id="${esc(b.id)}">${cover(b, 34, 48)}<span class="t"><b>${esc(b.ti)}</b><span>${esc(b.au)}</span></span>${pills(b)}</button>`).join("")}</div>` : "")
    + (res.length ? `<div class="card" style="margin-top:12px;padding:10px 14px"><p class="small" style="margin:0 0 4px;font-weight:700">Escolha a sua edição</p>${res.map((r, i) => `<button class="bk" data-a="apick" data-i="${i}">${cover({ id: "_r" + i, ti: r.ti, au: r.au, capa: r.capa, projs: d.proj ? [d.proj] : [] }, 40, 58)}<span class="t"><b>${esc(r.ti)}</b><span style="white-space:normal">${esc(r.au || "Autoria não informada")}${r.ed ? " · " + esc(r.ed) : ""}</span></span>${r.br ? `<span class="pill br">Edição BR</span>` : ""}</button>`).join("")}</div>`
      : d.res && !d.busy ? `<p class="muted small" style="margin:10px 0 0">${d.falhou ? "As bases de livros não responderam. Confira a internet e tente de novo." : "Nada encontrado nas bases. Tente o título com a autoria (ex.: “Eros Anne Carson”) ou preencha à mão."}</p>` : "");
}
let buscaVez = 0;
async function buscaLivros(q) {
  q = String(q || "").trim().slice(0, 120);
  if (q.length < 2) return toast("Digite pelo menos 2 letras");
  const cod = isbnFrom(q); if (cod && V.route[0] === "adicionar") { ADD.res = ADD.loc = null; ADD.q = q; ADD.isbn = cod; return lookup(cod); }
  const nq = norm(q);
  ADD.q = q; ADD.msg = ""; ADD.busy = true; ADD.loc = all().filter(b => norm(`${b.ti} ${b.au}`).includes(nq)).slice(0, 5).map(b => b.id); render();
  /* O servidor (/api/livros) consulta livrarias brasileiras, Google Books e Open Library e devolve
     uma linha por edição (ISBN), com as brasileiras primeiro. */
  const vez = ++buscaVez; let r = null; try { r = await api("GET", null, LIVROS + "?q=" + encodeURIComponent(q)); } catch (e) {}
  if (vez !== buscaVez || !["adicionar", "colocar"].includes(V.route[0])) return;
  ADD.busy = false; ADD.res = r ? r.itens : []; ADD.falhou = !r || (!r.itens.length && r.tudoFalhou); render();
}
function keepDraft() { [["ti", "a-ti"], ["au", "a-au"], ["ed", "a-ed"], ["isbn", "a-isbn"], ["cat", "a-cat"], ["q", "a-q"]].forEach(([k, id]) => { const el = $("#" + id); if (el) ADD[k] = el.value; }); }
const loadZXing = () => zxingP || (zxingP = new Promise((ok, no) => { const sc = document.createElement("script"); sc.src = "https://cdn.jsdelivr.net/npm/@zxing/library@0.21.3/umd/index.min.js"; sc.integrity = "sha384-BzBxP10ZE72aitqj5UMmUsbKFliP/DZqA8Wq+BNNhlIJDGoEd1tpkMYXOg9+n6sB"; sc.crossOrigin = "anonymous"; sc.onload = () => window.ZXing ? ok() : no(); sc.onerror = no; document.head.appendChild(sc); }));
function stopScan() { if (scan) { try { scan.stop(); } catch (e) {} scan = null; } const sb = $("#scan"); if (sb) sb.hidden = true; const bt = $('[data-a="scan"]'); if (bt) bt.hidden = false; }
async function startScan() {
  const seguido = V.route[0] === "colocar", rota = V.route[0]; // "colocar": lê um livro atrás do outro sem fechar a câmera
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return toast("Este navegador não abre a câmera. Digite o ISBN.");
  keepDraft(); $("#scan").hidden = false; $('[data-a="scan"]').hidden = true;
  const video = $("#scan-v"), msg = $("#scan-msg"); msg.textContent = "Abrindo a câmera…";
  const cam = { video: { facingMode: { ideal: "environment" } }, audio: false };
  try {
    let native = false;
    if ("BarcodeDetector" in window) { try { native = (await BarcodeDetector.getSupportedFormats()).includes("ean_13"); } catch (e) {} }
    if (native) {
      const stream = await navigator.mediaDevices.getUserMedia(cam); if (!video.isConnected || V.route[0] !== rota) return stream.getTracks().forEach(t => t.stop()); video.srcObject = stream; await video.play();
      const det = new BarcodeDetector({ formats: ["ean_13"] }), me = { stop: () => stream.getTracks().forEach(t => t.stop()) }; scan = me;
      const loop = async () => { if (scan !== me) return; try { const r = await det.detect(video); const c = r.map(x => x.rawValue).find(isIsbn); if (c) { if (!seguido) return found(c); lido(c); } } catch (e) {} setTimeout(loop, 180); }; loop();
    } else {
      await loadZXing();
      const hints = new Map([[ZXing.DecodeHintType.POSSIBLE_FORMATS, [ZXing.BarcodeFormat.EAN_13]]]);
      const reader = new ZXing.BrowserMultiFormatReader(hints, 250), me = { stop: () => reader.reset() }; scan = me;
      await reader.decodeFromConstraints(cam, video, res => { if (res && scan === me && isIsbn(res.getText())) (seguido ? lido : found)(res.getText()); });
      if (scan !== me || !video.isConnected) return reader.reset();
    }
    msg.textContent = "Aponte para o código de barras do livro.";
  } catch (e) { stopScan(); toast(e && e.name === "NotAllowedError" ? "Permita a câmera nas configurações do navegador" : "Não consegui abrir a câmera. Digite o ISBN."); }
}
function found(code) { if (navigator.vibrate) navigator.vibrate(60); stopScan(); if (ED) return edBusca(code); keepDraft(); ADD.isbn = code; lookup(code); }
/* ---------- editar edição (painel sobre a ficha do livro) ----------
   Fica fora de #main: assim uma gravação em segundo plano não fecha a câmera nem apaga o que foi digitado. */
let ED = null;
const edLe = () => { [["q", "ed-q"], ["txt", "ed-txt"], ["isbn", "ed-isbn"]].forEach(([k, i]) => { const el = $("#" + i); if (el) ED[k] = el.value; }); };
/* ---------- editar livro: capa, título, autoria, projetos e categoria ---------- */
let LV = null;
function lvAbre(id) {
  const b = byId(id); if (!b) return; const e = S.est[id] || {};
  const cat = {}; projetos().forEach(p => { cat[p.id] = projsOf(b).includes(p.id) ? catOf(b, p.id) : "Sem categoria"; });
  LV = { id, ti: b.ti, au: b.au || "", projs: [...projsOf(b)], cat, cat0: { ...cat }, nova: {}, capaImg: e.capaImg || "", capaCor: e.capaCor || "", capaMudou: false };
  lvMostra(); const f = $("#lvw [data-a=lvfecha].iconbtn"); if (f) f.focus({ preventScroll: true });
}
function lvFecha() { if (!LV) return; const id = LV.id; LV = null; lvMostra(); const f = [...document.querySelectorAll('[data-a="lvabre"]')].find(x => x.dataset.id === id); if (f) f.focus({ preventScroll: true }); }
function lvLe() { if (!LV) return; const t = $("#lv-ti"), a = $("#lv-au"); if (t) LV.ti = t.value; if (a) LV.au = a.value; document.querySelectorAll("[data-nova]").forEach(i => { LV.nova[i.dataset.nova] = i.value; }); }
function lvPrevia() {
  const b = byId(LV.id);
  const url = LV.capaCor ? "" : safeImg(LV.capaImg) || (LV.capaMudou ? "" : capaDe(b));
  return `<span class="cover" style="width:92px;height:138px;flex:none">${url ? `<img src="${esc(url)}" alt="">` : arteCapa(LV.id, LV.ti, LV.au, LV.capaCor)}</span>`;
}
function lvMostra() {
  let w = $("#lvw"); if (!w) { w = document.createElement("div"); w.id = "lvw"; document.body.appendChild(w); }
  if (!LV || !byId(LV.id)) { w.innerHTML = ""; return; }
  const topo = ($(".sheet", w) || {}).scrollTop || 0;
  const cats = pid => [...new Set(["Sem categoria", ...livrosDe(pid).map(b => catOf(b, pid)), LV.cat[pid]])];
  w.innerHTML = `<div class="sheet-ov" data-a="lvfecha"><div class="sheet" role="dialog" aria-modal="true" aria-label="Editar livro" style="max-width:560px;display:flex;flex-direction:column;gap:14px">
  <div class="between"><h2 class="disp" style="font-size:26px;margin:0">Editar livro</h2><button class="iconbtn" data-a="lvfecha" aria-label="Fechar">${svg(UI.x)}</button></div>
  <div class="row" style="gap:16px;align-items:flex-start">${lvPrevia()}<div style="display:flex;flex-direction:column;gap:8px;min-width:0">
    <button class="btn ghost" data-a="lvimg">Enviar imagem</button>
    <span class="small muted" style="font-weight:700">Ou uma cor</span>
    <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center">${CORES.map(c => `<button data-a="lvcor" data-v="${c}" aria-label="Cor ${c}" aria-pressed="${LV.capaCor === c}" style="width:44px;height:44px;border-radius:50%;background:${c};cursor:pointer;border:3px solid ${LV.capaCor === c ? "var(--ink)" : "transparent"}"></button>`).join("")}<input type="color" id="lv-cor" aria-label="Outra cor" value="${esc(LV.capaCor || "#6D3DF2")}" style="width:44px;height:44px;border:0;background:none;padding:0;cursor:pointer"></div>
  </div></div>
  <label class="field">Título<input type="text" id="lv-ti" maxlength="200" value="${esc(LV.ti)}"></label>
  <label class="field">Autoria<input type="text" id="lv-au" maxlength="200" value="${esc(LV.au)}"></label>
  <span style="font-weight:700">Em quais projetos?</span>
  <div style="display:flex;flex-wrap:wrap;gap:8px">${projetos().map(p => `<button class="chip pj" data-a="lvproj" data-v="${esc(p.id)}" aria-pressed="${LV.projs.includes(p.id)}" style="${vc(p.cor)}">${esc(p.nome)}</button>`).join("")}</div>
  ${projetos().filter(p => LV.projs.includes(p.id) && p.org === "cat").map(p => `<label class="field">Categoria em ${esc(p.nome)}<select data-lvcat="${esc(p.id)}">${cats(p.id).map(c => `<option${LV.nova[p.id] === undefined && LV.cat[p.id] === c ? " selected" : ""}>${esc(c)}</option>`).join("")}<option value="__nova"${LV.nova[p.id] !== undefined ? " selected" : ""}>+ Nova categoria…</option></select></label>${LV.nova[p.id] !== undefined ? `<input type="text" data-nova="${esc(p.id)}" maxlength="60" value="${esc(LV.nova[p.id])}" placeholder="Nome da nova categoria" aria-label="Nome da nova categoria">` : ""}`).join("")}
  <button class="btn wide" data-a="lvsalva">Salvar</button></div></div><input type="file" id="lv-file" accept="image/*" hidden>`;
  $(".sheet", w).scrollTop = topo;
}
function lvImagem(file) {
  if (!file) return;
  resizeImg(file, 300, 436).then(url => {
    // o servidor aceita até 20 mil caracteres por livro: reduz até caber
    return new Promise(ok => { const img = new Image(); img.onload = () => { let w = 300, q = .8, u = url; const cv = document.createElement("canvas"); while (u.length > 15000 && w > 120) { cv.width = w; cv.height = Math.round(w * 436 / 300); cv.getContext("2d").drawImage(img, 0, 0, cv.width, cv.height); u = cv.toDataURL("image/jpeg", q); if (q > .5) q -= .1; else w -= 30; } ok(u); }; img.src = url; });
  }).then(u => { if (!LV) return; lvLe(); Object.assign(LV, { capaImg: u, capaCor: "", capaMudou: true }); lvMostra(); }).catch(() => toast("Não consegui abrir essa imagem"));
}
function lvSalva() {
  lvLe(); const id = LV.id, b = byId(id), orig = CAT.find(x => x.id === id) || S.extras[id] || b;
  const ti = LV.ti.trim(); if (!ti) return toast("O título é obrigatório");
  const p = {};
  if (ti !== b.ti) p.ti = ti;
  if (LV.au.trim() !== (b.au || "")) p.au = LV.au.trim();
  if (String(LV.projs) !== String(projsOf(b))) p.projs = LV.projs;
  const trp = {}; LV.projs.forEach(pid => { const c = LV.nova[pid] !== undefined ? LV.nova[pid].trim() : LV.cat[pid]; if (c && c !== LV.cat0[pid]) trp[pid] = c; });
  if (Object.keys(trp).length) p.trp = { ...(S.est[id] || {}).trp, ...trp };
  if (LV.capaMudou) { p.capaImg = LV.capaImg; p.capaCor = LV.capaCor; if (!(S.est[id] || {}).isbn && !orig.isbn) p.capaT = 1; }
  if (Object.keys(p).length) setEst(id, p);
  lvFecha(); render(); toast("Livro salvo");
}
function edAbre(id) {
  const b = byId(id); if (!b) return;
  const e = S.est[id] || {}, au = String(b.au || "").split(/[,;(/]/)[0].trim();
  ED = { id, q: (String(b.ti).split(/[(:;/]/)[0].trim() + (/^(an[oô]nimo|v[aá]rios)/i.test(au) ? "" : " " + au)).trim(), txt: e.edicao || (id.startsWith("X") ? b.ed : "") || "", isbn: isbnDe(b), res: null, busy: false, msg: "" };
  edMostra(); const f = $("#edw [data-a=edfecha].iconbtn"); if (f) f.focus({ preventScroll: true });
  edBusca(ED.q);
}
function edFecha() { if (!ED) return; const id = ED.id; stopScan(); ED = null; edMostra(); const f = [...document.querySelectorAll('[data-a="edabre"]')].find(x => x.dataset.id === id); if (f) f.focus({ preventScroll: true }); }
function edMostra() {
  let w = $("#edw"); if (!w) { w = document.createElement("div"); w.id = "edw"; document.body.appendChild(w); }
  const b = ED && byId(ED.id); if (!b) { w.innerHTML = ""; return; }
  const foco = document.activeElement && w.contains(document.activeElement) ? document.activeElement.id : "", topo = ($(".sheet", w) || {}).scrollTop || 0;
  w.innerHTML = `<div class="sheet-ov" data-a="edfecha"><div class="sheet" role="dialog" aria-modal="true" aria-label="Editar edição" style="max-width:560px">
  <div class="between"><h2 class="disp" style="font-size:26px;margin:0">Editar edição</h2><button class="iconbtn" data-a="edfecha" aria-label="Fechar">${svg(UI.x)}</button></div>
  <p class="muted small" style="margin:0">${esc(b.ti)}${b.au ? " · " + esc(b.au) : ""}. Suas datas, notas e avaliação não mudam.</p>
  <button class="btn ink wide" data-a="scan">${svg(UI.scan, "i")} Ler código de barras</button>
  <div id="scan" hidden><div class="scanbox"><video id="scan-v" playsinline muted autoplay></video><div class="scanframe"></div><div class="scanline"></div></div><p class="muted small" id="scan-msg" style="text-align:center">Aponte para o código de barras do livro.</p><button class="btn ghost wide" data-a="scanstop">Cancelar leitura</button></div>
  <label class="field" for="ed-q">Ou busque por título, tradução, editora ou ISBN</label>
  <div style="display:flex;gap:8px"><label class="search" style="flex:1;min-width:0;border:1.5px solid var(--line)"><span class="sr">Buscar edição</span><input id="ed-q" type="search" maxlength="120" value="${esc(ED.q)}" autocomplete="off" enterkeyhint="search" style="min-width:0"></label><button class="btn" data-a="edbusca">Buscar</button></div>
  <div role="status">${ED.busy ? `<p class="muted small" style="margin:4px 0">Buscando edições…</p>` : ED.msg ? `<p class="muted small" style="margin:4px 0">${esc(ED.msg)}</p>` : ""}</div>
  ${ED.res && ED.res.length ? `<div><p class="small" style="margin:0 0 4px;font-weight:700">Toque na sua edição${ED.res.length > 1 ? ` · ${ED.res.length} encontradas` : ""}</p><div style="max-height:44svh;overflow:auto">${ED.res.map((r, i) => `<button class="bk" data-a="edpick" data-i="${i}"${ED.busy ? " disabled" : ""}>${cover({ id: "_e" + i, ti: r.ti, au: r.au, capa: r.capa, projs: projsOf(b) }, 52, 76)}<span class="t"><b>${esc(r.ti)}</b><span style="white-space:normal">${esc(r.ed || r.au || "Editora não informada")}</span>${r.isbn ? `<span>ISBN ${esc(r.isbn)}</span>` : ""}</span>${r.isbn && r.isbn === isbnDe(b) ? `<span class="pill br">Atual</span>` : ""}</button>`).join("")}</div></div>` : ""}
  <p class="small" style="margin:10px 0 0;font-weight:700">Não achou? Preencha à mão</p>
  <label class="field">Edição<input type="text" id="ed-txt" maxlength="200" value="${esc(ED.txt)}" placeholder="Editora, ano, tradução"></label>
  <label class="field">ISBN<input type="text" id="ed-isbn" inputmode="numeric" maxlength="20" value="${esc(ED.isbn)}" placeholder="978…"></label>
  <button class="btn wide" data-a="edsalva"${ED.busy ? " disabled" : ""}>Salvar</button></div></div>`;
  $(".sheet", w).scrollTop = topo; if (foco) { const f = document.getElementById(foco); if (f) f.focus(); }
}
async function edBusca(q) {
  q = String(q || "").trim(); if (q.length < 2) return toast("Digite pelo menos 2 letras");
  const c = isbnFrom(q), vez = ++buscaVez; edLe(); Object.assign(ED, { q, busy: true, msg: "", res: null }); edMostra();
  let res = [], msg = "";
  if (c) { const i = await dadosIsbn(c); if (i && i.ti) res = [i]; else msg = i ? "As bases de livros não responderam. Tente de novo." : "Não encontrei este ISBN. Preencha a edição à mão e salve."; }
  else { try { const r = await api("GET", null, LIVROS + "?q=" + encodeURIComponent(q)); res = r.itens; if (!res.length) msg = r.tudoFalhou ? "As bases de livros não responderam. Tente de novo." : "Nenhuma edição encontrada. Tente só o título, leia o código de barras ou preencha à mão."; } catch (e) { msg = "As bases de livros não responderam. Tente de novo."; } }
  if (!ED || vez !== buscaVez) return;
  if (scan) { ED.busy = false; ED.res = res; ED.msg = msg; return; } // câmera aberta: não refaz o painel agora
  edLe(); if (c && !res.length) ED.isbn = c; Object.assign(ED, { busy: false, res, msg }); edMostra();
}
/* Grava a edição: só edição, ISBN, capa e páginas. Status, datas, notas e avaliação ficam como estão. */
function edGrava(id, x) {
  const b = byId(id); if (!b) return; const e = S.est[id] || {}, capa = safeUrl(x.capa), ed = String(x.ed || "").slice(0, 200), isbn = x.isbn || "";
  const p = { edicao: ed, isbn, capa, capaI: capa ? isbn : "", capaT: capa ? 0 : 1 };
  if (+x.pags > 0 && +x.pags < 20000 && !(+e.pag > +x.pags)) p.pags = Math.round(+x.pags);
  if (capa) { p.capaImg = ""; p.capaCor = ""; }
  capaTentada.delete(id);
  setEst(id, p);
  if (id.startsWith("X")) put("extras", id, { ...b, ed, isbn, capa }); // livro adicionado no app: a ficha guarda os mesmos dados
  edFecha(); toast("Edição salva");
}
async function edSalva() {
  edLe(); const id = ED.id, b = byId(id), txt = ED.txt.trim(), cru = ED.isbn.trim(), isbn = cru ? isbnFrom(cru) : "", antes = isbnDe(b), txt0 = (S.est[id] || {}).edicao || (id.startsWith("X") ? b.ed : "") || "";
  if (cru && !isbn) return toast("ISBN inválido. Confira os números.");
  if (isbn === antes) { if (id.startsWith("X")) put("extras", id, { ...b, ed: txt }); setEst(id, { edicao: txt }); edFecha(); return toast("Edição salva"); }
  if (!isbn) return edGrava(id, { ed: txt });
  const eu = ED; ED.busy = true; edMostra(); const i = await dadosIsbn(isbn), x = i && i.ti ? i : {};
  if (ED !== eu) return;
  edGrava(id, { ...x, isbn, ed: txt && txt !== txt0 ? txt : x.ed || txt });
}
/* Devolve a edição, null (não existe nas bases) ou { rede: true } (não deu para consultar). */
async function dadosIsbn(isbn) {
  try { const r = await api("GET", null, LIVROS + "?isbn=" + encodeURIComponent(isbn)); return r.livro || (r.semResposta ? { rede: true } : null); } catch (e) { return { rede: true }; }
}
async function lookup(isbn) {
  ADD.msg = "Buscando " + isbn + "…"; render();
  const info = await dadosIsbn(isbn);
  if (V.route[0] !== "adicionar") return;
  if (info && info.rede) { ADD.msg = "As bases de livros não responderam. Tente de novo."; ADD.match = []; return render(); }
  if (!info) { ADD.msg = "Não encontrei esse ISBN nas bases. Preencha à mão."; ADD.match = []; return render(); }
  Object.assign(ADD, { ti: info.ti, au: info.au, ed: info.ed, capa: info.capa, isbn: info.isbn, pags: info.pags || 0 }, { passo: "confirma", msg: "" });
  const t = norm(info.ti); ADD.match = CAT.filter(b => { const n = norm(String(b.ti).split(/[(:;]/)[0]); return n.length >= 4 && (t.includes(n) || n.includes(t)); }).slice(0, 3).map(b => b.id);
  render(); scrollTo(0, 0);
}

/* ---------- perfil ---------- */
function perfilView() {
  const pf = perfil(), P = projetos(), la = lidosAno(), lendo = dosProjetos().filter(b => stOf(b) === "Lendo").length;
  const porP = P.map(p => ({ p, n: la.filter(b => projsOf(b).includes(p.id)).length })), fora = la.filter(b => !projsOf(b).length).length;
  const max = Math.max(1, ...porP.map(x => x.n), fora);
  const ult = all().filter(b => stOf(b) === "Lido" && (S.est[b.id] || {}).fim).sort((a, b) => S.est[b.id].fim.localeCompare(S.est[a.id].fim))[0];
  const em = trilhas().map(t => { const it = t.itens.map(byId).filter(Boolean); return { t, it, lid: it.filter(b => stOf(b) === "Lido").length }; }).filter(x => x.lid > 0 && x.lid < x.it.length)[0];
  const meta = +pf.meta || 0;
  const MES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
  const porMes = MES.map((_, i) => la.filter(b => +String(S.est[b.id].fim).slice(5, 7) === i + 1).length), maxM = Math.max(4, ...porMes);
  const mesAtual = new Date().getFullYear() === +ANO ? new Date().getMonth() : 11;
  const naoLidos = semLer();
  const grafMes = `<div class="card gcard" style="padding:18px 16px 14px"><div class="mchart" role="img" aria-label="Livros lidos por mês em ${ANO}: ${MES.map((m, i) => m + " " + porMes[i]).join(", ")}">${porMes.map((n, i) => `<div class="mcol${i > mesAtual ? " fut" : ""}"><span class="mv">${n || ""}</span><span class="mb"><i style="height:${n ? Math.max(6, n / maxM * 100) : 0}%"></i></span><span class="ml">${MES[i]}</span></div>`).join("")}</div><p class="small muted" style="margin:10px 0 0">${la.length ? `Média de ${(la.length / (mesAtual + 1)).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} por mês até agora.` : "Quando você marcar um livro como Lido, ele aparece no mês em que terminou."}</p></div>`;
  const estante = `<div class="card" style="padding:16px 18px"><div class="between" style="align-items:baseline"><span><b class="disp" style="font-size:34px">${naoLidos.length}</b> <span class="muted small">${naoLidos.length === 1 ? "livro seu ainda não lido" : "livros seus ainda não lidos"}</span></span>${naoLidos.length > 4 ? `<button class="link" data-a="go" data-r="estante">Ver todos</button>` : ""}</div>${naoLidos.length ? `<div class="list" style="margin-top:6px">${naoLidos.slice(0, 4).map(bookRow).join("")}</div>` : `<p class="small muted" style="margin:8px 0 0">Tudo o que você tem já foi lido. Ou ainda não marcou “Tenho” nos seus livros.</p>`}</div>`;
  const stat = (n, t, cor) => `<div style="display:flex;flex-direction:column;align-items:center;gap:2px;padding:6px 4px"><b class="disp" style="font-size:34px${cor ? ";color:" + cor : ""}">${n}</b><span class="small muted" style="text-align:center">${t}</span></div>`;
  return `<div class="pcover" style="${pf.capa ? `background-image:url('${esc(safeImg(pf.capa))}')` : ""}"><button class="iconbtn" data-a="pfimg" data-k="capa" aria-label="Trocar capa" title="Trocar capa" style="position:absolute;top:calc(14px + env(safe-area-inset-top,0px));right:16px;background:rgb(27 18 56/.45);border:0;color:#fff">${svg(UI.camera)}</button><input type="file" id="pffile" accept="image/*" hidden></div>
  <div class="phead"><div class="avwrap"><div class="avatar big" style="${pf.foto ? `background-image:url('${esc(safeImg(pf.foto))}')` : ""}">${pf.foto ? "" : logo(120, "#FFB81C", "#1F0B3D", "#6D3DF2")}</div><button class="avcam" data-a="pfimg" data-k="foto" aria-label="Trocar foto" title="Trocar foto">${svg(UI.camera, "i")}</button></div>
    <div class="pact"><button class="btn ghost" style="min-height:42px;font-size:14px" data-a="go" data-r="perfil-editar">Editar perfil</button><button class="btn ghost" style="min-height:42px;font-size:14px" data-a="go" data-r="config">${svg(UI.gear, "i")} Configurações</button></div>
    <div class="pinfo"><h1 class="disp" style="font-size:32px">${esc(pf.nome)}</h1>${pf.usuario ? `<p class="muted" style="margin:4px 0 0">${esc(pf.usuario)}</p>` : ""}${pf.bio ? `<p style="margin:8px 0 0;max-width:560px">${esc(pf.bio)}</p>` : ""}</div></div>
  ${syncMsg ? offline() : ""}
  <div class="card pstats">${stat(la.length, `lidos em ${ANO}${meta && pf.mostrarMeta ? ` · meta ${meta}` : ""}`)}${stat(P.length, "projetos ativos")}${stat(lendo, "lendo agora", "var(--acc)")}${stat(quero().length, "quero ler")}</div>
  ${meta && pf.mostrarMeta ? `<div style="margin-top:10px"><span class="bar" style="height:10px"><i style="width:${Math.min(100, la.length / meta * 100)}%;background:var(--lime)"></i></span><p class="small muted" style="margin:6px 0 0">${la.length} de ${meta} livros da meta de ${ANO}</p></div>` : ""}
  <div class="wide2 pwide"><div class="sec"><div class="sec-h"><h2>Projetos ativos</h2></div><div class="pgrid">${P.map(p => { const L = livrosDe(p.id), c = contar(L); return `<button data-a="projeto" data-id="${esc(p.id)}" class="card" style="overflow:hidden;padding:0;text-align:left;color:var(--ink);display:flex;flex-direction:column"><span style="height:92px;width:100%;background:${esc(p.cor)};display:flex;align-items:center;justify-content:center"><span class="picon" style="--c:transparent;--cf:${tinta(p.cor)};width:64px;height:64px">${psvg(p.icone)}</span></span><span style="padding:12px 14px 14px;display:flex;flex-direction:column;gap:8px;width:100%"><b class="disp" style="font-size:clamp(15px,1.2vw,18px);font-weight:700;overflow-wrap:anywhere">${esc(p.nome)}</b><span class="bar" style="height:6px"><i style="width:${L.length ? c.Lido / L.length * 100 : 0}%;background:${esc(p.cor)}"></i></span><span class="small muted">${c.Lido} de ${L.length} lido${L.length === 1 ? "" : "s"}</span></span></button>`; }).join("")}</div></div>
  <div class="sec"><div class="sec-h"><h2>Lidos em ${ANO} por projeto</h2></div><div class="card" style="padding:18px;display:flex;flex-direction:column;gap:14px">${porP.map(({ p, n }) => `<div style="display:grid;grid-template-columns:110px minmax(0,1fr) 30px;gap:10px;align-items:center"><span class="small" style="font-weight:700">${esc(p.nome)}</span><span class="bar" style="height:12px"><i style="width:${n / max * 100}%;background:${esc(p.cor)}"></i></span><b style="text-align:right">${n}</b></div>`).join("")}${fora ? `<div style="display:grid;grid-template-columns:110px minmax(0,1fr) 30px;gap:10px;align-items:center"><span class="small" style="font-weight:700">Sem projeto</span><span class="bar" style="height:12px"><i style="width:${fora / max * 100}%;background:var(--mut)"></i></span><b style="text-align:right">${fora}</b></div>` : ""}</div></div></div>
  <div class="wide2 pst"><div class="sec"><div class="sec-h"><h2>Lidos por mês em ${ANO}</h2></div>${grafMes}</div><div class="sec"><div class="sec-h"><h2>Na estante, sem ler</h2><button class="link" data-a="go" data-r="fisica">Ver estante física</button></div>${estante}</div></div>
  ${ult || em ? `<div class="sec"><div class="sec-h"><h2>Marcos</h2></div><div class="grid2 lg">${ult ? `<button class="dark" data-a="livro" data-id="${esc(ult.id)}" style="text-align:left;padding:18px;display:flex;flex-direction:column;gap:6px;border:0"><span class="small" style="font-weight:700;color:var(--lime)">${esc(fmtD(S.est[ult.id].fim))}</span><span class="disp" style="font-size:22px;font-weight:700;line-height:1.05">${esc(ult.ti)}</span><span class="small" style="opacity:.75">Última leitura concluída</span></button>` : ""}${em ? `<button class="card" data-a="trilha" data-id="${esc(em.t.id)}" style="text-align:left;padding:18px;display:flex;flex-direction:column;gap:6px;color:var(--ink)"><span class="small" style="font-weight:700;color:var(--acc)">Trilha em andamento</span><span class="disp" style="font-size:22px;font-weight:700;line-height:1.05">${esc(em.t.nome)}</span><span class="small muted">${em.lid} de ${em.it.length} lidos</span></button>` : ""}<button class="card" data-a="go" data-r="compras" style="text-align:left;padding:18px;display:flex;flex-direction:column;gap:6px;color:var(--ink)"><span class="small" style="font-weight:700;color:var(--pink)">Compras</span><span class="disp" style="font-size:22px;font-weight:700;line-height:1.05">${quero().length} na lista</span><span class="small muted">Livros marcados como “Quero”</span></button></div></div>` : ""}`;
}
function perfilEditar() {
  const pf = perfil(), D = V.draftPf || (V.draftPf = { ...pf });
  return `${formBar("Editar perfil", "saveperfil")}<div class="narrow">
  <div style="position:relative;margin-top:10px"><button data-a="pickimg" data-k="capa" style="width:100%;height:150px;border-radius:24px;border:0;background:#2A2050 center/cover no-repeat;color:#CFB8FF;font-size:13px;${D.capa ? `background-image:url('${esc(safeImg(D.capa))}')` : ""}">${D.capa ? "" : "Toque para escolher a capa"}</button>
  <button data-a="pickimg" data-k="foto" class="avatar" aria-label="Trocar foto" style="position:absolute;left:18px;bottom:-40px;width:88px;height:88px;${D.foto ? `background-image:url('${esc(safeImg(D.foto))}')` : ""}">${D.foto ? "" : logo(80, "#FFB81C", "#1F0B3D", "#6D3DF2")}</button></div>
  <div class="row imgacts">${D.foto ? `<button class="link" data-a="ajustaimg" data-k="foto">Ajustar foto</button><button class="link" data-a="rmimg" data-k="foto">Remover foto</button>` : ""}${D.capa ? `<button class="link" data-a="ajustaimg" data-k="capa">Ajustar capa</button><button class="link" data-a="rmimg" data-k="capa">Remover capa</button>` : ""}</div>
  <div style="display:flex;flex-direction:column;gap:14px;margin-top:${D.foto || D.capa ? 6 : 50}px">
  <label class="field">Nome<input type="text" id="pf-nome" maxlength="60" value="${esc(D.nome)}"></label>
  <label class="field">Usuário<input type="text" id="pf-usuario" maxlength="40" value="${esc(D.usuario)}" placeholder="@seunome"></label>
  <label class="field">Sobre você<textarea id="pf-bio" maxlength="240">${esc(D.bio)}</textarea></label>
  <div class="dark" style="padding:16px;display:flex;flex-direction:column;gap:8px"><span class="kicker" style="color:var(--lime)">Meta de ${ANO}</span><div class="between"><button class="iconbtn" data-a="meta" data-d="-1" aria-label="Diminuir meta" style="background:none;border:1.5px solid #5B3A94;color:inherit;font-size:22px;width:48px;height:48px">−</button><span style="display:flex;flex-direction:column;align-items:center"><b class="disp" style="font-size:48px">${+D.meta || "—"}</b><span class="small" style="opacity:.75">livros no ano</span></span><button class="iconbtn" data-a="meta" data-d="1" aria-label="Aumentar meta" style="background:var(--lime);border:0;color:#1F0B3D;font-size:22px;width:48px;height:48px">+</button></div><span class="small" style="opacity:.75;text-align:center">Até agora: ${lidosAno().length} lidos em ${ANO}.</span></div>
  <div class="card between" style="padding:14px 16px"><b style="font-size:15px">Mostrar a meta no perfil</b><button class="toggle" role="switch" data-a="mostrameta" aria-checked="${!!D.mostrarMeta}" aria-label="Mostrar a meta no perfil"></button></div>
  <input type="file" id="imgfile" accept="image/*" hidden></div></div>`;
}
function resizeImg(file, w, h) {
  return new Promise((ok, no) => {
    if (!/^image\//.test(file.type) || file.size > 25e6) return no();
    const img = new Image(), url = URL.createObjectURL(file);
    img.onload = () => { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; const s = Math.max(w / img.width, h / img.height), dw = img.width * s, dh = img.height * s; cv.getContext("2d").drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh); URL.revokeObjectURL(url); ok(cv.toDataURL("image/jpeg", 0.82)); };
    img.onerror = () => { URL.revokeObjectURL(url); no(); }; img.src = url;
  });
}
/* ajuste de foto e capa: arrastar para posicionar e zoom */
function abrirCorte(src, k, novo, aoUsar) {
  const R = k === "foto" ? { w: 1, h: 1, ow: 480, oh: 480, nome: "foto" } : { w: 5, h: 2, ow: 1600, oh: 640, nome: "capa" };
  const ov = document.createElement("div"); ov.className = "crop-ov"; ov.setAttribute("role", "dialog"); ov.setAttribute("aria-modal", "true"); ov.setAttribute("aria-label", "Ajustar " + R.nome);
  ov.innerHTML = `<div class="crop-card"><div class="between"><b style="font-size:17px">Ajustar ${R.nome}</b><span class="small muted">Arraste a imagem</span></div><div class="crop-box${k === "foto" ? " round" : ""}" style="aspect-ratio:${R.w}/${R.h}"><img alt="" draggable="false"></div><label class="field">Zoom<input type="range" min="1" max="4" step="0.01" value="1"></label><div class="grid2"><button class="btn ghost" data-c="no">Cancelar</button><button class="btn" data-c="ok">Usar esta parte</button></div></div>`;
  document.body.appendChild(ov);
  const box = ov.querySelector(".crop-box"), img = ov.querySelector("img"), zoom = ov.querySelector("input");
  let iw = 0, ih = 0, W = 0, H = 0, s0 = 1, z = 1, x = 0, y = 0, drag = null;
  const fechar = () => { ov.remove(); document.removeEventListener("keydown", esc_); };
  const esc_ = e => { if (e.key === "Escape") fechar(); };
  document.addEventListener("keydown", esc_);
  const clamp = () => { const s = s0 * z; x = Math.min(0, Math.max(W - iw * s, x)); y = Math.min(0, Math.max(H - ih * s, y)); };
  const draw = () => { const s = s0 * z; clamp(); img.style.width = iw * s + "px"; img.style.height = ih * s + "px"; img.style.transform = `translate(${x}px,${y}px)`; };
  img.onload = () => { iw = img.naturalWidth; ih = img.naturalHeight; const r = box.getBoundingClientRect(); W = r.width; H = r.height; s0 = Math.max(W / iw, H / ih); x = (W - iw * s0) / 2; y = (H - ih * s0) / 2; draw(); };
  img.onerror = () => { fechar(); toast("Não consegui abrir essa imagem"); };
  img.src = src;
  box.addEventListener("pointerdown", e => { drag = { px: e.clientX, py: e.clientY, x, y }; box.setPointerCapture(e.pointerId); });
  box.addEventListener("pointermove", e => { if (!drag) return; x = drag.x + e.clientX - drag.px; y = drag.y + e.clientY - drag.py; draw(); });
  box.addEventListener("pointerup", () => { drag = null; }); box.addEventListener("pointercancel", () => { drag = null; });
  box.addEventListener("wheel", e => { e.preventDefault(); zoom.value = Math.min(4, Math.max(1, +zoom.value - e.deltaY / 400)); zoom.dispatchEvent(new Event("input")); }, { passive: false });
  zoom.addEventListener("input", () => { const s1 = s0 * z, nz = +zoom.value, s2 = s0 * nz, cx = (W / 2 - x) / s1, cy = (H / 2 - y) / s1; z = nz; x = W / 2 - cx * s2; y = H / 2 - cy * s2; draw(); });
  ov.addEventListener("click", e => {
    const c = e.target.closest("[data-c]"); if (!c && e.target !== ov) return;
    if (!c || c.dataset.c === "no") return fechar();
    const s = s0 * z, cv = document.createElement("canvas"); cv.width = R.ow; cv.height = R.oh;
    cv.getContext("2d").drawImage(img, -x / s, -y / s, W / s, H / s, 0, 0, R.ow, R.oh);
    const url = cv.toDataURL("image/jpeg", 0.85);
    if (aoUsar) { fechar(); return aoUsar(url); }
    if (novo) { V.origPf = V.origPf || {}; V.origPf[k] = src; }
    V.draftPf[k] = url; fechar(); render();
  });
  setTimeout(() => ov.querySelector('[data-c="ok"]').focus(), 30);
}
function keepPf() { if (!V.draftPf) V.draftPf = { ...perfil() }; const D = V.draftPf; [["nome", "pf-nome"], ["usuario", "pf-usuario"], ["bio", "pf-bio"]].forEach(([k, id]) => { const el = $("#" + id); if (el) D[k] = el.value; }); }

/* ---------- projetos: novo e editar ---------- */
function projetoForm(pid) {
  const p0 = pid ? proj(pid) : null; if (pid && !p0) return notFound();
  const D = V.draftPj && V.draftPj._for === (pid || "") ? V.draftPj : (V.draftPj = { _for: pid || "", nome: p0 ? p0.nome : "", sub: p0 ? p0.sub || "" : "", cor: p0 ? p0.cor : "#FF9CCB", icone: p0 ? p0.icone : "livro", org: p0 ? p0.org || "cat" : "cat" });
  return `${formBar(pid ? "Editar projeto" : "Novo projeto", "saveprojeto", pid ? "Salvar" : "Criar")}<div class="narrow">
  <div style="margin-top:10px;border-radius:28px;${vc(D.cor)};background:var(--c);color:var(--cf);padding:20px;position:relative;overflow:hidden;min-height:150px;display:flex;flex-direction:column;justify-content:flex-end">${psvg(D.icone, "bgicon")}<span class="kicker" style="position:relative;opacity:.85">Prévia</span><span class="disp" style="position:relative;font-size:36px">${esc(D.nome || "Nome do projeto")}</span></div>
  <div style="display:flex;flex-direction:column;gap:14px;margin-top:18px">
  <label class="field">Nome<input type="text" id="pj-nome" maxlength="40" value="${esc(D.nome)}" placeholder="Ex.: Moradia e cidade"></label>
  <label class="field">Descrição<input type="text" id="pj-sub" maxlength="140" value="${esc(D.sub)}" placeholder="Do que trata este projeto"></label>
  <div class="field">Cor<div class="swatches">${CORES.map(c => `<button data-a="pjcor" data-v="${c}" style="--c:${c}" aria-label="Cor ${c}" aria-pressed="${D.cor === c}"></button>`).join("")}</div></div>
  <div class="field">Ícone<div class="icons">${Object.keys(PICON).map(k => `<button data-a="pjicone" data-v="${k}" aria-label="Ícone ${k}" aria-pressed="${D.icone === k}">${psvg(k)}</button>`).join("")}</div></div>
  <div class="field">Organizar os livros por<div class="seg">${[["cat", "Categorias"], ["autor", "Autoria"], ["nenhum", "Sem divisão"]].map(([k, n]) => `<button data-a="pjorg" data-v="${k}" aria-pressed="${D.org === k}">${n}</button>`).join("")}</div></div>
  <button class="btn wide" style="min-height:56px;font-size:17px" data-a="saveprojeto">${pid ? "Salvar projeto" : "Criar projeto"}</button>
  ${pid ? `<button class="btn danger wide" data-a="apagaprojeto" data-id="${esc(pid)}">Apagar projeto</button><p class="small muted" style="margin:0;text-align:center">Os livros e as trilhas continuam salvos. Se você restaurar o projeto, tudo volta para ele.</p>` : ""}</div></div>`;
}
const keepPj = () => { if (!V.draftPj) projetoForm(V.route[0] === "projeto-editar" ? V.route[1] : ""); const D = V.draftPj; if (!D) return; const n = $("#pj-nome"), s = $("#pj-sub"); if (n) D.nome = n.value; if (s) D.sub = s.value; };

/* ---------- configurações ---------- */
function configView() {
  const row = (a, ic, t, s, right = svg(UI.next, "i")) => `<button class="setrow" data-a="${a}"><span class="ic">${svg(ic)}</span><span class="t"><b>${t}</b><span>${s}</span></span>${right}</button>`;
  return `${top("Configurações", { back: 1, backLabel: "Perfil", size: 36 })}<div class="narrow">
  <div class="sec"><p class="kicker muted">Conta</p><div class="card" style="padding:2px 16px">${row("go\" data-r=\"perfil-editar", UI.edit, "Editar perfil", "Foto, capa, nome e meta do ano")}${row("info-senha", UI.lock, "Senha do app", "Fica na Vercel (variável APP_PASSWORD). Este aparelho guarda só uma sessão de 30 dias, não a senha.")}</div></div>
  <div class="sec"><p class="kicker muted">Aparência</p><div class="seg">${[["auto", "Automático"], ["claro", "Claro"], ["escuro", "Escuro"]].map(([k, n]) => `<button data-a="tema" data-v="${k}" aria-pressed="${PREF.tema === k}">${n}</button>`).join("")}</div></div>
  <div class="sec"><p class="kicker muted">Livros</p><div class="card" style="padding:2px 16px">${row("capas", UI.img, "Capas automáticas", "Pelo ISBN da sua edição ou pelo título", `<span class="toggle" role="switch" aria-checked="${PREF.capas}"></span>`)}${row("go\" data-r=\"marcar-tenho", UI.check, "Marcar lidos como “Tenho”", (() => { const k = lidosSemTenho().length; return k ? plural(k, "livro lido ainda sem “Tenho”", "livros lidos ainda sem “Tenho”") : "Todos os lidos já estão marcados"; })())}</div></div>
  <div class="sec"><p class="kicker muted">Seus dados</p><div class="card" style="padding:2px 16px">${row("go\" data-r=\"apagados", UI.trash, "Apagados", (n => n ? plural(n, "item para restaurar", "itens para restaurar") : "Nada apagado")(APAGADOS.reduce((n, g) => n + g.lista().length, 0)))}${row("export", UI.down, "Baixar backup", "Arquivo .json com tudo")}${row("import", UI.up, "Importar backup", "Aceita o .json deste app")}${row("csv", UI.copy, "Copiar tudo (CSV)", "Para colar numa planilha")}</div></div>
  <div class="sec"><p class="kicker muted">Aparelho</p><div class="card" style="padding:2px 16px"><button class="setrow" data-a="logout" style="color:var(--perigo)"><span class="ic" style="color:var(--perigo)">${svg(UI.out)}</span><span class="t"><b>Sair deste aparelho</b><span>Apaga a sessão, o cache e as mudanças não enviadas daqui</span></span></button><button class="setrow" data-a="sairtodos" style="color:var(--perigo)"><span class="ic" style="color:var(--perigo)">${svg(UI.lock)}</span><span class="t"><b>Sair de todos os aparelhos</b><span>Encerra a sessão no celular e no computador. Vai pedir a senha de novo.</span></span></button></div></div>
  <p class="small muted" style="text-align:center;margin-top:20px">Pinakes · versão 3.0</p><input type="file" id="imp" accept=".json,application/json" hidden></div>`;
}

/* ---------- cursos ----------
   cursos: nome, quem oferece, link, projeto, estado (quero, fazendo, feito), aulas [{id, n, ok}] e livros [ids].
   cnotas: anotações, cada uma ligada a um curso e a uma aula (aula vazia = curso inteiro).
   diplomas: dados e miniatura; a imagem grande fica em /api/diploma. */
const ESTADOS = [["quero", "Quero fazer"], ["fazendo", "Fazendo"], ["feito", "Concluído"]];
const vivos = coll => Object.values(S[coll]).filter(x => x && x.id && !x.apagado);
const cursos = () => vivos("cursos").sort((a, b) => (b.ts || 0) - (a.ts || 0));
const curso = id => cursos().find(c => c.id === id);
const notasDe = cid => vivos("cnotas").filter(n => n.curso === cid).sort((a, b) => (b.ts || 0) - (a.ts || 0));
const diplomas = () => vivos("diplomas").sort((a, b) => String(b.fim || "").localeCompare(String(a.fim || "")) || (b.ts || 0) - (a.ts || 0));
const diploma = id => diplomas().find(x => x.id === id);
const corProj = pid => (proj(pid) || {}).cor || "#6D3DF2";
const aulasDe = c => Array.isArray(c.aulas) ? c.aulas : [];
const nomeAula = (c, aid) => { const i = aulasDe(c).findIndex(a => a.id === aid); return i < 0 ? "Curso inteiro" : `Aula ${i + 1} · ${aulasDe(c)[i].n}`; };
/* No mural entram os diplomas e também os cursos concluídos que ainda não têm diploma. */
const mural = () => { const D = diplomas(), com = new Set(D.map(x => x.curso).filter(Boolean)); return D.map(x => ({ d: x, nome: x.nome, quem: x.quem, fim: x.fim, cor: corProj(x.proj) })).concat(cursos().filter(c => c.estado === "feito" && !com.has(c.id)).map(c => ({ c, nome: c.nome, quem: c.quem, fim: c.fim, cor: corProj(c.proj) }))).sort((a, b) => String(b.fim || "").localeCompare(String(a.fim || ""))); };
/* Link digitado: completa com https:// e recusa o que não for endereço. "" = vazio, null = inválido. */
const limpaLink = v => { const x = String(v || "").trim(); if (!x) return ""; const u = safeUrl(/^https?:\/\//i.test(x) ? x.replace(/^http:/i, "https:") : "https://" + x); return u && /^https:\/\/[^/]+\.[^/]+/.test(u) && u.length <= 500 ? u : null; };

function cursoCard(c) {
  const A = aulasDe(c), ok = A.filter(a => a.ok).length, px = A.findIndex(a => !a.ok), p = proj(c.proj);
  return `<button class="card ccard" data-a="go" data-r="curso" data-id="${esc(c.id)}"><span class="between"><span class="cproj" style="${vc(corProj(c.proj))}">${esc(p ? p.nome : "Sem projeto")}</span>${A.length ? `<span class="small muted">${ok} de ${plural(A.length, "aula", "aulas")}</span>` : ""}</span>
  <b class="disp" style="font-size:24px;font-weight:700;line-height:1.1;overflow-wrap:anywhere">${esc(c.nome)}</b>${A.length ? `<span class="bar"><i style="width:${ok / A.length * 100}%;background:${esc(corProj(c.proj))}"></i></span>` : ""}
  <span class="small muted" style="overflow-wrap:anywhere">${px >= 0 ? `Próxima: aula ${px + 1}, ${esc(A[px].n)}` : A.length ? "Todas as aulas feitas" : esc(c.quem || "Sem aulas cadastradas")}</span></button>`;
}
const muralBotao = () => { const n = mural().length; return `<button class="dark muralbt" data-a="go" data-r="mural"><svg width="64" height="52" viewBox="0 0 64 52" aria-hidden="true"><rect x="2" y="2" width="38" height="28" rx="3" fill="#FFFFFF" stroke="#9D7BFF" stroke-width="4"></rect><rect x="24" y="20" width="38" height="28" rx="3" fill="#FFFFFF" stroke="#FF4B2B" stroke-width="4"></rect><path d="M32 29h16M32 35h10" stroke="#1F0B3D" stroke-width="2.4" stroke-linecap="round"></path><circle cx="53" cy="39" r="4" fill="#FFB81C" stroke="#1F0B3D" stroke-width="1.6"></circle></svg><span style="flex:1;display:flex;flex-direction:column;gap:2px"><b class="disp" style="font-size:22px;font-weight:700;line-height:1.1">Mural de diplomas</b><span class="small" style="opacity:.8">${n ? plural(n, "curso concluído", "cursos concluídos") : "Nenhum diploma ainda"}</span></span>${svg(UI.next, "i")}</button>`; };
function cursosView() {
  const C = cursos(), g = k => C.filter(c => (c.estado || "fazendo") === k);
  const linha = c => `<button class="setrow" data-a="go" data-r="curso" data-id="${esc(c.id)}"><i style="width:12px;height:12px;border-radius:4px;flex:none;background:${esc(corProj(c.proj))}"></i><span class="t"><b style="overflow-wrap:anywhere">${esc(c.nome)}</b><span>${esc([c.quem, (proj(c.proj) || {}).nome].filter(Boolean).join(" · "))}</span></span>${svg(UI.next, "i")}</button>`;
  const lista = (k, t) => g(k).length ? `<div class="sec"><div class="sec-h"><h2>${t}</h2></div><div class="card" style="padding:2px 16px">${g(k).map(linha).join("")}</div></div>` : "";
  return `${top("Cursos", { back: 1, backLabel: "Início", right: `<button class="btn lime" style="min-height:44px;font-size:14px" data-a="go" data-r="curso-editar">+ Novo curso</button>` })}
  <div style="margin-top:18px">${muralBotao()}</div>
  ${C.length ? "" : `<div class="card empty" style="margin-top:14px"><b class="disp">Nenhum curso ainda</b><span class="muted">Cadastre um curso para guardar as aulas, as anotações e o diploma.</span><button class="btn" data-a="go" data-r="curso-editar">Cadastrar curso</button></div>`}
  ${g("fazendo").length ? `<div class="sec"><div class="sec-h"><h2>Fazendo agora</h2></div><div class="cgrid">${g("fazendo").map(cursoCard).join("")}</div></div>` : ""}${lista("quero", "Quero fazer")}${lista("feito", "Concluídos")}`;
}
function inicioCursos() {
  const F = cursos().filter(c => (c.estado || "fazendo") === "fazendo").slice(0, 3);
  return `<section class="s12"><div class="sec-h"><h2>Cursos</h2><button class="link" data-a="go" data-r="cursos">Ver cursos</button></div><div class="cgrid">${F.map(cursoCard).join("")}${muralBotao()}</div></section>`;
}
function cursoView(id) {
  const c = curso(id); if (!c) return notFound();
  const A = aulasDe(c), ok = A.filter(a => a.ok).length, N = notasDe(id), p = proj(c.proj), tudo = (V.caulas || {})[id];
  const i0 = A.length > 8 && !tudo ? Math.max(0, Math.min(A.length - 6, (x => x < 0 ? A.length : x)(A.findIndex(a => !a.ok)) - 3)) : 0, vis = A.length > 8 && !tudo ? A.slice(i0, i0 + 6) : A;
  const chaves = [...A.filter(a => N.some(n => n.aula === a.id)).map(a => a.id), ...(N.some(n => !A.some(a => a.id === n.aula)) ? [""] : [])];
  const f0 = (V.cnf || {})[id], f = f0 !== undefined && chaves.includes(f0) ? f0 : "*", aulaOk = n => A.some(a => a.id === n.aula) ? n.aula : "";
  const NV = f === "*" ? N : N.filter(n => aulaOk(n) === f), L = (c.livros || []).map(byId).filter(Boolean), D = diplomas().find(x => x.curso === id);
  const chip = (v, n) => `<button class="chip" data-a="cnfiltro" data-id="${esc(id)}" data-v="${esc(v)}" aria-pressed="${f === v}">${n}</button>`;
  return `<div class="hero" style="${vc(corProj(c.proj))}"><div class="between"><button class="iconbtn" data-a="back" aria-label="Voltar">${svg(UI.back)}</button><button class="iconbtn" data-a="go" data-r="curso-editar" data-id="${esc(id)}" aria-label="Editar curso">${svg(UI.edit)}</button></div>
    <h1 class="disp" style="font-size:40px;margin-top:18px;overflow-wrap:anywhere">${esc(c.nome)}</h1><p style="margin:8px 0 0;font-size:15px">${esc([c.quem, p && p.nome, (ESTADOS.find(e => e[0] === c.estado) || ESTADOS[1])[1]].filter(Boolean).join(" · "))}</p>
    ${safeUrl(c.link) ? `<a class="btn" href="${esc(safeUrl(c.link))}" target="_blank" rel="noopener noreferrer" style="margin-top:16px;min-height:44px;font-size:14px;background:#FFFFFF;color:#1F0B3D">Abrir site do curso</a>` : ""}</div>
  ${syncMsg ? offline() : ""}<div class="wide2"><div><div class="sec"><div class="sec-h"><h2>Aulas</h2>${A.length ? `<b style="color:var(--acc2)">${ok} de ${A.length}</b>` : ""}</div>
  ${A.length ? `<div class="card" style="padding:2px 16px">${vis.map(a => `<button class="setrow caula" data-a="caula" data-id="${esc(id)}" data-v="${esc(a.id)}" role="checkbox" aria-checked="${!!a.ok}"><span class="cbx">${svg(UI.check, "i")}</span><span class="t"><b style="overflow-wrap:anywhere">${A.indexOf(a) + 1}. ${esc(a.n)}</b></span></button>`).join("")}${A.length > 8 ? `<button class="link" data-a="caulas" data-id="${esc(id)}">${tudo ? "Mostrar menos" : `Ver todas as ${A.length} aulas`}</button>` : ""}</div>`
    : `<div class="card empty"><span class="muted">Nenhuma aula cadastrada.</span><button class="btn ghost" data-a="go" data-r="curso-editar" data-id="${esc(id)}">Adicionar aulas</button></div>`}</div>
  <div class="sec"><div class="sec-h"><h2>Livros do curso</h2></div><div class="clivros">${L.map(b => `<button data-a="livro" data-id="${esc(b.id)}" aria-label="${esc(b.ti)}">${cover(b, 104, 150)}${stOf(b) ? pill(stOf(b)) : ""}</button>`).join("")}<button class="cmais" data-a="go" data-r="curso-livros" data-id="${esc(id)}">${L.length ? "Editar livros" : "+ Ligar livro"}</button></div></div></div>
  <div><div class="sec"><div class="sec-h" style="align-items:center"><h2>Anotações</h2><button class="btn ink" style="min-height:44px;font-size:14px" data-a="go" data-r="cnota" data-id="${esc(id)}" data-x="nova" data-y="${esc(f === "*" ? "" : f)}">+ Nova</button></div>
  ${chaves.length > 1 ? `<div class="chips" style="margin-bottom:12px">${chip("*", "Todas")}${chaves.map(k => chip(k, k ? "Aula " + (A.findIndex(a => a.id === k) + 1) : "Curso inteiro")).join("")}</div>` : ""}
  <div style="display:flex;flex-direction:column;gap:12px">${NV.map(n => `<div class="note"><span class="small" style="font-weight:700;color:var(--acc2);overflow-wrap:anywhere">${esc(nomeAula(c, n.aula))}</span><p style="overflow-wrap:anywhere">${esc(n.texto)}</p><div class="between"><span class="small muted">${esc(fmtD(n.criado))}</span><span class="row" style="gap:18px"><button class="link" data-a="go" data-r="cnota" data-id="${esc(id)}" data-x="${esc(n.id)}">Editar</button><button class="link perigo" data-a="cnapaga" data-id="${esc(n.id)}">Apagar</button></span></div></div>`).join("") || `<div class="card empty"><span class="muted">Nenhuma anotação ainda.</span></div>`}</div></div>
  <div class="sec">${D ? `<button class="btn lime wide" data-a="go" data-r="diploma" data-id="${esc(D.id)}">Ver diploma</button>` : `<button class="btn lime wide" data-a="go" data-r="diploma-editar" data-id="novo" data-x="${esc(id)}">${c.estado === "feito" ? "Enviar diploma" : "Concluir e enviar diploma"}</button>`}</div></div></div>`;
}

/* Formulários de curso, anotação e diploma: o que está sendo digitado fica em FORM,
   e assim uma gravação em segundo plano redesenha a tela sem apagar nada. */
let FORM = null;
const form = (chave, cria) => (FORM && FORM.chave === chave ? FORM : (FORM = { ...cria(), chave })).d;
const campo = (rot, k, v, ex = "") => `<label class="field">${rot}<input type="text" id="f-${k}" data-f="${k}" value="${esc(v || "")}" ${ex}></label>`;
const campoProj = d => `<div class="field">Projeto<div class="chips" style="flex-wrap:wrap">${projetos().map(p => `<button class="chip pj" style="${vc(p.cor)}" data-a="fset" data-k="proj" data-v="${esc(p.id)}" aria-pressed="${d.proj === p.id}">${esc(p.nome)}</button>`).join("")}<button class="chip" data-a="fset" data-k="proj" data-v="" aria-pressed="${!proj(d.proj)}">Nenhum</button></div></div>`;
function cursoForm(id) {
  const c0 = id ? curso(id) : null; if (id && !c0) return notFound();
  const d = form("curso/" + (id || ""), () => ({ d: c0 ? { ...c0, estado: c0.estado || "fazendo", aulas: aulasDe(c0).map(a => ({ ...a })) } : { nome: "", quem: "", link: "", proj: "", estado: "fazendo", aulas: [], livros: [] } }));
  return `${formBar(id ? "Editar curso" : "Novo curso", "savecurso")}<div class="narrow" style="display:flex;flex-direction:column;gap:16px;padding-top:10px">
  ${campo("Nome do curso", "nome", d.nome, 'maxlength="140"')}${campo("Quem oferece", "quem", d.quem, 'maxlength="100" placeholder="Ex.: Coursera"')}${campo("Link do curso (opcional)", "link", d.link, 'maxlength="500" inputmode="url" autocapitalize="off" placeholder="https://"')}
  <div class="field">Situação<div class="seg">${ESTADOS.map(([k, n]) => `<button data-a="fset" data-k="estado" data-v="${k}" aria-pressed="${d.estado === k}">${n}</button>`).join("")}</div></div>${campoProj(d)}
  <div><div class="sec-h"><h2>Aulas</h2>${d.aulas.length ? `<span class="muted small">${d.aulas.length}</span>` : ""}</div>${d.aulas.length ? `<div class="card" style="padding:2px 12px;margin-bottom:12px">${d.aulas.map((a, i) => `<div class="step fstep"><span class="n">${i + 1}</span><input type="text" class="input" id="fa-${esc(a.id)}" data-fa="${i}" maxlength="140" value="${esc(a.n)}" aria-label="Nome da aula ${i + 1}" style="min-height:44px;padding:0 12px"><button class="mv" data-a="famove" data-i="${i}" data-d="-1" aria-label="Subir aula ${i + 1}"${i ? "" : " disabled"}>↑</button><button class="mv" data-a="famove" data-i="${i}" data-d="1" aria-label="Descer aula ${i + 1}"${i === d.aulas.length - 1 ? " disabled" : ""}>↓</button><button class="mv perigo" data-a="fadel" data-i="${i}" aria-label="Apagar aula ${i + 1}">✕</button></div>`).join("")}</div>` : ""}
  <label class="field">Adicionar aulas (uma por linha)<textarea id="f-novas" data-f="novas" style="min-height:80px" placeholder="Pode colar a lista inteira aqui">${esc(d.novas || "")}</textarea></label><button class="btn ghost" style="margin-top:8px" data-a="faadd">Adicionar aulas</button></div>
  <button class="btn wide" data-a="savecurso">${id ? "Salvar curso" : "Criar curso"}</button>${id ? `<button class="btn danger wide" data-a="capaga" data-id="${esc(id)}">Apagar curso</button>` : ""}</div>`;
}
const novasAulas = d => { String(d.novas || "").split("\n").map(x => x.trim().slice(0, 140)).filter(Boolean).forEach(n => { if (d.aulas.length < 300) d.aulas.push({ id: newId("a") + d.aulas.length, n, ok: false }); }); d.novas = ""; };
function cnotaForm(cid, nid, aula) {
  const c = curso(cid), n0 = nid === "nova" ? null : vivos("cnotas").find(n => n.id === nid); if (!c || (nid !== "nova" && !n0)) return notFound();
  const A = aulasDe(c), d = form(`cnota/${cid}/${nid}/${aula || ""}`, () => ({ d: n0 ? { ...n0 } : { curso: cid, aula: aula || "", texto: "" } }));
  return `${formBar(n0 ? "Editar anotação" : "Nova anotação", "savecnota")}<div class="narrow" style="display:flex;flex-direction:column;gap:16px;padding-top:10px"><p class="muted" style="margin:0;overflow-wrap:anywhere">${esc(c.nome)}</p>
  <label class="field">Aula<select id="f-aula" data-f="aula">${A.map((a, i) => `<option value="${esc(a.id)}"${d.aula === a.id ? " selected" : ""}>${i + 1}. ${esc(a.n)}</option>`).join("")}<option value=""${A.some(a => a.id === d.aula) ? "" : " selected"}>Curso inteiro</option></select></label>
  <label class="field">Anotação<textarea id="f-texto" data-f="texto" maxlength="20000" style="min-height:300px">${esc(d.texto)}</textarea></label>
  <button class="btn wide" data-a="savecnota">Salvar anotação</button>${n0 ? `<button class="btn danger wide" data-a="cnapaga" data-id="${esc(nid)}" data-volta="1">Apagar anotação</button>` : ""}</div>`;
}
function cursoLivros(id) {
  const c = curso(id); if (!c) return notFound();
  const L = (c.livros || []).map(byId).filter(Boolean), q = norm(V.q.cl || "").trim(), res = q.length > 1 ? all().filter(b => !(c.livros || []).includes(b.id) && norm(`${b.ti} ${b.au}`).includes(q)).slice(0, 12) : [];
  return `${top("Livros do curso", { back: 1, backLabel: c.nome, size: 34 })}<div class="narrow">
  <label class="search" style="margin-top:14px">${svg(UI.buscar)}<span class="sr">Buscar livro para ligar</span><input id="clq" type="search" value="${esc(V.q.cl || "")}" placeholder="Busque título ou autor" autocomplete="off"></label>
  ${q.length > 1 ? (res.length ? `<div class="card list" style="margin-top:8px">${res.map(b => `<button class="bk" data-a="clmais" data-id="${esc(id)}" data-v="${esc(b.id)}">${cover(b, 34, 48)}<span class="t"><b>${esc(b.ti)}</b><span>${esc(b.au)}</span></span><span class="pill">+ Ligar</span></button>`).join("")}</div>` : `<p class="muted">Nenhum livro encontrado no Pinakes.</p>`) : ""}
  <div class="sec"><div class="sec-h"><h2>Ligados a este curso</h2><span class="muted small">${L.length}</span></div>${L.length ? `<div class="card list">${L.map(b => `<div class="bk">${cover(b, 34, 48)}<span class="t"><b>${esc(b.ti)}</b><span>${esc(b.au)}</span></span><button class="link perigo" data-a="cltira" data-id="${esc(id)}" data-v="${esc(b.id)}" aria-label="Tirar ${esc(b.ti)} do curso">Tirar</button></div>`).join("")}</div>` : `<p class="muted">Nenhum livro ligado.</p>`}</div></div>`;
}

/* ---------- mural de diplomas ---------- */
const DIMG = new Map(), dimgBusca = new Set(); // imagens grandes já baixadas nesta visita
const imgDe = d => safeImg(DIMG.get(d.id)) || safeImg(d.thumb);
const papel = (x, grande) => `<span class="papel${grande ? " grande" : ""}"><span class="small" style="color:#5B4B78">Curso concluído</span><b class="disp">${esc(x.nome)}</b><span class="pe"><span><b>${esc(perfil().nome)}</b><br>${esc([x.fim ? fmtD(x.fim) : "", x.quem].filter(Boolean).join(" · "))}</span><svg width="44" height="50" viewBox="0 0 58 66" aria-hidden="true"><path d="M18 38l-6 26 17-9 17 9-6-26z" fill="#4B23B8"></path><circle cx="29" cy="25" r="24" fill="#FFB81C"></circle><path d="M19 25l7 7 13-14" fill="none" stroke="#1F0B3D" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"></path></svg></span></span>`;
function muralView() {
  const M = mural();
  return `${top("Mural de diplomas", { back: 1, backLabel: "Cursos", size: 38, right: M.length ? `<button class="btn ink" style="min-height:44px;font-size:14px" data-a="go" data-r="diploma-editar" data-id="novo">Enviar diploma</button>` : "" })}
  ${M.length ? `<div class="mural">${M.map(x => { const u = x.d && imgDe(x.d); return `<button class="quadro" style="${vc(x.cor)}" ${x.d ? `data-a="go" data-r="diploma" data-id="${esc(x.d.id)}"` : `data-a="go" data-r="curso" data-id="${esc(x.c.id)}"`} aria-label="Abrir ${esc(x.nome)}">${u ? `<img src="${esc(u)}" data-dimg="${esc(x.d.id)}" alt="">` : papel(x)}</button>`; }).join("")}</div>`
    : `<div class="card empty" style="margin-top:18px"><b class="disp">Nenhum diploma ainda</b><span class="muted">Envie o PDF ou a imagem do diploma, ou conclua um curso.</span><button class="btn" data-a="go" data-r="diploma-editar" data-id="novo">Enviar diploma</button></div>`}`;
}
function diplomaView(id) {
  const x = diploma(id); if (!x) return notFound(); const u = imgDe(x), c = curso(x.curso);
  return `${top(x.nome, { back: 1, backLabel: "Mural de diplomas", size: 34, right: `<button class="iconbtn" data-a="go" data-r="diploma-editar" data-id="${esc(id)}" aria-label="Editar diploma">${svg(UI.edit)}</button>`, sub: [x.quem, x.fim ? fmtD(x.fim) : "", (proj(x.proj) || {}).nome].filter(Boolean).join(" · ") })}
  <div class="umdiploma"><div class="quadro grande" style="${vc(corProj(x.proj))}">${u ? `<img src="${esc(u)}" data-dimg="${esc(id)}" alt="Diploma de ${esc(x.nome)}">` : papel(x, 1)}</div>
  <div style="display:flex;flex-wrap:wrap;gap:10px;margin-top:22px">${safeUrl(x.link) ? `<a class="btn" href="${esc(safeUrl(x.link))}" target="_blank" rel="noopener noreferrer">Verificar diploma</a>` : ""}${x.img ? `<button class="btn ghost" data-a="dbaixa" data-id="${esc(id)}">Baixar imagem</button>` : `<button class="btn" data-a="go" data-r="diploma-editar" data-id="${esc(id)}">Enviar arquivo</button>`}${c ? `<button class="btn ghost" data-a="go" data-r="curso" data-id="${esc(c.id)}">Abrir curso</button>` : ""}<button class="btn danger" data-a="dapaga" data-id="${esc(id)}">Apagar</button></div></div>`;
}
function diplomaForm(id, cid) {
  const x0 = id === "novo" ? null : diploma(id); if (id !== "novo" && !x0) return notFound();
  const c0 = !x0 && cid ? curso(cid) : null, usados = new Set(diplomas().filter(x => x.id !== id).map(x => x.curso));
  const d = form(`diploma/${id}/${cid || ""}`, () => ({ d: x0 ? { ...x0 } : { curso: c0 ? c0.id : "", nome: c0 ? c0.nome : "", quem: c0 ? c0.quem : "", proj: c0 ? c0.proj : "", fim: (c0 && c0.fim) || today(), link: "", thumb: "", img: 0 } }));
  const u = safeImg(d.nova) || (x0 ? imgDe(x0) : ""), C = cursos().filter(c => !usados.has(c.id));
  return `${formBar(x0 ? "Editar diploma" : "Enviar diploma", "savediploma")}<div class="narrow" style="display:flex;flex-direction:column;gap:16px;padding-top:10px">
  <div class="quadro grande" style="${vc(corProj(d.proj))}">${u ? `<img src="${esc(u)}"${d.nova || !x0 ? "" : ` data-dimg="${esc(id)}"`} alt="Prévia do diploma">` : `<span class="papel vazio">${V.dlendo ? "Abrindo o arquivo…" : "O diploma aparece aqui depois que você escolher o arquivo"}</span>`}</div>
  <div><button class="btn lime wide" data-a="darquivo"${V.dlendo ? " disabled" : ""}>${u ? "Trocar arquivo" : "Escolher arquivo"}</button><p class="small muted" style="text-align:center;margin:8px 0 0">PDF, JPG ou PNG. Do PDF, entra a primeira página.</p><input type="file" id="d-file" accept="application/pdf,image/jpeg,image/png,image/webp,.pdf" hidden></div>
  ${C.length ? `<label class="field">Curso cadastrado<select id="f-curso" data-f="curso"><option value="">Nenhum (só o diploma)</option>${C.map(c => `<option value="${esc(c.id)}"${d.curso === c.id ? " selected" : ""}>${esc(c.nome)}</option>`).join("")}</select></label>` : ""}
  ${campo("Nome do curso", "nome", d.nome, 'maxlength="140"')}${campo("Quem emitiu", "quem", d.quem, 'maxlength="100" placeholder="Ex.: Coursera"')}
  <label class="field">Data de conclusão<input type="date" id="f-fim" data-f="fim" value="${esc(d.fim || "")}"></label>${campo("Link de verificação (opcional)", "link", d.link, 'maxlength="500" inputmode="url" autocapitalize="off" placeholder="https://"')}${campoProj(d)}
  <button class="btn wide" data-a="savediploma"${V.dsalvando ? " disabled" : ""}>${V.dsalvando ? "Enviando…" : "Salvar diploma"}</button>${x0 ? `<button class="btn danger wide" data-a="dapaga" data-id="${esc(id)}">Apagar diploma</button>` : ""}</div>`;
}
/* Baixa as imagens grandes do que está na tela, uma por vez, e troca a miniatura. */
async function buscaDiplomas() {
  for (const el of document.querySelectorAll("img[data-dimg]")) {
    const id = el.dataset.dimg, x = S.diplomas[id]; if (!x || !x.img || DIMG.has(id) || dimgBusca.has(id)) continue;
    dimgBusca.add(id);
    try { const { img } = await api("GET", null, DIPL + "?id=" + encodeURIComponent(id)); if (safeImg(img)) { DIMG.set(id, img); document.querySelectorAll("img[data-dimg]").forEach(i => { if (i.dataset.dimg === id) i.src = img; }); } } catch (e) {} finally { dimgBusca.delete(id); }
  }
}
const DIPL = "/api/diploma";
/* Desenha a origem (imagem ou página de PDF) em JPEG, diminuindo até caber no limite de caracteres. */
function emJpeg(src, w0, h0, larg, max) {
  let w = Math.min(larg, w0), q = .88, u = "";
  for (let i = 0; i < 20; i++) {
    const cv = document.createElement("canvas"); cv.width = Math.round(w); cv.height = Math.max(1, Math.round(w * h0 / w0));
    const cx = cv.getContext("2d"); cx.fillStyle = "#fff"; cx.fillRect(0, 0, cv.width, cv.height); cx.imageSmoothingQuality = "high"; cx.drawImage(src, 0, 0, cv.width, cv.height);
    u = cv.toDataURL("image/jpeg", q); if (u.length <= max) return u;
    if (q > .6) q -= .08; else w *= .82;
  }
  throw new Error("grande");
}
async function leDiploma(file) {
  let src, w, h, limpa = () => {};
  if (file.type === "application/pdf" || /\.pdf$/i.test(file.name)) {
    const pdfjs = await import("/vendor/pdfjs/pdf.min.mjs"); pdfjs.GlobalWorkerOptions.workerSrc = "/vendor/pdfjs/pdf.worker.min.mjs";
    const tarefa = pdfjs.getDocument({ data: await file.arrayBuffer(), isEvalSupported: false }); limpa = () => tarefa.destroy();
    const pg = await (await tarefa.promise).getPage(1), v1 = pg.getViewport({ scale: 1 }), vp = pg.getViewport({ scale: 1600 / Math.max(v1.width, v1.height) });
    src = document.createElement("canvas"); src.width = w = Math.round(vp.width); src.height = h = Math.round(vp.height);
    await pg.render({ canvasContext: src.getContext("2d"), viewport: vp, background: "#fff" }).promise;
  } else {
    const url = URL.createObjectURL(file); limpa = () => URL.revokeObjectURL(url);
    src = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = url; }); w = src.naturalWidth; h = src.naturalHeight;
  }
  try { return { nova: emJpeg(src, w, h, h > w ? 1130 : 1600, 850000), thumb: emJpeg(src, w, h, 440, 30000) }; } finally { limpa(); }
}
async function escolheDiploma(file) {
  if (!file || !FORM) return; const chave = FORM.chave;
  if (file.size > 25e6) return toast("Escolha um arquivo de até 25 MB");
  V.dlendo = true; render();
  try { const r = await leDiploma(file); if (FORM && FORM.chave === chave) Object.assign(FORM.d, r); }
  catch (e) { toast(e && e.name === "PasswordException" ? "Este PDF tem senha. Envie uma imagem dele." : "Não consegui abrir esse arquivo. Envie PDF, JPG ou PNG."); }
  finally { V.dlendo = false; render(); }
}
async function salvaDiploma() {
  const [, id0, cid] = V.route, F = FORM; if (!F || V.dsalvando || V.dlendo) return; const d = F.d;
  const nome = String(d.nome || "").trim(), link = limpaLink(d.link); if (!nome) return toast("Escreva o nome do curso"); if (link === null) return toast("Confira o link de verificação");
  const novo = id0 === "novo", id = novo ? (F.id || (F.id = newId("d"))) : id0;
  if (d.nova) {
    V.dsalvando = true; render();
    try { await api("POST", { id, img: d.nova }, DIPL); }
    catch (e) { V.dsalvando = false; if (e.code === 401) return sessaoTerminou(); render(); return toast(e.code ? "O servidor recusou a imagem. Tente outro arquivo." : "Para enviar o arquivo, precisa de internet."); }
    V.dsalvando = false; DIMG.set(id, d.nova);
  }
  const c = curso(d.curso);
  const x = { id, curso: c ? c.id : "", nome: nome.slice(0, 140), quem: String(d.quem || "").trim().slice(0, 100), proj: d.proj || "", fim: d.fim || "", link, thumb: safeImg(d.thumb), img: d.nova ? Date.now() : d.img || 0, ts: d.ts || Date.now() };
  if (c && (c.estado !== "feito" || c.fim !== x.fim)) put("cursos", c.id, { ...c, estado: "feito", fim: x.fim });
  put("diplomas", id, x); if (FORM === F) FORM = null; toast("Diploma salvo");
  if (V.route[0] !== "diploma-editar") return;
  if (novo) { history.replaceState(null, "", "#diploma/" + id); V.route = ["diploma", id]; render(); scrollTo(0, 0); } else back();
}
function acaoCurso(a, d) {
  const F = FORM && FORM.d;
  switch (a) {
    case "fset": if (F) F[d.k] = d.v; return render();
    case "faadd": if (!F) return; if (!String(F.novas || "").trim()) return toast("Escreva o nome da aula primeiro"); novasAulas(F); return render();
    case "famove": { const i = +d.i, j = i + +d.d; [F.aulas[i], F.aulas[j]] = [F.aulas[j], F.aulas[i]]; return render(); }
    case "fadel": { const x = F.aulas[+d.i], n = vivos("cnotas").filter(n => n.aula === x.id).length;
      return confirma("Apagar esta aula?", `“${x.n}” sai do curso quando você salvar.${n ? " As anotações dela continuam, em “Curso inteiro”." : ""}`).then(sim => { if (sim && FORM && FORM.d === F) { F.aulas = F.aulas.filter(y => y !== x); render(); } }); }
    case "savecurso": { if (!F) return; const nome = String(F.nome || "").trim(), link = limpaLink(F.link); if (!nome) return toast("Escreva o nome do curso"); if (link === null) return toast("Confira o link do curso");
      novasAulas(F); const novo = !F.id, id = F.id || newId("c"), aulas = F.aulas.map(x => ({ ...x, n: x.n.trim().slice(0, 140) })).filter(x => x.n);
      put("cursos", id, { id, nome: nome.slice(0, 140), quem: String(F.quem || "").trim().slice(0, 100), link, proj: F.proj || "", estado: F.estado, fim: F.estado === "feito" ? F.fim || today() : "", aulas, livros: (curso(id) || F).livros || [], ts: F.ts || Date.now() });
      FORM = null; toast(novo ? "Curso criado" : "Curso salvo"); if (!novo) return back(); history.replaceState(null, "", "#curso/" + id); V.route = ["curso", id]; render(); return scrollTo(0, 0); }
    case "capaga": { const c = curso(d.id); if (!c) return; const n = notasDe(c.id).length;
      return confirma("Apagar este curso?", `“${c.nome}” sai do app${n ? `, junto com ${plural(n, "anotação", "anotações")}` : ""}. O diploma, se houver, continua no mural. Você pode restaurar em Configurações, Apagados.`).then(sim => { if (!sim) return; put("cursos", c.id, { ...c, apagado: Date.now() }); FORM = null; toast("Curso apagado"); go("cursos"); }); }
    case "caula": { const c = curso(d.id); if (c) put("cursos", c.id, { ...c, aulas: aulasDe(c).map(x => x.id === d.v ? { ...x, ok: !x.ok } : x) }); return; }
    case "caulas": V.caulas = { ...V.caulas, [d.id]: !(V.caulas || {})[d.id] }; return render();
    case "cnfiltro": V.cnf = { ...V.cnf, [d.id]: d.v }; return render();
    case "savecnota": { if (!F) return; const texto = String(F.texto || "").trim(); if (!texto) return toast("Escreva a anotação primeiro"); const id = F.id || newId("n");
      put("cnotas", id, { id, curso: F.curso, aula: F.aula || "", texto: texto.slice(0, 20000), criado: F.criado || today(), ts: F.ts || Date.now() }); FORM = null; toast("Anotação salva"); return back(); }
    case "cnapaga": { const n = S.cnotas[d.id]; if (!n) return;
      return confirma("Apagar esta anotação?", `“${n.texto.slice(0, 80)}${n.texto.length > 80 ? "…" : ""}” Você pode restaurar em Configurações, Apagados.`).then(sim => { if (!sim) return; put("cnotas", n.id, { ...n, apagado: Date.now() }); toast("Anotação apagada"); if (d.volta) { FORM = null; back(); } }); }
    case "clmais": { const c = curso(d.id); V.q.cl = ""; if (c) put("cursos", c.id, { ...c, livros: [...(c.livros || []), d.v] }); return toast("Livro ligado ao curso"); }
    case "cltira": { const c = curso(d.id); if (c) put("cursos", c.id, { ...c, livros: (c.livros || []).filter(x => x !== d.v) }); return toast("Livro tirado do curso"); }
    case "darquivo": { const f = $("#d-file"); f.value = ""; f.onchange = () => escolheDiploma(f.files[0]); return f.click(); }
    case "savediploma": return salvaDiploma();
    case "dapaga": { const x = diploma(d.id); if (!x) return;
      return confirma("Apagar este diploma?", `“${x.nome}” sai do mural. Você pode restaurar em Configurações, Apagados.`).then(sim => { if (!sim) return; put("diplomas", x.id, { ...x, apagado: Date.now() }); FORM = null; toast("Diploma apagado"); go("mural"); }); }
    case "dbaixa": { const x = diploma(d.id); return (DIMG.has(d.id) ? Promise.resolve({ img: DIMG.get(d.id) }) : api("GET", null, DIPL + "?id=" + encodeURIComponent(d.id))).then(({ img }) => { if (!safeImg(img)) throw 0; const l = document.createElement("a"); l.href = img; l.download = "diploma-" + (norm(x.nome).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "curso") + ".jpg"; document.body.appendChild(l); l.click(); l.remove(); }).catch(() => toast("Não consegui baixar a imagem")); }
  }
}

/* ---------- apagados ---------- */
const semMarca = (o, k) => { const x = { ...o }; delete x[k]; return x; };
const APAGADOS = [
  { k: "livro", nome: "Livros", lista: () => todos().filter(apagadoEm).map(b => ({ id: b.id, ti: b.ti, sub: b.au, em: apagadoEm(b) })), volta: id => put("est", id, semMarca(S.est[id], "apagado")) },
  { k: "trilha", nome: "Trilhas", lista: () => todasTrilhas().filter(t => t.apagada).map(t => ({ id: t.id, ti: t.nome, sub: plural(t.itens.length, "livro", "livros"), em: t.apagada })), volta: id => put("trilhas", id, semMarca(S.trilhas[id], "apagada")) },
  { k: "projeto", nome: "Projetos", lista: () => todosProjetos().filter(p => p.apagado).map(p => ({ id: p.id, ti: p.nome, sub: plural(livrosDe(p.id).length, "livro", "livros"), em: p.apagado })), volta: id => put("projetos", id, semMarca(S.projetos[id], "apagado")) },
  ...[["curso", "Cursos", "cursos", x => [x.nome, x.quem]], ["cnota", "Anotações de cursos", "cnotas", x => [x.texto.slice(0, 90), (S.cursos[x.curso] || {}).nome]], ["diploma", "Diplomas", "diplomas", x => [x.nome, x.quem]]].map(([k, nome, coll, txt]) => ({ k, nome, lista: () => Object.values(S[coll]).filter(x => x && x.apagado).map(x => ({ id: x.id, ti: txt(x)[0], sub: txt(x)[1], em: x.apagado })), volta: id => put(coll, id, semMarca(S[coll][id], "apagado")) }))
];
function apagadosView() {
  const G = APAGADOS.map(g => [g, g.lista().sort((a, b) => (+b.em || 0) - (+a.em || 0))]).filter(x => x[1].length);
  const dia = em => em > 1e12 ? "apagado em " + new Date(em).toLocaleDateString("pt-BR") : "";
  return `${top("Apagados", { back: 1, backLabel: "Configurações", size: 36, sub: G.length ? "Restaurar coloca o item de volta como estava." : "" })}<div class="narrow">
  ${G.map(([g, L]) => `<div class="sec"><div class="sec-h"><h2>${g.nome}</h2><span class="muted small">${L.length}</span></div><div class="card" style="padding:2px 16px">${L.map(x => `<div class="setrow"><span class="t"><b style="overflow-wrap:anywhere">${esc(x.ti)}</b><span>${esc([x.sub, dia(x.em)].filter(Boolean).join(" · "))}</span></span><button class="btn ghost" style="min-height:44px;font-size:14px" data-a="restaura" data-k="${g.k}" data-id="${esc(x.id)}" aria-label="Restaurar ${esc(x.ti)}">Restaurar</button></div>`).join("")}</div></div>`).join("") || `<div class="card empty" style="margin-top:14px"><b class="disp">Nada apagado</b><span class="muted">O que você apagar aparece aqui, para restaurar se precisar.</span></div>`}</div>`;
}
/* Pergunta antes de apagar. Fica fora de #main, para uma gravação em segundo plano não fechar a pergunta. */
let fechaConfirma = null;
function confirma(titulo, texto, ok = "Apagar") {
  if (fechaConfirma) fechaConfirma(false);
  return new Promise(resp => {
    const antes = document.activeElement, w = document.createElement("div");
    w.innerHTML = `<div class="sheet-ov" style="z-index:70"><div class="sheet" role="alertdialog" aria-modal="true" aria-labelledby="cf-t" aria-describedby="cf-x"><h2 class="disp" id="cf-t" style="font-size:26px">${esc(titulo)}</h2><p id="cf-x" style="margin:0 0 8px;overflow-wrap:anywhere">${esc(texto)}</p><button class="btn wide" data-cf="1" style="background:#B0184F">${esc(ok)}</button><button class="btn ghost wide" data-cf="0">Cancelar</button></div></div>`;
    document.body.appendChild(w);
    const tecla = e => { if (e.key === "Escape") { e.stopPropagation(); fechaConfirma(false); } if (e.key === "Tab") { const B = [...w.querySelectorAll("button")], i = B.indexOf(document.activeElement); e.preventDefault(); B[(i + (e.shiftKey ? B.length - 1 : 1)) % B.length].focus(); } };
    fechaConfirma = v => { fechaConfirma = null; document.removeEventListener("keydown", tecla, true); w.remove(); if (!v && antes && antes.isConnected) antes.focus({ preventScroll: true }); resp(v); };
    document.addEventListener("keydown", tecla, true);
    w.addEventListener("click", e => { const b = e.target.closest("[data-cf]"); if (b) fechaConfirma(b.dataset.cf === "1"); else if (e.target.classList.contains("sheet-ov")) fechaConfirma(false); });
    w.querySelector('[data-cf="0"]').focus({ preventScroll: true });
  });
}

function estanteView() {
  const L = semLer();
  return `${top("Na estante, sem ler", { back: 1, backLabel: "Perfil", sub: plural(L.length, "livro que você tem e ainda não terminou", "livros que você tem e ainda não terminou") + "." })}<div class="narrow">
  ${L.length ? `<div class="card list" style="margin-top:14px">${L.map(bookRow).join("")}</div>` : `<div class="card empty" style="margin-top:14px"><b class="disp">Nada por aqui</b><span class="muted">Marque “Tenho” nos livros que estão na sua estante.</span></div>`}</div>`;
}
/* ---------- estante física ---------- */
/* Mostra todo livro marcado como "Tenho" (campo tem), de frente, em prateleiras. Não cria coleção nova no banco. */
V.fis = { q: "", f: "todos", g: "projeto", sel: "" };
const naEstante = () => all().filter(temOf).sort((a, b) => ((S.est[a.id] || {}).temEm || 0) - ((S.est[b.id] || {}).temEm || 0) || a.ti.localeCompare(b.ti, "pt"));
const capaEst = (b, w = 98) => cover(b, w, Math.round(w * 1.5));
function fisicaView() {
  const F = V.fis, E = naEstante(), L = E.filter(emProjeto), fora = E.filter(b => !emProjeto(b)), nq = norm(F.q).trim(), falta = L.filter(b => stOf(b) !== "Lido").length;
  const acha = b => { const x = norm([b.ti, b.au, b.ed, (S.est[b.id] || {}).edicao, (S.est[b.id] || {}).isbn, b.isbn].join(" ")); return nq.split(/\s+/).every(w => x.includes(w)); };
  const M = nq ? E.filter(acha) : L.filter(b => F.f === "todos" || (stOf(b) === "Lido") === (F.f === "lidos"));
  const resp = nq ? `<div class="resp ${M.length ? "sim" : "nao"}" role="status"><i>${svg(M.length ? UI.check : UI.x, "i")}</i><span><b>${M.length ? "Sim, você tem" : "Não, você não tem"}</b><span>${M.length ? plural(M.length, "livro", "livros") + " na estante" : `“${esc(F.q.trim())}” não está na estante`}</span></span></div>${M.length ? "" : `<button class="btn wide" style="margin-top:12px" data-a="colocar" data-q="${esc(F.q.trim())}">Colocar na estante</button>`}` : "";
  const abas = [["todos", "Todos"], ["nao", "Não lidos"], ["lidos", "Lidos"]], /* "amplo": projeto que repete livros de outros; na estante, o livro fica no projeto mais específico */
    ult = x => { const P = projsOf(x).filter(proj); return P.filter(i => !proj(i).amplo).slice(-1)[0] || P[0]; };
  const grupos = projetos().map(p => [p.nome, p.cor, desenhoDe(p), M.filter(b => ult(b) === p.id)]).concat([["Sem projeto", "#CFB8FF", "base", nq ? M.filter(b => !ult(b)) : []]]).filter(x => x[3].length);
  const vaga = `<button class="vaga" data-a="colocar">${svg(UI.add, "i")}Colocar livro</button>`;
  const corpo = F.g === "junto" && M.length ? `<div class="dentro junto">${M.map(b => capaBt(b, 104, "fissel")).join("")}${!nq && F.f === "todos" ? vaga : ""}</div>` : grupos.map(([n, c, m, it]) => `<section class="faixa estante" style="${bloco(c)}"><div class="faixa-h"><h2 class="disp">${esc(n)}</h2><span>${plural(it.length, "livro", "livros")}</span></div><div class="rola">${it.map(b => capaBt(b, 122, "fissel", c)).join("")}</div>${menina(m)}</section>`).join("") || (nq ? "" : `<p class="dentro muted">${L.length ? "Nenhum livro neste filtro." : "Passe o código de barras do primeiro livro e a estante começa a encher."}</p>`);
  const b = F.sel && byId(F.sel), ed = b && ((S.est[b.id] || {}).edicao || (String(b.id).startsWith("X") ? b.ed : ""));
  const folha = b ? `<div class="sheet-ov" data-a="fisfecha"><div class="sheet" role="dialog" aria-modal="true" aria-label="${esc(b.ti)}"><div class="row" style="gap:18px;align-items:flex-end">${capaEst(b)}<span style="flex:1;min-width:0;display:flex;flex-direction:column;gap:5px"><b class="disp" style="font-size:25px;line-height:1.05;overflow-wrap:anywhere">${esc(b.ti)}</b><span class="muted">${esc(b.au)}</span>${ed ? `<span class="muted small">${esc(ed)}</span>` : ""}<b class="small">${esc(projsOf(b).map(proj).filter(Boolean).map(p => p.nome).join(", ") || "Sem projeto")}</b></span></div>
    <button class="btn wide" data-a="livro" data-id="${esc(b.id)}">Abrir ficha do livro</button><button class="btn ghost wide" data-a="fistira" data-id="${esc(b.id)}">Não tenho mais este livro</button><button class="link" style="color:var(--mut)" data-a="fisfecha">Fechar</button></div></div>` : "";
  return `<div class="dentro">${top("Estante física", { sub: L.length ? `${plural(L.length, "livro", "livros")} dos seus projetos em casa, ${falta} ainda sem ler.` : "Nenhum livro marcado como “Tenho” ainda." })}
  <div class="fisbar"><label class="search">${svg(UI.buscar)}<span class="sr">Buscar nos livros que tenho</span><input id="fq" type="search" maxlength="120" value="${esc(F.q)}" placeholder="Já tenho este livro?" autocomplete="off"></label>
  ${nq ? "" : `<div class="seg">${abas.map(([k, n]) => `<button data-a="fisf" data-v="${k}" aria-pressed="${F.f === k}">${n}</button>`).join("")}</div>`}<div class="chips">${[["projeto", "Por projeto"], ["junto", "Tudo junto"]].map(([k, n]) => `<button class="chip" data-a="fisg" data-v="${k}" aria-pressed="${F.g === k}">${n}</button>`).join("")}</div></div>${resp}</div>
  ${corpo}<div class="dentro" style="padding-top:18px;padding-bottom:18px"><button class="btn ink wide" data-a="colocar">Colocar livro na estante</button>${fora.length && !nq ? `<button class="link" style="display:block;margin:10px auto 0" data-a="go" data-r="sem-projeto">${plural(fora.length, "livro sem projeto", "livros sem projeto")}</button>` : ""}</div>${folha}`;
}
function fechaLivro() { const id = V.fis.sel; V.fis.sel = ""; render(); const b = [...document.querySelectorAll('[data-a="fissel"]')].find(x => x.dataset.id === id); if (b) b.focus({ preventScroll: true }); }
function tiraDaEstante(b) { const e = S.est[b.id] || {}, p = { tem: false }; if (stOf(b) === "Tenho") p.status = ""; setEst(b.id, Object.assign({}, e, p)); }
/* Procura, uma por vez, as capas que faltam; para quando ela sai da tela. */
let capasRodando = false;
async function buscaCapasEstante() {
  if (capasRodando || !PREF.capas) return; capasRodando = true;
  try {
    /* a lista é refeita a cada volta, porque os dados podem chegar depois; com ISBN primeiro: a capa é certa */
    let b;
    while (V.route[0] === "fisica" && (b = naEstante().filter(x => !capaPronta(x) && !capaTentada.has(x.id)).sort((x, y) => !!isbnDe(y) - !!isbnDe(x))[0])) {
      await buscaCapa(b); capaTentada.add(b.id); await new Promise(ok => setTimeout(ok, 250));
    }
  } finally { capasRodando = false; }
}

/* ---------- colocar livros em sequência ---------- */
function colocarView() {
  return `${top("Colocar na estante", { size: 32, right: `<button class="iconbtn" data-a="back" aria-label="Fechar">${svg(UI.x)}</button>` })}<div class="narrow">
  <p class="muted" style="margin:8px 0 0">Passe um livro depois do outro. A câmera continua aberta e cada livro vai direto para a estante.</p>
  <button class="btn ink wide" data-a="scan" style="margin-top:14px">${svg(UI.scan, "i")} Abrir a câmera</button>
  <div id="scan" hidden><div class="scanbox"><video id="scan-v" playsinline muted autoplay></video><div class="scanframe"></div><div class="scanline"></div></div><p class="muted small" id="scan-msg" style="text-align:center">Aponte para o código de barras do livro.</p></div>
  <label class="field" style="margin-top:16px" for="col-q">Sem código de barras? Busque pelo título ou pelo ISBN</label>
  <div style="display:flex;gap:8px;margin-top:6px"><label class="search" style="flex:1;min-width:0"><span class="sr">Título, autora ou ISBN</span><input id="col-q" type="search" maxlength="120" value="${esc(ADD.q || "")}" placeholder="Título, autora ou ISBN" autocomplete="off" enterkeyhint="search" style="min-width:0"></label><button class="btn ink" data-a="colbusca">Buscar</button></div>
  <div id="col-res">${colocarRes()}</div></div>`;
}
function colocarRes() {
  const A = COL.aviso, ult = COL.itens[COL.itens.length - 1], ub = ult && byId(ult.id), agora = COL.itens.map(x => byId(x.id)).filter(Boolean);
  let h = "";
  if (A) {
    const b = A.id && byId(A.id);
    h = A.tipo === "busca" ? `<div class="resp neutro" role="status"><span><b>Buscando o livro…</b><span>ISBN ${esc(A.isbn)}</span></span></div>`
      : A.tipo === "ja" ? `<div class="resp sim" role="status"><i>${svg(UI.check, "i")}</i><span><b>Este já está na estante</b><span>${esc(b ? b.ti : "")}</span></span></div>`
      : A.tipo === "talvez" ? `<div class="card" style="margin-top:14px;padding:14px;display:flex;flex-direction:column;gap:12px" role="status"><span class="row" style="gap:14px">${cover({ id: "_c", ti: A.info.ti, au: A.info.au, capa: A.info.capa, projs: [] }, 56, 80)}<span style="min-width:0"><b>Talvez você já tenha este livro</b><br><span class="muted small">Li: ${esc(A.info.ti)}${A.info.ed ? " · " + esc(A.info.ed) : ""}<br>Na estante: ${esc(b ? b.ti : "")}</span></span></span><button class="btn" data-a="colmesmo">É o mesmo livro</button><button class="btn ghost" data-a="coloutra">É outro, colocar também</button></div>`
      : `<div class="card" style="margin-top:14px;padding:14px;display:flex;flex-direction:column;gap:10px" role="status"><b>${A.rede ? "As bases de livros não responderam" : "Não encontrei este código"}</b><span class="muted small">ISBN ${esc(A.isbn)}. Busque pelo título ou preencha à mão.</span><button class="btn ghost" data-a="colmao">Preencher à mão</button></div>`;
  } else if (ub) h = `<div class="resp sim posto" role="status">${capaEst(ub, 80)}<span><b class="small">Está na estante</b><b class="disp" style="font-size:21px;line-height:1.05;overflow-wrap:anywhere">${esc(ub.ti)}</b><span>${esc(ub.au)}</span><button data-a="coldesfaz">Desfazer</button></span></div>`;
  if (ADD.busy) h += `<p class="muted" role="status" style="margin:14px 0 0">Buscando…</p>`;
  else if (ADD.res || ADD.loc) {
    const loc = (ADD.loc || []).map(byId).filter(Boolean), res = ADD.res || [];
    h += loc.length ? `<div class="card" style="margin-top:12px;padding:10px 14px"><p class="small" style="margin:0 0 4px;font-weight:700">Já no Pinakes · toque para colocar na estante</p>${loc.map(b => `<button class="bk" data-a="colloc" data-id="${esc(b.id)}"${temOf(b) ? " disabled" : ""}>${cover(b, 34, 48)}<span class="t"><b>${esc(b.ti)}</b><span>${esc(b.au)}</span></span>${temOf(b) ? pill("Tenho") : ""}</button>`).join("")}</div>` : "";
    h += res.length ? `<div class="card" style="margin-top:12px;padding:10px 14px"><p class="small" style="margin:0 0 4px;font-weight:700">Resultados · toque para colocar na estante</p>${res.map((x, i) => `<button class="bk" data-a="colpick" data-i="${i}">${cover({ id: "_r" + i, ti: x.ti, au: x.au, capa: x.capa, projs: [] }, 40, 58)}<span class="t"><b>${esc(x.ti)}</b><span style="white-space:normal">${esc(x.au || "Autoria não informada")}${x.ed ? " · " + esc(x.ed) : ""}</span></span>${x.br ? `<span class="pill br">Edição BR</span>` : ""}</button>`).join("")}</div>`
      : `<div class="card" style="margin-top:12px;padding:14px;display:flex;flex-direction:column;gap:10px"><span class="muted small">${ADD.falhou ? "As bases de livros não responderam." : "Nada encontrado nas bases."}</span><button class="btn ghost" data-a="colmao">Preencher à mão</button></div>`;
  }
  if (agora.length) h += `<div class="sec"><div class="sec-h"><h2>Colocados agora</h2><span class="muted small">${plural(agora.length, "livro", "livros")}</span></div><div class="prat">${agora.map(b => `<div class="vao">${capaEst(b)}</div>`).join("")}</div></div>`;
  return h + `<button class="btn wide" style="margin-top:20px;min-height:56px;font-size:17px" data-a="go" data-r="fisica">Pronto, ver a estante</button>`;
}
const isbnDe = b => (S.est[b.id] || {}).isbn || b.isbn || "";
const tituloBase = t => norm(String(t).split(/[(:;]/)[0]).replace(/[^a-z0-9]+/g, " ").trim();
const mesmoAutor = (a, b) => { const A = norm(a).split(/[^a-z]+/).filter(w => w.length > 3), B = norm(b).split(/[^a-z]+/); return !A.length || !B.join("") || A.some(w => B.includes(w)); };
/* A câmera lê o mesmo código várias vezes por segundo: só vale de novo depois de 4 s fora do quadro. */
function lido(code) {
  const agora = Date.now(), rep = COL.cod === code && agora - COL.codT < 4000; COL.cod = code; COL.codT = agora;
  if (!rep) colocaIsbn(code);
}
let colFila = Promise.resolve();
const colocaIsbn = code => colFila = colFila.then(() => colocaIsbn1(code)).catch(() => {});
async function colocaIsbn1(isbn) {
  if (V.route[0] !== "colocar") return;
  if (navigator.vibrate) navigator.vibrate(60);
  ADD.res = ADD.loc = null;
  const igual = all().find(b => isbnDe(b) === isbn);
  if (igual) { if (!temOf(igual)) return marcaNaEstante(igual, { isbn }); COL.aviso = { tipo: "ja", id: igual.id, isbn }; return render(); }
  COL.aviso = { tipo: "busca", isbn }; render();
  const info = await dadosIsbn(isbn);
  if (V.route[0] !== "colocar") return;
  if (!info || !info.ti) { COL.aviso = { tipo: "nada", isbn, rede: !!(info && info.rede) }; return render(); }
  colocaLivro({ ...info, isbn });
}
/* Decide: já tenho? está no catálogo sem "Tenho"? ou é livro novo? */
function colocaLivro(info) {
  COL.aviso = null;
  const t = tituloBase(info.ti), par = all().filter(b => mesmoAutor(b.au, info.au));
  const dono = par.find(b => { if (!temOf(b) || (info.isbn && isbnDe(b) && isbnDe(b) !== info.isbn)) return false; const n = tituloBase(b.ti); return n === t || (Math.min(n.length, t.length) >= 4 && (n.includes(t) || t.includes(n))); });
  if (dono) { COL.aviso = { tipo: "talvez", id: dono.id, info, isbn: info.isbn || "" }; return render(); }
  const cat = par.find(b => !temOf(b) && tituloBase(b.ti) === t);
  if (cat) return marcaNaEstante(cat, info);
  novoNaEstante(info, par.find(b => temOf(b) && tituloBase(b.ti) === t));
}
function marcaNaEstante(b, info, so) {
  if (!b) return; COL.aviso = null;
  const e = S.est[b.id] || {}, p = { tem: true };
  if (!so) { COL.itens.push({ id: b.id, antes: S.est[b.id] ? { ...e } : null }); p.temEm = Date.now(); }
  if (["Quero", "Tenho"].includes(stOf(b))) p.status = "";
  if (info.isbn) p.isbn = info.isbn;
  if (info.ed && !e.edicao) p.edicao = String(info.ed).slice(0, 200);
  if (safeUrl(info.capa)) p.capa = info.capa; else if (info.isbn && info.isbn !== isbnDe(b)) p.capa = ""; // a capa antiga era de outra edição
  setEst(b.id, p); if (so) toast("Edição guardada na ficha");
}
function novoNaEstante(info, irmao) {
  COL.aviso = null;
  const id = newId("X"), b = { id, tp: "F", ti: String(info.ti).slice(0, 200), au: String(info.au || "").slice(0, 160), ed: String(info.ed || "").slice(0, 200), projs: irmao ? projsOf(irmao) : [], tr: (irmao && irmao.tr) || "Sem categoria", dt: "", why: "", st0: "", ts: Date.now() };
  if (info.isbn) b.isbn = info.isbn; if (safeUrl(info.capa)) b.capa = info.capa;
  if (irmao && irmao.trp) b.trp = irmao.trp;
  const p = { status: "", tem: true, temEm: Date.now() }; if (+info.pags > 0 && +info.pags < 20000) p.pags = Math.round(+info.pags);
  COL.itens.push({ id, novo: true }); put("extras", id, b); setEst(id, p);
}
function desfazColocar() {
  const x = COL.itens.pop(); if (!x) return; COL.cod = "";
  if (x.novo) { put("extras", x.id, null); put("est", x.id, null); } else put("est", x.id, x.antes);
  toast("Desfeito");
}
function buscaColocar() {
  const q = ($("#col-q") || {}).value || "", c = isbnFrom(q); COL.aviso = null; ADD.q = q;
  if (c) return colocaIsbn(c);
  return buscaLivros(q);
}
function marcarTenhoView() {
  const L = lidosSemTenho(), fora = V.mtFora || (V.mtFora = new Set()), n = L.filter(b => !fora.has(b.id)).length;
  return `${top("Lidos que você tem", { back: 1, backLabel: "Configurações", sub: "Estes livros estão como Lido, mas sem “Tenho”. Desmarque os que não estão na sua estante (emprestados, da biblioteca, e-book) e confirme." })}<div class="narrow">
  ${L.length ? `<div class="row" style="justify-content:space-between;margin-top:14px"><span class="small muted">${n} de ${L.length} selecionados</span><span class="row" style="gap:14px"><button class="link" data-a="mtall" data-v="1">Marcar todos</button><button class="link" data-a="mtall" data-v="0">Desmarcar todos</button></span></div>
  <div class="card list" style="margin-top:8px">${L.map(b => `<button class="bk mt" data-a="mttog" data-id="${esc(b.id)}" role="checkbox" aria-checked="${!fora.has(b.id)}">${cover(b, 34, 48)}<span class="t"><b>${esc(b.ti)}</b><span>${esc(b.au)}</span></span><span class="cbx">${svg(UI.check, "i")}</span></button>`).join("")}</div>
  <button class="btn wide" style="margin-top:16px" data-a="mtok"${n ? "" : " disabled"}>Marcar ${plural(n, "livro", "livros")} como Tenho</button>`
  : `<div class="card empty" style="margin-top:14px"><b class="disp">Tudo certo</b><span class="muted">Todos os seus livros lidos já estão como “Tenho”, ou você ainda não marcou nenhum como Lido.</span></div>`}</div>`;
}
const notFound = () => `${top("Não encontrado", { back: 1 })}<p class="muted">Esta página não existe mais.</p>`;

/* ---------- shell ---------- */
function sideHtml() {
  const r = TAB_OF[V.route[0]] || "inicio", P = projetos(), item = (k, ic, n) => `<button data-a="go" data-r="${k}" aria-current="${r === (k === "adicionar" ? "add" : k) ? "page" : "false"}">${svg(ic, "i")}${n}</button>`;
  return `<div class="brand">${logo(40)}<b class="disp">Pinakes</b></div><nav aria-label="Seções">${item("inicio", UI.inicio, "Início")}${item("buscar", UI.buscar, "Buscar")}${item("fisica", UI.estante, "Estante física")}${item("projetos", UI.projetos, "Projetos")}${item("cursos", UI.curso, "Cursos")}${item("perfil", UI.perfil, "Perfil")}${item("config", UI.gear, "Configurações")}<button data-a="tematroca">${svg(escuro() ? UI.sol : UI.moon, "i")}${escuro() ? "Tema claro" : "Tema escuro"}</button></nav>
  <div class="plist"><span class="kicker muted" style="padding:0 12px 6px">Projetos</span>${P.map(p => `<button data-a="projeto" data-id="${esc(p.id)}" style="${V.route[0] === "projeto" && V.route[1] === p.id ? "background:var(--soft)" : ""}"><i style="${vc(p.cor)}"></i>${esc(p.nome)}</button>`).join("")}<button data-a="go" data-r="projeto-novo" style="color:var(--mut)">+ Novo projeto</button></div>
  <button class="btn lime wide" data-a="go" data-r="adicionar">${svg(UI.add, "i")} Adicionar livro</button>`;
}
function navHtml() {
  const r0 = TAB_OF[V.route[0]] || "inicio", r = r0 === "config" ? "perfil" : r0 === "cursos" || r0 === "buscar" ? "projetos" : r0;
  return [["inicio", "Início", UI.inicio], ["fisica", "Estante", UI.estante], ["adicionar", "Adicionar", UI.add], ["projetos", "Projetos", UI.projetos], ["perfil", "Perfil", UI.perfil]].map(([k, n, d]) => `<button data-a="go" data-r="${k}" class="${k === "adicionar" ? "add" : ""}" aria-current="${r === (k === "adicionar" ? "add" : k) ? "page" : "false"}">${svg(d)}<span>${n}</span></button>`).join("");
}
/* Atualiza a tela trocando só o que mudou. Refazer tudo a cada toque fazia a página subir no Safari. */
const chaveNo = e => e.nodeType === 1 ? e.nodeName + "|" + (e.id || "") + "|" + (e.getAttribute("data-id") || "") + "|" + (e.nodeName === "IMG" ? e.getAttribute("src") : "") : e.nodeType;
function troca(de, para) {
  const A = [...de.childNodes], B = [...para.childNodes];
  B.forEach((b, i) => {
    const a = A[i];
    if (!a) return de.appendChild(b);
    if (chaveNo(a) !== chaveNo(b)) return a.replaceWith(b);
    if (a.nodeType !== 1) { if (a.data !== b.data) a.data = b.data; return; }
    for (const { name } of [...a.attributes]) if (!b.hasAttribute(name)) a.removeAttribute(name);
    for (const { name, value } of b.attributes) if (a.getAttribute(name) !== value) a.setAttribute(name, value);
    if (a.nodeName === "TEXTAREA") { if (a.value !== b.value) a.value = b.value; return; }
    troca(a, b);
    if (a.nodeName === "INPUT" && a.type !== "file") { const v = b.getAttribute("value") || ""; if (a.value !== v && a.type !== "color") a.value = v; }
    else if (a.nodeName === "SELECT") { const n = Math.max(0, [...b.options].findIndex(o => o.hasAttribute("selected"))); if (a.selectedIndex !== n) a.selectedIndex = n; }
  });
  A.slice(B.length).forEach(x => x.remove());
}
let naTela = "";
function pinta(el, html, inteira) { if (inteira) { el.innerHTML = html; return; } const t = document.createElement("template"); t.innerHTML = html; troca(el, t.content); }
function render() {
  document.body.classList.toggle("out", !V.auth);
  const m = $("#main");
  if (!CAT.length) return;
  if (!V.auth) { edFecha(); if (!$("#lg-form")) { naTela = ""; m.innerHTML = loginView(); $("#lg-form").addEventListener("submit", e => { e.preventDefault(); const p = $("#lg-pw").value; if (p) login(p); }); } else { $(".err").textContent = V.err; const b = $("#lg-go"); b.disabled = false; b.textContent = "Entrar"; } return; }
  const [r, a, b, c] = V.route;
  if (r === "colocar" && $("#col-res")) { $("#col-res").innerHTML = colocarRes(); return; } // não refaz a tela: a câmera continua aberta
  const act = document.activeElement, keep = act && act.id && (act.tagName === "INPUT" || act.tagName === "TEXTAREA") ? { id: act.id, s: act.selectionStart, e: act.selectionEnd } : null;
  const html = r === "projeto" ? projetoView(a) : r === "lista" ? listaView(a, b, c || "") : r === "livro" ? livroView(a) : r === "trilha" ? trilhaView(a) : r === "trilha-editar" ? trilhaEditor()
    : r === "projetos" ? projetosView() : r === "compras" ? comprasView() : r === "sem-projeto" ? semProjetoView() : r === "buscar" ? buscarView() : r === "adicionar" ? adicionarView() : r === "perfil" ? perfilView()
    : r === "perfil-editar" ? perfilEditar() : r === "config" ? configView() : r === "projeto-novo" ? projetoForm("") : r === "projeto-editar" ? projetoForm(a) : r === "estante" ? estanteView() : r === "fisica" ? fisicaView() : r === "colocar" ? colocarView() : r === "marcar-tenho" ? marcarTenhoView() : r === "apagados" ? apagadosView() : r === "cursos" ? cursosView() : r === "curso" ? cursoView(a) : r === "curso-editar" ? cursoForm(a) : r === "curso-livros" ? cursoLivros(a) : r === "cnota" ? cnotaForm(a, b, c) : r === "mural" ? muralView() : r === "diploma" ? diplomaView(a) : r === "diploma-editar" ? diplomaForm(a, b) : inicio();
  document.body.classList.toggle("nomural", r === "mural");
  document.body.classList.toggle("cheia", ["inicio", "projetos", "projeto", "livro", "fisica"].includes(r) || html.startsWith(`<section class="abre"`));
  if (r === "fisica") buscaCapasEstante();
  const draftNote = $("#n-txt") ? [$("#n-txt").value, $("#n-ref").value] : null;
  const rota = V.route.join("/"), mesma = naTela === rota, y0 = scrollY; naTela = rota;
  pinta(m, html, !mesma);
  if (draftNote && $("#n-txt")) { $("#n-txt").value = draftNote[0]; $("#n-ref").value = draftNote[1]; }
  if (["mural", "diploma", "diploma-editar"].includes(r)) buscaDiplomas();
  pinta($("#side"), sideHtml()); pinta($("#nav"), navHtml());
  if (mesma && Math.abs(scrollY - y0) > 1) scrollTo(0, y0);
  if (keep) { const el = document.getElementById(keep.id); if (el && el !== document.activeElement) { el.focus({ preventScroll: true }); try { el.setSelectionRange(keep.s, keep.e); } catch (e) {} } }
}

/* ---------- eventos ---------- */
const ACOES_CURSO = new Set(["fset", "faadd", "famove", "fadel", "savecurso", "capaga", "caula", "caulas", "cnfiltro", "savecnota", "cnapaga", "clmais", "cltira", "darquivo", "savediploma", "dapaga", "dbaixa"]);
document.addEventListener("click", async e => {
  const t = e.target.closest("[data-a]"); if (!t) return;
  const d = t.dataset, a = d.a;
  if (a === "showpw") { V.showpw = !V.showpw; const i = $("#lg-pw"); i.type = V.showpw ? "text" : "password"; t.textContent = V.showpw ? "Ocultar" : "Mostrar"; return; }
  if (!V.auth) return;
  if (["data", "prog"].includes(a)) return;
  if (t.tagName !== "A") e.preventDefault();
  if (ACOES_CURSO.has(a)) return acaoCurso(a, d);
  switch (a) {
    case "back": return back();
    // estante física
    case "fisf": V.fis.f = d.v; return render();
    case "fisg": V.fis.g = d.v; return render();
    case "fissel": V.fis.sel = d.id; render(); { const f = $(".sheet button"); if (f) f.focus({ preventScroll: true }); } return;
    case "fisfecha": { if (e.target !== t && t.classList.contains("sheet-ov")) return; return fechaLivro(); }
    case "fistira": { const b0 = byId(d.id); V.fis.sel = ""; if (b0) tiraDaEstante(b0); return toast("Tirado da estante"); }
    case "colocar": COL = { itens: [] }; ADD = { q: d.q || "" }; go("colocar"); if (d.q) setTimeout(() => buscaLivros(d.q), 80); return;
    case "colbusca": return buscaColocar();
    case "colpick": { const x = (ADD.res || [])[+d.i]; if (x) { ADD.res = ADD.loc = null; colocaLivro({ ...x }); } return; }
    case "colloc": ADD.res = ADD.loc = null; return marcaNaEstante(byId(d.id), {});
    case "coldesfaz": return desfazColocar();
    case "colmesmo": { const x = COL.aviso; if (x) { COL.aviso = null; marcaNaEstante(byId(x.id), x.info, true); } return; }
    case "coloutra": { const x = COL.aviso; if (x) { COL.aviso = null; novoNaEstante(x.info, byId(x.id)); } return; }
    case "colmao": ADD = { isbn: (COL.aviso || {}).isbn || "", ti: ADD.q || "", passo: "manual" }; return go("adicionar");
    case "go": if (d.r === "adicionar") { ADD = { proj: d.p !== undefined ? d.p : undefined }; } if (d.r === "perfil-editar") { V.draftPf = null; V.origPf = null; } if (d.r === "projeto-novo" || d.r === "projeto-editar") V.draftPj = null; FORM = null; return go(...[d.r, d.id, d.x, d.y].filter(Boolean));
    case "projeto": return go("projeto", d.id);
    case "livro": V.fis.sel = ""; go("livro", d.id); if (d.foco === "nota") V.notaAberta = d.id; if (d.foco === "nota") setTimeout(() => { const n = $("#anot"); if (n) n.scrollIntoView({ behavior: "smooth" }); }, 80); return;
    case "lista": V.st = ""; V.sort = "ord"; return go("lista", d.p, d.c, d.t || "");
    case "trilha": return go("trilha", d.id);
    case "tipo": V.tipo[d.p] = d.v; return render();
    case "ptab": V.ptab[d.p] = d.v; return render();
    case "st": V.st = d.v; return render();
    case "status": { const b0 = byId(d.id), e0 = S.est[d.id] || {}, cur = (e0 && ("status" in e0) ? e0.status : (b0.st0 || "")), tem = temOf(b0);
      if (d.st === "Tenho") { const p = { tem: !tem }; if (cur === "Tenho") p.status = ""; if (!tem && cur === "Quero") p.status = ""; setEst(d.id, p); return toast(p.tem ? "Marcado como Tenho" : "Tirado da estante"); }
      if (d.st === "Quero") { const p = cur === "Quero" ? { status: "" } : { status: "Quero", tem: false }; setEst(d.id, p); return toast(p.status ? "Marcado como Quero" : "Status removido"); }
      const p = { status: cur === d.st ? "" : d.st, tem }; if (p.status === "Lendo" && !e0.ini) p.ini = today(); if (p.status === "Lido" && !e0.fim) p.fim = today(); setEst(d.id, p);
      return toast(p.status ? "Marcado como " + p.status + (tem ? " · continua na estante" : "") : "Leitura desmarcada"); }
    case "terminei": { const e0 = S.est[d.id] || {}; setEst(d.id, { status: "Lido", fim: e0.fim || today() }); return toast("Marcado como Lido"); }
    case "av": { const n = +d.n, cur = (S.est[d.id] || {}).av || 0; return setEst(d.id, { av: n === cur ? 0 : n }); }
    case "edabre": return edAbre(d.id);
    case "lvabre": return lvAbre(d.id);
    case "lvfecha": if (e.target !== t && t.classList.contains("sheet-ov")) return; return lvFecha();
    case "lvimg": { const f = $("#lv-file"); f.value = ""; f.onchange = () => lvImagem(f.files[0]); return f.click(); }
    case "lvcor": lvLe(); Object.assign(LV, { capaCor: d.v, capaImg: "", capaMudou: true }); return lvMostra();
    case "lvproj": { lvLe(); LV.projs = LV.projs.includes(d.v) ? LV.projs.filter(x => x !== d.v) : [...LV.projs, d.v]; return lvMostra(); }
    case "lvsalva": return lvSalva();
    case "edfecha": if (e.target !== t && t.classList.contains("sheet-ov")) return; return edFecha();
    case "edbusca": return edBusca($("#ed-q").value);
    case "edpick": { const x = ED && (ED.res || [])[+d.i]; if (x) edGrava(ED.id, x); return; }
    case "edsalva": return edSalva();
    case "tiracapa": return setEst(d.id, { capa: "", capaImg: "", capaCor: corDe(byId(d.id)), capaT: 1, capaI: isbnDe(byId(d.id) || {}) });
    case "ntype": V.ntype = d.v; return render();
    case "notanova": V.notaAberta = V.notaAberta === d.id ? "" : d.id; render(); if (V.notaAberta) { const f = $("#n-txt"); if (f) f.focus(); } return;
    case "dobra": V.sec = V.sec || {}; V.sec[d.v] = !V.sec[d.v]; return render();
    case "savenote": { const txt = $("#n-txt").value.trim(); if (!txt) return toast("Escreva o texto primeiro"); const id = newId("n"), ref = $("#n-ref").value.trim(); $("#n-txt").value = ""; $("#n-ref").value = ""; put("notas", id, { id, livro: d.id, tipo: V.ntype, texto: txt.slice(0, 4000), ref: ref.slice(0, 120), criado: today(), ts: Date.now() }); return toast("Anotação salva"); }
    case "delnote": if (!t.dataset.sure) { t.dataset.sure = "1"; t.textContent = "Toque de novo para apagar"; return; } put("notas", d.id, null); return toast("Anotação apagada");
    case "delbook": { const b0 = byId(d.id); if (!b0 || !await confirma("Apagar este livro?", `“${b0.ti}” sai dos projetos, das trilhas e da estante. Você pode restaurar em Configurações, Apagados.`)) return;
      setEst(d.id, { apagado: Date.now() }); toast("Livro apagado"); return back(); }
    case "nt": V.nt = d.v; return render();
    case "btipo": V.buscaTipo = d.v; return render();
    case "ctab": V.comprasTab = d.v; return render();
    case "copylist": { const L = V.comprasTab === "quero" ? quero() : sugestoes(); const txt = porEditora(L).map(([ed, it]) => ed + "\n" + it.map(b => "- " + b.ti + " (" + b.au + ")").join("\n")).join("\n\n"); try { await navigator.clipboard.writeText(txt); toast("Lista copiada"); } catch (err) { toast("Não consegui copiar"); } return; }
    // adicionar
    case "scan": return startScan();
    case "scanstop": stopScan(); if (ED) { edLe(); edMostra(); } return;
    case "asearch": keepDraft(); return buscaLivros(ADD.q);
    case "apick": { keepDraft(); const r = (ADD.res || [])[+d.i]; if (!r) return; Object.assign(ADD, { ti: r.ti, au: r.au, ed: r.ed, capa: r.capa, isbn: r.isbn || "", pags: r.pags || 0, passo: "confirma", msg: "", match: [] }); render(); scrollTo(0, 0); return; }
    case "amao": keepDraft(); if (!ADD.passo || ADD.passo === "busca") { const c = isbnFrom(ADD.q); ADD.isbn = c; ADD.ti = c ? "" : ADD.q || ""; ADD.au = ADD.ed = ADD.capa = ""; ADD.pags = 0; } stopScan(); ADD.passo = "manual"; render(); return scrollTo(0, 0);
    case "avoltar": keepDraft(); Object.assign(ADD, { passo: "busca", ti: "", au: "", ed: "", capa: "", isbn: "", pags: 0, match: [], msg: "" }); return render();
    case "aproj": keepDraft(); ADD.proj = d.id; ADD.cat = ""; return render();
    case "ast": keepDraft(); if (d.st === "Tenho") { const on = !(ADD.tem !== false && ADD.st !== "Quero"); ADD.tem = on; if (on && ADD.st === "Quero") ADD.st = ""; } else if (d.st === "Quero") { ADD.st = ADD.st === "Quero" ? "" : "Quero"; if (ADD.st) ADD.tem = false; } else ADD.st = ADD.st === d.st ? "" : d.st; return render();
    case "claim": { const p = { tem: true }; if (stOf(byId(d.id)) === "Quero") p.status = ""; if (ADD.ed) p.edicao = ADD.ed.slice(0, 200); if (ADD.isbn) p.isbn = ADD.isbn; if (ADD.capa) p.capa = ADD.capa; setEst(d.id, p); toast("Marcado como Tenho"); return go("livro", d.id); }
    case "saveadd": { keepDraft(); const ti = (ADD.ti || "").trim(); if (!ti) return toast("O título é obrigatório"); if (ADD.isbn) { const c = isbnFrom(ADD.isbn); if (!c) return toast("ISBN inválido. Confira os números."); ADD.isbn = c; } const id = newId("X"), st = ADD.st || "", tem = ADD.tem !== false && st !== "Quero";
      const b = { id, tp: "F", ti: ti.slice(0, 200), au: (ADD.au || "").trim().slice(0, 160), ed: (ADD.ed || "").trim().slice(0, 200), projs: ADD.proj ? [ADD.proj] : [], tr: (ADD.cat || "").trim().slice(0, 80) || "Sem categoria", dt: "", why: "", st0: "", ts: Date.now() };
      if (ADD.isbn) b.isbn = ADD.isbn; if (ADD.capa) b.capa = ADD.capa;
      put("extras", id, b); const p = { status: st, tem }; if (ADD.pags > 0 && ADD.pags < 20000) p.pags = Math.round(ADD.pags); if (st === "Lendo") p.ini = today(); if (st === "Lido") p.fim = today(); setEst(id, p); ADD = {}; toast("Adicionado"); return go("livro", id); }
    // trilhas
    case "trilha-nova": TR = { id: "", proj: d.p || (projetos()[0] || {}).id, nome: "", para: "", itens: [] }; return go("trilha-editar");
    case "trilha-editar": { const t0 = trilha(d.id); if (!t0) return;
      // livros apagados não aparecem no editor, mas guardam o lugar na trilha para quando forem restaurados
      TR = { ...t0, itens: t0.itens.filter(byId), ocultos: t0.itens.map((id, i) => [id, i]).filter(x => !byId(x[0])), q: "" }; return go("trilha-editar"); }
    case "trproj": keepTr(); TR.proj = d.id; return render();
    case "trmove": { keepTr(); const i = +d.i, j = i + +d.d; [TR.itens[i], TR.itens[j]] = [TR.itens[j], TR.itens[i]]; return render(); }
    case "trdel": keepTr(); TR.itens.splice(+d.i, 1); return render();
    case "tradd": keepTr(); TR.itens.push(d.id); TR.q = ""; return render();
    case "salvatrilha": { keepTr(); if (!TR.nome.trim()) return toast("Dê um nome à trilha"); if (!TR.itens.length) return toast("Adicione pelo menos um livro"); const id = TR.id || newId("t"), itens = [...TR.itens]; (TR.ocultos || []).forEach(([x, i]) => itens.splice(Math.min(i, itens.length), 0, x));
      put("trilhas", id, { id, proj: TR.proj, nome: TR.nome.trim().slice(0, 80), para: (TR.para || "").trim().slice(0, 200), itens: itens.slice(0, 200), ts: Date.now() }); toast("Trilha salva"); TR = null; history.replaceState(null, "", "#trilha/" + encodeURIComponent(id)); V.route = ["trilha", id]; return render(); }
    case "apagatrilha": { const t0 = TR && trilha(TR.id); if (!t0 || !await confirma("Apagar esta trilha?", `“${t0.nome}” sai do app. Os livros dela continuam. Você pode restaurar em Configurações, Apagados.`)) return;
      put("trilhas", t0.id, { id: t0.id, proj: t0.proj, nome: t0.nome, para: t0.para || "", itens: t0.itens, ts: t0.ts || Date.now(), apagada: Date.now() }); TR = null; toast("Trilha apagada"); return go("inicio"); }
    // perfil
    case "pickimg": { keepPf(); const k = d.k, f = $("#imgfile"); f.value = ""; f.onchange = () => { const file = f.files[0]; if (!file) return; if (!/^image\//.test(file.type) || file.size > 25e6) return toast("Escolha uma imagem de até 25 MB"); abrirCorte(URL.createObjectURL(file), k, true); }; return f.click(); }
    case "ajustaimg": { keepPf(); const k = d.k, src = (V.origPf || {})[k] || V.draftPf[k]; if (src) abrirCorte(src, k, false); return; }
    case "rmimg": keepPf(); V.draftPf[d.k] = ""; if (V.origPf) delete V.origPf[d.k]; return render();
    case "meta": keepPf(); V.draftPf.meta = Math.max(0, Math.min(500, (+V.draftPf.meta || 0) + (+d.d) * ((+V.draftPf.meta || 0) >= 10 ? 5 : 1))); return render();
    case "mostrameta": keepPf(); V.draftPf.mostrarMeta = !V.draftPf.mostrarMeta; return render();
    case "saveperfil": { keepPf(); const D = V.draftPf; put("perfil", "me", { nome: String(D.nome || "").trim().slice(0, 60) || "Ingrid", usuario: String(D.usuario || "").trim().slice(0, 40), bio: String(D.bio || "").trim().slice(0, 240), meta: +D.meta || 0, mostrarMeta: !!D.mostrarMeta, foto: safeImg(D.foto).startsWith("data:") ? D.foto : "", capa: safeImg(D.capa).startsWith("data:") ? D.capa : "" }); V.draftPf = null; toast("Perfil salvo"); return back(); }
    // projetos
    case "pjcor": keepPj(); V.draftPj.cor = d.v; return render();
    case "pjicone": keepPj(); V.draftPj.icone = d.v; return render();
    case "pjorg": keepPj(); V.draftPj.org = d.v; return render();
    case "saveprojeto": { keepPj(); const D = V.draftPj; if (!D.nome.trim()) return toast("Dê um nome ao projeto"); const antigo = !D._for && todosProjetos().find(p => p.apagado && norm(p.nome).trim() === norm(D.nome).trim()), pid = D._for || (antigo && antigo.id) || ("p" + Date.now().toString(36)); const old = S.projetos[pid] || {};
      put("projetos", pid, { ...semMarca(old, "apagado"), id: pid, nome: D.nome.trim().slice(0, 40), sub: D.sub.trim().slice(0, 140), cor: /^#[0-9a-f]{6}$/i.test(D.cor) ? D.cor : "#6D3DF2", corEsc: old.corEsc || !proj(pid) || D.cor !== proj(pid).cor ? 1 : 0, icone: PICON[D.icone] ? D.icone : "livro", org: ["cat", "autor", "nenhum"].includes(D.org) ? D.org : "cat", ts: old.ts || Date.now(), ord: old.ord ?? (proj(pid) || {}).ord ?? 50 + projetos().length });
      V.draftPj = null; toast(D._for ? "Projeto salvo" : antigo ? `Projeto restaurado com ${plural(livrosDe(pid).length, "livro", "livros")}` : "Projeto criado"); if (D._for) return back(); history.replaceState(null, "", "#projeto/" + pid); V.route = ["projeto", pid]; return render(); }
    case "apagaprojeto": { const p0 = proj(d.id); if (!p0 || !await confirma("Apagar este projeto?", `“${p0.nome}” sai do app. Os livros e as trilhas continuam salvos. Você pode restaurar em Configurações, Apagados.`)) return;
      put("projetos", d.id, { ...(S.projetos[d.id] || {}), id: d.id, apagado: Date.now() }); V.draftPj = null; toast("Projeto apagado"); return go("inicio"); }
    case "voltaproj": { const n = livrosDe(d.id).length; put("projetos", d.id, semMarca(S.projetos[d.id] || {}, "apagado")); toast(`Projeto restaurado com ${plural(n, "livro", "livros")}`); return go("projeto", d.id); }
    case "restaura": { const g = APAGADOS.find(x => x.k === d.k); if (!g) return; g.volta(d.id); return toast("Restaurado"); }
    // configurações
    case "pfimg": { const k = d.k === "foto" ? "foto" : "capa", f = $("#pffile"); if (!f) return; f.value = ""; f.onchange = () => { const file = f.files[0]; if (!file) return; if (!/^image\//.test(file.type) || file.size > 25e6) return toast("Escolha uma imagem de até 25 MB"); abrirCorte(URL.createObjectURL(file), k, true, url => { put("perfil", "me", Object.assign({}, perfil(), { [k]: url })); toast(k === "foto" ? "Foto trocada" : "Capa trocada"); }); }; return f.click(); }
    case "lendover": V.lendo = d.id; render(); return scrollTo({ top: 0, behavior: "smooth" });
    case "marcapag": V.progAberto = true; go("livro", d.id); return setTimeout(() => { const n = $(".prog"); if (n) n.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion:reduce)").matches ? "auto" : "smooth", block: "center" }); }, 120);
    case "progabre": V.progAberto = true; return render();
    case "pmodo": { setEst(d.id, { pmodo: d.v === "pct" ? "pct" : "pag" }); return; }
    case "usasug": { const e0 = S.est[d.id] || {}; if (e0.pagsSug) salvaProg(d.id, { pags: +e0.pagsSug }); return; }
    case "progmais": { const e0 = S.est[d.id] || {}, n = Math.max(0, (+e0.pag || 0) + (+d.n || 0)); salvaProg(d.id, { pag: e0.pags ? Math.min(+e0.pags, n) : n }); return; }
    case "tematroca": { const v = escuro() ? "claro" : "escuro"; PREF.tema = v; ls.set("pk-tema", v); aplicaTema(); toast(v === "escuro" ? "Tema escuro" : "Tema claro"); return render(); }
    case "tema": PREF.tema = d.v; ls.set("pk-tema", d.v); aplicaTema(); return render();
    case "capas": PREF.capas = !PREF.capas; ls.set("pk-capas", PREF.capas ? "1" : "0"); return render();
    case "info-senha": return toast("Para trocar, mude APP_PASSWORD na Vercel. Isso também encerra todas as sessões.");
    case "sairtodos": { if (!t.dataset.sure) { t.dataset.sure = "1"; t.querySelector("b").textContent = "Toque de novo para sair de todos"; return; }
      try { await api("POST", { sairTodos: true }, SESS); logout("Você saiu de todos os aparelhos."); } catch (err) { toast(err.code === 401 ? "Sua sessão já tinha terminado" : "Precisa de internet para isso"); if (err.code === 401) logout(""); } return; }
    case "mttog": { const f = V.mtFora || (V.mtFora = new Set()); if (f.has(d.id)) f.delete(d.id); else f.add(d.id); return render(); }
    case "mtall": { V.mtFora = d.v === "1" ? new Set() : new Set(lidosSemTenho().map(b => b.id)); return render(); }
    case "mtok": { const f = V.mtFora || new Set(), L = lidosSemTenho().filter(b => !f.has(b.id)); if (!L.length) return; L.forEach(b => { const e0 = S.est[b.id] || {}; S.est[b.id] = Object.assign({}, e0, { tem: true }); FILA["est/" + b.id] = { coll: "est", id: b.id, value: S.est[b.id] }; }); salvaFila(); cache(); V.mtFora = null; toast(plural(L.length, "livro marcado", "livros marcados") + " como Tenho"); enviaFila(); return back(); }
    case "export": { const imagens = {}; let faltou = 0; const comImg = Object.values(S.diplomas).filter(x => x && x.img); if (comImg.length) toast("Preparando o backup…");
      for (const x of comImg) { try { const im = DIMG.get(x.id) || (await api("GET", null, DIPL + "?id=" + encodeURIComponent(x.id))).img; if (safeImg(im)) imagens[x.id] = im; else faltou++; } catch (err) { faltou++; } }
      const blob = new Blob([JSON.stringify({ app: "pinakes", exportado: new Date().toISOString(), ...S, imagens }, null, 1)], { type: "application/json" }); const l = document.createElement("a"); l.href = URL.createObjectURL(blob); l.download = `pinakes-backup-${today()}.json`; document.body.appendChild(l); l.click(); setTimeout(() => { URL.revokeObjectURL(l.href); l.remove(); }, 500); return toast(faltou ? `Backup baixado, mas faltou a imagem de ${plural(faltou, "diploma", "diplomas")}` : "Backup baixado"); }
    case "import": { const i = $("#imp"); i.value = ""; i.onchange = () => i.files[0] && importFile(i.files[0]); return i.click(); }
    case "csv": { const q = v => `"${String(v ?? "").replace(/"/g, '""')}"`; const rows = [["id", "titulo", "autor", "projetos", "categoria", "status", "tenho", "edicao_que_tenho", "inicio", "fim", "avaliacao"]].concat(all().map(b => { const e0 = S.est[b.id] || {}; return [b.id, b.ti, b.au, projsOf(b).join(" "), b.tr, stOf(b), temOf(b) ? "sim" : "", e0.edicao, e0.ini, e0.fim, e0.av || ""]; })); try { await navigator.clipboard.writeText(rows.map(r => r.map(q).join(",")).join("\n")); toast("CSV copiado"); } catch (err) { toast("Não consegui copiar"); } return; }
    case "logout": if (!t.dataset.sure) { t.dataset.sure = "1"; t.querySelector("b").textContent = "Toque de novo para sair"; return; } return logout("");
  }
});
function keepTr() { if (!TR) return; const n = $("#tr-nome"), p = $("#tr-para"); if (n) TR.nome = n.value; if (p) TR.para = p.value; }
async function importFile(file) {
  let data, imagens = {};
  try { const j = JSON.parse(await file.text()); data = {}; Object.keys(S).forEach(k => { if (j[k] && typeof j[k] === "object") data[k] = j[k]; }); imagens = j.imagens && typeof j.imagens === "object" ? j.imagens : {}; } catch (e) { return toast("Arquivo não reconhecido"); }
  const n = Object.values(data).reduce((s, o) => s + Object.keys(o).length, 0); if (!n) return toast("Nada para importar");
  try { await api("POST", { importar: data }); for (const id in imagens) if (safeImg(imagens[id])) await api("POST", { id, img: imagens[id] }, DIPL); await pull(); toast(`Importado: ${plural(n, "item", "itens")}`); } catch (e) { toast("Não consegui importar"); }
}
let debounce;
document.addEventListener("input", e => {
  const el = e.target;
  if (el.id === "lq") { V.q[el.dataset.k] = el.value; clearTimeout(debounce); debounce = setTimeout(render, 120); }
  if (el.id === "gq") { V.q.g = el.value; clearTimeout(debounce); debounce = setTimeout(() => { const r = $("#gres"); if (r) r.innerHTML = buscaRes(); }, 150); }
  if (el.id === "fq") { V.fis.q = el.value; clearTimeout(debounce); debounce = setTimeout(render, 120); }
  if (FORM && el.dataset.f) FORM.d[el.dataset.f] = el.value;
  if (FORM && el.dataset.fa && FORM.d.aulas[+el.dataset.fa]) FORM.d.aulas[+el.dataset.fa].n = el.value;
  if (el.id === "clq") { V.q.cl = el.value; clearTimeout(debounce); debounce = setTimeout(render, 150); }
  if (el.id === "nq") { V.q.n = el.value; clearTimeout(debounce); debounce = setTimeout(render, 150); }
  if (el.id === "tr-q" && TR) { keepTr(); TR.q = el.value; clearTimeout(debounce); debounce = setTimeout(render, 150); }
  if (el.dataset && el.dataset.a === "prog" && el.type === "range") { const c = el.closest(".prog"); const b2 = c && c.querySelector(".disp"); if (b2) b2.textContent = el.value + "%"; const n = c && c.querySelector('input[type=number][data-k=pct]'); if (n) n.value = el.value; }
  if (el.id === "pj-nome") { keepPj(); const s = $(".disp", el.closest(".narrow")); if (s) s.textContent = el.value || "Nome do projeto"; }
});
document.addEventListener("load", e => { const t = e.target; if (t && t.tagName === "IMG" && t.naturalWidth > 0 && t.naturalWidth < 4 && t.parentElement && /cover|lente/.test(t.parentElement.className)) t.dispatchEvent(new Event("error")); }, true);
document.addEventListener("error", e => { const t = e.target, c = t && t.tagName === "IMG" && t.parentElement; if (!c) return; if (c.classList.contains("cover")) { const d = c.dataset; t.remove(); if (!c.firstElementChild) c.innerHTML = arteCapa(d.i || d.t, d.t, d.u, "", d.m); } else if (c.classList.contains("lente")) t.remove(); }, true);
document.addEventListener("keydown", e => { if (ED && e.key === "Escape") return edFecha(); if (ED && e.key === "Enter" && e.target.id === "ed-q") { e.preventDefault(); return edBusca(e.target.value); } if (e.key === "Escape" && V.fis.sel) return fechaLivro(); if (e.key === "Enter" && e.target.id === "col-q") { e.preventDefault(); return buscaColocar(); } });
document.addEventListener("keydown", e => { if (e.key === "Enter" && e.target.id === "a-q") { e.preventDefault(); keepDraft(); buscaLivros(e.target.value); } });
document.addEventListener("change", e => {
  const el0 = e.target;
  if (LV && el0.id === "lv-cor") { lvLe(); Object.assign(LV, { capaCor: el0.value, capaImg: "", capaMudou: true }); return lvMostra(); }
  if (LV && el0.dataset.lvcat) { lvLe(); const pid = el0.dataset.lvcat; if (el0.value === "__nova") LV.nova[pid] = ""; else { delete LV.nova[pid]; LV.cat[pid] = el0.value; } return lvMostra(); }
  const el = e.target;
  if (FORM && el.dataset.f) { FORM.d[el.dataset.f] = el.value;
    if (el.id === "f-curso") { const c = curso(el.value); if (c) Object.assign(FORM.d, { nome: c.nome, quem: c.quem || FORM.d.quem, proj: c.proj || FORM.d.proj }); return render(); } }
  if (el.id === "sortf") { V.sort = el.value; return render(); }
  if (el.dataset.a === "data") return setEst(el.dataset.id, { [el.dataset.k]: /^\d{4}-\d{2}-\d{2}$/.test(el.value) ? el.value : "" });
  if (el.dataset.a === "prog") { const k = el.dataset.k, max = k === "pct" ? 100 : 20000, v = Math.max(0, Math.min(max, Math.round(+el.value || 0)));
    const p = { [k]: v }; if (k === "pct") p.pmodo = "pct"; else p.pmodo = "pag";
    const e0 = S.est[el.dataset.id] || {}; if (k === "pag" && e0.pags && v > e0.pags) p.pag = +e0.pags;
    return salvaProg(el.dataset.id, p); }
});

/* ---------- início ---------- */
(async () => {
  readHash();
  try {
    const [c, pj] = await Promise.all([fetch("/catalog.json", { cache: "no-cache" }).then(r => r.ok ? r.json() : Promise.reject()).catch(() => fetch("https://raw.githubusercontent.com/cingrid/bibliotecaantiguidade/main/catalog.json").then(r => r.json())), fetch("/projetos.json", { cache: "no-cache" }).then(r => r.json())]);
    CAT = (c.livros || []).map(x => pj.livros && pj.livros[x.id] ? { ...x, ...pj.livros[x.id] } : x); TRILHAS0 = c.trilhas || []; PROJ0 = pj.projetos || [];
  } catch (e) { $("#main").innerHTML = `<p class="empty">Não consegui abrir o catálogo. Recarregue a página.</p>`; return; }
  try { if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => {}); } catch (e) {}
  TOKEN = lerSessao();
  const antiga = ls.get("pk-pass") || ls.get("ba-pass"); // versão anterior guardava a senha: troca por um token e apaga
  if (TOKEN || antiga || pendentes()) {
    try { const cc = JSON.parse(ls.get("pk-cache") || "null"); if (cc) Object.keys(S).forEach(k => S[k] = cc[k] || {}); } catch (e) {}
  }
  if (!TOKEN && antiga) {
    try { await abrirSessao(antiga); } catch (e) { if (e.code === 401) { ["pk-pass", "ba-pass"].forEach(ls.del); } }
    if (TOKEN) ["pk-pass", "ba-pass", "ba-cache"].forEach(ls.del);
  }
  if (TOKEN) {
    V.auth = true; aplicaFila(); render();
    try { await pull(); } catch (e) { if (e.code === 401) sessaoTerminou(); else if (e.code === 429) logout("Muitas tentativas. Espere 15 minutos."); else { syncMsg = "offline"; render(); } }
  } else render();
})();
})();
