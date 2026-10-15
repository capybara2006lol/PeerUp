export const subjects = [
  {
    id: 'statistics',
    title: 'Статистика',
    course: 'Fundamental of Statistics',
    description: 'Данные, вероятность и статистические выводы.',
    bookSubjects: ['статистика', 'statistics', 'fundamental of statistics'],
  },
];

export const subjectById = id => subjects.find(subject => subject.id === id);

export const subjectForBook = book => {
  const value = (book.subject || '').trim().toLocaleLowerCase('ru');
  return subjects.find(subject => subject.title.toLocaleLowerCase('ru') === value || subject.bookSubjects.includes(value)) || subjects[0];
};

export const booksForSubject = (books, subject) => books.filter(book => subjectForBook(book).id === subject.id);
