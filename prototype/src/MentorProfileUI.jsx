import { PagePlaceholder } from './PagePlaceholder';
import { revealOnScroll } from './reveal.js';
import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Certificate, Medal, Star, Trophy, X } from '@phosphor-icons/react';
import { loadMentorProfile, saveMentorProfile, saveMentorReview } from './api';
import { chapters } from './bookCatalog';
import './mentor-profile.css';

const editableItems = values => values.map(item => ({
  title: item.title || '', organization: item.organization || '', year: item.year ?? '', url: item.url || '',
}));
const blankItem = () => ({ title: '', organization: '', year: '', url: '' });
const itemPayload = values => values.map(item => ({
  title: item.title.trim(), organization: item.organization.trim(),
  year: item.year === '' ? null : Number(item.year), url: item.url.trim(),
}));
const dateLabel = value => new Date(value).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' });
const counted = (value, one, few, many) => `${value} ${value % 10 === 1 && value % 100 !== 11 ? one : value % 10 >= 2 && value % 10 <= 4 && (value % 100 < 12 || value % 100 > 14) ? few : many}`;

function ProfileItemsEditor({ title, itemLabel, values, onChange }) {
  const update = (index, field, value) => onChange(values.map((item, position) => position === index ? { ...item, [field]: value } : item));
  return <section className="mentor-edit-section">
    <div className="mentor-edit-section-head"><h3>{title}</h3><button className="outline-button" type="button" disabled={values.length >= 12} onClick={() => onChange([...values, blankItem()])}>Добавить</button></div>
    {values.length === 0 && <p className="mentor-edit-hint">Записей пока нет.</p>}
    {values.map((item, index) => <div className="mentor-edit-item" key={index}>
      <div className="mentor-edit-item-head"><strong>{itemLabel} {index + 1}</strong><button type="button" aria-label={`Удалить ${itemLabel.toLocaleLowerCase('ru')} ${index + 1}`} onClick={() => onChange(values.filter((_, position) => position !== index))}><X size={18}/></button></div>
      <label>Название<input value={item.title} onChange={event => update(index, 'title', event.target.value)} maxLength={160} minLength={2} required/></label>
      <div className="mentor-edit-pair"><label>Организация<input value={item.organization} onChange={event => update(index, 'organization', event.target.value)} maxLength={160}/></label><label>Год<input type="number" value={item.year} onChange={event => update(index, 'year', event.target.value)} min="1900" max={new Date().getFullYear() + 1}/></label></div>
      <label>Ссылка на подтверждение<input type="url" value={item.url} onChange={event => update(index, 'url', event.target.value)} placeholder="https://" pattern="https://.*" title="Ссылка должна начинаться с https://" maxLength={500}/></label>
    </div>)}
  </section>;
}

export function MentorProfileEditor({ user, onNavigate, onToast }) {
  const [profile, setProfile] = useState(null);
  const [languages, setLanguages] = useState('');
  const [bio, setBio] = useState('');
  const [achievements, setAchievements] = useState([]);
  const [certificates, setCertificates] = useState([]);
  const [expertiseChapters, setExpertiseChapters] = useState([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let active = true;
    loadMentorProfile(user.id).then(data => {
      if (!active) return;
      setProfile(data); setBio(data.bio); setLanguages(data.languages || ''); setAchievements(editableItems(data.achievements));
      setCertificates(editableItems(data.certificates));
      setExpertiseChapters(data.expertiseChapters || []);
    }).catch(problem => { if (active) setError(problem.message); });
    return () => { active = false; };
  }, [user.id]);

  async function submit(event) {
    event.preventDefault(); setError(''); setBusy(true);
    try {
      const data = await saveMentorProfile({ bio: bio.trim(), languages: languages.trim(), achievements: itemPayload(achievements), certificates: itemPayload(certificates), expertiseChapters });
      setProfile(data); setBio(data.bio); setLanguages(data.languages || ''); setAchievements(editableItems(data.achievements));
      setCertificates(editableItems(data.certificates));
      setExpertiseChapters(data.expertiseChapters || []);
      onToast('Профиль ментора сохранён.');
    } catch (problem) { setError(problem.message); }
    finally { setBusy(false); }
  }

  return <section className="mentor-editor" aria-label="Публичный профиль ментора">
    <div className="mentor-editor-heading"><div><p className="eyebrow">ДЛЯ СТУДЕНТОВ</p><h2>Профиль ментора</h2></div><a className="link" href={`/mentors/${user.id}`}>Посмотреть профиль <ArrowRight size={17}/></a></div>
    {error && <p className="auth-error" role="alert">{error}</p>}
    {!profile && !error && <PagePlaceholder/>}
    {profile && <>
      <div className="mentor-editor-rating"><span><Medal size={20}/>{profile.points} баллов · {counted(profile.answersCount, 'ответ', 'ответа', 'ответов')}</span><span><Star size={20}/>{profile.averageRating == null ? 'Нет оценок' : `${profile.averageRating} / 5 · ${counted(profile.reviewCount, 'отзыв', 'отзыва', 'отзывов')}`}</span></div>
      <form onSubmit={submit} className="mentor-edit-form">
        <label>Языки занятий<input value={languages} onChange={event=>setLanguages(event.target.value)} maxLength={160}/></label>
        <label>О себе<textarea value={bio} onChange={event => setBio(event.target.value)} maxLength={2000} rows={5} placeholder="Расскажите, какие темы объясняете и как помогаете студентам"/></label>
        <fieldset className="expertise-choice"><legend>Мои темы статистики</legend><div>{chapters.map(chapter=><label key={chapter.id}><input type="checkbox" checked={expertiseChapters.includes(chapter.id)} onChange={event=>setExpertiseChapters(items=>event.target.checked?[...items,chapter.id]:items.filter(id=>id!==chapter.id))}/><span>{chapter.id}. {chapter.title}</span></label>)}</div></fieldset>
        <ProfileItemsEditor title="Достижения" itemLabel="Достижение" values={achievements} onChange={setAchievements}/>
        <ProfileItemsEditor title="Сертификаты" itemLabel="Сертификат" values={certificates} onChange={setCertificates}/>
        <button className="cta" type="submit" disabled={busy}>{busy ? 'Сохраняем…' : 'Сохранить профиль'}</button>
      </form>
    </>}
  </section>;
}

