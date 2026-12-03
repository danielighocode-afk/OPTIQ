import { useState } from 'react';
import type { PointerEvent } from 'react';

const W = 320;
const H = 150;
const fmtDate = (t: number) => new Date(t).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });

export interface Pt {
  t: number;
  v: number;
  label?: string;
}

/** Smooth area chart. Touch or drag along it to read a point. */
export function AreaChart({ pts, from, to }: { pts: Pt[]; from: number; to: number }) {
  const [sel, setSel] = useState<number | null>(null);
  const L = 30;
  const R = 12;
  const T = 18;
  const B = 26;
  const x = (t: number) => L + ((t - from) / Math.max(1, to - from)) * (W - L - R);
  const y = (v: number) => T + (1 - v / 100) * (H - T - B);
  const p = pts.map((d) => ({ x: x(d.t), y: y(d.v), v: d.v }));
  const line = p.map((d, i) => (i === 0 ? `M${d.x},${d.y}` : `C${(p[i - 1].x + d.x) / 2},${p[i - 1].y} ${(p[i - 1].x + d.x) / 2},${d.y} ${d.x},${d.y}`)).join(' ');
  const top = p.length ? p.reduce((a, b) => (b.v > a.v ? b : a)) : null;

  const pick = (e: PointerEvent<SVGSVGElement>) => {
    if (!p.length) return;
    const r = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - r.left) / r.width) * W;
    let best = 0;
    p.forEach((d, i) => {
      if (Math.abs(d.x - px) < Math.abs(p[best].x - px)) best = i;
    });
    setSel(best);
  };

  const s = sel !== null && p[sel] ? p[sel] : null;
  const info = sel !== null ? pts[sel] : null;
  const tw = 132;
  const th = info?.label ? 36 : 22;
  const tx = s ? Math.min(W - tw - 4, Math.max(4, s.x - tw / 2)) : 0;
  const ty = s ? (s.y - th - 12 < 2 ? s.y + 12 : s.y - th - 12) : 0;

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className='chart area'
      role='img'
      aria-label='Score trend'
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        pick(e);
      }}
      onPointerMove={(e) => {
        if (e.buttons > 0) pick(e);
      }}
    >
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
      {p.length > 1 && <path className='ch-area' d={`${line} L${p[p.length - 1].x},${H - B} L${p[0].x},${H - B} Z`} fill='url(#ag)' />}
      {p.length > 1 && <path className='ch-line' pathLength='1' d={line} fill='none' strokeWidth='2.5' strokeLinecap='round' style={{ stroke: '#5b4bdb' }} />}
      {p.map((d, i) => (
        <circle key={i} cx={d.x} cy={d.y} r='3.5' style={{ fill: 'var(--card)', stroke: '#5b4bdb', strokeWidth: 2 }} />
      ))}
      {top && !s && (
        <g>
          <circle cx={top.x} cy={top.y} r='5.5' style={{ fill: '#ff7a59', stroke: 'var(--card)', strokeWidth: 2 }} />
          <text x={Math.min(W - 18, Math.max(L + 8, top.x))} y={top.y - 10} textAnchor='middle' className='ch-val'>{top.v}%</text>
        </g>
      )}
      {s && info && (
        <g>
          <line x1={s.x} x2={s.x} y1={T} y2={H - B} style={{ stroke: '#ff7a59', strokeWidth: 1.5, strokeDasharray: '3 3' }} />
          <circle cx={s.x} cy={s.y} r='6' style={{ fill: '#ff7a59', stroke: 'var(--card)', strokeWidth: 2.5 }} />
          <rect x={tx} y={ty} width={tw} height={th} rx='8' style={{ fill: 'var(--head)' }} />
          <text x={tx + 8} y={ty + 14} style={{ fill: 'var(--card)', fontSize: 10, fontWeight: 700 }}>{fmtDate(info.t)} &bull; {s.v}%</text>
          {info.label && <text x={tx + 8} y={ty + 28} style={{ fill: 'var(--card)', fontSize: 8.5, opacity: 0.8 }}>{info.label.length > 26 ? info.label.slice(0, 25) + '...' : info.label}</text>}
        </g>
      )}
      <text x={L} y={H - 7} className='ch-txt'>{fmtDate(from)}</text>
      <text x={W - R} y={H - 7} textAnchor='end' className='ch-txt'>{fmtDate(to)}</text>
    </svg>
  );
}

/** Bar chart. Tap a bar to highlight it and read its details underneath. */
export function BarChart({ data, max }: { data: { label: string; v: number; color?: string; title?: string }[]; max?: number }) {
  const [sel, setSel] = useState<number | null>(null);
  const L = 8;
  const R = 8;
  const T = 20;
  const B = 24;
  const m = max ?? Math.max(1, ...data.map((d) => d.v));
  const slot = (W - L - R) / Math.max(1, data.length);
  const bw = Math.min(34, slot * 0.6);
  const cur = sel !== null ? data[sel] : null;
  return (
    <>
      <svg viewBox={`0 0 ${W} ${H}`} className='chart' role='img' aria-label='Bar chart'>
        <line x1={L} x2={W - R} y1={H - B} y2={H - B} className='ch-grid' />
        {data.map((d, i) => {
          const h = Math.max((d.v / m) * (H - T - B), 0);
          const cx = L + slot * i + slot / 2;
          return (
            <g key={i} onClick={() => setSel(sel === i ? null : i)} style={{ cursor: 'pointer', opacity: sel === null || sel === i ? 1 : 0.4, transition: 'opacity .2s' }}>
              <rect x={cx - slot / 2} y={0} width={slot} height={H} style={{ fill: 'transparent' }} />
              <rect className='ch-bar' x={cx - bw / 2} y={H - B - h} width={bw} height={h} rx='6' style={{ fill: d.color ?? '#5b4bdb' }} />
              <text x={cx} y={H - B - h - 5} textAnchor='middle' className='ch-val'>{d.v}</text>
              <text x={cx} y={H - 8} textAnchor='middle' className='ch-txt'>{d.label}</text>
            </g>
          );
        })}
      </svg>
      <p className='cal-note'>{cur ? cur.title ?? `${cur.label}: ${cur.v}` : 'Tap a bar for details.'}</p>
    </>
  );
}
