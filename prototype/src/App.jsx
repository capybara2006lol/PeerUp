import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { ArrowRight, ArrowLeft, Bell, BookOpen, BookBookmark, CalendarDots, ChatCircleDots, ChatCircleText, CheckCircle, GearSix, GraduationCap, House, List, MagnifyingGlass, Medal, SignOut, Star, Target, UserCircle, UsersThree, X } from '@phosphor-icons/react';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { chapters as initialChapters, relatedLessons } from './bookCatalog';
import { createQuestion, loadCatalog, loadMentorQuestions, loadStudentQuestions, answerQuestion, register, login, loadMe, logout, savedToken, loadUsers, changeUserRole, updateProfile, requestMentorRole, rejectMentorRequest, loadBooks, loadAdminBooks, uploadBook, setBookPublished, uploadedBookPdfUrl, uploadedBookCoverUrl, loadNotifications, readNotification, readAllNotifications, loadBookmarks, addBookmark, removeBookmark } from './api';
import { AccessGate, AdminUsers, AuthPage, ProfilePage, canAnswer, canManageUsers, roleLabels } from './AuthUI';
import { AdminBooks, AdminDashboard, AdminShell, MentorApplications } from './AdminUI';
import { MentorLeaderboard, MentorScoreCard, MentorLessonRequests } from './MentorFeatures';
import { StudentSchedulePage, MentorSchedulePage } from './ScheduleUI';
import { GoalCreatePage, GoalDetailPage, GoalsPage } from './GoalUI';
import { MentorDetailPage } from './MentorProfileUI';
import { NotificationsPage, NotificationToast } from './NotificationUI';
import { KnowledgePage, SubjectPage, EmptyMaterialsPage, isMaterialCategory } from './KnowledgeUI';
import { booksForSubject, subjectById, subjectForBook } from './knowledgeCatalog';
import { LanguageSwitcher } from './LanguageSwitcher';
import { getLanguage, t } from './i18n.js';
import { localizedNotification } from './notificationText.js';
import { formatCount } from './formatCount.js';
import { rememberUser, storedUser } from './authStorage.js';
import { TopicMentors } from './TopicMentors';

const lessons = [
  { id:'intro', title:'Что такое описательная статистика?', lead:'Как превратить набор чисел в понятную картину.', body:'Описательная статистика помогает увидеть типичное значение, разброс и необычные наблюдения. Она не объясняет причину результата, но помогает задать правильные вопросы.', quiz:'Что помогает заметить необычное значение?', choices:['Распределение данных','Название курса','Цвет таблицы'], right:0 },
  { id:'mean', title:'Среднее и медиана: в чём разница?', lead:'Две характеристики центра данных, которые могут сильно отличаться.', body:'Пять студентов решали задачу 2, 3, 3, 4 и 18 минут. Среднее время: (2 + 3 + 3 + 4 + 18) ÷ 5 = 6 минут. Медиана — число в середине упорядоченного ряда: 3 минуты. Значение 18 повышает среднее, но не меняет медиану.', quiz:'Для набора 1, 2, 2, 3, 10 чему равны среднее и медиана?', choices:['Среднее 3,6; медиана 2','Среднее 2; медиана 3,6','Среднее 10; медиана 2'], right:0 },
  { id:'spread', title:'Разброс данных', lead:'Почему одного среднего недостаточно.', body:'В двух группах средний балл может быть одинаковым. Но если в первой все набрали около 70, а во второй часть получила 40 и часть 100, группы сильно различаются. Размах и стандартное отклонение помогают описать эту разницу.', quiz:'У какой группы разброс больше?', choices:['68, 70, 72','40, 70, 100','Одинаковый'], right:1 },
  { id:'charts', title:'Как читать графики и диаграммы', lead:'Подписи, масштаб и форма распределения.', body:'Сначала проверь подписи осей и единицы измерения. Гистограмма показывает, как часто значения попадают в интервалы. Изменение во времени удобнее читать по линии, а распределение — по гистограмме.', quiz:'Что проверить перед сравнением столбцов?', choices:['Цвет заголовка','Масштаб и подписи осей','Имя автора'], right:1 },
];
const routeNow = () => decodeURIComponent(location.hash.slice(1) || '/');
const go = (path) => { location.hash = path; scrollTo(0,0); };
const getLesson = (id) => lessons.find(x=>x.id===id) || lessons[1];
const short = (text) => text.length > 90 ? text.slice(0,90)+'…' : text;
const makeCatalog = source => {
  const chapters = source.map(chapter => ({
    ...chapter,
    title: t(chapter.title), summary: t(chapter.summary), goal: t(chapter.goal),
    sections: chapter.sections.map(section => ({
      ...section, title: t(section.title), summary: t(section.summary),
    })),
  }));
  const sections = chapters.flatMap(chapter => chapter.sections);
  return { chapters, sections,
    getChapter: id => chapters.find(chapter => chapter.id === Number(id)),
    getSection: number => sections.find(section => section.number === number) };
};
const CatalogContext = createContext(makeCatalog(initialChapters));
const useCatalog = () => useContext(CatalogContext);
const questionContext = (q, getSection) => q?.section && getSection(q.section)
  ? { title: `${q.section} · ${getSection(q.section).title}`, lead: getSection(q.section).summary, route: `/section/${q.section}` }
  : { title: getLesson(q?.lesson).title, lead: getLesson(q?.lesson).lead, route: `/lesson/${q?.lesson || 'mean'}` };
const statisticsBookId = 'statistics';
const sessionRetryMessage = 'Нет связи с сервером. Вход сохранён; проверка повторится автоматически.';
// The PDF includes 27 front-matter pages before the book's printed page 1.
const pdfPageFor = section => section?.page ? Number(section.page) + 27 : 1;

function Logo(){ return <button className="logo" onClick={()=>go('/')} aria-label="PeerUp — главная"><GraduationCap className="brand-cap" size={36} weight="duotone" aria-hidden="true"/>Peer<span>Up</span></button> }
const sidebarGroups = user => [
  { label: 'ОСНОВНОЕ', items: [
    { id: 'home', label: 'Главная', path: '/', icon: House },
    { id: 'knowledge', label: 'База знаний', path: '/knowledge', icon: BookBookmark },
    { id: 'topics', label: 'Темы', path: '/topics', icon: BookOpen },
    ...(user ? [{ id: 'notifications', label: 'Уведомления', path: '/notifications', icon: Bell }, { id: 'profile', label: 'Профиль', path: '/profile', icon: UserCircle }] : []),
    { id: 'settings', label: 'Настройки', path: '/settings', icon: GearSix },
  ] },
  ...(!user || user.role === 'STUDENT' ? [{ label: 'ОБУЧЕНИЕ', items: [
    ...(user?.role === 'STUDENT' ? [{ id: 'goals', label: 'Мои цели', path: '/goals', icon: Target }] : []),
    { id: 'ask', label: 'Задать вопрос', path: '/ask', icon: ChatCircleText },
    ...(user?.role === 'STUDENT' ? [{ id: 'questions', label: 'Мои вопросы', path: '/my-questions', icon: ChatCircleDots }] : []),
    ...(user?.role === 'STUDENT' ? [{ id: 'lessons', label: 'Zoom-уроки', path: '/book-lesson', icon: CalendarDots }] : []),
  ] }] : []),
  { label: 'МЕНТОРЫ', items: [{ id: 'leaderboard', label: 'Рейтинг менторов', path: '/mentors', icon: Medal }] },
  ...(canAnswer(user?.role) || canManageUsers(user?.role) ? [{ label: 'РАБОТА', items: [
    ...(canAnswer(user?.role) ? [{ id: 'mentor', label: 'Вопросы студентов', path: '/mentor', icon: UsersThree }] : []),
    ...(user?.role === 'MENTOR' || user?.role === 'TEACHER' ? [{ id: 'mentorLessons', label: user.role === 'MENTOR' ? 'Мои слоты' : 'Заявки на уроки', path: '/mentor/lessons', icon: CalendarDots }] : []),
    ...(canManageUsers(user?.role) ? [{ id: 'admin', label: 'Админка', path: '/admin', icon: UsersThree }] : []),
  ] }] : []),
];
const activeNav = route => route === '/' ? 'home' : route === '/mentors' || route.startsWith('/mentors/') ? 'leaderboard'
  : route.startsWith('/goals') ? 'goals' : route.startsWith('/book-lesson') ? 'lessons' : route.startsWith('/mentor/lessons') ? 'mentorLessons'
  : route.startsWith('/mentor') ? 'mentor'
  : route.startsWith('/admin') ? 'admin' : route === '/notifications' ? 'notifications' : route === '/ask' || route.startsWith('/ask-topic/') ? 'ask'
  : route === '/my-questions' || route.startsWith('/question/') ? 'questions' : route === '/profile' ? 'profile' : route === '/settings' ? 'settings' : route === '/topics' || route.startsWith('/chapter/') || route.startsWith('/section/') ? 'topics' : 'knowledge';
