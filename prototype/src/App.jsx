import { useEffect, useState } from 'react';
import { ArrowRight, ArrowLeft, BookOpen, Lightbulb, ChatCircleText, CheckCircle, Paperclip, MagnifyingGlass } from '@phosphor-icons/react';
import { chapters, sections, getChapter, getSection, relatedLessons } from './bookCatalog';
import { apiEnabled, createQuestion, loadMentorQuestions, loadStudentQuestions, answerQuestion, savedMentorKey, saveMentorKey } from './api';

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
const questionContext = q => q?.section && getSection(q.section)
  ? { title: `${q.section} · ${getSection(q.section).title}`, lead: getSection(q.section).summary, route: `/section/${q.section}` }
  : { title: getLesson(q?.lesson).title, lead: getLesson(q?.lesson).lead, route: `/lesson/${q?.lesson || 'mean'}` };

function Logo(){ return <button className="logo" onClick={()=>go('/')}>Peer<span>Up</span></button> }
function Header({route}){ const mentor=route.startsWith('/mentor'); return <header className="header"><Logo/><nav>{mentor?<><button onClick={()=>go('/mentor')}>Вопросы</button><button onClick={()=>go('/topics')}>Библиотека тем</button><button onClick={()=>go('/')}>Режим студента</button></>:<><button className="nav-library" onClick={()=>go('/topics')}>Библиотека тем</button><button onClick={()=>go('/#how')}>Как это работает</button><button onClick={()=>go('/my-questions')}>Мои вопросы</button><button onClick={()=>go('/mentor')}>Для наставников</button></>}</nav></header> }
function CTA({children,onClick,type='button',light=false}){return <button type={type} className={'cta'+(light?' light':'')} onClick={onClick}>{children}<ArrowRight size={20}/></button>}

function Home(){
  const [query,setQuery]=useState('');
  const normalized=query.trim().toLocaleLowerCase('ru');
  const suggested=['1.1','2.2','2.4','2.5'].map(getSection);
  const matches=normalized
    ? sections.filter(section=>`${section.number} ${section.title} ${section.summary} ${getChapter(section.chapterId).title}`.toLocaleLowerCase('ru').includes(normalized)).slice(0,5)
    : suggested;
  return <>
    <section className="hero home-hero"><div className="hero-copy">
      <p className="eyebrow">Библиотека PeerUp · 1–2 курс</p>
      <p className="course">Fundamental of Statistics</p>
      <h1>Найди тему.<br/>Разберись<br/>в статистике.</h1>
      <p className="lead">Выбери раздел по содержанию курса, прочитай объяснение и пример. Если останется непонятный шаг, задай вопрос наставнику прямо из темы.</p>
      <label htmlFor="hero-topic-search">Какую тему хочешь изучить?</label>
      <div className="home-topic-search"><MagnifyingGlass size={22}/><input id="hero-topic-search" value={query} onChange={event=>setQuery(event.target.value)} placeholder="Например: среднее, вероятность или § 2.4"/></div>
      <div className="home-topic-results" aria-label={normalized?'Найденные темы':'Темы для начала'}>
        <p>{normalized?'Результаты поиска':'Можно начать с этих тем'}</p>
        {matches.length?matches.map(section=><button key={section.number} onClick={()=>go(`/section/${section.number}`)}><span>{section.number}</span><strong>{section.title}</strong><small>{relatedLessons[section.number]?'Есть подробный урок':'Краткий ориентир'}</small><ArrowRight size={17}/></button>):<span className="home-no-results">Такая тема не найдена. Открой полное содержание.</span>}
      </div>
      <div className="hero-buttons"><CTA onClick={()=>go('/topics')}>Открыть все темы</CTA><span className="home-count">13 глав · 88 разделов</span></div>
    </div><div className="hero-visual"><img className="hero-photo" src="/assets/hero-statistics.png" alt="Учебная тетрадь со схемами по статистике"/><div className="hero-book-card"><BookOpen size={25}/><div><small>КНИГА-ОСНОВА КУРСА</small><strong>McClave & Sincich<br/>Statistics, 12th edition</strong><span>Содержание связано с разделами книги</span></div></div></div></section>
    <section className="home-library"><div className="home-library-head"><div><p className="eyebrow">Учебные материалы</p><h2>Начни с нужной главы</h2><p>В библиотеке собраны все разделы книги. Подробные уроки пока готовы для первых тем; остальные разделы содержат краткий ориентир и место для вопроса.</p></div><button className="outline-button" onClick={()=>go('/topics')}>Всё содержание <ArrowRight size={18}/></button></div><div className="home-chapters">{chapters.slice(0,3).map(chapter=><button key={chapter.id} onClick={()=>go(`/chapter/${chapter.id}`)}><span>ГЛАВА {String(chapter.id).padStart(2,'0')}</span><strong>{chapter.title}</strong><p>{chapter.summary}</p><em>{chapter.sections.length} разделов <ArrowRight size={18}/></em></button>)}</div></section>
    <section id="how" className="steps"><div><BookOpen size={30}/><h3>1. Найди тему</h3><p>Выбери главу и раздел в библиотеке курса.</p></div><div><Lightbulb size={30}/><h3>2. Изучи материал</h3><p>Прочитай объяснение, пример и проверь понимание.</p></div><div><ChatCircleText size={30}/><h3>3. Спроси наставника</h3><p>Если остался вопрос, наставник увидит связанную тему.</p></div></section>
    <section className="bottom-promo"><div><p className="eyebrow">Твой путь в статистике</p><h2>От содержания книги — к понятному решению</h2></div><CTA light onClick={()=>go('/topics')}>Перейти к темам</CTA></section>
  </>;
}

