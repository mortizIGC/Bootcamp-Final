// Card at the top of every page, with the page title and a short description
export default function PageHeader({ title, description, children }) {
  return (
    <section className="summary-card">
      <div>
        <h1 className="summary-title">{title}</h1>
        {description && <p className="summary-text">{description}</p>}
      </div>
      {children && <div className="summary-actions">{children}</div>}
    </section>
  );
}
