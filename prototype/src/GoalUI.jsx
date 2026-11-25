import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, CalendarDots, CheckCircle, Target } from '@phosphor-icons/react';
import { archiveGoal, createGoal, loadGoal, loadGoals, restoreGoal, setGoalTopic } from './api';
import { subjectById, subjects } from './knowledgeCatalog';
import { formatProgress } from './formatCount';
import { getLanguage } from './i18n.js';
import './goal.css';

const goalTypes = [
  { id: 'SUBJECT_EXAM', title: 'Экзамен по предмету', hint: 'Подготовиться по выбранным темам' },
  { id: 'INTERNAL_EXAM', title: 'Внутренний экзамен', hint: 'Повторить темы к проверке в вузе' },
  { id: 'SKILL_BUILDING', title: 'Развить навыки', hint: 'Разобрать то, что пока даётся трудно' },
  { id: 'TOPIC_REVIEW', title: 'Повторить темы', hint: 'Вернуться к пройденному материалу' },
];

const typeName = type => goalTypes.find(item => item.id === type)?.title || 'Учебная цель';
const displayDate = date => date ? new Date(`${date}T12:00:00`).toLocaleDateString({ru:'ru-RU',uz:'uz-UZ',en:'en-US'}[getLanguage()], {
  day: 'numeric', month: 'long', year: 'numeric',
}) : null;

function Progress({ goal }) {
  const percent = goal.totalCount ? Math.round(goal.completedCount * 100 / goal.totalCount) : 0;
  return <div className="goal-progress">
    <div><strong>{percent}%</strong><span>{formatProgress(goal.completedCount, goal.totalCount)}</span></div>
    <div className="goal-progress-track" role="progressbar" aria-label={`Прогресс цели ${goal.title}`}
      aria-valuenow={goal.completedCount} aria-valuemin="0" aria-valuemax={goal.totalCount}>
      <span style={{ width: `${percent}%` }}/>
    </div>
  </div>;
}

export function GoalsPage({ onNavigate }) {
  const [goals, setGoals] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    loadGoals().then(items => { if (active) setGoals(items); })
      .catch(problem => { if (active) setError(problem.message); });
    return () => { active = false; };
  }, []);
  const active = goals?.filter(goal => !goal.archivedAt) || [];
  const archived = goals?.filter(goal => goal.archivedAt) || [];
  return <main className="page goals-page">
    <div className="goals-title-row"><div><p className="eyebrow">ЛИЧНЫЙ ПЛАН</p><h1>Мои цели</h1></div>
      <button type="button" className="cta" onClick={() => onNavigate('/goals/new')}>Добавить цель <ArrowRight size={18}/></button></div>
    {error && <p className="error" role="alert">{error}</p>}
    {goals === null && !error && <p>Загружаем цели…</p>}
    {goals && active.length === 0 && <div className="goal-empty"><Target size={32}/><h2>{archived.length ? 'Нет активных целей' : 'Пока нет целей'}</h2>
      <p>Выбери, к чему готовишься, и собери план из нужных тем.</p>
      <button type="button" className="outline-button" onClick={() => onNavigate('/goals/new')}>Создать первую цель <ArrowRight size={17}/></button></div>}
    <div className="goal-card-grid">{active.map(goal => {
      const next = goal.topics.find(topic => !topic.completedAt);
      return <article className="goal-card" key={goal.id}>
        <span className="goal-type">{typeName(goal.goalType)}</span><h2>{goal.title}</h2>
        <p>{subjectById(goal.subjectId)?.title || goal.subjectId}{goal.targetDate ? ` · до ${displayDate(goal.targetDate)}` : ''}</p>
        <Progress goal={goal}/>
        {next && <small>Следующая тема: {next.sectionNumber} · {next.title}</small>}
        {!next && <small>Все темы отмечены как изученные</small>}
        <button type="button" className="outline-button" onClick={() => onNavigate(`/goals/${goal.id}`)}>Открыть план <ArrowRight size={17}/></button>
      </article>;
    })}</div>
    {archived.length > 0 && <details className="goal-archive-list"><summary>Архив ({archived.length})</summary>
      {archived.map(goal => <button type="button" key={goal.id} onClick={() => onNavigate(`/goals/${goal.id}`)}>
        <span>{goal.title}</span><small>{formatProgress(goal.completedCount, goal.totalCount)}</small><ArrowRight size={16}/>
      </button>)}</details>}
  </main>;
}

