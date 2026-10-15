import { useState } from 'react';
import { ArrowLeft, ArrowRight, BookOpen, CheckCircle, House, UploadSimple, UsersThree, XCircle } from '@phosphor-icons/react';
import { roleLabels } from './AuthUI';
import { subjects } from './knowledgeCatalog';

const adminSections = [
  { path: '/admin', label: 'Обзор', icon: House },
  { path: '/admin/mentors', label: 'Заявки менторов', icon: CheckCircle },
  { path: '/admin/books', label: 'Книги', icon: BookOpen },
  { path: '/admin/users', label: 'Пользователи', icon: UsersThree },
];

export function AdminShell({ route, user, onNavigate, children }) {
  return <main className="admin-workspace">
    <aside className="admin-navigation" aria-label="Навигация админки">
      <div className="admin-navigation-brand"><small>PEERUP</small><strong>Админка</strong><span>{roleLabels[user.role]}</span></div>
      <nav>{adminSections.map(section => { const Icon = section.icon; return <button key={section.path} type="button" className={route === section.path ? 'active' : ''} aria-current={route === section.path ? 'page' : undefined} onClick={() => onNavigate(section.path)}><Icon size={20}/>{section.label}</button>; })}</nav>
      <button className="admin-site-link" type="button" onClick={() => onNavigate('/knowledge')}><ArrowLeft size={18}/>К сайту</button>
    </aside>
    <div className="admin-content">{children}</div>
  </main>;
}

export function AdminDashboard({ users, books, onNavigate }) {
  const pending = users.filter(user => user.mentorRequestStatus === 'PENDING');
  const mentors = users.filter(user => user.role === 'MENTOR');
  return <div className="admin-screen">
    <div className="admin-screen-heading"><div><p className="eyebrow">УПРАВЛЕНИЕ PEERUP</p><h1>Обзор</h1></div></div>
    <div className="admin-stats">
      <button type="button" onClick={() => onNavigate('/admin/mentors')}><span>Заявки менторов</span><strong>{pending.length}</strong><small>Рассмотреть <ArrowRight size={15}/></small></button>
      <button type="button" onClick={() => onNavigate('/admin/books')}><span>Книги в библиотеке</span><strong>{books.filter(book => book.published).length + 1}</strong><small>Управлять <ArrowRight size={15}/></small></button>
      <button type="button" onClick={() => onNavigate('/admin/users')}><span>Менторы</span><strong>{mentors.length}</strong><small>Все пользователи <ArrowRight size={15}/></small></button>
    </div>
    <section className="admin-panel">
      <div className="admin-panel-head"><h2>Новые заявки</h2><button type="button" onClick={() => onNavigate('/admin/mentors')}>Все заявки <ArrowRight size={16}/></button></div>
      {pending.length ? <div className="admin-compact-list">{pending.slice(0, 4).map(user => <div key={user.id}><span className="admin-initials">{user.displayName.slice(0, 1).toUpperCase()}</span><div><strong>{user.displayName}</strong><span>{user.email}</span></div><button type="button" onClick={() => onNavigate('/admin/mentors')}>Рассмотреть</button></div>)}</div>
        : <p className="admin-empty">Новых заявок нет.</p>}
    </section>
  </div>;
}

export function MentorApplications({ users, onApprove, onReject }) {
  const [busyId, setBusyId] = useState('');
  const [error, setError] = useState('');
  const pending = users.filter(user => user.mentorRequestStatus === 'PENDING');
  const mentors = users.filter(user => user.role === 'MENTOR');
  async function decide(id, action) {
    setError(''); setBusyId(id);
    try { await action(id); }
    catch (problem) { setError(problem.message); }
    finally { setBusyId(''); }
  }
  return <div className="admin-screen">
    <div className="admin-screen-heading"><div><p className="eyebrow">КОМАНДА</p><h1>Заявки менторов</h1><p>Одобренный ментор сможет отвечать на вопросы студентов.</p></div></div>
    {error && <p className="auth-error" role="alert">{error}</p>}
    <section className="admin-panel"><div className="admin-panel-head"><h2>Ожидают решения</h2><span className="admin-count">{pending.length}</span></div>
      {pending.length ? <div className="admin-application-list">{pending.map(user => <div className="admin-application" key={user.id}>
        <span className="admin-initials">{user.displayName.slice(0, 1).toUpperCase()}</span><div className="admin-application-info"><strong>{user.displayName}</strong><span>{user.email}</span></div>
        <div className="admin-application-actions"><button type="button" className="approve" disabled={busyId === user.id} onClick={() => decide(user.id, id => onApprove(id, 'MENTOR'))}><CheckCircle size={18}/>Одобрить</button><button type="button" disabled={busyId === user.id} onClick={() => decide(user.id, onReject)}><XCircle size={18}/>Отклонить</button></div>
      </div>)}</div> : <p className="admin-empty">Заявок пока нет.</p>}
    </section>
    <section className="admin-panel"><div className="admin-panel-head"><h2>Действующие менторы</h2><span className="admin-count">{mentors.length}</span></div>
      {mentors.length ? <div className="admin-compact-list">{mentors.map(user => <div key={user.id}><span className="admin-initials">{user.displayName.slice(0, 1).toUpperCase()}</span><div><strong>{user.displayName}</strong><span>{user.email}</span></div><span className="admin-state live">Ментор</span></div>)}</div> : <p className="admin-empty">Менторов пока нет.</p>}
    </section>
  </div>;
}

