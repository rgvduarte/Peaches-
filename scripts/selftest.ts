// Sanity checks for the workout generator and the Zepp CSV importer. Run: npm test
import { generateWorkout, autoAreas, adaptLevel } from '../src/lib/generator';
import { parseZeppCsv, type ZeppImport } from '../src/lib/zepp';
import { emptyState } from '../src/lib/store';
import { readiness, dailyTips } from '../src/lib/insights';
import type { Area, Profile } from '../src/lib/types';
import { daysAgo, today } from '../src/lib/dates';

let fails = 0;
const check = (ok: boolean, msg: string) => {
  if (!ok) {
    fails++;
    console.error('FAIL', msg);
  }
};

const base: Profile = emptyState().profile;
const areaSets: Area[][] = [['gluteos'], ['gluteos', 'core'], ['superior', 'cardio'], ['mobilidade'], ['pernas', 'gluteos', 'core'], ['cardio']];
const equipSets = [[], ['tapete'], ['tapete', 'banda', 'halteres']] as Profile['equipment'][];
let n = 0;
for (const minutes of [10, 15, 20] as const)
  for (const level of [1, 1.6, 2.5, 3.3, 4.2, 5])
    for (const areas of areaSets)
      for (const equipment of equipSets)
        for (const constraints of [[], ['joelhos', 'pulsos']] as Profile['constraints'][])
          for (const rd of [null, 30, 70, 90]) {
            const w = generateWorkout({ profile: { ...base, minutes, level, equipment, constraints }, areas, readiness: rd, date: '2026-12-04' });
            n++;
            const diff = Math.abs(w.totalSec - minutes * 60);
            check(diff <= 60, `duration ${w.totalSec}s vs ${minutes}min (${areas} L${level} ${equipment} rd${rd})`);
            check(w.steps.every((s) => !s.exercise.equipment || equipment.includes(s.exercise.equipment)), `equipment leak ${areas}`);
            check(w.steps.every((s) => !s.exercise.avoid?.some((c) => constraints.includes(c))), `constraint leak ${areas}`);
            check(w.steps.every((s) => s.seconds > 0 && s.rest >= 0), 'bad step timing');
            if (!areas.includes('mobilidade')) {
              const main = w.steps.filter((s) => s.block === 'Circuito');
              check(main.length > 0, `no main block ${areas} ${equipment} ${constraints}`);
            }
          }
console.log(`generator: ${n} combinations checked`);

check(adaptLevel(2, 'leve') > 2 && adaptLevel(2, 'duro') < 2 && adaptLevel(5, 'leve') === 5, 'adaptLevel');

// Zepp CSV
const out: ZeppImport = { body: [], sleep: [], activity: [], heart: [], files: [] };
parseZeppCsv('BODY.csv', 'time,weight,height,bmi,fatRate,bodyWaterRate,boneMass,metabolism,muscleRate,visceralFat,impedance\n2026-11-20 07:12:00+0000,61.4,168,21.8,27.1,52.3,2.4,1340,42.6,5,520\n2026-11-27 07:05:00+0000,61.0,168,21.6,26.6,52.8,2.4,1338,42.9,5,515\n', out);
parseZeppCsv('SLEEP.csv', 'date,deepSleepTime,shallowSleepTime,wakeTime,start,stop,REMTime,naps\n2026-12-03,95,260,12,2026-12-02 23:30:00+0000,2026-12-03 07:10:00+0000,85,\n', out);
parseZeppCsv('ACTIVITY.csv', 'date,steps,distance,runDistance,calories\n2026-12-03,5400,3900,0,210\n', out);
const hrRows = Array.from({ length: 40 }, (_, i) => `2026-12-03,${String(i % 24).padStart(2, '0')}:00,${58 + (i % 20)}`).join('\n');
parseZeppCsv('HR.csv', 'date,time,heartRate\n' + hrRows, out);
check(out.body.length === 2 && out.body[0].muscleKg === 42.6 && out.body[0].fatPct === 27.1, 'body parse ' + JSON.stringify(out.body[0]));
check(out.sleep.length === 1 && out.sleep[0].totalMin === 440, 'sleep parse ' + JSON.stringify(out.sleep));
check(out.activity[0]?.steps === 5400, 'activity parse');
check(out.heart.length === 1 && out.heart[0].restingHr >= 58 && out.heart[0].restingHr <= 62, 'heart parse ' + JSON.stringify(out.heart));

// Insights on a realistic state
const s = emptyState();
s.sleep = Array.from({ length: 10 }, (_, i) => ({ date: daysAgo(i), totalMin: i === 0 ? 350 : 450, deepMin: 80 }));
s.heart = Array.from({ length: 10 }, (_, i) => ({ date: daysAgo(i), restingHr: i === 0 ? 64 : 58 }));
s.body = out.body;
s.activity = [{ date: daysAgo(1), steps: 4200 }];
const r = readiness(s);
check(r !== null && r.score < 70, 'readiness should drop after short night + high HR: ' + r?.score);
const tips = dailyTips(s);
check(tips.length >= 3 && tips.some((t) => t.id === 'sono-curto') && tips.some((t) => t.id === 'proteina'), 'tips ' + tips.map((t) => t.id));
const auto = autoAreas(s.profile, s.sessions, s.strava, 30);
check(auto.areas.includes('mobilidade'), 'low readiness should pick mobility');
check(today().length === 10, 'today');

if (fails) {
  console.error(`${fails} failures`);
  process.exit(1);
}
console.log('all checks passed');