function Catalog(){
  const [query,setQuery]=useState('');
  const [openId,setOpenId]=useState(1);
  const normalized=query.trim().toLocaleLowerCase('ru');
  const matches=normalized ? sections.filter(section => {
    const chapter=getChapter(section.chapterId);
    return `${section.number} ${section.title} ${section.summary} ${chapter.title}`.toLocaleLowerCase('ru').includes(normalized);
  }) : [];
  return <main className="page catalog-page">
    <div className="catalog-book"><BookOpen size={34}/><div><p className="eyebrow">Книга-основа курса</p><strong>McClave & Sincich · Statistics, 12th edition</strong><span>Оглавление связано с разделами книги; объяснения PeerUp написаны отдельно.</span></div></div>
    <p className="course">Fundamental of Statistics</p>
    <h1>Библиотека тем</h1>
    <p className="lead">Выбери главу и раздел. Для первых тем доступны подробные уроки; для остальных пока есть краткий ориентир. Со страницы каждой темы можно задать вопрос наставнику.</p>
    <div className="catalog-stats"><span><strong>{chapters.length}</strong> глав</span><span><strong>{sections.length}</strong> разделов</span><span><strong>{lessons.length}</strong> подробных урока сейчас</span></div>
    <label className="catalog-search"><MagnifyingGlass size={23}/><span className="sr-only">Поиск темы</span><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Найти тему: медиана, вероятность, p-value…"/></label>
    <div className="catalog-layout"><aside className="catalog-side"><p className="eyebrow">Главы книги</p>{chapters.map(chapter=><button key={chapter.id} className={!normalized&&openId===chapter.id?'active':''} onClick={()=>{setQuery('');setOpenId(chapter.id);document.getElementById(`chapter-${chapter.id}`)?.scrollIntoView({behavior:'smooth',block:'start'})}}><span>{String(chapter.id).padStart(2,'0')}</span>{chapter.title}</button>)}</aside>
      <div className="catalog-main">{normalized ? <><h2>Результаты поиска <small>{matches.length}</small></h2>{matches.length ? <div className="search-results">{matches.map(section=><button key={section.number} className="section-row" onClick={()=>go(`/section/${section.number}`)}><span className="section-number">{section.number}</span><span><strong>{section.title}</strong><em>{getChapter(section.chapterId).title}</em></span><ArrowRight size={20}/></button>)}</div> : <div className="catalog-empty">Ничего не найдено. Попробуй название главы, номер раздела или другое слово.</div>}</> : <><div className="catalog-intro"><BookOpen size={29}/><div><h2>Открой главу или сразу нужный раздел</h2><p>Номера разделов соответствуют содержанию книги. Пояснения ниже написаны для PeerUp своими словами.</p></div></div>{chapters.map(chapter=><section id={`chapter-${chapter.id}`} className="chapter-card" key={chapter.id}><div className="chapter-card-head"><span className="chapter-index">{String(chapter.id).padStart(2,'0')}</span><div><small>ГЛАВА {chapter.id} · {chapter.sections.length} РАЗДЕЛОВ</small><h2>{chapter.title}</h2><p>{chapter.summary}</p></div></div><div className="chapter-card-actions"><button className="outline-button" onClick={()=>go(`/chapter/${chapter.id}`)}>Страница главы <ArrowRight size={17}/></button><button className="subtle-button" aria-expanded={openId===chapter.id} onClick={()=>setOpenId(openId===chapter.id?null:chapter.id)}>{openId===chapter.id?'Скрыть разделы':'Показать разделы'}</button></div>{openId===chapter.id&&<div className="chapter-sections">{chapter.sections.map(section=><button key={section.number} className="section-row" onClick={()=>go(`/section/${section.number}`)}><span className="section-number">{section.number}</span><span><strong>{section.title}</strong>{relatedLessons[section.number]&&<em>Стр. {section.page} · Есть подробный урок</em>}</span><ArrowRight size={19}/></button>)}</div>}</section>)}<div className="catalog-extra"><strong>Глава 14 · Непараметрическая статистика</strong><p>В оглавлении она указана как дополнительный материал на CD. В предоставленном PDF текста этой главы нет, поэтому пока не открываем её как учебный раздел.</p></div></>}</div>
    </div>
  </main>;
}

