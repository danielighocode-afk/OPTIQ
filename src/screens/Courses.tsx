import { useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { ChevronRight, Search, SlidersHorizontal } from 'lucide-react';
import { COURSES_BY_LEVEL, LEVELS } from '../data/courses';
import { quizzesForCourse } from '../data/quizzes';
import type { Results } from '../types';
import { percent } from '../storage';
import Logo from '../components/Logo';

interface Props {
  level: number;
  results: Results;
  go: (to: string) => void;
}

export const SUBJECT_COLORS = ['#5b4bdb', '#ff7a59', '#22c1a0', '#4aa3ff', '#f5b83d', '#e25aa8', '#8b5cf6'];
export const prefixOf = (code: string) => code.split(' ')[0];

export function courseProgress(code: string, results: Results): number {
  const quizzes = quizzesForCourse(code);
  if (quizzes.length === 0) return 0;
  const sum = quizzes.reduce((s, q) => s + (results[q.id] ? percent(results[q.id]) : 0), 0);
  return Math.round(sum / quizzes.length);
}

export function Donut({ items, overall, active, onPick }: { items: { prefix: string; pct: number; color: string; label?: string }[]; overall: number; active?: string | null; onPick?: (prefix: string | null) => void }) {
  const R = 52;
  const C = 2 * Math.PI * R;
  const total = items.reduce((s, i) => s + i.pct, 0);
  const cur = items.find((i) => i.prefix === active);
  let acc = 0;
  return (
    <svg viewBox='0 0 140 140' className='donut' role='img' aria-label={'Overall completion ' + overall + '%'}>
      <circle cx='70' cy='70' r={R} fill='none' style={{ stroke: 'var(--soft)' }} strokeWidth='18' />
      {total > 0 &&
        items
          .filter((i) => i.pct > 0)
          .map((i) => {
            const len = (i.pct / total) * C;
            const on = active === i.prefix;
            const el = (
              <circle key={i.prefix} className='ch-seg' cx='70' cy='70' r={R} fill='none' stroke={i.color} strokeWidth={on ? 24 : 18} strokeDasharray={`${Math.max(len - 3, 1)} ${C}`} strokeDashoffset={-acc} transform='rotate(-90 70 70)' style={{ opacity: active && !on ? 0.35 : 1 }} onClick={() => onPick?.(on ? null : i.prefix)} />
            );
            acc += len;
            return el;
          })}
      <text x='70' y='68' textAnchor='middle' className='donut-n'>{(cur ? cur.pct : overall) + '%'}</text>
      <text x='70' y='86' textAnchor='middle' className='donut-l'>{cur ? (cur.label ?? cur.prefix) : 'Overall'}</text>
    </svg>
  );
}

export default function Courses({ level, results, go }: Props) {
  const [viewLevel, setViewLevel] = useState(level);
  const [query, setQuery] = useState('');
  const [onlyQuizzes, setOnlyQuizzes] = useState(false);
  const [activeSub, setActiveSub] = useState<string | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  const all = COURSES_BY_LEVEL[viewLevel] ?? [];
  const q = query.trim().toLowerCase();
  const filtered = all.filter(
    (c) => (!q || c.code.toLowerCase().includes(q) || c.title.toLowerCase().includes(q)) && (!onlyQuizzes || quizzesForCourse(c.code).length > 0),
  );
  const subjects = [...new Set(all.map((c) => prefixOf(c.code)))].sort().map((prefix, i) => {
    const list = all.filter((c) => prefixOf(c.code) === prefix);
    const pct = Math.round(list.reduce((s, c) => s + courseProgress(c.code, results), 0) / list.length);
    return { prefix, name: list[0].group, count: list.length, pct, color: SUBJECT_COLORS[i % SUBJECT_COLORS.length], shown: filtered.some((c) => prefixOf(c.code) === prefix) };
  });
  const overall = all.length ? Math.round(all.reduce((s, c) => s + courseProgress(c.code, results), 0) / all.length) : 0;
  const visible = subjects.filter((s) => s.shown);

  return (
    <div className='screen'>
      <section className='app-hero page-hero'>
        <div className='hero-row'>
          <Logo />
          <button className='ghost-icon' onClick={() => searchRef.current?.focus()} aria-label='Search courses'>
            <Search size={22} />
          </button>
        </div>
        <div className='hero-copy'>
          <h1 className='hero-title'>Courses</h1>
          <p className='hero-text'>
            Explore well-structured courses
            <br />
            for your Optometry journey.
          </p>
        </div>
      </section>

      <div className='screen-body'>
        <div className='chips level-chips'>
          {LEVELS.map((l) => (
            <button key={l} className={'chip' + (l === viewLevel ? ' on' : '')} onClick={() => setViewLevel(l)}>
              {l}L
            </button>
          ))}
        </div>

        <div className='search-row'>
          <label className='search'>
            <Search size={18} />
            <input ref={searchRef} value={query} onChange={(e) => setQuery(e.target.value)} placeholder='Search by code or title...' />
          </label>
          <button className={'filter-btn' + (onlyQuizzes ? ' on' : '')} onClick={() => setOnlyQuizzes(!onlyQuizzes)} aria-pressed={onlyQuizzes} aria-label='Only show courses with quizzes'>
            <SlidersHorizontal size={18} />
          </button>
        </div>
        {onlyQuizzes && <p className='filter-note'>Showing only courses that have quizzes</p>}

        {all.length === 0 && (
          <div className='empty-card'>
            <h3>{viewLevel} Level courses are coming soon</h3>
            <p>Only 100 Level is set up for now.</p>
          </div>
        )}

        {all.length > 0 && (
          <section className='cdonut'>
            <Donut items={subjects} overall={overall} active={activeSub} onPick={setActiveSub} />
            <div className='legend'>
              {subjects.map((s) => (
                <button key={s.prefix} className={'lg' + (activeSub === s.prefix ? ' on' : '')} style={{ '--c': s.color } as CSSProperties} onClick={() => setActiveSub(activeSub === s.prefix ? null : s.prefix)}>
                  <i />
                  {s.prefix}
                  <span>{s.pct}%</span>
                </button>
              ))}
              {activeSub && (
                <button className='hm-go open' onClick={() => go('/subject/' + encodeURIComponent(activeSub))}>
                  Open {activeSub}
                </button>
              )}
            </div>
          </section>
        )}

        {all.length > 0 && visible.length === 0 && <p className='empty'>No courses match.</p>}

        {visible.length > 0 && <h2 className='group-title'>Subjects</h2>}
        <div className='sj-grid'>
          {visible.map((s) => (
            <button key={s.prefix} className='sj' style={{ '--c': s.color } as CSSProperties} onClick={() => go('/subject/' + encodeURIComponent(s.prefix))}>
              <span className='sj-code'>{s.prefix}</span>
              <span className='sj-name'>{s.name}</span>
              <span className='sj-foot'>
                <span>
                  {s.count} {s.count === 1 ? 'course' : 'courses'} &bull; {s.pct}%
                </span>
                <b>
                  <ChevronRight size={16} />
                </b>
              </span>
              <span className='cbar'>
                <i style={{ width: s.pct + '%', background: s.color }} />
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
