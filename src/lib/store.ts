import { useEffect, useRef, useState, useCallback } from 'react';
import type { AppState, SessionLog, StravaActivity } from './types';
import { EXERCISES } from './exercises';

function localIso(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
}

const KEY = 'peaches.state.v1';

export function emptyState(): AppState {
  return {
    version: 1,
    profile: {
      name: 'Daniela',
      goals: ['tonificar'],
      focus: [],
      minutes: 15,
      level: 2,
      equipment: ['tapete', 'banda', 'kettlebell', 'passadeira'],
      constraints: [],
      onboarded: false,
    },
    sessions: [],
    body: [],
    sleep: [],
    activity: [],
    heart: [],
    strava: [],
    checkins: [],
    updatedAt: new Date(0).toISOString(),
  };
}

function loadLocal(): AppState {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return emptyState();
    const parsed = JSON.parse(raw) as AppState;
    const profile = { ...emptyState().profile, ...parsed.profile };
    // Older versions offered dumbbells; this home has a kettlebell instead.
    profile.equipment = [...new Set(profile.equipment.map((e) => ((e as string) === 'halteres' ? 'kettlebell' : e)))];
    return { ...emptyState(), ...parsed, profile };
  } catch {
    return emptyState();
  }
}

export type Backend = 'checking' | 'none' | 'locked' | 'ready';

export interface StravaStatus {
  configured: boolean;
  connected: boolean;
  athlete?: { name: string; avatar?: string };
}

/**
 * API location. Same-origin "/api" when served by the Cloudflare Worker; on GitHub Pages it is the
 * Supabase Edge Function, set at build time (VITE_API_BASE) or saved on the device in Ligações.
 */
export function apiBase(): string {
  return (localStorage.getItem('peaches.api') || import.meta.env.VITE_API_BASE || '/api').replace(/\/$/, '');
}
const TOKEN_KEY = 'peaches.token';
export const deviceToken = () => localStorage.getItem(TOKEN_KEY) ?? '';

