import { useEffect, useState } from 'react';
import { ArrowRight, Medal } from '@phosphor-icons/react';
import { loadMentorLeaderboard } from './api';

export function TopicMentors({ chapterIds, onNavigate }) {
  const [mentors, setMentors] = useState([]);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    if (!chapterIds.length) return;
    let active = true;
    setLoaded(false);
    loadMentorLeaderboard().then(rows => { if (active) { setMentors(rows); setLoaded(true); } }).catch(() => {});
    return () => { active = false; };
  }, [chapterIds.join(',')]);
  const matching = mentors.filter(mentor => mentor.expertiseChapters?.some(id => chapterIds.includes(id))).slice(0, 4);
  if (!chapterIds.length || !loaded) return null;
  return <section className="topic-mentors" aria-label="Менторы по этой теме">
    <h2>Менторы по этой теме</h2>
    {matching.length ? <div>{matching.map(mentor => <a key={mentor.id} href={`/mentors/${mentor.id}`}>
      <span className="topic-mentor-avatar"><Medal size={20}/></span>
      <span><strong>{mentor.displayName}</strong><small>{mentor.role === 'TEACHER' ? 'Преподаватель' : 'Ментор'} · {mentor.points} баллов</small></span>
      <ArrowRight size={18}/>
    </a>)}</div> : <p>Пока никто не указал эту главу в профиле. Можно задать вопрос в общей очереди по теме.</p>}
  </section>;
}
