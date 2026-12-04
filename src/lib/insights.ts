import type { AppState, BodyEntry, CheckIn, SessionLog, StravaActivity, Workout } from './types';
import { daysAgo, today, isoDate } from './dates';
import { rng, areaMinutes } from './generator';

export interface Factor {
  label: string;
  value: string;
  tone: 'bom' | 'neutro' | 'atencao';
}

export interface Readiness {
  score: number;
  label: string;
  factors: Factor[];
}

const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : NaN);
const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));

export function todayCheckIn(s: AppState): CheckIn | undefined {
  return s.checkins.find((c) => c.date === today());
}

/** Days in a row with any training (Peaches or Strava), counting back from yesterday. */
export function activeDaysInRow(s: AppState): number {
  const days = new Set([...s.sessions.filter((x) => x.completed).map((x) => x.date.slice(0, 10)), ...s.strava.map((a) => a.start.slice(0, 10))]);
  let n = 0;
  while (days.has(daysAgo(n + 1))) n++;
  return n;
}

/** Training load of the last 3 days in "effective minutes", yesterday counting most. */
export function recentLoad(s: AppState): number {
  const weight = [0, 1, 0.6, 0.3];
  let load = 0;
  for (let d = 1; d <= 3; d++) {
    const day = daysAgo(d);
    load +=
      weight[d] *
      (s.strava.filter((a) => a.start.slice(0, 10) === day).reduce((t, a) => t + (a.movingSec / 60) * ((a.sufferScore ?? 0) > 50 ? 1.5 : 1), 0) +
        s.sessions
          .filter((x) => x.date.slice(0, 10) === day && !matchBand(x, s.strava))
          .reduce((t, x) => t + (x.actualSec / 60) * (x.feel === 'duro' ? 1.4 : 1), 0));
  }
  return load;
}

/**
 * Readiness = today's check-in (how she feels) + recent training load.
 * The band is only worn during workouts, so there is no sleep or resting heart rate here.
 */
export function readiness(s: AppState): Readiness | null {
  const c = todayCheckIn(s);
  if (!c) return null;
  const factors: Factor[] = [];
  let feel = c.energy === 'baixa' ? 40 : c.energy === 'normal' ? 72 : 90;
  if (c.sore) feel -= 12;
  factors.push({
    label: 'Energia',
    value: c.energy === 'baixa' ? 'Baixa' : c.energy === 'normal' ? 'Normal' : 'Alta',
    tone: c.energy === 'baixa' ? 'atencao' : c.energy === 'normal' ? 'neutro' : 'bom',
  });
  if (c.sore) factors.push({ label: 'Dores musculares', value: 'Sim', tone: 'atencao' });

  const load = recentLoad(s);
  const loadScore = clamp(100 - load * 0.7, 30, 100);
  factors.push({ label: 'Carga 3 dias', value: load < 1 ? 'Descansada' : `${Math.round(load)} min`, tone: loadScore > 70 ? 'bom' : loadScore > 50 ? 'neutro' : 'atencao' });

  let score = 0.6 * feel + 0.4 * loadScore;
  const inRow = activeDaysInRow(s);
  if (inRow >= 5) {
    score -= 10;
    factors.push({ label: 'Dias seguidos', value: String(inRow), tone: 'atencao' });
  }
  score = Math.round(clamp(score, 0, 100));
  const label = score >= 80 ? 'Pronta para puxar' : score >= 60 ? 'Equilibrada' : score >= 45 ? 'Vai com calma' : 'Dia de recuperar';
  return { score, label, factors };
}

export interface Tip {
  id: string;
  tag: 'Treino' | 'Técnica' | 'Recuperação' | 'Nutrição' | 'Progresso' | 'Band';
  title: string;
  body: string;
}

export function latestBody(s: AppState): BodyEntry | undefined {
  return s.body.slice().sort((a, b) => (a.date + (a.time ?? '')).localeCompare(b.date + (b.time ?? ''))).at(-1);
}

export interface Trend {
  key: 'weightKg' | 'fatPct' | 'muscleKg' | 'waterPct';
  now: number;
  delta: number; // vs ~30 days ago, using 7-day averages
}

