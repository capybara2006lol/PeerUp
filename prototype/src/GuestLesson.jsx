import { useEffect, useState } from 'react';
import { loadMentorProfile, loadMentorSlots } from './api';
import { getLanguage } from './i18n';

export function GuestLesson({mentorId}) {
  const [availability,setAvailability]=useState(null);
  const [failed,setFailed]=useState(false);
  useEffect(()=>{
    if (!mentorId || mentorId === 'select') return;
    let active=true;
    setFailed(false);
    setAvailability(null);
    Promise.all([loadMentorSlots(mentorId),loadMentorProfile(mentorId)]).then(([slots,profile])=>{
      if(active)setAvailability({slots:slots.filter(s=>s.status==='OPEN' && Date.parse(s.startsAt)>Date.now()),profile});
    }).catch(()=>{if(active)setFailed(true)});
    return ()=>{active=false};
  },[mentorId]);
  return <section className="guest-lesson">
    <p>Индивидуальный платный урок в Zoom. Цена в PeerUp пока не указана. Оплата на сайте недоступна.</p>
    <p>Ментор публикует время на 30, 45 или 60 минут. Запись на свободное время подтверждается сразу. До начала можно отменить запись и выбрать другое свободное время.</p>
    {availability && <p>{availability.profile.languages || 'Язык занятия пока не указан.'}</p>}
    {(!mentorId || mentorId === 'select') && <a href="/mentors">Рейтинг менторов</a>}
    {failed && <p>Не удалось загрузить расписание.</p>}
    {availability && <><h2>Ближайшее свободное время</h2>{availability.slots.length
      ? <ul>{availability.slots.slice(0,3).map(slot=><li key={slot.id}>{new Intl.DateTimeFormat(getLanguage(),{dateStyle:'medium',timeStyle:'short'}).format(new Date(slot.startsAt))} · {slot.durationMinutes} мин.</li>)}</ul>
      : <p>Свободного времени пока нет.</p>}</>}
  </section>;
}
