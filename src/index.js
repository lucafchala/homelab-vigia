// Vigia do Homelab. Contrato lido por status.lucafchala.com (lerVigiaHomelab):
// GET / -> { name: 'Homelab', status: 'up'|'down'|'unknown', since }, com CORS e cache de 60 s.
// O endereço sondado vem do segredo ALVO_URL: não mora no repositório nem na resposta.

export const FALHAS_PARA_DOWN = 3;   // histerese: uma falha isolada não vira "fora do ar"
export const TIMEOUT_MS = 8000;

// Qualquer resposta < 500 prova que o túnel está de pé (530/502 = túnel sem origem).
export async function sondar(url, f = fetch) {
  try {
    const res = await f(url, { signal: AbortSignal.timeout(TIMEOUT_MS), redirect: 'manual' });
    return res.status < 500 || (res.status >= 300 && res.status < 400);
  } catch {
    return false;
  }
}

// Função pura: estado anterior + resultado da sonda -> novo estado (ou o mesmo objeto, se nada mudou).
export function proximo(ant, ok, agora) {
  const e = ant || { status: 'unknown', since: agora, falhas: 0 };
  if (ok) return e.status === 'up' && !e.falhas ? e : { status: 'up', since: e.status === 'up' ? e.since : agora, falhas: 0 };
  const falhas = e.falhas + 1;
  if (falhas >= FALHAS_PARA_DOWN && e.status !== 'down') return { status: 'down', since: agora, falhas };
  return e.status === 'down' ? e : { ...e, falhas };
}

async function varrer(env) {
  if (!env.ALVO_URL) { console.error('homelab-vigia: ALVO_URL não definido'); return; }
  const ant = await env.ESTADO.get('estado', 'json');
  const novo = proximo(ant, await sondar(env.ALVO_URL), new Date().toISOString());
  // Escrita só quando algo mudou: em regime (tudo no ar) o custo de KV é zero.
  if (novo !== ant) await env.ESTADO.put('estado', JSON.stringify(novo));
}

export default {
  scheduled(_ev, env, ctx) { ctx.waitUntil(varrer(env)); },
  async fetch(req, env) {
    if (req.method !== 'GET' && req.method !== 'HEAD') return new Response(null, { status: 405 });
    // Sem o endereço não há sonda: o último estado guardado seria repetido para sempre, como se fosse de agora.
    const e = (env.ALVO_URL && await env.ESTADO.get('estado', 'json')) || { status: 'unknown', since: null };
    return Response.json({ name: 'Homelab', status: e.status, since: e.since }, {
      headers: { 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'public, max-age=60' },
    });
  },
};
