import { ArrowLeft, ArrowRight, BookOpen, Chalkboard, ChartBar, PlayCircle } from '@phosphor-icons/react';
import { booksForSubject, subjects } from './knowledgeCatalog';

const categories = [
  { id: 'books', title: 'Книги', icon: BookOpen },
  { id: 'presentations', title: 'Презентации', icon: Chalkboard },
  { id: 'videos', title: 'Видео', icon: PlayCircle },
];
const bookCountLabel = count => `${count} ${count % 10 === 1 && count % 100 !== 11 ? 'книга' : count % 10 >= 2 && count % 10 <= 4 && (count % 100 < 12 || count % 100 > 14) ? 'книги' : 'книг'}`;

export function KnowledgePage({ onNavigate, uploadedBooks = [] }) {
  return <main className="knowledge-page">
    <div className="knowledge-heading"><p className="eyebrow">БАЗА ЗНАНИЙ</p><h1>Предметы</h1></div>
    <div className="knowledge-content"><div className="knowledge-subjects">
      {subjects.map(subject => <button className="knowledge-subject-card" type="button" key={subject.id} onClick={() => onNavigate(`/subjects/${subject.id}`)}>
        <span className="knowledge-subject-icon"><ChartBar size={32} weight="regular"/></span>
        <span className="knowledge-subject-copy"><small>ПРЕДМЕТ</small><strong>{subject.title}</strong><span>{subject.course}</span><em>{bookCountLabel((subject.id === 'statistics' ? 1 : 0) + booksForSubject(uploadedBooks, subject).length)}</em></span>
        <ArrowRight className="knowledge-card-arrow" size={22}/>
      </button>)}
    </div></div>
  </main>;
}

export function SubjectPage({ subject, onNavigate, uploadedBooks = [] }) {
  const bookCount = subject.id === 'statistics' ? 1 + booksForSubject(uploadedBooks, subject).length : booksForSubject(uploadedBooks, subject).length;
  return <main className="knowledge-page">
    <div className="knowledge-heading">
      <button className="back" type="button" onClick={() => onNavigate('/knowledge')}><ArrowLeft size={18}/>Все предметы</button>
      <p className="eyebrow">ПРЕДМЕТ</p><h1>{subject.title}</h1><p>{subject.course}</p>
    </div>
    <div className="knowledge-content">
      <h2 className="knowledge-section-title">Материалы</h2>
      <div className="knowledge-material-grid">{categories.map(category => {
        const Icon = category.icon;
        const count = category.id === 'books' ? bookCount : 0;
        return <button className="knowledge-material-card" type="button" key={category.id} onClick={() => onNavigate(`/subjects/${subject.id}/${category.id}`)}>
          <span className="knowledge-material-icon"><Icon size={30} weight="regular"/></span>
          <strong>{category.title}</strong><span>{count ? bookCountLabel(count) : 'Пока нет материалов'}</span>
          <ArrowRight size={20} className="knowledge-material-arrow"/>
        </button>;
      })}</div>
    </div>
  </main>;
}

export function EmptyMaterialsPage({ subject, category, onNavigate }) {
  const item = categories.find(entry => entry.id === category);
  const Icon = item.icon;
  return <main className="knowledge-page">
    <div className="knowledge-heading">
      <button className="back" type="button" onClick={() => onNavigate(`/subjects/${subject.id}`)}><ArrowLeft size={18}/>{subject.title}</button>
      <p className="eyebrow">{subject.title.toLocaleUpperCase('ru')}</p><h1>{item.title}</h1>
    </div>
    <div className="knowledge-content"><div className="knowledge-empty">
      <Icon size={38} weight="regular"/>
      <h2>Материалов пока нет</h2>
      <p>Новые материалы появятся здесь.</p>
      <button className="outline-button" type="button" onClick={() => onNavigate(`/subjects/${subject.id}`)}>К предмету <ArrowRight size={18}/></button>
    </div></div>
  </main>;
}

export const isMaterialCategory = value => categories.some(category => category.id === value);
