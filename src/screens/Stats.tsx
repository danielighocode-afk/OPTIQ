import { useState } from 'react';
import type { CSSProperties } from 'react';
import { ChevronLeft, ChevronRight, ClipboardList } from 'lucide-react';
import { QUIZZES } from '../data/quizzes';
import type { Results } from '../types';
import { loadAttempts, percent } from '../storage';
import Logo from '../components/Logo';
import { AreaChart, BarChart } from '../components/Charts';
import { GroupIcon, SHORT_GROUP, groupOf } from '../visuals';
import { Donut, SUBJECT_COLORS } from './Courses';

interface Props {
  results: Results;
  go: (to: string) => void;
}

type Period = 'week' | 'month' | 'all';
const DAY = 86400000;
const R = 52;
const C = 2 * Math.PI * R;
const startOfDay = (t: number) => {
  const d = new Date(t);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
};
const keyOf = (t: number) => {
  const d = new Date(t);
  return d.getFullYear() + '-' + d.getMonth() + '-' + d.getDate();
};
const pctOf = (s: number, t: number) => (t ? Math.round((s / t) * 100) : 0);

function Calendar({ days }: { days: Map<string, { pct: number; title: string }[]> }) {
  const today = new Date();
  const [shown, setShown] = useState(new Date(today.getFullYear(), today.getMonth(), 1));
  const [sel, setSel] = useState<string | null>(null);
  const lead = shown.getDay();
  const count = new Date(shown.getFullYear(), shown.getMonth() + 1, 0).getDate();
  const isNow = shown.getFullYear() === today.getFullYear() && shown.getMonth() === today.getMonth();
  const move = (n: number) => {
    setShown(new Date(shown.getFullYear(), shown.getMonth() + n, 1));
    setSel(null);
  };
  const info = sel ? days.get(sel) : undefined;
  return (
    <section className='chart-card'>
      <div className='chart-head'>
        <h3>{shown.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</h3>
        <div className='cal-nav'>
          <button onClick={() => move(-1)} aria-label='Previous month'>
            <ChevronLeft size={18} />
          </button>
          <button onClick={() => move(1)} disabled={isNow} aria-label='Next month'>
            <ChevronRight size={18} />
          </button>
        </div>
      </div>
      <div className='cal-grid'>
        {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => (
          <span className='dow' key={i}>{d}</span>
        ))}
        {Array.from({ length: lead }, (_, i) => (
          <span key={'b' + i} />
        ))}
        {Array.from({ length: count }, (_, i) => {
          const k = shown.getFullYear() + '-' + shown.getMonth() + '-' + (i + 1);
          const has = days.has(k);
          const cls = 'cal-day' + (has ? ' has' : '') + (isNow && i + 1 === today.getDate() ? ' today' : '') + (sel === k ? ' sel' : '');
          return (
            <button key={k} className={cls} onClick={() => setSel(has ? k : null)}>
              {i + 1}
            </button>
          );
        })}
      </div>
      {info ? (
        <ul className='day-list'>
          {info.map((e, i) => (
            <li key={i}>
              <span>{e.title}</span>
              <b>{e.pct}%</b>
            </li>
          ))}
        </ul>
      ) : (
        <p className='cal-note'>Days with a dot are days you took a quiz. Tap one for details.</p>
      )}
    </section>
  );
}