function ChapterPage({id}){
  const chapter=getChapter(id);
  if(!chapter)return <main className="page"><h1>Глава не найдена</h1><button className="back" onClick={()=>go('/topics')}>К содержанию</button></main>;
  return <main className="page chapter-page"><button className="back" onClick={()=>go('/topics')}><ArrowLeft size={18}/>Всё содержание</button><p className="eyebrow">Глава {chapter.id} · {chapter.sections.length} разделов</p><h1>{chapter.title}</h1><p className="lead">{chapter.summary}</p><div className="chapter-page-layout"><div><h2>Разделы главы</h2><div className="chapter-page-list">{chapter.sections.map(section=><button key={section.number} className="section-row" onClick={()=>go(`/section/${section.number}`)}><span className="section-number">{section.number}</span><span><strong>{section.title}</strong><em>{section.summary}</em></span><ArrowRight size={20}/></button>)}</div></div><aside className="blue-panel"><BookOpen size={31}/><h2>Начни с нужного места</h2><p>Каждый раздел содержит краткий ориентир и переход к вопросу. Подробные уроки отмечены в содержании.</p><CTA onClick={()=>go(`/section/${chapter.sections[0].number}`)}>Первый раздел</CTA></aside></div></main>;
}

function SectionPage({number,onAsk}){
  const section=getSection(number);
  if(!section)return <main className="page"><h1>Тема не найдена</h1><button className="back" onClick={()=>go('/topics')}>К содержанию</button></main>;
  const chapter=getChapter(section.chapterId);
  const lessonId=relatedLessons[number];
  const index=chapter.sections.findIndex(item=>item.number===number);
  const next=chapter.sections[index+1];
  const lesson=lessonId?getLesson(lessonId):null;
  return <main className="lesson-page section-page">
    <div className="crumb"><button onClick={()=>go('/topics')}>Библиотека тем</button><span>/</span><button onClick={()=>go(`/chapter/${chapter.id}`)}>Глава {chapter.id}</button><span>/</span>Раздел {number}</div>
    <div className="section-layout">
      <aside className="section-nav"><p className="eyebrow">Глава {chapter.id}</p><h2>{chapter.title}</h2>{chapter.sections.map(item=><button key={item.number} className={number===item.number?'selected':''} onClick={()=>go(`/section/${item.number}`)}><span>{item.number}</span>{item.title}</button>)}</aside>
      <article className="section-content">
        <p className="eyebrow">Раздел {number} · {lesson?'Материал и пример':'Краткий ориентир'}</p>
        <h1>{section.title}</h1><p className="lead">{section.summary}</p>
        {lesson ? <div className="section-reading"><p className="eyebrow">Объяснение PeerUp</p><h2>{lesson.title}</h2><p>{lesson.body}</p>{lessonId==='mean'&&<div className="reading-example"><strong>Пример: 2, 3, 3, 4, 18</strong><span>Одно большое значение поднимает среднее, а медиана остаётся равной 3.</span></div>}<button className="outline-button" onClick={()=>go(`/lesson/${lessonId}`)}>Открыть урок и проверить себя <ArrowRight size={17}/></button></div> : <div className="section-explainer"><Lightbulb size={27}/><div><strong>Что изучить в этой теме</strong><p>{section.summary} {chapter.goal}</p><p>Подробное объяснение для этого раздела появится после проверки учебных материалов.</p></div></div>}
        <div className="section-source"><span>СООТВЕТСТВИЕ КНИГЕ</span><strong>McClave & Sincich · Statistics, 12th edition · § {number}</strong><p>Страница {section.page} в книге · страница {section.page + 27} в PDF</p><p>PeerUp показывает собственное объяснение. Полный текст книги в приложении не размещён.</p></div>
        <div className="section-footer"><button className="link" onClick={()=>onAsk(number)}>Остался вопрос по теме? <ArrowRight size={18}/></button>{next&&<button className="outline-button" onClick={()=>go(`/section/${next.number}`)}>Следующий раздел: {next.number} <ArrowRight size={17}/></button>}</div>
      </article>
      <aside className="blue-panel help"><ChatCircleText size={31}/><h2>Нужна помощь?</h2><p>Наставник увидит номер и название этого раздела вместе с твоим вопросом.</p><CTA onClick={()=>onAsk(number)}>Задать вопрос</CTA></aside>
    </div>
  </main>;
}

