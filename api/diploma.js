// Pinakes — imagem grande de cada diploma, uma por pedido.
// Fica fora de /api/dados para o app não baixar todos os diplomas toda vez que abre.
import { redis, cabecalhos, bloqueado, contaErro, lerToken } from "./_auth.js";

const CHAVE = "ba:dimg";
const MAX_IMG = 900_000; // a imagem já chega reduzida do aparelho

export default async function handler(req, res) {
  cabecalhos(res);
  if (!process.env.APP_PASSWORD) return res.status(500).json({ erro: "APP_PASSWORD não configurada na Vercel" });
  if (await bloqueado(req, res)) return;
  const sessao = await lerToken(req).catch(() => null);
  if (!sessao) {
    await contaErro(req);
    return res.status(401).json({ erro: "sessão" });
  }
  try {
    const id = req.method === "GET" ? req.query.id : (req.body || {}).id;
    if (typeof id !== "string" || !/^[\w.-]{1,80}$/.test(id)) return res.status(400).json({ erro: "pedido inválido" });

    if (req.method === "GET") return res.status(200).json({ img: (await redis.hget(CHAVE, id)) || "" });

    if (req.method === "POST") {
      const img = req.body.img;
      if (img === null) {
        await redis.hdel(CHAVE, id);
        return res.status(200).json({ ok: true });
      }
      if (typeof img !== "string" || !/^data:image\/(jpeg|webp|png);base64,[A-Za-z0-9+/=]+$/.test(img)) return res.status(400).json({ erro: "imagem inválida" });
      if (img.length > MAX_IMG) return res.status(413).json({ erro: "imagem grande demais" });
      await redis.hset(CHAVE, { [id]: img });
      return res.status(200).json({ ok: true });
    }
    res.setHeader("Allow", "GET, POST");
    return res.status(405).json({ erro: "método não permitido" });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ erro: "falha no banco" });
  }
}
