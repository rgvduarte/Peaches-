import { unzipSync, strFromU8 } from 'fflate';
import type { ActivityDay, BodyEntry, HeartDay, SleepEntry } from './types';
import { isoDate } from './dates';

/**
 * Zepp (Amazfit) does not offer a public API for personal data. The supported route is the
 * account data export: Zepp app > Perfil > Definições > Conta > Exportar dados.
 * You receive a .zip (sometimes password-protected) with CSV folders such as
 * BODY, SLEEP, ACTIVITY and HEARTRATE_AUTO. We detect each CSV by its header, not its name.
 */

export interface ZeppImport {
  body: BodyEntry[];
  sleep: SleepEntry[];
  activity: ActivityDay[];
  heart: HeartDay[];
  files: { name: string; kind: string; rows: number }[];
}

function parseCsv(text: string): Record<string, string>[] {
  const lines = text.replace(/^﻿/, '').split(/\r?\n/).filter((l) => l.trim().length);
  if (lines.length < 2) return [];
  const split = (l: string) => {
    const out: string[] = [];
    let cur = '';
    let q = false;
    for (let i = 0; i < l.length; i++) {
      const c = l[i];
      if (c === '"') {
        if (q && l[i + 1] === '"') {
          cur += '"';
          i++;
        } else q = !q;
      } else if (c === ',' && !q) {
        out.push(cur);
        cur = '';
      } else cur += c;
    }
    out.push(cur);
    return out.map((x) => x.trim());
  };
  const head = split(lines[0]).map((h) => h.toLowerCase());
  return lines.slice(1).map((l) => {
    const cells = split(l);
    const row: Record<string, string> = {};
    head.forEach((h, i) => (row[h] = cells[i] ?? ''));
    return row;
  });
}

const num = (v: string | undefined) => {
  if (v === undefined || v === '' || v.toLowerCase() === 'null') return undefined;
  const n = Number(v.replace(',', '.'));
  return Number.isFinite(n) ? n : undefined;
};

function parseWhen(v: string): { date: string; time?: string } | null {
  if (!v) return null;
  if (/^\d{10,13}$/.test(v)) {
    const ms = v.length === 13 ? Number(v) : Number(v) * 1000;
    const d = new Date(ms);
    return { date: isoDate(d), time: `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}` };
  }
  // "2024-03-02 07:41:10+0000" or ISO
  const iso = v.replace(' ', 'T').replace(/([+-]\d{2})(\d{2})$/, '$1:$2');
  const d = new Date(iso);
  if (!Number.isNaN(d.getTime()) && /[T ]\d{2}:\d{2}/.test(v)) {
    return { date: isoDate(d), time: `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}` };
  }
  const m = v.match(/^(\d{4}-\d{2}-\d{2})/);
  return m ? { date: m[1] } : null;
}

type Kind = 'body' | 'sleep' | 'activity' | 'heart' | 'unknown';

function detect(headers: string[]): Kind {
  const h = new Set(headers);
  if (h.has('weight') && (h.has('fatrate') || h.has('bmi') || h.has('time'))) return 'body';
  if (h.has('deepsleeptime') || h.has('shallowsleeptime')) return 'sleep';
  if (h.has('steps') && h.has('date')) return 'activity';
  if (h.has('heartrate') && (h.has('time') || h.has('date'))) return 'heart';
  return 'unknown';
}

