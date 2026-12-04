import { createPortal } from 'react-dom';
import { useEffect, useId, type ReactNode } from 'react';

export function PeachMark({ size = 22 }: { size?: number }) {
  const id = useId();
  return (
    <svg viewBox="0 0 32 32" width={size} height={size} aria-hidden="true">
      <defs>
        <radialGradient id={`pg${id}`} cx="35%" cy="30%" r="75%">
          <stop offset="0%" stopColor="#ffe0cc" />
          <stop offset="55%" stopColor="#f2a989" />
          <stop offset="100%" stopColor="#d9805d" />
        </radialGradient>
      </defs>
      <path d="M16 7c5.8 0 11 4.3 11 10.6C27 24 22.2 29 16 29S5 24 5 17.6C5 11.3 10.2 7 16 7Z" fill={`url(#pg${id})`} />
      <path d="M16 8.5c-1.6 3.4-1.6 13.6 0 19.5" stroke="#c4704f" strokeOpacity=".35" strokeWidth="1" fill="none" />
      <path d="M16.4 7.6C17.5 4.6 20.6 3 24.2 3.4c-.8 3.3-3.8 5-7.8 4.2Z" fill="#5e4536" />
    </svg>
  );
}

export function Ambient() {
  return (
    <div className="ambient" aria-hidden="true">
      <i />
      <i />
      <i />
    </div>
  );
}

export function Glass({ children, className = '', dark, onClick, style }: { children: ReactNode; className?: string; dark?: boolean; onClick?: () => void; style?: React.CSSProperties }) {
  return (
    <div className={`glass ${dark ? 'dark' : ''} ${className}`} onClick={onClick} style={style}>
      {children}
    </div>
  );
}

export function Ring({ value, size = 120, stroke = 8, children, color = 'url(#ringGrad)', track = 'rgba(60,40,28,.09)' }: { value: number; size?: number; stroke?: number; children?: ReactNode; color?: string; track?: string }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(1, value));
  return (
    <div style={{ position: 'relative', width: size, height: size, flex: 'none' }}>
      <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
        <defs>
          <linearGradient id="ringGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#f5c3a8" />
            <stop offset="100%" stopColor="#c9785a" />
          </linearGradient>
        </defs>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={track} strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - v)}
          style={{ transition: 'stroke-dashoffset .8s cubic-bezier(.2,.8,.2,1)' }}
        />
      </svg>
      <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', textAlign: 'center' }}>{children}</div>
    </div>
  );
}

/** Minimal line chart: smooth path, soft fill, first and last labels. */
export function LineChart({ points, height = 140, format = (v: number) => v.toFixed(1), unit = '' }: { points: { x: string; y: number }[]; height?: number; format?: (v: number) => string; unit?: string }) {
  const id = useId();
  if (points.length < 2) {
    return (
      <div className="muted small" style={{ height, display: 'grid', placeItems: 'center' }}>
        Precisa de pelo menos duas medições.
      </div>
    );
  }
  const W = 320;
  const H = height;
  const pad = { t: 18, b: 22, l: 4, r: 4 };
  const ys = points.map((p) => p.y);
  let min = Math.min(...ys);
  let max = Math.max(...ys);
  if (max - min < 0.5) {
    min -= 0.5;
    max += 0.5;
  }
  const sx = (i: number) => pad.l + (i / (points.length - 1)) * (W - pad.l - pad.r);
  const sy = (v: number) => pad.t + (1 - (v - min) / (max - min)) * (H - pad.t - pad.b);
  const pts = points.map((p, i) => [sx(i), sy(p.y)] as const);
  let d = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1];
    const [x1, y1] = pts[i];
    const cx = (x0 + x1) / 2;
    d += ` C${cx},${y0} ${cx},${y1} ${x1},${y1}`;
  }
  const area = `${d} L${pts.at(-1)![0]},${H - pad.b} L${pts[0][0]},${H - pad.b} Z`;
  const last = pts.at(-1)!;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" height={H} role="img" aria-label="Gráfico de evolução" style={{ overflow: 'visible' }}>
      <defs>
        <linearGradient id={`fill${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#e99672" stopOpacity=".28" />
          <stop offset="100%" stopColor="#e99672" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={area} fill={`url(#fill${id})`} />
      <path d={d} fill="none" stroke="#5e4536" strokeWidth="1.8" strokeLinecap="round" />
      <circle cx={last[0]} cy={last[1]} r="4.5" fill="#1d1916" stroke="#fff" strokeWidth="2" />
      <text x={pad.l} y={H - 4} fontSize="10" fill="#85756a">
        {points[0].x}
      </text>
      <text x={W - pad.r} y={H - 4} fontSize="10" fill="#85756a" textAnchor="end">
        {points.at(-1)!.x}
      </text>
      <text x={W - pad.r} y={10} fontSize="10" fill="#85756a" textAnchor="end">
        máx {format(Math.max(...ys))}
        {unit}
      </text>
    </svg>
  );
}

