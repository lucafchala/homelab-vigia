# homelab-vigia

Worker com cron de 5 min que sonda o Homelab e responde, publicamente, o contrato lido pelo
status.lucafchala.com: `GET /` → `{ name: "Homelab", status: "up"|"down"|"unknown", since }`
(CORS aberto, cache de 60 s). `down` só depois de 3 falhas seguidas; sem leitura ainda, ou sem o segredo `ALVO_URL`, `unknown`.

- O endereço sondado é o segredo `ALVO_URL` — nunca no repositório nem na resposta.
- Escreve no KV só quando o estado muda (em regime, zero escritas).
- Testes: `node --test tests/*.test.mjs`.

**No ar:** o Worker `homelab-vigia`, com o cron de 5 min ligado (conferido no painel da Cloudflare em 22/12/2026). É ele que o status lê; não existe outro vigia.

**Antes de publicar de novo daqui:** o `wrangler.toml` ainda tem `COLE_O_ID_AQUI` no KV. Troque pelo id do KV que o Worker já usa (painel → Workers & Pages → `homelab-vigia` → Settings → Bindings → `ESTADO`); com um KV novo, ele recomeça sem o último estado.

Na primeira vez, em outra conta:

Deploy: `npx wrangler kv namespace create ESTADO` (cole o id no `wrangler.toml`),
`npx wrangler secret put ALVO_URL`, `npx wrangler deploy`. Depois ponha a URL pública do Worker
em `HOMELAB_STATUS_URL`, nas variáveis do Pages do status.
