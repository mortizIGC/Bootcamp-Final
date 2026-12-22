import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { USE_MOCK, deleteLogbook, listLogbooks, saveLogbook } from "../api/client";
import { SAMPLE_HISTORY } from "../api/sample";

// Shared state for all the pages:
// - pending: logbooks read by the AI, waiting for a person to review them
// - history: logbooks already reviewed and saved
const LogbookContext = createContext(null);

function load(key, fallback = []) {
  try {
    const saved = sessionStorage.getItem(key);
    return saved === null ? fallback : JSON.parse(saved);
  } catch {
    return fallback;
  }
}

function save(key, value) {
  try {
    sessionStorage.setItem(key, JSON.stringify(value));
  } catch {
    // storage not available: the app still works, it just won't remember after a reload
  }
}

export function LogbookProvider({ children }) {
  const [pending, setPending] = useState(() => load("pending"));
  // demo mode starts with a few example logbooks in the history
  const [history, setHistory] = useState(() => (USE_MOCK ? load("history", SAMPLE_HISTORY) : []));
  const [historyError, setHistoryError] = useState("");
  // image previews of the scanned pages (kept in memory only)
  const previews = useRef({});

  useEffect(() => save("pending", pending), [pending]);
  useEffect(() => {
    if (USE_MOCK) save("history", history);
  }, [history]);

  const refreshHistory = useCallback(async () => {
    if (USE_MOCK) return;
    try {
      setHistoryError("");
      setHistory(await listLogbooks());
    } catch (err) {
      setHistoryError(err.message);
    }
  }, []);

  useEffect(() => {
    refreshHistory();
  }, [refreshHistory]);

  function addPending(results, files) {
    const items = results.map((logbook, i) => {
      const key = `${Date.now()}-${i}`;
      const file = files.find((f) => f.name === logbook.file_name) || files[i];
      if (file) previews.current[key] = { url: URL.createObjectURL(file), type: file.type };
      return { ...logbook, key, file_name: logbook.file_name || file?.name || "" };
    });
    // one logbook is reviewed at a time: a new upload replaces the one waiting
    setPending(items);
    return items;
  }

  function updatePending(key, changes) {
    setPending((current) => current.map((lb) => (lb.key === key ? { ...lb, ...changes } : lb)));
  }

  function removePending(key) {
    setPending((current) => current.filter((lb) => lb.key !== key));
  }

  // sends the reviewed logbook to the database and removes it from the pending list
  async function savePending(key) {
    const logbook = pending.find((lb) => lb.key === key);
    const { key: _key, ...data } = logbook;
    const saved = await saveLogbook(data);
    if (USE_MOCK) setHistory((current) => [saved, ...current]);
    else await refreshHistory();
    removePending(key);
    return saved;
  }

  async function removeFromHistory(id) {
    await deleteLogbook(id);
    if (USE_MOCK) setHistory((current) => current.filter((lb) => lb.id !== id));
    else await refreshHistory();
  }

  const value = {
    pending,
    history,
    historyError,
    previews: previews.current,
    addPending,
    updatePending,
    removePending,
    savePending,
    removeFromHistory,
    refreshHistory,
  };
  return <LogbookContext.Provider value={value}>{children}</LogbookContext.Provider>;
}

export function useLogbooks() {
  return useContext(LogbookContext);
}
