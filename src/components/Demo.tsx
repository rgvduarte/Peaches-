import { useEffect, useRef, useState } from 'react';
import { DEMOS, DEMO_FOR, type Demo, type FrontPose, type Joint, type Limb, type SidePose } from '../lib/demos';

const W = 140;
const H = 100;
const GROUND = 90;
const L = { torso: 27, neck: 2.5, head: 5.6, ua: 14, fa: 13, th: 20, sh: 20, ft: 6, hipW: 4.5, shW: 8 };
type P = { x: number; y: number };
type Pts = Record<Joint, P> & { shoulderF: P; hipF: P; shoulderN: P; hipN: P };

const rad = Math.PI / 180;
const dir = (a: number, len: number): P => ({ x: Math.sin(a * rad) * len, y: Math.cos(a * rad) * len });
const add = (a: P, b: P): P => ({ x: a.x + b.x, y: a.y + b.y });

function limbs(root: P, arm: Limb | undefined, len1: number, len2: number, len3?: number, footDefault = 90) {
  const a = arm ?? [0, 0];
  const j1 = add(root, dir(a[0], len1));
  const j2 = add(j1, dir(a[1], len2));
  const j3 = len3 ? add(j2, dir(a[2] ?? footDefault, len3)) : j2;
  return [j1, j2, j3] as const;
}

function solveSide(p: SidePose): Pts {
  const hip = { x: 0, y: 0 };
  const shoulder = add(hip, dir(p.t, L.torso));
  const head = add(shoulder, dir(p.t + (p.h ?? 0), L.neck + L.head));
  const [elbowN, wristN] = limbs(shoulder, p.an, L.ua, L.fa);
  const [elbowF, wristF] = limbs(shoulder, p.af, L.ua, L.fa);
  const [kneeN, ankleN, toeN] = limbs(hip, p.ln, L.th, L.sh, L.ft);
  const [kneeF, ankleF, toeF] = limbs(hip, p.lf, L.th, L.sh, L.ft);
  return { hip, shoulder, head, elbowN, wristN, elbowF, wristF, kneeN, ankleN, toeN, kneeF, ankleF, toeF, shoulderF: shoulder, hipF: hip, shoulderN: shoulder, hipN: hip };
}

function solveFront(p: FrontPose): Pts {
  const hip = { x: 0, y: 0 };
  const shoulder = add(hip, dir(p.t, L.torso));
  const perp = dir(p.t - 90, 1); // across the body
  const shoulderN = add(shoulder, { x: -perp.x * L.shW, y: -perp.y * L.shW });
  const shoulderF = add(shoulder, { x: perp.x * L.shW, y: perp.y * L.shW });
  const hipN = add(hip, { x: -perp.x * L.hipW, y: -perp.y * L.hipW });
  const hipF = add(hip, { x: perp.x * L.hipW, y: perp.y * L.hipW });
  const head = add(shoulder, dir(p.t + (p.h ?? 0), L.neck + L.head));
  const [elbowN, wristN] = limbs(shoulderN, p.ar, L.ua, L.fa);
  const [elbowF, wristF] = limbs(shoulderF, p.al, L.ua, L.fa);
  const [kneeN, ankleN] = limbs(hipN, p.lr, L.th, L.sh);
  const [kneeF, ankleF] = limbs(hipF, p.ll, L.th, L.sh);
  const toeN = add(ankleN, { x: 3.5, y: 0 });
  const toeF = add(ankleF, { x: -3.5, y: 0 });
  return { hip, shoulder, head, elbowN, wristN, elbowF, wristF, kneeN, ankleN, toeN, kneeF, ankleF, toeF, shoulderF, hipF, shoulderN, hipN };
}

function lerpLimb(a: Limb, b: Limb, u: number): Limb {
  const out: number[] = [];
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const x = a[i] ?? (i === 2 ? 90 : 0);
    const y = b[i] ?? (i === 2 ? 90 : 0);
    out.push(x + (y - x) * u);
  }
  return out as Limb;
}

function lerpPose<T extends SidePose | FrontPose>(a: T, b: T, u: number): T {
  const out: Record<string, unknown> = {};
  for (const k of Object.keys(a)) {
    const va = (a as unknown as Record<string, unknown>)[k];
    const vb = (b as unknown as Record<string, unknown>)[k];
    if (Array.isArray(va)) out[k] = lerpLimb(va as Limb, vb as Limb, u);
    else out[k] = (va as number) + (((vb as number) ?? 0) - (va as number)) * u;
  }
  if ((b as { h?: number }).h !== undefined && out.h === undefined) out.h = (b as { h?: number }).h! * u;
  return out as T;
}

function place(demo: Demo, pts: Pts): Pts {
  const anchor = demo.anchor ?? (demo.view === 'side' ? 'ankleN' : 'hip');
  let dy: number;
  if (demo.pinY !== undefined) dy = GROUND - demo.pinY - pts[anchor].y;
  else {
    const lowest = Math.max(...(Object.values(pts) as P[]).map((p) => p.y), pts.head.y + L.head - 1.5);
    dy = GROUND - 1.5 - lowest;
  }
  const dx = W / 2 - pts[anchor].x; // the anchor joint stays put horizontally
  const out = {} as Pts;
  for (const [k, p] of Object.entries(pts) as [keyof Pts, P][]) out[k] = { x: p.x + dx, y: p.y + dy };
  return out;
}

function poseAt(demo: Demo, t: number) {
  const n = demo.frames.length;
  const f = (t % demo.ms) / demo.ms * n;
  const i = Math.floor(f);
  const u = f - i;
  const e = (1 - Math.cos(Math.PI * u)) / 2;
  const a = demo.frames[i % n];
  const b = demo.frames[(i + 1) % n];
  return lerpPose(a as SidePose, b as SidePose, e);
}

