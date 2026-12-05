export function PagePlaceholder() {
  return <div className="page-placeholder" role="status">
    <span className="sr-only">Загружаем…</span>
    <div aria-hidden="true" className="placeholder-title"/>
    <div aria-hidden="true" className="placeholder-line"/>
    <div aria-hidden="true" className="placeholder-card"/>
  </div>;
}