function Sidebar({route,open,onClose,user}) {
  const selected=activeNav(route);
  return <aside id="peerup-sidebar" className={'app-sidebar'+(open?' is-open':'')} aria-label="Основная навигация">
    <div className="sidebar-mobile-head"><span>Навигация</span><button type="button" onClick={onClose} aria-label="Закрыть меню"><X size={23}/></button></div>
    <nav>{sidebarGroups(user).map(group=><div className="sidebar-group" key={group.label}>
      <p className="sidebar-group-label">{group.label}</p>
      {group.items.map(item=>{
        const Icon=item.icon;
        return <button key={item.id} type="button" className={'sidebar-link'+(selected===item.id?' is-active':'')} aria-current={selected===item.id?'page':undefined} onClick={()=>{go(item.path);onClose()}}>
          <Icon size={26} weight="regular" aria-hidden="true"/><span>{item.label}</span>
        </button>;
      })}
    </div>)}</nav>
  </aside>;
}
function Header({route,menuOpen,onMenuToggle,user,onLogout,unreadCount=0,showMenu=true}){
  const items=sidebarGroups(user).flatMap(group=>group.items);
  const primaryIds=['home','knowledge','topics','ask','leaderboard'];
  const selected=activeNav(route);
  const navigate=path=>{go(path);if(menuOpen)onMenuToggle()};
  const drawerGroups=[
    {label:'ОСНОВНОЕ',ids:['home','knowledge','topics']},
    {label:'ОБУЧЕНИЕ',ids:['ask','goals','questions','lessons']},
    {label:'МЕНТОРЫ',ids:['leaderboard','mentor','mentorLessons']},
    {label:'ПРОФИЛЬ',ids:['profile','notifications','settings','admin']},
  ];
  return <header className="header site-header"><div className="site-header-main"><Logo/>
    {showMenu&&<nav className="top-primary" aria-label="Основная навигация">{items.filter(item=>primaryIds.includes(item.id)).map(item=><button key={item.id} className={selected===item.id?'active':''} type="button" aria-current={selected===item.id?'page':undefined} onClick={()=>navigate(item.path)}>{item.label}</button>)}</nav>}
    <div className="header-actions">{showMenu&&<button className="header-search" type="button" onClick={()=>navigate('/topics')} aria-label="Поиск материалов"><MagnifyingGlass size={20}/><span>Поиск материалов...</span></button>}<span className="header-language"><LanguageSwitcher/></span>{user?<><button className="notification-bell" type="button" onClick={()=>navigate('/notifications')} aria-label={`Уведомления: ${unreadCount} непрочитанных`}><Bell size={23}/>{unreadCount>0&&<span className="notification-badge">{unreadCount>99?'99+':unreadCount}</span>}</button><button className="header-user profile-shortcut" type="button" onClick={()=>navigate('/profile')} aria-label="Открыть профиль"><strong>{user.displayName}</strong><span>{roleLabels[user.role]}</span></button><button className="mobile-avatar" type="button" onClick={()=>navigate('/profile')} aria-label="Открыть профиль"><UserCircle size={28} weight="duotone"/></button></>:<button className="header-login" type="button" onClick={()=>navigate('/login')}>Войти</button>}{showMenu&&<button type="button" className="top-menu-toggle" aria-label={menuOpen?'Закрыть меню':'Открыть меню'} aria-controls="peerup-top-menu" aria-expanded={menuOpen} onClick={onMenuToggle}>{menuOpen?<X size={22}/>:<List size={22}/>}<span>Меню</span></button>}</div>
  </div>{showMenu&&menuOpen&&<><button className="mobile-menu-scrim" type="button" aria-label="Закрыть меню" onClick={onMenuToggle}/><nav id="peerup-top-menu" className="top-menu" aria-label="Все разделы"><div className="drawer-heading"><Logo/><button type="button" aria-label="Закрыть меню" onClick={onMenuToggle}><X size={22}/></button></div><button className="drawer-primary" type="button" onClick={()=>navigate('/ask')}><ChatCircleText size={24}/>Задать вопрос<ArrowRight size={20}/></button>{drawerGroups.map(group=><div className="drawer-group" key={group.label}><p>{group.label}</p>{group.ids.map(id=>items.find(item=>item.id===id)).filter(Boolean).map(item=>{const Icon=item.icon;return <button key={item.id} type="button" className={selected===item.id?'active':''} aria-current={selected===item.id?'page':undefined} onClick={()=>navigate(item.path)}><Icon size={23}/>{item.label}{item.id==='notifications'&&unreadCount>0&&<span className="top-unread">{unreadCount}</span>}</button>})}</div>)}<div className="drawer-footer"><LanguageSwitcher/>{user&&<button type="button" onClick={()=>{onLogout();onMenuToggle()}}><SignOut size={23}/>Выйти</button>}{!user&&<button type="button" onClick={()=>navigate('/login')}><UserCircle size={23}/>Войти</button>}</div></nav></>}</header>;
}
function MobileBottomNav({route,user}){
  const selected=activeNav(route);
  const entries=[
    {id:'home',label:'Главная',path:'/',icon:House},
    {id:'knowledge',label:'База знаний',path:'/knowledge',icon:BookBookmark},
    {id:'ask',label:'Задать вопрос',path:'/ask',icon:ChatCircleText},
    {id:'profile',label:'Профиль',path:user?'/profile':'/login',icon:UserCircle},
  ];
  return <nav className="mobile-bottom-nav" aria-label="Быстрая навигация">{entries.map(entry=>{const Icon=entry.icon;return <button key={entry.id} type="button" className={selected===entry.id?'active':''} aria-current={selected===entry.id?'page':undefined} onClick={()=>go(entry.path)}><Icon size={24} weight={selected===entry.id?'fill':'regular'}/><span>{entry.label}</span></button>})}</nav>;
}
function SettingsPage({user}){return <main className="page settings-page"><h1>Настройки</h1><section><h2>Язык сайта</h2><LanguageSwitcher/></section><section><h2>Быстрый доступ</h2><button className="outline-button" onClick={()=>go('/topics')}>Темы</button>{user&&<><button className="outline-button" onClick={()=>go('/notifications')}>Уведомления</button><button className="outline-button" onClick={()=>go('/profile')}>Профиль</button></>}</section></main>}
function CTA({children,onClick,type='button',light=false,disabled=false}){return <button type={type} className={'cta'+(light?' light':'')} onClick={onClick} disabled={disabled}>{children}<ArrowRight size={20}/></button>}