export function parseZeppCsv(name: string, text: string, out: ZeppImport) {
  const rows = parseCsv(text);
  if (!rows.length) return;
  const kind = detect(Object.keys(rows[0]));
  out.files.push({ name, kind, rows: rows.length });

  if (kind === 'body') {
    for (const r of rows) {
      const when = parseWhen(r.time ?? r.date ?? '');
      const w = num(r.weight);
      if (!when || !w || w < 20 || w > 300) continue;
      const muscleRaw = num(r.musclerate ?? r.muscle);
      let muscleKg: number | undefined;
      let musclePct: number | undefined;
      if (muscleRaw !== undefined && muscleRaw > 0) {
        // Zepp reports total muscle mass in kg under "muscleRate". Guard for exports that use %.
        if (muscleRaw > w * 0.55 || muscleRaw > 100) muscleKg = muscleRaw;
        else musclePct = muscleRaw;
      }
      if (muscleKg && !musclePct) musclePct = (muscleKg / w) * 100;
      out.body.push({
        date: when.date,
        time: when.time,
        weightKg: w,
        fatPct: num(r.fatrate) || undefined,
        muscleKg,
        musclePct,
        waterPct: num(r.bodywaterrate) || undefined,
        visceral: num(r.visceralfat) || undefined,
        bmr: num(r.metabolism) || undefined,
        boneKg: num(r.bonemass) || undefined,
        source: 'zepp',
      });
    }
  } else if (kind === 'sleep') {
    for (const r of rows) {
      const when = parseWhen(r.date ?? '');
      if (!when) continue;
      const deep = num(r.deepsleeptime) ?? 0;
      const light = num(r.shallowsleeptime) ?? 0;
      const rem = num(r.remtime) ?? 0;
      const awake = num(r.waketime) ?? 0;
      const total = deep + light + rem;
      if (total < 60) continue;
      out.sleep.push({ date: when.date, totalMin: Math.round(total), deepMin: deep, lightMin: light, remMin: rem || undefined, awakeMin: awake });
    }
  } else if (kind === 'activity') {
    for (const r of rows) {
      const when = parseWhen(r.date ?? '');
      const steps = num(r.steps);
      if (!when || steps === undefined) continue;
      out.activity.push({ date: when.date, steps: Math.round(steps), calories: num(r.calories) });
    }
  } else if (kind === 'heart') {
    const byDay = new Map<string, number[]>();
    for (const r of rows) {
      const when = parseWhen(r.date ? `${r.date}${r.time ? ' ' + r.time : ''}` : r.time ?? '');
      const hr = num(r.heartrate);
      if (!when || !hr || hr < 30 || hr > 220) continue;
      const arr = byDay.get(when.date) ?? [];
      arr.push(hr);
      byDay.set(when.date, arr);
    }
    for (const [date, xs] of byDay) {
      if (xs.length < 10) continue;
      xs.sort((a, b) => a - b);
      // Resting HR estimate: 10th percentile of the day's automatic readings.
      out.heart.push({ date, restingHr: Math.round(xs[Math.floor(xs.length * 0.1)]) });
    }
  }
}

export async function importZeppFiles(files: File[]): Promise<ZeppImport> {
  const out: ZeppImport = { body: [], sleep: [], activity: [], heart: [], files: [] };
  for (const f of files) {
    const lower = f.name.toLowerCase();
    if (lower.endsWith('.zip')) {
      const buf = new Uint8Array(await f.arrayBuffer());
      let entries: Record<string, Uint8Array>;
      try {
        entries = unzipSync(buf);
      } catch {
        throw new Error(
          'Este zip está protegido por palavra-passe. Abre-o no telemóvel ou computador com a palavra-passe que a Zepp mostrou, e carrega aqui os ficheiros .csv.',
        );
      }
      for (const [name, data] of Object.entries(entries)) {
        if (name.toLowerCase().endsWith('.csv')) parseZeppCsv(name, strFromU8(data), out);
      }
    } else if (lower.endsWith('.csv')) {
      parseZeppCsv(f.name, await f.text(), out);
    }
  }
  return out;
}

export function mergeByDate<T extends { date: string; time?: string }>(existing: T[], incoming: T[]): T[] {
  const key = (x: T) => `${x.date}|${x.time ?? ''}`;
  const map = new Map(existing.map((x) => [key(x), x]));
  for (const x of incoming) map.set(key(x), x);
  return [...map.values()].sort((a, b) => key(a).localeCompare(key(b)));
}
