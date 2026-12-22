// Dates are stored as "2026-12-15" (ISO) but shown as "15/Dec/2026",
// so the day and the month can never be confused.
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function formatDate(iso) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso ?? "");
  if (!match) return iso ?? "";
  return `${match[3]}/${MONTHS[Number(match[2]) - 1]}/${match[1]}`;
}

// accepts "15/Dec/2026", "15 dec 2026", "15-Dec-2026" or "2026-12-15"; returns ISO or null
export function parseDate(text) {
  const value = (text ?? "").trim();
  let day, month, year;
  let match = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(value);
  if (match) {
    [, year, month, day] = match.map(Number);
  } else {
    match = /^(\d{1,2})[\s/.-]+([a-z]{3,})[\s/.-]+(\d{4})$/i.exec(value);
    if (!match) return null;
    day = Number(match[1]);
    month = MONTHS.findIndex((m) => m.toLowerCase() === match[2].slice(0, 3).toLowerCase()) + 1;
    year = Number(match[3]);
  }
  const date = new Date(Date.UTC(year, month - 1, day));
  if (!month || date.getUTCDate() !== day || date.getUTCMonth() !== month - 1) return null;
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

// "2026-12-22T22:53:49Z" -> "22/Dec/2026, 5:53 PM" in the user's local time
export function formatDateTime(iso) {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  const day = String(date.getDate()).padStart(2, "0");
  const hours = date.getHours() % 12 || 12;
  const minutes = String(date.getMinutes()).padStart(2, "0");
  const ampm = date.getHours() < 12 ? "AM" : "PM";
  return `${day}/${MONTHS[date.getMonth()]}/${date.getFullYear()}, ${hours}:${minutes} ${ampm}`;
}
