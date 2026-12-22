import { SAMPLE_LOGBOOK } from "./sample";

// VITE_API_URL empty -> demo mode (no backend needed)
// VITE_API_URL "/"   -> the API is on the same domain (Vercel Services)
// VITE_API_URL "http://localhost:8000" -> the API runs on another address
const RAW_API_URL = import.meta.env.VITE_API_URL || "";
export const USE_MOCK = !RAW_API_URL;
const API_URL = RAW_API_URL.replace(/\/$/, "");

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function request(path, options = {}) {
  const response = await fetch(`${API_URL}${path}`, options);
  if (!response.ok) {
    let detail = `The server answered ${response.status}`;
    try {
      detail = (await response.json()).detail || detail;
    } catch {
      // the answer was not JSON
    }
    throw new Error(detail);
  }
  return response.status === 204 ? null : response.json();
}

// Sends the scanned pages; the AI returns one digital logbook per page
export async function digitizeLogbooks(files) {
  if (USE_MOCK) {
    await wait(1800);
    return files.map((file) => ({ ...structuredClone(SAMPLE_LOGBOOK), file_name: file.name }));
  }
  const form = new FormData();
  files.forEach((file) => form.append("files", file));
  const data = await request("/api/logbooks/digitize", { method: "POST", body: form });
  return data.logbooks;
}

// Saves a reviewed logbook in the database
export async function saveLogbook(logbook) {
  if (USE_MOCK) {
    await wait(400);
    return { ...logbook, id: Date.now(), reviewed_at: new Date().toISOString() };
  }
  return request("/api/logbooks", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(logbook),
  });
}

// Lists all the saved logbooks
export async function listLogbooks() {
  const data = await request("/api/logbooks");
  return data.logbooks;
}

export async function deleteLogbook(id) {
  if (USE_MOCK) return;
  await request(`/api/logbooks/${id}`, { method: "DELETE" });
}
