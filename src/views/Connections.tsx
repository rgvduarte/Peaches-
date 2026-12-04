import { useRef, useState } from 'react';
import type { Peaches } from '../lib/store';
import { emptyState } from '../lib/store';
import type { AppState, Constraint, Equipment, Goal } from '../lib/types';
import { Glass, Icon } from '../components/ui';
import { importZeppFiles, mergeByDate } from '../lib/zepp';
import { fmtDay } from '../lib/dates';

export const GOALS: { id: Goal; label: string }[] = [
  { id: 'tonificar', label: 'Tonificar' },
  { id: 'forca', label: 'Ganhar força' },
  { id: 'energia', label: 'Mais energia' },
  { id: 'postura', label: 'Postura' },
  { id: 'perder_gordura', label: 'Perder gordura' },
  { id: 'mobilidade', label: 'Mobilidade' },
];
export const EQUIP: { id: Equipment; label: string }[] = [
  { id: 'tapete', label: 'Tapete' },
  { id: 'banda', label: 'Banda elástica' },
  { id: 'halteres', label: 'Halteres' },
];
export const CONSTRAINTS: { id: Constraint; label: string }[] = [
  { id: 'sem_saltos', label: 'Sem saltos' },
  { id: 'joelhos', label: 'Poupar joelhos' },
  { id: 'lombar', label: 'Poupar lombar' },
  { id: 'pulsos', label: 'Poupar pulsos' },
];

function toggle<T>(arr: T[], x: T): T[] {
  return arr.includes(x) ? arr.filter((y) => y !== x) : [...arr, x];
}

