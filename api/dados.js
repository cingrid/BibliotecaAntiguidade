// Pinakes — lê e grava os dados pessoais no Upstash Redis.
// Toda chamada precisa do cabeçalho x-app-password igual à variável APP_PASSWORD.
// Segurança: comparação de senha em tempo constante, limite de tentativas por IP,
// lista fechada de coleções, validação de id e tamanho máximo por valor.
import { Redis } from "@upstash/redis";
import { timingSafeEqual, createHash } from "node:crypto";

const redis = new Redis({
  url: process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL,
  token: process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN,
});

// est, notas e extras são as coleções da versão anterior (mesmas chaves no banco).
const COLECOES = ["est", "notas", "extras", "projetos", "trilhas", "perfil"];
const chave = (c) => "ba:" + c;

const MAX_VALOR = { perfil: 700_000 }; // perfil guarda foto e capa já reduzidas no aparelho
const MAX_PADRAO = 20_000;
const MAX_IMPORTAR = 4_000_000;

const TENTATIVAS = 8; // erros de senha permitidos por janela
const JANELA_S = 15 * 60;

function hash(s) {
  return createHash("sha256").update(String(s)).digest();
}
function senhaCerta(enviada) {
  const certa = process.env.APP_PASSWORD || "";
  if (!certa) return false;
  // hash dos dois lados: mesmo tamanho, comparação em tempo constante
  return timingSafeEqual(hash(enviada || ""), hash(certa));
}
function ipDe(req) {
  const xf = String(req.headers["x-real-ip"] || req.headers["x-forwarded-for"] || "");
  return (xf.split(",")[0] || req.socket?.remoteAddress || "?").trim().slice(0, 64);
}
function valorValido(coll, value) {
  if (value === null) return true;
  if (typeof value !== "object" || Array.isArray(value)) return false;
  const tam = JSON.stringify(value).length;
  return tam <= (MAX_VALOR[coll] || MAX_PADRAO);
}
function imagemValida(v) {
  return v === undefined || v === "" || (typeof v === "string" && /^data:image\/(jpeg|webp|png);base64,[A-Za-z0-9+/=]+$/.test(v));
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
  if (!process.env.APP_PASSWORD) {
    return res.status(500).json({ erro: "APP_PASSWORD não configurada na Vercel" });
  }

  const rl = "ba:rl:" + createHash("sha256").update(ipDe(req)).digest("hex").slice(0, 24);
  try {
    const erros = Number((await redis.get(rl)) || 0);
    if (erros >= TENTATIVAS) {
      res.setHeader("Retry-After", String(JANELA_S));
      return res.status(429).json({ erro: "muitas tentativas" });
    }
  } catch (e) {
    console.error("rate-limit", e);
  }

  if (!senhaCerta(req.headers["x-app-password"])) {
    try {
      const n = await redis.incr(rl);
      if (n === 1) await redis.expire(rl, JANELA_S);
    } catch (e) {}
    await new Promise((r) => setTimeout(r, 700));
    return res.status(401).json({ erro: "senha" });
  }

  try {
    if (req.method === "GET") {
      const vals = await Promise.all(COLECOES.map((c) => redis.hgetall(chave(c))));
      const out = {};
      COLECOES.forEach((c, i) => (out[c] = vals[i] || {}));
      return res.status(200).json(out);
    }

    if (req.method === "POST") {
      const corpo = req.body || {};
      if (corpo.importar) {
        if (JSON.stringify(corpo.importar).length > MAX_IMPORTAR) return res.status(413).json({ erro: "arquivo grande demais" });
        for (const c of COLECOES) {
          const itens = corpo.importar[c];
          if (!itens || typeof itens !== "object" || Array.isArray(itens)) continue;
          const limpos = {};
          for (const [id, v] of Object.entries(itens)) {
            if (/^[\w.-]{1,80}$/.test(id) && v && valorValido(c, v) && (c !== "perfil" || (imagemValida(v.foto) && imagemValida(v.capa)))) limpos[id] = v;
          }
          if (Object.keys(limpos).length) await redis.hset(chave(c), limpos);
        }
        return res.status(200).json({ ok: true });
      }

      const { coll, id, value } = corpo;
      if (!COLECOES.includes(coll) || typeof id !== "string" || !/^[\w.-]{1,80}$/.test(id)) {
        return res.status(400).json({ erro: "pedido inválido" });
      }
      if (!valorValido(coll, value)) return res.status(413).json({ erro: "valor grande demais" });
      if (coll === "perfil" && value && (!imagemValida(value.foto) || !imagemValida(value.capa))) {
        return res.status(400).json({ erro: "imagem inválida" });
      }
      if (value === null) await redis.hdel(chave(coll), id);
      else await redis.hset(chave(coll), { [id]: value });
      return res.status(200).json({ ok: true });
    }

    res.setHeader("Allow", "GET, POST");
    return res.status(405).json({ erro: "método não permitido" });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ erro: "falha no banco" });
  }
}
