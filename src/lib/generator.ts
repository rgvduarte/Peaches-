import { EXERCISES, AREA_LABEL } from './exercises';
import type { Area, Exercise, Profile, SessionLog, Step, Workout, StravaActivity } from './types';
import { daysAgo, isoDate } from './dates';

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function rng(seed: string) {
  let a = hash(seed);
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle<T>(arr: T[], r: () => number): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function allowed(ex: Exercise, p: Profile, maxDifficulty: number, lowImpactOnly: boolean): boolean {
  if (ex.equipment && !p.equipment.includes(ex.equipment)) return false;
  if (ex.avoid?.some((c) => p.constraints.includes(c))) return false;
  if (ex.difficulty > maxDifficulty) return false;
  if (lowImpactOnly && ex.impact === 'alto') return false;
  return true;
}

const GOAL_AREAS: Record<string, Area[]> = {
  tonificar: ['gluteos', 'pernas', 'core', 'superior'],
  forca: ['pernas', 'gluteos', 'superior'],
  energia: ['cardio', 'core'],
  postura: ['superior', 'core', 'mobilidade'],
  perder_gordura: ['cardio', 'pernas', 'gluteos'],
  mobilidade: ['mobilidade'],
};

export function areaMinutes(sessions: SessionLog[], days: number): Record<Area, number> {
  const out: Record<Area, number> = { gluteos: 0, pernas: 0, core: 0, superior: 0, cardio: 0, mobilidade: 0 };
  const since = daysAgo(days);
  for (const s of sessions) {
    if (s.date.slice(0, 10) < since) continue;
    const share = s.actualSec / 60 / Math.max(1, s.focus.length);
    for (const a of s.focus) out[a] += share;
  }
  return out;
}

/** Peaches decides today's focus: goals, what has been neglected, and yesterday's load. */
export function autoAreas(p: Profile, sessions: SessionLog[], strava: StravaActivity[], readiness: number | null, today = new Date()): { areas: Area[]; reason: string } {
  if (readiness !== null && readiness < 45) {
    return { areas: ['mobilidade', 'core'], reason: 'Recuperação: o corpo pediu um dia mais leve.' };
  }
  const yesterday = isoDate(new Date(today.getTime() - 864e5));
  const hardCardioYesterday = strava.some(
    (a) => a.start.slice(0, 10) === yesterday && (a.movingSec > 45 * 60 || (a.sufferScore ?? 0) > 60),
  );
  const weights: Record<Area, number> = { gluteos: 1, pernas: 1, core: 1, superior: 1, cardio: 0.6, mobilidade: 0.5 };
  const goals = p.goals.length ? p.goals : ['tonificar'];
  for (const g of goals) for (const a of GOAL_AREAS[g] ?? []) weights[a] += 1;
  for (const a of p.focus) weights[a] += 1.5;
  const recent = areaMinutes(sessions, 7);
  const last = sessions[sessions.length - 1];
  const lastWasYesterday = last && last.date.slice(0, 10) === yesterday;
  const scored = (Object.keys(weights) as Area[]).map((a) => {
    let s = weights[a] - recent[a] / 12;
    if (lastWasYesterday && last.focus.includes(a) && a !== 'mobilidade' && a !== 'core') s -= 2;
    if (hardCardioYesterday && (a === 'cardio' || a === 'pernas')) s -= 2;
    return { a, s };
  });
  scored.sort((x, y) => y.s - x.s);
  let areas = [scored[0].a, scored[1].a];
  if (areas.includes('mobilidade') && areas.includes('cardio')) areas = [scored[0].a, scored[2].a];
  let reason = 'Escolhido pelos teus objetivos e pelo que treinaste menos esta semana.';
  if (hardCardioYesterday) reason = 'Ontem houve cardio forte no Strava, por isso hoje poupamos as pernas.';
  else if (lastWasYesterday) reason = `Ontem foi ${last.focus.map((f) => AREA_LABEL[f].toLowerCase()).join(' e ')}. Hoje equilibramos.`;
  return { areas, reason };
}

interface GenInput {
  profile: Profile;
  areas: Area[];
  readiness: number | null;
  date: string;
  salt?: number;
  recent?: SessionLog[];
}

const TIMINGS: [number, number][] = [
  [30, 30],
  [35, 25],
  [40, 20],
  [45, 15],
  [50, 10],
];

export function generateWorkout({ profile, areas, readiness, date, salt = 0, recent = [] }: GenInput): Workout {
  const r = rng(`${date}|${areas.join(',')}|${salt}`);
  const total = profile.minutes * 60;
  let level = profile.level;
  if (readiness !== null) {
    if (readiness < 45) level -= 1;
    else if (readiness < 60) level -= 0.5;
    else if (readiness > 82) level += 0.3;
  }
  level = Math.min(5, Math.max(1, level));
  const intensity: Workout['intensity'] = level < 2.2 ? 'suave' : level < 3.6 ? 'moderada' : 'intensa';
  const maxDiff = level < 2 ? 1 : level < 3.4 ? 2 : 3;
  const lowImpact = intensity === 'suave' || profile.constraints.includes('sem_saltos') || profile.constraints.includes('joelhos');
  const used = new Set<string>();
  // Avoid repeating the exact moves of the previous session.
  const lastIds = new Set<string>(recent.length ? recent[recent.length - 1].exerciseIds ?? [] : []);

  const steps: Step[] = [];
  const onlyMobility = areas.length === 1 && areas[0] === 'mobilidade';

  // Warm-up
  const warmCount = profile.minutes === 10 ? 3 : 4;
  const warmPool = shuffle(EXERCISES.filter((e) => e.kind === 'aquecimento' && allowed(e, profile, 3, true)), r);
  const warm = pickByAreas(warmPool, areas, warmCount, r);
  for (const ex of warm) {
    used.add(ex.id);
    steps.push({ exercise: ex, seconds: 30, rest: 0, block: 'Aquecimento' });
  }

  // Cool-down
  const coolCount = profile.minutes === 10 ? 2 : 3;
  const coolPool = shuffle(EXERCISES.filter((e) => e.kind === 'alongamento' && allowed(e, profile, 3, true)), r);
  const cool = pickByAreas(coolPool, areas, coolCount, r);
  const coolSec = cool.length * 30;
  const warmSec = warm.length * 30;
  const mainSec = total - warmSec - coolSec;

  let format: string;
  if (onlyMobility) {
    const pool = shuffle(
      EXERCISES.filter((e) => (e.kind === 'mobilidade' || e.kind === 'alongamento') && !used.has(e.id) && allowed(e, profile, 3, true)),
      r,
    );
    const n = Math.max(1, Math.floor(mainSec / 45));
    const chosen = pool.slice(0, n);
    while (chosen.length < n) chosen.push(pool[chosen.length % pool.length]);
    for (const ex of chosen) steps.push({ exercise: ex, seconds: 45, rest: 0, block: 'Fluxo' });
    format = 'Fluxo contínuo, 45s por posição';
  } else {
    const [work, rest] = TIMINGS[Math.round(level) - 1];
    const slot = work + rest;
    // Pick moves x rounds that best fill the main block; extra seconds become rest between rounds.
    let best = { moves: 4, rounds: 2, score: Infinity };
    for (let m = 3; m <= 6; m++) {
      for (let k = 1; k <= 4; k++) {
        const base = k * m * slot - rest;
        const slack = mainSec - base;
        if (slack < 0) continue;
        const absorbed = Math.min(slack, (k - 1) * 40);
        const left = slack - absorbed;
        const finisher = left >= 25 ? Math.min(75, left) : 0;
        const miss = left - finisher;
        const score = miss + (k === 1 ? 120 : 0) + (k === 4 ? 30 : 0) + (m === 3 || m === 6 ? 15 : 0);
        if (score < best.score) best = { moves: m, rounds: k, score };
      }
    }
    const { moves, rounds } = best;
    const wantsCardio =
      !areas.includes('cardio') && intensity !== 'suave' && profile.goals.some((g) => g === 'perder_gordura' || g === 'energia');
    const pool = shuffle(
      EXERCISES.filter(
        (e) => (e.kind === 'forca' || e.kind === 'cardio') && !used.has(e.id) && !lastIds.has(e.id) && allowed(e, profile, maxDiff, lowImpact),
      ),
      r,
    );
    const chosen = pickByAreas(pool, areas, wantsCardio ? moves - 1 : moves, r);
    if (wantsCardio) {
      const c = pool.find((e) => e.kind === 'cardio' && !chosen.includes(e));
      if (c) chosen.push(c);
    }
    const slack = mainSec - (rounds * chosen.length * slot - rest);
    const roundRest = rounds > 1 ? Math.min(40, Math.floor(slack / (rounds - 1))) : 0;
    for (let k = 0; k < rounds; k++) {
      for (let i = 0; i < chosen.length; i++) {
        const endOfRound = i === chosen.length - 1;
        const last = k === rounds - 1 && endOfRound;
        steps.push({
          exercise: chosen[i],
          seconds: work,
          rest: last ? 0 : endOfRound ? Math.max(rest, roundRest + rest) : rest,
          block: 'Circuito',
          round: `Ronda ${k + 1} de ${rounds}`,
        });
      }
    }
    const usedSec = rounds * chosen.length * slot - rest + (rounds - 1) * roundRest;
    const leftover = mainSec - usedSec;
    // Final hold so the session lands on the minute.
    if (leftover >= 25) {
      const finisherPool = EXERCISES.filter(
        (e) => e.kind === 'forca' && !e.sides && allowed(e, profile, maxDiff, lowImpact) && e.areas.some((a) => areas.includes(a)),
      );
      const fin = finisherPool.find((e) => !chosen.includes(e)) ?? chosen[0];
      const gap = Math.min(15, leftover - 25);
      steps[steps.length - 1].rest = gap;
      steps.push({ exercise: fin, seconds: Math.min(75, leftover - gap), rest: 0, block: 'Final' });
    }
    format = `Circuito ${work}/${rest} · ${rounds} ${rounds === 1 ? 'ronda' : 'rondas'}`;
  }

  for (const ex of cool) steps.push({ exercise: ex, seconds: 30, rest: 0, block: 'Retorno à calma' });

  const totalSec = steps.reduce((s, x) => s + x.seconds + x.rest, 0);
  const title = areas.map((a) => AREA_LABEL[a]).join(' + ');
  const subtitle =
    intensity === 'suave' ? 'Ritmo suave, foco em técnica e respiração' : intensity === 'moderada' ? 'Ritmo firme, sem pressa' : 'Ritmo forte, descansos curtos';
  return { title, subtitle, areas, minutes: Math.round(totalSec / 60), format, intensity, steps, totalSec };
}

/** Round-robin across requested areas so every chosen area is represented. */
function pickByAreas(pool: Exercise[], areas: Area[], n: number, r: () => number): Exercise[] {
  const out: Exercise[] = [];
  const order = shuffle(areas.length ? areas : (['gluteos', 'core'] as Area[]), r);
  let guard = 0;
  while (out.length < n && guard < 200) {
    guard++;
    const area = order[out.length % order.length];
    const hit = pool.find((e) => !out.includes(e) && e.areas.includes(area));
    const any = hit ?? pool.find((e) => !out.includes(e) && e.areas.some((a) => areas.includes(a))) ?? pool.find((e) => !out.includes(e));
    if (!any) break;
    out.push(any);
  }
  return out;
}

export function adaptLevel(level: number, feel: 'leve' | 'certo' | 'duro'): number {
  const next = feel === 'leve' ? level + 0.35 : feel === 'certo' ? level + 0.1 : level - 0.3;
  return Math.round(Math.min(5, Math.max(1, next)) * 100) / 100;
}