export function bodyTrend(body: BodyEntry[], key: Trend['key']): Trend | null {
  const pts = body.filter((b) => typeof b[key] === 'number').sort((a, b) => a.date.localeCompare(b.date));
  if (pts.length < 2) return null;
  const last = pts.at(-1)!.date;
  const lastD = new Date(last);
  const windowAvg = (endIso: string) => {
    const end = new Date(endIso);
    const start = isoDate(new Date(end.getTime() - 6 * 864e5));
    return avg(pts.filter((p) => p.date >= start && p.date <= endIso).map((p) => p[key] as number));
  };
  const now = windowAvg(last);
  let prev = windowAvg(isoDate(new Date(lastD.getTime() - 28 * 864e5)));
  if (!Number.isFinite(prev)) prev = pts[0][key] as number;
  return { key, now, delta: now - prev };
}

/** Find the band workout (synced Zepp > Strava) recorded during a Peaches session. */
export function matchBand(session: SessionLog, strava: StravaActivity[]): StravaActivity | undefined {
  const end = new Date(session.date).getTime();
  const start = end - session.actualSec * 1000;
  return strava.find((a) => Math.abs(new Date(a.start).getTime() - start) < 25 * 60e3);
}

export function maxHr(s: AppState): number | null {
  if (s.profile.birthYear) return Math.round(208 - 0.7 * (new Date().getFullYear() - s.profile.birthYear));
  const observed = s.strava.map((a) => a.maxHr ?? 0).filter((x) => x > 0);
  return observed.length >= 5 ? Math.max(...observed) : null;
}

export function hrZone(hr: number, max: number): { zone: number; label: string } {
  const p = hr / max;
  if (p < 0.6) return { zone: 1, label: 'muito leve' };
  if (p < 0.7) return { zone: 2, label: 'base aeróbia' };
  if (p < 0.8) return { zone: 3, label: 'moderada' };
  if (p < 0.9) return { zone: 4, label: 'forte' };
  return { zone: 5, label: 'máxima' };
}

const fmt1 = (x: number) => x.toFixed(1).replace('.', ',');

