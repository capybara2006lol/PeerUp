import { chapters } from './bookCatalog.js';
import { faculties, subjects } from './knowledgeCatalog.js';
import { curatedBooks } from './curatedBooks.js';

export const publicPages = [
  ['/', 'Статистика для студентов', 'Найдите тему, откройте учебник Statistics на нужной странице и задайте вопрос наставнику.'],
  ['/help', 'Помощь и данные аккаунта', 'Вопросы, условия записи на урок, сведения об аккаунте и контакт поддержки PeerUp.'],
  ['/knowledge', 'База знаний', 'Учебные материалы факультетов IAF и IBA.'],
  ...faculties.map(faculty => [faculty.path, faculty.code + ' · ' + faculty.name, faculty.name]),
  ...subjects.flatMap(subject => [
    [`/subjects/${subject.id}`, subject.title, `${subject.course}. ${subject.availability}.`],
    [`/subjects/${subject.id}/books`, `Книги: ${subject.title}`, `Учебные материалы по предмету ${subject.title}.`],
  ]),
  ['/books', 'Библиотека PeerUp', 'Опубликованные книги и их описания.'],
  ['/book/statistics', 'Statistics · McClave и Sincich', 'Учебник Statistics, 12-е издание. Чтение и переходы к страницам тем.'],
  ...curatedBooks.map(book => [`/book/${book.id}`, book.title, book.description]),
  ['/topics', 'Темы по статистике', 'Содержание курса по главам, номера страниц учебника и поиск тем.'],
  ...chapters.map(c => ['/chapter/'+c.id, 'Глава '+c.id+'. '+c.title, c.summary]),
  ...chapters.flatMap(c => c.sections.map(s => ['/section/'+s.number, s.number+' · '+s.title, s.summary])),
];
