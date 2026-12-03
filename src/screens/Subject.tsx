import type { CSSProperties } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { COURSES_BY_LEVEL, LEVELS } from '../data/courses';
import { quizzesForCourse } from '../data/quizzes';
import type { Results } from '../types';
import { CourseTile } from '../visuals';
import { courseProgress, prefixOf } from './Courses';

interface Props {
  prefix: string;
  results: Results;
  go: (to: string) => void;
}

export default function Subject({ prefix, results, go }: Props) {
  const courses = LEVELS.flatMap((l) => COURSES_BY_LEVEL[l] ?? [])
    .filter((c) => prefixOf(c.code) === prefix)
    .sort((a, b) => a.code.localeCompare(b.code));
  const quizzes = courses.flatMap((c) => quizzesForCourse(c.code));
  const taken = quizzes.filter((qz) => results[qz.id]).length;
  const pct = courses.length ? Math.round(courses.reduce((s, c) => s + courseProgress(c.code, results), 0) / courses.length) : 0;

  return (
    <div className='screen'>
      <section className='app-hero page-hero short'>
        <div className='hero-row'>
          <button className='ghost-icon' onClick={() => go('/courses')} aria-label='Back to courses'>
            <ChevronLeft size={22} />
          </button>
        </div>
        <div className='hero-copy'>
          <h1 className='hero-title'>{prefix}</h1>
          <p className='hero-text'>{courses[0]?.group ?? 'Subject'}</p>
        </div>
      </section>

      <div className='screen-body'>
        <section className='sj-sum'>
          <div className='sring' style={{ '--p': pct } as CSSProperties}>
            <b>{pct}%</b>
          </div>
          <div>
            <strong>
              {courses.length} {courses.length === 1 ? 'course' : 'courses'}
            </strong>
            <span>
              {taken} of {quizzes.length} quizzes taken
            </span>
          </div>
        </section>

        <h2 className='group-title'>Course codes</h2>
        <div className='list'>
          {courses.map((c) => {
            const count = quizzesForCourse(c.code).length;
            const p = courseProgress(c.code, results);
            return (
              <button key={c.code} className='crow' onClick={() => go('/courses/' + encodeURIComponent(c.code))}>
                <span className='ctile'>
                  <CourseTile code={c.code} />
                </span>
                <span className='cmain'>
                  <span className='ccode'>
                    {c.code}
                    {!c.verified && <em className='badge-mint'>To Confirm</em>}
                  </span>
                  <span className='ctitle'>{c.title}</span>
                  <span className='cmeta'>
                    {count} {count === 1 ? 'Quiz' : 'Quizzes'} &bull; {p}% Complete
                  </span>
                  <span className='cbar'>
                    <i style={{ width: p + '%' }} />
                  </span>
                </span>
                <ChevronRight size={20} />
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
