// Server handler test with a fake Strava. Run: npx tsx scripts/servertest.ts
import { createHandler, type Store } from '../server/handler';

const mem = new Map<string, unknown>();
const store: Store = { get: async (k) => (mem.get(k) as never) ?? null, put: async (k, v) => void mem.set(k, v), del: async (k) => void mem.delete(k) };
const calls: string[] = [];
const activities = [{ id: 77, name: 'Treino de força', type: 'WeightTraining', start_date_local: '2026-12-04T08:02:00Z', moving_time: 900, elapsed_time: 900, distance: 0, average_heartrate: 140 }];
globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
  const u = String(input);
  calls.push(`${init?.method ?? 'GET'} ${u.replace('https://www.strava.com', '')}`);
  if (u.includes('/athlete/activities')) return new Response(JSON.stringify(activities));
  if (u.includes('/activities/77')) return new Response('{}');
  if (u.endsWith('/activities')) return new Response(JSON.stringify({ id: 99 }));
  return new Response('{}', { status: 404 });
}) as typeof fetch;

let fails = 0;
const check = (ok: boolean, m: string) => { if (!ok) { fails++; console.error('FAIL', m); } };
mem.set('strava:tokens', { access_token: 'a', refresh_token: 'r', expires_at: Date.now() / 1000 + 9999 });
const h = createHandler({ STRAVA_CLIENT_ID: '1', STRAVA_CLIENT_SECRET: 's', APP_PASSCODE: '1234', SESSION_SECRET: 'x' }, store);
const post = (path: string, body: unknown, token = '') =>
  h(new Request(`https://f.test/peaches/${path}`, { method: 'POST', headers: { 'x-peaches-token': token }, body: JSON.stringify(body) }), path).then(async (r) => ({ status: r.status, body: await r.json() }));

(async () => {
  check((await post('strava/log', {})).status === 401, 'needs auth');
  check((await post('login', { passcode: 'nope' })).status === 401, 'wrong code');
  check((await post('login', { passcode: '1234' })).status === 429, 'lock after wrong code');
  mem.clear();
  mem.set('strava:tokens', { access_token: 'a', refresh_token: 'r', expires_at: Date.now() / 1000 + 9999 });
  const tok = (await post('login', { passcode: '1234' })).body.token as string;
  check(!!tok, 'token');
  const linked = await post('strava/log', { sessionId: 's1', title: 'Glúteos', startLocal: '2026-12-04T08:00:00', elapsedSec: 900, description: 'x' }, tok);
  check(linked.body.status === 'linked' && linked.body.id === 77 && calls.some((c) => c.startsWith('PUT /api/v3/activities/77')), 'link band activity ' + JSON.stringify(linked.body));
  const pending = await post('strava/log', { sessionId: 's2', title: 'Core', startLocal: '2026-12-04T19:00:00', elapsedSec: 600, description: 'x' }, tok);
  check(pending.body.status === 'pending', 'pending without band');
  const created = await post('strava/log', { sessionId: 's2', title: 'Core', startLocal: '2026-12-04T19:00:00', elapsedSec: 600, description: 'x', force: true }, tok);
  check(created.body.status === 'created' && created.body.id === 99, 'create manual');
  const n = calls.length;
  const again = await post('strava/log', { sessionId: 's2', title: 'Core', startLocal: '2026-12-04T19:00:00', elapsedSec: 600, description: 'x', force: true }, tok);
  check(again.body.status === 'created' && calls.length === n, 'idempotent');
  if (fails) process.exit(1);
  console.log('server checks passed');
})();