function Lesson({id,onAsk}){const lesson=getLesson(id);const [choice,setChoice]=useState(-1);const [checked,setChecked]=useState(false);useEffect(()=>{setChoice(-1);setChecked(false)},[id]);const next=lessons.findIndex(x=>x.id===id)+1;return <main className="lesson-page"><div className="crumb"><button onClick={()=>go('/topics')}>Темы</button><span>/</span><button onClick={()=>go('/lesson/intro')}>Описательная статистика</button><span>/</span>{lesson.title}</div><div className="lesson-layout"><aside className="lesson-nav"><p className="eyebrow">Fundamental of Statistics</p><h2>Описательная статистика</h2>{lessons.map((l,i)=><button className={id===l.id?'selected':''} key={l.id} onClick={()=>go('/lesson/'+l.id)}><span>{i+1}</span>{l.title}</button>)}</aside><article className="lesson-content"><p className="eyebrow">Урок {next} из 4 · 5–8 минут</p><h1>{lesson.title}</h1><p className="lead">{lesson.lead}</p><hr/><h2>{id==='mean'?'Пример из жизни':'Главная идея'}</h2><p>{lesson.body}</p>{id==='mean'&&<div className="example"><div><small>НАБОР ДАННЫХ</small><strong>2, 3, 3, 4, 18</strong><p>Одно значение сильно отличается от остальных.</p></div><img src="/assets/lesson-outlier.png" alt="Тетрадь с графиком, на котором одно значение выбивается из ряда"/></div>}<div className="takeaway"><Lightbulb size={24}/><p><strong>Запомни:</strong> {id==='mean'?'При сильном выбросе медиана часто лучше показывает типичное значение.':lesson.lead}</p></div><div className="quiz"><h2>Проверь себя</h2><p>{lesson.quiz}</p>{lesson.choices.map((c,i)=><label key={c} className={choice===i?'picked':''}><input type="radio" checked={choice===i} onChange={()=>{setChoice(i);setChecked(false)}}/>{c}</label>)}<button disabled={choice<0} onClick={()=>setChecked(true)}>Проверить ответ</button>{checked&&<p className={choice===lesson.right?'correct':'incorrect'}>{choice===lesson.right?'Верно! Можно продолжать.':'Попробуй ещё раз после повторного чтения примера.'}</p>}</div><div className="lesson-next"><button className="link" onClick={()=>onAsk(id)}>Остался вопрос по уроку? <ArrowRight size={18}/></button>{next<lessons.length&&<CTA light onClick={()=>go('/lesson/'+lessons[next].id)}>Следующий урок</CTA>}</div></article><aside className="blue-panel help"><Lightbulb size={32}/><h2>Не понял этот шаг?</h2><p>Задай вопрос по этому уроку — наставник увидит контекст.</p><CTA onClick={()=>onAsk(id)}>Задать вопрос</CTA></aside></div></main>}