export function GoalCreatePage({ catalog, onNavigate, onToast }) {
  const [goalType, setGoalType] = useState('SUBJECT_EXAM');
  const [subjectId, setSubjectId] = useState('statistics');
  const [title, setTitle] = useState('');
  const [targetDate, setTargetDate] = useState('');
  const [selected, setSelected] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const selectedSet = new Set(selected);

  function toggleTopic(number) {
    setSelected(previous => previous.includes(number) ? previous.filter(item => item !== number) : [...previous, number]);
  }
  function toggleChapter(chapter) {
    setSelected(previous => {
      const next = new Set(previous);
      const allSelected = chapter.sections.every(section => next.has(section.number));
      chapter.sections.forEach(section => allSelected ? next.delete(section.number) : next.add(section.number));
      return [...next];
    });
  }
  async function submit(event) {
    event.preventDefault();
    setError('');
    const ordered = catalog.sections.filter(section => selectedSet.has(section.number)).map(section => section.number);
    if (!ordered.length) { setError('Выбери хотя бы одну тему для плана.'); return; }
    setBusy(true);
    try {
      const goal = await createGoal({ goalType, subjectId, title: title.trim(), targetDate: targetDate || null,
        sectionNumbers: ordered });
      onToast('Цель создана. План готов.');
      onNavigate(`/goals/${goal.id}`);
    } catch (problem) { setError(problem.message); }
    finally { setBusy(false); }
  }

  return <main className="page goals-page goal-create-page">
    <button type="button" className="back" onClick={() => onNavigate('/goals')}><ArrowLeft size={18}/>Мои цели</button>
    <p className="eyebrow">НОВАЯ ЦЕЛЬ</p><h1>К чему готовимся?</h1>
    <form onSubmit={submit}>
      <section className="goal-form-section"><h2>Выбери цель</h2><div className="goal-type-grid">
        {goalTypes.map(type => <label key={type.id} className={goalType === type.id ? 'goal-choice selected' : 'goal-choice'}>
          <input type="radio" name="goal-type" value={type.id} checked={goalType === type.id}
            onChange={() => setGoalType(type.id)}/><strong>{type.title}</strong><span>{type.hint}</span>
        </label>)}
      </div></section>
      <section className="goal-form-section"><h2>Предмет и срок</h2><div className="goal-form-fields">
        <label>Предмет<select value={subjectId} onChange={event => setSubjectId(event.target.value)}>
          {subjects.map(subject => <option key={subject.id} value={subject.id}>{subject.title}</option>)}
        </select></label>
        <label>Срок <small>необязательно</small><input type="date" value={targetDate}
          onChange={event => setTargetDate(event.target.value)}/></label>
        <label className="goal-title-input">Своё название <small>необязательно</small><input type="text" value={title}
          onChange={event => setTitle(event.target.value)} maxLength="120" placeholder={typeName(goalType)}/></label>
      </div></section>
      <section className="goal-form-section"><div className="goal-section-head"><div><h2>Темы для плана</h2>
        <p>Отметь то, что хочешь изучить или повторить.</p></div><strong>{selected.length} выбрано</strong></div>
        <div className="goal-chapter-list">{catalog.chapters.map(chapter => {
          const count = chapter.sections.filter(section => selectedSet.has(section.number)).length;
          return <details key={chapter.id} className="goal-chapter">
            <summary><span>{String(chapter.id).padStart(2, '0')}</span><strong>{chapter.title}</strong><small>{count}/{chapter.sections.length}</small></summary>
            <div className="goal-chapter-body"><button type="button" className="goal-select-chapter"
              onClick={() => toggleChapter(chapter)}>{count === chapter.sections.length ? 'Снять выбор главы' : 'Выбрать всю главу'}</button>
              {chapter.sections.map(section => <label className="goal-topic-choice" key={section.number}>
                <input type="checkbox" checked={selectedSet.has(section.number)} onChange={() => toggleTopic(section.number)}/>
                <span>{section.number}</span><strong>{section.title}</strong>
              </label>)}</div>
          </details>;
        })}</div>
      </section>
      {error && <p className="error" role="alert">{error}</p>}
      <button type="submit" className="cta goal-submit" disabled={busy || selected.length === 0}>
        {busy ? 'Создаём…' : 'Создать план'} <ArrowRight size={18}/></button>
    </form>
  </main>;
}

