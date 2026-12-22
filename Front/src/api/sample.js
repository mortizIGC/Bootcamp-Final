// Example answer used in demo mode (no backend). Same JSON format the backend returns.
export const SAMPLE_LOGBOOK = {
  participant_id: "P-014",
  log_date: "2026-12-14",
  study_day: 5,
  wake_up_time: "06:45",
  breakfast_time: "07:30",
  lunch_time: "12:45",
  dinner_time: "19:15",
  feeling_score: 4,
  medications: [
    { name: "Metformin", dose: "500 mg", time_taken: "07:35", taken: true },
    { name: "Lisinopril", dose: "10 mg", time_taken: "07:35", taken: true },
    { name: "Vitamin D", dose: "1000 IU", time_taken: "", taken: false },
    { name: "Atorvastatin", dose: "20 mg", time_taken: "21:00", taken: true },
  ],
  notes: "Forgot the vitamin D. Felt a little dizzy after lunch.",
};

// Logbooks already saved, shown in the history in demo mode
const med = (name, dose, time_taken, taken = true) => ({ name, dose, time_taken, taken });
export const SAMPLE_HISTORY = [
  {
    id: 4, participant_id: "P-022", log_date: "2026-12-14", study_day: 3,
    wake_up_time: "06:30", breakfast_time: "07:00", lunch_time: "12:30", dinner_time: "19:00", feeling_score: 5,
    medications: [med("Amlodipine", "5 mg", "07:05"), med("Omeprazole", "20 mg", "06:45")],
    notes: "Felt good all day.", file_name: "P-022_day3.jpg", reviewed_at: "2026-12-15T10:20:00",
  },
  {
    id: 3, participant_id: "P-014", log_date: "2026-12-13", study_day: 4,
    wake_up_time: "07:00", breakfast_time: "07:40", lunch_time: "13:00", dinner_time: "19:30", feeling_score: 4,
    medications: [med("Metformin", "500 mg", "07:45"), med("Lisinopril", "10 mg", "07:45"), med("Vitamin D", "1000 IU", "13:05"), med("Atorvastatin", "20 mg", "21:00")],
    notes: "", file_name: "P-014_day4.pdf", reviewed_at: "2026-12-14T09:10:00",
  },
  {
    id: 2, participant_id: "P-009", log_date: "2026-12-12", study_day: 11,
    wake_up_time: "08:15", breakfast_time: "08:45", lunch_time: "14:00", dinner_time: "20:15", feeling_score: 2,
    medications: [med("Levothyroxine", "50 mcg", "", false), med("Sertraline", "50 mg", "09:00"), med("Ibuprofen", "400 mg", "15:30")],
    notes: "Headache in the afternoon. Forgot the morning pill.", file_name: "P-009_day11.png", reviewed_at: "2026-12-13T16:40:00",
  },
  {
    id: 1, participant_id: "P-014", log_date: "2026-12-12", study_day: 3,
    wake_up_time: "06:50", breakfast_time: "07:20", lunch_time: "12:40", dinner_time: "19:10", feeling_score: 4,
    medications: [med("Metformin", "500 mg", "07:25"), med("Lisinopril", "10 mg", "07:25"), med("Vitamin D", "1000 IU", "", false), med("Atorvastatin", "20 mg", "21:10")],
    notes: "Missed the vitamin D.", file_name: "P-014_day3.pdf", reviewed_at: "2026-12-13T08:55:00",
  },
];