function Ask({draft,lessonId,onSend}){const [text,setText]=useState(draft);const [lesson,setLesson]=useState(lessonId);const [error,setError]=useState('');const [file,setFile]=useState('');useEffect(()=>{setText(draft);setLesson(lessonId)},[draft,lessonId]);async function submit(e){e.preventDefault();if(text.trim().length<12){setError('Опиши вопрос подробнее — хотя бы одним предложением.');return}try{await onSend(text.trim(),lesson)}catch(problem){setError(problem.message)}}return <main className="page"><button className="back" onClick={()=>go('/lesson/'+lesson)}><ArrowLeft size={18}/>Вернуться к уроку</button><div className="form-layout"><div><p className="eyebrow">Помощь по курсу</p><h1>Задай свой вопрос</h1><p className="lead">Расскажи, где именно стало непонятно. Наставник увидит связанный урок и сможет объяснить нужный шаг.</p><form onSubmit={submit} className="form"><label htmlFor="ask-lesson">К какому уроку относится вопрос?</label><select id="ask-lesson" value={lesson} onChange={e=>setLesson(e.target.value)}>{lessons.map(l=><option key={l.id} value={l.id}>{l.title}</option>)}</select><label htmlFor="ask-text">Что не получается?</label><textarea id="ask-text" rows="8" value={text} onChange={e=>setText(e.target.value)} placeholder="Опиши свои данные, формулу или шаг решения…"/><small>Чем точнее вопрос, тем понятнее будет ответ.</small>{!apiEnabled&&<label className="upload"><Paperclip size={19}/>{file||'Прикрепить изображение (необязательно)'}<input type="file" accept="image/*" onChange={e=>setFile(e.target.files?.[0]?.name||'')}/></label>}{error&&<p className="error" role="alert">{error}</p>}<CTA type="submit">Отправить вопрос</CTA></form></div><aside className="blue-panel context"><BookOpen size={30}/><p className="eyebrow">Контекст для наставника</p><h2>{getLesson(lesson).title}</h2><p>{getLesson(lesson).lead}</p><button className="link" onClick={()=>go('/lesson/'+lesson)}>Открыть тему <ArrowRight size={18}/></button></aside></div></main>}

