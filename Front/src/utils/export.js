import { formatDate, formatDateTime } from "./dates";
import * as XLSX from "xlsx";

// One row per logbook
function logbookRows(logbooks) {
  return logbooks.map((lb) => ({
    Participant_ID: lb.participant_id,
    Date: formatDate(lb.log_date),
    Study_Day: lb.study_day,
    Wake_Up: lb.wake_up_time,
    Breakfast: lb.breakfast_time,
    Lunch: lb.lunch_time,
    Dinner: lb.dinner_time,
    Feeling: lb.feeling_score,
    Doses_Taken: `${lb.medications.filter((m) => m.taken).length}/${lb.medications.length}`,
    Notes: lb.notes,
    Reviewed_At: formatDateTime(lb.reviewed_at),
  }));
}

// One row per medication
function medicationRows(logbooks) {
  return logbooks.flatMap((lb) =>
    lb.medications.map((m) => ({
      Participant_ID: lb.participant_id,
      Date: formatDate(lb.log_date),
      Study_Day: lb.study_day,
      Medication: m.name,
      Dose: m.dose,
      Time_Taken: m.time_taken,
      Taken: m.taken ? "Yes" : "No",
    }))
  );
}

export function downloadCSV(logbooks) {
  const csv = XLSX.utils.sheet_to_csv(XLSX.utils.json_to_sheet(medicationRows(logbooks)));
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = "medication_logbooks.csv";
  link.click();
  URL.revokeObjectURL(link.href);
}

export function downloadExcel(logbooks) {
  const book = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(book, XLSX.utils.json_to_sheet(logbookRows(logbooks)), "Logbooks");
  XLSX.utils.book_append_sheet(book, XLSX.utils.json_to_sheet(medicationRows(logbooks)), "Medications");
  XLSX.writeFile(book, "medication_logbooks.xlsx");
}
