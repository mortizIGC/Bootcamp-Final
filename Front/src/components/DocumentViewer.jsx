import { useCallback, useEffect, useRef, useState } from "react";
import * as pdfjsLib from "pdfjs-dist";
import workerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import Icon from "./Icon";

pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrl;

const SCROLL_PADDING = 20; // horizontal padding of the scroll area (10px each side)

// Viewer for the scanned page, like a small PDF reader:
// - pages fit the panel width and follow it when the panel is resized
// - only the pages near the screen are drawn (fast even with many pages)
// - toolbar: find text, go to page, zoom
// Images use the same viewer, with zoom only.
export default function DocumentViewer({ url, type, name }) {
  const isPdf = type === "application/pdf";
  const scrollRef = useRef(null);
  const docRef = useRef(null);
  const textRef = useRef([]); // text of each page, for the search
  const fitWidthRef = useRef(0);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [slots, setSlots] = useState([]); // one per page: { n, w, h }
  const [zoom, setZoom] = useState(1);
  const [page, setPage] = useState(1);
  const [reloadKey, setReloadKey] = useState(0);

  const [query, setQuery] = useState("");
  const [matches, setMatches] = useState([]); // page number of each occurrence
  const [matchIndex, setMatchIndex] = useState(0);
  const [searching, setSearching] = useState(false);
  const [searched, setSearched] = useState(false);

  // ---------- load the PDF ----------
  useEffect(() => {
    if (!isPdf || !url) return;
    let cancelled = false;
    setLoading(true);
    setError("");
    setSlots([]);
    textRef.current = [];
    clearSearch();

    pdfjsLib
      .getDocument(url)
      .promise.then((doc) => {
        if (cancelled) return doc.destroy();
        docRef.current = doc;
        setLoading(false);
      })
      .catch(() => {
        if (!cancelled) {
          setLoading(false);
          setError("Preview unavailable");
        }
      });

    return () => {
      cancelled = true;
      docRef.current?.destroy();
      docRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [url, isPdf, reloadKey]);

  // ---------- size every page from page 1 (fit to width × zoom) ----------
  const layout = useCallback(async () => {
    const doc = docRef.current;
    const box = scrollRef.current;
    if (!doc || !box) return;
    const inner = box.clientWidth - SCROLL_PADDING;
    if (inner <= 0) return;
    const first = await doc.getPage(1);
    const base = first.getViewport({ scale: 1 });
    fitWidthRef.current = inner;
    const w = Math.min(inner, base.width) * zoom;
    const h = Math.round(base.height * (w / base.width));
    setSlots(Array.from({ length: doc.numPages }, (_, i) => ({ n: i + 1, w, h })));
  }, [zoom]);

  // lay out again when the panel width changes (the divider can be dragged)
  useEffect(() => {
    if (!isPdf || loading || error || !docRef.current) return;
    const box = scrollRef.current;
    let timer = null;
    const observer = new ResizeObserver(() => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        const inner = box.clientWidth - SCROLL_PADDING;
        if (slots.length && Math.abs(inner - fitWidthRef.current) < 24) return;
        layout();
      }, slots.length ? 180 : 0);
    });
    observer.observe(box);
    return () => {
      clearTimeout(timer);
      observer.disconnect();
    };
  }, [isPdf, loading, error, layout, slots.length]);

  // zoom changes the size of every page
  useEffect(() => {
    if (isPdf && docRef.current) layout();
  }, [zoom, isPdf, layout]);

  // ---------- draw only the pages close to the screen ----------
  useEffect(() => {
    const box = scrollRef.current;
    const doc = docRef.current;
    if (!box || !doc || !slots.length) return;
    let cancelled = false;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach(async (entry) => {
          if (!entry.isIntersecting) return;
          observer.unobserve(entry.target);
          const n = Number(entry.target.dataset.page);
          const slot = slots[n - 1];
          try {
            const pdfPage = await doc.getPage(n);
            if (cancelled) return;
            const base = pdfPage.getViewport({ scale: 1 });
            const dpr = Math.min(window.devicePixelRatio || 1, 2);
            const scale = (slot.w / base.width) * dpr;
            const canvas = entry.target.querySelector("canvas");
            canvas.width = Math.floor(base.width * scale);
            canvas.height = Math.floor(base.height * scale);
            await pdfPage.render({ canvasContext: canvas.getContext("2d"), viewport: pdfPage.getViewport({ scale }) }).promise;
          } catch {
            // one page that does not draw is not a reason to fail the whole document
          }
        });
      },
      { root: box, rootMargin: "900px 0px" }
    );
    box.querySelectorAll("[data-page]").forEach((el) => observer.observe(el));
    return () => {
      cancelled = true;
      observer.disconnect();
    };
  }, [slots]);

  // ---------- page number follows the scroll ----------
  function onScroll() {
    const box = scrollRef.current;
    if (!box || !slots.length) return;
    const top = box.getBoundingClientRect().top + 8;
    const items = box.querySelectorAll("[data-page]");
    for (let i = 0; i < items.length; i++) {
      if (items[i].getBoundingClientRect().bottom > top) {
        setPage(i + 1);
        break;
      }
    }
  }

  function goPage(n) {
    if (!slots.length) return;
    const target = Math.min(slots.length, Math.max(1, Math.round(n) || 1));
    setPage(target);
    scrollRef.current?.querySelector(`[data-page="${target}"]`)?.scrollIntoView({ block: "start" });
  }

  const zoomBy = (step) => setZoom((z) => Math.min(3, Math.max(0.5, Math.round((z + step) * 10) / 10)));

  // ---------- find text in the document ----------
  async function search() {
    const q = query.trim().toLowerCase();
    const doc = docRef.current;
    if (!q || !doc) return clearSearch();
    setSearching(true);
    if (!textRef.current.length) {
      for (let n = 1; n <= doc.numPages; n++) {
        const content = await (await doc.getPage(n)).getTextContent();
        textRef.current.push(content.items.map((item) => item.str || "").join(" ").toLowerCase());
      }
    }
    const found = [];
    textRef.current.forEach((text, i) => {
      let at = text.indexOf(q);
      while (at !== -1) {
        found.push(i + 1);
        at = text.indexOf(q, at + q.length);
      }
    });
    setMatches(found);
    setMatchIndex(0);
    setSearching(false);
    setSearched(true);
    if (found.length) goPage(found[0]);
  }

  function step(direction) {
    if (!matches.length) return;
    const next = (matchIndex + direction + matches.length) % matches.length;
    setMatchIndex(next);
    goPage(matches[next]);
  }

  function clearSearch() {
    setQuery("");
    setMatches([]);
    setMatchIndex(0);
    setSearched(false);
  }

  if (!url) {
    return (
      <div className="viewer viewer--empty">
        <Icon name="description" />
        <span>{name}</span>
        <small>Preview not available</small>
      </div>
    );
  }

  const ready = !loading && !error;
  const hitPages = new Set(matches);

  return (
    <div className="viewer">
      {ready && (
        <div className="viewer-bar">
          {isPdf && (
            <div className="viewer-find">
              <Icon name="search" />
              <input
                type="text"
                value={query}
                placeholder="Find in document..."
                aria-label="Find in document"
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") search();
                  if (e.key === "Escape") clearSearch();
                }}
              />
              {query && (
                <button type="button" className="viewer-find-x" onClick={clearSearch} aria-label="Clear">
                  <Icon name="close" />
                </button>
              )}
            </div>
          )}

          {searching && <span className="viewer-count">Searching...</span>}
          {!searching && searched && !matches.length && <span className="viewer-count">No matches</span>}
          {!searching && matches.length > 0 && (
            <>
              <span className="viewer-count">
                {matchIndex + 1} of {matches.length} · page {matches[matchIndex]}
              </span>
              <button type="button" className="viewer-btn" onClick={() => step(-1)} aria-label="Previous match">
                <Icon name="keyboard_arrow_up" />
              </button>
              <button type="button" className="viewer-btn" onClick={() => step(1)} aria-label="Next match">
                <Icon name="keyboard_arrow_down" />
              </button>
            </>
          )}

          <span className="viewer-spacer" />

          {isPdf && slots.length > 0 && (
            <label className="viewer-page">
              <input
                type="number"
                min="1"
                max={slots.length}
                value={page}
                aria-label="Go to page"
                onChange={(e) => goPage(Number(e.target.value))}
              />
              <span>of {slots.length}</span>
            </label>
          )}
          <button type="button" className="viewer-btn" onClick={() => zoomBy(-0.2)} disabled={zoom <= 0.5} aria-label="Zoom out">
            <Icon name="remove" />
          </button>
          <span className="viewer-count viewer-count--fixed">{Math.round(zoom * 100)}%</span>
          <button type="button" className="viewer-btn" onClick={() => zoomBy(0.2)} disabled={zoom >= 3} aria-label="Zoom in">
            <Icon name="add" />
          </button>
        </div>
      )}

      {loading && (
        <div className="viewer-state">
          <div className="spinner" />
          <p>Loading preview...</p>
        </div>
      )}

      {error && (
        <div className="viewer-state">
          <Icon name="cancel" className="viewer-state-icon" />
          <p>{error}</p>
          <button type="button" className="btn btn--ghost" onClick={() => setReloadKey((k) => k + 1)}>Retry</button>
        </div>
      )}

      {/* stays in the page while loading: it needs a width before page 1 can be measured */}
      <div className="viewer-scroll" ref={scrollRef} onScroll={onScroll} hidden={!!error}>
        {isPdf ? (
          slots.map((slot) => (
            <div
              key={`${slot.n}-${slot.w}`}
              data-page={slot.n}
              className={`viewer-sheet${hitPages.has(slot.n) ? " viewer-sheet--hit" : ""}`}
              style={{ width: slot.w, height: slot.h }}
            >
              <canvas />
            </div>
          ))
        ) : (
          <img src={url} alt={`Scanned page ${name}`} className="viewer-image" style={{ width: `${zoom * 100}%` }} />
        )}
      </div>
    </div>
  );
}
