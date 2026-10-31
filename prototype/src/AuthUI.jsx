import { useEffect, useState } from 'react';
import { MentorProfileEditor } from './MentorProfileUI';
import { chapters } from './bookCatalog';
import { ArrowRight, BookOpen, UserCircle, UsersThree } from '@phosphor-icons/react';

export const roleLabels = {
  STUDENT: 'Студент',
  MENTOR: 'Ментор',
  TEACHER: 'Преподаватель',
  ADMIN: 'Администратор',
  SUPERADMIN: 'Суперадмин',
};

export const canAnswer = role => ['MENTOR', 'TEACHER', 'SUPERADMIN'].includes(role);
export const canManageUsers = role => ['ADMIN', 'SUPERADMIN'].includes(role);

export function AuthPage({ mode, onSubmit, onSwitch }) {
  const registering = mode === 'register';
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [selectedRole, setSelectedRole] = useState('STUDENT');
  const [institution, setInstitution] = useState('');
  const [faculty, setFaculty] = useState('');
  const [program, setProgram] = useState('');
  const [courseYear, setCourseYear] = useState('');
  const [studyGoal, setStudyGoal] = useState('');
  const [professionalStatus, setProfessionalStatus] = useState('');
  const [experienceNote, setExperienceNote] = useState('');
  const [expertiseChapters, setExpertiseChapters] = useState([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setError('');
    if (registering && new TextEncoder().encode(password).length > 72) {
      setError('Пароль слишком длинный.');
      return;
    }
    if (registering && selectedRole !== 'STUDENT' && expertiseChapters.length === 0) {
      setError('Выберите хотя бы одну главу статистики.');
      return;
    }
    setBusy(true);
    try { await onSubmit({ email: email.trim(), password, ...(registering ? {
      displayName: displayName.trim(), selectedRole, institution: institution.trim(), faculty: faculty.trim(),
      program: program.trim(), courseYear: (selectedRole === 'STUDENT' || (selectedRole === 'MENTOR' && professionalStatus === 'STUDENT')) && courseYear ? Number(courseYear) : null,
      studyGoal: selectedRole === 'STUDENT' ? studyGoal : null,
      professionalStatus: selectedRole === 'TEACHER' ? 'TEACHER' : selectedRole === 'MENTOR' ? professionalStatus : null,
      experienceNote: experienceNote.trim(), expertiseChapters,
    } : {}) }); }
    catch (problem) { setError(problem.message); }
    finally { setBusy(false); }
  }

  return <main className="auth-page">
    <div className="auth-card">
      <p className="eyebrow">PEERUP</p>
      <h1>{registering ? 'Создать аккаунт' : 'Войти'}</h1>
      <p className="auth-intro">{registering ? 'Выбери, как будешь пользоваться PeerUp.' : 'Продолжи работу в PeerUp.'}</p>
      <form onSubmit={submit}>
        {registering && <fieldset className="role-choice"><legend>Я хочу быть</legend><div className="role-options">
          <label className={selectedRole === 'STUDENT' ? 'selected' : ''}><input type="radio" name="selected-role" value="STUDENT" checked={selectedRole === 'STUDENT'} onChange={() => setSelectedRole('STUDENT')}/><strong>Студент</strong><span>Читать и задавать вопросы</span></label>
          <label className={selectedRole === 'MENTOR' ? 'selected' : ''}><input type="radio" name="selected-role" value="MENTOR" checked={selectedRole === 'MENTOR'} onChange={() => setSelectedRole('MENTOR')}/><strong>Ментор</strong><span>Помогать с вопросами</span></label>
          <label className={selectedRole === 'TEACHER' ? 'selected' : ''}><input type="radio" name="selected-role" value="TEACHER" checked={selectedRole === 'TEACHER'} onChange={() => setSelectedRole('TEACHER')}/><strong>Преподаватель</strong><span>Объяснять темы студентам</span></label>
        </div></fieldset>}
        {registering && <><label htmlFor="auth-name">Имя</label><input id="auth-name" value={displayName} onChange={event => setDisplayName(event.target.value)} autoComplete="name" minLength="2" maxLength="80" required /></>}
        {registering && <div className="registration-details">
          <label htmlFor="auth-institution">Учебное заведение</label><input id="auth-institution" value={institution} onChange={event=>setInstitution(event.target.value)} maxLength="120" placeholder="Название вуза или колледжа"/>
          <label htmlFor="auth-faculty">Факультет</label><input id="auth-faculty" value={faculty} onChange={event=>setFaculty(event.target.value)} maxLength="120" required/>
          <label htmlFor="auth-program">Направление</label><input id="auth-program" value={program} onChange={event=>setProgram(event.target.value)} maxLength="160" placeholder="Например, экономика" required/>
          {(selectedRole === 'STUDENT' || (selectedRole === 'MENTOR' && professionalStatus === 'STUDENT')) && <><label htmlFor="auth-course">Курс</label><select id="auth-course" value={courseYear} onChange={event=>setCourseYear(event.target.value)} required><option value="">Выберите курс</option>{[1,2,3,4,5,6].map(value=><option key={value} value={value}>{value}</option>)}</select></>}
          {selectedRole === 'STUDENT' && <><label htmlFor="auth-goal">Для чего вы изучаете предмет?</label><select id="auth-goal" value={studyGoal} onChange={event=>setStudyGoal(event.target.value)} required><option value="">Выберите цель</option><option value="EXAM">Подготовка к экзамену</option><option value="INTERNAL_EXAM">Внутренний экзамен</option><option value="SKILLS">Развитие навыков</option><option value="REVIEW">Повторение тем</option><option value="OTHER">Другое</option></select></>}
          {selectedRole === 'MENTOR' && <><label htmlFor="auth-status">Ваш статус</label><select id="auth-status" value={professionalStatus} onChange={event=>setProfessionalStatus(event.target.value)} required><option value="">Выберите статус</option><option value="STUDENT">Студент</option><option value="GRADUATE">Выпускник</option><option value="TEACHER">Преподаватель</option></select></>}
          {selectedRole !== 'STUDENT' && <><label htmlFor="auth-experience">Опыт преподавания или помощи</label><textarea id="auth-experience" value={experienceNote} onChange={event=>setExperienceNote(event.target.value)} maxLength="500" rows="3" placeholder="Кратко расскажите о своём опыте"/><fieldset className="expertise-choice"><legend>В каких главах статистики вы можете помочь?</legend><div>{chapters.map(chapter=><label key={chapter.id}><input type="checkbox" checked={expertiseChapters.includes(chapter.id)} onChange={event=>setExpertiseChapters(items=>event.target.checked?[...items,chapter.id]:items.filter(id=>id!==chapter.id))}/><span>{chapter.id}. {chapter.title}</span></label>)}</div></fieldset></>}
        </div>}
        <label htmlFor="auth-email">Email</label><input id="auth-email" type="email" value={email} onChange={event => setEmail(event.target.value)} autoComplete="email" required />
        <label htmlFor="auth-password">Пароль</label><input id="auth-password" type="password" value={password} onChange={event => setPassword(event.target.value)} autoComplete={registering ? 'new-password' : 'current-password'} minLength={registering ? 12 : undefined} required />
        {registering && <small>{selectedRole !== 'STUDENT' ? 'Заявку рассмотрит администратор. До одобрения доступен аккаунт студента. ' : ''}Пароль — не менее 12 символов.</small>}
        {error && <p className="auth-error" role="alert">{error}</p>}
        <button className="cta" type="submit" disabled={busy}>{busy ? 'Подождите…' : registering ? 'Зарегистрироваться' : 'Войти'}<ArrowRight size={18}/></button>
      </form>
      <button className="auth-switch" type="button" onClick={onSwitch}>{registering ? 'Уже есть аккаунт? Войти' : 'Нет аккаунта? Зарегистрироваться'}</button>
    </div>
  </main>;
}

export function ProfilePage({ user, onSave, onApplyMentor, onNavigate, onToast }) {
  const [displayName, setDisplayName] = useState(user.displayName);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const [applying, setApplying] = useState(false);
  useEffect(() => setDisplayName(user.displayName), [user.displayName]);

  async function submit(event) {
    event.preventDefault();
    setError('');
    setSaved(false);
    const name = displayName.trim();
    if (name.length < 2) { setError('Имя должно содержать не менее двух символов.'); return; }
    setBusy(true);
    try { await onSave(name); setSaved(true); }
    catch (problem) { setError(problem.message); }
    finally { setBusy(false); }
  }

  async function applyMentor() {
    setError('');
    setApplying(true);
    try { await onApplyMentor(); }
    catch (problem) { setError(problem.message); }
    finally { setApplying(false); }
  }

  return <main className="page profile-page">
    <p className="eyebrow">АККАУНТ</p>
    <h1>Профиль</h1>
    <div className="profile-card">
      <div className="profile-heading"><span className="profile-avatar"><UserCircle size={36} weight="regular"/></span><div><strong>{user.displayName}</strong><span>{roleLabels[user.role]}</span></div></div>
      <form onSubmit={submit}>
        <label htmlFor="profile-name">Имя</label><input id="profile-name" value={displayName} onChange={event => { setDisplayName(event.target.value); setSaved(false); }} autoComplete="name" minLength="2" maxLength="80" required/>
        <label htmlFor="profile-email">Email</label><input id="profile-email" value={user.email} readOnly/>
        <p className="profile-role">Роль <strong>{roleLabels[user.role]}</strong></p>
        {user.faculty && <div className="profile-study"><span>{user.institution}</span><strong>{user.faculty} · {user.program}</strong>{user.courseYear && <span>Курс {user.courseYear}</span>}</div>}
        {error && <p className="auth-error" role="alert">{error}</p>}
        {saved && <p className="profile-success" role="status">Изменения сохранены.</p>}
        <button className="cta" type="submit" disabled={busy || displayName.trim() === user.displayName}>{busy ? 'Сохраняем…' : 'Сохранить имя'}</button>
      </form>
      {user.role === 'STUDENT' && <div className="mentor-application">
        <h2>Стать ментором</h2>
        {user.mentorRequestStatus === 'PENDING'
          ? <p role="status">Заявка на роль {user.requestedRole === 'TEACHER' ? 'преподавателя' : 'ментора'} отправлена. После подтверждения администратором появится доступ к вопросам студентов.</p>
          : <><p>{user.mentorRequestStatus === 'REJECTED' ? 'Предыдущая заявка не была одобрена. Можно отправить новую.' : 'Хочешь помогать студентам с вопросами по статистике?'}</p><button type="button" className="outline-button" disabled={applying} onClick={applyMentor}>{applying ? 'Отправляем…' : 'Отправить заявку ментора'}</button></>}
      </div>}
    </div>
    {(user.role === 'MENTOR' || user.role === 'TEACHER') && <MentorProfileEditor user={user} onNavigate={onNavigate} onToast={onToast}/>}
  </main>;
}

export function AccessGate({ title, denied, onLogin, onKnowledge }) {
  return <main className="auth-page"><div className="auth-card access-card">
    {denied ? <UsersThree size={30}/> : <BookOpen size={30}/>}
    <h1>{denied ? 'Нет доступа' : title}</h1>
    <p className="auth-intro">{denied ? 'Эта страница предназначена для другой роли.' : 'Войди в аккаунт, чтобы продолжить.'}</p>
    <button className="cta" type="button" onClick={denied ? onKnowledge : onLogin}>{denied ? 'База знаний' : 'Войти'}<ArrowRight size={18}/></button>
  </div></main>;
}

export function AdminUsers({ users, currentId, actorRole, onChange }) {
  const [busyId, setBusyId] = useState('');
  const [error, setError] = useState('');
  async function change(id, role) {
    setError('');
    setBusyId(id);
    try { await onChange(id, role); }
    catch (problem) { setError(problem.message); }
    finally { setBusyId(''); }
  }
  return <div className="page admin-page">
    <h1>Пользователи</h1>
    <p className="admin-lead">{actorRole === 'SUPERADMIN' ? 'Назначай любые роли, включая администратора.' : 'Назначай роли студента, наставника и преподавателя.'}</p>
    {error && <p className="auth-error" role="alert">{error}</p>}
    <div className="admin-user-list">{[...users].sort((a,b) => (b.mentorRequestStatus === 'PENDING') - (a.mentorRequestStatus === 'PENDING')).map(user => <div className="admin-user-row" key={user.id}>
      <div><strong>{user.displayName}</strong><span>{user.email}</span>{user.mentorRequestStatus === 'PENDING' && <span className="mentor-pending">Заявка: {roleLabels[user.requestedRole] || 'Ментор'}</span>}</div>
      <label><span className="sr-only">Роль {user.displayName}</span><select value={user.role} disabled={user.id === currentId || busyId === user.id} onChange={event => change(user.id, event.target.value)}>
        {Object.entries(roleLabels).filter(([value]) => actorRole === 'SUPERADMIN' || !['ADMIN', 'SUPERADMIN'].includes(value)).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
      </select></label>
    </div>)}</div>
  </div>;
}