export function dailyTips(s: AppState, workout?: Workout): Tip[] {
  const tips: Tip[] = [];
  const r = rng(today());
  const c = todayCheckIn(s);
  const body = latestBody(s);
  const y = daysAgo(1);

  if (c?.energy === 'baixa') {
    tips.push({ id: 'energia-baixa', tag: 'Treino', title: 'Energia em baixo? Faz na mesma, mais curto.', body: 'Escolhe os 10 minutos e foca-te na técnica. Um treino leve feito vale mais do que um treino perfeito adiado.' });
  }
  if (c?.sore) {
    tips.push({ id: 'dores', tag: 'Recuperação', title: 'Músculos doridos', body: 'Treina outras zonas hoje ou faz mobilidade. Mexer o corpo de forma leve ajuda a dor a passar mais depressa do que parar.' });
  }

  const hard = s.strava.find((a) => a.start.slice(0, 10) === y && (a.movingSec > 60 * 60 || (a.sufferScore ?? 0) > 80));
  if (hard) {
    tips.push({ id: 'recup', tag: 'Recuperação', title: `Depois de "${hard.name}"`, body: 'Ontem foi exigente. Hoje a Peaches poupa as pernas e o cardio.' });
  }

  // Band feedback from the last workout with heart rate
  const lastHr = s.strava
    .filter((a) => a.avgHr && a.start.slice(0, 10) >= daysAgo(3))
    .sort((a, b) => a.start.localeCompare(b.start))
    .at(-1);
  if (lastHr?.avgHr) {
    const mx = maxHr(s);
    if (mx) {
      const z = hrZone(lastHr.avgHr, mx);
      tips.push({
        id: 'fc',
        tag: 'Band',
        title: `Último treino: ${Math.round(lastHr.avgHr)} bpm de média`,
        body: `Zona ${z.zone}, intensidade ${z.label}.${z.zone <= 2 ? ' Nos circuitos podes puxar mais: o objetivo é chegar à zona 3 ou 4 nos blocos de trabalho.' : z.zone >= 5 ? ' Muito alto para um treino diário. Alterna com dias mais leves.' : ' Bom intervalo para treinos curtos.'}`,
      });
    } else {
      tips.push({ id: 'fc', tag: 'Band', title: `Último treino: ${Math.round(lastHr.avgHr)} bpm de média`, body: 'Junta o ano de nascimento no perfil para a Peaches calcular as tuas zonas de frequência cardíaca.' });
    }
  }

  const inRow = activeDaysInRow(s);
  if (inRow >= 5) {
    tips.push({ id: 'descanso', tag: 'Recuperação', title: `${inRow} dias seguidos a treinar`, body: 'Excelente consistência. Hoje faz mobilidade ou um treino suave: é no descanso que o músculo cresce.' });
  }

  const done = s.sessions.filter((x) => x.completed).sort((a, b) => a.date.localeCompare(b.date));
  const lastTwo = done.slice(-2);
  if (lastTwo.length === 2 && lastTwo.every((x) => x.feel === 'leve')) {
    tips.push({ id: 'sobe', tag: 'Progresso', title: 'Os treinos estão a saber a pouco', body: 'A Peaches já subiu o teu nível. Experimenta hoje a versão de 20 minutos.' });
  }
  const lastDone = done.at(-1);
  if (lastDone && lastDone.date.slice(0, 10) < daysAgo(3) && inRow === 0) {
    tips.push({ id: 'voltar', tag: 'Treino', title: 'Volta com 10 minutos', body: 'Alguns dias sem treinar. Recomeça curto hoje e amanhã já é hábito outra vez.' });
  }

  const mins = areaMinutes(s.sessions, 7);
  if (done.filter((x) => x.date.slice(0, 10) >= daysAgo(6)).length >= 2 && mins.gluteos + mins.pernas < 10) {
    tips.push({ id: 'inferior', tag: 'Treino', title: 'Glúteos e pernas esquecidos', body: 'Quase nada esta semana. São os maiores músculos do corpo e os que mais rendem em força.' });
  }

  // Technique cue for today's main exercise
  const main = workout?.steps.find((x) => x.block === 'Circuito' || x.block === 'Intervalos');
  if (main) {
    tips.push({ id: `tec-${main.exercise.id}`, tag: 'Técnica', title: main.exercise.name, body: `${main.exercise.cues.join('. ')}.` });
  }

  if (body) {
    tips.push({
      id: 'proteina',
      tag: 'Nutrição',
      title: `${Math.round(body.weightKg * 1.4)} a ${Math.round(body.weightKg * 1.6)} g de proteína por dia`,
      body: 'É o que o músculo precisa para recuperar do treino. Inclui 25 a 35 g na refeição a seguir: iogurte grego, ovos, peixe, frango ou leguminosas.',
    });
  }

  const evergreen: Tip[] = [
    { id: 'eg-band', tag: 'Band', title: 'Liga a band antes de começar', body: 'Inicia um treino na band (Treino de força ou HIIT) e para-o no fim. A frequência cardíaca chega à Peaches pelo Strava.' },
    { id: 'eg-expira', tag: 'Técnica', title: 'Expira no esforço', body: 'Solta o ar quando sobes ou empurras. Prender a respiração tira força e sobe a tensão.' },
    { id: 'eg-lento', tag: 'Progresso', title: 'Mais lento é mais difícil', body: 'Desce em 3 segundos em cada repetição. Mesmo tempo, muito mais trabalho para o músculo.' },
    { id: 'eg-swing', tag: 'Técnica', title: 'O swing é um salto de anca', body: 'Com o kettlebell, dobra pela anca e não pelos joelhos. Os braços só guiam: quem levanta são os glúteos.' },
    { id: 'eg-agua', tag: 'Treino', title: 'Garrafa ao lado', body: 'Um gole em cada pausa de ronda. Treinos curtos e intensos também desidratam.' },
    { id: 'eg-constancia', tag: 'Progresso', title: 'Constância ganha a intensidade', body: 'Cinco treinos de 15 minutos por semana dão mais resultado do que um de uma hora.' },
    { id: 'eg-mola', tag: 'Treino', title: 'Mola de segurança na passadeira', body: 'Prende sempre a mola à roupa. Para descer a meio do treino, abranda primeiro e só depois sai para os lados.' },
    { id: 'eg-elastico', tag: 'Progresso', title: 'Elástico demasiado fácil?', body: 'Encurta o elástico ou passa ao mais forte. Deves acabar cada bloco a sentir que davas mais duas ou três repetições.' },
  ];
  const shuffled = evergreen.map((t) => ({ t, k: r() })).sort((a, b) => a.k - b.k).map((x) => x.t);
  for (const t of shuffled) {
    if (tips.length >= 4) break;
    if (!tips.some((x) => x.tag === t.tag)) tips.push(t);
  }
  return tips.slice(0, 4);
}

export function streak(s: AppState): number {
  const days = new Set(s.sessions.filter((x) => x.completed).map((x) => x.date.slice(0, 10)));
  let n = 0;
  let i = days.has(today()) ? 0 : 1; // today not done yet does not break the streak
  while (days.has(daysAgo(i))) {
    n++;
    i++;
  }
  return n;
}