function Home({user}){
  const {sections, getChapter}=useCatalog();
  const [query,setQuery]=useState('');
  const normalized=query.trim().toLocaleLowerCase('ru');
  const matches=normalized?sections.filter(section=>`${section.number} ${section.title} ${section.summary} ${getChapter(section.chapterId).title}`.toLocaleLowerCase('ru').includes(normalized)).slice(0,5):[];
  return <main className="welcome-page">
    <section className="welcome-hero">
      <div className="welcome-copy">
        <p className="welcome-kicker">ДОБРО ПОЖАЛОВАТЬ В PEERUP</p>
        <h1>Учись в своём темпе.</h1>
        <p className="welcome-lead">Выбирай предмет, изучай материалы и спрашивай наставника, когда нужна помощь.</p>
        <CTA onClick={()=>go('/knowledge')}>База знаний</CTA>
      </div>
      <img className="welcome-photo" src="/assets/hero-study.webp" alt="Открытая тетрадь на учебном столе"/>
      <img className="welcome-illustration" src="/assets/hero-graduation.webp" alt="Академическая шапочка на книгах"/>
    </section>
    <section className="home-quick" aria-label="Популярные функции"><h2>Популярные функции</h2><div className="home-quick-grid">
      {[{label:'Рейтинг менторов',path:'/mentors',icon:Star},{label:user?.role==='STUDENT'?'Мои цели':'Темы',path:user?.role==='STUDENT'?'/goals':'/topics',icon:Target},{label:'Задать вопрос',path:'/ask',icon:ChatCircleDots},{label:'База знаний',path:'/knowledge',icon:BookBookmark}].map(item=>{const Icon=item.icon;return <button key={item.path} type="button" onClick={()=>go(item.path)}><Icon size={32} weight="regular"/><span>{item.label}</span></button>})}
    </div></section>
    <section className="home-recommended" aria-label="Рекомендуемые материалы"><div className="home-section-title"><h2>Рекомендуемые материалы</h2><button type="button" onClick={()=>go('/knowledge')}>Все <ArrowRight size={19}/></button></div><div className="home-materials">
      <button type="button" className="home-material" onClick={()=>go('/book/statistics')}><img src="/assets/statistics-cover.webp" alt="Обложка книги Statistics"/><span>Книга</span><strong>Statistics</strong><small>McClave & Sincich</small></button>
      <button type="button" className="home-material" onClick={()=>go('/topics')}><img src="/assets/hero-statistics.webp" alt="Учебные материалы по статистике"/><span>Темы</span><strong>Основы статистики</strong><small>Содержание курса</small></button>
    </div></section>
    <section className="home-help-banner"><div><h2>Нужна помощь с темой?</h2><p>Задай вопрос наставнику.</p></div><button type="button" onClick={()=>go('/ask')}>Задать вопрос <ArrowRight size={18}/></button></section>
    <section className="welcome-find" aria-label="Поиск темы">
      <div className="welcome-find-heading"><h2>Найти тему</h2><p>Поиск по темам статистики</p></div>
      <label className="welcome-search" htmlFor="welcome-topic-search"><MagnifyingGlass size={22}/><input id="welcome-topic-search" aria-label="Поиск темы" value={query} onChange={event=>setQuery(event.target.value)} placeholder="Название или номер темы"/></label>
      {normalized&&<div className="welcome-results" aria-live="polite">{matches.length?matches.map(section=><button key={section.number} type="button" onClick={()=>go(`/section/${section.number}`)}><span>{section.number}</span><strong>{section.title}</strong><small>Книга, с. {section.page}</small><ArrowRight size={17}/></button>):<p>Тема не найдена.</p>}</div>}
      {normalized&&<TopicMentors chapterIds={[...new Set(matches.map(section=>section.chapterId))]} onNavigate={go}/>}
    </section>
  </main>;
}

function UploadedCover({book, className=''}) {
  return book.hasCover
    ? <img className={className} src={uploadedBookCoverUrl(book.id)} alt={`Обложка книги ${book.title}`}/>
    : <div className={'uploaded-book-cover ' + className}><span>PEERUP · {book.subject}</span><strong>{book.title}</strong><small>{book.authors}</small></div>;
}

function Books({subject=subjectById('statistics'),uploadedBooks=[],bookError=''}){
  const {chapters,sections}=useCatalog();
  const subjectBooks=booksForSubject(uploadedBooks, subject);
  const statisticsBook=subjectBooks.find(book=>book.id===statisticsBookId);
  const otherBooks=subjectBooks.filter(book=>book.id!==statisticsBookId);
  const count=subjectBooks.length;
  return <main className="books-page">
    <div className="books-heading"><button className="back" type="button" onClick={()=>go(`/subjects/${subject.id}`)}><ArrowLeft size={18}/>{subject.title}</button><h1>Книги</h1><p>{formatCount(count, 'book')}</p></div>
    <div className="books-inner">
      <section className="books-collection" aria-label="Библиотека PeerUp">
        {bookError && <p className="books-error" role="alert">Не удалось загрузить новые книги. Попробуй обновить страницу.</p>}
        {count===0&&<p className="books-empty">Книг пока нет.</p>}
        <div className="books-grid">{statisticsBook&&<article className="book-card">
          <button className="book-cover-button" type="button" onClick={()=>go('/book/statistics')} aria-label="Открыть книгу Statistics"><img src="/assets/statistics-cover.webp" alt="Обложка книги Statistics, 12-е издание"/></button>
          <div className="book-card-body"><h3>{statisticsBook.title}</h3><p>{statisticsBook.authors}</p><span>{t('12-е издание')} · {formatCount(chapters.length, 'chapter')} · {formatCount(sections.length, 'topic')}</span><button type="button" onClick={()=>go('/book/statistics')}><BookOpen size={18}/>Открыть книгу</button></div>
        </article>}{otherBooks.map(book => <article className="book-card" key={book.id}>
          <button className="book-cover-button" type="button" onClick={()=>go(`/book/${book.id}`)} aria-label={`Открыть книгу ${book.title}`}><UploadedCover book={book}/></button>
          <div className="book-card-body"><h3>{book.title}</h3><p>{book.authors}</p><span>{book.subject} · PDF</span><button type="button" onClick={()=>go(`/book/${book.id}`)}><BookOpen size={18}/>Открыть книгу</button></div>
        </article>)}</div>
      </section>
    </div>
  </main>;
}

function BookDetail({book=null}){
  const {chapters}=useCatalog();
  if(book&&book.id!==statisticsBookId)return <main className="book-detail-page">
    <button className="back" onClick={()=>go(`/subjects/${subjectForBook(book).id}/books`)}><ArrowLeft size={18}/>К книгам</button>
    <section className="book-detail-layout" aria-label={`О книге ${book.title}`}>
      <UploadedCover book={book} className="book-detail-cover"/>
      <div className="book-detail-copy"><p className="eyebrow">{book.subject}</p><h1>{book.title}</h1><p className="book-detail-authors">{book.authors}</p><p className="book-detail-meta">PDF · {Math.max(1,Math.round(book.pdfSize/1024/1024))} МБ</p><h2>О книге</h2><p className="book-detail-description">{book.description}</p><CTA onClick={()=>go(`/book/${book.id}/read`)}>Читать книгу</CTA></div>
    </section>
  </main>;
  return <main className="book-detail-page">
    <button className="back" onClick={()=>go('/subjects/statistics/books')}><ArrowLeft size={18}/>К книгам</button>
    <section className="book-detail-layout" aria-label="О книге Statistics">
      <img className="book-detail-cover" src="/assets/statistics-cover.webp" alt="Обложка книги Statistics, 12-е издание"/>
      <div className="book-detail-copy">
        <p className="eyebrow">FUNDAMENTAL OF STATISTICS</p>
        <h1>{book?.title||'Statistics'}</h1>
        <p className="book-detail-authors">{book?.authors||'James T. McClave · Terry Sincich'}</p>
        <p className="book-detail-meta">12-е издание · 904 страницы · {formatCount(chapters.length, 'chapter')}</p>
        <h2>О книге</h2>
        <p className="book-detail-description">{book?.description||'Учебник по статистике: сбор и описание данных, вероятность, проверка гипотез и регрессия. Для студентов 1–2 курсов.'}</p>
        <CTA onClick={()=>go('/book/statistics/read')}>Читать книгу</CTA>
      </div>
    </section>
  </main>;
}