export function Connections({ pz }: { pz: Peaches }) {
  const { state, update, backend, strava } = pz;
  const [importMsg, setImportMsg] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const backupRef = useRef<HTMLInputElement>(null);
  const p = state.profile;
  const setP = (patch: Partial<AppState['profile']>) => update((s) => ({ ...s, profile: { ...s.profile, ...patch } }));

  const onZepp = async (files: FileList | null) => {
    if (!files?.length) return;
    setImporting(true);
    setImportMsg(null);
    try {
      const r = await importZeppFiles([...files]);
      const found = r.body.length + r.sleep.length + r.activity.length + r.heart.length;
      if (!found) {
        setImportMsg('Não encontrei dados reconhecíveis. Confirma que escolheste os ficheiros .csv da exportação da Zepp (pastas BODY, SLEEP, ACTIVITY, HEARTRATE_AUTO).');
      } else {
        update((s) => ({
          ...s,
          body: mergeByDate(s.body, r.body),
          sleep: mergeByDate(s.sleep, r.sleep),
          activity: mergeByDate(s.activity, r.activity),
          heart: mergeByDate(s.heart, r.heart),
          lastZeppImport: new Date().toISOString(),
        }));
        const parts = [
          r.body.length && `${r.body.length} pesagens`,
          r.sleep.length && `${r.sleep.length} noites`,
          r.activity.length && `${r.activity.length} dias de passos`,
          r.heart.length && `${r.heart.length} dias de frequência cardíaca`,
        ].filter(Boolean);
        setImportMsg(`Importado: ${parts.join(', ')}.`);
      }
    } catch (e) {
      setImportMsg((e as Error).message);
    } finally {
      setImporting(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const exportBackup = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `peaches-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const importBackup = async (f: File | undefined) => {
    if (!f) return;
    try {
      const data = JSON.parse(await f.text()) as AppState;
      if (data.version !== 1 || !data.profile) throw new Error();
      update(() => ({ ...emptyState(), ...data }));
      setImportMsg('Cópia de segurança restaurada.');
    } catch {
      setImportMsg('Esse ficheiro não é uma cópia da Peaches.');
    }
  };

  return (
    <div className="stack">
      <div style={{ padding: '0 4px 6px' }}>
        <div className="eyebrow">Ligações e perfil</div>
        <h1 className="display">
          Tudo <em>num só sítio.</em>
        </h1>
      </div>

      <div className="desk-2">
        <div className="stack">
          {/* Strava */}
          <Glass className="card">
            <div className="row between">
              <div className="row">
                <StravaMark />
                <div>
                  <div className="h3">Strava</div>
                  <div className="tiny muted">Corridas, caminhadas, bicicleta e treinos da Helio Strap</div>
                </div>
              </div>
              {strava.connected && <span className="badge tone-bom">Ligado</span>}
            </div>
            <div className="divider" style={{ margin: '16px 0' }} />
            {backend === 'checking' && <p className="small muted">A verificar o servidor…</p>}
            {backend === 'none' && (
              <p className="small muted">
                O Strava precisa do servidor da Peaches (Cloudflare) para guardar a ligação em segurança. Esta versão está a correr só no navegador. Os passos de instalação estão no README do projeto.
              </p>
            )}
            {backend === 'ready' && !strava.configured && (
              <p className="small muted">Falta configurar a app do Strava no servidor (STRAVA_CLIENT_ID e STRAVA_CLIENT_SECRET).</p>
            )}
            {backend === 'ready' && strava.configured && !strava.connected && (
              <>
                <p className="small muted" style={{ marginBottom: 14 }}>
                  Liga a tua conta para a Peaches ler as atividades. Só leitura: nada é publicado no Strava.
                </p>
                <a className="btn block" style={{ background: '#fc5200', color: '#fff', textDecoration: 'none' }} href="/api/strava/connect">
                  Ligar ao Strava
                </a>
              </>
            )}
            {backend === 'ready' && strava.connected && (
              <div className="stack" style={{ gap: 12 }}>
                <div className="row between small">
                  <span className="muted">Conta</span>
                  <span>{strava.athlete?.name ?? state.stravaAthlete?.name ?? 'Ligada'}</span>
                </div>
                <div className="row between small">
                  <span className="muted">Atividades guardadas</span>
                  <span className="num" style={{ fontWeight: 500 }}>
                    {state.strava.length}
                  </span>
                </div>
                <div className="row between small">
                  <span className="muted">Última sincronização</span>
                  <span>{state.lastStravaSync ? `${fmtDay(state.lastStravaSync)}, ${state.lastStravaSync.slice(11, 16)}` : 'Nunca'}</span>
                </div>
                <div className="row">
                  <button className="btn primary sm" style={{ flex: 1 }} onClick={pz.syncStrava} disabled={pz.syncing}>
                    <Icon name="sync" size={15} />
                    {pz.syncing ? 'A sincronizar' : 'Sincronizar agora'}
                  </button>
                  <button className="btn ghost sm" onClick={pz.disconnectStrava}>
                    Desligar
                  </button>
                </div>
              </div>
            )}
          </Glass>

          {/* Zepp */}
          <Glass className="card">
            <div className="row">
              <ZeppMark />
              <div>
                <div className="h3">Zepp · Helio Strap e balança Amazfit</div>
                <div className="tiny muted">Sono, frequência cardíaca, passos e composição corporal</div>
              </div>
            </div>
            <div className="divider" style={{ margin: '16px 0' }} />
            <p className="small muted">
              A Zepp não tem ligação direta para outras apps. Há duas pontes, e a Peaches usa as duas:
            </p>
            <ol className="small" style={{ paddingLeft: 18, margin: '12px 0', display: 'grid', gap: 10 }}>
              <li>
                <b>Treinos:</b> na Zepp, vai a Perfil, Adicionar contas, Strava. Os treinos gravados com a Helio Strap passam a aparecer no Strava e daí na Peaches.
              </li>
              <li>
                <b>Corpo e sono:</b> na Zepp, Perfil, Definições, Conta, Exportar dados. Recebes um email com um .zip. Se pedir palavra-passe, abre-o primeiro e escolhe aqui os ficheiros .csv (BODY, SLEEP, ACTIVITY, HEARTRATE_AUTO). Repete uma vez por semana.
              </li>
            </ol>
            <input ref={fileRef} type="file" accept=".csv,.zip,text/csv,application/zip" multiple hidden onChange={(e) => onZepp(e.target.files)} />
            <button className="btn primary block" onClick={() => fileRef.current?.click()} disabled={importing}>
              {importing ? 'A importar…' : 'Escolher ficheiros da Zepp'}
            </button>
            {state.lastZeppImport && (
              <p className="tiny muted" style={{ marginTop: 10, textAlign: 'center' }}>
                Última importação: {fmtDay(state.lastZeppImport)} · {state.body.length} pesagens · {state.sleep.length} noites
              </p>
            )}
            {importMsg && (
              <p className="small" style={{ marginTop: 12, color: 'var(--cocoa)' }}>
                {importMsg}
              </p>
            )}
          </Glass>
        </div>

        <div className="stack">
          {/* Profile */}
          <Glass className="card">
            <div className="eyebrow" style={{ marginBottom: 12 }}>
              Perfil
            </div>
            <label className="field">
              <span className="small muted">Nome</span>
              <input className="input" value={p.name} onChange={(e) => setP({ name: e.target.value })} />
            </label>
            <div className="small muted" style={{ margin: '16px 0 8px' }}>
              Objetivos
            </div>
            <div className="row wrap" style={{ gap: 8 }}>
              {GOALS.map((g) => (
                <button key={g.id} className={`chip ${p.goals.includes(g.id) ? 'on' : ''}`} onClick={() => setP({ goals: toggle(p.goals, g.id) })}>
                  {g.label}
                </button>
              ))}
            </div>
            <div className="small muted" style={{ margin: '16px 0 8px' }}>
              Material em casa
            </div>
            <div className="row wrap" style={{ gap: 8 }}>
              {EQUIP.map((g) => (
                <button key={g.id} className={`chip ${p.equipment.includes(g.id) ? 'on' : ''}`} onClick={() => setP({ equipment: toggle(p.equipment, g.id) })}>
                  {g.label}
                </button>
              ))}
            </div>
            <div className="small muted" style={{ margin: '16px 0 8px' }}>
              Cuidados
            </div>
            <div className="row wrap" style={{ gap: 8 }}>
              {CONSTRAINTS.map((g) => (
                <button key={g.id} className={`chip ${p.constraints.includes(g.id) ? 'on' : ''}`} onClick={() => setP({ constraints: toggle(p.constraints, g.id) })}>
                  {g.label}
                </button>
              ))}
            </div>
            <div className="row between small" style={{ margin: '18px 0 8px' }}>
              <span className="muted">Nível</span>
              <span className="num" style={{ fontWeight: 600 }}>
                {p.level.toFixed(1).replace('.', ',')}
              </span>
            </div>
            <input
              type="range"
              min={1}
              max={5}
              step={0.1}
              value={p.level}
              onChange={(e) => setP({ level: Number(e.target.value) })}
              style={{ width: '100%', accentColor: '#1d1916' }}
              aria-label="Nível de treino"
            />
          </Glass>

          {/* Data */}
          <Glass className="card">
            <div className="eyebrow" style={{ marginBottom: 10 }}>
              Os teus dados
            </div>
            <p className="small muted">
              {backend === 'ready'
                ? 'Guardados neste dispositivo e no servidor privado da Peaches. Abre no telemóvel ou no computador e está tudo igual.'
                : 'Guardados apenas neste navegador. Faz uma cópia de vez em quando.'}
            </p>
            <div className="row" style={{ marginTop: 14 }}>
              <button className="btn ghost sm" style={{ flex: 1 }} onClick={exportBackup}>
                Exportar cópia
              </button>
              <button className="btn ghost sm" style={{ flex: 1 }} onClick={() => backupRef.current?.click()}>
                Restaurar
              </button>
              <input ref={backupRef} type="file" accept="application/json,.json" hidden onChange={(e) => importBackup(e.target.files?.[0])} />
            </div>
          </Glass>
        </div>
      </div>
    </div>
  );
}

function StravaMark() {
  return (
    <svg width="34" height="34" viewBox="0 0 34 34" aria-hidden="true">
      <rect width="34" height="34" rx="10" fill="#fc5200" />
      <path d="M14.6 7 8.8 18.4h3.5l2.3-4.5 2.3 4.5h3.4L14.6 7Zm5.7 11.4-1.7 3.4-1.8-3.4h-2.6l4.4 8.6 4.3-8.6h-2.6Z" fill="#fff" />
    </svg>
  );
}

function ZeppMark() {
  return (
    <svg width="34" height="34" viewBox="0 0 34 34" aria-hidden="true">
      <rect width="34" height="34" rx="10" fill="#1d1916" />
      <path d="M11 11h12l-12 12h12" stroke="#f7efe8" strokeWidth="2.4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