export function AdminBooks({ books, onUpload, onPublish, onNavigate }) {
  const [busy, setBusy] = useState(false);
  const [busyId, setBusyId] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [pdfName, setPdfName] = useState('');
  const [coverName, setCoverName] = useState('');

  async function submit(event) {
    event.preventDefault(); setError(''); setSuccess('');
    const form = event.currentTarget;
    const fields = new FormData(form);
    const pdf = fields.get('pdf');
    const cover = fields.get('cover');
    if (!pdf?.size || pdf.size > 50 * 1024 * 1024) { setError('Выбери PDF размером до 50 МБ.'); return; }
    if (cover?.size > 3 * 1024 * 1024) { setError('Обложка должна быть не больше 3 МБ.'); return; }
    if (!cover?.size) fields.delete('cover');
    setBusy(true);
    try {
      const book = await onUpload(fields);
      form.reset(); setPdfName(''); setCoverName('');
      setSuccess(`«${book.title}» опубликована в разделе «${book.subject} → Книги».`);
    } catch (problem) { setError(problem.message); }
    finally { setBusy(false); }
  }
  async function publish(book) {
    setError(''); setBusyId(book.id);
    try { await onPublish(book.id, !book.published); }
    catch (problem) { setError(problem.message); }
    finally { setBusyId(''); }
  }
  return <div className="admin-screen">
    <div className="admin-screen-heading"><div><p className="eyebrow">БАЗА ЗНАНИЙ</p><h1>Книги</h1><p>Загруженные книги появятся внутри выбранного предмета.</p></div></div>
    <section className="admin-panel admin-upload-panel"><div className="admin-panel-head"><h2>Добавить книгу</h2></div>
      <form className="admin-book-form" onSubmit={submit}>
        <div className="admin-form-grid"><label>Название<input name="title" maxLength="200" minLength="2" placeholder="Название книги" required/></label><label>Авторы<input name="authors" maxLength="250" minLength="2" placeholder="Имя автора" required/></label></div>
        <label>Предмет<select name="subject" required>{subjects.map(subject => <option key={subject.id} value={subject.title}>{subject.title}</option>)}</select></label>
        <label>Краткое описание<textarea name="description" rows="3" minLength="10" maxLength="2000" placeholder="О чём эта книга и кому она подойдёт" required/></label>
        <div className="admin-form-grid"><label className="admin-file-field"><span>PDF книги · до 50 МБ</span><input name="pdf" type="file" accept=".pdf,application/pdf" onChange={event => setPdfName(event.target.files?.[0]?.name || '')} required/><em>{pdfName || 'Выбрать PDF'}</em></label><label className="admin-file-field"><span>Обложка · PNG/JPEG, до 3 МБ</span><input name="cover" type="file" accept=".png,.jpg,.jpeg,image/png,image/jpeg" onChange={event => setCoverName(event.target.files?.[0]?.name || '')}/><em>{coverName || 'Выбрать обложку (необязательно)'}</em></label></div>
        {error && <p className="auth-error" role="alert">{error}</p>}{success && <p className="admin-success" role="status">{success}</p>}
        <button className="cta" type="submit" disabled={busy}><UploadSimple size={20}/>{busy ? 'Загружаем…' : 'Опубликовать книгу'}</button>
      </form>
    </section>
    <section className="admin-panel"><div className="admin-panel-head"><h2>В библиотеке</h2><span className="admin-count">{books.length + 1}</span></div>
      <div className="admin-book-list"><div className="admin-book-row"><img src="/assets/statistics-cover.jpg" alt=""/><div><strong>Statistics</strong><span>James T. McClave · Terry Sincich</span><small>Основная книга курса</small></div><span className="admin-state live">Опубликована</span><button type="button" onClick={() => onNavigate('/book/statistics')}>Открыть <ArrowRight size={16}/></button></div>
      {books.map(book => <div className="admin-book-row" key={book.id}><div className="admin-book-mini-cover"><BookOpen size={25}/></div><div><strong>{book.title}</strong><span>{book.authors} · {book.subject}</span><small>{Math.max(1, Math.round(book.pdfSize / 1024 / 1024))} МБ · PDF</small></div><span className={'admin-state ' + (book.published ? 'live' : 'draft')}>{book.published ? 'Опубликована' : 'Скрыта'}</span><div className="admin-book-actions">{book.published && <button type="button" onClick={() => onNavigate(`/book/${book.id}`)}>Открыть</button>}<button type="button" disabled={busyId === book.id} onClick={() => publish(book)}>{book.published ? 'Скрыть' : 'Опубликовать'}</button></div></div>)}</div>
    </section>
  </div>;
}
