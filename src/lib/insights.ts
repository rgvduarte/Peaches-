import type { AppState, BodyEntry } from './types';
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

export function lastNight(s: AppState) {
  const t = today();
  const y = daysAgo(1);
  return s.sleep.find((e) => e.date === t) ?? s.sleep.find((e) => e.date === y);
}

/** Readiness combines sleep, resting heart rate and yesterday's training load. Each part is optional. */
export function readiness(s: AppState): Readiness | null {
  const parts: { w: number; v: number }[] = [];
  const factors: Factor[] = [];

  const night = lastNight(s);
  if (night) {
    const base = avg(s.sleep.filter((e) => e.date >= daysAgo(14) && e.date !== night.date).map((e) => e.totalMin));
    const target = Number.isFinite(base) ? Math.max(420, base) : 450;
    let v = clamp((night.totalMin / target) * 85, 0, 100);
    if (night.deepMin !== undefined && night.totalMin > 0) {
      const deepShare = night.deepMin / night.totalMin;
      v += deepShare > 0.18 ? 10 : deepShare < 0.1 ? -8 : 0;
    }
    v = clamp(v, 0, 100);
    parts.push({ w: 0.45, v });
    const h = Math.floor(night.totalMin / 60);
    const m = night.totalMin % 60;
    factors.push({ label: 'Sono', value: `${h}h${String(m).padStart(2, '0')}`, tone: v > 75 ? 'bom' : v > 55 ? 'neutro' : 'atencao' });
  }

  const hrToday = s.heart.find((e) => e.date === today()) ?? s.heart.find((e) => e.date === daysAgo(1));
  if (hrToday) {
    const base = avg(s.heart.filter((e) => e.date >= daysAgo(21) && e.date !== hrToday.date).map((e) => e.restingHr));
    if (Number.isFinite(base)) {
      const delta = hrToday.restingHr - base;
      const v = clamp(80 - delta * 7, 0, 100);
      parts.push({ w: 0.3, v });
      factors.push({
        label: 'FC repouso',
        value: `${hrToday.restingHr} bpm${Math.abs(delta) >= 1 ? ` (${delta > 0 ? '+' : ''}${Math.round(delta)})` : ''}`,
        tone: delta <= 1 ? 'bom' : delta <= 4 ? 'neutro' : 'atencao',
      });
    }
  }

  const y = daysAgo(1);
  const stravaY = s.strava.filter((a) => a.start.slice(0, 10) === y);
  const peachesY = s.sessions.filter((x) => x.date.slice(0, 10) === y);
  const hasAnyLoadData = s.strava.length > 0 || s.sessions.length > 0;
  if (hasAnyLoadData) {
    const loadMin =
      stravaY.reduce((t, a) => t + (a.movingSec / 60) * ((a.sufferScore ?? 0) > 50 ? 1.5 : 1), 0) +
      peachesY.reduce((t, x) => t + (x.actualSec / 60) * (x.feel === 'duro' ? 1.4 : 1), 0);
    const v = clamp(100 - loadMin * 0.8, 30, 100);
    parts.push({ w: 0.25, v });
    factors.push({
      label: 'Carga de ontem',
      value: loadMin < 1 ? 'Descanso' : `${Math.round(loadMin)} min`,
      tone: v > 70 ? 'bom' : v > 50 ? 'neutro' : 'atencao',
    });
  }

  if (!parts.length || (parts.length === 1 && !night && !hrToday)) {
    // Load alone is too thin to call it "readiness".
    return null;
  }
  const wsum = parts.reduce((a, p) => a + p.w, 0);
  const score = Math.round(parts.reduce((a, p) => a + p.w * p.v, 0) / wsum);
  const label = score >= 80 ? 'Pronta para puxar' : score >= 60 ? 'Equilibrada' : score >= 45 ? 'Vai com calma' : 'Dia de recuperar';
  return { score, label, factors };
}

