import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Feel, Workout } from '../lib/types';
import { Icon } from '../components/ui';
import { fmtClock } from '../lib/dates';
import { ExerciseDemo, hasDemo } from '../components/Demo';

type Phase = 'ready' | 'work' | 'rest' | 'done';

let ctx: AudioContext | null = null;
function beep(freq = 880, ms = 120, vol = 0.12) {
  try {
    ctx ??= new AudioContext();
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'sine';
    o.frequency.value = freq;
    g.gain.setValueAtTime(vol, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + ms / 1000);
    o.connect(g).connect(ctx.destination);
    o.start();
    o.stop(ctx.currentTime + ms / 1000);
  } catch {
    /* audio unavailable */
  }
}

function say(text: string) {
  try {
    const synth = window.speechSynthesis;
    if (!synth) return;
    synth.cancel();
    const u = new SpeechSynthesisUtterance(text);
    const voices = synth.getVoices();
    u.voice = voices.find((v) => v.lang === 'pt-PT') ?? voices.find((v) => v.lang.startsWith('pt')) ?? null;
    u.lang = 'pt-PT';
    u.rate = 1.02;
    synth.speak(u);
  } catch {
    /* speech unavailable */
  }
}

export function Player({ workout, onClose, onFinish }: { workout: Workout; onClose: () => void; onFinish: (feel: Feel, actualSec: number, completed: boolean) => void }) {
  const steps = workout.steps;
  const [i, setI] = useState(0);
  const [phase, setPhase] = useState<Phase>('ready');
  const [left, setLeft] = useState(5);
  const [paused, setPaused] = useState(false);
  const [sound, setSound] = useState(() => localStorage.getItem('peaches.sound') !== 'off');
  const [elapsed, setElapsed] = useState(0);
  const [confirmExit, setConfirmExit] = useState(false);
  const last = useRef(performance.now());
  const lastWhole = useRef(5);
  const wake = useRef<WakeLockSentinel | null>(null);

  const step = steps[i];
  const next = steps[i + 1];
  const phaseTotal = phase === 'ready' ? 5 : phase === 'work' ? step.seconds : step.rest;

  useEffect(() => {
    localStorage.setItem('peaches.sound', sound ? 'on' : 'off');
  }, [sound]);

  // Keep the screen on while training.
  useEffect(() => {
    const req = async () => {
      try {
        wake.current = await navigator.wakeLock?.request('screen');
      } catch {
        /* not supported */
      }
    };
    req();
    const vis = () => document.visibilityState === 'visible' && req();
    document.addEventListener('visibilitychange', vis);
    return () => {
      document.removeEventListener('visibilitychange', vis);
      wake.current?.release().catch(() => {});
    };
  }, []);

  const announce = useCallback(
    (text: string) => {
      if (sound) say(text);
    },
    [sound],
  );

  useEffect(() => {
    if (phase === 'ready') announce(`Prepara-te. Primeiro: ${steps[0].exercise.name}`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const advance = useCallback(() => {
    if (phase === 'ready') {
      setPhase('work');
      setLeft(steps[0].seconds);
      lastWhole.current = steps[0].seconds;
      if (sound) beep(1200, 260);
      return;
    }
    if (phase === 'work' && step.rest > 0) {
      setPhase('rest');
      setLeft(step.rest);
      lastWhole.current = step.rest;
      if (sound) beep(520, 300);
      if (next) announce(`Descansa. A seguir: ${next.exercise.name}`);
      return;
    }
    if (!next) {
      setPhase('done');
      if (sound) {
        beep(880, 160);
        setTimeout(() => beep(1320, 320), 180);
      }
      announce('Treino concluído. Muito bem.');
      return;
    }
    setI((x) => x + 1);
    setPhase('work');
    setLeft(next.seconds);
    lastWhole.current = next.seconds;
    if (sound) beep(1200, 260);
    if (step.rest === 0) announce(next.exercise.name);
  }, [phase, step, next, steps, sound, announce]);

  useEffect(() => {
    if (paused || phase === 'done') return;
    last.current = performance.now();
    const t = window.setInterval(() => {
      const now = performance.now();
      const dt = (now - last.current) / 1000;
      last.current = now;
      if (phase !== 'ready') setElapsed((e) => e + dt);
      setLeft((l) => {
        const nl = l - dt;
        const whole = Math.ceil(nl);
        if (whole !== lastWhole.current) {
          lastWhole.current = whole;
          if (whole <= 3 && whole >= 1 && sound) beep(880, 90, 0.08);
          if (phase === 'work' && step.exercise.sides && whole === Math.floor(step.seconds / 2)) {
            if (sound) beep(660, 200);
            announce('Troca de lado');
            navigator.vibrate?.(120);
          }
        }
        return nl;
      });
    }, 100);
    return () => window.clearInterval(t);
  }, [paused, phase, step, sound, announce]);

  useEffect(() => {
    if (left <= 0 && phase !== 'done') {
      navigator.vibrate?.(60);
      advance();
    }
  }, [left, phase, advance]);

  const skip = () => advance();
  const back = () => {
    if (i === 0) {
      setPhase('work');
      setLeft(steps[0].seconds);
      return;
    }
    setI(i - 1);
    setPhase('work');
    setLeft(steps[i - 1].seconds);
    lastWhole.current = steps[i - 1].seconds;
  };

  const doneSec = useMemo(() => steps.slice(0, i).reduce((s, x) => s + x.seconds + x.rest, 0), [i, steps]);
  const progress = phase === 'done' ? 1 : (doneSec + (phase === 'rest' ? step.seconds + (step.rest - left) : phase === 'work' ? step.seconds - left : 0)) / workout.totalSec;
  const showSides = phase === 'work' && step.exercise.sides;
  const sideLabel = showSides ? (left > step.seconds / 2 ? 'Lado 1' : 'Lado 2') : null;

  if (phase === 'done') {
    return (
      <div className="player">
        <div className="stage">
          <div className="eyebrow">Concluído</div>
          <h1 className="display">
            Muito bem, <em>Daniela.</em>
          </h1>
          <div className="row" style={{ gap: 28, marginTop: 10 }}>
            <div>
              <div className="num big">{Math.round(elapsed / 60)}</div>
              <div className="eyebrow">minutos</div>
            </div>
            <div>
              <div className="num big">{new Set(steps.map((s) => s.exercise.id)).size}</div>
              <div className="eyebrow">exercícios</div>
            </div>
          </div>
          <p className="muted" style={{ marginTop: 22 }}>
            Como te soube? A Peaches ajusta o próximo treino.
          </p>
          <div className="stack" style={{ width: '100%', maxWidth: 360 }}>
            {(
              [
                ['leve', 'Leve', 'Podia ter feito mais'],
                ['certo', 'Na medida', 'Exigente, mas bem'],
                ['duro', 'Duro', 'Foi difícil acabar'],
              ] as [Feel, string, string][]
            ).map(([k, t, d]) => (
              <button key={k} className="option glass" onClick={() => onFinish(k, Math.round(elapsed), true)}>
                <span>
                  <span className="h3">{t}</span>
                  <br />
                  <span className="small muted">{d}</span>
                </span>
                <Icon name="arrow" />
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="player">
      <div className="row between">
        <button className="ctrl side" style={{ width: 44, height: 44 }} onClick={() => (elapsed > 20 ? setConfirmExit(true) : onClose())} aria-label="Sair do treino">
          <Icon name="close" />
        </button>
        <div style={{ textAlign: 'center' }}>
          <div className="eyebrow">{phase === 'ready' ? 'Prepara-te' : `${i + 1} de ${steps.length}`}</div>
          <div className="tiny muted">{fmtClock(elapsed)} de {fmtClock(workout.totalSec)}</div>
        </div>
        <button className="ctrl side" style={{ width: 44, height: 44 }} onClick={() => setSound((s) => !s)} aria-label={sound ? 'Desligar som' : 'Ligar som'}>
          <Icon name={sound ? 'volume' : 'mute'} />
        </button>
      </div>
      <div className="progress-line" style={{ marginTop: 16 }}>
        <i style={{ width: `${Math.min(100, progress * 100)}%` }} />
      </div>

      <div className="stage">
        <div className="eyebrow" style={{ color: phase === 'rest' ? 'var(--cocoa)' : undefined }}>
          {phase === 'rest' ? 'Descanso' : phase === 'ready' ? 'Começa em' : step.round ?? step.block}
        </div>
        <h1 className="display" style={{ fontSize: 38, maxWidth: 420 }}>
          {phase === 'rest' ? <em>Respira.</em> : step.exercise.name}
        </h1>
        {(() => {
          const shown = phase === 'work' ? step : phase === 'ready' ? steps[0] : next;
          if (!shown || !hasDemo(shown.exercise.id)) return null;
          return (
            <div className={`demo-stage glass${phase === 'work' ? '' : ' upcoming'}`}>
              <ExerciseDemo id={shown.exercise.id} paused={paused} />
              {phase !== 'work' && <span className="eyebrow demo-tag">A seguir</span>}
            </div>
          );
        })()}
        <div className="ring-wrap small">
          <svg viewBox="0 0 100 100">
            <defs>
              <linearGradient id="pl" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor={phase === 'rest' ? '#b9a596' : '#f5c3a8'} />
                <stop offset="100%" stopColor={phase === 'rest' ? '#7d675a' : '#c9785a'} />
              </linearGradient>
            </defs>
            <circle cx="50" cy="50" r="45" fill="rgba(255,255,255,.35)" stroke="rgba(60,40,28,.08)" strokeWidth="3" />
            <circle
              cx="50"
              cy="50"
              r="45"
              fill="none"
              stroke="url(#pl)"
              strokeWidth="3.4"
              strokeLinecap="round"
              strokeDasharray={2 * Math.PI * 45}
              strokeDashoffset={2 * Math.PI * 45 * (1 - Math.max(0, left) / phaseTotal)}
            />
          </svg>
          <div className="center">
            <div className="num huge" style={{ fontSize: 'clamp(44px, 12vw, 60px)' }}>
              {Math.max(0, Math.ceil(left))}
            </div>
            {sideLabel && <div className="eyebrow" style={{ marginTop: 6 }}>{sideLabel}</div>}
            {paused && <div className="eyebrow" style={{ marginTop: 6 }}>Em pausa</div>}
          </div>
        </div>
        {phase === 'work' && (
          <div className="stack" style={{ gap: 4 }}>
            {step.exercise.cues.map((c) => (
              <p key={c} className="small" style={{ color: 'var(--cocoa)' }}>
                {c}
              </p>
            ))}
          </div>
        )}
        {(phase === 'rest' || phase === 'ready') && (next || phase === 'ready') && (
          <div className="glass card tight" style={{ minWidth: 260 }}>
            <div className="eyebrow">A seguir</div>
            <div className="h3" style={{ marginTop: 4 }}>
              {phase === 'ready' ? steps[0].exercise.name : next!.exercise.name}
            </div>
            <div className="small muted">{(phase === 'ready' ? steps[0] : next!).exercise.cues[0]}</div>
            {phase === 'ready' && <div className="tiny" style={{ marginTop: 8, color: 'var(--cocoa)' }}>Inicia o treino na band agora.</div>}
          </div>
        )}
      </div>

      <div className="row" style={{ justifyContent: 'center', gap: 22 }}>
        <button className="ctrl side" onClick={back} aria-label="Exercício anterior">
          <Icon name="prev" />
        </button>
        <button className="ctrl main" onClick={() => setPaused((p) => !p)} aria-label={paused ? 'Continuar' : 'Pausa'}>
          <Icon name={paused ? 'play' : 'pause'} size={26} />
        </button>
        <button className="ctrl side" onClick={skip} aria-label="Saltar">
          <Icon name="next" />
        </button>
      </div>
      {phase === 'work' && next && (
        <p className="tiny muted" style={{ textAlign: 'center', marginTop: 14 }}>
          A seguir: {next.exercise.name}
        </p>
      )}

      {confirmExit && (
        <div className="sheet-backdrop" onClick={() => setConfirmExit(false)}>
          <div className="sheet glass" onClick={(e) => e.stopPropagation()}>
            <h2 className="h2">Terminar agora?</h2>
            <p className="muted" style={{ margin: '8px 0 18px' }}>
              Fizeste {Math.round(elapsed / 60)} min. Guardamos o que fizeste no teu histórico.
            </p>
            <div className="stack">
              <button className="btn primary block" onClick={() => onFinish('certo', Math.round(elapsed), false)}>
                Guardar e sair
              </button>
              <button className="btn ghost block" onClick={onClose}>
                Sair sem guardar
              </button>
              <button className="link" style={{ alignSelf: 'center', marginTop: 4 }} onClick={() => setConfirmExit(false)}>
                Continuar a treinar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
