import { revealOnScroll } from './reveal.js';
import { Logo } from './Logo';
import { go, routeNow, listenForNavigation, focusRoute } from './router.js';
import { track } from './analytics.js';
import { topicNotes, topicExercises } from './topicNotes.js';
import { lazy, Suspense, createContext, useContext, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { PagePlaceholder } from './PagePlaceholder';
import { publicPages } from './publicPages.js';
const RecoveryPage = lazy(() => import('./RecoveryPage').then(module => ({ default: module.RecoveryPage })));
import { ArrowRight, ArrowLeft, Bell, BookOpen, BookBookmark, CalendarDots, CaretDown, ChatCircleDots, ChatCircleText, CheckCircle, DotsThreeCircle, GearSix, House, List, MagnifyingGlass, Medal, Question, SignOut, Star, Target, UserCircle, UsersThree, X } from '@phosphor-icons/react';
const BookReader = lazy(() => import('./BookReader'));
import { AssistantChat } from './AssistantChat';
import { chapters as initialChapters, relatedLessons } from './bookCatalog';
import { createQuestion, loadCatalog, loadMentorQuestions, loadStudentQuestions, answerQuestion, register, login, loadMe, logout, savedToken, loadUsers, changeUserRole, updateProfile, requestMentorRole, rejectMentorRequest, loadBooks, builtInBooks, loadAdminBooks, uploadBook, setBookPublished, uploadedBookCoverUrl, loadNotifications, readNotification, readAllNotifications } from './api';
import { canAnswer, canManageUsers, roleLabels } from './roles';
const AccessGate = lazy(() => import('./AuthUI').then(module => ({ default: module.AccessGate })));
const AdminUsers = lazy(() => import('./AuthUI').then(module => ({ default: module.AdminUsers })));
const AuthPage = lazy(() => import('./AuthUI').then(module => ({ default: module.AuthPage })));
const ProfilePage = lazy(() => import('./AuthUI').then(module => ({ default: module.ProfilePage })));
const AdminBooks = lazy(() => import('./AdminUI').then(module => ({default: module.AdminBooks})));
const AdminDashboard = lazy(() => import('./AdminUI').then(module => ({default: module.AdminDashboard})));
const AdminShell = lazy(() => import('./AdminUI').then(module => ({default: module.AdminShell})));
const MentorApplications = lazy(() => import('./AdminUI').then(module => ({default: module.MentorApplications})));
const MentorLeaderboard = lazy(() => import('./MentorFeatures').then(module => ({ default: module.MentorLeaderboard })));
const MentorScoreCard = lazy(() => import('./MentorFeatures').then(module => ({ default: module.MentorScoreCard })));
const MentorLessonRequests = lazy(() => import('./MentorFeatures').then(module => ({ default: module.MentorLessonRequests })));
const StudentSchedulePage = lazy(() => import('./ScheduleUI').then(module => ({default: module.StudentSchedulePage})));
const MentorSchedulePage = lazy(() => import('./ScheduleUI').then(module => ({default: module.MentorSchedulePage})));
const GoalCreatePage = lazy(() => import('./GoalUI').then(module => ({default: module.GoalCreatePage})));
const GoalDetailPage = lazy(() => import('./GoalUI').then(module => ({default: module.GoalDetailPage})));
const GoalsPage = lazy(() => import('./GoalUI').then(module => ({default: module.GoalsPage})));
const MentorDetailPage = lazy(() => import('./MentorProfileUI').then(module => ({ default: module.MentorDetailPage })));
import { NotificationsPage, NotificationToast } from './NotificationUI';
import { KnowledgePage, SubjectPage, EmptyMaterialsPage, isMaterialCategory } from './KnowledgeUI';
import { booksForSubject, booksForFaculty, faculties, subjectById } from './knowledgeCatalog';
import { LanguageSwitcher } from './LanguageSwitcher';
import { ThemeToggle } from './ThemeToggle';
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
const initialCatalog = makeCatalog(initialChapters);
const CatalogContext = createContext(initialCatalog);
const useCatalog = () => useContext(CatalogContext);
const questionContext = (q, getSection) => q?.section && getSection(q.section)
  ? { title: `${q.section} · ${getSection(q.section).title}`, lead: getSection(q.section).summary, route: `/section/${q.section}` }
  : { title: getLesson(q?.lesson).title, lead: getLesson(q?.lesson).lead, route: `/lesson/${q?.lesson || 'mean'}` };
const statisticsBookId = 'statistics';
const sessionRetryMessage = 'Нет связи с сервером. Вход сохранён; проверка повторится автоматически.';


const sidebarPrimary = user => [
  { id: 'home', label: 'Главная', path: '/', icon: House },
  { id: 'knowledge', label: 'База знаний', path: '/knowledge', icon: BookBookmark },
  { id: 'topics', label: 'Темы', path: '/topics', icon: BookOpen },
  { id: 'ask', label: 'Задать вопрос', path: '/ask', icon: ChatCircleText },
  { id: 'leaderboard', label: 'Менторы', path: '/mentors', icon: Medal },
  { id: 'profile', label: user ? 'Профиль' : 'Войти', path: user ? '/profile' : '/login', icon: UserCircle },
];
const sidebarExtra = user => [
  ...(user?.role === 'STUDENT' ? [
    { id: 'goals', label: 'Мои цели', path: '/goals', icon: Target },
    { id: 'questions', label: 'Мои вопросы', path: '/my-questions', icon: ChatCircleDots },
    { id: 'lessons', label: 'Zoom-уроки', path: '/book-lesson', icon: CalendarDots },
  ] : []),
  ...(canAnswer(user?.role) ? [{ id: 'mentor', label: 'Вопросы студентов', path: '/mentor', icon: UsersThree }] : []),
  ...(user?.role === 'MENTOR' || user?.role === 'TEACHER' ? [{ id: 'mentorLessons', label: user.role === 'MENTOR' ? 'Мои слоты' : 'Заявки на уроки', path: '/mentor/lessons', icon: CalendarDots }] : []),
  ...(canManageUsers(user?.role) ? [{ id: 'admin', label: 'Админка', path: '/admin', icon: UsersThree }] : []),
  ...(user ? [{ id: 'notifications', label: 'Уведомления', path: '/notifications', icon: Bell }] : []),
  { id: 'settings', label: 'Настройки', path: '/settings', icon: GearSix },
  { id: 'help', label: 'Помощь', path: '/help', icon: Question },
];
const activeNav = route => route === '/' ? 'home' : route === '/mentors' || route.startsWith('/mentors/') ? 'leaderboard'
  : route.startsWith('/goals') ? 'goals' : route.startsWith('/book-lesson') ? 'lessons' : route.startsWith('/mentor/lessons') ? 'mentorLessons'
  : route.startsWith('/mentor') ? 'mentor'
  : route.startsWith('/admin') ? 'admin' : route === '/notifications' ? 'notifications' : route === '/ask' || route.startsWith('/ask-topic/') ? 'ask'
  : route === '/my-questions' || route.startsWith('/question/') ? 'questions' : route === '/profile' || route === '/login' || route === '/register' ? 'profile' : route === '/settings' ? 'settings' : route === '/help' ? 'help' : route === '/topics' || route.startsWith('/chapter/') || route.startsWith('/section/') ? 'topics' : 'knowledge';
function Sidebar({route,open,onClose,user,onLogout,unreadCount=0}) {
  const selected=activeNav(route);
  const extra=sidebarExtra(user);
  const [moreOpen,setMoreOpen]=useState(false);
  const sidebarRef=useRef(null);
  useEffect(()=>{if(extra.some(item=>item.id===selected))setMoreOpen(true)},[selected]);
  useEffect(()=>{
    if(!open||!matchMedia('(min-width: 801px) and (max-width: 1100px)').matches)return;
    sidebarRef.current?.querySelector('.sidebar-mobile-close')?.focus();
    const handleKey=event=>{
      if(event.key==='Escape'){onClose();return}
      if(event.key!=='Tab')return;
      const focusable=[...sidebarRef.current.querySelectorAll('a[href], button, select')].filter(item=>item.getClientRects().length>0);
      if(event.shiftKey&&document.activeElement===focusable[0]){event.preventDefault();focusable.at(-1)?.focus()}
      else if(!event.shiftKey&&document.activeElement===focusable.at(-1)){event.preventDefault();focusable[0]?.focus()}
    };
    document.addEventListener('keydown',handleKey);
    return()=>{document.removeEventListener('keydown',handleKey);document.querySelector('.sidebar-open')?.focus()};
  },[open]);
  const link=item=>{const Icon=item.icon;return <a key={item.id} className={'sidebar-link sidebar-link-'+item.id+(selected===item.id?' is-active':'')} aria-current={selected===item.id?'page':undefined} href={item.path} onClick={onClose}>
    <Icon size={30} weight="fill" aria-hidden="true"/><span>{t(item.label)}</span>{item.id==='notifications'&&unreadCount>0&&<small className="sidebar-unread">{unreadCount>99?'99+':unreadCount}</small>}
  </a>};
  return <aside ref={sidebarRef} id="peerup-sidebar" className={'app-sidebar'+(open?' is-open':'')} aria-label={t('Основная навигация')}>
    <div className="sidebar-brand"><Logo/><button type="button" className="sidebar-mobile-close" onClick={onClose} aria-label="Закрыть меню"><X size={24}/></button></div>
    <nav className="sidebar-nav" aria-label={t('Разделы PeerUp')}>
      {sidebarPrimary(user).map(link)}
      <button type="button" className={'sidebar-link sidebar-link-more'+(extra.some(item=>item.id===selected)?' is-active':'')} aria-expanded={moreOpen} aria-controls="peerup-sidebar-more" onClick={()=>setMoreOpen(value=>!value)}>
        <DotsThreeCircle size={30} weight="fill" aria-hidden="true"/><span>{t('Ещё')}</span><CaretDown className={'sidebar-more-caret'+(moreOpen?' is-open':'')} size={18} aria-hidden="true"/>
      </button>
      <div id="peerup-sidebar-more" className="sidebar-extra" hidden={!moreOpen}>{extra.map(link)}<div className="sidebar-language"><span>{t('Язык')}</span><LanguageSwitcher/></div>{user&&<button type="button" className="sidebar-link sidebar-signout" onClick={()=>{onLogout();onClose()}}><SignOut size={27} aria-hidden="true"/><span>{t('Выйти')}</span></button>}</div>
    </nav>
  </aside>;
}
function MobileNavigation({route,user,onLogout,unreadCount=0,open,onClose}) {
  const selected=activeNav(route);
  const primary=sidebarPrimary(user).filter(item=>['home','knowledge','ask','profile'].includes(item.id));
  const additional=[...sidebarPrimary(user).filter(item=>!primary.some(main=>main.id===item.id)),...sidebarExtra(user)];
  const closeRef=useRef(null);
  useEffect(()=>{if(open)onClose()},[route]);
  useEffect(()=>{
    if(!open||!matchMedia('(max-width: 800px)').matches)return;
    closeRef.current?.focus();
    const handleKey=event=>{
      if(event.key==='Escape'){onClose();return}
      if(event.key!=='Tab')return;
      const focusable=[...document.querySelectorAll('.mobile-nav-sheet a[href], .mobile-nav-sheet button')];
      if(event.shiftKey&&document.activeElement===focusable[0]){event.preventDefault();focusable.at(-1)?.focus()}
      else if(!event.shiftKey&&document.activeElement===focusable.at(-1)){event.preventDefault();focusable[0]?.focus()}
    };
    document.addEventListener('keydown',handleKey);
    return()=>{document.removeEventListener('keydown',handleKey);document.querySelector('.mobile-menu-open')?.focus()};
  },[open]);
  return <>
    {open&&<div className="mobile-nav-overlay">
      <button className="mobile-nav-scrim" type="button" aria-label={t('Закрыть меню')} onClick={onClose}/>
      <section id="peerup-mobile-menu" className="mobile-nav-sheet" role="dialog" aria-modal="true" aria-label={t('Меню')}>
        <div className="mobile-nav-sheet-head"><strong>{t('Меню')}</strong><button ref={closeRef} type="button" aria-label={t('Закрыть меню')} onClick={onClose}><X size={22}/></button></div>
        <nav aria-label={t('Разделы PeerUp')}>{additional.map(item=>{const Icon=item.icon;return <a key={item.id} className={'mobile-sheet-link sidebar-link-'+item.id+(selected===item.id?' is-active':'')} href={item.path} aria-current={selected===item.id?'page':undefined} onClick={onClose}><Icon size={23} weight="fill" aria-hidden="true"/><span>{t(item.label)}</span>{item.id==='notifications'&&unreadCount>0&&<small className="mobile-sheet-count">{unreadCount>99?'99+':unreadCount}</small>}</a>})}</nav>
        <div className="mobile-sheet-preferences"><ThemeToggle/><LanguageSwitcher/></div>
        {user&&<button className="mobile-sheet-link mobile-sheet-signout" type="button" onClick={()=>{onLogout();onClose()}}><SignOut size={23} aria-hidden="true"/><span>{t('Выйти')}</span></button>}
      </section>
    </div>}
    <nav className="mobile-bottom-nav" aria-label={t('Основная навигация')}>
      {primary.map(item=>{const Icon=item.icon;return <a key={item.id} className={selected===item.id?'is-active':''} href={item.path} aria-label={item.id==='profile'&&!user?t('Войти в профиль'):t(item.label)} aria-current={selected===item.id?'page':undefined}><Icon size={26} weight={selected===item.id?'fill':'regular'} aria-hidden="true"/><span>{t(item.id==='profile'?'Профиль':item.label)}</span></a>})}
    </nav>
  </>;
}
function Header({menuOpen,onMenuToggle,user,unreadCount=0,showMenu=true}){
  return <header className="header site-header"><div className="site-header-main">
    {showMenu&&<button type="button" className="sidebar-open" aria-label={menuOpen?'Закрыть меню':'Открыть меню'} aria-controls="peerup-sidebar" aria-expanded={menuOpen} onClick={onMenuToggle}>{menuOpen?<X size={23}/>:<List size={23}/>}</button>}
    <Logo/>
    <div className="header-actions">{showMenu&&<a className="header-search" href="/topics" aria-label={t('Поиск тем')}><MagnifyingGlass size={22}/><span>{t('Поиск тем')}</span></a>}<ThemeToggle/><span className="header-language"><LanguageSwitcher/></span>{user?<><a className="notification-bell" href="/notifications" aria-label={`Уведомления: ${unreadCount} непрочитанных`}><Bell size={23}/>{unreadCount>0&&<span className="notification-badge">{unreadCount>99?'99+':unreadCount}</span>}</a><a className="header-user profile-shortcut" href="/profile" aria-label="Открыть профиль"><strong>{user.displayName}</strong><span>{roleLabels[user.role]}</span></a><a className="mobile-avatar" href="/profile" aria-label="Открыть профиль"><UserCircle size={28} weight="duotone"/></a></>:<><a className="notification-bell mobile-guest-bell" href="/login" aria-label={t('Войти для просмотра уведомлений')}><Bell size={23}/></a><a className="mobile-avatar" href="/login" aria-label={t('Войти в профиль')}><UserCircle size={28} weight="duotone"/></a><a className="header-login" href="/login">Войти</a></>}{showMenu&&<button type="button" className="mobile-menu-open" aria-label={menuOpen?t('Закрыть меню'):t('Открыть меню')} aria-controls="peerup-mobile-menu" aria-expanded={menuOpen} onClick={onMenuToggle}>{menuOpen?<X size={24}/>:<List size={24}/>}</button>}</div>
  </div></header>;
}
function SiteFooter(){
  return <footer className="site-footer has-mobile-nav" aria-label="Информация о PeerUp">
    <div className="site-footer-inner" ref={revealOnScroll}>
      <div className="site-footer-brand"><Logo/><p>Изучай материалы, находи нужные темы и задавай вопросы наставникам.</p></div>
      <nav className="site-footer-links" aria-label="Разделы сайта"><h2>Разделы</h2>
        <a href="/knowledge">База знаний</a><a href="/topics">Темы</a><a href="/ask">Задать вопрос</a><a href="/mentors">Рейтинг менторов</a>
      </nav>
      <div className="site-footer-support"><h2>Поддержка</h2><a href="/help">Помощь</a>
        <a className="site-footer-contact" href="https://t.me/OrgeIra">Telegram @OrgeIra <ArrowRight size={18} aria-hidden="true"/></a>
      </div>
    </div>
  </footer>;
}
function SettingsPage({user}){return <main className="page settings-page"><h1>Настройки</h1><section><h2>Язык сайта</h2><LanguageSwitcher/></section><section><h2>Быстрый доступ</h2><a className="outline-button" href={'/topics'}>Темы</a>{user&&<><a className="outline-button" href={'/notifications'}>Уведомления</a><a className="outline-button" href={'/profile'}>Профиль</a></>}</section></main>}
function CTA({children,onClick,type='button',light=false,disabled=false}){return <button type={type} className={'cta'+(light?' light':'')} onClick={onClick} disabled={disabled}>{children}<ArrowRight size={20}/></button>}

function Home({user,onSearchIntent}){
  const {sections, getChapter}=useCatalog();
  const [query,setQuery]=useState('');
  useEffect(()=>{if(!query.trim())return;const timer=setTimeout(()=>track('topic_search'),400);return()=>clearTimeout(timer)},[query]);
  const normalized=query.trim().toLocaleLowerCase('ru');
  const matches=normalized?sections.filter(section=>`${section.number} ${section.title} ${section.summary} ${getChapter(section.chapterId).title}`.toLocaleLowerCase('ru').includes(normalized)).slice(0,5):[];
  return <main className="welcome-page">
    <section className="welcome-hero">
      <div className="welcome-copy">
        <p className="welcome-kicker">Добро пожаловать в PeerUp</p>
        <h1>Учись в своём темпе.</h1>
        <a className="cta" href="/knowledge">База знаний <ArrowRight size={20}/></a>
      </div>
      <picture className="welcome-art"><source media="(max-width: 800px)" srcSet="/assets/hero-graduation-640.webp 640w, /assets/hero-graduation.webp 1199w" sizes="(max-width: 540px) 58vw, 330px"/><source media="(min-width: 801px)" srcSet="/assets/hero-study-720.webp 720w, /assets/hero-study.webp 1024w" sizes="(min-width: 1101px) calc(43vw - 110px), 43vw"/><img className="welcome-photo" src="/assets/hero-study.webp" alt="" fetchPriority="high"/></picture>
    </section>
    <section className="home-quick" aria-label="Популярные функции"><h2>Популярные функции</h2><div className="home-quick-grid" ref={revealOnScroll}>
      {[{label:'Рейтинг менторов',path:'/mentors',icon:Star},{label:user?.role==='STUDENT'?'Мои цели':'Темы',path:user?.role==='STUDENT'?'/goals':'/topics',icon:Target},{label:'Задать вопрос',path:'/ask',icon:ChatCircleDots},{label:'База знаний',path:'/knowledge',icon:BookBookmark}].map(item=>{const Icon=item.icon;return <a key={item.path} href={item.path}><Icon size={32} weight="regular"/><span>{item.label}</span></a>})}
    </div></section>
    <section ref={revealOnScroll} id="topic-search" className="welcome-find" aria-label="Поиск темы">
      <div className="welcome-find-heading"><h2>Найти тему</h2><p>Поиск по темам статистики</p></div>
      <label className="welcome-search" htmlFor="welcome-topic-search"><MagnifyingGlass size={22}/><input id="welcome-topic-search" onFocus={onSearchIntent} aria-label="Поиск темы" value={query} onChange={event=>setQuery(event.target.value)} placeholder="Название или номер темы"/></label>
      {normalized&&<div className="welcome-results" aria-live="polite">{matches.length?matches.map(section=><a key={section.number} href={`/section/${section.number}`}><span>{section.number}</span><strong>{section.title}</strong><small>Книга, с. {section.page}</small><ArrowRight size={17}/></a>):<p>Тема не найдена.</p>}</div>}
      {normalized&&<TopicMentors chapterIds={[...new Set(matches.map(section=>section.chapterId))]} sectionNumber={matches.length===1?matches[0].number:null}/>}
    </section>
    <section className="home-recommended" aria-label="Рекомендуемые материалы"><div className="home-section-title"><h2>Рекомендуемые материалы</h2><a href={'/knowledge'}>Все <ArrowRight size={19}/></a></div><div className="home-materials" ref={revealOnScroll}>
      <a className="home-material" href={'/book/statistics'}><img loading="lazy" decoding="async" src="/assets/statistics-cover-360.webp" alt="Обложка книги Statistics"/><span>Книга</span><strong>Statistics</strong><small>McClave & Sincich</small></a>
      <a className="home-material" href={'/topics'}><img loading="lazy" decoding="async" src="/assets/hero-statistics-460.webp" alt="Учебные материалы по статистике"/><span>Темы</span><strong>Основы статистики</strong><small>Содержание курса</small></a>
    </div></section>
    <section ref={revealOnScroll} className="home-help-banner"><div><h2>Нужна помощь с темой?</h2><p>Задай вопрос наставнику.</p></div><a href={'/ask'}>Задать вопрос <ArrowRight size={18}/></a></section>
  </main>;
}

function UploadedCover({book, className=''}) {
  return book.coverUrl || book.hasCover
    ? <img className={className} src={book.coverUrl || uploadedBookCoverUrl(book.id)} alt={`Обложка книги ${book.title}`}/>
    : <div className={'uploaded-book-cover ' + className}><span>PEERUP · {book.subject}</span><strong>{book.title}</strong><small>{book.authors}</small></div>;
}

function Books({subject, faculty, uploadedBooks=[], furtherReading=[], bookError=''}){
  const {chapters,sections}=useCatalog();
  const books = subject ? booksForSubject(uploadedBooks, subject) : uploadedBooks;
  const statisticsBook=books.find(book=>book.id===statisticsBookId);
  const otherBooks=books.filter(book=>book.id!==statisticsBookId);
  const count=books.length;
  return <main className="books-page">
    <div className="books-heading">
      <a className="back" href={subject ? `/subjects/${subject.id}` : '/knowledge'}><ArrowLeft size={18}/>{subject?.title || 'Факультеты'}</a>
      <h1>{faculty?.code || 'Книги'}</h1>
      {faculty && <p>{faculty.name}</p>}
      <p>{formatCount(count, 'book')}</p>
    </div>
    <div className="books-inner">
      <section className="books-collection" aria-label="Библиотека PeerUp">
        {bookError && <p className="books-error" role="alert">Не удалось загрузить новые книги. Попробуй обновить страницу.</p>}
        {count===0&&<p className="books-empty">Книг пока нет.</p>}
        <div className="books-grid">{statisticsBook&&<article ref={revealOnScroll} className="book-card">
          <a className="book-cover-button" href={'/book/statistics'} aria-label="Открыть книгу Statistics"><img src="/assets/statistics-cover.webp" alt="Обложка книги Statistics, 12-е издание"/></a>
          <div className="book-card-body"><h3>{statisticsBook.title}</h3><p>{statisticsBook.authors}</p><span>{t('12-е издание')} · {formatCount(chapters.length, 'chapter')} · {formatCount(sections.length, 'topic')}</span><a className="book-card-read" href={'/book/statistics/read'}><BookOpen size={18}/>Начать читать</a><a className="book-card-about" href={'/book/statistics'}>О книге <ArrowRight size={16}/></a></div>
        </article>}{otherBooks.map(book => <article ref={revealOnScroll} className="book-card" key={book.id}>
          <a className="book-cover-button" href={`/book/${book.id}`} aria-label={`Открыть книгу ${book.title}`}><UploadedCover book={book}/></a>
          <div className="book-card-body"><h3>{book.title}</h3><p>{book.authors}</p><span>{book.courseLabel || book.subject} · PDF</span><a className="book-card-read" href={`/book/${book.id}/read`}><BookOpen size={18}/>Начать читать</a><a className="book-card-about" href={`/book/${book.id}`}>О книге <ArrowRight size={16}/></a></div>
        </article>)}</div>
      </section>
      {furtherReading.length > 0 && <details className="faculty-reading">
        <summary>Дополнительно для IBA</summary>
        <ul>{furtherReading.map(book => <li key={book.id}>
          <a href={`/book/${book.id}`}>{book.title}</a>
        </li>)}</ul>
      </details>}
    </div>
  </main>;
}

function BookDetail({book=null}){
  const {chapters}=useCatalog();
  const isStatistics=!book||book.id===statisticsBookId;
  const title=book?.title||'Statistics';
  const readerPath=isStatistics?'/book/statistics/read':`/book/${book.id}/read`;
  return <main className="book-detail-page">
    <a className="back" href="/books"><ArrowLeft size={18}/>К книгам</a>
    <section className="book-detail-layout" aria-label={`О книге ${title}`}>
      {isStatistics?<img className="book-detail-cover" src="/assets/statistics-cover.webp" alt="Обложка книги Statistics, 12-е издание"/>:<UploadedCover book={book} className="book-detail-cover"/>}
      <div className="book-detail-copy">
        <p className="eyebrow">{isStatistics?'FUNDAMENTAL OF STATISTICS':book.subject}</p>
        <h1>{title}</h1>
        <p className="book-detail-authors">{book?.authors||'James T. McClave · Terry Sincich'}</p>
        <p className="book-detail-meta">{isStatistics?<>12-е издание · 904 страницы · {((book?.pdfSize || 27338805)/1048576).toFixed(1)} MiB · {formatCount(chapters.length, 'chapter')}</>:<>{book.courseLabel && <>{book.courseLabel} · </>}{book.pageCount && <>{book.pageCount} стр. · </>}PDF · {Math.max(1,Math.round(book.pdfSize/1024/1024))} МБ</>}</p>
      </div>
      <div ref={revealOnScroll} className="book-detail-more">
        <h2>О книге</h2>
        <p className="book-detail-description">{book?.description||'Учебник по статистике: сбор и описание данных, вероятность, проверка гипотез и регрессия. Для студентов 1–2 курсов.'}</p>
        <a className="cta" href={readerPath}>Начать читать<ArrowRight size={20}/></a>
      </div>
    </section>
  </main>;
}

function Catalog(){
  const {chapters, sections, getChapter}=useCatalog();
  const [query,setQuery]=useState(()=>globalThis.history?.state?.topicQuery ?? '');
  useEffect(()=>{if(!query.trim())return;const timer=setTimeout(()=>track('topic_search'),400);return()=>clearTimeout(timer)},[query]);
  const [openId,setOpenId]=useState(()=>globalThis.history?.state?.topicOpenId === undefined ? 1 : history.state.topicOpenId);
  useEffect(()=>{
    history.replaceState({...history.state, topicQuery:query, topicOpenId:openId}, '');
  },[query,openId]);
  const normalized=query.trim().toLocaleLowerCase('ru');
  const matches=normalized ? sections.filter(section => {
    const chapter=getChapter(section.chapterId);
    return `${section.number} ${section.title} ${section.summary} ${chapter.title}`.toLocaleLowerCase('ru').includes(normalized);
  }) : [];
  return <main className="page catalog-page">
    <a className="back" href={'/subjects/statistics/books'}><ArrowLeft size={18}/>К книгам</a>
    <h1>Содержание</h1>
    <p className="catalog-book-title">McClave & Sincich · Statistics, 12th edition</p>
    <p className="catalog-meta">{formatCount(chapters.length, 'chapter')} · {formatCount(sections.length, 'topic')}</p>
    <label className="catalog-search"><MagnifyingGlass size={23}/><span className="sr-only">Поиск темы</span><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Найти тему: медиана, вероятность, p-value…"/></label>
    <div className="catalog-main compact-catalog">{normalized ? <>{matches.length ? <div className="search-results">{matches.map(section=><a key={section.number} className="section-row" href={`/section/${section.number}`}><span className="section-number">{section.number}</span><span><strong>{section.title}</strong><em>{getChapter(section.chapterId).title}</em></span><ArrowRight size={20}/></a>)}</div> : <div className="catalog-empty">Тема не найдена.</div>}</> : chapters.map(chapter=><section ref={revealOnScroll} className="chapter-card" key={chapter.id}><button className="chapter-toggle" aria-expanded={openId===chapter.id} onClick={()=>setOpenId(openId===chapter.id?null:chapter.id)}><span className="chapter-index">{String(chapter.id).padStart(2,'0')}</span><strong>{chapter.title}</strong><small>{chapter.sections.length} тем</small><ArrowRight size={19}/></button>{openId===chapter.id&&<div className="chapter-sections">{chapter.sections.map(section=><a key={section.number} className="section-row" href={`/section/${section.number}`}><span className="section-number">{section.number}</span><span><strong>{section.title}</strong><em>С. {section.page} книги</em></span><ArrowRight size={19}/></a>)}</div>}</section>)}
    </div>
    {normalized&&<TopicMentors chapterIds={[...new Set(matches.map(section=>section.chapterId))]} sectionNumber={matches.length===1?matches[0].number:null}/>}
  </main>;
}

function ChapterPage({id}){
  const {getChapter}=useCatalog();
  const chapter=getChapter(id);
  if(!chapter)return <main className="page"><h1>Глава не найдена</h1><a className="back" href={'/topics'}>К содержанию</a></main>;
  return <main className="page chapter-page"><a className="back" href={'/topics'}><ArrowLeft size={18}/>Все темы</a><p className="eyebrow">Глава {chapter.id}</p><h1>{chapter.title}</h1><div className="chapter-page-list">{chapter.sections.map(section=><a ref={revealOnScroll} key={section.number} className="section-row" href={`/section/${section.number}`}><span className="section-number">{section.number}</span><span><strong>{section.title}</strong><em>С. {section.page} книги</em></span><ArrowRight size={20}/></a>)}</div></main>;
}

const exampleSlugs = {'2.4':'mean-median', '2.5':'standard-deviation', '3.5':'conditional-probability'};
function SectionPage({number,onAsk}){
  const {getChapter,getSection}=useCatalog();
  const section=getSection(number);
  if(!section)return <main className="page"><h1>Тема не найдена</h1><a className="back" href={'/topics'}>К содержанию</a></main>;
  const chapter=getChapter(section.chapterId);
  const index=chapter.sections.findIndex(item=>item.number===number);
  const next=chapter.sections[index+1];
  return <main className="lesson-page section-page">
    <div className="crumb"><a href={'/subjects/statistics'}>Статистика</a><span>/</span><a href={'/subjects/statistics/books'}>Книги</a><span>/</span><a href={'/topics'}>Содержание</a><span>/</span><a href={`/chapter/${chapter.id}`}>Глава {chapter.id}</a><span>/</span>§ {number}</div>
    <div className="section-layout">
      <aside className="section-nav"><p className="eyebrow">Глава {chapter.id}</p><h2>{chapter.title}</h2>{chapter.sections.map(item=><a key={item.number} className={number===item.number?'selected':''} href={`/section/${item.number}`}><span>{item.number}</span>{item.title}</a>)}</aside>
      <article className="section-content">
        <p className="eyebrow">Глава {chapter.id} · § {number}</p>
        <h1>{section.title}</h1>
        <div ref={revealOnScroll} className="section-primary-actions"><a className="section-book-link" href={`/book/statistics/read/${number}`}>
          <span className="section-book-icon"><BookOpen size={30} weight="regular" aria-hidden="true"/></span>
          <span className="section-book-copy"><small>STATISTICS · 12-Е ИЗДАНИЕ</small><strong>Открыть страницу темы в книге</strong><span>McClave & Sincich · § {number} · с. {section.page}</span></span>
          <ArrowRight size={24} aria-hidden="true"/>
        </a><CTA onClick={()=>onAsk(number)}>Задать вопрос</CTA></div>
        {topicNotes[number]?.map(line=><p key={line}>{t(line)}</p>)}
        {exampleSlugs[number] && <p><a className="link" href={`/${getLanguage()}/examples/${exampleSlugs[number]}.html`}>{t('Пример с решением')} <ArrowRight size={17}/></a></p>}
        {topicExercises[number]&&<div ref={revealOnScroll} className="topic-exercise"><strong>Попробуй сам</strong><p>{t(topicExercises[number].prompt)}</p><details><summary>Показать решение</summary><p>{t(topicExercises[number].answer)}</p></details></div>}
        <div className="section-footer">{next&&<a className="outline-button" href={`/section/${next.number}`}>Следующая тема: {next.number} <ArrowRight size={17}/></a>}</div>
        <TopicMentors chapterIds={[chapter.id]} sectionNumber={number} showEmptyAction={false}/>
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
  return <main className="page quiz-page"><a className="back" href={sectionNumber?`/section/${sectionNumber}`:'/topics'}><ArrowLeft size={18}/>К теме</a><p className="eyebrow">{lesson.title}</p><h1>Проверь себя</h1><div className="quiz"><p>{lesson.quiz}</p>{lesson.choices.map((answer,index)=><label key={answer} className={choice===index?'picked':''}><input type="radio" checked={choice===index} onChange={()=>{setChoice(index);setChecked(false)}}/>{answer}</label>)}<button disabled={choice<0} onClick={()=>setChecked(true)}>Проверить ответ</button>{checked&&<p className={choice===lesson.right?'correct':'incorrect'}>{choice===lesson.right?'Верно.':'Попробуй ещё раз.'}</p>}</div><button className="link" onClick={()=>onAsk(sectionNumber)}>Задать вопрос <ArrowRight size={18}/></button></main>;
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
    {number&&initialSection&&<a className="back" href={`/section/${number}`}><ArrowLeft size={18}/>К теме</a>}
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
      {selectedSection&&<a className="link ask-read-link" href={`/section/${sectionNumber}`}>Открыть тему <ArrowRight size={17}/></a>}
      <label htmlFor="ask-text">Что непонятно?</label>
      <textarea id="ask-text" rows="7" value={message} onChange={event=>{setMessage(event.target.value);setError('')}} placeholder="Укажи формулу, задачу или шаг решения" minLength="12" maxLength="4000" required/>
      {error&&<p className="error" role="alert">{error}</p>}
      <CTA type="submit" disabled={busy}>{busy?'Отправляем…':'Отправить вопрос'}</CTA>
      <p className="ask-lesson-option">Нужен индивидуальный разбор? <a className="link" href={'/book-lesson'}>Выбрать время Zoom-урока <ArrowRight size={16}/></a></p>
    </form>
  </main>;
}

function MyQuestions({questions}){const {getSection}=useCatalog();return <main className="page"><h1>Мои вопросы</h1><div className="rows question-rows">{questions.length?questions.map(question=><a className="question-row" key={question.id} href={'/question/'+question.id}><div><small>{questionContext(question,getSection).title}</small><h2>{short(question.text)}</h2></div><span className={'status '+(question.answer?'done':'')}>{question.answer?'Есть ответ':'Ожидает ответа'}</span><ArrowRight size={22}/></a>):<div className="empty"><ChatCircleText size={35}/><h2>Вопросов пока нет</h2><a className="cta" href={'/topics'}>Открыть темы<ArrowRight size={20}/></a></div>}</div></main>}
function StudentQuestion({question}){const {getSection}=useCatalog();if(!question)return <main className="page"><h1>Вопрос не найден</h1></main>;return <main className="page"><a className="back" href={'/my-questions'}><ArrowLeft size={18}/>Мои вопросы</a><div className="detail-layout single"><article><p className="eyebrow">{questionContext(question,getSection).title}</p><h1>Вопрос</h1><p className="detail-text">{question.text}</p><div className="answer"><span className={'status '+(question.answer?'done':'')}>{question.answer?'Ответ наставника':'Ожидает ответа'}</span>{question.answer&&<p>{question.answer}</p>}</div><div className="question-next-actions"><a className="link" href={questionContext(question,getSection).route}>К теме <ArrowRight size={18}/></a><a className="outline-button" href={`/book-lesson/${question.answeredByUserId||'select'}/${question.section||''}`}>Выбрать время Zoom-урока <ArrowRight size={16}/></a></div></article></div></main>}

function MentorQueue({questions,showScore}){const {getSection}=useCatalog();const open=questions.filter(question=>!question.answer);const [id,setId]=useState(open[0]?.id);const selected=open.find(question=>question.id===id)||open[0];return <main className="page"><h1>Вопросы студентов</h1>{showScore&&<MentorScoreCard onNavigate={go}/>}<div className="mentor-layout"><div className="rows">{open.length?open.map(question=><button key={question.id} className={'mentor-row '+(selected?.id===question.id?'selected':'')} onClick={()=>setId(question.id)}><small>{questionContext(question,getSection).title}</small><h2>{short(question.text)}</h2><ArrowRight size={22}/></button>):<div className="empty"><CheckCircle size={35}/><h2>Новых вопросов нет</h2></div>}</div>{selected&&<aside className="blue-panel mentor-preview"><span className="pill">{questionContext(selected,getSection).title}</span><p>{selected.text}</p><a className="link" href={questionContext(selected,getSection).route}>Открыть тему <ArrowRight size={18}/></a><a className="cta" href={'/mentor/question/'+selected.id}>Ответить<ArrowRight size={20}/></a></aside>}</div></main>}
function MentorAnswer({question,onAnswer,showScore}){const {getSection}=useCatalog();const [answer,setAnswer]=useState('');const [error,setError]=useState('');if(!question)return <main className="page"><h1>Вопрос не найден</h1></main>;async function submit(event){event.preventDefault();if(answer.trim().length<25){setError('Напиши ответ подробнее.');return}try{await onAnswer(question.id,answer.trim())}catch(problem){setError(problem.message)}}return <main className="page"><a className="back" href={'/mentor'}><ArrowLeft size={18}/>Все вопросы</a><div className="form-layout single"><div><p className="eyebrow">{questionContext(question,getSection).title}</p><h1>Ответ студенту</h1><div className="student-message">{question.text}</div><a className="link" href={questionContext(question,getSection).route}>Открыть тему <ArrowRight size={18}/></a><form className="form" onSubmit={submit}><label htmlFor="answer-text">Ответ</label><textarea id="answer-text" rows="8" value={answer} onChange={event=>setAnswer(event.target.value)} placeholder="Объясни решение и следующий шаг"/>{error&&<p role="alert" className="error">{error}</p>}<CTA type="submit">Отправить ответ</CTA>{showScore&&<p className="answer-points-note">За первый ответ вы получите 10 баллов.</p>}</form></div></div></main>}

export function App({initialRoute, publicBooks=builtInBooks}={}){
  const [catalog,setCatalog]=useState(initialCatalog);
  const [route,setRoute]=useState(()=>initialRoute ?? routeNow());
  const [navOpen,setNavOpen]=useState(false);
  const [questions,setQuestions]=useState([]);
  const [mentorQuestions,setMentorQuestions]=useState([]);
  const [users,setUsers]=useState([]);
  const [uploadedBooks,setUploadedBooks]=useState(publicBooks);
  const [adminBooks,setAdminBooks]=useState([]);
  const [booksReady,setBooksReady]=useState(false);
  const [bookError,setBookError]=useState('');
  const [user,setUser]=useState(storedUser);
  const [authReady,setAuthReady]=useState(()=>!savedToken()||Boolean(storedUser()));
  const [returnTo,setReturnTo]=useState(()=>globalThis.sessionStorage?.getItem('peerup:return') || '');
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
  const [searchStarted, setSearchStarted] = useState(false);
  const needsCatalog = searchStarted || /^\/(?:topics|chapter|section|book|books|subjects|ask|ask-topic|lesson|question|my-questions|mentor|book-lesson|goals)(?:\/|$)/.test(route);
  useEffect(()=>{
    if (!needsCatalog) return;
    let active=true;
    loadCatalog().then(chapters=>{if(active){setCatalog(makeCatalog(chapters));setCatalogError('')}})
      .catch(problem=>{if(active)setCatalogError(problem.message)});
    return ()=>{active=false};
  },[needsCatalog]);
  const needsBooks = /^\/(?:knowledge|subjects|books?|admin)(?:\/|$)/.test(route);
  useEffect(()=>{
    if (!needsBooks) return;
    let active=true;
    loadBooks().then(items=>{if(active){setUploadedBooks(items);setBookError('')}})
      .catch(problem=>{if(active)setBookError(problem.message)})
      .finally(()=>{if(active)setBooksReady(true)});
    return ()=>{active=false};
  },[needsBooks]);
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
    const expired=()=>{for(const key of Object.keys(sessionStorage))if(key.startsWith('peerup:assistant:'))sessionStorage.removeItem(key);setUser(null);setQuestions([]);setMentorQuestions([]);setUsers([]);setAdminBooks([]);setNotificationFeed({items:[],unreadCount:0})};
    addEventListener('peerup:auth-expired',expired);
    return ()=>removeEventListener('peerup:auth-expired',expired);
  },[]);
  const content = useRef(null);
  useEffect(()=>listenForNavigation(path=>{setRoute(path);setNavOpen(false)}),[]);
  useLayoutEffect(()=>focusRoute(content.current,route),[route]);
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
    track('question_submitted');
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
    if(route==='/register')track('signup_success');
    setUser(account);
    setAuthReady(true);
    setApiError('');
    const destination=(/^\/(?![\/\\])/.test(returnTo) ? returnTo : '')||(canManageUsers(account.role)?'/admin':canAnswer(account.role)?'/mentor':'/knowledge');
    sessionStorage.removeItem('peerup:return');setReturnTo('');
    go(destination);
  }
  async function signOut(){
    try { await logout(); } catch { /* The local token is cleared even if the server is offline. */ }
    if(user?.id)sessionStorage.removeItem(`peerup:assistant:${user.id}`);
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
  const gatedGuest=authReady && !user && /^\/(ask(?:-topic)?|book-lesson|profile|notifications|goals|question|my-questions|mentor|admin)(?:\/|$)/.test(route);
  const lastVisit=useRef('');
  useEffect(()=>{
    const metadata = publicPages.find(([path])=>path===route);
    const dynamicBook = /^\/book\/[^/]+$/.test(route) && uploadedBooks.find(book=>book.id===route.split('/')[2]);
    const mentorRoute = /^\/mentors(?:\/[^/]+)?$/.test(route);
    if(!gatedGuest && (metadata || dynamicBook || mentorRoute)){
      const canonical = 'https://peerup.uz'+route;
      const sameDocument = document.querySelector('link[rel=canonical]')?.href === canonical;
      if(!sameDocument || metadata || dynamicBook){
        const title=(metadata?.[1] || dynamicBook?.title || (route==='/mentors'?'Рейтинг менторов':'Профиль ментора'))+' — PeerUp';
        const description=metadata?.[2] || dynamicBook?.description || 'Менторы PeerUp';
        document.title=title;
        const link=document.querySelector('link[rel=canonical]') || document.createElement('link');
        link.rel='canonical'; link.href=canonical; document.head.append(link);
        for(const [name,value] of Object.entries({description,'og:title':title,'og:url':canonical,'og:description':description,'og:type':'website','og:image':'https://peerup.uz/assets/hero-statistics.webp'})){
          const attr=name==='description'?'name':'property';
          const tag=document.querySelector(`meta[${attr}="${name}"]`) || document.createElement('meta');
          tag.setAttribute(attr,name); tag.content=value; document.head.append(tag);
        }
      }
      document.querySelector('meta[name=robots]')?.remove();
    }else{
      document.title=(document.querySelector('main h1')?.textContent || 'PeerUp')+' — PeerUp';
      document.head.querySelectorAll('link[rel=canonical], meta[property^="og:"], meta[name=description]').forEach(node=>node.remove());
      const robots=document.querySelector('meta[name=robots]') || document.createElement('meta');
      robots.name='robots';robots.content='noindex,follow';document.head.append(robots);
    }
    const visit=route+'|'+gatedGuest;
    if(lastVisit.current===visit)return;
    const newPath=lastVisit.current.split('|')[0]!==route;
    lastVisit.current=visit;
    if(newPath && route.startsWith('/section/') && catalog.getSection(id))track('topic_view');
    if(newPath && route==='/register')track('signup_start');
    if(newPath && /^\/book-lesson(?:\/|$)/.test(route))track('booking_start');
    if(gatedGuest)track('auth_gate_view');
  },[route,gatedGuest,catalog,id,uploadedBooks]);
  function gated(view,allowed,title){
    if(!authReady)return <PagePlaceholder/>;
    if(!user)return <AccessGate route={route} title={title} onLogin={()=>{sessionStorage.setItem('peerup:return',route);setReturnTo(route);go('/login')}} onRegister={()=>{sessionStorage.setItem('peerup:return',route);setReturnTo(route);go('/register')}} onKnowledge={()=>go('/knowledge')}/>;
    if(!allowed)return <AccessGate denied onKnowledge={()=>go('/knowledge')}/>;
    return view;
  }
  const statisticsBook=uploadedBooks.find(book=>book.id===statisticsBookId);
  const missingStatisticsBook=!bookError&&!booksReady?<PagePlaceholder/>:<main className="page"><h1>{bookError?'Книги временно недоступны':booksReady?'Книга не найдена':'Загружаем книгу…'}</h1><a className="link" href={'/knowledge'}>База знаний <ArrowRight size={18}/></a></main>;
  const faculty = faculties.find(item => item.path === route);
  let page;
  if(route==='/'||route==='/#how')page=<Home user={user} onSearchIntent={()=>setSearchStarted(true)}/>;
  else if(route==='/help')page=<main className="page service-help"><h1>Помощь и данные аккаунта</h1>
    <h2>Вопросы и уроки</h2><p>Вопрос по теме бесплатный. Наставник отвечает письменно в личном кабинете. Фиксированного срока ответа нет.</p>
    <p>Индивидуальный платный урок в Zoom. Цена в PeerUp пока не указана. Оплата на сайте недоступна.</p>
    <p>Ментор публикует время на 30, 45 или 60 минут. Запись на свободное время подтверждается сразу. До начала можно отменить запись и выбрать другое свободное время.</p>
    <h2>Данные аккаунта</h2><p>Для регистрации нужны имя, email и пароль. Учебную анкету можно заполнить позже. Вопросы видят их автор и наставники, которые отвечают на вопросы.</p>
    <p><a href="https://t.me/OrgeIra">Поддержка в Telegram · @OrgeIra</a></p></main>;
  else if(route==='/login'||route==='/register')page=<AuthPage key={route} mode={route==='/register'?'register':'login'} onSubmit={signIn} onSwitch={()=>go(route==='/register'?'/login':'/register')}/>;
  else if(route==='/forgot-password'||route==='/reset-password')page=<RecoveryPage key={route} reset={route==='/reset-password'}/>;
  else if(route==='/profile')page=gated(<ProfilePage user={user} onSave={saveProfile} onApplyMentor={applyAsMentor} onNavigate={go} onToast={showToast}/>,Boolean(user),'Войди, чтобы открыть профиль');
  else if(route==='/notifications')page=gated(<NotificationsPage feed={notificationFeed} loading={notificationsLoading} error={notificationError} onOpen={openNotification} onReadAll={markAllNotificationsRead}/>,Boolean(user),'Войди, чтобы увидеть уведомления');
  else if(route==='/settings')page=<SettingsPage user={user}/>;
  else if(route==='/goals')page=gated(<GoalsPage onNavigate={go}/>,user?.role==='STUDENT','Войди, чтобы открыть цели');
  else if(route==='/goals/new')page=gated(<GoalCreatePage catalog={catalog} onNavigate={go} onToast={showToast}/>,user?.role==='STUDENT','Войди, чтобы создать цель');
  else if(route.startsWith('/goals/'))page=gated(<GoalDetailPage key={route} id={route.split('/')[2]} onNavigate={go} onToast={showToast}/>,user?.role==='STUDENT','Войди, чтобы открыть план');
  else if(route==='/knowledge')page=<KnowledgePage uploadedBooks={uploadedBooks}/>;
  else if(faculty)page=<Books
    faculty={faculty}
    uploadedBooks={booksForFaculty(uploadedBooks, faculty)}
    furtherReading={uploadedBooks.filter(book => book.alsoFor?.includes(faculty.code))}
    bookError={bookError}
  />;
  else if(route.startsWith('/subjects/')){
    const [, , subjectId, category]=route.split('/');
    const subject=subjectById(subjectId);
    page=!subject?<main className="page"><h1>Предмет не найден</h1><a className="link" href={'/knowledge'}>Все предметы <ArrowRight size={18}/></a></main>
      :!category?<SubjectPage subject={subject} onNavigate={go} uploadedBooks={uploadedBooks}/>
      :category==='books'?<Books subject={subject} uploadedBooks={uploadedBooks} bookError={bookError}/>
      :isMaterialCategory(category)?<EmptyMaterialsPage subject={subject} category={category} onNavigate={go}/>
      :<main className="page"><h1>Раздел не найден</h1><a className="link" href={`/subjects/${subject.id}`}>К предмету <ArrowRight size={18}/></a></main>;
  }
  else if(route==='/books')page=<Books uploadedBooks={uploadedBooks} bookError={bookError}/>;
  else if(route==='/book/statistics')page=statisticsBook?<BookDetail book={statisticsBook}/>:missingStatisticsBook;
  else if(route.startsWith('/book/statistics/'))page=statisticsBook?<BookReader catalog={catalog} key={route} initialNumber={/^\d+\.\d+$/.test(id)?id:null}/>:missingStatisticsBook;
  else if(route.startsWith('/book/')){
    const parts=route.split('/');
    const book=uploadedBooks.find(item=>item.id===parts[2]);
    page=book?(parts[3]==='read'?<BookReader catalog={catalog} key={route} book={book}/>:<BookDetail book={book}/>)
      :!bookError&&!booksReady?<PagePlaceholder/>:<main className="page"><h1>{bookError?'Книги временно недоступны':booksReady?'Книга не найдена':'Загружаем книгу…'}</h1><a className="link" href={'/knowledge'}>База знаний <ArrowRight size={18}/></a></main>;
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
  else page=<main className="page"><h1>Страница не найдена</h1><a href="/topics">Все темы</a></main>;
  const pdfRoute=route.startsWith('/book/statistics/')||/^\/book\/[^/]+\/read$/.test(route);
  const adminRoute=route.startsWith('/admin');
  const showSidebar=!pdfRoute&&!adminRoute;
  return <CatalogContext.Provider value={catalog}><div className={'app-shell'+(pdfRoute?' pdf-mode':'')+(adminRoute?' admin-mode':'')}>
    {showSidebar&&<Sidebar route={route} open={navOpen} onClose={()=>setNavOpen(false)} user={user} onLogout={signOut} unreadCount={notificationFeed.unreadCount}/>}
    {showSidebar&&navOpen&&<button type="button" className="sidebar-backdrop" aria-label="Закрыть меню" onClick={()=>setNavOpen(false)}/>}
    {showSidebar&&<MobileNavigation route={route} user={user} onLogout={signOut} unreadCount={notificationFeed.unreadCount} open={navOpen} onClose={()=>setNavOpen(false)}/>}
    <div className="app-main">{!pdfRoute&&<Header menuOpen={navOpen} onMenuToggle={()=>setNavOpen(value=>!value)} user={user} unreadCount={notificationFeed.unreadCount} showMenu={!adminRoute}/>}{(apiError||(catalogError&&(route==='/topics'||route.startsWith('/chapter/')||route.startsWith('/section/'))))&&<p className="api-error" role="alert">{apiError||catalogError}</p>}<div key={route} ref={content} className="route-content" tabIndex={-1}><Suspense fallback={<PagePlaceholder/>}>{page}</Suspense></div>{showSidebar&&<SiteFooter/>}</div>
    <NotificationToast message={toast} onClose={()=>setToast(null)}/>
    {!adminRoute&&<AssistantChat key={user?.id||'guest'} route={route} user={user} onNavigate={go}/>}
  </div></CatalogContext.Provider>;
}
