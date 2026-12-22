export default function LoadingModal({ open, title, text }) {
  if (!open) return null;
  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label={title}>
      <div className="modal-card">
        <div className="spinner" />
        <h2 className="modal-title">{title}</h2>
        <p className="modal-text">{text}</p>
      </div>
    </div>
  );
}