export interface Tip {
  id: string;
  tag: 'Sono' | 'Movimento' | 'Nutrição' | 'Corpo' | 'Recuperação' | 'Hábito';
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
    const xs = pts.filter((p) => p.date >= start && p.date <= endIso).map((p) => p[key] as number);
    return avg(xs);
  };
  const now = windowAvg(last);
  const prevEnd = isoDate(new Date(lastD.getTime() - 28 * 864e5));
  let prev = windowAvg(prevEnd);
  if (!Number.isFinite(prev)) prev = pts[0][key] as number;
  return { key, now, delta: now - prev };
}

export function dailyTips(s: AppState): Tip[] {
  const tips: Tip[] = [];
  const r = rng(today());
  const night = lastNight(s);
  const body = latestBody(s);
  const rd = readiness(s);
  const y = daysAgo(1);

  // Sleep
  if (night && night.totalMin < 390) {
    tips.push({
      id: 'sono-curto',
      tag: 'Sono',
      title: 'Noite curta. Protege a de hoje.',
      body: `Dormiste ${Math.floor(night.totalMin / 60)}h${String(night.totalMin % 60).padStart(2, '0')}. Treino suave, cafeína só até às 14h e luzes baixas uma hora antes de deitar.`,
    });
  }

  // Recovery after hard Strava day
  const hard = s.strava.find((a) => a.start.slice(0, 10) === y && (a.movingSec > 60 * 60 || (a.sufferScore ?? 0) > 80));
  if (hard) {
    tips.push({
      id: 'recup',
      tag: 'Recuperação',
      title: `Depois de "${hard.name}"`,
      body: 'Ontem foi exigente. Hoje privilegia mobilidade, uma caminhada leve e uma refeição com proteína e hidratos nas duas horas a seguir ao treino.',
    });
  }

  // Steps
  const act = s.activity.find((a) => a.date === y);
  if (act && act.steps < 6000) {
    tips.push({
      id: 'passos',
      tag: 'Movimento',
      title: `${act.steps.toLocaleString('pt-PT')} passos ontem`,
      body: 'Junta uma caminhada de 15 minutos depois do almoço. Ajuda a glicemia, a digestão e soma uns 2000 passos sem esforço.',
    });
  } else if (act && act.steps >= 10000) {
    tips.push({
      id: 'passos-bom',
      tag: 'Movimento',
      title: `${act.steps.toLocaleString('pt-PT')} passos ontem`,
      body: 'Excelente base de movimento. Mantém, e deixa o treino de hoje focar em força em vez de mais cardio.',
    });
  }

  // Strava gap
  const lastStrava = s.strava.map((a) => a.start.slice(0, 10)).sort().at(-1);
  if (s.strava.length && lastStrava && lastStrava < daysAgo(5)) {
    tips.push({
      id: 'strava-gap',
      tag: 'Movimento',
      title: 'Cinco dias sem atividade no Strava',
      body: 'Uma corrida leve ou caminhada rápida de 20 a 30 minutos, em ritmo de conversa, chega para retomar.',
    });
  }

  // Nutrition from scale data
  if (body) {
    const lo = Math.round(body.weightKg * 1.4);
    const hi = Math.round(body.weightKg * 1.6);
    tips.push({
      id: 'proteina',
      tag: 'Nutrição',
      title: `${lo} a ${hi} g de proteína hoje`,
      body: 'Para manter e construir músculo com treino de força. Divide por 3 ou 4 refeições, com 25 a 35 g em cada: ovos, iogurte grego, peixe, frango, leguminosas.',
    });
    const ml = Math.round((body.weightKg * 33) / 100) / 10;
    tips.push({
      id: 'agua',
      tag: 'Nutrição',
      title: `Cerca de ${ml.toLocaleString('pt-PT')} L de água`,
      body: 'Cerca de 33 ml por kg. Uma garrafa cheia antes do treino e outra até ao almoço resolvem metade.',
    });
  }

  // Body composition trends
  const fat = bodyTrend(s.body, 'fatPct');
  const muscle = bodyTrend(s.body, 'muscleKg');
  if (muscle && muscle.delta > 0.3 && !(fat && fat.delta > 0.5)) {
    tips.push({
      id: 'musculo-up',
      tag: 'Corpo',
      title: 'Massa muscular a subir',
      body: `+${muscle.delta.toFixed(1).replace('.', ',')} kg de massa muscular no último mês, em média semanal. O treino está a resultar.`,
    });
  } else if (fat && fat.delta < -0.5) {
    tips.push({
      id: 'gordura-down',
      tag: 'Corpo',
      title: 'Gordura corporal a descer',
      body: `${fat.delta.toFixed(1).replace('.', ',')} pontos percentuais no último mês, em média semanal. Ritmo saudável e sustentável.`,
    });
  }
  if (s.body.length >= 4) {
    const times = s.body.slice(-10).map((b) => (b.time ? Number(b.time.slice(0, 2)) : null)).filter((x): x is number => x !== null);
    if (times.length >= 4 && Math.max(...times) - Math.min(...times) >= 6) {
      tips.push({
        id: 'balanca-hora',
        tag: 'Corpo',
        title: 'Pesa-te sempre à mesma hora',
        body: 'A bioimpedância varia com a água no corpo. De manhã, depois da casa de banho e antes de comer ou beber, dá leituras comparáveis.',
      });
    }
  }

  // Training balance this week
  const mins = areaMinutes(s.sessions, 7);
  const weekSessions = s.sessions.filter((x) => x.date.slice(0, 10) >= daysAgo(6)).length;
  if (s.sessions.length && mins.gluteos + mins.pernas < 10 && weekSessions >= 2) {
    tips.push({
      id: 'inferior',
      tag: 'Hábito',
      title: 'Membros inferiores esquecidos',
      body: 'Esta semana quase não houve glúteos nem pernas. São os maiores músculos do corpo e os que mais rendem em força e metabolismo.',
    });
  }

  if (rd && rd.score >= 80 && !tips.some((t) => t.tag === 'Recuperação')) {
    tips.push({
      id: 'pronta',
      tag: 'Recuperação',
      title: 'O corpo está pronto',
      body: 'Sono e recuperação em dia. Bom dia para subir um pouco a intensidade ou escolher a versão de 20 minutos.',
    });
  }

  // Evergreen pool, rotates by date, used to always have at least three.
  const evergreen: Tip[] = [
    { id: 'eg-luz', tag: 'Sono', title: 'Luz da manhã', body: '10 minutos de luz natural logo de manhã ajudam a acertar o relógio biológico e a adormecer melhor à noite.' },
    { id: 'eg-fibra', tag: 'Nutrição', title: 'Metade do prato em vegetais', body: 'Fibra e volume ao almoço e jantar. Sacia mais com menos esforço.' },
    { id: 'eg-postura', tag: 'Hábito', title: 'Pausa de postura', body: 'A cada hora sentada, levanta-te um minuto: ombros para trás, 5 respirações profundas, 10 agachamentos.' },
    { id: 'eg-creatina', tag: 'Nutrição', title: 'Creatina, a mais estudada', body: '3 a 5 g por dia de creatina monohidratada é seguro para a maioria e ajuda força e recuperação. Fala com o teu médico se tiveres dúvidas.' },
    { id: 'eg-escadas', tag: 'Movimento', title: 'Escadas em vez de elevador', body: 'Pequenas subidas ao longo do dia contam como treino de glúteos e coração.' },
    { id: 'eg-ciclo', tag: 'Recuperação', title: 'Ouve o teu ciclo', body: 'Há semanas em que a força rende mais e outras em que a recuperação pede calma. Ajusta a duração do treino em vez de o saltar.' },
    { id: 'eg-jantar', tag: 'Sono', title: 'Jantar mais cedo', body: 'Terminar de comer 2 a 3 horas antes de deitar melhora a qualidade do sono profundo.' },
    { id: 'eg-cha', tag: 'Hábito', title: 'Ritual de fim de dia', body: 'Duche quente, chá sem cafeína, telemóvel fora do quarto. O corpo aprende a sequência.' },
  ];
  const shuffled = evergreen.map((t) => ({ t, k: r() })).sort((a, b) => a.k - b.k).map((x) => x.t);
  for (const t of shuffled) {
    if (tips.length >= 4) break;
    if (!tips.some((x) => x.tag === t.tag)) tips.push(t);
  }
  return tips.slice(0, 5);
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
