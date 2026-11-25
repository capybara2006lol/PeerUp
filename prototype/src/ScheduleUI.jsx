import { track } from './analytics.js';
import { useEffect, useState } from 'react';
import { ArrowRight, CheckCircle, Clock, LinkSimple, UsersThree } from '@phosphor-icons/react';
import {
  bookMentorSlot, cancelSlotBooking, closeMentorSlot, completeLessonRequest, completeSlotBooking,
  decideLessonRequest, extendMentorSlot, joinSlotWaitlist, leaveSlotWaitlist,
  loadMentorLeaderboard, loadMentorLessonRequests, loadMentorSlotBookings, loadMentorSlots,
  loadMentorWaitlist, loadOwnSlots, loadStudentLessonRequests, loadStudentSlotBookings,
  loadStudentWaitlist, openMentorSlot, setBookingZoomLink,
} from './api';
import './schedule.css';

const localInputTime = value => new Date(value - new Date().getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
const localTime = value => new Date(value).toLocaleString('ru-RU', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
const slotLabel = slot => `${localTime(slot.startsAt)} · ${slot.durationMinutes} мин`;
const legacyStatus = item => item.completedAt ? 'Урок проведён' : ({ REQUESTED: 'Ожидает ответа', ACCEPTED: 'Ментор согласен', DECLINED: 'Отклонена' })[item.status];
const bookingStatus = status => ({ CONFIRMED: 'Записан', CANCELLED: 'Отменён', COMPLETED: 'Урок проведён' })[status] || status;
const waitStatus = entry => entry.status === 'WAITING' && new Date(entry.startsAt) < new Date()
  ? 'Время прошло' : ({ WAITING: `В очереди · №${entry.position}`, ASSIGNED: 'Записан', CANCELLED: 'Отменено' })[entry.status];

function TopicFields({ catalog, chapterId, setChapterId, sectionNumber, setSectionNumber, note, setNote }) {
  const chapter = catalog.chapters.find(item => String(item.id) === chapterId);
  return <div className="schedule-topic-fields">
    <label>Глава<select aria-label="Глава" value={chapterId} onChange={event => { setChapterId(event.target.value); setSectionNumber(''); }} required>
      <option value="">Выберите главу</option>
      {catalog.chapters.map(item => <option key={item.id} value={item.id}>{item.id}. {item.title}</option>)}
    </select></label>
    <label>Тема<select aria-label="Тема" value={sectionNumber} onChange={event => setSectionNumber(event.target.value)} disabled={!chapter} required>
      <option value="">Выберите тему</option>
      {chapter?.sections.map(item => <option key={item.number} value={item.number}>{item.number} · {item.title}</option>)}
    </select></label>
    <label>Что хотите разобрать? <small>Необязательно</small><textarea rows="3" maxLength="2000" value={note}
      onChange={event => setNote(event.target.value)} placeholder="Вопрос или задача к уроку"/></label>
  </div>;
}

export function StudentSchedulePage({ catalog, mentorId, initialSection, onNavigate, onToast }) {
  const [mentors, setMentors] = useState([]);
  const [selectedMentor, setSelectedMentor] = useState(mentorId && mentorId !== 'select' ? mentorId : '');
  const [chapterId, setChapterId] = useState(initialSection ? String(catalog.getSection(initialSection)?.chapterId || '') : '');
  const [sectionNumber, setSectionNumber] = useState(catalog.getSection(initialSection)?.number || '');
  const [note, setNote] = useState('');
  const [slots, setSlots] = useState(null);
  const [bookings, setBookings] = useState([]);
  const [waitlist, setWaitlist] = useState([]);
  const [oldRequests, setOldRequests] = useState([]);
  const [wantedAt, setWantedAt] = useState('');
  const [wantedDuration, setWantedDuration] = useState(30);
  const [busyId, setBusyId] = useState('');
  const [error, setError] = useState('');

  useEffect(() => { if (mentorId && mentorId !== 'select') setSelectedMentor(mentorId); }, [mentorId]);
  useEffect(() => {
    let active = true;
    const refresh = () => Promise.all([loadMentorLeaderboard(), loadStudentSlotBookings(),
      loadStudentWaitlist(), loadStudentLessonRequests()]).then(([people, reserved, waiting, earlier]) => {
      if (!active) return;
      const approved = people.filter(person => person.role === 'MENTOR');
      setMentors(approved); setBookings(reserved); setWaitlist(waiting); setOldRequests(earlier);
      if (mentorId && mentorId !== 'select' && !approved.some(person => person.id === mentorId)) setSelectedMentor('');
    }).catch(problem => { if (active) setError(problem.message); });
    refresh();
    const timer = setInterval(refresh, 15_000);
    return () => { active = false; clearInterval(timer); };
  }, [mentorId]);
  useEffect(() => {
    if (!selectedMentor) { setSlots([]); return; }
    let active = true;
    const refresh = () => loadMentorSlots(selectedMentor).then(items => { if (active) setSlots(items); })
      .catch(problem => { if (active) setError(problem.message); });
    setSlots(null); refresh();
    const timer = setInterval(refresh, 15_000);
    return () => { active = false; clearInterval(timer); };
  }, [selectedMentor]);

  async function reload() {
    const [reserved, waiting, available] = await Promise.all([
      loadStudentSlotBookings(), loadStudentWaitlist(), selectedMentor ? loadMentorSlots(selectedMentor) : Promise.resolve([]),
    ]);
    setBookings(reserved); setWaitlist(waiting); setSlots(available);
  }
  function requireTopic() {
    if (!selectedMentor || !sectionNumber) { setError('Сначала выбери ментора и тему.'); return false; }
    return true;
  }
  async function book(slot) {
    if (!requireTopic()) return;
    setBusyId(slot.id); setError('');
    try {
      const result = await bookMentorSlot({ slotId: slot.id, sectionNumber, note: note.trim() });
      if (result?.status === 'CONFIRMED') track('booking_confirmed');
      await reload(); onToast('Вы записаны на урок. Ментор получил уведомление.');
    } catch (problem) { setError(problem.message); }
    finally { setBusyId(''); }
  }
  async function join(slot = null) {
    if (!requireTopic()) return;
    if (!slot && (!wantedAt || new Date(wantedAt) <= new Date())) {
      setError('Выбери будущее время для очереди.'); return;
    }
    setBusyId(slot?.id || 'wait'); setError('');
    try {
      const entry = await joinSlotWaitlist({ mentorId: selectedMentor,
        startsAt: slot?.startsAt || new Date(wantedAt).toISOString(),
        durationMinutes: slot?.durationMinutes || Number(wantedDuration), sectionNumber, note: note.trim() });
      await reload(); onToast(`Вы в очереди на это время: №${entry.position}.`);
      if (!slot) setWantedAt('');
    } catch (problem) { setError(problem.message); }
    finally { setBusyId(''); }
  }
  async function cancelBooking(id) {
    setBusyId(id); setError('');
    try { await cancelSlotBooking(id); await reload(); onToast('Запись отменена. Свободное место предложено первому в очереди.'); }
    catch (problem) { setError(problem.message); } finally { setBusyId(''); }
  }
  async function leave(id) {
    setBusyId(id); setError('');
    try { await leaveSlotWaitlist(id); await reload(); onToast('Вы вышли из очереди.'); }
    catch (problem) { setError(problem.message); } finally { setBusyId(''); }
  }

  const activeBookings = bookings.filter(item => item.status !== 'CANCELLED');
  const activeWaitlist = waitlist.filter(item => item.status === 'WAITING' && new Date(item.startsAt) > new Date());
  return <main className="page schedule-page">
    <p className="eyebrow">ИНДИВИДУАЛЬНОЕ ЗАНЯТИЕ</p><h1>Zoom-уроки</h1>
    <p className="schedule-intro">Выбери свободное время ментора или встань в очередь. Если ментор добавит ссылку Zoom, она появится в записи.</p>
    {error && <p className="error" role="alert">{error}</p>}
    <div className="schedule-layout">
      <div className="schedule-main">
        <section className="schedule-panel"><h2>Выбери ментора и тему</h2>
          {mentors.length === 0 ? <p>Одобренных менторов пока нет. <button type="button" className="link" onClick={() => onNavigate('/mentors')}>Посмотреть рейтинг</button></p> : <>
            <label className="schedule-field">Ментор<select aria-label="Ментор" value={selectedMentor} onChange={event => setSelectedMentor(event.target.value)}>
              <option value="">Выберите ментора</option>
              {mentors.map(mentor => <option key={mentor.id} value={mentor.id}>{mentor.displayName}</option>)}
            </select></label>
            <TopicFields {...{ catalog, chapterId, setChapterId, sectionNumber, setSectionNumber, note, setNote }}/>
          </>}
        </section>
        {selectedMentor && <section className="schedule-panel"><div className="schedule-panel-head"><h2>Слоты ментора</h2><span>{slots?.length || 0} доступно для просмотра</span></div>
          {slots === null ? <p>Загружаем расписание…</p> : slots.length === 0 ? <p>Ментор пока не открыл слоты. Ниже можно выбрать время и встать в очередь.</p> :
            <div className="schedule-slot-list">{slots.map(slot => <div className="schedule-slot" key={slot.id}>
              <div><strong>{localTime(slot.startsAt)}</strong><span><Clock size={16}/>{slot.durationMinutes} минут · {slot.status === 'OPEN' ? 'свободно' : 'занято'}</span></div>
              <button type="button" className={slot.status === 'OPEN' ? 'cta' : 'outline-button'} disabled={Boolean(busyId)}
                onClick={() => slot.status === 'OPEN' ? book(slot) : join(slot)}>
                {slot.status === 'OPEN' ? 'Записаться' : 'В очередь'} <ArrowRight size={17}/>
              </button>
            </div>)}</div>}
        </section>}
        {selectedMentor && <section className="schedule-panel"><h2>Нужного времени нет?</h2>
          <p>Укажи точное время и длительность. Если такой слот освободится или ментор откроет его, первый в очереди запишется автоматически.</p>
          <div className="schedule-custom-time"><label>Дата и время<input type="datetime-local" value={wantedAt}
            min={localInputTime(Date.now() + 60_000)} onChange={event => setWantedAt(event.target.value)}/></label>
            <label>Длительность<select value={wantedDuration} onChange={event => setWantedDuration(Number(event.target.value))}>
              <option value={30}>30 минут</option><option value={45}>45 минут</option><option value={60}>60 минут</option>
            </select></label><button type="button" className="outline-button" disabled={Boolean(busyId)} onClick={() => join()}>Встать в очередь <ArrowRight size={17}/></button></div>
        </section>}
      </div>
      <aside className="schedule-side">
        <section className="schedule-panel"><h2>Мои уроки</h2>
          {activeBookings.length === 0 ? <p>Записей пока нет.</p> : activeBookings.map(item => <article className="schedule-my-item" key={item.id}>
            <strong>{item.mentorName}</strong><span>{localTime(item.startsAt)} · {item.durationMinutes} минут</span>
            <span>Тема {item.sectionNumber} · {bookingStatus(item.status)}</span>
            {item.zoomUrl && <a href={item.zoomUrl} target="_blank" rel="noopener noreferrer"><LinkSimple size={16}/>Открыть Zoom</a>}
            {item.status === 'CONFIRMED' && !item.zoomUrl && <small>Ссылка Zoom пока не добавлена.</small>}
            {item.status === 'CONFIRMED' && new Date(item.startsAt) > new Date() &&
              <button type="button" className="schedule-text-action" disabled={Boolean(busyId)} onClick={() => cancelBooking(item.id)}>Отменить запись</button>}
            {item.status === 'COMPLETED' && <button type="button" className="schedule-text-action" onClick={() => onNavigate(`/mentors/${item.mentorId}`)}>Оставить отзыв</button>}
          </article>)}
        </section>
        <section className="schedule-panel"><h2>Моя очередь</h2>
          {activeWaitlist.length === 0 ? <p>Ожидающих запросов нет.</p> : activeWaitlist.map(item => <article className="schedule-my-item" key={item.id}>
            <strong>{item.mentorName}</strong><span>{localTime(item.startsAt)} · {item.durationMinutes} минут</span>
            <span>{waitStatus(item)}</span><button type="button" className="schedule-text-action" disabled={Boolean(busyId)} onClick={() => leave(item.id)}>Выйти из очереди</button>
          </article>)}
        </section>
        {oldRequests.length > 0 && <details className="schedule-panel schedule-legacy"><summary>Ранее отправленные заявки ({oldRequests.length})</summary>
          {oldRequests.map(item => <article className="schedule-my-item" key={item.id}><strong>{item.mentorName}</strong>
            <span>{localTime(item.preferredAt)} · тема {item.sectionNumber}</span><span>{legacyStatus(item)}</span></article>)}
        </details>}
      </aside>
    </div>
  </main>;
}

function ZoomLinkEditor({ booking, onSave, busy }) {
  const [url, setUrl] = useState(booking.zoomUrl || '');
  useEffect(() => setUrl(booking.zoomUrl || ''), [booking.zoomUrl, booking.id]);
  return <form className="schedule-zoom-form" onSubmit={event => { event.preventDefault(); onSave(booking.id, url.trim()); }}>
    <label>Ссылка на Zoom<input type="url" value={url} onChange={event => setUrl(event.target.value)}
      placeholder="https://zoom.us/j/..." required maxLength={500}/></label>
    <button type="submit" className="outline-button" disabled={busy || !url.trim()}>Сохранить ссылку</button>
  </form>;
}

export function MentorSchedulePage({ onToast }) {
  const [slots, setSlots] = useState(null);
  const [bookings, setBookings] = useState([]);
  const [waitlist, setWaitlist] = useState([]);
  const [oldRequests, setOldRequests] = useState([]);
  const [startsAt, setStartsAt] = useState('');
  const [duration, setDuration] = useState(30);
  const [busyId, setBusyId] = useState('');
  const [error, setError] = useState('');

  async function refresh() {
    const [opened, reserved, waiting, earlier] = await Promise.all([
      loadOwnSlots(), loadMentorSlotBookings(), loadMentorWaitlist(), loadMentorLessonRequests(),
    ]);
    setSlots(opened); setBookings(reserved); setWaitlist(waiting); setOldRequests(earlier);
  }
  useEffect(() => {
    let active = true;
    const load = () => Promise.all([loadOwnSlots(), loadMentorSlotBookings(), loadMentorWaitlist(),
      loadMentorLessonRequests()]).then(([opened, reserved, waiting, earlier]) => {
      if (active) { setSlots(opened); setBookings(reserved); setWaitlist(waiting); setOldRequests(earlier); }
    }).catch(problem => { if (active) setError(problem.message); });
    load(); const timer = setInterval(load, 15_000);
    return () => { active = false; clearInterval(timer); };
  }, []);
  async function run(id, action, success) {
    setBusyId(id); setError('');
    try { await action(); await refresh(); onToast(success); return true; }
    catch (problem) { setError(problem.message); return false; }
    finally { setBusyId(''); }
  }
  async function open(event) {
    event.preventDefault();
    if (!startsAt || new Date(startsAt) <= new Date()) { setError('Выбери будущее время.'); return; }
    const saved = await run('open', () => openMentorSlot({ startsAt: new Date(startsAt).toISOString(), durationMinutes: Number(duration) }),
      'Слот открыт. Если на это время уже была очередь, первый студент записан автоматически.');
    if (saved) setStartsAt('');
  }
  const visibleSlots = [...(slots || [])].sort((a, b) => {
    const aPast = new Date(a.endsAt) < new Date();
    const bPast = new Date(b.endsAt) < new Date();
    return Number(aPast) - Number(bPast) || (aPast ? new Date(b.startsAt) - new Date(a.startsAt) : new Date(a.startsAt) - new Date(b.startsAt));
  });
  return <main className="page schedule-page">
    <p className="eyebrow">КАБИНЕТ МЕНТОРА</p><h1>Мои слоты</h1>
    <p className="schedule-intro">Открывай удобное время. Студент запишется сразу; если есть очередь, место получит первый в ней.</p>
    {error && <p className="error" role="alert">{error}</p>}
    <div className="schedule-layout">
      <div className="schedule-main">
        <section className="schedule-panel"><h2>Открыть слот</h2>
          <form className="schedule-open-form" onSubmit={open}>
            <label>Дата и время<input type="datetime-local" value={startsAt} min={localInputTime(Date.now() + 60_000)}
              onChange={event => setStartsAt(event.target.value)} required/></label>
            <label>Длительность<select value={duration} onChange={event => setDuration(Number(event.target.value))}>
              <option value={30}>30 минут</option><option value={45}>45 минут</option><option value={60}>60 минут</option>
            </select></label><button className="cta" type="submit" disabled={Boolean(busyId)}>Открыть время <ArrowRight size={18}/></button>
          </form>
        </section>
        <section className="schedule-panel"><h2>Расписание</h2>
          {slots === null ? <p>Загружаем расписание…</p> : visibleSlots.length === 0 ? <p>Открытых слотов пока нет.</p> :
            <div className="schedule-slot-list">{visibleSlots.map(slot => {
              const booking = bookings.find(item => item.slotId === slot.id && item.status === 'CONFIRMED') ||
                bookings.find(item => item.slotId === slot.id && item.status === 'COMPLETED');
              const future = new Date(slot.startsAt) > new Date();
              return <article className="schedule-mentor-slot" key={slot.id}>
                <div className="schedule-mentor-slot-head"><div><strong>{slotLabel(slot)}</strong><span>{booking?.status === 'COMPLETED' ? 'Урок проведён' : slot.status === 'OPEN' ? 'Свободно' : 'Студент записан'}</span></div>
                  {future && <button type="button" className="schedule-text-action" disabled={Boolean(busyId)}
                    onClick={() => run(slot.id, () => closeMentorSlot(slot.id), slot.status === 'BOOKED' ? 'Урок отменён. Студент получил уведомление.' : 'Слот убран.')}>Убрать слот</button>}</div>
                {booking && <div className="schedule-booking-detail"><p><UsersThree size={17}/>{booking.studentName} · тема {booking.sectionNumber}</p>
                  {booking.note && <p>{booking.note}</p>}
                  {booking.status === 'CONFIRMED' && <ZoomLinkEditor booking={booking} busy={Boolean(busyId)} onSave={(id, url) =>
                    run(id, () => setBookingZoomLink(id, url), 'Ссылка Zoom отправлена студенту.')}/>}
                  {booking.status === 'CONFIRMED' && new Date(slot.endsAt) <= new Date() &&
                    <button type="button" className="outline-button" disabled={Boolean(busyId)} onClick={() => run(booking.id,
                      () => completeSlotBooking(booking.id), 'Урок отмечен как проведённый. Студент может оставить отзыв.')}><CheckCircle size={17}/> Урок проведён</button>}
                </div>}
                {slot.durationMinutes < 60 && new Date(slot.endsAt) > new Date() && <div className="schedule-extend">
                  <span>Продлить:</span>{[45, 60].filter(value => value > slot.durationMinutes).map(value =>
                    <button type="button" key={value} disabled={Boolean(busyId)} onClick={() => run(slot.id,
                      () => extendMentorSlot(slot.id, value), `Слот продлён до ${value} минут.`)}>{value} мин</button>)}
                </div>}
              </article>;
            })}</div>}
        </section>
        {oldRequests.length > 0 && <details className="schedule-panel schedule-legacy"><summary>Ранее отправленные заявки ({oldRequests.length})</summary>
          {oldRequests.map(item => <article className="schedule-my-item" key={item.id}>
            <strong>{item.studentName} · тема {item.sectionNumber}</strong><span>{localTime(item.preferredAt)} · {legacyStatus(item)}</span>
            {item.status === 'REQUESTED' && <div className="schedule-inline-actions">
              <button type="button" className="outline-button" disabled={Boolean(busyId)} onClick={() => run(item.id,
                () => decideLessonRequest(item.id, 'accept'), 'Заявка принята. Студент получил уведомление.')}>Принять</button>
              <button type="button" className="schedule-text-action" disabled={Boolean(busyId)} onClick={() => run(item.id,
                () => decideLessonRequest(item.id, 'decline'), 'Заявка отклонена. Студент получил уведомление.')}>Отклонить</button></div>}
            {item.status === 'ACCEPTED' && !item.completedAt && new Date(item.preferredAt) <= new Date() &&
              <button type="button" className="outline-button" disabled={Boolean(busyId)} onClick={() => run(item.id,
                () => completeLessonRequest(item.id), 'Урок отмечен как проведённый.')}>Урок проведён</button>}
          </article>)}
        </details>}
      </div>
      <aside className="schedule-side"><section className="schedule-panel"><h2>Ожидают время</h2>
        {waitlist.length === 0 ? <p>Очередь пуста.</p> : waitlist.map(item => {
          const alreadyOpened = slots?.some(slot => slot.startsAt === item.startsAt && slot.durationMinutes === item.durationMinutes);
          return <article className="schedule-my-item" key={item.id}><strong>{item.studentName} · №{item.position}</strong>
            <span>{localTime(item.startsAt)} · {item.durationMinutes} минут</span><span>Тема {item.sectionNumber}</span>
            {!alreadyOpened && <button type="button" className="schedule-text-action" onClick={() => {
              setStartsAt(localInputTime(new Date(item.startsAt).getTime())); setDuration(item.durationMinutes);
              scrollTo({ top: 0, behavior: 'smooth' });
            }}>Открыть это время</button>}
          </article>;
        })}
      </section></aside>
    </div>
  </main>;
}