function PdfPage({document,page,zoom,title='Statistics'}){
  const canvasRef=useRef(null);
  const scrollRef=useRef(null);
  const [error,setError]=useState('');
  const [rendering,setRendering]=useState(true);
  const [containerWidth,setContainerWidth]=useState(0);
  useEffect(()=>{
    const observer=new ResizeObserver(entries=>setContainerWidth(Math.round(entries[0].contentRect.width)));
    observer.observe(scrollRef.current);
    return ()=>observer.disconnect();
  },[]);
  useEffect(()=>{scrollRef.current?.scrollTo(0,0)},[page]);
  useEffect(()=>{
    let cancelled=false;
    let renderTask;
    setError('');
    setRendering(true);
    document.getPage(page).then(pdfPage=>{
      if(cancelled)return;
      const canvas=canvasRef.current;
      const base=pdfPage.getViewport({scale:1});
      const available=Math.max(200,Math.min(900,containerWidth||canvas.parentElement.clientWidth-36));
      const viewport=pdfPage.getViewport({scale:Math.min(2.6,available/base.width)*zoom});
      const pixelRatio=Math.min(window.devicePixelRatio||1,2);
      canvas.width=Math.floor(viewport.width*pixelRatio);
      canvas.height=Math.floor(viewport.height*pixelRatio);
      canvas.style.width=`${viewport.width}px`;
      canvas.style.height=`${viewport.height}px`;
      renderTask=pdfPage.render({canvasContext:canvas.getContext('2d'),viewport,transform:pixelRatio===1?undefined:[pixelRatio,0,0,pixelRatio,0,0]});
      return renderTask.promise;
    }).then(()=>{if(!cancelled)setRendering(false)}).catch(problem=>{if(!cancelled&&problem.name!=='RenderingCancelledException'){setError('Не удалось показать страницу.');setRendering(false)}});
    return ()=>{cancelled=true;renderTask?.cancel()};
  },[document,page,zoom,containerWidth]);
  return <div className="book-pdf-scroll" ref={scrollRef}>{error?<p role="alert">{error}</p>:<>{rendering&&<span className="book-pdf-loading">Загружаем страницу…</span>}<canvas key={`${page}-${zoom}-${containerWidth}`} ref={canvasRef} aria-label={`Страница ${page} книги ${title}`}/></>}</div>;
}

function BookReader({initialNumber=null,book=null}){
  const {chapters,sections,getSection}=useCatalog();
  const pdfUrl=uploadedBookPdfUrl(book?.id||statisticsBookId);
  const initialSection=initialNumber?getSection(initialNumber):null;
  const [page,setPage]=useState(pdfPageFor(initialSection));
  const [zoom,setZoom]=useState(1);
  const [pdfDoc,setPdfDoc]=useState(null);
  const [pdfError,setPdfError]=useState(false);
  const bookId=book?.id||statisticsBookId;
  const [bookmarks,setBookmarks]=useState([]);
  const [showBookmarks,setShowBookmarks]=useState(false);
  const [bookmarkBusy,setBookmarkBusy]=useState(false);
  const [bookmarkError,setBookmarkError]=useState('');
  useEffect(()=>{
    let active=true;
    if(savedToken()) loadBookmarks().then(items=>{if(active)setBookmarks(items.filter(item=>item.bookId===bookId))}).catch(()=>{if(active)setBookmarkError('Не удалось загрузить закладки.')});
    else {try{setBookmarks(JSON.parse(localStorage.getItem(`peerup:bookmarks:${bookId}`)||'[]'))}catch{setBookmarks([])}}
    return()=>{active=false};
  },[bookId]);
  const currentBookmark=bookmarks.find(item=>item.pageNumber===page);
  async function toggleBookmark(){
    if(bookmarkBusy)return;
    setBookmarkBusy(true);
    setBookmarkError('');
    try{
      let next;
      if(savedToken()){
        if(currentBookmark){await removeBookmark(currentBookmark.id);next=bookmarks.filter(item=>item.id!==currentBookmark.id)}
        else next=[await addBookmark({bookId,pageNumber:page}),...bookmarks];
      }else{
        next=currentBookmark?bookmarks.filter(item=>item.pageNumber!==page):[{id:`local-${page}`,bookId,pageNumber:page},...bookmarks];
        localStorage.setItem(`peerup:bookmarks:${bookId}`,JSON.stringify(next));
      }
      setBookmarks(next);
    }catch{setBookmarkError('Не удалось сохранить закладку. Попробуйте ещё раз.')}finally{setBookmarkBusy(false)}
  }
  const currentSection=book?null:[...sections].reverse().find(section=>pdfPageFor(section)<=page);
  const currentChapter=chapters.find(chapter=>chapter.id===currentSection?.chapterId);
  useEffect(()=>{
    let cancelled=false;
    let loadingTask;
    import('pdfjs-dist').then(pdfjs=>{
      if(cancelled)return null;
      pdfjs.GlobalWorkerOptions.workerSrc=pdfWorkerUrl;
      loadingTask=pdfjs.getDocument({
        url:pdfUrl,disableStream:!pdfUrl.includes('/storage/v1/object/public/'),
        disableAutoFetch:true,rangeChunkSize:65536,
      });
      return loadingTask.promise;
    }).then(document=>{if(document&&!cancelled)setPdfDoc(document);else document?.destroy()}).catch(()=>{if(!cancelled)setPdfError(true)});
    return ()=>{cancelled=true;loadingTask?.destroy()};
  },[pdfUrl]);
  function turnPage(next){setPage(Math.max(1,Math.min(pdfDoc?.numPages||904,next)))}
  function jumpToPage(input){
    const requested=Number(input.value);
    const next=Number.isInteger(requested)&&requested>=1?Math.min(pdfDoc?.numPages||904,requested):page;
    input.value=String(next);
    turnPage(next);
  }
  function jumpToChapter(id){
    const chapter=chapters.find(item=>String(item.id)===id);
    if(chapter?.sections[0])turnPage(pdfPageFor(chapter.sections[0]));
  }
  function jumpToTopic(number){
    const section=getSection(number);
    if(section)turnPage(pdfPageFor(section));
  }
  return <main className="pdf-viewer-page" aria-label={`PDF книги ${book?.title||'Statistics'}`}>
    <div className="pdf-viewer-bar">
      <button className="pdf-viewer-back" type="button" onClick={()=>go(book?`/book/${book.id}`:'/book/statistics')}><ArrowLeft size={18}/>О книге</button>
      <strong>{book?.title||'Statistics'}.pdf</strong>
      <LanguageSwitcher/>
      <button className={'pdf-bookmark-toggle'+(currentBookmark?' is-saved':'')} type="button" disabled={bookmarkBusy||!pdfDoc} onClick={toggleBookmark} aria-label={currentBookmark?'Удалить закладку':'Сохранить страницу'}><BookBookmark size={19}/>{currentBookmark?'Сохранено':'Закладка'}</button>
      <button className="pdf-bookmark-list-toggle" type="button" onClick={()=>setShowBookmarks(value=>!value)} aria-expanded={showBookmarks}>Мои закладки ({bookmarks.length})</button>
      {pdfDoc&&<div className="book-page-controls">
        <div className="pdf-page-navigation"><button type="button" aria-label="Предыдущая страница" disabled={page<=1} onClick={()=>turnPage(page-1)}><ArrowLeft size={17}/></button><input key={page} aria-label="Номер страницы" type="number" min="1" max={pdfDoc.numPages} defaultValue={page} onBlur={event=>jumpToPage(event.currentTarget)} onKeyDown={event=>{if(event.key==='Enter')event.currentTarget.blur()}}/><span>из {pdfDoc.numPages}</span><button type="button" aria-label="Следующая страница" disabled={page>=pdfDoc.numPages} onClick={()=>turnPage(page+1)}><ArrowRight size={17}/></button></div>
        <div className="pdf-zoom-controls"><button type="button" aria-label="Уменьшить масштаб" disabled={zoom<=.75} onClick={()=>setZoom(value=>Math.max(.75,value-.25))}>−</button><span>{Math.round(zoom*100)}%</span><button type="button" aria-label="Увеличить масштаб" disabled={zoom>=2.5} onClick={()=>setZoom(value=>Math.min(2.5,value+.25))}>+</button></div>
      </div>}
    </div>
    {bookmarkError&&<p className="pdf-bookmark-error" role="alert">{bookmarkError}</p>}
    {showBookmarks&&<div className="pdf-bookmarks-panel"><strong>Сохранённые страницы</strong>{bookmarks.length?bookmarks.slice().sort((a,b)=>a.pageNumber-b.pageNumber).map(item=><button key={item.id} type="button" onClick={()=>{turnPage(item.pageNumber);setShowBookmarks(false)}}>Страница {item.pageNumber} <ArrowRight size={16}/></button>):<p>Пока нет закладок. Откройте страницу и нажмите «Закладка».</p>}</div>}
    {!book&&!pdfError&&<nav className="pdf-topic-nav" aria-label="Навигация по темам книги">
      <strong>Перейти к теме</strong>
      <label>Глава
        <select aria-label="Глава книги" value={currentChapter?.id||''} onChange={event=>jumpToChapter(event.target.value)}>
          <option value="" disabled>Выберите главу</option>
          {chapters.map(chapter=><option key={chapter.id} value={chapter.id}>{chapter.id}. {chapter.title}</option>)}
        </select>
      </label>
      <label>Тема
        <select aria-label="Тема книги" value={currentSection?.number||''} onChange={event=>jumpToTopic(event.target.value)} disabled={!currentChapter}>
          <option value="" disabled>Выберите тему</option>
          {currentChapter?.sections.map(section=><option key={section.number} value={section.number}>{section.number} · {section.title}</option>)}
        </select>
      </label>
    </nav>}
    {pdfError?<div className="book-reader-state"><p>PDF пока недоступен здесь.</p><button className="outline-button" onClick={()=>go(book?`/book/${book.id}`:'/book/statistics')}>О книге <ArrowRight size={17}/></button></div>:pdfDoc?<PdfPage document={pdfDoc} page={page} zoom={zoom} title={book?.title||'Statistics'}/>:<div className="book-reader-state">Открываем PDF…</div>}
  </main>;
}

