import { useEffect, useState } from 'react';
import { ArrowRight, CalendarDots, CheckCircle, Medal } from '@phosphor-icons/react';
import { completeLessonRequest, createLessonRequest, decideLessonRequest, loadMentorLeaderboard,
  loadMentorLessonRequests, loadMyMentorScore, loadStudentLessonRequests } from './api';
import './mentor-features.css';

const roleName = role => role === 'TEACHER' ? 'Преподаватель' : 'Ментор';
const statusName = status => ({ REQUESTED: 'Ожидает ответа', ACCEPTED: 'Ментор согласен', DECLINED: 'Отклонена', COMPLETED: 'Урок проведён' })[status] || status;
const lessonStatus = item => item.completedAt ? 'COMPLETED' : item.status;
const localTime = value => new Date(value).toLocaleString('ru-RU', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
const localInputTime = value => new Date(value - new Date().getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
const counted = (value, one, few, many) => `${value} ${value % 10 === 1 && value % 100 !== 11 ? one : value % 10 >= 2 && value % 10 <= 4 && (value % 100 < 12 || value % 100 > 14) ? few : many}`;

export function MentorLeaderboard({ onNavigate, showBooking = true }) {
  const [mentors, setMentors] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    loadMentorLeaderboard().then(items => { if (active) setMentors(items); })
      .catch(problem => { if (active) setError(problem.message); });
    return () => { active = false; };
  }, []);
  return <main className="page mentor-feature-page">
    <p className="eyebrow">СООБЩЕСТВО</p><h1>Рейтинг менторов</h1>
    <p className="feature-intro">За первый ответ на вопрос ментор получает 10 баллов.</p>
    {error && <p className="error" role="alert">{error}</p>}
    {mentors === null && !error && <p>Загружаем менторов…</p>}
    {mentors?.length === 0 && <div className="feature-empty">Одобренных менторов пока нет.</div>}
    {mentors?.length > 0 && <div className="leaderboard-list">{mentors.map((mentor, index) =>
      <article className="leaderboard-row" key={mentor.id}>
        <span className="leaderboard-rank">{index + 1}</span>
        <div className="leaderboard-person"><strong>{mentor.displayName}</strong><span>{roleName(mentor.role)} · {counted(mentor.answersCount, 'ответ', 'ответа', 'ответов')}{mentor.role === 'MENTOR' && mentor.reviewCount > 0 ? ` · ★ ${mentor.averageRating} (${mentor.reviewCount})` : ''}</span></div>
        <strong className="leaderboard-points"><Medal size={20}/> {mentor.points} баллов</strong>
        {mentor.role === 'MENTOR' && <button type="button" className="outline-button" onClick={() => onNavigate(`/mentors/${mentor.id}`)}>Профиль <ArrowRight size={16}/></button>}
        {showBooking && mentor.role === 'MENTOR' && <button type="button" className="outline-button" onClick={() => onNavigate(`/book-lesson/${mentor.id}`)}>Zoom-урок <ArrowRight size={16}/></button>}
      </article>)}</div>}
  </main>;
}

export function MentorScoreCard({ onNavigate }) {
  const [score, setScore] = useState(null);
  useEffect(() => {
    let active = true;
    loadMyMentorScore().then(item => { if (active) setScore(item); }).catch(() => {});
    return () => { active = false; };
  }, []);
  return <div className="mentor-score-card">
    <div><span className="eyebrow">ВАШ РЕЙТИНГ</span><strong>{score ? score.points : '—'} <small>баллов</small></strong><span>{score ? counted(score.answersCount, 'ответ', 'ответа', 'ответов') : 'Загружаем…'}</span></div>
    <button className="link" type="button" onClick={() => onNavigate('/mentors')}>Весь рейтинг <ArrowRight size={17}/></button>
  </div>;
}

