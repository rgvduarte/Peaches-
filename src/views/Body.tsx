import { useState } from 'react';
import type { AppState, BodyEntry } from '../lib/types';
import { Bars, Glass, Icon, LineChart, Sheet } from '../components/ui';
import { bodyTrend, latestBody, type Trend } from '../lib/insights';
import { daysAgo, fmtDay, today, weekdayShort } from '../lib/dates';
import { mergeByDate } from '../lib/zepp';
import type { Tab } from '../App';

const METRICS: { key: Trend['key']; label: string; unit: string; goodDown: boolean }[] = [
  { key: 'weightKg', label: 'Peso', unit: 'kg', goodDown: true },
  { key: 'fatPct', label: 'Gordura', unit: '%', goodDown: true },
  { key: 'muscleKg', label: 'Músculo', unit: 'kg', goodDown: false },
  { key: 'waterPct', label: 'Água', unit: '%', goodDown: false },
];

const fmt = (v: number | undefined, d = 1) => (v === undefined ? '–' : v.toFixed(d).replace('.', ','));

export function Body({ state, update, go }: { state: AppState; update: (fn: (s: AppState) => AppState) => void; go: (t: Tab) => void }) {
  const [metric, setMetric] = useState<Trend['key']>('weightKg');
  const [adding, setAdding] = useState(false);
  const last = latestBody(state);
  const m = METRICS.find((x) => x.key === metric)!;
  const since = daysAgo(120);
  const series = state.body
    .filter((b) => b.date >= since && typeof b[metric] === 'number')
    .sort((a, b) => a.date.localeCompare(b.date));
  // one point per day (last reading of the day)
  const byDay = new Map<string, number>();
  for (const b of series) byDay.set(b.date, b[metric] as number);
  const points = [...byDay.entries()].map(([d, y]) => ({ x: fmtDay(d), y }));
  const trend = bodyTrend(state.body, metric);

  const nights = Array.from({ length: 14 }, (_, i) => daysAgo(13 - i)).map((d) => {
    const s = state.sleep.find((x) => x.date === d);
    return { label: weekdayShort(d), a: s ? (s.deepMin ?? 0) / 60 : 0, b: s ? (s.totalMin - (s.deepMin ?? 0)) / 60 : 0, highlight: d === today() };
  });
  const hasSleep = state.sleep.some((s) => s.date >= daysAgo(13));
  const steps7 = state.activity.filter((a) => a.date >= daysAgo(7) && a.date < today());
  const avgSteps = steps7.length ? Math.round(steps7.reduce((t, a) => t + a.steps, 0) / steps7.length) : null;

  return (
    <div className="stack">
      <div style={{ padding: '0 4px 6px' }}>
        <div className="row between" style={{ alignItems: 'flex-end' }}>
          <div>
            <div className="eyebrow">Corpo</div>
            <h1 className="display">
              Os teus <em>números.</em>
            </h1>
          </div>
          <button className="btn ghost sm" onClick={() => setAdding(true)}>
            <Icon name="plus" size={15} />
            Pesagem
          </button>
        </div>
      </div>

      {!last ? (
        <Glass className="card empty">
          <h2 className="h2">Ainda sem medições</h2>
          <p className="small muted" style={{ margin: '8px auto 18px', maxWidth: 320 }}>
            Importa o histórico da balança Amazfit a partir da Zepp ou regista a pesagem de hoje à mão.
          </p>
          <div className="row" style={{ justifyContent: 'center' }}>
            <button className="btn primary sm" onClick={() => go('ligacoes')}>
              Importar da Zepp
            </button>
            <button className="btn ghost sm" onClick={() => setAdding(true)}>
              Registar
            </button>
          </div>
        </Glass>
      ) : (
        <div className="desk-2">
          <div className="stack">
            <Glass className="card">
              <div className="eyebrow">
                Última leitura · {fmtDay(last.date)}
                {last.time ? `, ${last.time}` : ''}
              </div>
              <div className="row" style={{ alignItems: 'baseline', gap: 6, marginTop: 10 }}>
                <span className="num huge">{fmt(last.weightKg)}</span>
                <span className="unit" style={{ fontSize: 16 }}>
                  kg
                </span>
              </div>
              <div className="grid3" style={{ marginTop: 20 }}>
                {(
                  [
                    ['Gordura', fmt(last.fatPct), '%'],
                    ['Músculo', fmt(last.muscleKg), 'kg'],
                    ['Água', fmt(last.waterPct), '%'],
                    ['Visceral', fmt(last.visceral, 0), ''],
                    ['Metab. basal', fmt(last.bmr, 0), 'kcal'],
                    ['Osso', fmt(last.boneKg), 'kg'],
                  ] as const
                ).map(([l, v, u]) => (
                  <div key={l}>
                    <div className="eyebrow" style={{ fontSize: 9.5 }}>
                      {l}
                    </div>
                    <div className="num" style={{ fontSize: 22, marginTop: 4 }}>
                      {v}
                      {v !== '–' && u && <span className="unit">{u}</span>}
                    </div>
                  </div>
                ))}
              </div>
            </Glass>

            <Glass className="card">
              <div className="seg" style={{ marginBottom: 18 }}>
                {METRICS.map((x) => (
                  <button key={x.key} className={metric === x.key ? 'on' : ''} onClick={() => setMetric(x.key)}>
                    {x.label}
                  </button>
                ))}
              </div>
              {trend && (
                <div className="row between" style={{ marginBottom: 8 }}>
                  <span className="small muted">Média de 7 dias</span>
                  <span className="small">
                    <b className="num" style={{ fontWeight: 600 }}>
                      {fmt(trend.now)}
                      {m.unit}
                    </b>
                    <span
                      className={`num ${Math.abs(trend.delta) < 0.1 ? 'muted' : (trend.delta < 0) === m.goodDown ? 'tone-bom' : 'tone-atencao'}`}
                      style={{ marginLeft: 8, fontWeight: 600 }}
                    >
                      {trend.delta > 0 ? '+' : ''}
                      {fmt(trend.delta)} em 4 semanas
                    </span>
                  </span>
                </div>
              )}
              <LineChart points={points} format={(v) => fmt(v)} unit={m.unit === '%' ? '%' : ''} />
              <p className="tiny muted" style={{ marginTop: 10 }}>
                A bioimpedância varia com a hidratação. Olha para a tendência de semanas, não para o dia.
              </p>
            </Glass>
          </div>

          <div className="stack">
            <Glass className="card">
              <div className="row between" style={{ marginBottom: 16 }}>
                <span className="eyebrow">Sono · 14 noites</span>
                <span className="tiny muted row" style={{ gap: 10 }}>
                  <span className="row" style={{ gap: 5 }}>
                    <i style={{ width: 9, height: 9, borderRadius: 3, background: '#c99a80' }} />
                    profundo
                  </span>
                  <span className="row" style={{ gap: 5 }}>
                    <i style={{ width: 9, height: 9, borderRadius: 3, background: 'rgba(94,69,54,.28)' }} />
                    restante
                  </span>
                </span>
              </div>
              {hasSleep ? <Bars data={nights} height={100} unit="h" /> : <p className="small muted">Sem dados de sono recentes. Importa a exportação da Zepp.</p>}
            </Glass>
            <Glass className="card tight">
              <div className="eyebrow">Passos · média 7 dias</div>
              <div className="num big" style={{ marginTop: 8 }}>
                {avgSteps === null ? '–' : avgSteps.toLocaleString('pt-PT')}
              </div>
            </Glass>
          </div>
        </div>
      )}

      <AddWeight
        open={adding}
        onClose={() => setAdding(false)}
        onSave={(e) => {
          update((s) => ({ ...s, body: mergeByDate(s.body, [e]) }));
          setAdding(false);
        }}
      />
    </div>
  );
}