function Catalog(){
  const {chapters, sections, getChapter}=useCatalog();
  const [query,setQuery]=useState('');
  const [openId,setOpenId]=useState(1);
  const normalized=query.trim().toLocaleLowerCase('ru');
  const matches=normalized ? sections.filter(section => {
    const chapter=getChapter(section.chapterId);
    return `${section.number} ${section.title} ${section.summary} ${chapter.title}`.toLocaleLowerCase('ru').includes(normalized);
  }) : [];
  return <main className="page catalog-page">
    <button className="back" onClick={()=>go('/subjects/statistics/books')}><ArrowLeft size={18}/>К книгам</button>
    <h1>Содержание</h1>
    <p className="catalog-book-title">McClave & Sincich · Statistics, 12th edition</p>
    <p className="catalog-meta">{formatCount(chapters.length, 'chapter')} · {formatCount(sections.length, 'topic')}</p>
    <label className="catalog-search"><MagnifyingGlass size={23}/><span className="sr-only">Поиск темы</span><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Найти тему: медиана, вероятность, p-value…"/></label>
    <div className="catalog-main compact-catalog">{normalized ? <>{matches.length ? <div className="search-results">{matches.map(section=><button key={section.number} className="section-row" onClick={()=>go(`/section/${section.number}`)}><span className="section-number">{section.number}</span><span><strong>{section.title}</strong><em>{getChapter(section.chapterId).title}</em></span><ArrowRight size={20}/></button>)}</div> : <div className="catalog-empty">Тема не найдена.</div>}</> : chapters.map(chapter=><section className="chapter-card" key={chapter.id}><button className="chapter-toggle" aria-expanded={openId===chapter.id} onClick={()=>setOpenId(openId===chapter.id?null:chapter.id)}><span className="chapter-index">{String(chapter.id).padStart(2,'0')}</span><strong>{chapter.title}</strong><small>{chapter.sections.length} тем</small><ArrowRight size={19}/></button>{openId===chapter.id&&<div className="chapter-sections">{chapter.sections.map(section=><button key={section.number} className="section-row" onClick={()=>go(`/section/${section.number}`)}><span className="section-number">{section.number}</span><span><strong>{section.title}</strong><em>С. {section.page} книги</em></span><ArrowRight size={19}/></button>)}</div>}</section>)}
    </div>
    {normalized&&<TopicMentors chapterIds={[...new Set(matches.map(section=>section.chapterId))]} onNavigate={go}/>}
  </main>;
}

function ChapterPage({id}){
  const {getChapter}=useCatalog();
  const chapter=getChapter(id);
  if(!chapter)return <main className="page"><h1>Глава не найдена</h1><button className="back" onClick={()=>go('/topics')}>К содержанию</button></main>;
  return <main className="page chapter-page"><button className="back" onClick={()=>go('/topics')}><ArrowLeft size={18}/>Все темы</button><p className="eyebrow">Глава {chapter.id}</p><h1>{chapter.title}</h1><div className="chapter-page-list">{chapter.sections.map(section=><button key={section.number} className="section-row" onClick={()=>go(`/section/${section.number}`)}><span className="section-number">{section.number}</span><span><strong>{section.title}</strong><em>С. {section.page} книги</em></span><ArrowRight size={20}/></button>)}</div></main>;
}

function SectionPage({number,onAsk}){
  const {getChapter,getSection}=useCatalog();
  const section=getSection(number);
  if(!section)return <main className="page"><h1>Тема не найдена</h1><button className="back" onClick={()=>go('/topics')}>К содержанию</button></main>;
  const chapter=getChapter(section.chapterId);
  const index=chapter.sections.findIndex(item=>item.number===number);
  const next=chapter.sections[index+1];
  return <main className="lesson-page section-page">
    <div className="crumb"><button onClick={()=>go('/subjects/statistics')}>Статистика</button><span>/</span><button onClick={()=>go('/subjects/statistics/books')}>Книги</button><span>/</span><button onClick={()=>go('/topics')}>Содержание</button><span>/</span><button onClick={()=>go(`/chapter/${chapter.id}`)}>Глава {chapter.id}</button><span>/</span>§ {number}</div>
    <div className="section-layout">
      <aside className="section-nav"><p className="eyebrow">Глава {chapter.id}</p><h2>{chapter.title}</h2>{chapter.sections.map(item=><button key={item.number} className={number===item.number?'selected':''} onClick={()=>go(`/section/${item.number}`)}><span>{item.number}</span>{item.title}</button>)}</aside>
      <article className="section-content">
        <p className="eyebrow">Глава {chapter.id} · § {number}</p>
        <h1>{section.title}</h1>
        <a className="section-book-link" href={`#/book/statistics/read/${number}`}>
          <span className="section-book-icon"><BookOpen size={30} weight="regular" aria-hidden="true"/></span>
          <span className="section-book-copy"><small>STATISTICS · 12-Е ИЗДАНИЕ</small><strong>Открыть страницу темы в книге</strong><span>McClave & Sincich · § {number} · с. {section.page}</span></span>
          <ArrowRight size={24} aria-hidden="true"/>
        </a>
        <div className="section-footer"><CTA onClick={()=>onAsk(number)}>Задать вопрос</CTA>{next&&<button className="outline-button" onClick={()=>go(`/section/${next.number}`)}>Следующая тема: {next.number} <ArrowRight size={17}/></button>}</div>
        <TopicMentors chapterIds={[chapter.id]} onNavigate={go}/>
      </article>
    </div>
  </main>;
}

function Lesson({id,onAsk}){
  const lesson=getLesson(id);
  const [choice,setChoice]=useState(-1);
  const [checked,setChecked]=useState(false);
  useEffect(()=>{setChoice(-1);setChecked(false)},[id]);
  const sectionNumber=Object.entries(relatedLessons).find(([,lessonId])=>lessonId===id)?.[0];
  return <main className="page quiz-page"><button className="back" onClick={()=>go(sectionNumber?`/section/${sectionNumber}`:'/topics')}><ArrowLeft size={18}/>К теме</button><p className="eyebrow">{lesson.title}</p><h1>Проверь себя</h1><div className="quiz"><p>{lesson.quiz}</p>{lesson.choices.map((answer,index)=><label key={answer} className={choice===index?'picked':''}><input type="radio" checked={choice===index} onChange={()=>{setChoice(index);setChecked(false)}}/>{answer}</label>)}<button disabled={choice<0} onClick={()=>setChecked(true)}>Проверить ответ</button>{checked&&<p className={choice===lesson.right?'correct':'incorrect'}>{choice===lesson.right?'Верно.':'Попробуй ещё раз.'}</p>}</div><button className="link" onClick={()=>onAsk(sectionNumber)}>Задать вопрос <ArrowRight size={18}/></button></main>;
}

