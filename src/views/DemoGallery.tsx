import { DEMOS } from '../lib/demos';
import { DemoFrame } from '../components/Demo';

/** Review sheet of every demo: each keyframe side by side. Open with #demos. */
export function DemoGallery() {
  return (
    <div style={{ padding: 12, background: '#f4eee8', display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8 }}>
      {Object.entries(DEMOS).map(([k, d]) => (
        <div key={k} style={{ background: '#fff', borderRadius: 8, padding: 6 }}>
          <div style={{ fontSize: 11, fontWeight: 700 }}>{k}</div>
          <div style={{ display: 'grid', gridTemplateColumns: `repeat(${d.frames.length}, 1fr)` }}>
            {d.frames.map((_, i) => (
              <DemoFrame key={i} demoKey={k} t={(i / d.frames.length) * d.ms + 0.001} />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