const NEAR = '#4b3429';
const FAR = '#c4a18c';
const SKIN_STROKE = 5.2;

function Figure({ demo, t }: { demo: Demo; t: number }) {
  const solve = demo.view === 'side' ? (p: SidePose | FrontPose) => solveSide(p as SidePose) : (p: SidePose | FrontPose) => solveFront(p as FrontPose);
  const first = solve(demo.frames[0]);
  const raw = solve(poseAt(demo, t));
  const j = place(demo, raw);
  const seg = (pts: P[], color: string, w = SKIN_STROKE) => (
    <polyline points={pts.map((p) => `${p.x.toFixed(2)},${p.y.toFixed(2)}`).join(' ')} fill="none" stroke={color} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" />
  );
  const front = demo.view === 'front';
  const farColor = front ? NEAR : FAR;
  const props = demo.props ?? [];
  const firstPlaced = place(demo, first);

  return (
    <g>
      {props.map((pr, i) => {
        if (pr.k === 'treadmill')
          return (
            <g key={i}>
              <rect x={W / 2 - 34} y={GROUND - 1} width={68} height={5} rx={2.5} fill="#d9c7b8" />
              <line x1={W / 2 + 30} y1={GROUND - 1} x2={W / 2 + 38} y2={GROUND - 46} stroke="#bfa898" strokeWidth={2.4} strokeLinecap="round" />
              <rect x={W / 2 + 33} y={GROUND - 52} width={12} height={6} rx={2} fill="#bfa898" />
            </g>
          );
        if (pr.k === 'wall') return <line key={i} x1={pr.x} y1={GROUND} x2={pr.x} y2={14} stroke="#d2bfb1" strokeWidth={2} />;
        if (pr.k === 'box') {
          const p = firstPlaced[pr.under];
          const top = p.y + 2.6;
          return <rect key={i} x={p.x - pr.w / 2 + (pr.dx ?? 0)} y={top} width={pr.w} height={Math.max(2, GROUND - top)} rx={2.5} fill="#e2d2c4" stroke="#cdb7a7" strokeWidth={1} />;
        }
        return null;
      })}
      {/* far side */}
      {seg([j.hipF, j.kneeF, j.ankleF, j.toeF], farColor)}
      {seg([front ? j.shoulderF : j.shoulder, j.elbowF, j.wristF], farColor)}
      {/* torso and head */}
      {front ? (
        <>
          {seg([j.hipN, j.hipF], NEAR, 6.5)}
          {seg([j.shoulderN, j.shoulderF], NEAR, 6.5)}
          {seg([j.hip, j.shoulder], NEAR, 9)}
        </>
      ) : (
        seg([j.hip, j.shoulder], NEAR, 9)
      )}
      <circle cx={j.head.x} cy={j.head.y} r={L.head} fill={NEAR} />
      {/* near side */}
      {seg([j.hipN, j.kneeN, j.ankleN, j.toeN], NEAR)}
      {seg([front ? j.shoulderN : j.shoulder, j.elbowN, j.wristN], NEAR)}
      {props.map((pr, i) => {
        if (pr.k === 'kb') {
          const p = j[pr.at];
          return (
            <g key={`kb${i}`}>
              <path d={`M${p.x - 3},${p.y + 1.5} q3,-6 6,0`} fill="none" stroke="#2a2320" strokeWidth={1.6} />
              <circle cx={p.x} cy={p.y + 5.5} r={4.6} fill="#2a2320" />
            </g>
          );
        }
        if (pr.k === 'band') return <line key={`b${i}`} x1={j[pr.a].x} y1={j[pr.a].y} x2={j[pr.b].x} y2={j[pr.b].y} stroke="#e08f6b" strokeWidth={1.8} strokeLinecap="round" />;
        if (pr.k === 'bandFix') return <line key={`b${i}`} x1={pr.x} y1={pr.y} x2={j[pr.at].x} y2={j[pr.at].y} stroke="#e08f6b" strokeWidth={1.8} strokeLinecap="round" />;
        return null;
      })}
    </g>
  );
}

const reduceMotion = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

export function hasDemo(exerciseId: string) {
  return Boolean(DEMO_FOR[exerciseId] && DEMOS[DEMO_FOR[exerciseId]]);
}

/** Looping, code-drawn demonstration of an exercise. */
/** Static frame for the review gallery. */
export function DemoFrame({ demoKey, t }: { demoKey: string; t: number }) {
  const demo = DEMOS[demoKey];
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', display: 'block' }}>
      <line x1={8} y1={GROUND + 0.5} x2={W - 8} y2={GROUND + 0.5} stroke="#d8c6b8" strokeWidth={1} />
      <Figure demo={demo} t={t} />
    </svg>
  );
}

export function ExerciseDemo({ id, paused = false, style }: { id: string; paused?: boolean; style?: React.CSSProperties }) {
  const demo = DEMOS[DEMO_FOR[id]];
  const [t, setT] = useState(0);
  const start = useRef(performance.now());
  useEffect(() => {
    start.current = performance.now();
    setT(0);
  }, [id]);
  useEffect(() => {
    if (!demo || paused || reduceMotion) return;
    let raf = 0;
    const tick = (now: number) => {
      setT(now - start.current);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [demo, paused]);
  if (!demo) return null;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', ...style }} role="img" aria-label="Demonstração do exercício">
      <line x1={8} y1={GROUND + 0.5} x2={W - 8} y2={GROUND + 0.5} stroke="#d8c6b8" strokeWidth={1} strokeLinecap="round" />
      <Figure demo={demo} t={reduceMotion ? demo.ms / (demo.frames.length * 2) : t} />
    </svg>
  );
}
