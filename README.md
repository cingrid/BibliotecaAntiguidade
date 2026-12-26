# Pinakes

Biblioteca pessoal organizada em projetos de leitura (Antiguidade, Escritoras, Shakespeare, Feminismo, Literatura inglesa, Literatura latino-americana, Literatura brasileira e os que forem criados no app).
Feito para o celular primeiro, com layout próprio para o computador (menu lateral a partir de 960 px).

## Estrutura

```
├── index.html            ← casca da página (sem script embutido)
├── app.css               ← visual: cores, modo escuro, celular e computador
├── img/                  ← a menina de óculos (uma roupa por projeto) e o logo, em SVG
├── fonts/                ← fontes Boldonse (títulos) e Instrument Sans, com as licenças
├── app.js                ← o app inteiro (telas, navegação, busca de capas)
├── catalog.json          ← catálogo fixo da Antiguidade: livros e trilhas
├── projetos.json         ← os projetos fixos e os livros que aparecem em mais de um projeto
├── api/_auth.js          ← sessão (token assinado), limite de tentativas, cliente do Redis
├── api/sessao.js         ← recebe a senha uma vez e devolve o token; "sair de todos os aparelhos"
├── api/dados.js          ← lê e grava os dados pessoais no Upstash Redis; exige o token
├── api/diploma.js        ← imagem grande de cada diploma, uma por pedido; exige o token
├── vendor/pdfjs/         ← pdf.js 4.10.38 (Mozilla, Apache 2.0): transforma a 1ª página do PDF do diploma em imagem, no aparelho
├── api/livros.js         ← busca de edições por ISBN ou texto; exige o token
├── api/_livros.js        ← as fontes de livros e a regra de juntar por ISBN
├── sw.js                 ← service worker: abre o app sem internet
├── vercel.json           ← cabeçalhos de segurança (CSP, HSTS, etc.)
├── manifest.webmanifest  ← instalar como app no celular
├── icons/                ← ícone com o retrato (favicon, iPhone, Android)

```

## Dados no banco (Upstash Redis)

| Chave | O que guarda |
|---|---|
| `ba:est` | status, datas, avaliação, edição e capa de cada livro |
| `ba:notas` | citações e notas |
| `ba:extras` | livros adicionados pelo app (campo `projs` = projetos) |
| `ba:projetos` | projetos criados ou editados no app |
| `ba:trilhas` | trilhas criadas no app |
| `ba:perfil` | nome, usuário, bio, meta do ano, foto e capa (já reduzidas) |
| `ba:rl:*` | contador de senhas ou tokens errados por IP (expira em 15 min) |
| `ba:sessver` | versão das sessões; aumenta em "Sair de todos os aparelhos" e invalida todos os tokens |

As chaves `ba:est`, `ba:notas` e `ba:extras` são as mesmas da versão anterior: nada foi migrado nem apagado.

## Estante física

- A tela **Estante física** (`#fisica`) mostra todo livro marcado como "Tenho" (`tem: true` em `ba:est`). Não há coleção nova no banco; `temEm` guarda quando o livro entrou, para a ordem na prateleira.
- **Colocar livros** (`#colocar`) lê um código de barras atrás do outro. Se o livro já estiver no catálogo, só marca "Tenho"; se parecer repetido, pergunta antes.

## Busca de livros

- O app chama só `/api/livros` (`?isbn=` ou `?q=`). O servidor consulta Martins Fontes Paulista (livraria), BrasilAPI, Google Books e Open Library.
- Um ISBN é uma edição: a capa pelo ISBN só vale se a fonte responder com o mesmo ISBN. A busca por texto devolve uma linha por edição, com as brasileiras primeiro.
- `capaI` (em `ba:est`) guarda o ISBN cuja capa já foi conferida. Livros com ISBN e sem `capaI` são conferidos de novo ao abrir a ficha ou a estante.
- **Editar edição** (botão na ficha do livro) troca edição, ISBN, capa e total de páginas, sem mexer em status, datas, notas ou avaliação.

## Segurança

- Senha única na variável `APP_PASSWORD` (Vercel). Comparação em tempo constante.
- A senha só é enviada uma vez, para `/api/sessao`. O servidor devolve um token assinado com HMAC-SHA256, válido por 30 dias e renovado sozinho quando faltam menos de 15. O aparelho guarda só o token (`pk-sess`), nunca a senha.
- A chave da assinatura vem de `APP_PASSWORD` + `ba:sessver` (+ `SESSION_SECRET`, se existir). Trocar a senha na Vercel ou tocar em "Sair de todos os aparelhos" invalida todos os tokens.
- Depois de 8 senhas ou tokens errados em 15 minutos, o IP fica bloqueado até a janela acabar.
- A API aceita só as coleções listadas, ids `[\w.-]{1,80}` e valores de até 20 KB (perfil: 700 KB, imagens só em data URL JPEG/PNG/WebP).
- `Content-Security-Policy` só permite scripts do próprio site e o leitor de código de barras (jsDelivr, com hash de integridade SRI); o app não usa script embutido nem `innerHTML` com texto externo sem escapar.
- Capas externas só entram se forem `https://`.
- `noindex`: o site não aparece em buscadores.

## Sem internet

- `sw.js` guarda a casca do app e o catálogo. Com internet, busca sempre a versão nova; sem internet, usa a última cópia. Os dados pessoais (`/api/`) nunca passam por esse cache.
- Os dados ficam em `pk-cache` no aparelho. Cada mudança entra na fila `pk-fila` e é enviada quando a internet volta (evento `online`, ao voltar para o app e a cada 30 s).

## Variáveis na Vercel

- `APP_PASSWORD` — a senha do app.
- `KV_REST_API_URL` e `KV_REST_API_TOKEN` — criadas pela integração do Upstash.
- `GOOGLE_BOOKS_KEY` — opcional. Sem ela, o Google Books costuma recusar as consultas por cota.