export default function Stats({ results, go }: Props) {
  const [period, setPeriod] = useState<Period>('week');
  const [subjActive, setSubjActive] = useState<string | null>(null);
  const taken = QUIZZES.filter((q) => results[q.id]);
  const pcts = taken.map((q) => percent(results[q.id]));
  const average = pcts.length ? Math.round(pcts.reduce((a, b) => a + b, 0) / pcts.length) : 0;
  const best = pcts.length ? Math.max(...pcts) : 0;
  const attemptTotal = taken.reduce((s, q) => s + results[q.id].attempts, 0);
  const progress = QUIZZES.length ? Math.round((taken.length / QUIZZES.length) * 100) : 0;

  const subjects = Array.from(new Set(QUIZZES.map((q) => groupOf(q.courseCode)))).map((g, i) => {
    const inGroup = QUIZZES.filter((q) => groupOf(q.courseCode) === g);
    const done = inGroup.filter((q) => results[q.id]);
    const avg = done.length ? Math.round(done.reduce((s, q) => s + percent(results[q.id]), 0) / done.length) : 0;
    return { g, avg, done: done.length, total: inGroup.length, color: SUBJECT_COLORS[i % SUBJECT_COLORS.length] };
  });

  const log = loadAttempts();
  const now = Date.now();
  const from = period === 'week' ? startOfDay(now - 6 * DAY) : period === 'month' ? startOfDay(now - 29 * DAY) : Math.min(startOfDay(log.length ? log[0].d : now), startOfDay(now - 6 * DAY));
  const pts = log.filter((a) => a.d >= from).map((a) => ({ t: a.d, v: pctOf(a.s, a.t), label: QUIZZES.find((qz) => qz.id === a.q)?.title }));
  const days = new Map<string, { pct: number; title: string }[]>();
  log.forEach((a) => days.set(keyOf(a.d), [...(days.get(keyOf(a.d)) ?? []), { pct: pctOf(a.s, a.t), title: QUIZZES.find((qz) => qz.id === a.q)?.title ?? 'Quiz' }]));
  const week = Array.from({ length: 7 }, (_, i) => {
    const t = startOfDay(now - (6 - i) * DAY);
    const n = log.filter((a) => startOfDay(a.d) === t).length;
    return { label: ['S', 'M', 'T', 'W', 'T', 'F', 'S'][new Date(t).getDay()], v: n, color: '#ff7a59', title: new Date(t).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'short' }) + ': ' + n + (n === 1 ? ' attempt' : ' attempts') };
  });

  return (
    <div className='screen'>
      <section className='app-hero page-hero short'>
        <div className='hero-row'>
          <Logo />
        </div>
        <div className='hero-copy'>
          <h1 className='hero-title'>Stats</h1>
          <p className='hero-text'>See how you are doing across your quizzes.</p>
        </div>
      </section>

      <div className='screen-body'>
        <section className='ring-card'>
          <div className='ring'>
            <svg viewBox='0 0 120 120' aria-hidden='true'>
              <circle cx='60' cy='60' r={R} className='ring-bg' />
              <circle cx='60' cy='60' r={R} className='ring-fg' style={{ strokeDasharray: C, strokeDashoffset: C * (1 - progress / 100) }} />
            </svg>
            <div className='ring-text'>
              <strong>{progress}%</strong>
              <span>Overall Progress</span>
            </div>
          </div>
          <div className='ring-facts'>
            <div><strong>{taken.length}</strong><span>Quizzes taken</span></div>
            <div><strong>{taken.length ? average + '%' : '-'}</strong><span>Average score</span></div>
            <div><strong>{taken.length ? best + '%' : '-'}</strong><span>Best score</span></div>
            <div><strong>{attemptTotal}</strong><span>Attempts</span></div>
          </div>
        </section>

        {taken.length === 0 ? (
          <div className='empty-card'>
            <h3>No quiz results yet</h3>
            <p>Take a quiz and your scores will show up here.</p>
            <button className='btn btn-grad' style={{ marginTop: 14 }} onClick={() => go('/quizzes')}>
              <ClipboardList size={18} /> Take a quiz
            </button>
          </div>
        ) : (
          <>
            <section className='chart-card'>
              <div className='chart-head'>
                <h3>Score trend</h3>
                <div className='seg'>
                  {(['week', 'month', 'all'] as Period[]).map((p) => (
                    <button key={p} className={p === period ? 'on' : ''} onClick={() => setPeriod(p)}>
                      {p === 'week' ? 'Week' : p === 'month' ? 'Month' : 'All'}
                    </button>
                  ))}
                </div>
              </div>
              {pts.length > 0 ? <AreaChart key={period} pts={pts} from={from} to={now} /> : <p className='cal-note'>New quiz attempts will be charted here as you take them.</p>}
            </section>

            <Calendar days={days} />

            <section className='chart-card'>
              <div className='chart-head'>
                <h3>Average by subject</h3>
              </div>
              <div className='cdonut flat'>
                <Donut items={subjects.map((s) => ({ prefix: s.g, pct: s.avg, color: s.color, label: SHORT_GROUP[s.g] ?? s.g }))} overall={average} active={subjActive} onPick={setSubjActive} />
                <div className='legend'>
                  {subjects.map((s) => (
                    <button key={s.g} className={'lg' + (subjActive === s.g ? ' on' : '')} style={{ '--c': s.color } as CSSProperties} onClick={() => setSubjActive(subjActive === s.g ? null : s.g)}>
                      <i />
                      {SHORT_GROUP[s.g] ?? s.g}
                      <span>{s.avg}%</span>
                    </button>
                  ))}
                </div>
              </div>
            </section>

            <section className='chart-card'>
              <div className='chart-head'>
                <h3>Subject scores</h3>
              </div>
              <BarChart max={100} data={subjects.map((s) => ({ label: (SHORT_GROUP[s.g] ?? s.g).slice(0, 5), v: s.avg, color: s.color, title: s.g + ': ' + s.avg + '% average, ' + s.done + ' of ' + s.total + ' quizzes done' }))} />
            </section>

            <section className='chart-card'>
              <div className='chart-head'>
                <h3>Attempts this week</h3>
              </div>
              <BarChart data={week} />
            </section>

            <h2 className='qa-title'>By Subject</h2>
            <div className='card-list subj'>
              {subjects.map((s) => (
                <div className='subj-row' key={s.g}>
                  <span className='p-ico'>
                    <GroupIcon group={s.g} size={20} />
                  </span>
                  <div className='subj-main'>
                    <div className='subj-top'>
                      <b>{s.g}</b>
                      <span>
                        {s.done}/{s.total} done &bull; {s.avg}%
                      </span>
                    </div>
                    <div className='bar'>
                      <i style={{ width: s.avg + '%' }} />
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <h2 className='qa-title'>Quiz History</h2>
            <div className='card-list'>
              {taken.map((q) => {
                const r = results[q.id];
                return (
                  <button className='p-row' key={q.id} onClick={() => go('/quiz/' + encodeURIComponent(q.id))}>
                    <span className='p-text'>
                      <small>{q.courseCode}</small>
                      <b>{q.title}</b>
                      <small>
                        Last {pctOf(r.last, r.total)}% &bull; {r.attempts} {r.attempts === 1 ? 'attempt' : 'attempts'}
                      </small>
                    </span>
                    <span className='score-badge'>{percent(r)}%</span>
                  </button>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
