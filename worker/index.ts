/**
 * Peaches backend: a single Cloudflare Worker.
 * - Serves the built app from ./dist (static assets binding).
 * - Keeps the Strava client secret server-side and handles OAuth + token refresh.
 * - Mirrors the app state to KV so every device sees the same data.
 *
 * Secrets (wrangler secret put): STRAVA_CLIENT_ID, STRAVA_CLIENT_SECRET, APP_PASSCODE, SESSION_SECRET
 */

interface Env {
  ASSETS: Fetcher;
  KV: KVNamespace;
  STRAVA_CLIENT_ID?: string;
  STRAVA_CLIENT_SECRET?: string;
  APP_PASSCODE?: string;
  SESSION_SECRET?: string;
}

interface Tokens {
  access_token: string;
  refresh_token: string;
  expires_at: number;
  athlete?: { firstname?: string; lastname?: string; profile_medium?: string };
}

const COOKIE = 'peaches_session';
const SESSION_DAYS = 180;

const json = (data: unknown, status = 200, headers: HeadersInit = {}) =>
  new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', ...headers } });

async function hmac(secret: string, msg: string): Promise<string> {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(msg));
  return btoa(String.fromCharCode(...new Uint8Array(sig))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

function getCookie(req: Request, name: string): string | null {
  const c = req.headers.get('cookie') ?? '';
  for (const part of c.split(/;\s*/)) {
    const [k, ...v] = part.split('=');
    if (k === name) return v.join('=');
  }
  return null;
}

async function isAuthed(req: Request, env: Env): Promise<boolean> {
  if (!env.APP_PASSCODE) return true; // no passcode configured: open (single private URL)
  const secret = env.SESSION_SECRET ?? env.APP_PASSCODE;
  const raw = getCookie(req, COOKIE);
  if (!raw) return false;
  const [exp, sig] = raw.split('.');
  if (!exp || !sig || Number(exp) < Date.now() / 1000) return false;
  return timingSafeEqual(sig, await hmac(secret, `peaches:${exp}`));
}

async function sessionCookie(env: Env): Promise<string> {
  const exp = Math.floor(Date.now() / 1000) + SESSION_DAYS * 86400;
  const secret = env.SESSION_SECRET ?? env.APP_PASSCODE ?? '';
  const sig = await hmac(secret, `peaches:${exp}`);
  return `${COOKIE}=${exp}.${sig}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${SESSION_DAYS * 86400}`;
}

async function getTokens(env: Env): Promise<Tokens | null> {
  const t = await env.KV.get<Tokens>('strava:tokens', 'json');
  if (!t) return null;
  if (t.expires_at - 120 > Date.now() / 1000) return t;
  const res = await fetch('https://www.strava.com/oauth/token', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      client_id: env.STRAVA_CLIENT_ID,
      client_secret: env.STRAVA_CLIENT_SECRET,
      grant_type: 'refresh_token',
      refresh_token: t.refresh_token,
    }),
  });
  if (!res.ok) return null;
  const fresh = (await res.json()) as Tokens;
  const merged = { ...t, ...fresh };
  await env.KV.put('strava:tokens', JSON.stringify(merged));
  return merged;
}

interface StravaRaw {
  id: number;
  name: string;
  sport_type?: string;
  type: string;
  start_date_local: string;
  moving_time: number;
  distance: number;
  average_heartrate?: number;
  max_heartrate?: number;
  suffer_score?: number;
  total_elevation_gain?: number;
}

