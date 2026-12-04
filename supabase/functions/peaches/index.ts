/**
 * Supabase Edge Function adapter for the Peaches API.
 * URL: https://<project>.supabase.co/functions/v1/peaches/<route>
 * Deploy with verify_jwt = false: the handler does its own auth (device token from the passcode).
 * handler.ts is a copy of server/handler.ts (npm run sync:fn).
 */
import { createHandler, type Store } from './handler.ts';

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const rest = `${SUPABASE_URL}/rest/v1/peaches_kv`;
const headers = { apikey: SERVICE_KEY, authorization: `Bearer ${SERVICE_KEY}`, 'content-type': 'application/json' };

const store: Store = {
  async get(key) {
    const r = await fetch(`${rest}?key=eq.${encodeURIComponent(key)}&select=value,expires_at`, { headers });
    if (!r.ok) throw new Error(`kv get ${r.status}`);
    const rows = (await r.json()) as { value: unknown; expires_at: string | null }[];
    const row = rows[0];
    if (!row || (row.expires_at && Date.parse(row.expires_at) < Date.now())) return null;
    return row.value as never;
  },
  async put(key, value, ttl) {
    const r = await fetch(rest, {
      method: 'POST',
      headers: { ...headers, prefer: 'resolution=merge-duplicates' },
      body: JSON.stringify({ key, value, expires_at: ttl ? new Date(Date.now() + ttl * 1000).toISOString() : null }),
    });
    if (!r.ok) throw new Error(`kv put ${r.status}`);
  },
  async del(key) {
    await fetch(`${rest}?key=eq.${encodeURIComponent(key)}`, { method: 'DELETE', headers });
  },
};

const handle = createHandler(
  {
    STRAVA_CLIENT_ID: Deno.env.get('STRAVA_CLIENT_ID'),
    STRAVA_CLIENT_SECRET: Deno.env.get('STRAVA_CLIENT_SECRET'),
    APP_PASSCODE: Deno.env.get('APP_PASSCODE'),
    SESSION_SECRET: Deno.env.get('SESSION_SECRET'),
    APP_URL: Deno.env.get('APP_URL') ?? 'https://rgvduarte.github.io/Peaches-/',
  },
  store,
);

Deno.serve((req) => {
  const path = new URL(req.url).pathname.replace(/^.*?\/peaches\/?/, '');
  return handle(req, path);
});