function AskTopic({number,onSend}){
  const section=getSection(number);
  const [message,setMessage]=useState('');
  const [error,setError]=useState('');
  if(!section)return <main className="page"><h1>Тема не найдена</h1></main>;
  async function submit(event){event.preventDefault();if(message.trim().length<12){setError('Опиши вопрос подробнее — хотя бы одним предложением.');return}try{await onSend(message.trim(),null,number)}catch(problem){setError(problem.message)}}
  return <main className="page"><button className="back" onClick={()=>go(`/section/${number}`)}><ArrowLeft size={18}/>Вернуться к теме</button><div className="form-layout"><div><p className="eyebrow">Вопрос по разделу {number}</p><h1>Что осталось непонятным?</h1><p className="lead">Напиши, на каком шаге возникло затруднение. Наставник увидит название и краткий контекст этой темы.</p><form className="form" onSubmit={submit}><label htmlFor="topic-question">Твой вопрос</label><textarea id="topic-question" rows="8" value={message} onChange={event=>{setMessage(event.target.value);setError('')}} placeholder="Например: какой шаг в объяснении или решении задачи остался непонятным?"/><small>Если вопрос связан с задачей из книги, укажи её номер.</small>{error&&<p className="error" role="alert">{error}</p>}<CTA type="submit">Отправить вопрос</CTA></form></div><aside className="blue-panel context"><BookOpen size={30}/><p className="eyebrow">Наставник увидит</p><h2>{number} · {section.title}</h2><p>{section.summary}</p><button className="link" onClick={()=>go(`/section/${number}`)}>Открыть тему <ArrowRight size={18}/></button></aside></div></main>;
}

function MyQuestions({questions}){return <main className="page"><p className="eyebrow">Твои обращения</p><h1>Мои вопросы</h1><p className="lead">Возвращайся к объяснениям и продолжай изучать курс.</p><div className="rows question-rows">{questions.length?questions.map(q=><button className="question-row" key={q.id} onClick={()=>go('/question/'+q.id)}><div><small>{questionContext(q).title}</small><h2>{short(q.text)}</h2><p>{q.text}</p></div><span className={'status '+(q.answer?'done':'')}>{q.answer?'Есть ответ':'Ожидает ответа'}</span><ArrowRight size={22}/></button>):<div className="empty"><ChatCircleText size={35}/><h2>Здесь пока пусто</h2><p>Открой тему и задай вопрос наставнику, если что-то осталось непонятным.</p><CTA onClick={()=>go('/topics')}>К содержанию</CTA></div>}</div></main>}
function StudentQuestion({question}){if(!question)return <main className="page"><h1>Вопрос не найден</h1></main>;return <main className="page"><button className="back" onClick={()=>go('/my-questions')}><ArrowLeft size={18}/>Мои вопросы</button><div className="detail-layout"><article><p className="eyebrow">{questionContext(question).title}</p><h1>{short(question.text)}</h1><p className="detail-text">{question.text}</p><div className="answer"><span className={'status '+(question.answer?'done':'')}>{question.answer?'Ответ наставника':'Ожидает ответа'}</span><p>{question.answer||'Вопрос отправлен. Когда наставник ответит, объяснение появится здесь.'}</p></div></article><aside className="blue-panel"><BookOpen size={28}/><h2>Связанная тема</h2><p>{questionContext(question).title}</p><button className="link" onClick={()=>go(questionContext(question).route)}>Открыть тему <ArrowRight size={18}/></button></aside></div></main>}

