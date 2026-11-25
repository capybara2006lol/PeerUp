import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, BookBookmark, CaretDown } from '@phosphor-icons/react';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { addBookmark, loadBookmarks, removeBookmark, savedToken, uploadedBookPdfUrl } from './api';
import { LanguageSwitcher } from './LanguageSwitcher';
import { track } from './analytics.js';

// The PDF includes 27 front-matter pages before the book's printed page 1.
const pdfPageFor = section => section?.page ? Number(section.page) + 27 : 1;

function ReaderError({message,onRetry,pdfUrl,page}){
  return <div className="book-reader-state">
    <p role="alert">{message}</p>
    <button type="button" className="outline-button" onClick={onRetry}>Попробовать снова</button>
    <a href={pdfUrl.split('#')[0]+'#page='+page} target="_blank" rel="noopener noreferrer">Открыть PDF в новой вкладке</a>
  </div>;
}

function PdfPage({document,page,zoom,title='Statistics',pdfUrl,onRetry,report}){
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
    }).then(()=>{if(!cancelled){setRendering(false);report('reader_ready')}}).catch(problem=>{if(!cancelled&&problem.name!=='RenderingCancelledException'){report('reader_error');setError('Не удалось показать страницу.');setRendering(false)}});
    return ()=>{cancelled=true;renderTask?.cancel()};
  },[document,page,zoom,containerWidth]);
  return <div className="book-pdf-scroll" ref={scrollRef}>{error?<ReaderError message={error} onRetry={onRetry} pdfUrl={pdfUrl} page={page}/>:<>{rendering&&<span role="status" className="book-pdf-loading">Загружаем страницу…</span>}<canvas key={`${page}-${zoom}-${containerWidth}`} ref={canvasRef} aria-label={`Страница ${page} книги ${title}`}/></>}</div>;
}

export default function BookReader({initialNumber=null,book=null,catalog}){
  const {chapters,sections,getSection}=catalog;
  const pdfUrl=uploadedBookPdfUrl(book?.id||'statistics');
  const initialSection=initialNumber?getSection(initialNumber):null;
  const [page,setPage]=useState(pdfPageFor(initialSection));
  const [zoom,setZoom]=useState(1);
  const [pdfDoc,setPdfDoc]=useState(null);
  const [pdfError,setPdfError]=useState(false);
  const [attempt,setAttempt]=useState(0);
  const readerEvents=useRef(new Set());
  function report(name){
    if(readerEvents.current.has(name))return;
    readerEvents.current.add(name);
    track(name);
  }
  function retry(){
    readerEvents.current.clear();
    setPdfDoc(null);
    setPdfError(false);
    setAttempt(previous=>previous+1);
  }
  const bookId=book?.id||'statistics';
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
    report('reader_open');
    import('pdfjs-dist').then(pdfjs=>{
      if(cancelled)return null;
      pdfjs.GlobalWorkerOptions.workerSrc=pdfWorkerUrl;
      loadingTask=pdfjs.getDocument({
        url:pdfUrl,disableStream:true,
        disableAutoFetch:true,rangeChunkSize:65536,
      });
      return loadingTask.promise;
    }).then(document=>{if(document&&!cancelled)setPdfDoc(document);else document?.destroy()}).catch(()=>{if(!cancelled){report('reader_error');setPdfError(true)}});
    return ()=>{cancelled=true;loadingTask?.destroy()};
  },[pdfUrl,attempt]);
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
  const topicSelectors=()=><>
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
  </>;
  return <main className="pdf-viewer-page" aria-label={`PDF книги ${book?.title||'Statistics'}`}>
    <div className="pdf-viewer-bar">
      <a className="pdf-viewer-back" href={book?`/book/${book.id}`:'/book/statistics'}><ArrowLeft size={18}/>О книге</a>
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
    {!book&&!pdfError&&<>
      <nav className="pdf-topic-nav" aria-label="Навигация по темам книги"><strong>Перейти к теме</strong>{topicSelectors()}</nav>
      <details className="pdf-topic-nav-mobile"><summary><span>Перейти к теме{currentSection&&<small> · § {currentSection.number}</small>}</span><CaretDown size={18}/></summary><div>{topicSelectors()}</div></details>
    </>}
    {pdfError
      ? <ReaderError message="Не удалось открыть книгу." onRetry={retry} pdfUrl={pdfUrl} page={page}/>
      : pdfDoc
        ? <PdfPage report={report} document={pdfDoc} page={page} zoom={zoom} pdfUrl={pdfUrl} onRetry={retry} title={book?.title||'Statistics'}/>
        : <div className="book-reader-state" role="status">Открываем PDF…</div>}
  </main>;
}