export function StudentLessonRequests({ catalog, mentorId, initialSection, onNavigate, onToast }) {
  const [mentors, setMentors] = useState([]);
  const [requests, setRequests] = useState([]);
  const [selectedMentor, setSelectedMentor] = useState(mentorId && mentorId !== 'select' ? mentorId : '');
  const [chapterId, setChapterId] = useState(initialSection ? String(catalog.getSection(initialSection)?.chapterId || '') : '');
  const [sectionNumber, setSectionNumber] = useState(catalog.getSection(initialSection)?.number || '');
  const [preferredAt, setPreferredAt] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    Promise.all([loadMentorLeaderboard(), loadStudentLessonRequests()])
      .then(([people, items]) => { if (active) { setMentors(people); setRequests(items);
        if (mentorId && !people.some(person => person.id === mentorId)) setSelectedMentor('');
      } })
      .catch(problem => { if (active) setError(problem.message); });
    return () => { active = false; };
  }, []);
  const chapter = catalog.chapters.find(item => String(item.id) === chapterId);
  async function submit(event) {
    event.preventDefault(); setError('');
    if (!selectedMentor || !sectionNumber || !preferredAt || new Date(preferredAt) <= new Date()) {
      setError('Выберите ментора, тему и будущее время.'); return;
    }
    setBusy(true);
    try {
      const created = await createLessonRequest({ mentorId: selectedMentor, sectionNumber,
        preferredAt: new Date(preferredAt).toISOString(), note: note.trim() });
      setRequests(items => [created, ...items]);
      setPreferredAt(''); setNote(''); onToast('Заявка на урок отправлена ментору.');
    } catch (problem) { setError(problem.message); }
    finally { setBusy(false); }
  }
  return <main className="page mentor-feature-page">
    <p className="eyebrow">ИНДИВИДУАЛЬНОЕ ЗАНЯТИЕ</p><h1>Zoom-урок</h1>
    <p className="feature-intro">Ответ на вопрос бесплатный. Индивидуальный Zoom-урок — платная услуга. Сейчас можно оставить заявку; оплата пока не подключена.</p>
    <div className="lesson-request-layout">
      <section className="feature-card"><h2>Записаться</h2>
        {mentors.length === 0 ? <p>Одобренных менторов пока нет. <button type="button" className="link" onClick={() => onNavigate('/mentors')}>Рейтинг менторов <ArrowRight size={16}/></button></p> :
        <form className="form lesson-request-form" onSubmit={submit}>
          <label htmlFor="lesson-mentor">Ментор</label>
          <select id="lesson-mentor" value={selectedMentor} onChange={event => setSelectedMentor(event.target.value)} required><option value="">Выберите ментора</option>{mentors.map(mentor => <option key={mentor.id} value={mentor.id}>{mentor.displayName} · {roleName(mentor.role)}</option>)}</select>
          <label htmlFor="lesson-chapter">Глава</label>
          <select id="lesson-chapter" value={chapterId} onChange={event => { setChapterId(event.target.value); setSectionNumber(''); }} required><option value="">Выберите главу</option>{catalog.chapters.map(item => <option key={item.id} value={item.id}>{item.id}. {item.title}</option>)}</select>
          <label htmlFor="lesson-section">Тема</label>
          <select id="lesson-section" value={sectionNumber} onChange={event => setSectionNumber(event.target.value)} disabled={!chapter} required><option value="">Выберите тему</option>{chapter?.sections.map(section => <option key={section.number} value={section.number}>{section.number} · {section.title}</option>)}</select>
          <label htmlFor="lesson-time">Желаемое время</label>
          <input id="lesson-time" type="datetime-local" value={preferredAt} min={localInputTime(Date.now() + 60_000)} onChange={event => setPreferredAt(event.target.value)} required/>
          <label htmlFor="lesson-note">Что хотите разобрать? <span>Необязательно</span></label>
          <textarea id="lesson-note" rows="4" maxLength="2000" value={note} onChange={event => setNote(event.target.value)} placeholder="Задача или вопрос к занятию"/>
          {error && <p className="error" role="alert">{error}</p>}
          <button type="submit" className="cta" disabled={busy}>{busy ? 'Отправляем…' : 'Отправить заявку'} <ArrowRight size={18}/></button>
        </form>}
      </section>
      <section className="feature-card"><h2>Мои заявки</h2>
        {requests.length === 0 ? <p className="feature-muted">Заявок пока нет.</p> : requests.map(item => <article className="lesson-request-item" key={item.id}>
          <strong>{item.mentorName} · тема {item.sectionNumber}</strong>
          <span><CalendarDots size={17}/> {localTime(item.preferredAt)}</span>
          <span className={'lesson-status ' + lessonStatus(item).toLowerCase()}>{statusName(lessonStatus(item))}</span>
        </article>)}
      </section>
    </div>
  </main>;
}

export function MentorLessonRequests({ onToast }) {
  const [requests, setRequests] = useState(null);
  const [busyId, setBusyId] = useState('');
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    loadMentorLessonRequests().then(items => { if (active) setRequests(items); })
      .catch(problem => { if (active) setError(problem.message); });
    return () => { active = false; };
  }, []);
  async function decide(id, decision) {
    setBusyId(id); setError('');
    try {
      const updated = await decideLessonRequest(id, decision);
      setRequests(items => items.map(item => item.id === id ? updated : item));
      onToast(decision === 'accept' ? 'Вы согласились обсудить урок. Студент получил уведомление.' : 'Заявка отклонена. Студент получил уведомление.');
    } catch (problem) { setError(problem.message); }
    finally { setBusyId(''); }
  }
  async function complete(id) {
    setBusyId(id); setError('');
    try {
      const updated = await completeLessonRequest(id);
      setRequests(items => items.map(item => item.id === id ? updated : item));
      onToast('Урок отмечен как проведённый. Студент получил уведомление и может оставить отзыв.');
    } catch (problem) { setError(problem.message); }
    finally { setBusyId(''); }
  }
  return <main className="page mentor-feature-page">
    <p className="eyebrow">ПЛАТНЫЕ ЗАНЯТИЯ</p><h1>Заявки на Zoom-уроки</h1>
    <p className="feature-intro">Решение по заявке сразу появится у студента в уведомлениях. Оплата и Zoom-ссылка пока не подключены.</p>
    {error && <p className="error" role="alert">{error}</p>}
    {requests === null && !error && <p>Загружаем заявки…</p>}
    {requests?.length === 0 && <div className="feature-empty">Заявок пока нет.</div>}
    {requests?.map(item => <article className="feature-card mentor-lesson-item" key={item.id}>
      <div className="mentor-lesson-head"><div><strong>{item.studentName} · тема {item.sectionNumber}</strong><span><CalendarDots size={17}/> {localTime(item.preferredAt)}</span></div><span className={'lesson-status ' + lessonStatus(item).toLowerCase()}>{statusName(lessonStatus(item))}</span></div>
      {item.note && <p>{item.note}</p>}
      {item.status === 'REQUESTED' && <div className="mentor-lesson-actions"><button type="button" className="cta" disabled={busyId === item.id} onClick={() => decide(item.id, 'accept')}><CheckCircle size={18}/> Согласиться</button><button type="button" className="outline-button" disabled={busyId === item.id} onClick={() => decide(item.id, 'decline')}>Отклонить</button></div>}
      {item.status === 'ACCEPTED' && !item.completedAt && new Date(item.preferredAt) <= new Date() && <div className="mentor-lesson-actions"><button type="button" className="outline-button" disabled={busyId === item.id} onClick={() => complete(item.id)}><CheckCircle size={18}/> Урок проведён</button></div>}
    </article>)}
  </main>;
}
