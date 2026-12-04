/**
 * Peaches API, platform-agnostic. Runs as a Supabase Edge Function (Deno) or a Cloudflare Worker.
 * Uses only standard Request/Response/fetch/crypto.subtle.
 *
 * Config (secrets):
 *   STRAVA_CLIENT_ID, STRAVA_CLIENT_SECRET  from strava.com/settings/api (free, no subscription needed)
 *   APP_PASSCODE                            code Daniela types once per device
 *   SESSION_SECRET                          long random string, signs device tokens
 *   APP_URL                                 where the app lives, e.g. https://rgvduarte.github.io/Peaches-/
 */

export interface Store {
  get<T>(key: string): Promise<T | null>;
  put(key: string, value: unknown, ttlSec?: number): Promise<void>;
  del(key: string): Promise<void>;
}

export interface Config {
  STRAVA_CLIENT_ID?: string;
  STRAVA_CLIENT_SECRET?: string;
  APP_PASSCODE?: string;
  SESSION_SECRET?: string;
  APP_URL?: string;
}

interface Tokens {
  access_token: string;
  refresh_token: string;
  expires_at: number;
  athlete?: { firstname?: string; lastname?: string; profile_medium?: string };
}

interface StravaRaw {
  id: number;
  name: string;
  sport_type?: string;
  type: string;
  start_date_local: string;
  moving_time: number;
  elapsed_time: number;
  distance: number;
  average_heartrate?: number;
  max_heartrate?: number;
  suffer_score?: number;
  total_elevation_gain?: number;
}

export interface LogRequest {
  sessionId: string;
  title: string;
  startLocal: string; // "2026-12-04T08:00:00" device local time
  elapsedSec: number;
  description: string;
  force?: boolean; // create a manual activity now if no band workout is found
}

const TOKEN_DAYS = 365;
const MATCH_WINDOW_MIN = 25;

