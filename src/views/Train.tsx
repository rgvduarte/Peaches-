import { useState } from 'react';
import type { AppState, Area, Exercise, Workout } from '../lib/types';
import { Glass, Icon, Sheet } from '../components/ui';
import { ExerciseDemo, hasDemo } from '../components/Demo';
import { AREA_HINT, AREA_LABEL } from '../lib/exercises';
import { fmtClock } from '../lib/dates';

const AREAS: Area[] = ['gluteos', 'pernas', 'core', 'superior', 'cardio', 'mobilidade'];

export function Train({
  state,
  update,
  workout,
  areas,
  isCustom,
  setAreas,
  onShuffle,
  onStart,
}: {
  state: AppState;
  update: (fn: (s: AppState) => AppState) => void;
  workout: Workout;
  areas: Area[];
  isCustom: boolean;
  setAreas: (a: Area[] | null) => void;
  onShuffle: () => void;
  onStart: () => void;
}) {
  const [peek, setPeek] = useState<Exercise | null>(null);
  const toggle = (a: Area) => {
    const cur = isCustom ? areas : [];
    const next = cur.includes(a) ? cur.filter((x) => x !== a) : [...cur, a].slice(-3);
    setAreas(next.length ? next : null);
  };

  const blocks: { name: string; items: Workout['steps'] }[] = [];
  for (const s of workout.steps) {
    const name = s.round ?? s.block;
    const last = blocks.at(-1);
    if (last && last.name === name) last.items.push(s);
    else blocks.push({ name, items: [s] });
  }
  const circuitRounds = blocks.filter((b) => b.name.startsWith('Ronda'));
  const display = circuitRounds.length > 1 ? blocks.filter((b) => !b.name.startsWith('Ronda') || b === circuitRounds[0]) : blocks;

  return (
    <div className="stack">
      <div style={{ padding: '0 4px 6px' }}>
        <div className="eyebrow">Treinar</div>
        <h1 className="display">
          Onde queres <em>sentir</em> hoje?
        </h1>
      </div>

      <div className="desk-2">
        <div className="stack">
          <Glass className="card">
            <div className="row between" style={{ marginBottom: 12 }}>
              <span className="eyebrow">Zonas do corpo, até 3</span>
              {isCustom && (
                <button className="link" onClick={() => setAreas(null)}>
                  A Peaches escolhe
                </button>
              )}
            </div>
            <div className="stack" style={{ gap: 8 }}>
              {AREAS.map((a) => {
                const on = isCustom ? areas.includes(a) : false;
                const suggested = !isCustom && areas.includes(a);
                return (
                  <button key={a} className={`option ${on ? 'on' : ''}`} onClick={() => toggle(a)} aria-pressed={on}>
                    <span>
                      <span className="h3">{AREA_LABEL[a]}</span>
                      {suggested && (
                        <span className="tiny" style={{ marginLeft: 8, color: 'var(--peach-deep)', fontWeight: 700, letterSpacing: '.08em', textTransform: 'uppercase' }}>
                          sugerido
                        </span>
                      )}
                      <br />
                      <span className="small muted">{AREA_HINT[a]}</span>
                    </span>
                    <span className="check" />
                  </button>
                );
              })}
            </div>
          </Glass>

          <Glass className="card">
            <div className="eyebrow" style={{ marginBottom: 12 }}>
              Duração
            </div>
            <div className="seg">
              {([10, 15, 20] as const).map((m) => (
                <button key={m} className={state.profile.minutes === m ? 'on' : ''} onClick={() => update((s) => ({ ...s, profile: { ...s.profile, minutes: m } }))}>
                  {m} min
                </button>
              ))}
            </div>
          </Glass>
        </div>

        <Glass className="card">
          <div className="row between">
            <div>
              <div className="eyebrow">Plano</div>
              <h2 className="h2" style={{ marginTop: 4 }}>
                {workout.title}
              </h2>
              <p className="small muted">
                {workout.minutes} min · {workout.format}
              </p>
            </div>
            <button className="btn ghost sm" onClick={onShuffle} aria-label="Gerar outra sugestão">
              <Icon name="shuffle" size={15} />
            </button>
          </div>
          <div className="divider" style={{ margin: '16px 0 6px' }} />
          {display.map((b, bi) => (
            <div key={bi} style={{ marginTop: 12 }}>
              <div className="eyebrow" style={{ color: 'var(--cocoa)' }}>
                {b.name.startsWith('Ronda') && circuitRounds.length > 1 ? `Circuito · repetir ${circuitRounds.length}x` : b.name}
              </div>
              {b.items.map((s, i) => (
                <button className="step-item tap" key={i} onClick={() => setPeek(s.exercise)}>
                  <span>
                    {s.exercise.name}
                    {s.exercise.sides && <span className="muted tiny"> · 2 lados</span>}
                  </span>
                  <span className="muted num" style={{ fontWeight: 500 }}>
                    {fmtClock(s.seconds)}
                    {s.rest > 0 && <span className="tiny"> + {s.rest}s</span>}
                  </span>
                </button>
              ))}
            </div>
          ))}
          <button className="btn primary block" style={{ marginTop: 20 }} onClick={onStart}>
            <Icon name="play" size={16} />
            Começar {workout.minutes} min
          </button>
        </Glass>
      </div>
      <Sheet open={!!peek} onClose={() => setPeek(null)} title={peek?.name}>
        {peek && (
          <>
            {hasDemo(peek.id) && (
              <div className="sheet-demo">
                <ExerciseDemo id={peek.id} />
              </div>
            )}
            <div className="stack" style={{ gap: 6 }}>
              {peek.cues.map((c) => (
                <p key={c} className="small" style={{ color: 'var(--cocoa)' }}>
                  {c}
                </p>
              ))}
            </div>
          </>
        )}
      </Sheet>
    </div>
  );
}