function AskQuestion({number,onSend}){
  const {chapters,getSection}=useCatalog();
  const initialSection=number?getSection(number):null;
  const [chapterId,setChapterId]=useState(initialSection?String(initialSection.chapterId):'');
  const [sectionNumber,setSectionNumber]=useState(initialSection?.number||'');
  const [message,setMessage]=useState('');
  const [error,setError]=useState('');
  const [busy,setBusy]=useState(false);
  const selectedChapter=chapters.find(chapter=>String(chapter.id)===chapterId);
  const selectedSection=getSection(sectionNumber);
  async function submit(event){
    event.preventDefault();
    if(!selectedSection||!selectedChapter?.sections.some(section=>section.number===sectionNumber)){
      setError('Выбери тему книги.');return;
    }
    if(message.trim().length<12){setError('Напиши вопрос подробнее.');return;}
    setBusy(true);setError('');
    try{await onSend(message.trim(),null,sectionNumber)}
    catch(problem){setError(problem.message);setBusy(false)}
  }
  return <main className="page ask-page">
    {number&&initialSection&&<button className="back" onClick={()=>go(`/section/${number}`)}><ArrowLeft size={18}/>К теме</button>}
    <p className="eyebrow">ПОМОЩЬ ПО ТЕМЕ</p>
    <h1>Задать вопрос</h1>
    <form className="form ask-form" onSubmit={submit}>
      <label htmlFor="ask-chapter">Глава</label>
      <select id="ask-chapter" value={chapterId} onChange={event=>{setChapterId(event.target.value);setSectionNumber('');setError('')}} required>
        <option value="">Выбери главу</option>
        {chapters.map(chapter=><option key={chapter.id} value={chapter.id}>{chapter.id}. {chapter.title}</option>)}
      </select>
      <label htmlFor="ask-section">Тема</label>
      <select id="ask-section" value={sectionNumber} onChange={event=>{setSectionNumber(event.target.value);setError('')}} disabled={!selectedChapter} required>
        <option value="">Выбери тему</option>
        {selectedChapter?.sections.map(section=><option key={section.number} value={section.number}>{section.number} · {section.title}</option>)}
      </select>
      {selectedSection&&<button type="button" className="link ask-read-link" onClick={()=>go(`/section/${sectionNumber}`)}>Открыть тему <ArrowRight size={17}/></button>}
      <label htmlFor="ask-text">Что непонятно?</label>
      <textarea id="ask-text" rows="7" value={message} onChange={event=>{setMessage(event.target.value);setError('')}} placeholder="Укажи формулу, задачу или шаг решения" minLength="12" maxLength="4000" required/>
      {error&&<p className="error" role="alert">{error}</p>}
      <CTA type="submit" disabled={busy}>{busy?'Отправляем…':'Отправить вопрос'}</CTA>
      <p className="ask-lesson-option">Нужен индивидуальный разбор? <button type="button" className="link" onClick={()=>go('/book-lesson')}>Выбрать время Zoom-урока <ArrowRight size={16}/></button></p>
    </form>
  </main>;
}

function MyQuestions({questions}){const {getSection}=useCatalog();return <main className="page"><h1>Мои вопросы</h1><div className="rows question-rows">{questions.length?questions.map(question=><button className="question-row" key={question.id} onClick={()=>go('/question/'+question.id)}><div><small>{questionContext(question,getSection).title}</small><h2>{short(question.text)}</h2></div><span className={'status '+(question.answer?'done':'')}>{question.answer?'Есть ответ':'Ожидает ответа'}</span><ArrowRight size={22}/></button>):<div className="empty"><ChatCircleText size={35}/><h2>Вопросов пока нет</h2><CTA onClick={()=>go('/topics')}>Открыть темы</CTA></div>}</div></main>}
function StudentQuestion({question}){const {getSection}=useCatalog();if(!question)return <main className="page"><h1>Вопрос не найден</h1></main>;return <main className="page"><button className="back" onClick={()=>go('/my-questions')}><ArrowLeft size={18}/>Мои вопросы</button><div className="detail-layout single"><article><p className="eyebrow">{questionContext(question,getSection).title}</p><h1>Вопрос</h1><p className="detail-text">{question.text}</p><div className="answer"><span className={'status '+(question.answer?'done':'')}>{question.answer?'Ответ наставника':'Ожидает ответа'}</span>{question.answer&&<p>{question.answer}</p>}</div><div className="question-next-actions"><button className="link" onClick={()=>go(questionContext(question,getSection).route)}>К теме <ArrowRight size={18}/></button><button className="outline-button" onClick={()=>go(`/book-lesson/${question.answeredByUserId||'select'}/${question.section||''}`)}>Выбрать время Zoom-урока <ArrowRight size={16}/></button></div></article></div></main>}

function MentorQueue({questions,showScore}){const {getSection}=useCatalog();const open=questions.filter(question=>!question.answer);const [id,setId]=useState(open[0]?.id);const selected=open.find(question=>question.id===id)||open[0];return <main className="page"><h1>Вопросы студентов</h1>{showScore&&<MentorScoreCard onNavigate={go}/>}<div className="mentor-layout"><div className="rows">{open.length?open.map(question=><button key={question.id} className={'mentor-row '+(selected?.id===question.id?'selected':'')} onClick={()=>setId(question.id)}><small>{questionContext(question,getSection).title}</small><h2>{short(question.text)}</h2><ArrowRight size={22}/></button>):<div className="empty"><CheckCircle size={35}/><h2>Новых вопросов нет</h2></div>}</div>{selected&&<aside className="blue-panel mentor-preview"><span className="pill">{questionContext(selected,getSection).title}</span><p>{selected.text}</p><button className="link" onClick={()=>go(questionContext(selected,getSection).route)}>Открыть тему <ArrowRight size={18}/></button><CTA onClick={()=>go('/mentor/question/'+selected.id)}>Ответить</CTA></aside>}</div></main>}
function MentorAnswer({question,onAnswer,showScore}){const {getSection}=useCatalog();const [answer,setAnswer]=useState('');const [error,setError]=useState('');if(!question)return <main className="page"><h1>Вопрос не найден</h1></main>;async function submit(event){event.preventDefault();if(answer.trim().length<25){setError('Напиши ответ подробнее.');return}try{await onAnswer(question.id,answer.trim())}catch(problem){setError(problem.message)}}return <main className="page"><button className="back" onClick={()=>go('/mentor')}><ArrowLeft size={18}/>Все вопросы</button><div className="form-layout single"><div><p className="eyebrow">{questionContext(question,getSection).title}</p><h1>Ответ студенту</h1><div className="student-message">{question.text}</div><button className="link" onClick={()=>go(questionContext(question,getSection).route)}>Открыть тему <ArrowRight size={18}/></button><form className="form" onSubmit={submit}><label htmlFor="answer-text">Ответ</label><textarea id="answer-text" rows="8" value={answer} onChange={event=>setAnswer(event.target.value)} placeholder="Объясни решение и следующий шаг"/>{error&&<p role="alert" className="error">{error}</p>}<CTA type="submit">Отправить ответ</CTA>{showScore&&<p className="answer-points-note">За первый ответ вы получите 10 баллов.</p>}</form></div></div></main>}

