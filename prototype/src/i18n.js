const languageKey = 'peerup.language';
const available = new Set(['ru', 'uz', 'en']);

function initialLanguage() {
  try {
    const saved = globalThis.localStorage?.getItem(languageKey);
    if (available.has(saved)) return saved;
  } catch { /* Keep Russian when storage is unavailable. */ }
  return 'ru';
}

const language = initialLanguage();
if (typeof document !== 'undefined') document.documentElement.lang = language;

export const getLanguage = () => language;
export function setLanguage(next) {
  if (!available.has(next) || next === language) return;
  try { globalThis.localStorage?.setItem(languageKey, next); } catch { return; }
  globalThis.location?.reload();
}

const normalize = text => text.replace(/\s+/g, ' ').trim();
const escapeRegex = text => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
let translations = {};
let patterns = [];

export async function loadTranslations() {
  const { dictionary } = await import('./dictionary.js');
  translations = dictionary;
  patterns = Object.entries(dictionary)
    .filter(([key]) => /\{\d+\}/.test(key))
    .map(([key, values]) => ({
      regex: new RegExp('^' + key.split(/\{\d+\}/).map(escapeRegex).join('(.+?)') + '$'),
      target: values[language],
    }));
}

export function t(value) {
  if (language === 'ru' || typeof value !== 'string' || !/[А-Яа-яЁё]/.test(value)) return value;
  const key = normalize(value);
  let translated = translations[key]?.[language];
  if (!translated) {
    for (const pattern of patterns) {
      if (!pattern.target) continue;
      const match = key.match(pattern.regex);
      if (match) {
        translated = pattern.target.replace(/\{(\d+)\}/g, (_, index) => match[Number(index) + 1] ?? '');
        break;
      }
    }
  }
  if (!translated) return value;
  return (value.match(/^\s*/)?.[0] || '') + translated + (value.match(/\s*$/)?.[0] || '');
}

function translateChildren(value) {
  if (typeof value === 'string') return t(value);
  if (Array.isArray(value)) {
    let changed = false;
    const translated = value.map(child => {
      const next = translateChildren(child);
      if (next !== child) changed = true;
      return next;
    });
    return changed ? translated : value;
  }
  return value;
}

export function translateProps(props) {
  if (language === 'ru' || !props) return props;
  let result = props;
  const set = (name, translated) => {
    if (translated !== props[name]) {
      if (result === props) result = { ...props };
      result[name] = translated;
    }
  };
  if ('children' in props) set('children', translateChildren(props.children));
  for (const name of ['placeholder', 'title', 'alt', 'aria-label', 'aria-description']) {
    if (typeof props[name] === 'string') set(name, t(props[name]));
  }
  return result;
}
