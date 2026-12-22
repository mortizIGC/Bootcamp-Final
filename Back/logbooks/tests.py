"""Tests with a temporary database and a fake Gemini answer (no internet needed)."""
from unittest.mock import patch

from django.core.files.uploadedfile import SimpleUploadedFile
from rest_framework.test import APITestCase

FAKE = {
    "participant_id": "P-014", "log_date": "2026-12-15", "study_day": "6",
    "wake_up_time": "7:10", "breakfast_time": "08:00", "lunch_time": "13:15", "dinner_time": "20:00",
    "feeling_score": 3,
    "medications": [
        {"name": "Metformin", "dose": "500 mg", "time_taken": "08:05", "taken": True},
        {"name": "Lisinopril", "dose": "10 mg", "time_taken": "", "taken": False},
    ],
    "notes": "Missed the morning Lisinopril.",
}


class LogbookApiTests(APITestCase):
    @patch("logbooks.gemini.read_logbook", return_value=FAKE)
    def test_full_flow(self, _):
        self.assertEqual(self.client.get("/api/health").json()["database"], "ok")

        pdf = SimpleUploadedFile("P-014_day6.pdf", b"%PDF-1.4 test", content_type="application/pdf")
        r = self.client.post("/api/logbooks/digitize", {"files": [pdf]}, format="multipart")
        self.assertEqual(r.status_code, 200, r.content)
        logbook = r.json()["logbooks"][0]
        self.assertEqual(logbook["wake_up_time"], "07:10")
        self.assertEqual(logbook["study_day"], 6)
        self.assertEqual(logbook["file_name"], "P-014_day6.pdf")

        logbook["lunch_time"] = "13:30"  # a correction made by the person
        r = self.client.post("/api/logbooks", logbook, format="json")
        self.assertEqual(r.status_code, 201, r.content)
        saved = r.json()
        self.assertFalse(saved["medications"][1]["taken"])

        r = self.client.get("/api/logbooks").json()["logbooks"]
        self.assertEqual(r[0]["lunch_time"], "13:30")
        self.assertEqual([m["name"] for m in r[0]["medications"]], ["Metformin", "Lisinopril"])

        self.assertEqual(self.client.delete(f"/api/logbooks/{saved['id']}").status_code, 204)
        self.assertEqual(self.client.delete(f"/api/logbooks/{saved['id']}").status_code, 404)

    def test_rejects_non_pdf(self):
        png = SimpleUploadedFile("page.png", b"x", content_type="image/png")
        r = self.client.post("/api/logbooks/digitize", {"files": [png]}, format="multipart")
        self.assertEqual(r.status_code, 400)
        self.assertIn("detail", r.json())

    def test_empty_form_values(self):
        r = self.client.post("/api/logbooks", {"participant_id": "P-001", "log_date": "", "study_day": "",
                                               "feeling_score": None, "medications": []}, format="json")
        self.assertEqual(r.status_code, 201, r.content)

    def test_bad_date_gives_detail(self):
        r = self.client.post("/api/logbooks", {"participant_id": "P-001", "log_date": "15/12/2026"}, format="json")
        self.assertEqual(r.status_code, 400)
        self.assertTrue(r.json()["detail"].startswith("log_date"))
