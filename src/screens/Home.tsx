import type { CSSProperties } from 'react';
import { BarChart3Icon } from './homeIcons';
import { Bot, BookOpen, Check, ClipboardList, Play, Search } from 'lucide-react';
import { COURSES_BY_LEVEL, groupNames } from '../data/courses';
import { QUIZZES } from '../data/quizzes';
import type { Account, Profile, Results } from '../types';
import { percent } from '../storage';
import { StudentAvatar } from '../components/Illustrations';
import { GroupIcon, SHORT_GROUP } from '../visuals';

interface Props {
  profile: Profile;
  account: Account;
  results: Results;
  go: (to: string) => void;
}

export default function Home({ profile, account, results, go }: Props) {
  const courses = COURSES_BY_LEVEL[profile.level] ?? [];
  const taken = Object.values(results);
  const average = taken.length ? Math.round(taken.reduce((sum, r) => sum + percent(r), 0) / taken.length) : 0;
  const next = QUIZZES.find((q) => !results[q.id]) ?? QUIZZES[0];
  const first = account.name.trim().split(' ')[0];
  const subjects = groupNames()
    .map((name) => ({ name, count: courses.filter((c) => c.group === name).length, code: (courses.find((c) => c.group === name)?.code ?? '').split(' ')[0] }))
    .filter((s) => s.count > 0);

  return (
    <div className='screen'>
      <div className='hm-top'>
        <button className='avatar-btn' onClick={() => go('/profile')} aria-label='Open profile'>
          {account.avatar ? <img src={account.avatar} alt='' /> : <StudentAvatar size={44} />}
        </button>
        <div className='hm-hi'>
          <h1>Hi, {first}</h1>
          <p>Keep learning. Keep growing.</p>
        </div>
        <span className='hm-level'>OPT {profile.set} &bull; {profile.level}L</span>
      </div>

      <div className='screen-body'>
        <button className='hm-search' onClick={() => go('/courses')}>
          <Search size={18} /> Search courses
        </button>

        <section className='hm-banner'>
          <div>
            <h2>Continue learning</h2>
            <p>{next ? next.title : 'Pick a course to start'}</p>
            <button className='hm-go' onClick={() => go(next ? '/quiz/' + encodeURIComponent(next.id) : '/courses')}>
              <Play size={16} fill='currentColor' /> Continue
            </button>
          </div>
          <div className='hm-ringcol'>
            <div className='pring' style={{ '--p': average } as CSSProperties}>
              <b>{taken.length ? average + '%' : '-'}</b>
            </div>
            Average
          </div>
        </section>

        {subjects.length > 0 && (
          <>
            <div className='hm-h'>
              <h2>Subjects</h2>
            </div>
            <div className='hm-subj'>
              {subjects.map((s) => (
                <button key={s.name} className='hm-s' onClick={() => go(s.code ? '/subject/' + encodeURIComponent(s.code) : '/courses')}>
                  <span className='ico'>
                    <GroupIcon group={s.name} size={22} />
                  </span>
                  <strong>{SHORT_GROUP[s.name] ?? s.name}</strong>
                  <span>{s.count} {s.count === 1 ? 'course' : 'courses'}</span>
                </button>
              ))}
            </div>
          </>
        )}

        <section className='stat-cards' style={{ marginTop: 14 }}>
          <div className='stat-card'><BookOpen size={26} /><strong>{courses.length}</strong><span>Courses</span></div>
          <div className='stat-card'><ClipboardList size={26} /><strong>{QUIZZES.length}</strong><span>Quizzes</span></div>
          <div className='stat-card'><span className='ok-dot'><Check size={16} /></span><strong>{taken.length}</strong><span>Taken</span></div>
        </section>

        <h2 className='qa-title'>Study tools</h2>
        <div className='qa-grid'>
          <button className='qa' onClick={() => go('/quizzes')}><span className='qa-ico'><ClipboardList size={24} /></span><span>Take a Quiz</span></button>
          <button className='qa' onClick={() => go('/courses')}><span className='qa-ico'><BookOpen size={24} /></span><span>Browse Courses</span></button>
          <button className='qa' onClick={() => go('/stats')}><span className='qa-ico'><BarChart3Icon /></span><span>View Progress</span></button>
          <button className='qa' onClick={() => go('/tutor')}><span className='qa-ico'><Bot size={24} /></span><span>Ask AI Tutor</span></button>
        </div>
      </div>
    </div>
  );
}
