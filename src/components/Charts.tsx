const W = 320;
const H = 150;

/** Smooth area chart. Scores run 0 to 100 on the vertical axis, time runs left to right. */
export function AreaChart({ pts, from, to }: { pts: { t: number; v: number }[]; from: number; to: number }) {
  const L = 30;
  const R = 12;
  const T = 18;
  const B = 26;
  const x = (t: number) => L + ((t - from) / Math.max(1, to - from)) * (W - L - R);
  const y = (v: number) => T + (1 - v / 100) * (H - T - B);
  const fmt = (t: number) => new Date(t).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
  const p = pts.map((d) => ({ x: x(d.t), y: y(d.v), v: d.v }));
  const line = p.map((d, i) => (i === 0 ? `M${d.x},${d.y}` : `C${(p[i - 1].x + d.x) / 2},${p[i - 1].y} ${(p[i - 1].x + d.x) / 2},${d.y} ${d.x},${d.y}`)).join(' ');
  const top = p.length ? p.reduce((a, b) => (b.v > a.v ? b : a)) : null;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className='chart' role='img' aria-label='Score trend'>
      <defs>
        <linearGradient id='ag' x1='0' y1='0' x2='0' y2='1'>
          <stop offset='0' stopColor='#5b4bdb' stopOpacity='.35' />
          <stop offset='1' stopColor='#5b4bdb' stopOpacity='0' />
        </linearGradient>
      </defs>
      {[0, 50, 100].map((g) => (
        <g key={g}>
          <line x1={L} x2={W - R} y1={y(g)} y2={y(g)} className='ch-grid' />
          <text x={L - 6} y={y(g) + 3} textAnchor='end' className='ch-txt'>{g}</text>
        </g>
      ))}
      {p.length > 1 && <path d={`${line} L${p[p.length - 1].x},${H - B} L${p[0].x},${H - B} Z`} fill='url(#ag)' />}
      {p.length > 1 && <path d={line} fill='none' strokeWidth='2.5' strokeLinecap='round' style={{ stroke: '#5b4bdb' }} />}
      {p.map((d, i) => (
        <circle key={i} cx={d.x} cy={d.y} r='3.5' style={{ fill: 'var(--card)', stroke: '#5b4bdb', strokeWidth: 2 }} />
      ))}
      {top && (
        <g>
          <circle cx={top.x} cy={top.y} r='5.5' style={{ fill: '#ff7a59', stroke: 'var(--card)', strokeWidth: 2 }} />
          <text x={Math.min(W - 18, Math.max(L + 8, top.x))} y={top.y - 10} textAnchor='middle' className='ch-val'>{top.v}%</text>
        </g>
      )}
      <text x={L} y={H - 7} className='ch-txt'>{fmt(from)}</text>
      <text x={W - R} y={H - 7} textAnchor='end' className='ch-txt'>{fmt(to)}</text>
    </svg>
  );
}

export function BarChart({ data, max }: { data: { label: string; v: number; color?: string }[]; max?: number }) {
  const L = 8;
  const R = 8;
  const T = 20;
  const B = 24;
  const m = max ?? Math.max(1, ...data.map((d) => d.v));
  const slot = (W - L - R) / Math.max(1, data.length);
  const bw = Math.min(34, slot * 0.6);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className='chart' role='img' aria-label='Bar chart'>
      <line x1={L} x2={W - R} y1={H - B} y2={H - B} className='ch-grid' />
      {data.map((d, i) => {
        const h = Math.max((d.v / m) * (H - T - B), 0);
        const cx = L + slot * i + slot / 2;
        return (
          <g key={i}>
            <rect x={cx - bw / 2} y={H - B - h} width={bw} height={h} rx='6' style={{ fill: d.color ?? '#5b4bdb' }} />
            <text x={cx} y={H - B - h - 5} textAnchor='middle' className='ch-val'>{d.v}</text>
            <text x={cx} y={H - 8} textAnchor='middle' className='ch-txt'>{d.label}</text>
          </g>
        );
      })}
    </svg>
  );
}
