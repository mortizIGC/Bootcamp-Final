"""Reads a scanned logbook with the Gemini API and returns the digital logbook as JSON."""
import json
import time

from django.conf import settings
from google import genai
from google.genai import types

PROMPT = """You will receive one scanned page of a handwritten DAILY MEDICATION LOGBOOK.
Read the handwriting and return ONLY a JSON object with these keys:
- "participant_id": the participant ID, for example "P-014"
- "log_date": the date in YYYY-MM-DD format
- "study_day": the study day as a number
- "wake_up_time": time the patient woke up, 24-hour format HH:MM
- "breakfast_time": time of breakfast, HH:MM
- "lunch_time": time of lunch, HH:MM
- "dinner_time": time of dinner, HH:MM
- "feeling_score": how the patient felt, a number from 1 to 5
- "medications": a list with one object per filled row of the medication table:
    {"name": "...", "dose": "...", "time_taken": "HH:MM", "taken": true or false}
  "taken" is true when "Yes" is ticked and false when "No" is ticked. Skip empty rows.
- "notes": the text written in "Notes or side effects"
Convert times like "7:30 pm" to "19:30". If a value is missing or cannot be read,
use an empty string (or null for numbers). Do not invent values.

The answer must have exactly this structure (example values):
{
  "participant_id": "P-014",
  "log_date": "2026-12-14",
  "study_day": 5,
  "wake_up_time": "06:45",
  "breakfast_time": "07:30",
  "lunch_time": "12:45",
  "dinner_time": "19:15",
  "feeling_score": 4,
  "medications": [
    {"name": "Metformin", "dose": "500 mg", "time_taken": "07:35", "taken": true},
    {"name": "Vitamin D", "dose": "1000 IU", "time_taken": "", "taken": false}
  ],
  "notes": "Felt a bit tired after lunch."
}"""


def _read_with_model(client, model, pdf_bytes, file_name):
    # show in the terminal what is sent to the API (the file bytes are not printed)
    print("\n========== REQUEST TO GEMINI API ==========")
    print("Model:", model)
    print(f"File: {file_name} | size: {len(pdf_bytes) / 1024:.1f} KB")
    print("===========================================\n")

    response = client.models.generate_content(
        model=model,
        contents=[
            types.Part.from_bytes(data=pdf_bytes, mime_type="application/pdf"),
            PROMPT,
        ],
        config=types.GenerateContentConfig(response_mime_type="application/json"),
    )
    return json.loads(response.text)


def read_logbook(pdf_bytes, file_name):
    """Tries each model twice; returns the logbook data read by the AI."""
    if not settings.GEMINI_API_KEY:
        raise RuntimeError("GEMINI_API_KEY is missing in the .env file")

    client = genai.Client(api_key=settings.GEMINI_API_KEY)
    last_error = None
    for model in settings.GEMINI_MODELS:
        for attempt in range(2):
            try:
                data = _read_with_model(client, model, pdf_bytes, file_name)
                print("Response:", json.dumps(data, ensure_ascii=False))
                return data
            except Exception as error:  # busy model, network error, invalid JSON...
                last_error = error
                print(f"{model} - attempt {attempt + 1} failed: {error}")
                time.sleep(2)
    raise RuntimeError(f"Gemini could not read the logbook: {last_error}")
