export type Area = 'gluteos' | 'pernas' | 'core' | 'superior' | 'cardio' | 'mobilidade';
export type Equipment = 'tapete' | 'banda' | 'kettlebell' | 'passadeira';
export type Goal = 'tonificar' | 'forca' | 'energia' | 'postura' | 'perder_gordura' | 'mobilidade';
export type Feel = 'leve' | 'certo' | 'duro';
export type Constraint = 'joelhos' | 'lombar' | 'sem_saltos' | 'pulsos';

export interface Profile {
  name: string;
  goals: Goal[];
  focus: Area[]; // preferred areas; empty = Peaches decides
  minutes: 10 | 15 | 20;
  level: number; // 1..5, float, adapts after each session
  equipment: Equipment[];
  constraints: Constraint[];
  heightCm?: number;
  birthYear?: number;
  onboarded: boolean;
}

export interface SessionLog {
  id: string;
  date: string; // ISO datetime
  plannedMin: number;
  actualSec: number;
  focus: Area[];
  title: string;
  moves: number;
  exerciseIds?: string[];
  feel?: Feel;
  completed: boolean;
  strava?: { status: 'pending' | 'linked' | 'created' | 'error'; id?: number };
}

export interface BodyEntry {
  date: string; // YYYY-MM-DD
  time?: string; // HH:MM
  weightKg: number;
  fatPct?: number;
  musclePct?: number;
  muscleKg?: number;
  waterPct?: number;
  visceral?: number;
  bmr?: number;
  boneKg?: number;
  source: 'zepp' | 'manual';
}

export interface SleepEntry {
  date: string; // night ending on this date
  totalMin: number;
  deepMin?: number;
  remMin?: number;
  lightMin?: number;
  awakeMin?: number;
}

export interface ActivityDay {
  date: string;
  steps: number;
  calories?: number;
}

export interface HeartDay {
  date: string;
  restingHr: number;
}

export interface StravaActivity {
  id: number;
  name: string;
  sport: string;
  start: string; // local ISO
  movingSec: number;
  distanceM: number;
  avgHr?: number;
  maxHr?: number;
  sufferScore?: number;
  elevationM?: number;
}

export type Energy = 'baixa' | 'normal' | 'alta';

export interface CheckIn {
  date: string;
  energy: Energy;
  sore: boolean; // muscle soreness from previous training
}

export interface AppState {
  version: 1;
  profile: Profile;
  sessions: SessionLog[];
  body: BodyEntry[];
  sleep: SleepEntry[];
  activity: ActivityDay[];
  heart: HeartDay[];
  strava: StravaActivity[];
  checkins: CheckIn[];
  stravaAthlete?: { name: string; avatar?: string };
  lastStravaSync?: string;
  lastZeppImport?: string;
  todayFocus?: { date: string; areas: Area[] };
  updatedAt: string;
}

export interface Exercise {
  id: string;
  name: string;
  kind: 'aquecimento' | 'forca' | 'cardio' | 'mobilidade' | 'alongamento' | 'passadeira';
  areas: Area[];
  equipment?: Equipment; // required equipment
  impact: 'baixo' | 'alto';
  difficulty: 1 | 2 | 3;
  sides?: boolean; // unilateral: switch side halfway
  cues: string[];
  avoid?: Constraint[];
}

export interface Step {
  exercise: Exercise;
  seconds: number;
  rest: number;
  block: string; // "Aquecimento", "Bloco 1", ...
  round?: string; // "Ronda 1/2"
}

export interface Workout {
  title: string;
  subtitle: string;
  areas: Area[];
  minutes: number;
  format: string;
  intensity: 'suave' | 'moderada' | 'intensa';
  steps: Step[];
  totalSec: number;
}