const SPORT_PT: Record<string, string> = {
  Run: 'Corrida',
  TrailRun: 'Trail',
  Walk: 'Caminhada',
  Hike: 'Caminhada',
  Ride: 'Bicicleta',
  VirtualRide: 'Bicicleta indoor',
  VirtualRun: 'Passadeira',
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

async function hmac(secret: string, msg: string): Promise<string> {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(msg));
  return btoa(String.fromCharCode(...new Uint8Array(sig))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

const secretOf = (c: Config) => c.SESSION_SECRET ?? c.APP_PASSCODE ?? '';

async function makeToken(c: Config): Promise<string> {
  const exp = Math.floor(Date.now() / 1000) + TOKEN_DAYS * 86400;
  return `${exp}.${await hmac(secretOf(c), `peaches:${exp}`)}`;
}

async function validToken(c: Config, token: string | null): Promise<boolean> {
  // No passcode configured: refuse everything (fail closed), never run open.
  if (!c.APP_PASSCODE || !token) return false;
  const [exp, sig] = token.split('.');
  if (!exp || !sig || Number(exp) < Date.now() / 1000) return false;
  return safeEqual(sig, await hmac(secretOf(c), `peaches:${exp}`));
}

const athleteOf = (t: Tokens) =>
  t.athlete ? { name: [t.athlete.firstname, t.athlete.lastname].filter(Boolean).join(' '), avatar: t.athlete.profile_medium } : undefined;

export function createHandler(cfg: Config, store: Store) {
  const appUrl = (cfg.APP_URL ?? '/').replace(/\/?$/, '/');
  const stravaConfigured = Boolean(cfg.STRAVA_CLIENT_ID && cfg.STRAVA_CLIENT_SECRET);

  const cors = (req: Request): Record<string, string> => ({
    'access-control-allow-origin': req.headers.get('origin') ?? '*',
    'access-control-allow-headers': 'content-type, x-peaches-token, authorization, apikey',
    'access-control-allow-methods': 'GET, POST, PUT, OPTIONS',
    'access-control-max-age': '86400',
    vary: 'origin',
  });

  async function tokens(): Promise<Tokens | null> {
    const t = await store.get<Tokens>('strava:tokens');
    if (!t) return null;
    if (t.expires_at - 120 > Date.now() / 1000) return t;
    const res = await fetch('https://www.strava.com/oauth/token', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ client_id: cfg.STRAVA_CLIENT_ID, client_secret: cfg.STRAVA_CLIENT_SECRET, grant_type: 'refresh_token', refresh_token: t.refresh_token }),
    });
    if (!res.ok) return null;
    const merged = { ...t, ...((await res.json()) as Tokens) };
    await store.put('strava:tokens', merged);
    return merged;
  }

  async function strava(path: string, t: Tokens, init: RequestInit = {}) {
    return fetch(`https://www.strava.com/api/v3${path}`, { ...init, headers: { authorization: `Bearer ${t.access_token}`, ...(init.headers ?? {}) } });
  }

  return async function handle(req: Request, path: string): Promise<Response> {
    const h = cors(req);
    const json = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status, headers: { ...h, 'content-type': 'application/json', 'cache-control': 'no-store' } });
    const redirect = (to: string) => new Response(null, { status: 302, headers: { location: to } });
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: h });

    const url = new URL(req.url);
    const token = req.headers.get('x-peaches-token') ?? url.searchParams.get('token');
    const authed = await validToken(cfg, token);

    if (path === 'health') {
      const t = authed && stravaConfigured ? await store.get<Tokens>('strava:tokens') : null;
      return json({ ok: true, authed, setup: Boolean(cfg.APP_PASSCODE), strava: { configured: stravaConfigured, connected: Boolean(t), athlete: t ? athleteOf(t) : undefined } });
    }

    if (path === 'login' && req.method === 'POST') {
      const body = (await req.json().catch(() => ({}))) as { passcode?: string };
      const ip = req.headers.get('cf-connecting-ip') ?? req.headers.get('x-forwarded-for')?.split(',')[0] ?? 'x';
      if (await store.get(`lock:${ip}`)) return json({ error: 'Espera um minuto e tenta de novo.' }, 429);
      if (!cfg.APP_PASSCODE || !body.passcode || !safeEqual(body.passcode, cfg.APP_PASSCODE)) {
        await store.put(`lock:${ip}`, 1, 60);
        return json({ error: 'Código errado.' }, 401);
      }
      return json({ token: await makeToken(cfg) });
    }

    if (path === 'strava/callback') {
      const code = url.searchParams.get('code');
      const state = url.searchParams.get('state');
      const nonce = state ? await store.get<number>(`oauth:${state}`) : null;
      if (!code || !state || !nonce) return redirect(`${appUrl}?strava=erro`);
      await store.del(`oauth:${state}`);
      const res = await fetch('https://www.strava.com/oauth/token', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ client_id: cfg.STRAVA_CLIENT_ID, client_secret: cfg.STRAVA_CLIENT_SECRET, code, grant_type: 'authorization_code' }),
      });
      if (!res.ok) return redirect(`${appUrl}?strava=erro`);
      await store.put('strava:tokens', await res.json());
      const scope = url.searchParams.get('scope') ?? '';
      return redirect(`${appUrl}?strava=${scope.includes('activity:write') ? 'ligado' : 'semescrita'}`);
    }

    if (!authed) return json({ error: 'unauthorized' }, 401);

    if (path === 'state') {
      if (req.method === 'GET') return json({ state: await store.get('state') });
      if (req.method === 'PUT') {
        const body = (await req.json()) as { state?: { updatedAt?: string } };
        if (!body.state?.updatedAt) return json({ error: 'bad state' }, 400);
        await store.put('state', body.state);
        return json({ ok: true });
      }
    }

    if (path === 'strava/connect') {
      if (!stravaConfigured) return json({ error: 'Strava não configurado.' }, 500);
      const state = crypto.randomUUID();
      await store.put(`oauth:${state}`, 1, 600);
      const self = `${url.origin}${url.pathname.replace(/strava\/connect$/, 'strava/callback')}`;
      const auth = new URL('https://www.strava.com/oauth/authorize');
      auth.searchParams.set('client_id', cfg.STRAVA_CLIENT_ID!);
      auth.searchParams.set('redirect_uri', self);
      auth.searchParams.set('response_type', 'code');
      auth.searchParams.set('approval_prompt', 'auto');
      auth.searchParams.set('scope', 'read,activity:read_all,activity:write');
      auth.searchParams.set('state', state);
      return redirect(auth.toString());
    }

    if (path === 'strava/disconnect' && req.method === 'POST') {
      const t = await tokens();
      if (t) await fetch('https://www.strava.com/oauth/deauthorize', { method: 'POST', headers: { authorization: `Bearer ${t.access_token}` } }).catch(() => {});
      await store.del('strava:tokens');
      return json({ ok: true });
    }

    if (path === 'strava/activities') {
      const t = await tokens();
      if (!t) return json({ error: 'not connected' }, 409);
      const days = Math.min(365, Number(url.searchParams.get('days') ?? 90));
      const after = Math.floor(Date.now() / 1000) - days * 86400;
      const all: StravaRaw[] = [];
      for (let page = 1; page <= 5; page++) {
        const r = await strava(`/athlete/activities?after=${after}&per_page=100&page=${page}`, t);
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
      return json({ activities, athlete: athleteOf(t) });
    }

    /**
     * Record a Peaches session in Strava.
     * 1. If the band recorded the workout (Zepp syncs it to Strava), rename that activity and add the
     *    exercise list, so heart rate and the Peaches plan live in one place.
     * 2. Otherwise, once the band has had time to sync (or force=true), create a manual activity.
     */
    if (path === 'strava/log' && req.method === 'POST') {
      const t = await tokens();
      if (!t) return json({ error: 'not connected' }, 409);
      const body = (await req.json()) as LogRequest;
      const done = await store.get<{ status: string; id: number }>(`log:${body.sessionId}`);
      if (done) return json(done);
      // Compare local wall-clock times as if they were UTC: both sides are "local" strings.
      const startMs = Date.parse(`${body.startLocal}Z`);
      const after = Math.floor(startMs / 1000) - 18 * 3600; // covers any timezone offset
      const r = await strava(`/athlete/activities?after=${after}&per_page=50`, t);
      if (!r.ok) return json({ error: `strava ${r.status}` }, 502);
      const list = (await r.json()) as StravaRaw[];
      const match = list.find((a) => Math.abs(Date.parse(a.start_date_local) - startMs) < MATCH_WINDOW_MIN * 60e3);
      if (match) {
        const u = await strava(`/activities/${match.id}`, t, {
          method: 'PUT',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ name: `Peaches · ${body.title}`, description: body.description }),
        });
        if (!u.ok) return json({ error: `strava ${u.status}`, hint: u.status === 401 ? 'scope' : undefined }, 502);
        const out = { status: 'linked', id: match.id };
        await store.put(`log:${body.sessionId}`, out, 90 * 86400);
        return json(out);
      }
      if (!body.force) return json({ status: 'pending' });
      const form = new URLSearchParams({
        name: `Peaches · ${body.title}`,
        sport_type: 'WeightTraining',
        start_date_local: body.startLocal,
        elapsed_time: String(Math.max(60, Math.round(body.elapsedSec))),
        description: body.description,
      });
      const c = await strava('/activities', t, { method: 'POST', body: form });
      if (!c.ok) return json({ error: `strava ${c.status}`, hint: c.status === 401 ? 'scope' : undefined }, 502);
      const created = (await c.json()) as { id: number };
      const out = { status: 'created', id: created.id };
      await store.put(`log:${body.sessionId}`, out, 90 * 86400);
      return json(out);
    }

    return json({ error: 'not found' }, 404);
  };
}
