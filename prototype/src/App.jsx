import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { ArrowRight, ArrowLeft, BookOpen, BookBookmark, ChatCircleDots, ChatCircleText, CheckCircle, House, List, MagnifyingGlass, UsersThree, X } from '@phosphor-icons/react';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { chapters as initialChapters, relatedLessons } from './bookCatalog';
import { apiEnabled, createQuestion, loadCatalog, loadMentorQuestions, loadStudentQuestions, answerQuestion, savedMentorKey, saveMentorKey } from './api';

const lessons = [
  { id:'intro', title:'Что такое описательная статистика?', lead:'Как превратить набор чисел в понятную картину.', body:'Описательная статистика помогает увидеть типичное значение, разброс и необычные наблюдения. Она не объясняет причину результата, но помогает задать правильные вопросы.', quiz:'Что помогает заметить необычное значение?', choices:['Распределение данных','Название курса','Цвет таблицы'], right:0 },
  { id:'mean', title:'Среднее и медиана: в чём разница?', lead:'Две характеристики центра данных, которые могут сильно отличаться.', body:'Пять студентов решали задачу 2, 3, 3, 4 и 18 минут. Среднее время: (2 + 3 + 3 + 4 + 18) ÷ 5 = 6 минут. Медиана — число в середине упорядоченного ряда: 3 минуты. Значение 18 повышает среднее, но не меняет медиану.', quiz:'Для набора 1, 2, 2, 3, 10 чему равны среднее и медиана?', choices:['Среднее 3,6; медиана 2','Среднее 2; медиана 3,6','Среднее 10; медиана 2'], right:0 },
  { id:'spread', title:'Разброс данных', lead:'Почему одного среднего недостаточно.', body:'В двух группах средний балл может быть одинаковым. Но если в первой все набрали около 70, а во второй часть получила 40 и часть 100, группы сильно различаются. Размах и стандартное отклонение помогают описать эту разницу.', quiz:'У какой группы разброс больше?', choices:['68, 70, 72','40, 70, 100','Одинаковый'], right:1 },
  { id:'charts', title:'Как читать графики и диаграммы', lead:'Подписи, масштаб и форма распределения.', body:'Сначала проверь подписи осей и единицы измерения. Гистограмма показывает, как часто значения попадают в интервалы. Изменение во времени удобнее читать по линии, а распределение — по гистограмме.', quiz:'Что проверить перед сравнением столбцов?', choices:['Цвет заголовка','Масштаб и подписи осей','Имя автора'], right:1 },
];
const initialQuestions = [
  {id:'demo-1',lesson:'mean',text:'Почему среднее равно 6, если большинство значений меньше 5? У меня данные 2, 3, 3, 4, 18.',answer:''},
  {id:'demo-2',lesson:'charts',text:'Как выбрать подходящее число интервалов для гистограммы?',answer:''},
];
const routeNow = () => decodeURIComponent(location.hash.slice(1) || '/');
const go = (path) => { location.hash = path; scrollTo(0,0); };
const getLesson = (id) => lessons.find(x=>x.id===id) || lessons[1];
const short = (text) => text.length > 90 ? text.slice(0,90)+'…' : text;
const makeCatalog = chapters => {
  const sections = chapters.flatMap(chapter => chapter.sections);
  return { chapters, sections,
    getChapter: id => chapters.find(chapter => chapter.id === Number(id)),
    getSection: number => sections.find(section => section.number === number) };
};
const CatalogContext = createContext(makeCatalog(initialChapters));
const useCatalog = () => useContext(CatalogContext);
const hasReading = section => Object.hasOwn(section, 'contentBody')
  ? Boolean(section.contentBody) : Boolean(relatedLessons[section.number]);
const questionContext = (q, getSection) => q?.section && getSection(q.section)
  ? { title: `${q.section} · ${getSection(q.section).title}`, lead: getSection(q.section).summary, route: `/section/${q.section}` }
  : { title: getLesson(q?.lesson).title, lead: getLesson(q?.lesson).lead, route: `/lesson/${q?.lesson || 'mean'}` };
const bookPdfUrl = import.meta.env.VITE_STATISTICS_PDF_URL || '/books/statistics-12th-edition.pdf';
// The PDF includes 27 front-matter pages before the book's printed page 1.
const pdfPageFor = section => section?.page ? Number(section.page) + 27 : 1;

