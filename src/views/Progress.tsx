import type { AppState, Area } from '../lib/types';
import { Bars, Glass, Stat } from '../components/ui';
import { streak, matchBand, maxHr, hrZone } from '../lib/insights';
import { areaMinutes } from '../lib/generator';
import { AREA_LABEL } from '../lib/exercises';
import { daysAgo, fmtDay, fmtDuration, isoDate } from '../lib/dates';

const FEEL: Record<string, string> = { leve: 'Leve', certo: 'Na medida', duro: 'Duro' };

function mondayOf(d: Date) {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const wd = (x.getDay() + 6) % 7;
  x.setDate(x.getDate() - wd);
  return x;
}

export function Progress({ state }: { state: AppState }) {
  const done = state.sessions.filter((s) => s.completed);
  const st = streak(state);
  const monthKey = isoDate(new Date()).slice(0, 7);
  const thisMonth = done.filter((s) => s.date.startsWith(monthKey)).length;
  const weekMin = state.sessions.filter((s) => s.date.slice(0, 10) >= daysAgo(6)).reduce((t, s) => t + s.actualSec, 0) / 60;
  const totalMin = state.sessions.reduce((t, s) => t + s.actualSec, 0) / 60;

  // 8-week bars: Peaches (a) + Strava (b)
  const start = mondayOf(new Date());
  const weeks = Array.from({ length: 8 }, (_, i) => {
    const from = new Date(start);
    from.setDate(from.getDate() - (7 - i) * 7);
    const to = new Date(from);
    to.setDate(to.getDate() + 7);
    const f = isoDate(from);
    const t = isoDate(to);
    const a = state.sessions.filter((s) => s.date.slice(0, 10) >= f && s.date.slice(0, 10) < t).reduce((x, s) => x + s.actualSec / 60, 0);
    const b = state.strava.filter((s) => s.start.slice(0, 10) >= f && s.start.slice(0, 10) < t).reduce((x, s) => x + s.movingSec / 60, 0);
    return { label: `${from.getDate()}/${from.getMonth() + 1}`, a, b, highlight: i === 7 };
  });

  const areas30 = areaMinutes(state.sessions, 30);
  const maxArea = Math.max(1, ...Object.values(areas30));
  const levelPct = ((state.profile.level - 1) / 4) * 100;

  const recentStrava = state.strava.slice(-6).reverse();
  const history = state.sessions.slice(-12).reverse();

  return (
    <div className="stack">
      <div style={{ padding: '0 4px 6px' }}>
        <div className="eyebrow">Progresso</div>
        <h1 className="display">
          Pouco, <em>todos os dias.</em>
        </h1>
      </div>

      <div className="grid3">
        <Stat label="Seguidos" value={String(st)} unit={st === 1 ? 'dia' : 'dias'} />
        <Stat label="Este mês" value={String(thisMonth)} unit="treinos" />
        <Stat label="7 dias" value={String(Math.round(weekMin))} unit="min" />
      </div>

      <div className="desk-2">
        <div className="stack">
          <Glass className="card">
            <div className="row between" style={{ marginBottom: 18 }}>
              <span className="eyebrow">Minutos por semana</span>
              <span className="tiny muted row" style={{ gap: 12 }}>
                <span className="row" style={{ gap: 5 }}>
                  <i style={{ width: 9, height: 9, borderRadius: 3, background: '#c99a80' }} />
                  Peaches
                </span>
                <span className="row" style={{ gap: 5 }}>
                  <i style={{ width: 9, height: 9, borderRadius: 3, background: 'rgba(94,69,54,.28)' }} />
                  Strava
                </span>
              </span>
            </div>
            <Bars data={weeks} />
          </Glass>

          <Glass className="card">
            <div className="eyebrow" style={{ marginBottom: 14 }}>
              Equilíbrio · últimos 30 dias
            </div>
            <div className="stack" style={{ gap: 12 }}>
              {(Object.keys(areas30) as Area[]).map((a) => (
                <div key={a}>
                  <div className="row between small" style={{ marginBottom: 5 }}>
                    <span>{AREA_LABEL[a]}</span>
                    <span className="muted num" style={{ fontWeight: 500 }}>
                      {Math.round(areas30[a])} min
                    </span>
                  </div>
                  <div className="bar">
                    <i style={{ width: `${(areas30[a] / maxArea) * 100}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </Glass>

          <Glass className="card">
            <div className="row between">
              <span className="eyebrow">Nível de treino</span>
              <span className="num" style={{ fontSize: 22 }}>
                {state.profile.level.toFixed(1).replace('.', ',')}
                <span className="unit">/ 5</span>
              </span>
            </div>
            <div className="bar" style={{ marginTop: 12 }}>
              <i style={{ width: `${levelPct}%` }} />
            </div>
            <p className="tiny muted" style={{ marginTop: 10 }}>
              Sobe quando um treino sabe a leve e desce quando é duro. Define os tempos de trabalho e descanso e a dificuldade dos exercícios.
            </p>
          </Glass>
        </div>

        <div className="stack">
          <Glass className="card">
            <div className="row between">
              <span className="eyebrow">Histórico</span>
              <span className="tiny muted">{fmtDuration(totalMin * 60)} no total</span>
            </div>
            {history.length === 0 ? (
              <p className="small muted" style={{ marginTop: 12 }}>
                O primeiro treino aparece aqui.
              </p>
            ) : (
              <div style={{ marginTop: 8 }}>
                {history.map((s) => {
                  const band = matchBand(s, state.strava);
                  const mx = maxHr(state);
                  return (
                  <div className="list-row" key={s.id}>
                    <div>
                      <div className="h3" style={{ fontWeight: 600 }}>
                        {s.title}
                      </div>
                      <div className="tiny muted">
                        {fmtDay(s.date)} · {Math.round(s.actualSec / 60)} min{s.completed ? '' : ' · interrompido'}
                        {band?.avgHr ? ` · ${Math.round(band.avgHr)} bpm${mx ? `, zona ${hrZone(band.avgHr, mx).zone}` : ''}` : ''}
                      </div>
                    </div>
                    <div className="row" style={{ gap: 6, flex: 'none' }}>
                      {(s.strava?.status === 'linked' || s.strava?.status === 'created') && (
                        <a
                          className="chip static"
                          style={{ borderColor: '#fc5200', color: '#fc5200', textDecoration: 'none' }}
                          href={`https://www.strava.com/activities/${s.strava.id}`}
                          target="_blank"
                          rel="noreferrer"
                        >
                          Strava
                        </a>
                      )}
                      {s.feel && <span className="chip static">{FEEL[s.feel]}</span>}
                    </div>
                  </div>
                  );
                })}
              </div>
            )}
          </Glass>

          {recentStrava.length > 0 && (
            <Glass className="card">
              <div className="eyebrow">Strava</div>
              <div style={{ marginTop: 8 }}>
                {recentStrava.map((a) => (
                  <div className="list-row" key={a.id}>
                    <div style={{ minWidth: 0 }}>
                      <div className="h3" style={{ fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {a.name}
                      </div>
                      <div className="tiny muted">
                        {a.sport} · {fmtDay(a.start)}
                        {a.avgHr ? ` · ${Math.round(a.avgHr)} bpm` : ''}
                      </div>
                    </div>
                    <div style={{ textAlign: 'right', flex: 'none' }}>
                      <div className="num" style={{ fontWeight: 500 }}>
                        {a.distanceM > 100 ? `${(a.distanceM / 1000).toFixed(1).replace('.', ',')} km` : fmtDuration(a.movingSec)}
                      </div>
                      {a.distanceM > 100 && <div className="tiny muted">{fmtDuration(a.movingSec)}</div>}
                    </div>
                  </div>
                ))}
              </div>
            </Glass>
          )}
        </div>
      </div>
    </div>
  );
}
