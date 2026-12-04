import { useEffect, useRef, useState, useCallback } from 'react';
import type { AppState, StravaActivity } from './types';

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

async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, { credentials: 'same-origin', ...init, headers: { 'content-type': 'application/json', ...(init?.headers ?? {}) } });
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
  const ready = backend === 'ready';

  const refreshBackend = useCallback(async () => {
    try {
      const h = await api<{ ok: boolean; authed: boolean; strava: StravaStatus }>('/api/health');
      setStrava(h.strava);
      if (!h.authed) {
        setBackend('locked');
        return;
      }
      setBackend('ready');
      const remote = await api<{ state: AppState | null }>('/api/state');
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
      api('/api/state', { method: 'PUT', body: JSON.stringify({ state }) }).catch(() => setSyncError('Não foi possível guardar na nuvem. Os dados estão seguros neste dispositivo.'));
    }, 800);
  }, [state, ready]);

  const update = useCallback((fn: (s: AppState) => AppState) => {
    setState((s) => ({ ...fn(s), updatedAt: new Date().toISOString() }));
  }, []);

  const login = useCallback(
    async (passcode: string) => {
      await api('/api/login', { method: 'POST', body: JSON.stringify({ passcode }) });
      await refreshBackend();
    },
    [refreshBackend],
  );

  const syncStrava = useCallback(async () => {
    if (!ready || !strava.connected) return;
    setSyncing(true);
    setSyncError(null);
    try {
      const res = await api<{ activities: StravaActivity[]; athlete?: { name: string; avatar?: string } }>('/api/strava/activities?days=120');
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
    } catch (e) {
      const status = (e as { status?: number }).status;
      if (status === 409) setStrava((x) => ({ ...x, connected: false }));
      setSyncError('Falhou a sincronização com o Strava. Tenta de novo daqui a pouco.');
    } finally {
      setSyncing(false);
    }
  }, [ready, strava.connected, update]);

  // Auto-sync Strava at most once an hour.
  useEffect(() => {
    if (!ready || !strava.connected) return;
    const last = state.lastStravaSync ? Date.parse(state.lastStravaSync) : 0;
    if (Date.now() - last > 3600e3) syncStrava();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, strava.connected]);

  const disconnectStrava = useCallback(async () => {
    await api('/api/strava/disconnect', { method: 'POST' });
    setStrava((x) => ({ ...x, connected: false, athlete: undefined }));
  }, []);

  return { state, update, backend, login, strava, syncStrava, disconnectStrava, syncing, syncError, setSyncError };
}

export type Peaches = ReturnType<typeof usePeaches>;
