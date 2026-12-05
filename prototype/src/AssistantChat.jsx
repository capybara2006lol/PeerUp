import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ArrowRight, ChatCircleDots, PaperPlaneTilt, Plus, X } from '@phosphor-icons/react';
import { sendAssistantMessage } from './api.js';
import { getLanguage } from './i18n.js';

const labels = {
  ru: { button: 'AI-помощник', title: 'Помощник PeerUp', intro: 'Спроси о теме, формуле или о том, как пользоваться PeerUp.', placeholder: 'Напиши вопрос…', send: 'Отправить', close: 'Закрыть чат', fresh: 'Новый диалог', loading: 'Готовлю ответ…', sources: 'Материалы PeerUp', goal: 'Создать цель', ask: 'Задать вопрос наставнику', book: 'Записаться на Zoom-урок', error: 'Не удалось получить ответ. Попробуй ещё раз.', limit: 'Сообщение должно содержать не более 2000 символов.' },
  uz: { button: 'AI-yordamchi', title: 'PeerUp yordamchisi', intro: 'Mavzu, formula yoki PeerUp imkoniyatlari haqida so‘rang.', placeholder: 'Savolingizni yozing…', send: 'Yuborish', close: 'Chatni yopish', fresh: 'Yangi suhbat', loading: 'Javob tayyorlanmoqda…', sources: 'PeerUp materiallari', goal: 'Maqsad yaratish', ask: 'Mentorga savol berish', book: 'Zoom darsiga yozilish', error: 'Javob olinmadi. Qayta urinib ko‘ring.', limit: 'Xabar 2000 belgidan oshmasligi kerak.' },
  en: { button: 'AI assistant', title: 'PeerUp assistant', intro: 'Ask about a topic, formula, or how to use PeerUp.', placeholder: 'Type your question…', send: 'Send', close: 'Close chat', fresh: 'New conversation', loading: 'Preparing an answer…', sources: 'PeerUp materials', goal: 'Create a goal', ask: 'Ask a mentor', book: 'Book a Zoom lesson', error: 'Could not get a reply. Please try again.', limit: 'Message must be at most 2000 characters.' },
};

function restore(key) {
  try {
    const stored = JSON.parse(sessionStorage.getItem(key) || '[]');
    return Array.isArray(stored) ? stored.filter(item =>
      item && ['user', 'assistant'].includes(item.role) && typeof item.text === 'string' && item.text.length <= 12000
    ).slice(-20) : [];
  } catch { return []; }
}