export function App(){
  const [catalog,setCatalog]=useState(()=>makeCatalog(initialChapters));
  const [route,setRoute]=useState(routeNow);
  const [navOpen,setNavOpen]=useState(false);
  const [questions,setQuestions]=useState([]);
  const [mentorQuestions,setMentorQuestions]=useState([]);
  const [users,setUsers]=useState([]);
  const [uploadedBooks,setUploadedBooks]=useState([]);
  const [adminBooks,setAdminBooks]=useState([]);
  const [booksReady,setBooksReady]=useState(false);
  const [bookError,setBookError]=useState('');
  const [user,setUser]=useState(storedUser);
  const [authReady,setAuthReady]=useState(()=>!savedToken()||Boolean(storedUser()));
  const [returnTo,setReturnTo]=useState('');
  const [apiError,setApiError]=useState('');
  const [catalogError,setCatalogError]=useState('');
  const [notificationFeed,setNotificationFeed]=useState({items:[],unreadCount:0});
  const [notificationsLoading,setNotificationsLoading]=useState(false);
  const [notificationError,setNotificationError]=useState('');
  const [toast,setToast]=useState(null);
  const knownNotificationIds=useRef(null);
  useEffect(()=>{if(user)rememberUser(user)},[user]);
  function showToast(text){setToast({id:Date.now(),text});}
  useEffect(()=>{if(!toast)return;const timer=setTimeout(()=>setToast(null),5500);return()=>clearTimeout(timer)},[toast]);
  useEffect(()=>{
    let active=true;
    loadCatalog().then(chapters=>{if(active){setCatalog(makeCatalog(chapters));setCatalogError('')}})
      .catch(problem=>{if(active)setCatalogError(problem.message)});
    return ()=>{active=false};
  },[]);
  useEffect(()=>{
    let active=true;
    loadBooks().then(items=>{if(active){setUploadedBooks(items);setBookError('')}})
      .catch(problem=>{if(active)setBookError(problem.message)})
      .finally(()=>{if(active)setBooksReady(true)});
    return ()=>{active=false};
  },[]);
  useEffect(()=>{
    let active=true;
    let retry;
    async function restoreSession(){
      try{
        const account=await loadMe();
        if(active){setUser(account);setApiError('');setAuthReady(true)}
      }catch{
        if(!active)return;
        if(!savedToken())setUser(null);
        else {setApiError(sessionRetryMessage);retry=setTimeout(restoreSession,10000)}
        setAuthReady(true);
      }
    }
    restoreSession();
    return ()=>{active=false;clearTimeout(retry)};
  },[]);
  useEffect(()=>{
    if(!user?.id){setNotificationFeed({items:[],unreadCount:0});setNotificationsLoading(false);knownNotificationIds.current=null;return;}
    let active=true;
    let pending=false;
    knownNotificationIds.current=null;
    setNotificationsLoading(true);
    async function poll(){
      if(pending||document.hidden)return;
      pending=true;
      try{
        const feed=await loadNotifications();
        if(!active)return;
        const known=knownNotificationIds.current;
        if(known){
          const incoming=feed.items.find(item=>!item.readAt&&!known.has(item.id));
          if(incoming){const copy=localizedNotification(incoming,getLanguage());showToast(`${copy.title}: ${copy.body}`)}
        }
        knownNotificationIds.current=new Set(feed.items.map(item=>item.id));
        setNotificationFeed(feed);setNotificationError('');
      }catch(problem){if(active)setNotificationError(problem.message)}
      finally{if(active)setNotificationsLoading(false);pending=false}
    }
    poll();
    const timer=setInterval(poll,15000);
    const onVisible=()=>{if(!document.hidden)poll()};
    document.addEventListener('visibilitychange',onVisible);
    return()=>{active=false;clearInterval(timer);document.removeEventListener('visibilitychange',onVisible)};
  },[user?.id]);
  useEffect(()=>{
    if(route!=='/profile'||!authReady||!savedToken())return;
    let active=true;
    loadMe().then(account=>{if(active){setUser(account);setApiError('')}}).catch(()=>{if(active){if(!savedToken())setUser(null);else setApiError(sessionRetryMessage)}});
    return ()=>{active=false};
  },[route,authReady]);
  useEffect(()=>{
    const expired=()=>{setUser(null);setQuestions([]);setMentorQuestions([]);setUsers([]);setAdminBooks([]);setNotificationFeed({items:[],unreadCount:0})};
    addEventListener('peerup:auth-expired',expired);
    return ()=>removeEventListener('peerup:auth-expired',expired);
  },[]);
  useEffect(()=>{const fn=()=>setRoute(routeNow());addEventListener('hashchange',fn);return()=>removeEventListener('hashchange',fn)},[]);
  useEffect(()=>{if(!navOpen)return;const close=event=>{if(event.key==='Escape')setNavOpen(false)};addEventListener('keydown',close);return()=>removeEventListener('keydown',close)},[navOpen]);
  useEffect(()=>{
    if(user?.role!=='STUDENT'||!(route==='/my-questions'||route.startsWith('/question/')))return;
    let active=true;
    loadStudentQuestions().then(items=>{if(active){setQuestions(items);setApiError('')}}).catch(problem=>{if(active)setApiError(problem.message)});
    return ()=>{active=false};
  },[route,user?.id]);
  useEffect(()=>{
    if(!canAnswer(user?.role)||!(route==='/mentor'||route.startsWith('/mentor/question/')))return;
    let active=true;
    loadMentorQuestions().then(items=>{if(active){setMentorQuestions(items);setApiError('')}}).catch(problem=>{if(active)setApiError(problem.message)});
    return ()=>{active=false};
  },[route,user?.id,user?.role]);
  useEffect(()=>{
    if(!canManageUsers(user?.role)||!route.startsWith('/admin'))return;
    let active=true;
    Promise.all([loadUsers(),loadAdminBooks()])
      .then(([people,books])=>{if(active){setUsers(people);setAdminBooks(books);setApiError('')}})
      .catch(problem=>{if(active)setApiError(problem.message)});
    return ()=>{active=false};
  },[route,user?.id,user?.role]);
  const id=route.split('/').at(-1);
  const question=(route.startsWith('/mentor/question/')?mentorQuestions:questions).find(q=>q.id===id);
  async function send(text,lesson,section){
    const item=await createQuestion({text,lesson,section});
    setQuestions(q=>[item,...q]);
    showToast('Вопрос отправлен. Менторы получили уведомление.');
    go('/question/'+item.id);
  }
  async function answer(id,text){
    const item=await answerQuestion(id,text);
    setMentorQuestions(q=>q.filter(question=>question.id!==id));
    setQuestions(q=>q.map(question=>question.id===id?item:question));
    showToast('Ответ отправлен студенту.');
    go('/mentor');
  }
  async function signIn(fields){
    const account=route==='/register'?await register(fields):await login(fields);
    setUser(account);
    setAuthReady(true);
    setApiError('');
    const destination=returnTo||(canManageUsers(account.role)?'/admin':canAnswer(account.role)?'/mentor':'/knowledge');
    setReturnTo('');
    go(destination);
  }
  async function signOut(){
    try { await logout(); } catch { /* The local token is cleared even if the server is offline. */ }
    setUser(null);
    setQuestions([]);
    setMentorQuestions([]);
    setUsers([]);
    setAdminBooks([]);
    setApiError('');
    setNotificationFeed({items:[],unreadCount:0});
    go('/');
  }
  async function updateRole(userId,role){
    const changed=await changeUserRole(userId,role);
    setUsers(items=>items.map(item=>item.id===userId?changed:item));
    showToast('Роль обновлена.');
  }
  async function saveProfile(displayName){
    const changed=await updateProfile(displayName);
    setUser(changed);
    showToast('Профиль сохранён.');
  }
  async function applyAsMentor(){
    const changed=await requestMentorRole();
    setUser(changed);
    showToast('Заявка ментора отправлена администратору.');
  }
  async function rejectApplication(userId){
    const changed=await rejectMentorRequest(userId);
    setUsers(items=>items.map(item=>item.id===userId?changed:item));
    showToast('Заявка отклонена. Пользователь получил уведомление.');
  }
  async function addBook(formData){
    const created=await uploadBook(formData);
    setAdminBooks(items=>[created,...items]);
    setUploadedBooks(items=>[created,...items]);
    showToast('Книга добавлена.');
    return created;
  }
  async function changeBookVisibility(bookId,published){
    const changed=await setBookPublished(bookId,published);
    setAdminBooks(items=>items.map(item=>item.id===bookId?changed:item));
    setUploadedBooks(items=>published?[changed,...items.filter(item=>item.id!==bookId)]:items.filter(item=>item.id!==bookId));
    showToast(published?'Книга опубликована.':'Книга скрыта.');
    return changed;
  }
  async function openNotification(item){
    if(!item.readAt){
      try{
        const updated=await readNotification(item.id);
        setNotificationFeed(feed=>({items:feed.items.map(row=>row.id===item.id?updated:row),
          unreadCount:Math.max(0,feed.unreadCount-1)}));
      }catch(problem){setNotificationError(problem.message);return}
    }
    if(item.actionPath?.startsWith('/'))go(item.actionPath);
  }
  async function markAllNotificationsRead(){
    try{
      await readAllNotifications();
      const now=new Date().toISOString();
      setNotificationFeed(feed=>({items:feed.items.map(item=>({...item,readAt:item.readAt||now})),unreadCount:0}));
      setNotificationError('');
    }catch(problem){setNotificationError(problem.message)}
  }
  function gated(view,allowed,title){
    if(!authReady)return <main className="auth-page">Проверяем вход…</main>;
    if(!user)return <AccessGate title={title} onLogin={()=>{setReturnTo(route);go('/login')}} onKnowledge={()=>go('/knowledge')}/>;
    if(!allowed)return <AccessGate denied onKnowledge={()=>go('/knowledge')}/>;
    return view;
  }
  const statisticsBook=uploadedBooks.find(book=>book.id===statisticsBookId);
  const missingStatisticsBook=<main className="page"><h1>{bookError?'Книги временно недоступны':booksReady?'Книга не найдена':'Загружаем книгу…'}</h1><button className="link" onClick={()=>go('/knowledge')}>База знаний <ArrowRight size={18}/></button></main>;
  let page;
  if(route==='/'||route==='/#how')page=<Home user={user}/>;
  else if(route==='/login'||route==='/register')page=<AuthPage key={route} mode={route==='/register'?'register':'login'} onSubmit={signIn} onSwitch={()=>go(route==='/register'?'/login':'/register')}/>;
  else if(route==='/profile')page=gated(<ProfilePage user={user} onSave={saveProfile} onApplyMentor={applyAsMentor} onNavigate={go} onToast={showToast}/>,Boolean(user),'Войди, чтобы открыть профиль');
  else if(route==='/notifications')page=gated(<NotificationsPage feed={notificationFeed} loading={notificationsLoading} error={notificationError} onOpen={openNotification} onReadAll={markAllNotificationsRead}/>,Boolean(user),'Войди, чтобы увидеть уведомления');
  else if(route==='/settings')page=<SettingsPage user={user}/>;
  else if(route==='/goals')page=gated(<GoalsPage onNavigate={go}/>,user?.role==='STUDENT','Войди, чтобы открыть цели');
  else if(route==='/goals/new')page=gated(<GoalCreatePage catalog={catalog} onNavigate={go} onToast={showToast}/>,user?.role==='STUDENT','Войди, чтобы создать цель');
  else if(route.startsWith('/goals/'))page=gated(<GoalDetailPage key={route} id={route.split('/')[2]} onNavigate={go} onToast={showToast}/>,user?.role==='STUDENT','Войди, чтобы открыть план');
  else if(route==='/knowledge')page=<KnowledgePage onNavigate={go} uploadedBooks={uploadedBooks}/>;
  else if(route.startsWith('/subjects/')){
    const [, , subjectId, category]=route.split('/');
    const subject=subjectById(subjectId);
    page=!subject?<main className="page"><h1>Предмет не найден</h1><button className="link" onClick={()=>go('/knowledge')}>Все предметы <ArrowRight size={18}/></button></main>
      :!category?<SubjectPage subject={subject} onNavigate={go} uploadedBooks={uploadedBooks}/>
      :category==='books'?<Books subject={subject} uploadedBooks={uploadedBooks} bookError={bookError}/>
      :isMaterialCategory(category)?<EmptyMaterialsPage subject={subject} category={category} onNavigate={go}/>
      :<main className="page"><h1>Раздел не найден</h1><button className="link" onClick={()=>go(`/subjects/${subject.id}`)}>К предмету <ArrowRight size={18}/></button></main>;
  }
  else if(route==='/books')page=<Books uploadedBooks={uploadedBooks} bookError={bookError}/>;
  else if(route==='/book/statistics')page=statisticsBook?<BookDetail book={statisticsBook}/>:missingStatisticsBook;
  else if(route.startsWith('/book/statistics/'))page=statisticsBook?<BookReader key={route} initialNumber={/^\d+\.\d+$/.test(id)?id:null}/>:missingStatisticsBook;
  else if(route.startsWith('/book/')){
    const parts=route.split('/');
    const book=uploadedBooks.find(item=>item.id===parts[2]);
    page=book?(parts[3]==='read'?<BookReader key={route} book={book}/>:<BookDetail book={book}/>)
      :<main className="page"><h1>{booksReady?'Книга не найдена':'Загружаем книгу…'}</h1><button className="link" onClick={()=>go('/knowledge')}>База знаний <ArrowRight size={18}/></button></main>;
  }
  else if(route==='/topics')page=<Catalog/>;
  else if(route.startsWith('/chapter/'))page=<ChapterPage id={id}/>;
  else if(route.startsWith('/section/'))page=<SectionPage number={id} onAsk={number=>go(`/ask-topic/${number}`)}/>;
  else if(route.startsWith('/ask-topic/'))page=gated(<AskQuestion key={route} number={id} onSend={send}/>,user?.role==='STUDENT','Войди, чтобы задать вопрос');
  else if(route.startsWith('/lesson/'))page=<Lesson id={id} onAsk={number=>go(number?`/ask-topic/${number}`:'/ask')}/>;
  else if(route==='/ask')page=gated(<AskQuestion key={route} onSend={send}/>,user?.role==='STUDENT','Войди, чтобы задать вопрос');
  else if(route==='/my-questions')page=gated(<MyQuestions questions={questions}/>,user?.role==='STUDENT','Войди, чтобы увидеть вопросы');
  else if(route.startsWith('/question/'))page=gated(<StudentQuestion question={question}/>,user?.role==='STUDENT','Войди, чтобы увидеть вопрос');
  else if(route==='/mentors')page=<MentorLeaderboard onNavigate={go} showBooking={!canAnswer(user?.role)}/>;
  else if(route.startsWith('/mentors/'))page=<MentorDetailPage key={route} mentorId={route.split('/')[2]} user={user} onNavigate={go} onToast={showToast}/>;
  else if(route.startsWith('/book-lesson'))page=gated(<StudentSchedulePage key={route} catalog={catalog} mentorId={route.split('/')[2]} initialSection={route.split('/')[3]} onNavigate={go} onToast={showToast}/>,user?.role==='STUDENT','Войди, чтобы записаться на урок');
  else if(route==='/mentor/lessons')page=gated(user?.role==='TEACHER' ? <MentorLessonRequests onToast={showToast}/> : <MentorSchedulePage onToast={showToast}/>,user?.role==='MENTOR'||user?.role==='TEACHER','Войди, чтобы открыть расписание');
  else if(route==='/mentor')page=gated(<MentorQueue questions={mentorQuestions} showScore={user?.role==='MENTOR'||user?.role==='TEACHER'}/>,canAnswer(user?.role),'Войди, чтобы ответить студентам');
  else if(route.startsWith('/mentor/question/'))page=gated(<MentorAnswer question={question} onAnswer={answer} showScore={user?.role==='MENTOR'||user?.role==='TEACHER'}/>,canAnswer(user?.role),'Войди, чтобы ответить студенту');
  else if(route.startsWith('/admin')){
    const section=route==='/admin/mentors'?<MentorApplications users={users} onApprove={updateRole} onReject={rejectApplication}/>
      :route==='/admin/books'?<AdminBooks books={adminBooks} onUpload={addBook} onPublish={changeBookVisibility} onNavigate={go}/>
      :route==='/admin/users'?<AdminUsers users={users} currentId={user?.id} actorRole={user?.role} onChange={updateRole}/>
      :<AdminDashboard users={users} books={adminBooks} onNavigate={go}/>;
    page=gated(<AdminShell route={route} user={user} onNavigate={go}>{section}</AdminShell>,canManageUsers(user?.role),'Войди, чтобы открыть админку');
  }
  else page=<Catalog/>;
  const pdfRoute=route.startsWith('/book/statistics/')||/^\/book\/[^/]+\/read$/.test(route);
  const adminRoute=route.startsWith('/admin');
  return <CatalogContext.Provider value={catalog}><div className={'app-shell'+(pdfRoute?' pdf-mode':'')+(adminRoute?' admin-mode':'')}>
    <div className="app-main">{!pdfRoute&&<Header route={route} menuOpen={navOpen} onMenuToggle={()=>setNavOpen(value=>!value)} user={user} onLogout={signOut} unreadCount={notificationFeed.unreadCount} showMenu={!adminRoute}/>}{(apiError||(catalogError&&(route==='/topics'||route.startsWith('/chapter/')||route.startsWith('/section/'))))&&<p className="api-error" role="alert">{apiError||catalogError}</p>}{page}</div>
    {!pdfRoute&&!adminRoute&&route!=='/login'&&route!=='/register'&&<MobileBottomNav route={route} user={user}/>}
    <NotificationToast message={toast} onClose={()=>setToast(null)}/>
  </div></CatalogContext.Provider>;
}
