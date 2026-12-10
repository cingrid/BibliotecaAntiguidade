# Pinakes

Biblioteca pessoal organizada em projetos de leitura (Antiguidade, Escritoras, Shakespeare e os que forem criados no app).
Feito para o celular primeiro, com layout próprio para o computador (menu lateral a partir de 960 px).

## Estrutura

```
├── index.html            ← casca da página (sem script embutido)
├── app.css               ← visual: cores, modo escuro, celular e computador
├── app.js                ← o app inteiro (telas, navegação, busca de capas)
├── catalog.json          ← catálogo fixo da Antiguidade: livros e trilhas
├── projetos.json         ← os projetos fixos e os livros que aparecem em mais de um projeto
├── api/dados.js          ← lê e grava os dados pessoais no Upstash Redis; confere a senha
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
| `ba:rl:*` | contador de senhas erradas por IP (expira em 15 min) |

As chaves `ba:est`, `ba:notas` e `ba:extras` são as mesmas da versão anterior: nada foi migrado nem apagado.

## Segurança

- Senha única na variável `APP_PASSWORD` (Vercel). Comparação em tempo constante.
- Depois de 8 senhas erradas em 15 minutos, o IP fica bloqueado até a janela acabar.
- A API aceita só as coleções listadas, ids `[\w.-]{1,80}` e valores de até 20 KB (perfil: 700 KB, imagens só em data URL JPEG/PNG/WebP).
- `Content-Security-Policy` só permite scripts do próprio site e o leitor de código de barras (jsDelivr, com hash de integridade SRI); o app não usa script embutido nem `innerHTML` com texto externo sem escapar.
- Capas externas só entram se forem `https://`.
- `noindex`: o site não aparece em buscadores.

## Variáveis na Vercel

- `APP_PASSWORD` — a senha do app.
- `KV_REST_API_URL` e `KV_REST_API_TOKEN` — criadas pela integração do Upstash.
