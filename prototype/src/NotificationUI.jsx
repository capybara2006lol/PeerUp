import { Bell, Check, CheckCircle, X } from '@phosphor-icons/react';
import './notification.css';
import { getLanguage, t } from './i18n.js';
import { localizedNotification } from './notificationText.js';

const when = value => new Date(value).toLocaleString({ru:'ru-RU',uz:'uz-UZ',en:'en-US'}[getLanguage()], {
  day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit',
});

export function NotificationToast({ message, onClose }) {
  if (!message) return null;
  return <div className="notification-toast" role="status">
    <CheckCircle size={22} weight="fill" aria-hidden="true"/>
    <span>{message.text}</span>
    <button type="button" onClick={onClose} aria-label="Закрыть уведомление"><X size={18}/></button>
  </div>;
}

export function NotificationsPage({ feed, loading, error, onOpen, onReadAll }) {
  return <main className="page notifications-page">
    <div className="notifications-heading">
      <div><p className="eyebrow">СООБЩЕНИЯ</p><h1>Уведомления</h1></div>
      {feed.unreadCount > 0 && <button type="button" className="outline-button" onClick={onReadAll}>
        <Check size={18}/> Прочитать все
      </button>}
    </div>
    {error && <p className="error" role="alert">{error}</p>}
    {loading && <p className="feature-muted">Загружаем уведомления…</p>}
    {!loading && !error && feed.items.length === 0 && <div className="notifications-empty">
      <Bell size={31}/><strong>Уведомлений пока нет</strong><span>Новые заявки и ответы появятся здесь.</span>
    </div>}
    <div className="notifications-list">
      {feed.items.map(item => {
        const copy = localizedNotification(item, getLanguage());
        return <button type="button" key={item.id}
        className={'notification-row' + (item.readAt ? '' : ' is-unread')}
        onClick={() => onOpen(item)}>
        <span className="notification-row-dot" aria-hidden="true"/>
        <span className="notification-row-copy"><strong>{t(copy.title)}</strong><span>{t(copy.body)}</span></span>
        <time dateTime={item.createdAt}>{when(item.createdAt)}</time>
      </button>; })}
    </div>
  </main>;
}