function AddWeight({ open, onClose, onSave }: { open: boolean; onClose: () => void; onSave: (e: BodyEntry) => void }) {
  const [v, setV] = useState({ weight: '', fat: '', muscle: '', water: '' });
  const n = (x: string) => (x.trim() === '' ? undefined : Number(x.replace(',', '.')));
  const weight = n(v.weight);
  const valid = weight !== undefined && weight > 25 && weight < 250;
  const now = new Date();
  return (
    <Sheet open={open} onClose={onClose} title="Pesagem de hoje">
      <p className="small muted" style={{ marginBottom: 16 }}>
        Copia os valores que a Zepp mostra depois de te pesares. Só o peso é obrigatório.
      </p>
      <div className="grid2">
        {(
          [
            ['weight', 'Peso (kg)'],
            ['fat', 'Gordura (%)'],
            ['muscle', 'Músculo (kg)'],
            ['water', 'Água (%)'],
          ] as const
        ).map(([k, l]) => (
          <label className="field" key={k}>
            <span className="eyebrow">{l}</span>
            <input className="input" inputMode="decimal" value={v[k]} onChange={(e) => setV({ ...v, [k]: e.target.value })} />
          </label>
        ))}
      </div>
      <button
        className="btn primary block"
        style={{ marginTop: 20 }}
        disabled={!valid}
        onClick={() => {
          const muscleKg = n(v.muscle);
          onSave({
            date: today(),
            time: `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`,
            weightKg: weight!,
            fatPct: n(v.fat),
            muscleKg,
            musclePct: muscleKg ? (muscleKg / weight!) * 100 : undefined,
            waterPct: n(v.water),
            source: 'manual',
          });
          setV({ weight: '', fat: '', muscle: '', water: '' });
        }}
      >
        Guardar
      </button>
    </Sheet>
  );
}