function Logo(){ return <button className="logo" onClick={()=>go('/')}>Peer<span>Up</span></button> }
const sidebarGroups = [
  { label: 'ОСНОВНОЕ', items: [
    { id: 'home', label: 'Главная', path: '/', icon: House },
    { id: 'topics', label: 'Книги', path: '/books', icon: BookBookmark },
  ] },
  { label: 'ОБУЧЕНИЕ', items: [
    { id: 'questions', label: 'Мои вопросы', path: '/my-questions', icon: ChatCircleDots },
  ] },
  { label: 'СВЯЗЬ', items: [
    { id: 'mentor', label: 'Наставникам', path: '/mentor', icon: UsersThree },
  ] },
];
const activeNav = route => route === '/' ? 'home' : route.startsWith('/mentor') ? 'mentor'
  : route === '/my-questions' || route.startsWith('/question/') ? 'questions' : 'topics';
function Sidebar({route,open,onClose}) {
  const selected=activeNav(route);
  return <aside id="peerup-sidebar" className={'app-sidebar'+(open?' is-open':'')} aria-label="Основная навигация">
    <div className="sidebar-mobile-head"><span>Навигация</span><button type="button" onClick={onClose} aria-label="Закрыть меню"><X size={23}/></button></div>
    <nav>{sidebarGroups.map(group=><div className="sidebar-group" key={group.label}>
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
function Header({menuOpen,onMenuToggle}){ return <header className="header"><Logo/><button type="button" className="mobile-menu-toggle" aria-label={menuOpen?'Закрыть меню':'Открыть меню'} aria-controls="peerup-sidebar" aria-expanded={menuOpen} onClick={onMenuToggle}>{menuOpen?<X size={25}/>:<List size={25}/>}</button></header> }
function CTA({children,onClick,type='button',light=false}){return <button type={type} className={'cta'+(light?' light':'')} onClick={onClick}>{children}<ArrowRight size={20}/></button>}

function Home(){
  const {chapters, sections, getChapter, getSection}=useCatalog();
  const [query,setQuery]=useState('');
  const normalized=query.trim().toLocaleLowerCase('ru');
  const suggested=['1.1','2.2','2.4','2.5'].map(getSection);
  const matches=normalized
    ? sections.filter(section=>`${section.number} ${section.title} ${section.summary} ${getChapter(section.chapterId).title}`.toLocaleLowerCase('ru').includes(normalized)).slice(0,5)
    : suggested;
  return <>
    <section className="hero home-hero"><div className="hero-copy">
      <p className="course">Fundamental of Statistics · 1–2 курс</p>
      <h1>Найди тему<br/>и изучи её.</h1>
      <label htmlFor="hero-topic-search">Поиск по темам</label>
      <div className="home-topic-search"><MagnifyingGlass size={22}/><input id="hero-topic-search" value={query} onChange={event=>setQuery(event.target.value)} placeholder="Например: среднее, вероятность или § 2.4"/></div>
      <div className="home-topic-results" aria-label={normalized?'Найденные темы':'Темы для начала'}>
        <p>{normalized?'Найденные темы':'Начни с темы'}</p>
        {matches.length?matches.map(section=><button key={section.number} onClick={()=>go(`/section/${section.number}`)}><span>{section.number}</span><strong>{section.title}</strong><small>{hasReading(section)?'Есть материал':'Краткий ориентир'}</small><ArrowRight size={17}/></button>):<span className="home-no-results">Такая тема не найдена. Открой полное содержание.</span>}
      </div>
      <div className="hero-buttons"><CTA onClick={()=>go('/books')}>Открыть книгу</CTA><span className="home-count">{chapters.length} глав · {sections.length} тем</span></div>
    </div><div className="hero-visual"><img className="hero-photo" src="/assets/hero-statistics.png" alt="Учебная тетрадь со схемами по статистике"/><div className="hero-book-card"><BookOpen size={25}/><div><small>ОСНОВА КУРСА</small><strong>McClave & Sincich<br/>Statistics, 12th edition</strong></div></div></div></section>
  </>;
}

function Books(){
  const {chapters,sections}=useCatalog();
  return <main className="books-page">
    <div className="books-heading"><h1>Книги</h1></div>
    <div className="books-inner">
      <section className="books-collection" aria-label="Книги по статистике">
        <div className="books-collection-head"><div><p className="eyebrow">FUNDAMENTAL OF STATISTICS</p><h2>Статистика</h2><p>1 книга</p></div><span className="books-level">1–2 курс</span></div>
        <div className="books-grid"><article className="book-card">
          <button className="book-cover-button" type="button" onClick={()=>go('/book/statistics')} aria-label="Открыть книгу Statistics"><img src="/assets/statistics-cover.jpg" alt="Обложка книги Statistics, 12-е издание"/></button>
          <div className="book-card-body"><h3>Statistics</h3><p>James T. McClave · Terry Sincich</p><span>12-е издание · {chapters.length} глав · {sections.length} тем</span><button type="button" onClick={()=>go('/book/statistics')}><BookOpen size={18}/>Открыть книгу</button></div>
        </article></div>
      </section>
    </div>
  </main>;
}

function BookDetail(){
  const {chapters}=useCatalog();
  return <main className="book-detail-page">
    <button className="back" onClick={()=>go('/books')}><ArrowLeft size={18}/>К книгам</button>
    <section className="book-detail-layout" aria-label="О книге Statistics">
      <img className="book-detail-cover" src="/assets/statistics-cover.jpg" alt="Обложка книги Statistics, 12-е издание"/>
      <div className="book-detail-copy">
        <p className="eyebrow">FUNDAMENTAL OF STATISTICS</p>
        <h1>Statistics</h1>
        <p className="book-detail-authors">James T. McClave · Terry Sincich</p>
        <p className="book-detail-meta">12-е издание · 904 страницы · {chapters.length} глав</p>
        <h2>О книге</h2>
        <p className="book-detail-description">Учебник по статистике: сбор и описание данных, вероятность, проверка гипотез и регрессия. Для студентов 1–2 курсов.</p>
        <CTA onClick={()=>go('/book/statistics/read')}>Читать книгу</CTA>
      </div>
    </section>
  </main>;
}

function PdfPage({document,page,zoom}){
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
  useEffect(()=>{
    let cancelled=false;
    let renderTask;
    setError('');
    setRendering(true);
    document.getPage(page).then(pdfPage=>{
      if(cancelled)return;
      const canvas=canvasRef.current;
      const base=pdfPage.getViewport({scale:1});
      const available=Math.max(200,containerWidth||canvas.parentElement.clientWidth-36);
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
  return <div className="book-pdf-scroll" ref={scrollRef}>{error?<p role="alert">{error}</p>:<>{rendering&&<span className="book-pdf-loading">Загружаем страницу…</span>}<canvas key={`${page}-${zoom}-${containerWidth}`} ref={canvasRef} aria-label={`Страница ${page} книги Statistics`}/></>}</div>;
}

function BookReader({initialNumber=null}){
  const {chapters, getSection}=useCatalog();
  const initialSection=initialNumber?getSection(initialNumber):null;
  const [openId,setOpenId]=useState(initialSection?.chapterId||1);
  const [selectedNumber,setSelectedNumber]=useState(initialSection?.number||null);
  const [page,setPage]=useState(pdfPageFor(initialSection));
  const [zoom,setZoom]=useState(1);
  const [pdfDoc,setPdfDoc]=useState(null);
  const [pdfError,setPdfError]=useState(false);
  useEffect(()=>{
    let cancelled=false;
    let loadingTask;
    import('pdfjs-dist').then(pdfjs=>{
      if(cancelled)return null;
      pdfjs.GlobalWorkerOptions.workerSrc=pdfWorkerUrl;
      loadingTask=pdfjs.getDocument({url:bookPdfUrl});
      return loadingTask.promise;
    }).then(document=>{if(document&&!cancelled)setPdfDoc(document);else document?.destroy()}).catch(()=>{if(!cancelled)setPdfError(true)});
    return ()=>{cancelled=true;loadingTask?.destroy()};
  },[]);
  const selected=selectedNumber?getSection(selectedNumber):null;
  function openSection(section){setSelectedNumber(section.number);setPage(pdfPageFor(section))}
  function turnPage(next){setSelectedNumber(null);setPage(Math.max(1,Math.min(pdfDoc?.numPages||904,next)))}
  return <main className="book-reader-page">
    <div className="book-reader-head"><button className="back" onClick={()=>go('/book/statistics')}><ArrowLeft size={18}/>О книге</button><div><div><p className="eyebrow">MCCLAVE & SINCICH · 12-Е ИЗДАНИЕ</p><h1>Statistics</h1></div><button className="outline-button" onClick={()=>go('/topics')}>Темы на PeerUp <ArrowRight size={17}/></button></div></div>
    <div className="book-reader-layout">
      <aside className="book-reader-toc" aria-label="Содержание книги"><h2>Содержание</h2>{chapters.map(chapter=><div className="reader-chapter" key={chapter.id}>
        <button className="reader-chapter-toggle" type="button" aria-expanded={openId===chapter.id} onClick={()=>setOpenId(openId===chapter.id?null:chapter.id)}><span>{String(chapter.id).padStart(2,'0')}</span><strong>{chapter.title}</strong><ArrowRight size={17}/></button>
        {openId===chapter.id&&<div className="reader-section-list">{chapter.sections.map(section=><button type="button" key={section.number} className={selectedNumber===section.number?'is-selected':''} onClick={()=>openSection(section)}><span>{section.number}</span>{section.title}</button>)}</div>}
      </div>)}</aside>
      <section className="book-reader-content" aria-label="Страницы книги">
        <div className="book-reader-toolbar"><div><strong>{selected?`§ ${selected.number} ${selected.title}`:'Книга Statistics'}</strong><span>{selected?`Печатная страница ${selected.page}`:'Выберите тему в содержании или листайте книгу'}</span></div>{selected&&<button type="button" onClick={()=>go(`/section/${selected.number}`)}>Объяснение и вопрос <ArrowRight size={16}/></button>}</div>
        {pdfDoc&&<div className="book-page-controls"><div><button type="button" aria-label="Предыдущая страница" disabled={page<=1} onClick={()=>turnPage(page-1)}><ArrowLeft size={17}/></button><span className="book-page-count">Страница {page} из {pdfDoc.numPages}</span><span className="book-page-count-short">{page} / {pdfDoc.numPages}</span><button type="button" aria-label="Следующая страница" disabled={page>=pdfDoc.numPages} onClick={()=>turnPage(page+1)}><ArrowRight size={17}/></button></div><div><button type="button" aria-label="Уменьшить масштаб" disabled={zoom<=.75} onClick={()=>setZoom(value=>Math.max(.75,value-.25))}>−</button><span>{Math.round(zoom*100)}%</span><button type="button" aria-label="Увеличить масштаб" disabled={zoom>=2.5} onClick={()=>setZoom(value=>Math.min(2.5,value+.25))}>+</button></div></div>}
        {pdfError?<div className="book-reader-state"><p>PDF пока недоступен здесь.</p><button className="outline-button" onClick={()=>go('/topics')}>Открыть содержание <ArrowRight size={17}/></button></div>:pdfDoc?<PdfPage document={pdfDoc} page={page} zoom={zoom}/>:<div className="book-reader-state">Открываем книгу…</div>}
        {pdfDoc&&<a className="book-reader-open" href={`${bookPdfUrl}#page=${page}`} target="_blank" rel="noreferrer">Открыть оригинал PDF <ArrowRight size={15}/></a>}
      </section>
    </div>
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
    <button className="back" onClick={()=>go('/books')}><ArrowLeft size={18}/>К книгам</button>
    <h1>Содержание</h1>
    <p className="catalog-book-title">McClave & Sincich · Statistics, 12th edition</p>
    <p className="catalog-meta">{chapters.length} глав · {sections.length} тем · {sections.filter(hasReading).length} материалов</p>
    <label className="catalog-search"><MagnifyingGlass size={23}/><span className="sr-only">Поиск темы</span><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Найти тему: медиана, вероятность, p-value…"/></label>
    <div className="catalog-main compact-catalog">{normalized ? <>{matches.length ? <div className="search-results">{matches.map(section=><button key={section.number} className="section-row" onClick={()=>go(`/section/${section.number}`)}><span className="section-number">{section.number}</span><span><strong>{section.title}</strong><em>{getChapter(section.chapterId).title}</em></span><ArrowRight size={20}/></button>)}</div> : <div className="catalog-empty">Тема не найдена.</div>}</> : chapters.map(chapter=><section className="chapter-card" key={chapter.id}><button className="chapter-toggle" aria-expanded={openId===chapter.id} onClick={()=>setOpenId(openId===chapter.id?null:chapter.id)}><span className="chapter-index">{String(chapter.id).padStart(2,'0')}</span><strong>{chapter.title}</strong><small>{chapter.sections.length} тем</small><ArrowRight size={19}/></button>{openId===chapter.id&&<div className="chapter-sections">{chapter.sections.map(section=><button key={section.number} className="section-row" onClick={()=>go(`/section/${section.number}`)}><span className="section-number">{section.number}</span><span><strong>{section.title}</strong>{hasReading(section)&&<em>Есть материал</em>}</span><ArrowRight size={19}/></button>)}</div>}</section>)}
    </div>
    <p className="catalog-reference">По книге McClave & Sincich, <i>Statistics</i>, 12th edition. Оригинал можно читать в разделе «Книги».</p>
  </main>;
}

function ChapterPage({id}){
  const {getChapter}=useCatalog();
  const chapter=getChapter(id);
  if(!chapter)return <main className="page"><h1>Глава не найдена</h1><button className="back" onClick={()=>go('/topics')}>К содержанию</button></main>;
  return <main className="page chapter-page"><button className="back" onClick={()=>go('/topics')}><ArrowLeft size={18}/>Все темы</button><p className="eyebrow">Глава {chapter.id}</p><h1>{chapter.title}</h1><div className="chapter-page-list">{chapter.sections.map(section=><button key={section.number} className="section-row" onClick={()=>go(`/section/${section.number}`)}><span className="section-number">{section.number}</span><span><strong>{section.title}</strong>{hasReading(section)&&<em>Есть материал</em>}</span><ArrowRight size={20}/></button>)}</div></main>;
}

function SectionPage({number,onAsk}){
  const {getChapter,getSection}=useCatalog();
  const section=getSection(number);
  if(!section)return <main className="page"><h1>Тема не найдена</h1><button className="back" onClick={()=>go('/topics')}>К содержанию</button></main>;
  const chapter=getChapter(section.chapterId);
  const lessonId=relatedLessons[number];
  const index=chapter.sections.findIndex(item=>item.number===number);
  const next=chapter.sections[index+1];
  const lesson=lessonId?getLesson(lessonId):null;
  const reading=Object.hasOwn(section,'contentBody')?section.contentBody:lesson?.body;
  return <main className="lesson-page section-page">
    <div className="crumb"><button onClick={()=>go('/books')}>Книги</button><span>/</span><button onClick={()=>go('/topics')}>Содержание</button><span>/</span><button onClick={()=>go(`/chapter/${chapter.id}`)}>Глава {chapter.id}</button><span>/</span>§ {number}</div>
    <div className="section-layout">
      <aside className="section-nav"><p className="eyebrow">Глава {chapter.id}</p><h2>{chapter.title}</h2>{chapter.sections.map(item=><button key={item.number} className={number===item.number?'selected':''} onClick={()=>go(`/section/${item.number}`)}><span>{item.number}</span>{item.title}</button>)}</aside>
      <article className="section-content">
        <p className="eyebrow">§ {number} · {reading?'Материал':'Краткое описание'}</p>
        <h1>{section.title}</h1>
        {reading ? <div className="section-reading"><p>{reading}</p>{lesson&&<button className="outline-button" onClick={()=>go(`/lesson/${lessonId}`)}>Проверить себя <ArrowRight size={17}/></button>}</div> : <div className="section-reading"><p>{section.summary}</p><p className="pending-note">Подробный урок готовится.</p></div>}
        <button className="source-note book-source-link" type="button" onClick={()=>go(`/book/statistics/read/${number}`)}>Книга: McClave & Sincich, § {number}, с. {section.page} · Читать страницу <ArrowRight size={14}/></button>
        <div className="section-footer"><CTA onClick={()=>onAsk(number)}>Задать вопрос</CTA>{next&&<button className="outline-button" onClick={()=>go(`/section/${next.number}`)}>Следующая тема: {next.number} <ArrowRight size={17}/></button>}</div>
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
  return <main className="page quiz-page"><button className="back" onClick={()=>go(sectionNumber?`/section/${sectionNumber}`:'/topics')}><ArrowLeft size={18}/>К теме</button><p className="eyebrow">{lesson.title}</p><h1>Проверь себя</h1><div className="quiz"><p>{lesson.quiz}</p>{lesson.choices.map((answer,index)=><label key={answer} className={choice===index?'picked':''}><input type="radio" checked={choice===index} onChange={()=>{setChoice(index);setChecked(false)}}/>{answer}</label>)}<button disabled={choice<0} onClick={()=>setChecked(true)}>Проверить ответ</button>{checked&&<p className={choice===lesson.right?'correct':'incorrect'}>{choice===lesson.right?'Верно.':'Попробуй ещё раз.'}</p>}</div><button className="link" onClick={()=>onAsk(id)}>Задать вопрос <ArrowRight size={18}/></button></main>;
}

function Ask({draft,lessonId,onSend}){
  const [text,setText]=useState(draft);
  const [lesson,setLesson]=useState(lessonId);
  const [error,setError]=useState('');
  useEffect(()=>{setText(draft);setLesson(lessonId)},[draft,lessonId]);
  async function submit(event){event.preventDefault();if(text.trim().length<12){setError('Напиши вопрос подробнее.');return}try{await onSend(text.trim(),lesson)}catch(problem){setError(problem.message)}}
  return <main className="page"><button className="back" onClick={()=>go('/lesson/'+lesson)}><ArrowLeft size={18}/>К уроку</button><div className="form-layout single"><div><h1>Задать вопрос</h1><form onSubmit={submit} className="form"><label htmlFor="ask-lesson">Урок</label><select id="ask-lesson" value={lesson} onChange={event=>setLesson(event.target.value)}>{lessons.map(item=><option key={item.id} value={item.id}>{item.title}</option>)}</select><label htmlFor="ask-text">Что непонятно?</label><textarea id="ask-text" rows="7" value={text} onChange={event=>setText(event.target.value)} placeholder="Укажи формулу, задачу или шаг решения"/>{error&&<p className="error" role="alert">{error}</p>}<CTA type="submit">Отправить вопрос</CTA></form></div></div></main>;
}

function AskTopic({number,onSend}){
  const {getSection}=useCatalog();
  const section=getSection(number);
  const [message,setMessage]=useState('');
  const [error,setError]=useState('');
  if(!section)return <main className="page"><h1>Тема не найдена</h1></main>;
  async function submit(event){event.preventDefault();if(message.trim().length<12){setError('Напиши вопрос подробнее.');return}try{await onSend(message.trim(),null,number)}catch(problem){setError(problem.message)}}
  return <main className="page"><button className="back" onClick={()=>go(`/section/${number}`)}><ArrowLeft size={18}/>К теме</button><div className="form-layout single"><div><p className="eyebrow">§ {number} · {section.title}</p><h1>Задать вопрос</h1><form className="form" onSubmit={submit}><label htmlFor="topic-question">Что непонятно?</label><textarea id="topic-question" rows="7" value={message} onChange={event=>{setMessage(event.target.value);setError('')}} placeholder="Укажи формулу, задачу или шаг решения"/>{error&&<p className="error" role="alert">{error}</p>}<CTA type="submit">Отправить вопрос</CTA></form></div></div></main>;
}

function MyQuestions({questions}){const {getSection}=useCatalog();return <main className="page"><h1>Мои вопросы</h1><div className="rows question-rows">{questions.length?questions.map(question=><button className="question-row" key={question.id} onClick={()=>go('/question/'+question.id)}><div><small>{questionContext(question,getSection).title}</small><h2>{short(question.text)}</h2></div><span className={'status '+(question.answer?'done':'')}>{question.answer?'Есть ответ':'Ожидает ответа'}</span><ArrowRight size={22}/></button>):<div className="empty"><ChatCircleText size={35}/><h2>Вопросов пока нет</h2><CTA onClick={()=>go('/topics')}>Открыть темы</CTA></div>}</div></main>}
function StudentQuestion({question}){const {getSection}=useCatalog();if(!question)return <main className="page"><h1>Вопрос не найден</h1></main>;return <main className="page"><button className="back" onClick={()=>go('/my-questions')}><ArrowLeft size={18}/>Мои вопросы</button><div className="detail-layout single"><article><p className="eyebrow">{questionContext(question,getSection).title}</p><h1>Вопрос</h1><p className="detail-text">{question.text}</p><div className="answer"><span className={'status '+(question.answer?'done':'')}>{question.answer?'Ответ наставника':'Ожидает ответа'}</span>{question.answer&&<p>{question.answer}</p>}</div><button className="link" onClick={()=>go(questionContext(question,getSection).route)}>К теме <ArrowRight size={18}/></button></article></div></main>}

function MentorQueue({questions}){const {getSection}=useCatalog();const open=questions.filter(question=>!question.answer);const [id,setId]=useState(open[0]?.id);const selected=open.find(question=>question.id===id)||open[0];return <main className="page"><h1>Вопросы студентов</h1><div className="mentor-layout"><div className="rows">{open.length?open.map(question=><button key={question.id} className={'mentor-row '+(selected?.id===question.id?'selected':'')} onClick={()=>setId(question.id)}><small>{questionContext(question,getSection).title}</small><h2>{short(question.text)}</h2><ArrowRight size={22}/></button>):<div className="empty"><CheckCircle size={35}/><h2>Новых вопросов нет</h2></div>}</div>{selected&&<aside className="blue-panel mentor-preview"><span className="pill">{questionContext(selected,getSection).title}</span><p>{selected.text}</p><button className="link" onClick={()=>go(questionContext(selected,getSection).route)}>Открыть тему <ArrowRight size={18}/></button><CTA onClick={()=>go('/mentor/question/'+selected.id)}>Ответить</CTA></aside>}</div></main>}
function MentorAnswer({question,onAnswer}){const {getSection}=useCatalog();const [answer,setAnswer]=useState('');const [error,setError]=useState('');if(!question)return <main className="page"><h1>Вопрос не найден</h1></main>;async function submit(event){event.preventDefault();if(answer.trim().length<25){setError('Напиши ответ подробнее.');return}try{await onAnswer(question.id,answer.trim())}catch(problem){setError(problem.message)}}return <main className="page"><button className="back" onClick={()=>go('/mentor')}><ArrowLeft size={18}/>Все вопросы</button><div className="form-layout single"><div><p className="eyebrow">{questionContext(question,getSection).title}</p><h1>Ответ студенту</h1><div className="student-message">{question.text}</div><button className="link" onClick={()=>go(questionContext(question,getSection).route)}>Открыть тему <ArrowRight size={18}/></button><form className="form" onSubmit={submit}><label htmlFor="answer-text">Ответ</label><textarea id="answer-text" rows="8" value={answer} onChange={event=>setAnswer(event.target.value)} placeholder="Объясни решение и следующий шаг"/>{error&&<p role="alert" className="error">{error}</p>}<CTA type="submit">Отправить ответ</CTA></form></div></div></main>}

function MentorGate({onUnlock}) {
  const [key,setKey]=useState('');
  const [error,setError]=useState('');
  const [busy,setBusy]=useState(false);
  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try { await onUnlock(key.trim()); }
    catch (problem) { setError(problem.message); }
    finally { setBusy(false); }
  }
  return <main className="page compact"><h1>Кабинет наставника</h1><form className="form mentor-gate" onSubmit={submit}><label htmlFor="mentor-key">Код наставника</label><input id="mentor-key" type="password" autoComplete="off" value={key} onChange={event=>setKey(event.target.value)} required/>{error&&<p className="error" role="alert">{error}</p>}<CTA type="submit">{busy?'Проверяем…':'Открыть вопросы'}</CTA></form></main>;
}

export function App(){
  const [catalog,setCatalog]=useState(()=>makeCatalog(initialChapters));
  const [route,setRoute]=useState(routeNow);
  const [navOpen,setNavOpen]=useState(false);
  const [draft,setDraft]=useState('');
  const [askLesson,setAskLesson]=useState('mean');
  const [questions,setQuestions]=useState(apiEnabled?[]:initialQuestions);
  const [mentorQuestions,setMentorQuestions]=useState(apiEnabled?[]:initialQuestions);
  const [mentorKey,setMentorKey]=useState(apiEnabled?savedMentorKey():'');
  const [apiError,setApiError]=useState('');
  const [catalogError,setCatalogError]=useState('');
  useEffect(()=>{
    if(!apiEnabled)return;
    let active=true;
    loadCatalog().then(chapters=>{if(active){setCatalog(makeCatalog(chapters));setCatalogError('')}})
      .catch(problem=>{if(active)setCatalogError(problem.message)});
    return ()=>{active=false};
  },[]);
  useEffect(()=>{const fn=()=>setRoute(routeNow());addEventListener('hashchange',fn);return()=>removeEventListener('hashchange',fn)},[]);
  useEffect(()=>{if(!navOpen)return;const close=event=>{if(event.key==='Escape')setNavOpen(false)};addEventListener('keydown',close);return()=>removeEventListener('keydown',close)},[navOpen]);
  useEffect(()=>{
    if(!apiEnabled||!(route==='/my-questions'||route.startsWith('/question/')))return;
    let active=true;
    loadStudentQuestions().then(items=>{if(active){setQuestions(items);setApiError('')}}).catch(problem=>{if(active)setApiError(problem.message)});
    return ()=>{active=false};
  },[route]);
  useEffect(()=>{
    if(!apiEnabled||!mentorKey||!route.startsWith('/mentor'))return;
    let active=true;
    loadMentorQuestions(mentorKey).then(items=>{if(active){setMentorQuestions(items);setApiError('')}}).catch(problem=>{
      if(!active)return;
      if(problem.message==='Неверный код наставника.'){saveMentorKey('');setMentorKey('')}
      setApiError(problem.message);
    });
    return ()=>{active=false};
  },[route,mentorKey]);
  const id=route.split('/').at(-1);
  const question=(route.startsWith('/mentor/question/')?mentorQuestions:questions).find(q=>q.id===id);
  function ask(id){setDraft('');setAskLesson(id);go('/ask')}
  async function send(text,lesson,section){
    const item=apiEnabled?await createQuestion({text,lesson,section}):{id:'q-'+Date.now(),text,lesson,section,answer:''};
    setQuestions(q=>[item,...q]);
    setDraft('');
    go('/question/'+item.id);
  }
  async function answer(id,text){
    if(apiEnabled){
      const item=await answerQuestion(id,text,mentorKey);
      setMentorQuestions(q=>q.filter(question=>question.id!==id));
      setQuestions(q=>q.map(question=>question.id===id?item:question));
      go('/mentor');
    }else{
      setQuestions(q=>q.map(item=>item.id===id?{...item,answer:text}:item));
      go('/question/'+id);
    }
  }
  async function unlockMentor(key){
    const items=await loadMentorQuestions(key);
    saveMentorKey(key);
    setMentorKey(key);
    setMentorQuestions(items);
    setApiError('');
  }
  let page;
  if(route==='/'||route==='/#how')page=<Home/>;
  else if(route==='/books')page=<Books/>;
  else if(route==='/book/statistics')page=<BookDetail/>;
  else if(route.startsWith('/book/statistics/'))page=<BookReader key={route} initialNumber={/^\d+\.\d+$/.test(id)?id:null}/>;
  else if(route==='/topics')page=<Catalog/>;
  else if(route.startsWith('/chapter/'))page=<ChapterPage id={id}/>;
  else if(route.startsWith('/section/'))page=<SectionPage number={id} onAsk={number=>go(`/ask-topic/${number}`)}/>;
  else if(route.startsWith('/ask-topic/'))page=<AskTopic key={id} number={id} onSend={send}/>;
  else if(route.startsWith('/lesson/'))page=<Lesson id={id} onAsk={ask}/>;
  else if(route==='/ask')page=<Ask draft={draft} lessonId={askLesson} onSend={send}/>;
  else if(route==='/my-questions')page=<MyQuestions questions={questions}/>;
  else if(route.startsWith('/question/'))page=<StudentQuestion question={question}/>;
  else if(route==='/mentor')page=apiEnabled&&!mentorKey?<MentorGate onUnlock={unlockMentor}/>:<MentorQueue questions={apiEnabled?mentorQuestions:questions}/>;
  else if(route.startsWith('/mentor/question/'))page=apiEnabled&&!mentorKey?<MentorGate onUnlock={unlockMentor}/>:<MentorAnswer question={question} onAnswer={answer}/>;
  else page=<Catalog/>;
  return <CatalogContext.Provider value={catalog}><div className="app-shell">
    <Sidebar route={route} open={navOpen} onClose={()=>setNavOpen(false)}/>
    {navOpen&&<button type="button" className="sidebar-backdrop" onClick={()=>setNavOpen(false)} aria-label="Закрыть меню"/>}
    <div className="app-main"><Header menuOpen={navOpen} onMenuToggle={()=>setNavOpen(value=>!value)}/>{(apiError||catalogError)&&<p className="api-error" role="alert">{apiError||catalogError}</p>}{page}</div>
  </div></CatalogContext.Provider>;
}