// A message animates at insertion, never when reopening a saved conversation.
function enterMessage(node) {
  if (!node?.closest('dialog[open]:not([data-closing])') ||
      matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const animation = node.animate([{opacity: .35, transform: 'translateY(4px)'}, {opacity: 1, transform: 'none'}],
    {duration: 180, easing: 'ease-out'});
  return () => animation.cancel();
}

export function AssistantChat({ route, user, onNavigate }) {
  const lang = getLanguage();
  const copy = labels[lang];
  const identity = user?.id || 'guest';
  const storageKey = `peerup:assistant:${identity}`;
  const [phase, setPhase] = useState('closed');
  const open = phase === 'open';
  const newMessages = useRef(new WeakSet());
  const [messages, setMessages] = useState(() => restore(storageKey));
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [readerSection, setReaderSection] = useState(null);
  const dialog = useRef(null);
  const field = useRef(null);
  const log = useRef(null);

  useEffect(() => {
    try { sessionStorage.setItem(storageKey, JSON.stringify(messages.slice(-20))); } catch { /* Optional history. */ }
  }, [messages, storageKey]);
  useEffect(() => {
    const update = event => setReaderSection(event.detail?.sectionNumber || null);
    window.addEventListener('peerup:reader-context', update);
    return () => window.removeEventListener('peerup:reader-context', update);
  }, []);
  useLayoutEffect(() => {
    const panel = dialog.current;
    if (phase === 'open') {
      if (!panel.open) panel.showModal();
      field.current.focus({preventScroll: true});
    } else if (phase === 'closing') {
      let active = true;
      const transitions = panel.getAnimations().map(animation => animation.finished);
      Promise.allSettled(transitions).then(() => { if (active) panel.close(); });
      return () => { active = false; };
    }
  }, [phase]);
  useLayoutEffect(() => { if (open) log.current.scrollTop = log.current.scrollHeight; }, [messages, busy, open]);

  function close() { setPhase('closing'); }
  function append(item) {
    newMessages.current.add(item);
    setMessages(items => [...items, item]);
  }
  function fresh() { setMessages([]); setError(''); setDraft(''); field.current?.focus(); }
  function navigate(path) { close(); onNavigate(path); }

  async function submit(event) {
    event.preventDefault();
    const text = draft.trim();
    if (!text || busy) return;
    if (text.length > 2000) { setError(copy.limit); return; }
    const previous = messages;
    append({ role: 'user', text });
    setDraft(''); setError(''); setBusy(true);
    try {
      const history = previous.slice(-10).map(item => ({ role: item.role, content: item.text.slice(0, 3000) }));
      const result = await sendAssistantMessage({ message: text, language: lang, path: route,
        sectionNumber: readerSection, history });
      append({ role: 'assistant', text: result.answer,
        sources: Array.isArray(result.sources) ? result.sources : [] });
    } catch (problem) {
      setMessages(previous);
      setDraft(text);
      setError(problem.name === 'TimeoutError' ? copy.error : (lang === 'ru' ? problem.message : copy.error));
    } finally { setBusy(false); }
  }

  return <>
    <button type="button" className="assistant-launcher" onClick={() => setPhase('open')}
      aria-label={copy.button} aria-haspopup="dialog" aria-expanded={open}><ChatCircleDots size={25} weight="fill"/><span>{copy.button}</span></button>
    <dialog ref={dialog} className="assistant-dialog" aria-labelledby="assistant-title" data-closing={phase === 'closing' || undefined}
      onCancel={event => { event.preventDefault(); close(); }} onClose={() => setPhase('closed')}>
      <div className="assistant-header"><div><h2 id="assistant-title">{copy.title}</h2><p>{copy.intro}</p></div>
        <div className="assistant-header-actions"><button type="button" onClick={fresh} disabled={busy} aria-label={copy.fresh} title={copy.fresh}><Plus size={20}/></button>
          <button type="button" onClick={close} aria-label={copy.close}><X size={20}/></button></div></div>
      <div ref={log} className="assistant-messages" role="log" aria-live="polite" aria-relevant="additions text">
        {messages.map((item, index) => <div key={index} ref={newMessages.current.has(item) ? enterMessage : null} className={`assistant-message assistant-${item.role}`}>
          <p>{item.text}</p>
          {item.role === 'assistant' && item.sources?.length > 0 && <div className="assistant-sources"><strong>{copy.sources}</strong>
            {item.sources.map(source => <button key={source.path} type="button" onClick={() => navigate(source.path)}>
              <span>{source.title}<small>{source.detail}</small></span><ArrowRight size={17}/></button>)}</div>}
        </div>)}
        {busy && <p className="assistant-loading" role="status">{copy.loading}</p>}
      </div>
      <div className="assistant-shortcuts">
        <button type="button" onClick={() => navigate('/goals/new')}>{copy.goal}</button>
        <button type="button" onClick={() => navigate('/ask')}>{copy.ask}</button>
        <button type="button" onClick={() => navigate('/book-lesson')}>{copy.book}</button>
      </div>
      {error && <p className="assistant-error" role="alert">{error}</p>}
      <form className="assistant-form" onSubmit={submit}><label className="visually-hidden" htmlFor="assistant-input">{copy.placeholder}</label>
        <textarea id="assistant-input" ref={field} value={draft} onChange={event => setDraft(event.target.value)}
          onKeyDown={event => { if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); event.currentTarget.form.requestSubmit(); } }}
          maxLength={2000} rows={2} placeholder={copy.placeholder} readOnly={busy}/>
        <button type="submit" disabled={busy || !draft.trim()} aria-label={copy.send}><PaperPlaneTilt size={20} weight="fill"/></button></form>
    </dialog>
  </>;
}
