import { useState } from 'react';
import type { AppState, Area } from '../lib/types';
import { Ambient, Glass, Icon, PeachMark } from '../components/ui';
import { GOALS, EQUIP, CONSTRAINTS } from './Connections';
import { AREA_HINT, AREA_LABEL } from '../lib/exercises';

const AREAS: Area[] = ['gluteos', 'pernas', 'core', 'superior', 'cardio', 'mobilidade'];
const LEVELS = [
  { v: 1.5, t: 'A começar', d: 'Pouco ou nenhum treino nos últimos meses' },
  { v: 2.5, t: 'Às vezes', d: 'Treino uma ou duas vezes por semana' },
  { v: 3.5, t: 'Com regularidade', d: 'Três ou mais vezes por semana' },
];

function toggle<T>(arr: T[], x: T): T[] {
  return arr.includes(x) ? arr.filter((y) => y !== x) : [...arr, x];
}

export function Onboarding({ state, update }: { state: AppState; update: (fn: (s: AppState) => AppState) => void }) {
  const [step, setStep] = useState(0);
  const [p, setP] = useState(state.profile);
  const total = 5;

  const finish = () => update((s) => ({ ...s, profile: { ...p, onboarded: true } }));
  const next = () => (step < total - 1 ? setStep(step + 1) : finish());

  return (
    <>
      <Ambient />
      <main className="shell" style={{ paddingBottom: 40, minHeight: '100dvh', display: 'flex', flexDirection: 'column' }}>
        <header className="topbar">
          <div className="wordmark">
            <PeachMark />
            Peaches
          </div>
          {step > 0 && <span className="eyebrow">{step} / {total - 1}</span>}
        </header>

        <div key={step} className="fade-in stack" style={{ flex: 1 }}>
          {step === 0 && (
            <>
              <h1 className="display" style={{ fontSize: 58, marginTop: '8vh' }}>
                Olá, <em>{p.name}.</em>
              </h1>
              <p style={{ fontSize: 17, maxWidth: 420, color: 'var(--cocoa)', marginTop: 10 }}>
                Treinos de 10 a 20 minutos, feitos para ti todos os dias. A Peaches junta o Strava, a Helio Strap e a balança, e ajusta o treino ao teu sono, à tua energia e ao que queres trabalhar.
              </p>
              <label className="field" style={{ marginTop: 20, maxWidth: 360 }}>
                <span className="eyebrow">Como te chamamos?</span>
                <input className="input" value={p.name} onChange={(e) => setP({ ...p, name: e.target.value })} />
              </label>
            </>
          )}

          {step === 1 && (
            <>
              <h1 className="display">
                O que queres <em>sentir</em> daqui a três meses?
              </h1>
              <p className="muted">Escolhe até três.</p>
              <div className="stack" style={{ gap: 8 }}>
                {GOALS.map((g) => (
                  <button
                    key={g.id}
                    className={`option glass ${p.goals.includes(g.id) ? 'on' : ''}`}
                    onClick={() => setP({ ...p, goals: toggle(p.goals, g.id).slice(-3) })}
                  >
                    <span className="h3">{g.label}</span>
                    <span className="check" />
                  </button>
                ))}
              </div>
            </>
          )}

          {step === 2 && (
            <>
              <h1 className="display">
                Zonas <em>preferidas.</em>
              </h1>
              <p className="muted">A Peaches dá-lhes mais atenção. Se não escolheres, equilibra por ti.</p>
              <div className="stack" style={{ gap: 8 }}>
                {AREAS.map((a) => (
                  <button key={a} className={`option glass ${p.focus.includes(a) ? 'on' : ''}`} onClick={() => setP({ ...p, focus: toggle(p.focus, a) })}>
                    <span>
                      <span className="h3">{AREA_LABEL[a]}</span>
                      <br />
                      <span className="small muted">{AREA_HINT[a]}</span>
                    </span>
                    <span className="check" />
                  </button>
                ))}
              </div>
            </>
          )}

          {step === 3 && (
            <>
              <h1 className="display">
                Quanto tempo <em>por dia?</em>
              </h1>
              <div className="seg" style={{ marginTop: 8 }}>
                {([10, 15, 20] as const).map((m) => (
                  <button key={m} className={p.minutes === m ? 'on' : ''} onClick={() => setP({ ...p, minutes: m })}>
                    {m} min
                  </button>
                ))}
              </div>
              <div className="eyebrow" style={{ marginTop: 22 }}>
                Ponto de partida
              </div>
              <div className="stack" style={{ gap: 8 }}>
                {LEVELS.map((l) => (
                  <button key={l.v} className={`option glass ${Math.abs(p.level - l.v) < 0.3 ? 'on' : ''}`} onClick={() => setP({ ...p, level: l.v })}>
                    <span>
                      <span className="h3">{l.t}</span>
                      <br />
                      <span className="small muted">{l.d}</span>
                    </span>
                    <span className="check" />
                  </button>
                ))}
              </div>
            </>
          )}

          {step === 4 && (
            <>
              <h1 className="display">
                O que tens <em>em casa?</em>
              </h1>
              <div className="row wrap" style={{ gap: 8 }}>
                {EQUIP.map((g) => (
                  <button key={g.id} className={`chip ${p.equipment.includes(g.id) ? 'on' : ''}`} onClick={() => setP({ ...p, equipment: toggle(p.equipment, g.id) })}>
                    {g.label}
                  </button>
                ))}
              </div>
              <div className="eyebrow" style={{ marginTop: 22 }}>
                Algo a ter cuidado?
              </div>
              <div className="row wrap" style={{ gap: 8 }}>
                {CONSTRAINTS.map((g) => (
                  <button key={g.id} className={`chip ${p.constraints.includes(g.id) ? 'on' : ''}`} onClick={() => setP({ ...p, constraints: toggle(p.constraints, g.id) })}>
                    {g.label}
                  </button>
                ))}
              </div>
              <Glass className="card tight" style={{ marginTop: 18 }}>
                <p className="small muted">
                  Se estás grávida, no pós-parto ou com alguma lesão, confirma com o teu médico ou fisioterapeuta antes de começar.
                </p>
              </Glass>
            </>
          )}
        </div>

        <div className="row" style={{ marginTop: 28 }}>
          {step > 0 && (
            <button className="btn ghost" onClick={() => setStep(step - 1)}>
              Voltar
            </button>
          )}
          <button className="btn primary" style={{ flex: 1 }} onClick={next} disabled={step === 1 && p.goals.length === 0}>
            {step === total - 1 ? 'Começar' : 'Continuar'}
            <Icon name="arrow" size={16} />
          </button>
        </div>
      </main>
    </>
  );
}