function MentorQueue({questions}){const open=questions.filter(q=>!q.answer);const [id,setId]=useState(open[0]?.id);const selected=open.find(q=>q.id===id)||open[0];return <main className="page"><p className="eyebrow">Кабинет наставника</p><p className="course">Fundamental of Statistics</p><h1>Вопросы студентов</h1><p className="lead">Помогите разобраться в теме, опираясь на материал курса.</p><div className="mentor-layout"><div className="rows">{open.length?open.map(q=><button key={q.id} className={'mentor-row '+(selected?.id===q.id?'selected':'')} onClick={()=>setId(q.id)}><small>{questionContext(q).title}</small><h2>{short(q.text)}</h2><p>{q.text}</p><ArrowRight size={22}/></button>):<div className="empty"><CheckCircle size={35}/><h2>Новых вопросов нет</h2><p>Новые вопросы появятся здесь, когда студенты их отправят.</p></div>}</div>{selected&&<aside className="blue-panel mentor-preview"><span className="pill">{questionContext(selected).title}</span><h2>{short(selected.text)}</h2><hr/><p className="eyebrow">Связанная тема</p><button className="link" onClick={()=>go(questionContext(selected).route)}><BookOpen size={21}/>{questionContext(selected).title}</button><hr/><p className="eyebrow">Контекст вопроса</p><p>{questionContext(selected).lead}</p><CTA onClick={()=>go('/mentor/question/'+selected.id)}>Открыть вопрос</CTA></aside>}</div></main>}
function MentorAnswer({question,onAnswer}){const [answer,setAnswer]=useState('');const [error,setError]=useState('');if(!question)return <main className="page"><h1>Вопрос не найден</h1></main>;async function submit(e){e.preventDefault();if(answer.trim().length<25){setError('Добавь объяснение хотя бы в 25 символов.');return}try{await onAnswer(question.id,answer.trim())}catch(problem){setError(problem.message)}}return <main className="page"><button className="back" onClick={()=>go('/mentor')}><ArrowLeft size={18}/>Все вопросы</button><div className="form-layout"><div><p className="eyebrow">Вопрос по теме · {questionContext(question).title}</p><h1>{short(question.text)}</h1><div className="student-message">{question.text}</div><form className="form" onSubmit={submit}><label htmlFor="answer-text">Твоё объяснение</label><small>Объясни ход рассуждения и дай студенту следующий шаг.</small><textarea id="answer-text" rows="9" value={answer} onChange={e=>setAnswer(e.target.value)} placeholder="Например: среднее учитывает каждое значение, поэтому 18 сильно сдвигает его вверх…"/>{error&&<p role="alert" className="error">{error}</p>}<CTA type="submit">Отправить объяснение</CTA></form></div><aside className="blue-panel context"><BookOpen size={30}/><p className="eyebrow">Материал курса</p><h2>{questionContext(question).title}</h2><p>{questionContext(question).lead}</p><button className="link" onClick={()=>go(questionContext(question).route)}>Открыть тему <ArrowRight size={18}/></button></aside></div></main>}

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
  return <main className="page compact"><p className="eyebrow">Кабинет наставника</p><h1>Доступ к вопросам</h1><p className="lead">Введи код наставника, чтобы увидеть вопросы студентов.</p><form className="form mentor-gate" onSubmit={submit}><label htmlFor="mentor-key">Код наставника</label><input id="mentor-key" type="password" autoComplete="off" value={key} onChange={event=>setKey(event.target.value)} required/><p className="form-note">Код хранится только до закрытия вкладки.</p>{error&&<p className="error" role="alert">{error}</p>}<CTA type="submit">{busy?'Проверяем…':'Открыть вопросы'}</CTA></form></main>;
}

export function App(){
  const [route,setRoute]=useState(routeNow);
  const [draft,setDraft]=useState('');
  const [askLesson,setAskLesson]=useState('mean');
  const [questions,setQuestions]=useState(apiEnabled?[]:initialQuestions);
  const [mentorQuestions,setMentorQuestions]=useState(apiEnabled?[]:initialQuestions);
  const [mentorKey,setMentorKey]=useState(apiEnabled?savedMentorKey():'');
  const [apiError,setApiError]=useState('');
  useEffect(()=>{const fn=()=>setRoute(routeNow());addEventListener('hashchange',fn);return()=>removeEventListener('hashchange',fn)},[]);
  useEffect(()=>{if(route==='/#how')document.getElementById('how')?.scrollIntoView({behavior:'smooth'})},[route]);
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
  return <div><Header route={route}/>{apiError&&<p className="api-error" role="alert">{apiError}</p>}{page}<footer>PeerUp · {apiEnabled?'Локальный MVP':'Демонстрационный прототип'} <span>Fundamental of Statistics</span></footer></div>;
}
