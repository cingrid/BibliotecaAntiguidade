// Pinakes — lê e grava os dados pessoais no Upstash Redis.
// Toda chamada precisa de um token de sessão (Authorization: Bearer ...), obtido em /api/sessao.
// Segurança: token assinado com HMAC e com validade, limite de tentativas por IP,
// lista fechada de coleções, validação de id e tamanho máximo por valor.
import { redis, cabecalhos, bloqueado, contaErro, lerToken, novoToken, RENOVAR_S } from "./_auth.js";

// est, notas e extras são as coleções da versão anterior (mesmas chaves no banco).
const COLECOES = ["est", "notas", "extras", "projetos", "trilhas", "perfil", "cursos", "cnotas", "diplomas"];
const chave = (c) => "ba:" + c;

// perfil guarda foto e capa já reduzidas no aparelho; diplomas guarda só a miniatura (a imagem grande fica em /api/diploma)
const MAX_VALOR = { perfil: 700_000, cursos: 100_000, cnotas: 60_000, diplomas: 60_000 };
const MAX_PADRAO = 20_000;
const MAX_IMPORTAR = 4_000_000;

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
  cabecalhos(res);
  if (!process.env.APP_PASSWORD) {
    return res.status(500).json({ erro: "APP_PASSWORD não configurada na Vercel" });
  }
  if (await bloqueado(req, res)) return;
  const sessao = await lerToken(req).catch(() => null);
  if (!sessao) {
    await contaErro(req);
    return res.status(401).json({ erro: "sessão" });
  }

  try {
    if (req.method === "GET") {
      const vals = await Promise.all(COLECOES.map((c) => redis.hgetall(chave(c))));
      const out = {};
      COLECOES.forEach((c, i) => (out[c] = vals[i] || {}));
      // sessão perto de vencer: entrega um token novo junto com os dados
      if (sessao.exp - Math.floor(Date.now() / 1000) < RENOVAR_S) out._sessao = await novoToken();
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
            if (/^[\w.-]{1,80}$/.test(id) && v && valorValido(c, v) && (c !== "perfil" || (imagemValida(v.foto) && imagemValida(v.capa))) && (c !== "diplomas" || imagemValida(v.thumb))) limpos[id] = v;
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
      if (coll === "diplomas" && value && !imagemValida(value.thumb)) return res.status(400).json({ erro: "imagem inválida" });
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
