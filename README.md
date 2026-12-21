# homelab-vigia

Worker com cron de 5 min que sonda o Homelab e responde, publicamente, o contrato lido pelo
status.lucafchala.com: `GET /` → `{ name: "Homelab", status: "up"|"down"|"unknown", since }`
(CORS aberto, cache de 60 s). `down` só depois de 3 falhas seguidas; sem leitura ainda, `unknown`.

- O endereço sondado é o segredo `ALVO_URL` — nunca no repositório nem na resposta.
- Escreve no KV só quando o estado muda (em regime, zero escritas).
- Testes: `node --test tests/*.test.mjs`.

**Antes de publicar:** o status lê hoje um Worker chamado `homelab-watchdog`; este repositório publica com o nome `homelab-vigia`, e o `wrangler.toml` ainda tem `COLE_O_ID_AQUI` no KV. Confira no painel da Cloudflare qual dos dois está no ar, para não ficar com dois vigias.

Deploy: `npx wrangler kv namespace create ESTADO` (cole o id no `wrangler.toml`),
`npx wrangler secret put ALVO_URL`, `npx wrangler deploy`. Depois ponha a URL pública do Worker
em `HOMELAB_STATUS_URL`, nas variáveis do Pages do status.