export function Bars({ data, height = 120, unit = 'min' }: { data: { label: string; a: number; b?: number; highlight?: boolean }[]; height?: number; unit?: string }) {
  const max = Math.max(1, ...data.map((d) => d.a + (d.b ?? 0)));
  return (
    <div style={{ display: 'grid', gridTemplateColumns: `repeat(${data.length}, 1fr)`, gap: 8, alignItems: 'end', height: height + 22 }}>
      {data.map((d, i) => {
        const ha = (d.a / max) * height;
        const hb = ((d.b ?? 0) / max) * height;
        const total = Math.round(d.a + (d.b ?? 0));
        return (
          <div key={i} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }} title={`${total} ${unit}`}>
            <div style={{ width: '100%', maxWidth: 26, display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', height }}>
              {hb > 0 && <div style={{ height: hb, background: 'rgba(94,69,54,.28)', borderRadius: '8px 8px 0 0', marginBottom: 2 }} />}
              <div
                style={{
                  height: Math.max(ha, d.a > 0 ? 3 : 0),
                  background: d.highlight ? 'linear-gradient(180deg,#f5bea2,#e08f6b)' : 'linear-gradient(180deg,#e7c3ae,#c99a80)',
                  borderRadius: hb > 0 ? '0 0 8px 8px' : 8,
                }}
              />
            </div>
            <span className="tiny muted" style={{ fontWeight: d.highlight ? 700 : 500, color: d.highlight ? 'var(--onyx)' : undefined }}>
              {d.label}
            </span>
          </div>
        );
      })}
    </div>
  );
}

export function Sheet({ open, onClose, children, title }: { open: boolean; onClose: () => void; children: ReactNode; title?: string }) {
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [open, onClose]);
  if (!open) return null;
  return createPortal(
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet glass" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label={title}>
        <div style={{ width: 40, height: 4, borderRadius: 4, background: 'rgba(60,40,28,.18)', margin: '0 auto 18px' }} />
        {title && (
          <h2 className="h2" style={{ marginBottom: 14 }}>
            {title}
          </h2>
        )}
        {children}
      </div>
    </div>,
    document.body,
  );
}

export function Stat({ label, value, unit, sub }: { label: string; value: string; unit?: string; sub?: ReactNode }) {
  return (
    <div className="glass card tight">
      <div className="eyebrow">{label}</div>
      <div className="num big" style={{ marginTop: 8 }}>
        {value}
        {unit && <span className="unit">{unit}</span>}
      </div>
      {sub && <div className="tiny muted" style={{ marginTop: 6 }}>{sub}</div>}
    </div>
  );
}

const paths: Record<string, ReactNode> = {
  hoje: <path d="M12 3v2M12 19v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M3 12h2M19 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z" />,
  treinar: <path d="M6.5 8v8M17.5 8v8M3.5 10v4M20.5 10v4M6.5 12h11" />,
  progresso: <path d="M4 19h16M7 16v-4M12 16V7M17 16v-6" />,
  corpo: <path d="M12 4.5a2 2 0 1 0 0 .01M7 9h10M12 9v5.5M12 14.5 9 21M12 14.5l3 6.5" />,
  ligacoes: <path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" />,
  play: <path d="M8 5.5v13l10.5-6.5L8 5.5Z" fill="currentColor" stroke="none" />,
  pause: <path d="M8 5v14M16 5v14" strokeWidth="2.6" />,
  next: <path d="M6 5.5v13l9-6.5-9-6.5ZM18 5v14" />,
  prev: <path d="M18 5.5v13l-9-6.5 9-6.5ZM6 5v14" />,
  close: <path d="M6 6l12 12M18 6 6 18" />,
  shuffle: <path d="M4 7h3.5c4 0 5 10 9 10H20M4 17h3.5c1.6 0 2.6-1.6 3.5-3.5M20 7h-3.5c-1.6 0-2.6 1.6-3.5 3.5M18 4.5 20.5 7 18 9.5M18 14.5l2.5 2.5-2.5 2.5" />,
  sliders: <path d="M5 7h9M18 7h1M5 17h3M12 17h7M16 5v4M10 15v4" />,
  arrow: <path d="M5 12h14M13 6l6 6-6 6" />,
  check: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  sync: <path d="M20 11a8 8 0 0 0-14.7-4.3M4 5v4h4M4 13a8 8 0 0 0 14.7 4.3M20 19v-4h-4" />,
  plus: <path d="M12 5v14M5 12h14" />,
  volume: <path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5H4ZM16 9a4 4 0 0 1 0 6M18.5 6.5a7.5 7.5 0 0 1 0 11" />,
  mute: <path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5H4ZM16.5 9.5l5 5M21.5 9.5l-5 5" />,
};

export function Icon({ name, size = 20 }: { name: keyof typeof paths | string; size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {paths[name]}
    </svg>
  );
}
