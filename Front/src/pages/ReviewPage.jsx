import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import Icon from "../components/Icon";
import PageHeader from "../components/PageHeader";
import EmptyState from "../components/EmptyState";
import DocumentViewer from "../components/DocumentViewer";
import { useLogbooks } from "../context/LogbookContext";
import { formatDate, parseDate } from "../utils/dates";

const QUESTIONS = [
  ["wake_up_time", "What time did you wake up?"],
  ["breakfast_time", "What time did you have breakfast?"],
  ["lunch_time", "What time did you have lunch?"],
  ["dinner_time", "What time did you have dinner?"],
];

// below this width the scanned page opens in a window instead of a side panel
const WIDE_BREAKPOINT = 900;
const MIN_PANEL_PX = 280;
const MIN_FORM_PCT = 33;

// value written on a line, like the paper logbook (highlighted when the AI found nothing)
function LineInput({ value, onChange, type = "text", width, label }) {
  const empty = value === "" || value === null || value === undefined;
  return (
    <input
      type={type}
      aria-label={label}
      value={value ?? ""}
      style={width ? { width } : undefined}
      className={`line-input${empty ? " line-input--empty" : ""}`}
      onChange={(e) => onChange(type === "number" && e.target.value !== "" ? Number(e.target.value) : e.target.value)}
    />
  );
}

// date line shown as "15/Dec/2026": it can be typed or picked from the calendar
function DateLineInput({ value, onChange, width, label }) {
  const [draft, setDraft] = useState(null); // text while the person is typing
  const pickerRef = useRef(null);
  const text = draft ?? formatDate(value);

  const commit = () => {
    if (draft === null) return;
    if (draft.trim() === "") onChange("");
    else {
      const iso = parseDate(draft);
      if (iso) onChange(iso); // an invalid text goes back to the last valid date
    }
    setDraft(null);
  };

  const openCalendar = () => {
    try {
      pickerRef.current.showPicker();
    } catch {
      pickerRef.current.focus();
    }
  };

  return (
    <span className="date-line" style={width ? { width } : undefined}>
      <input
        type="text"
        aria-label={label}
        placeholder="DD/Mon/YYYY"
        value={text}
        className={`line-input date-line-text${!value ? " line-input--empty" : ""}`}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
      />
      <button type="button" className="date-line-btn" onClick={openCalendar} aria-label="Open calendar">
        <Icon name="calendar_month" />
      </button>
      <input
        ref={pickerRef}
        type="date"
        tabIndex={-1}
        aria-hidden="true"
        className="date-line-picker"
        value={value ?? ""}
        onChange={(e) => onChange(e.target.value)}
      />
    </span>
  );
}

