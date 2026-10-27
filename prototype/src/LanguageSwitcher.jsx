import { getLanguage, setLanguage } from './i18n.js';

export function LanguageSwitcher() {
  return <select className="language-switcher" aria-label="Язык интерфейса" value={getLanguage()}
    onChange={event => setLanguage(event.target.value)}>
    <option value="ru">RU</option>
    <option value="uz">UZ</option>
    <option value="en">EN</option>
  </select>;
}
