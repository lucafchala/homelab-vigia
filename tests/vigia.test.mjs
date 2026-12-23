import test from 'node:test';
import assert from 'node:assert/strict';
import worker, { proximo, sondar } from '../src/index.js';

test('três falhas seguidas viram down; uma só não', () => {
  let e = proximo(null, true, 't0');
  assert.equal(e.status, 'up');
  e = proximo(e, false, 't1'); assert.equal(e.status, 'up');
  e = proximo(e, false, 't2'); assert.equal(e.status, 'up');
  e = proximo(e, false, 't3'); assert.deepEqual([e.status, e.since], ['down', 't3']);
});
test('sucesso no meio zera a contagem e, em regime, não muda o objeto (zero escrita)', () => {
  const up = proximo(null, true, 't0');
  assert.equal(proximo(up, true, 't1'), up);
  const f = proximo(up, false, 't1');
  assert.equal(proximo(f, true, 't2').falhas, 0);
});
test('down volta a up com since novo', () => {
  const d = { status: 'down', since: 't0', falhas: 5 };
  assert.deepEqual(proximo(d, true, 't9'), { status: 'up', since: 't9', falhas: 0 });
});
test('sonda: 5xx e erro de rede são falha; 2xx/4xx não', async () => {
  const r = (s) => async () => new Response(null, { status: s });
  assert.equal(await sondar('x', r(200)), true);
  assert.equal(await sondar('x', r(403)), true);
  assert.equal(await sondar('x', r(530)), false);
  assert.equal(await sondar('x', async () => { throw new Error('x'); }), false);
});
test('GET / segue o contrato, com CORS, e não vaza endereço', async () => {
  const env = { ALVO_URL: 'https://segredo.exemplo', ESTADO: { get: async () => ({ status: 'up', since: 't', falhas: 0 }) } };
  const res = await worker.fetch(new Request('https://v/'), env);
  const txt = await res.text();
  assert.deepEqual(JSON.parse(txt), { name: 'Homelab', status: 'up', since: 't' });
  assert.equal(res.headers.get('access-control-allow-origin'), '*');
  assert.ok(!txt.includes('segredo'));
});
test('sem ALVO_URL responde unknown, não o último estado guardado', async () => {
  const env = { ESTADO: { get: async () => ({ status: 'up', since: 't', falhas: 0 }) } };
  assert.deepEqual(await (await worker.fetch(new Request('https://v/'), env)).json(), { name: 'Homelab', status: 'unknown', since: null });
});
