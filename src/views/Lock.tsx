import { useState } from 'react';
import { Ambient, Glass, PeachMark } from '../components/ui';

export function Lock({ onLogin, onSkip }: { onLogin: (code: string) => Promise<void>; onSkip: () => void }) {
  const [code, setCode] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    try {
      await onLogin(code);
    } catch (x) {
      const status = (x as { status?: number }).status;
      setErr(status === 429 ? 'Demasiadas tentativas. Espera um minuto.' : 'Código errado.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Ambient />
      <main className="shell" style={{ minHeight: '100dvh', display: 'grid', placeItems: 'center' }}>
        <Glass className="card" style={{ width: '100%', maxWidth: 380, textAlign: 'center', padding: 32 }}>
          <PeachMark size={44} />
          <div className="wordmark" style={{ justifyContent: 'center', marginTop: 14 }}>
            Peaches
          </div>
          <form onSubmit={submit} className="stack" style={{ marginTop: 26 }}>
            <input
              className="input"
              type="password"
              autoComplete="current-password"
              placeholder="Código"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              style={{ textAlign: 'center', letterSpacing: '.3em' }}
              autoFocus
            />
            {err && <p className="small tone-atencao">{err}</p>}
            <button className="btn primary block" disabled={busy || !code}>
              Entrar
            </button>
          </form>
          <p className="tiny muted" style={{ marginTop: 18 }}>
            O código liga a Peaches ao Strava e junta os dados do telemóvel e do computador.
          </p>
          <button className="link" style={{ marginTop: 10 }} onClick={onSkip}>
            Continuar sem ligar
          </button>
        </Glass>
      </main>
    </>
  );
}
