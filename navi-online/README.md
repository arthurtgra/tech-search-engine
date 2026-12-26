# Navi Online

Batalha naval por sessão para duas pessoas. Mar de 8 × 12 (colunas A–L, linhas 1–8),
frota de 5 navios: Porta-aviões (5), Encouraçado (4), Cruzador (3), Submarino (3), Destróier (2).

1. Um jogador cria a sala e passa o código de 4 letras (ou o link `…/#codigo`).
2. Cada um esconde os navios (toque no navio e depois no mar, **R** gira, ou *Aleatório*) e aperta **Pronto!**
3. Os dois se alternam atirando por coordenada até afundar a frota inteira do outro.
4. *Revanche* reinicia mantendo as posições, e quem começa alterna.

Os navios nunca saem do navegador de cada jogador: cada lado só publica seus tiros e as
respostas aos tiros do outro (água / acerto / afundou). Tem também o modo treino contra o computador.

## Estrutura

- `public/index.html`: o jogo inteiro (HTML/CSS/JS, sem build)
- `src/worker.js`: Worker do Cloudflare. Serve `public/` e abre `/ws/<CODIGO>` como sala (um Durable Object por código)
- `wrangler.toml`: configuração do deploy

O mesmo `index.html` roda como artifact no claude.ai, usando as salas do próprio Claude no lugar do WebSocket.

## Rodar local

```bash
npm install
npm run dev        # http://localhost:8787
```

## Deploy no Cloudflare

```bash
npx wrangler login
npm run deploy     # gera https://navi-online.<sua-conta>.workers.dev
```

Também dá para conectar este repositório no painel da Cloudflare (Workers & Pages → Create → Import a repository),
com comando de deploy `npx wrangler deploy`. Daí cada push publica sozinho.
O plano grátis serve (Durable Objects com SQLite).