export default function ReviewPage() {
  const { pending, previews, updatePending, removePending, savePending } = useLogbooks();
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  // side panel with the scanned page
  const [scanOpen, setScanOpen] = useState(false);
  const [wide, setWide] = useState(() => window.innerWidth >= WIDE_BREAKPOINT);
  const [panelPct, setPanelPct] = useState(50); // width of the scan panel, in % of the row
  const [resizing, setResizing] = useState(false);
  const rowRef = useRef(null);
  const toggleRef = useRef(null);
  const panelRef = useRef(null);
  const stickyRef = useRef(null);

  const logbook = pending[0];
  const preview = logbook ? previews[logbook.key] : null;

  useEffect(() => {
    const onResize = () => setWide(window.innerWidth >= WIDE_BREAKPOINT);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  // Same as the other project: the panel starts where the pinned button is and never goes
  // past the bottom of the scrolling box nor past the end of the logbook.
  useEffect(() => {
    if (!scanOpen || !wide) return;
    const scrollTarget = rowRef.current?.closest(".main-content") ?? window;
    let frame = 0;
    let last = -1;

    function sync() {
      const btn = toggleRef.current;
      const outer = panelRef.current;
      const sticky = stickyRef.current;
      if (!btn || !outer || !sticky) return;
      const pinnedTop = btn.getBoundingClientRect().top;
      const viewportBottom = scrollTarget instanceof HTMLElement
        ? scrollTarget.getBoundingClientRect().bottom
        : window.innerHeight;
      const viewportLimit = viewportBottom - pinnedTop - 12;
      const contentLimit = outer.getBoundingClientRect().bottom - pinnedTop;
      let height = Math.max(120, Math.min(viewportLimit, contentLimit));
      if (Math.abs(height - last) < 2) return;
      last = height;
      // if the panel ends up lower than the button, shrink it until both tops line up
      for (let i = 0; i < 3; i++) {
        sticky.style.height = `${height}px`;
        const drift = pinnedTop - sticky.getBoundingClientRect().top;
        if (drift <= 1) break;
        height = Math.max(120, height - drift - 1);
        last = height;
      }
    }

    function onScroll() {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(sync);
    }

    sync();
    scrollTarget.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    const observer = new ResizeObserver(onScroll);
    if (panelRef.current) observer.observe(panelRef.current);
    return () => {
      cancelAnimationFrame(frame);
      scrollTarget.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      observer.disconnect();
    };
  }, [scanOpen, wide, panelPct]);

  // drag the divider between the logbook and the scanned page
  function startResize(event) {
    event.preventDefault();
    const row = rowRef.current;
    if (!row) return;
    setResizing(true);
    const startX = event.touches ? event.touches[0].clientX : event.clientX;
    const startPct = panelPct;
    const rowWidth = row.getBoundingClientRect().width;

    function move(e) {
      const x = e.touches ? e.touches[0].clientX : e.clientX;
      const minPct = (MIN_PANEL_PX / rowWidth) * 100;
      const next = startPct - ((x - startX) / rowWidth) * 100;
      setPanelPct(Math.min(100 - MIN_FORM_PCT, Math.max(minPct, next)));
    }
    function stop() {
      setResizing(false);
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
      document.removeEventListener("mousemove", move);
      document.removeEventListener("mouseup", stop);
      document.removeEventListener("touchmove", move);
      document.removeEventListener("touchend", stop);
    }
    document.body.style.cursor = "col-resize";
    document.body.style.userSelect = "none";
    document.addEventListener("mousemove", move);
    document.addEventListener("mouseup", stop);
    document.addEventListener("touchmove", move, { passive: false });
    document.addEventListener("touchend", stop);
  }

  function onHandleKey(event) {
    if (event.key === "ArrowLeft") setPanelPct((p) => Math.min(100 - MIN_FORM_PCT, p + 2));
    if (event.key === "ArrowRight") setPanelPct((p) => Math.max(20, p - 2));
  }

  if (!logbook) {
    return (
      <div className="page">
        <PageHeader title="Review & Save" description="Compare the digital logbook with the scanned page and correct any value before saving." />
        {message && (
          <p className="alert alert--success"><Icon name="check_circle" /> {message} <Link to="/history">See history</Link></p>
        )}
        <div className="card">
          <EmptyState icon="fact_check" title="No logbook waiting for review"
            text="Upload the scanned page of a logbook to review it here." linkTo="/" linkLabel="Upload logbook" />
        </div>
      </div>
    );
  }

  const set = (field) => (value) => updatePending(logbook.key, { [field]: value });

  function setMedication(index, changes) {
    const medications = logbook.medications.map((m, i) => (i === index ? { ...m, ...changes } : m));
    updatePending(logbook.key, { medications });
  }

  function addMedication() {
    updatePending(logbook.key, { medications: [...logbook.medications, { name: "", dose: "", time_taken: "", taken: true }] });
  }

  function removeMedication(index) {
    updatePending(logbook.key, { medications: logbook.medications.filter((_, i) => i !== index) });
  }

  async function onSave() {
    setSaving(true);
    setError("");
    try {
      await savePending(logbook.key);
      setMessage(`Logbook of ${logbook.participant_id || "the participant"} (day ${logbook.study_day ?? "?"}) saved.`);
      setScanOpen(false);
    } catch (err) {
      setError(`The logbook could not be saved: ${err.message}`);
    } finally {
      setSaving(false);
    }
  }

  const split = scanOpen && wide;

  return (
    <div className={`page${split ? " page--full" : ""}`}>
      <PageHeader
        title="Review & Save"
        description="The AI filled in the digital logbook. Compare it with the scanned page and correct any value before saving."
      >
        <span className="badge"><Icon name="auto_awesome" />Filled by AI</span>
      </PageHeader>

      <div ref={rowRef} className={`review-row${split ? " review-row--split" : ""}${resizing ? " review-row--resizing" : ""}`}>
        <div className="review-form">
          {/* shows or hides the scanned page on the right; stays pinned at the top while scrolling */}
          <div className="toggle-sticky" ref={toggleRef}>
          <button type="button" className="toggle-btn" onClick={() => setScanOpen((open) => !open)}>
            <Icon name="menu_book" className="toggle-btn-icon" />
            <span className="toggle-btn-body">
              <span className="toggle-btn-title">{scanOpen ? "Hide scanned page" : "View scanned page"}</span>
              <span className="toggle-btn-sub">{logbook.file_name}</span>
            </span>
            <Icon name={scanOpen ? "chevron_left" : "chevron_right"} className="toggle-btn-arrow" />
          </button>
          </div>

          {/* digital version of the paper logbook */}
          <div className="sheet">
            <h2 className="sheet-title">DAILY MEDICATION LOGBOOK</h2>
            <p className="sheet-sub">Please complete one page every day. Use a pen and write clearly.</p>

            <div className="sheet-meta">
              <label>Participant ID: <LineInput label="Participant ID" value={logbook.participant_id} onChange={set("participant_id")} width="130px" /></label>
              <label>Date: <DateLineInput label="Date" value={logbook.log_date} onChange={set("log_date")} width="160px" /></label>
              <label>Study day: <LineInput label="Study day" type="number" value={logbook.study_day} onChange={set("study_day")} width="70px" /></label>
            </div>

            <h3 className="sheet-section">1. Daily questions</h3>
            {QUESTIONS.map(([field, question]) => (
              <label key={field} className="sheet-q">
                <span>{question}</span>
                <LineInput label={question} type="time" value={logbook[field]} onChange={set(field)} width="170px" />
              </label>
            ))}
            <div className="sheet-q sheet-q--center">
              <span>How did you feel today? (1 = very bad, 5 = very good)</span>
              <div className="sheet-score">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button key={n} type="button" className={`sheet-score-btn${logbook.feeling_score === n ? " sheet-score-btn--on" : ""}`}
                    onClick={() => set("feeling_score")(n)}>{n}</button>
                ))}
              </div>
            </div>

            <h3 className="sheet-section">2. Medications taken today</h3>
            <div className="sheet-table-wrap">
              <table className="sheet-table">
                <thead>
                  <tr><th style={{ width: "32%" }}>Medication</th><th style={{ width: "18%" }}>Dose</th><th style={{ width: "20%" }}>Time taken</th><th>Taken?</th><th aria-label="Remove" className="sheet-del-col" /></tr>
                </thead>
                <tbody>
                  {logbook.medications.map((m, i) => (
                    <tr key={i}>
                      <td><input aria-label="Medication" value={m.name} onChange={(e) => setMedication(i, { name: e.target.value })} /></td>
                      <td><input aria-label="Dose" value={m.dose} onChange={(e) => setMedication(i, { dose: e.target.value })} /></td>
                      <td><input aria-label="Time taken" type="time" value={m.time_taken || ""} onChange={(e) => setMedication(i, { time_taken: e.target.value })} /></td>
                      <td>
                        <label className="sheet-check"><input type="checkbox" checked={m.taken} onChange={() => setMedication(i, { taken: true })} /> Yes</label>
                        <label className="sheet-check"><input type="checkbox" checked={!m.taken} onChange={() => setMedication(i, { taken: false })} /> No</label>
                      </td>
                      <td className="sheet-del-col">
                        <button type="button" className="icon-btn" aria-label="Remove medication" onClick={() => removeMedication(i)}>
                          <Icon name="close" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <button type="button" className="sheet-add" onClick={addMedication}>
              <Icon name="add" /> Add medication
            </button>

            <h3 className="sheet-section">3. Notes or side effects</h3>
            <textarea className="sheet-notes" rows={3} aria-label="Notes or side effects" value={logbook.notes ?? ""}
              onChange={(e) => set("notes")(e.target.value)} />
          </div>

          {error && <p className="alert alert--error"><Icon name="error" /> {error}</p>}

          <div className="review-actions">
            <button type="button" className="btn btn--ghost" onClick={() => removePending(logbook.key)}>Discard</button>
            <button type="button" className="btn btn--primary" disabled={saving} onClick={onSave}>
              <Icon name="save" /> {saving ? "Saving..." : "Save logbook"}
            </button>
          </div>
        </div>

        {wide && (
          <>
            {/* drag to change how much space each side takes */}
            <div
              className={`resize-handle${scanOpen ? " resize-handle--open" : ""}${resizing ? " resize-handle--dragging" : ""}`}
              role="separator"
              aria-orientation="vertical"
              aria-label="Resize the scanned page panel"
              tabIndex={scanOpen ? 0 : -1}
              onMouseDown={startResize}
              onTouchStart={startResize}
              onKeyDown={onHandleKey}
            />
            <div
              ref={panelRef}
              className={`scan-panel${scanOpen ? " scan-panel--open" : ""}`}
              style={scanOpen ? { flex: `${panelPct / (100 - panelPct)} 1 0` } : undefined}
            >
              {scanOpen && (
                <div className="scan-panel-sticky card" ref={stickyRef}>
                  <div className="scan-panel-header">
                    <Icon name="menu_book" />
                    <span>{logbook.file_name}</span>
                  </div>
                  <div className="scan-panel-body">
                    <DocumentViewer url={preview?.url} type={preview?.type} name={logbook.file_name} />
                  </div>
                </div>
              )}
            </div>
          </>
        )}
      </div>

      {/* small screens: the scanned page opens in a window */}
      {!wide && scanOpen && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Scanned page" onClick={() => setScanOpen(false)}>
          <div className="scan-modal card" onClick={(e) => e.stopPropagation()}>
            <button type="button" className="icon-btn scan-modal-close" aria-label="Close" onClick={() => setScanOpen(false)}>
              <Icon name="close" />
            </button>
            <div className="scan-panel-header">
              <Icon name="menu_book" />
              <span>{logbook.file_name}</span>
            </div>
            <div className="scan-panel-body">
              <DocumentViewer url={preview?.url} type={preview?.type} name={logbook.file_name} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
