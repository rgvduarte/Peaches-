import { useEffect, useMemo, useState } from 'react';
import { usePeaches } from './lib/store';
import { Ambient, Icon, PeachMark } from './components/ui';
import { autoAreas, generateWorkout, adaptLevel } from './lib/generator';
import { readiness, todayCheckIn } from './lib/insights';
import { today } from './lib/dates';
import type { Area, Feel, Workout } from './lib/types';
import { Today } from './views/Today';
import { Train } from './views/Train';
import { Progress } from './views/Progress';
import { Body } from './views/Body';
import { Connections } from './views/Connections';
import { Onboarding } from './views/Onboarding';
import { Player } from './views/Player';
import { Lock } from './views/Lock';
import { DemoGallery } from './views/DemoGallery';

export type Tab = 'hoje' | 'treinar' | 'progresso' | 'corpo' | 'ligacoes';

const TABS: { id: Tab; label: string }[] = [
  { id: 'hoje', label: 'Hoje' },
  { id: 'treinar', label: 'Treinar' },
  { id: 'progresso', label: 'Progresso' },
  { id: 'corpo', label: 'Corpo' },
  { id: 'ligacoes', label: 'Ligações' },
];

export default function App() {
  const pz = usePeaches();
  const { state, update, backend } = pz;
  const [tab, setTab] = useState<Tab>('hoje');
  const [salt, setSalt] = useState(0);
  const [playing, setPlaying] = useState<Workout | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    const q = new URLSearchParams(location.search);
    const s = q.get('strava');
    if (s) {
      setToast(
        s === 'ligado'
          ? 'Strava ligado. Os treinos passam a ficar registados lá.'
          : s === 'semescrita'
            ? 'Strava ligado só para leitura. Liga de novo e deixa marcada a opção de carregar atividades.'
            : 'Não foi possível ligar o Strava.',
      );
      setTab('ligacoes');
      history.replaceState(null, '', location.pathname);
    }
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    if (pz.syncError) setToast(pz.syncError);
  }, [pz.syncError]);

  const rd = useMemo(() => readiness(state), [state]);
  const plan = useMemo(() => {
    const t = today();
    if (state.todayFocus?.date === t && state.todayFocus.areas.length) {
      return { areas: state.todayFocus.areas, reason: 'Escolhido por ti para hoje.' };
    }
    return autoAreas(state.profile, state.sessions, state.strava, rd?.score ?? null, new Date(), todayCheckIn(state)?.sore ?? false);
  }, [state.todayFocus, state.profile, state.sessions, state.strava, state.checkins, rd]);

  const workout = useMemo(
    () => generateWorkout({ profile: state.profile, areas: plan.areas, readiness: rd?.score ?? null, date: today(), salt, recent: state.sessions }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [state.profile, plan.areas, rd?.score, salt, state.sessions.length],
  );

  const setTodayAreas = (areas: Area[] | null) => {
    update((s) => ({ ...s, todayFocus: areas ? { date: today(), areas } : undefined }));
    setSalt(0);
  };

  const finish = (w: Workout, feel: Feel, actualSec: number, completed: boolean) => {
    update((s) => ({
      ...s,
      profile: completed ? { ...s.profile, level: adaptLevel(s.profile.level, feel) } : s.profile,
      sessions: [
        ...s.sessions,
        {
          id: crypto.randomUUID(),
          date: new Date().toISOString(),
          plannedMin: w.minutes,
          actualSec,
          focus: w.areas,
          title: w.title,
          moves: new Set(w.steps.map((x) => x.exercise.id)).size,
          exerciseIds: [...new Set(w.steps.filter((x) => x.block !== 'Aquecimento' && x.block !== 'Retorno à calma').map((x) => x.exercise.id))],
          feel: completed ? feel : undefined,
          completed,
        },
      ],
    }));
    setPlaying(null);
    setTab('hoje');
    setToast(completed ? 'Treino guardado.' : 'Guardámos o que fizeste.');
  };

  if (location.hash === '#demos') return <DemoGallery />;
  if (backend === 'locked') return <Lock onLogin={pz.login} onSkip={pz.skipLock} />;
  if (!state.profile.onboarded) return <Onboarding state={state} update={update} />;

  return (
    <>
      <Ambient />
      <main className="shell">
        <header className="topbar">
          <div className="wordmark">
            <PeachMark />
            Peaches
          </div>
          {backend === 'ready' && pz.strava.connected && (
            <button className="btn ghost sm" onClick={pz.syncStrava} disabled={pz.syncing} aria-label="Sincronizar Strava">
              <Icon name="sync" size={15} />
              {pz.syncing ? 'A sincronizar' : 'Sincronizar'}
            </button>
          )}
        </header>

        <div key={tab} className="fade-in">
          {tab === 'hoje' && (
            <Today
              state={state}
              workout={workout}
              reason={plan.reason}
              readiness={rd}
              onStart={() => setPlaying(workout)}
              onShuffle={() => setSalt((x) => x + 1)}
              onAdjust={() => setTab('treinar')}
              onCheckIn={(energy, sore) =>
                update((s) => ({ ...s, checkins: [...s.checkins.filter((c) => c.date !== today()), { date: today(), energy, sore }].slice(-120) }))
              }
              go={setTab}
            />
          )}
          {tab === 'treinar' && (
            <Train
              state={state}
              update={update}
              workout={workout}
              areas={plan.areas}
              isCustom={state.todayFocus?.date === today()}
              setAreas={setTodayAreas}
              onShuffle={() => setSalt((x) => x + 1)}
              onStart={() => setPlaying(workout)}
            />
          )}
          {tab === 'progresso' && <Progress state={state} />}
          {tab === 'corpo' && <Body state={state} update={update} go={setTab} />}
          {tab === 'ligacoes' && <Connections pz={pz} />}
        </div>
      </main>

      <nav className="tabbar glass" aria-label="Navegação">
        {TABS.map((t) => (
          <button key={t.id} className={tab === t.id ? 'on' : ''} onClick={() => setTab(t.id)} aria-current={tab === t.id ? 'page' : undefined}>
            <Icon name={t.id} />
            {t.label}
          </button>
        ))}
      </nav>

      {playing && <Player workout={playing} onClose={() => setPlaying(null)} onFinish={(f, sec, done) => finish(playing, f, sec, done)} />}
      {toast && (
        <div className="toast glass dark" role="status">
          {toast}
        </div>
      )}
    </>
  );
}