function PublicItems({ title, values, icon: Icon }) {
  if (!values.length) return null;
  return <section ref={revealOnScroll} className="mentor-public-section"><h2><Icon size={23}/>{title}</h2><div className="mentor-public-items">{values.map((item, index) => <div className="mentor-public-item" key={`${item.title}-${index}`}>
    <strong>{item.title}</strong><span>{[item.organization, item.year].filter(Boolean).join(' · ')}</span>
    {item.url && <a href={item.url} target="_blank" rel="noopener noreferrer">Посмотреть ссылку <ArrowRight size={15}/></a>}
  </div>)}</div></section>;
}

export function MentorDetailPage({ mentorId, user, onNavigate, onToast }) {
  const [profile, setProfile] = useState(null);
  const [rating, setRating] = useState(5);
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let active = true;
    loadMentorProfile(mentorId).then(data => {
      if (!active) return;
      setProfile(data); setRating(data.myReview?.rating || 5); setText(data.myReview?.text || '');
    }).catch(problem => { if (active) setError(problem.message); });
    return () => { active = false; };
  }, [mentorId, user?.id]);

  async function submit(event) {
    event.preventDefault(); setError(''); setBusy(true);
    try {
      const editing = Boolean(profile?.myReview);
      const data = await saveMentorReview(mentorId, { rating: Number(rating), text: text.trim() });
      setProfile(data); onToast(editing ? 'Отзыв сохранён.' : 'Отзыв отправлен.');
    } catch (problem) { setError(problem.message); }
    finally { setBusy(false); }
  }

  return <main className="page mentor-public-page">
    <a className="back" href={'/mentors'}><ArrowLeft size={18}/>Все менторы</a>
    {error && <p className="auth-error" role="alert">{error}</p>}
    {!profile && !error && <PagePlaceholder/>}
    {profile && <>
      <p className="eyebrow">МЕНТОР PEERUP</p><h1>{profile.displayName}</h1>
      <div className="mentor-public-metrics"><div><Medal size={24}/><strong>{profile.points}</strong><span>баллов · {counted(profile.answersCount, 'ответ', 'ответа', 'ответов')}</span></div><div><Star size={24}/><strong>{profile.averageRating == null ? '—' : `${profile.averageRating} / 5`}</strong><span>{counted(profile.reviewCount, 'отзыв', 'отзыва', 'отзывов')}</span></div></div>
      <section ref={revealOnScroll} className="mentor-public-section"><h2>О себе</h2><p>{profile.bio || 'Ментор пока не добавил описание.'}</p></section>
      {!!profile.expertiseChapters?.length && <section ref={revealOnScroll} className="mentor-public-section"><h2>Темы, с которыми помогает</h2><p>{profile.expertiseChapters.map(id=>chapters.find(chapter=>chapter.id===id)?.title).filter(Boolean).join(' · ')}</p></section>}
      <p>{profile.languages || 'Язык занятия пока не указан.'}</p>
      <PublicItems title="Достижения" values={profile.achievements} icon={Trophy}/>
      <PublicItems title="Сертификаты" values={profile.certificates} icon={Certificate}/>
      {profile.role === 'MENTOR' && (!user || user.role === 'STUDENT') && <a className="cta mentor-book-action" href={`/book-lesson/${mentorId}`}>Выбрать время Zoom-урока <ArrowRight size={18}/></a>}
      <section ref={revealOnScroll} className="mentor-public-section mentor-review-section"><h2>Отзывы</h2>
        {profile.canReview ? <form className="mentor-review-form" onSubmit={submit}>
          <h3>{profile.myReview ? 'Изменить свой отзыв' : 'Оставить отзыв'}</h3>
          <label>Оценка<select value={rating} onChange={event => setRating(event.target.value)}>{[5,4,3,2,1].map(value => <option value={value} key={value}>{value} из 5</option>)}</select></label>
          <label>Отзыв<textarea value={text} onChange={event => setText(event.target.value)} minLength={10} maxLength={2000} rows={4} required placeholder="Как ментор помог вам разобраться в теме?"/></label>
          <button className="cta" type="submit" disabled={busy}>{busy ? 'Сохраняем…' : profile.myReview ? 'Сохранить отзыв' : 'Отправить отзыв'}</button>
        </form> : user?.role === 'STUDENT' && <p className="mentor-review-note">Отзыв можно оставить после ответа ментора или урока, отмеченного как проведённый.</p>}
        {!profile.reviews.length && <p className="mentor-review-note">Отзывов пока нет.</p>}
        {profile.reviews.map((review, index) => <article className="mentor-review" key={`${review.studentId}-${index}`}><div><strong>{review.studentName}</strong><span>★ {review.rating} / 5 · {dateLabel(review.createdAt)}</span></div><p>{review.text}</p></article>)}
      </section>
    </>}
  </main>;
}