const SPORT_PT: Record<string, string> = {
  Run: 'Corrida',
  TrailRun: 'Trail',
  Walk: 'Caminhada',
  Hike: 'Caminhada',
  Ride: 'Bicicleta',
  VirtualRide: 'Bicicleta indoor',
  Swim: 'Natação',
  WeightTraining: 'Força',
  Workout: 'Treino',
  Yoga: 'Yoga',
  Pilates: 'Pilates',
  HighIntensityIntervalTraining: 'HIIT',
  Elliptical: 'Elíptica',
  StairStepper: 'Escadas',
  Rowing: 'Remo',
};

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const url = new URL(req.url);
    const path = url.pathname;
    if (!path.startsWith('/api/')) return env.ASSETS.fetch(req);

    const stravaConfigured = Boolean(env.STRAVA_CLIENT_ID && env.STRAVA_CLIENT_SECRET);

    if (path === '/api/health') {
      const authed = await isAuthed(req, env);
      const tokens = authed && stravaConfigured ? await env.KV.get<Tokens>('strava:tokens', 'json') : null;
      return json({
        ok: true,
        authed,
        strava: {
          configured: stravaConfigured,
          connected: Boolean(tokens),
          athlete: tokens?.athlete
            ? { name: [tokens.athlete.firstname, tokens.athlete.lastname].filter(Boolean).join(' '), avatar: tokens.athlete.profile_medium }
            : undefined,
        },
      });
    }

    if (path === '/api/login' && req.method === 'POST') {
      const body = (await req.json().catch(() => ({}))) as { passcode?: string };
      // Brute-force brake: after a wrong code, that IP waits one minute (KV minimum TTL).
      const ip = req.headers.get('cf-connecting-ip') ?? 'x';
      const lockKey = `login:${ip}`;
      if (await env.KV.get(lockKey)) return json({ error: 'Espera um minuto e tenta de novo.' }, 429);
      await env.KV.put(lockKey, '1', { expirationTtl: 60 });
      if (!env.APP_PASSCODE || !body.passcode || !timingSafeEqual(body.passcode, env.APP_PASSCODE)) {
        return json({ error: 'Código errado.' }, 401);
      }
      await env.KV.delete(lockKey);
      return json({ ok: true }, 200, { 'set-cookie': await sessionCookie(env) });
    }

    // Strava OAuth callback must work as a top-level navigation; it is protected by the state nonce.
    if (path === '/api/strava/callback') {
      const code = url.searchParams.get('code');
      const state = url.searchParams.get('state');
      const expected = getCookie(req, 'peaches_oauth');
      if (!code || !state || !expected || state !== expected) return Response.redirect(`${url.origin}/?strava=erro`, 302);
      const res = await fetch('https://www.strava.com/oauth/token', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ client_id: env.STRAVA_CLIENT_ID, client_secret: env.STRAVA_CLIENT_SECRET, code, grant_type: 'authorization_code' }),
      });
      if (!res.ok) return Response.redirect(`${url.origin}/?strava=erro`, 302);
      const tokens = (await res.json()) as Tokens;
      await env.KV.put('strava:tokens', JSON.stringify(tokens));
      return new Response(null, {
        status: 302,
        headers: { location: `${url.origin}/?strava=ligado`, 'set-cookie': 'peaches_oauth=; Path=/; Max-Age=0; Secure; HttpOnly; SameSite=Lax' },
      });
    }

    if (!(await isAuthed(req, env))) return json({ error: 'unauthorized' }, 401);

    if (path === '/api/state') {
      if (req.method === 'GET') return json({ state: await env.KV.get('state', 'json') });
      if (req.method === 'PUT') {
        const body = (await req.json()) as { state?: { updatedAt?: string } };
        if (!body.state?.updatedAt) return json({ error: 'bad state' }, 400);
        const raw = JSON.stringify(body.state);
        if (raw.length > 20 * 1024 * 1024) return json({ error: 'too large' }, 413);
        await env.KV.put('state', raw);
        return json({ ok: true });
      }
    }

    if (path === '/api/strava/connect') {
      if (!stravaConfigured) return json({ error: 'Strava não configurado no servidor.' }, 500);
      const nonce = crypto.randomUUID();
      const auth = new URL('https://www.strava.com/oauth/authorize');
      auth.searchParams.set('client_id', env.STRAVA_CLIENT_ID!);
      auth.searchParams.set('redirect_uri', `${url.origin}/api/strava/callback`);
      auth.searchParams.set('response_type', 'code');
      auth.searchParams.set('approval_prompt', 'auto');
      auth.searchParams.set('scope', 'read,activity:read_all');
      auth.searchParams.set('state', nonce);
      return new Response(null, {
        status: 302,
        headers: { location: auth.toString(), 'set-cookie': `peaches_oauth=${nonce}; Path=/; Max-Age=600; Secure; HttpOnly; SameSite=Lax` },
      });
    }

    if (path === '/api/strava/disconnect' && req.method === 'POST') {
      const t = await getTokens(env);
      if (t) {
        await fetch('https://www.strava.com/oauth/deauthorize', { method: 'POST', headers: { authorization: `Bearer ${t.access_token}` } }).catch(() => {});
      }
      await env.KV.delete('strava:tokens');
      return json({ ok: true });
    }

    if (path === '/api/strava/activities') {
      const t = await getTokens(env);
      if (!t) return json({ error: 'not connected' }, 409);
      const days = Math.min(365, Number(url.searchParams.get('days') ?? 90));
      const after = Math.floor(Date.now() / 1000) - days * 86400;
      const all: StravaRaw[] = [];
      for (let page = 1; page <= 5; page++) {
        const r = await fetch(`https://www.strava.com/api/v3/athlete/activities?after=${after}&per_page=100&page=${page}`, {
          headers: { authorization: `Bearer ${t.access_token}` },
        });
        if (r.status === 401) return json({ error: 'not connected' }, 409);
        if (!r.ok) return json({ error: `strava ${r.status}` }, 502);
        const batch = (await r.json()) as StravaRaw[];
        all.push(...batch);
        if (batch.length < 100) break;
      }
      const activities = all.map((a) => {
        const sport = a.sport_type ?? a.type;
        return {
          id: a.id,
          name: a.name,
          sport: SPORT_PT[sport] ?? sport,
          start: a.start_date_local.replace('Z', ''),
          movingSec: a.moving_time,
          distanceM: a.distance,
          avgHr: a.average_heartrate,
          maxHr: a.max_heartrate,
          sufferScore: a.suffer_score,
          elevationM: a.total_elevation_gain,
        };
      });
      const athlete = t.athlete
        ? { name: [t.athlete.firstname, t.athlete.lastname].filter(Boolean).join(' '), avatar: t.athlete.profile_medium }
        : undefined;
      return json({ activities, athlete });
    }

    return json({ error: 'not found' }, 404);
  },
};
