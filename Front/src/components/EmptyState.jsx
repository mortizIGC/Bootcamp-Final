import { Link } from "react-router-dom";
import Icon from "./Icon";

export default function EmptyState({ icon, title, text, linkTo, linkLabel }) {
  return (
    <div className="empty-state">
      <Icon name={icon} className="empty-state-icon" />
      <h2 className="empty-state-title">{title}</h2>
      <p className="empty-state-text">{text}</p>
      {linkTo && (
        <Link to={linkTo} className="btn btn--primary">
          {linkLabel}
        </Link>
      )}
    </div>
  );
}
