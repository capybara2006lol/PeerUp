import { useEffect, useState } from 'react';
import { requestRecovery, resetPassword } from './api';

const isLearningAction = path => typeof path === 'string' &&
  /^\/(?:ask|ask-topic\/\d+\.\d+|book-lesson(?:\/[A-Za-z0-9_-]+(?:\/\d+\.\d+)?)?\/?)$/.test(path);

export function RecoveryPage({reset}) {
  const [token]=useState(()=>new URLSearchParams(location.hash.slice(1)).get('token') || '');
  const [done,setDone]=useState(false);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  useEffect(()=>{ if(reset && token) history.replaceState(null,'',location.pathname); },[reset,token]);
  async function submit(event) {
    event.preventDefault();
    const value=new FormData(event.currentTarget).get('value');
    setBusy(true);setError('');
    try {
      if(reset){
        await resetPassword(token,value);
        try {
          const pending=JSON.parse(localStorage.getItem('peerup:recovery-action') || 'null');
          if(pending?.until>Date.now() && isLearningAction(pending.path))sessionStorage.setItem('peerup:return',pending.path);
          localStorage.removeItem('peerup:recovery-action');
        } catch { /* The new password is valid even without browser storage. */ }
      } else {
        await requestRecovery(value);
        try {
          const path=sessionStorage.getItem('peerup:return');
          if(isLearningAction(path))localStorage.setItem('peerup:recovery-action',JSON.stringify({path,until:Date.now()+1800000}));
          else localStorage.removeItem('peerup:recovery-action');
        } catch { /* Mail delivery works without cross-tab navigation. */ }
      }
      setDone(true);
    } catch(problem) {setError(problem.message);}
    finally {setBusy(false);}
  }
  const valid=!reset || /^[A-Za-z0-9_-]{43}$/.test(token);
  return <main className="auth-page"><div className="auth-card"><h1>Восстановление пароля</h1>
    {!valid ? <a href="/forgot-password">Запросить новую ссылку</a> : done
      ? <p role="status">{reset?'Пароль изменён. Войдите с новым паролем.':'Если аккаунт с таким email существует, вы получите ссылку на 30 минут.'}</p>
      : <form onSubmit={submit}><label htmlFor="recover-value">{reset?'Новый пароль':'Email'}</label>
        <input id="recover-value" name="value" type={reset?'password':'email'} autoComplete={reset?'new-password':'email'} minLength={reset?12:undefined} aria-describedby={reset?'recover-rule':undefined} required/>
        {reset && <small id="recover-rule">Пароль — не менее 12 символов.</small>}
        {error && <p role="alert">{error}</p>}
        <button className="cta" disabled={busy}>{reset?'Сохранить пароль':'Получить ссылку'}</button></form>}
    <a href="/login" className="auth-switch">Войти</a>
  </div></main>;
}