async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${apiBase()}/${path}`, {
    ...init,
    headers: { 'content-type': 'application/json', 'x-peaches-token': deviceToken(), ...(init?.headers ?? {}) },
  });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw Object.assign(new Error(text || res.statusText), { status: res.status });
  }
  return res.json() as Promise<T>;
}

/**
 * Local-first state. Everything lives in the browser; when the Cloudflare Worker is present
 * the same JSON is mirrored to KV, so phone and laptop see the same data.
 */
export function usePeaches() {
  const [state, setState] = useState<AppState>(loadLocal);
  const [backend, setBackend] = useState<Backend>('checking');
  const [strava, setStrava] = useState<StravaStatus>({ configured: false, connected: false });
  const [syncing, setSyncing] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const pushTimer = useRef<number | undefined>(undefined);
  const stateRef = useRef(state);
  stateRef.current = state;
  const ready = backend === 'ready';

  const refreshBackend = useCallback(async () => {
    try {
      const h = await api<{ ok: boolean; authed: boolean; setup?: boolean; strava: StravaStatus }>('health');
      setStrava(h.strava);
      // Server reachable but no passcode set yet: run locally, never block the app.
      if (h.setup === false || sessionStorage.getItem('peaches.skipLock')) {
        setBackend('none');
        return;
      }
      if (!h.authed) {
        setBackend('locked');
        return;
      }
      setBackend('ready');
      const remote = await api<{ state: AppState | null }>('state');
      if (remote.state) {
        setState((local) => (remote.state!.updatedAt > local.updatedAt ? { ...emptyState(), ...remote.state! } : local));
      }
    } catch (e) {
      const status = (e as { status?: number }).status;
      setBackend(status === 401 ? 'locked' : 'none');
    }
  }, []);

  useEffect(() => {
    refreshBackend();
  }, [refreshBackend]);

  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify(state));
    if (!ready) return;
    window.clearTimeout(pushTimer.current);
    pushTimer.current = window.setTimeout(() => {
      api('state', { method: 'PUT', body: JSON.stringify({ state }) }).catch(() => setSyncError('Não foi possível guardar na nuvem. Os dados estão seguros neste dispositivo.'));
    }, 800);
  }, [state, ready]);

  const update = useCallback((fn: (s: AppState) => AppState) => {
    setState((s) => ({ ...fn(s), updatedAt: new Date().toISOString() }));
  }, []);

  const login = useCallback(
    async (passcode: string) => {
      const r = await api<{ token: string }>('login', { method: 'POST', body: JSON.stringify({ passcode }) });
      localStorage.setItem(TOKEN_KEY, r.token);
      await refreshBackend();
    },
    [refreshBackend],
  );

  /** Send finished sessions to Strava: links the band workout if there is one, else creates an activity. */
  const logSessions = useCallback(
    async (sessions: SessionLog[]) => {
      const todo = sessions.filter((x) => x.actualSec >= 300 && (!x.strava || x.strava.status === 'pending' || x.strava.status === 'error'));
      for (const x of todo.slice(-10)) {
        const end = new Date(x.date);
        const start = new Date(end.getTime() - x.actualSec * 1000);
        const force = Date.now() - end.getTime() > 90 * 60e3;
        const names = (x.exerciseIds ?? []).map((id) => EXERCISES.find((e) => e.id === id)?.name).filter(Boolean);
        const description = [
          `${Math.round(x.actualSec / 60)} min · ${x.title}${x.completed ? '' : ' (interrompido)'}`,
          names.length ? names.join(' · ') : '',
          x.feel ? `Sensação: ${x.feel === 'leve' ? 'leve' : x.feel === 'certo' ? 'na medida' : 'duro'}` : '',
          'Registado pela Peaches',
        ]
          .filter(Boolean)
          .join('\n');
        try {
          const r = await api<{ status: 'linked' | 'created' | 'pending'; id?: number }>('strava/log', {
            method: 'POST',
            body: JSON.stringify({ sessionId: x.id, title: x.title, startLocal: localIso(start), elapsedSec: x.actualSec, description, force }),
          });
          update((s) => ({ ...s, sessions: s.sessions.map((y) => (y.id === x.id ? { ...y, strava: { status: r.status, id: r.id } } : y)) }));
        } catch {
          update((s) => ({ ...s, sessions: s.sessions.map((y) => (y.id === x.id ? { ...y, strava: { status: 'error' } } : y)) }));
        }
      }
    },
    [update],
  );

  const syncStrava = useCallback(async () => {
    if (!ready || !strava.connected) return;
    setSyncing(true);
    setSyncError(null);
    try {
      const res = await api<{ activities: StravaActivity[]; athlete?: { name: string; avatar?: string } }>('strava/activities?days=120');
      update((s) => {
        const map = new Map(s.strava.map((a) => [a.id, a]));
        for (const a of res.activities) map.set(a.id, a);
        return {
          ...s,
          strava: [...map.values()].sort((a, b) => a.start.localeCompare(b.start)),
          stravaAthlete: res.athlete ?? s.stravaAthlete,
          lastStravaSync: new Date().toISOString(),
        };
      });
      await logSessions(stateRef.current.sessions);
    } catch (e) {
      const status = (e as { status?: number }).status;
      if (status === 409) setStrava((x) => ({ ...x, connected: false }));
      setSyncError('Falhou a sincronização com o Strava. Tenta de novo daqui a pouco.');
    } finally {
      setSyncing(false);
    }
  }, [ready, strava.connected, update, logSessions]);

  // Auto-sync Strava at most once an hour.
  useEffect(() => {
    if (!ready || !strava.connected) return;
    const last = state.lastStravaSync ? Date.parse(state.lastStravaSync) : 0;
    if (Date.now() - last > 3600e3) syncStrava();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, strava.connected]);

  // A new session was saved: send it to Strava right away (links the band workout if it already synced).
  const sessionCount = state.sessions.length;
  useEffect(() => {
    if (ready && strava.connected && sessionCount) logSessions(stateRef.current.sessions.slice(-1));
  }, [sessionCount, ready, strava.connected, logSessions]);

  const disconnectStrava = useCallback(async () => {
    await api('strava/disconnect', { method: 'POST' });
    setStrava((x) => ({ ...x, connected: false, athlete: undefined }));
  }, []);

  const connectUrl = `${apiBase()}/strava/connect?token=${encodeURIComponent(deviceToken())}`;
  const skipLock = useCallback(() => {
    sessionStorage.setItem('peaches.skipLock', '1');
    setBackend('none');
  }, []);

  return { state, update, backend, login, skipLock, strava, syncStrava, logSessions, disconnectStrava, connectUrl, refreshBackend, syncing, syncError, setSyncError };
}

export type Peaches = ReturnType<typeof usePeaches>;