export function GoalDetailPage({ id, onNavigate, onToast }) {
  const [goal, setGoal] = useState(null);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    loadGoal(id).then(item => { if (active) setGoal(item); })
      .catch(problem => { if (active) setError(problem.message); });
    return () => { active = false; };
  }, [id]);
  async function mark(topic) {
    setBusy(topic.sectionNumber); setError('');
    try {
      const updated = await setGoalTopic(id, topic.sectionNumber, !topic.completedAt);
      setGoal(updated);
      if (!topic.completedAt && updated.completedCount === updated.totalCount) onToast('Все темы отмечены как изученные.');
    } catch (problem) { setError(problem.message); }
    finally { setBusy(''); }
  }
  async function moveToArchive() {
    setBusy('archive'); setError('');
    try {
      const updated = goal.archivedAt ? await restoreGoal(id) : await archiveGoal(id);
      setGoal(updated); onToast(updated.archivedAt ? 'Цель перенесена в архив.' : 'Цель снова активна.');
    } catch (problem) { setError(problem.message); }
    finally { setBusy(''); }
  }
  const next = goal?.topics.find(topic => !topic.completedAt);
  return <main className="page goals-page goal-detail-page">
    <button type="button" className="back" onClick={() => onNavigate('/goals')}><ArrowLeft size={18}/>Мои цели</button>
    {error && <p className="error" role="alert">{error}</p>}
    {!goal && !error && <p>Загружаем план…</p>}
    {goal && <>
      <p className="eyebrow">{typeName(goal.goalType)}{goal.archivedAt ? ' · АРХИВ' : ''}</p><h1>{goal.title}</h1>
      <div className="goal-detail-meta"><span>{subjectById(goal.subjectId)?.title || goal.subjectId}</span>
        {goal.targetDate && <span><CalendarDots size={17}/>До {displayDate(goal.targetDate)}</span>}</div>
      <Progress goal={goal}/>
      {!goal.archivedAt && next && <div className="goal-next"><div><span>СЛЕДУЮЩАЯ ТЕМА</span>
        <strong>{next.sectionNumber} · {next.title}</strong></div>
        <button type="button" className="cta" onClick={() => onNavigate(`/section/${next.sectionNumber}`)}>Открыть тему <ArrowRight size={17}/></button></div>}
      {!next && <p className="goal-complete"><CheckCircle size={20}/>Все темы отмечены как изученные.</p>}
      <section className="goal-plan"><h2>План по темам</h2><div className="goal-plan-list">
        {goal.topics.map((topic, index) => <div className="goal-plan-row" key={topic.sectionNumber}>
          <label><input type="checkbox" checked={Boolean(topic.completedAt)} disabled={Boolean(busy) || Boolean(goal.archivedAt)}
            onChange={() => mark(topic)} aria-label={`Тема ${topic.sectionNumber} изучена`}/></label>
          <span className="goal-plan-index">{String(index + 1).padStart(2, '0')}</span>
          <div><strong>{topic.sectionNumber} · {topic.title}</strong><small>{topic.completedAt ? 'Изучено' : `Глава ${topic.chapterId}`}</small></div>
          <button type="button" className="goal-topic-open" onClick={() => onNavigate(`/section/${topic.sectionNumber}`)}
            aria-label={`Открыть тему ${topic.sectionNumber}`}><ArrowRight size={20}/></button>
        </div>)}</div></section>
      <button type="button" className="goal-archive-action" disabled={Boolean(busy)} onClick={moveToArchive}>
        {goal.archivedAt ? 'Вернуть в активные' : 'Перенести в архив'}</button>
    </>}
  </main>;
}
