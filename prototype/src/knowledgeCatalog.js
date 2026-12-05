export const faculties = [
  { code: 'IAF', name: 'International Accounting and Finance', path: '/knowledge/iaf' },
  { code: 'IBA', name: 'International Bank Administration', path: '/knowledge/iba' },
];

// The API and the static catalog use the same ID for the McClave & Sincich textbook.
const sharedTextbooks = new Map([
  ['statistics', ['IAF', 'IBA']],
]);

export const booksForFaculty = (books, faculty) =>
  books.filter(book => book.faculty === faculty.code || sharedTextbooks.get(book.id)?.includes(faculty.code));

export const subjects = [
  {
    id: 'statistics',
    title: 'Статистика',
    course: 'Fundamental of Statistics',
    availability: 'Базовый курс',
    description: 'Данные, вероятность и статистические выводы.',
    bookSubjects: ['статистика', 'statistics', 'fundamental of statistics'],
  },
  {
    id: 'introduction-probability-statistics',
    title: 'Теория вероятностей и статистика',
    course: 'Introduction to Probability and Statistics',
    availability: 'IBA',
    bookSubjects: ['теория вероятностей и статистика'],
  },
  {
    id: 'ethics-business-law',
    title: 'Этика и бизнес-право',
    course: 'Fundamentals of Ethics, Corporate Governance and Business Law',
    availability: 'IAF · бакалавриат и магистратура, 1–4 курсы · также для IBA',
    bookSubjects: ['этика, корпоративное управление и бизнес-право'],
  },
  {
    id: 'management-accounting',
    title: 'Управленческий учёт',
    course: 'Fundamentals of Management Accounting',
    availability: 'IAF · бакалавриат и магистратура, 1–4 курсы · также для IBA',
    bookSubjects: ['управленческий учёт'],
  },
  {
    id: 'financial-accounting',
    title: 'Финансовый учёт',
    course: 'Fundamentals of Financial Accounting',
    availability: 'IAF · бакалавриат и магистратура, 1–4 курсы · также для IBA',
    bookSubjects: ['финансовый учёт'],
  },
  {
    id: 'financial-reporting',
    title: 'Финансовая отчётность',
    course: 'Financial Reporting',
    availability: 'IAF · бакалавриат и магистратура, 1–4 курсы · также для IBA',
    bookSubjects: ['финансовая отчётность'],
  },
];

export const subjectById = id => subjects.find(subject => subject.id === id);

export const subjectForBook = book => {
  if (book.subjectId) return subjectById(book.subjectId) || subjects[0];
  const value = (book.subject || '').trim().toLocaleLowerCase('ru');
  return subjects.find(subject => subject.title.toLocaleLowerCase('ru') === value || subject.bookSubjects.includes(value)) || subjects[0];
};

export const booksForSubject = (books, subject) => books.filter(book => subjectForBook(book).id === subject.id);
