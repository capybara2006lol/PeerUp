import { ArrowLeft, ArrowRight, BookOpen, Chalkboard, ChartBar, PlayCircle } from '@phosphor-icons/react';
import { booksForSubject, subjects } from './knowledgeCatalog';
import { formatCount } from './formatCount';

const categories = [
  { id: 'books', title: 'Книги', icon: BookOpen },
  { id: 'presentations', title: 'Презентации', icon: Chalkboard },
  { id: 'videos', title: 'Видео', icon: PlayCircle },
];

export function KnowledgePage({ onNavigate, uploadedBooks = [] }) {
  return <main className="knowledge-page">
    <div className="knowledge-heading"><p className="eyebrow">БАЗА ЗНАНИЙ</p><h1>Предметы</h1></div>
    <div className="knowledge-content"><div className="knowledge-subjects">
      {subjects.map(subject => <a className="knowledge-subject-card" key={subject.id} href={`/subjects/${subject.id}`}>
        <span className="knowledge-subject-icon"><ChartBar size={32} weight="regular"/></span>
        <span className="knowledge-subject-copy"><small>ПРЕДМЕТ</small><strong>{subject.title}</strong><span>{subject.course}</span><em>{formatCount(booksForSubject(uploadedBooks, subject).length, 'book')}</em></span>
        <ArrowRight className="knowledge-card-arrow" size={22}/>
      </a>)}
    </div></div>
  </main>;
}

export function SubjectPage({ subject, onNavigate, uploadedBooks = [] }) {
  const bookCount = booksForSubject(uploadedBooks, subject).length;
  return <main className="knowledge-page">
    <div className="knowledge-heading">
      <a className="back" href={'/knowledge'}><ArrowLeft size={18}/>Все предметы</a>
      <p className="eyebrow">ПРЕДМЕТ</p><h1>{subject.title}</h1><p>{subject.course}</p>
    </div>
    <div className="knowledge-content">
      <h2 className="knowledge-section-title">Материалы</h2>
      <div className="knowledge-material-grid">{categories.map(category => {
        const Icon = category.icon;
        const count = category.id === 'books' ? bookCount : 0;
        if (category.id !== 'books' && count === 0) return null;
        return <a className="knowledge-material-card" key={category.id} href={`/subjects/${subject.id}/${category.id}`}>
          <span className="knowledge-material-icon"><Icon size={30} weight="regular"/></span>
          <strong>{category.title}</strong><span>{count ? formatCount(count, 'book') : 'Пока нет материалов'}</span>
          <ArrowRight size={20} className="knowledge-material-arrow"/>
        </a>;
      })}</div>
    </div>
  </main>;
}

export function EmptyMaterialsPage({ subject, category, onNavigate }) {
  const item = categories.find(entry => entry.id === category);
  const Icon = item.icon;
  return <main className="knowledge-page">
    <div className="knowledge-heading">
      <a className="back" href={`/subjects/${subject.id}`}><ArrowLeft size={18}/>{subject.title}</a>
      <p className="eyebrow">{subject.title.toLocaleUpperCase('ru')}</p><h1>{item.title}</h1>
    </div>
    <div className="knowledge-content"><div className="knowledge-empty">
      <Icon size={38} weight="regular"/>
      <h2>Материалов пока нет</h2>
      <p>Сейчас можно открыть книгу или найти нужную тему.</p>
      <a className="outline-button" href={'/topics'}>Найти тему <ArrowRight size={18}/></a>
    </div></div>
  </main>;
}

export const isMaterialCategory = value => categories.some(category => category.id === value);
