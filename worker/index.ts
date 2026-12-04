/**
 * Cloudflare Worker adapter: serves the built app from ./dist and the API under /api/.
 * Secrets: STRAVA_CLIENT_ID, STRAVA_CLIENT_SECRET, APP_PASSCODE, SESSION_SECRET (APP_URL defaults to this origin).
 */
import { createHandler, type Config, type Store } from '../server/handler';

interface Env extends Config {
  ASSETS: Fetcher;
  KV: KVNamespace;
}

function kvStore(kv: KVNamespace): Store {
  return {
    get: (k) => kv.get(k, 'json'),
    put: (k, v, ttl) => kv.put(k, JSON.stringify(v), ttl ? { expirationTtl: Math.max(60, ttl) } : undefined),
    del: (k) => kv.delete(k),
  };
}

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const url = new URL(req.url);
    if (!url.pathname.startsWith('/api/')) return env.ASSETS.fetch(req);
    const handle = createHandler({ ...env, APP_URL: env.APP_URL ?? `${url.origin}/` }, kvStore(env.KV));
    return handle(req, url.pathname.slice('/api/'.length));
  },
};
