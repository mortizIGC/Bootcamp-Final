import { NavLink } from "react-router-dom";
import Icon from "./Icon";
import { useLogbooks } from "../context/LogbookContext";

const LINKS = [
  { to: "/", icon: "upload_file", label: "Upload Logbook" },
  { to: "/review", icon: "fact_check", label: "Review & Save", countKey: "pending" },
  { to: "/history", icon: "history", label: "Logbook History" },
];

export default function Sidebar() {
  const logbooks = useLogbooks();

  return (
    <aside className="sidebar">
      <div className="sidebar-logo">
        <div className="sidebar-logo-mark">
          <Icon name="menu_book" />
        </div>
        <div>
          <div className="sidebar-logo-title">MedLog AI</div>
          <div className="sidebar-logo-subtitle">Logbook Digitizer</div>
        </div>
      </div>

      <div className="sidebar-separator" />

      <nav className="sidebar-nav">
        {LINKS.map((link) => {
          const count = link.countKey ? logbooks[link.countKey].length : 0;
          return (
            <NavLink
              key={link.to}
              to={link.to}
              end
              className={({ isActive }) => `sidebar-link${isActive ? " active" : ""}`}
            >
              <Icon name={link.icon} />
              <span className="sidebar-link-text">{link.label}</span>
              {count > 0 ? (
                <span className="sidebar-count">{count}</span>
              ) : (
                <Icon name="keyboard_arrow_right" className="sidebar-arrow" />
              )}
            </NavLink>
          );
        })}
      </nav>
    </aside>
  );
}
