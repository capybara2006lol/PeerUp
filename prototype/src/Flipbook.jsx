import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight } from '@phosphor-icons/react';
import { t } from './i18n';
import { captureLeaves, curlPages } from './pageCurl';
import './flipbook.css';

export function spreadStart(page, wide) {
  return wide && page > 1 ? page - page % 2 : page;
}

async function renderLeaf(pdf, number, width, height, zoom, title, pending) {
  const page = await pdf.getPage(number);
  if (pending.cancelled) return;
  const base = page.getViewport({ scale: 1 });
  const scale = Math.min(width / base.width, height / base.height) * zoom;
  const viewport = page.getViewport({ scale });
  const ratio = Math.min(window.devicePixelRatio || 1, 2, 4096 / Math.max(viewport.width, viewport.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(viewport.width * ratio);
  canvas.height = Math.ceil(viewport.height * ratio);
  canvas.style.width = viewport.width + 'px';
  canvas.style.height = viewport.height + 'px';
  canvas.setAttribute('aria-label', t(`Страница ${number} книги ${title}`));
  const task = page.render({
    canvasContext: canvas.getContext('2d'), viewport,
    transform: [ratio, 0, 0, ratio, 0, 0],
  });
  pending.tasks.push(task);
  await task.promise;
  return canvas;
}

export default function Flipbook({ pdf, first, wide, zoom, title, previous, next, canNext, onReady, onError }) {
  const stage = useRef(null);
  const sheet = useRef(null);
  const shown = useRef(0);
  const gesture = useRef(null);
  const [size, setSize] = useState(null);
  const [busy, setBusy] = useState(true);
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setSize({
      width: entry.contentRect.width, height: entry.contentRect.height,
    }));
    observer.observe(stage.current);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    if (!size?.width || !size.height) return;
    const pending = { cancelled: false, tasks: [] };
    let stopCurl;
    const numbers = wide && first > 1 && first < pdf.numPages ? [first, first + 1] : [first];
    const width = (size.width - (wide ? 88 : 20)) / (wide ? 2 : 1);
    setBusy(true);
    Promise.all(numbers.map(n => renderLeaf(pdf, n, width, Math.max(80, size.height - 24), zoom, title, pending)))
      .then(pages => {
        if (pending.cancelled) return;
        const holder = sheet.current;
        const old = captureLeaves(holder);
        holder.replaceChildren(...pages);
        holder.classList.toggle('paired', pages.length === 2);
        if (shown.current && shown.current !== first) {
          stopCurl = curlPages(stage.current, holder, old, captureLeaves(holder), first > shown.current, wide);
        }
        shown.current = first;
        stage.current.scrollTo(0, 0);
        setBusy(false);
        onReady('reader_ready');
      }).catch(() => { if (!pending.cancelled) onError(); });
    return () => { pending.cancelled = true; stopCurl?.(); pending.tasks.forEach(task => task.cancel()); };
  }, [pdf, first, wide, zoom, title, size]);
  return <div className="flip-area">
    <div ref={stage} className="flip-stage book-pdf-scroll"
      onPointerDown={e => {
        gesture.current = null;
        if (zoom > 1 || !e.isPrimary || e.button !== 0 || !sheet.current.contains(e.target)) return;
        gesture.current = { x: e.clientX, y: e.clientY };
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerCancel={() => { gesture.current = null; }}
      onPointerUp={e => {
        const start = gesture.current;
        gesture.current = null;
        if (!start) return;
        const dx = e.clientX - start.x, dy = e.clientY - start.y;
        if (Math.abs(dy) > Math.max(12, Math.abs(dx))) return;
        if (Math.abs(dx) > 36) { dx < 0 ? next() : previous(); return; }
        if (Math.abs(dx) > 8) return;
        const rect = sheet.current.getBoundingClientRect();
        start.x < rect.left + rect.width / 2 ? previous() : next();
      }} style={{ touchAction: zoom > 1 ? 'auto' : 'pan-y pinch-zoom' }}>
      <div ref={sheet} className="flip-sheet" />
    </div>
    {busy && <span className="flip-loading" role="status">Загружаем страницу…</span>}
    <button className="flip-edge prev" disabled={first === 1} aria-label="Листать назад" onClick={previous}><ArrowLeft/></button>
    <button className="flip-edge next" disabled={!canNext} aria-label="Листать вперёд" onClick={next}><ArrowRight/></button>
  </div>;
}
