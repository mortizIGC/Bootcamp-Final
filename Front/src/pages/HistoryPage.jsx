import { Fragment, useState } from "react";
import Icon from "../components/Icon";
import PageHeader from "../components/PageHeader";
import EmptyState from "../components/EmptyState";
import { useLogbooks } from "../context/LogbookContext";
import { downloadCSV, downloadExcel } from "../utils/export";
import { formatDate } from "../utils/dates";

export default function HistoryPage() {
  const { history, historyError, removeFromHistory } = useLogbooks();
  const [search, setSearch] = useState("");
  const [openId, setOpenId] = useState(null);

  const shown = history.filter((lb) =>
    `${lb.participant_id} ${lb.log_date} ${formatDate(lb.log_date)}`.toLowerCase().includes(search.toLowerCase())
  );
  const missed = history.reduce((sum, lb) => sum + lb.medications.filter((m) => !m.taken).length, 0);
  const participants = new Set(history.map((lb) => lb.participant_id)).size;

  return (
    <div className="page">
      <PageHeader title="Logbook History" description="All the reviewed logbooks, ready to search and export.">
        {history.length > 0 && (
          <>
            <button type="button" className="btn btn--ghost" onClick={() => downloadCSV(history)}>
              <Icon name="download" /> CSV
            </button>
            <button type="button" className="btn btn--primary" onClick={() => downloadExcel(history)}>
              <Icon name="table_view" /> Excel
            </button>
          </>
        )}
      </PageHeader>

      {historyError && <p className="alert alert--error"><Icon name="error" /> Could not load the history: {historyError}</p>}

      {history.length === 0 ? (
        <div className="card">
          <EmptyState icon="history" title="No logbooks saved yet" text="Reviewed logbooks will appear here." linkTo="/" linkLabel="Upload logbook" />
        </div>
      ) : (
        <>
          <div className="stats">
            <div className="stat"><span className="stat-value">{history.length}</span><span className="stat-label">Logbooks</span></div>
            <div className="stat"><span className="stat-value">{participants}</span><span className="stat-label">Participants</span></div>
            <div className="stat"><span className="stat-value">{missed}</span><span className="stat-label">Missed doses</span></div>
          </div>

          <div className="card">
            <div className="toolbar">
              <div className="search">
                <Icon name="search" />
                <input placeholder="Search participant or date..." value={search} onChange={(e) => setSearch(e.target.value)} />
              </div>
              <span className="actions-hint">Showing {shown.length} of {history.length}</span>
            </div>

            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr><th>Participant</th><th>Study day</th><th>Date</th><th>Doses taken</th><th>Feeling</th><th>Reviewed at</th><th aria-label="Actions" /></tr>
                </thead>
                <tbody>
                  {shown.map((lb) => {
                    const taken = lb.medications.filter((m) => m.taken).length;
                    const open = openId === lb.id;
                    return (
                      <Fragment key={lb.id}>
                        <tr className="history-row" onClick={() => setOpenId(open ? null : lb.id)}>
                          <td className="cell-file">{lb.participant_id}</td>
                          <td>{lb.study_day}</td>
                          <td>{formatDate(lb.log_date)}</td>
                          <td>
                            <span className="progress"><i style={{ width: `${lb.medications.length ? (taken / lb.medications.length) * 100 : 0}%` }} /></span>
                            {taken} / {lb.medications.length}
                          </td>
                          <td>{lb.feeling_score ?? "—"} / 5</td>
                          <td>{lb.reviewed_at ? new Date(lb.reviewed_at).toLocaleString() : "—"}</td>
                          <td>
                            <div className="row-actions">
                              <Icon name={open ? "expand_less" : "expand_more"} />
                              <button type="button" className="icon-btn" aria-label="Delete logbook"
                                onClick={(e) => { e.stopPropagation(); removeFromHistory(lb.id); }}>
                                <Icon name="delete" />
                              </button>
                            </div>
                          </td>
                        </tr>
                        {open && (
                          <tr className="detail-row">
                            <td colSpan={7}>
                              <div className="detail">
                                <div>
                                  <strong>Daily questions</strong>
                                  <p>Wake up {lb.wake_up_time || "—"} · Breakfast {lb.breakfast_time || "—"} · Lunch {lb.lunch_time || "—"} · Dinner {lb.dinner_time || "—"}</p>
                                  <strong>Notes</strong>
                                  <p>{lb.notes || "—"}</p>
                                </div>
                                <div>
                                  <strong>Medications</strong>
                                  <ul className="med-list">
                                    {lb.medications.map((m, i) => (
                                      <li key={i}>
                                        <Icon name={m.taken ? "check_circle" : "cancel"} className={m.taken ? "ok" : "bad"} />
                                        {m.name} {m.dose} {m.time_taken && `· ${m.time_taken}`}
                                      </li>
                                    ))}
                                  </ul>
                                </div>
                              </div>
                            </td>
                          </tr>
                        )}
                      </Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
