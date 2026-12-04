import { useState } from 'react';
import type { AppState, Energy, Workout } from '../lib/types';
import type { Readiness } from '../lib/insights';
import { dailyTips, streak, latestBody } from '../lib/insights';
import { Glass, Icon, Ring } from '../components/ui';
import { daysAgo, greeting, today, weekdayLong, weekdayShort, fmtDay } from '../lib/dates';
import type { Tab } from '../App';

export function Today({
  state,
  workout,
  reason,
  readiness,
  onStart,
  onShuffle,
  onAdjust,
  onCheckIn,
  go,
}: {
  state: AppState;
  workout: Workout;
  reason: string;
  readiness: Readiness | null;
  onStart: () => void;
  onShuffle: () => void;
  onAdjust: () => void;
  onCheckIn: (energy: Energy, sore: boolean) => void;
  go: (t: Tab) => void;
}) {
  const tips = dailyTips(state, workout);
  const st = streak(state);
  const doneToday = state.sessions.some((s) => s.date.slice(0, 10) === today() && s.completed);
  const days = Array.from({ length: 7 }, (_, i) => daysAgo(6 - i));
  const sessionDays = new Set(state.sessions.filter((s) => s.completed).map((s) => s.date.slice(0, 10)));
  const stravaDays = new Set(state.strava.map((a) => a.start.slice(0, 10)));
  const body = latestBody(state);
  const firstName = state.profile.name.split(' ')[0] || 'Daniela';
  const moves = new Set(workout.steps.map((s) => s.exercise.id)).size;

  return (
    <div className="stack">
      <div style={{ padding: '0 4px 8px' }}>
        <div className="eyebrow">
          {weekdayLong()}, {fmtDay(today())}
        </div>
        <h1 className="display">
          {greeting()},<br />
          <em>{firstName}.</em>
        </h1>
      </div>

      <div className="desk-2">
        <div className="stack">
          {!readiness && <CheckInCard onCheckIn={onCheckIn} />}
          <Glass dark className="card">
            <div className="row between">
              <span className="eyebrow" style={{ color: 'rgba(247,239,232,.6)' }}>
                {doneToday ? 'Feito hoje. Queres mais?' : 'O teu treino de hoje'}
              </span>
              <span className="chip static" style={{ background: 'rgba(255,255,255,.1)', borderColor: 'rgba(255,255,255,.15)', color: '#f7efe8' }}>
                {workout.intensity}
              </span>
            </div>
            <h2 className="display" style={{ color: '#fff', fontSize: 34, margin: '14px 0 6px' }}>{workout.title}</h2>
            <p style={{ color: 'rgba(247,239,232,.7)' }} className="small">
              {reason}
            </p>
            <div className="row" style={{ gap: 22, margin: '20px 0 22px' }}>
              <div>
                <div className="num big" style={{ color: '#fff' }}>
                  {workout.minutes}
                </div>
                <div className="tiny" style={{ color: 'rgba(247,239,232,.6)' }}>
                  minutos
                </div>
              </div>
              <div>
                <div className="num big" style={{ color: '#fff' }}>
                  {moves}
                </div>
                <div className="tiny" style={{ color: 'rgba(247,239,232,.6)' }}>
                  exercícios
                </div>
              </div>
              <div style={{ flex: 1 }}>
                <div className="small" style={{ color: '#f7efe8', fontWeight: 600 }}>
                  {workout.format}
                </div>
                <div className="tiny" style={{ color: 'rgba(247,239,232,.6)' }}>
                  {workout.subtitle}
                </div>
              </div>
            </div>
            <button className="btn peach block" onClick={onStart}>
              <Icon name="play" size={16} />
              Começar
            </button>
            <div className="row" style={{ justifyContent: 'center', gap: 24, marginTop: 14 }}>
              <button className="link" style={{ color: '#f2c6ae' }} onClick={onShuffle}>
                Outra sugestão
              </button>
              <button className="link" style={{ color: '#f2c6ae' }} onClick={onAdjust}>
                Escolher zonas
              </button>
            </div>
          </Glass>

          <Glass className="card">
            <div className="row between" style={{ marginBottom: 16 }}>
              <span className="eyebrow">Esta semana</span>
              <span className="small">
                <b className="num" style={{ fontWeight: 600 }}>{st}</b> <span className="muted">{st === 1 ? 'dia seguido' : 'dias seguidos'}</span>
              </span>
            </div>
            <div className="week">
              {days.map((d) => (
                <div className="d" key={d}>
                  <div className={`dot ${sessionDays.has(d) ? 'done' : stravaDays.has(d) ? 'strava' : ''} ${d === today() ? 'today' : ''}`} />
                  {weekdayShort(d)}
                </div>
              ))}
            </div>
            <div className="row tiny muted" style={{ gap: 16, marginTop: 14, justifyContent: 'center' }}>
              <span className="row" style={{ gap: 6 }}>
                <i style={{ width: 9, height: 9, borderRadius: 9, background: 'var(--peach-deep)' }} /> Peaches
              </span>
              <span className="row" style={{ gap: 6 }}>
                <i style={{ width: 9, height: 9, borderRadius: 9, border: '1.5px solid var(--cocoa)' }} /> Strava
              </span>
            </div>
          </Glass>
        </div>

        <div className="stack">
          {readiness ? (
            <Glass className="card">
              <div className="row" style={{ gap: 18 }}>
                <Ring value={readiness.score / 100} size={104} stroke={7}>
                  <div>
                    <div className="num" style={{ fontSize: 34 }}>
                      {readiness.score}
                    </div>
                    <div className="eyebrow" style={{ fontSize: 9 }}>
                      prontidão
                    </div>
                  </div>
                </Ring>
                <div className="stack" style={{ gap: 8, flex: 1 }}>
                  <div className="h3">{readiness.label}</div>
                  {readiness.factors.map((f) => (
                    <div key={f.label} className="row between small">
                      <span className={`badge tone-${f.tone}`}>{f.label}</span>
                      <span className="num" style={{ fontWeight: 500 }}>
                        {f.value}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </Glass>
          ) : null}

          <Glass className="card">
            <div className="eyebrow" style={{ marginBottom: 12 }}>
              Para hoje
            </div>
            {tips.map((t) => (
              <div className="tip" key={t.id}>
                <span className="eyebrow" style={{ color: 'var(--cocoa)', paddingTop: 2 }}>
                  {t.tag}
                </span>
                <div>
                  <div className="h3">{t.title}</div>
                  <p className="small muted" style={{ marginTop: 3 }}>
                    {t.body}
                  </p>
                </div>
              </div>
            ))}
          </Glass>

          {body && (
            <Glass className="card tight" onClick={() => go('corpo')} style={{ cursor: 'pointer' }}>
              <div className="row between">
                <div>
                  <div className="eyebrow">Última pesagem · {fmtDay(body.date)}</div>
                  <div className="row" style={{ gap: 18, marginTop: 8 }}>
                    <span className="num" style={{ fontSize: 26 }}>
                      {body.weightKg.toFixed(1).replace('.', ',')}
                      <span className="unit">kg</span>
                    </span>
                    {body.fatPct !== undefined && (
                      <span className="num" style={{ fontSize: 26 }}>
                        {body.fatPct.toFixed(1).replace('.', ',')}
                        <span className="unit">% gordura</span>
                      </span>
                    )}
                  </div>
                </div>
                <Icon name="arrow" />
              </div>
            </Glass>
          )}

          <p className="tiny muted" style={{ textAlign: 'center', padding: '4px 20px' }}>
            Inicia o treino na band antes de começar. Sentes dor, tonturas ou falta de ar fora do normal? Para e descansa.
          </p>
        </div>
      </div>
    </div>
  );
}

function CheckInCard({ onCheckIn }: { onCheckIn: (energy: Energy, sore: boolean) => void }) {
  const [sore, setSore] = useState(false);
  return (
    <Glass className="card">
      <div className="eyebrow">Antes de treinar</div>
      <h2 className="h2" style={{ margin: '6px 0 14px' }}>
        Como está a energia hoje?
      </h2>
      <div className="grid3">
        {(
          [
            ['baixa', 'Baixa'],
            ['normal', 'Normal'],
            ['alta', 'Alta'],
          ] as [Energy, string][]
        ).map(([k, l]) => (
          <button key={k} className="chip" style={{ padding: '13px 8px' }} onClick={() => onCheckIn(k, sore)}>
            {l}
          </button>
        ))}
      </div>
      <button className={`chip ${sore ? 'on' : ''}`} style={{ marginTop: 10 }} onClick={() => setSore((x) => !x)} aria-pressed={sore}>
        Tenho dores musculares
      </button>
      <p className="tiny muted" style={{ marginTop: 10 }}>
        A Peaches ajusta a intensidade e as zonas do treino à resposta.
      </p>
    </Glass>
  );
}
