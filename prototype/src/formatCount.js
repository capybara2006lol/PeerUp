import { getLanguage } from './i18n.js';

const labels = {
  book: { ru: ['книга', 'книги', 'книг'], en: ['book', 'books'], uz: 'kitob' },
  chapter: { ru: ['глава', 'главы', 'глав'], en: ['chapter', 'chapters'], uz: 'bob' },
  topic: { ru: ['тема', 'темы', 'тем'], en: ['topic', 'topics'], uz: 'mavzu' },
};

export function formatCount(count, kind) {
  const language = getLanguage();
  const item = labels[kind];
  if (language === 'en') return `${count} ${count === 1 ? item.en[0] : item.en[1]}`;
  if (language === 'uz') return `${count} ${item.uz}`;
  const last = count % 10;
  const lastTwo = count % 100;
  const form = last === 1 && lastTwo !== 11 ? 0
    : last >= 2 && last <= 4 && (lastTwo < 12 || lastTwo > 14) ? 1 : 2;
  return `${count} ${item.ru[form]}`;
}

export function formatProgress(completed, total) {
  const language = getLanguage();
  if (language === 'en') return `${completed} of ${formatCount(total, 'topic')}`;
  if (language === 'uz') return `${formatCount(total, 'topic')}dan ${completed} tasi`;
  return `${completed} из ${formatCount(total, 'topic')}`;
}
