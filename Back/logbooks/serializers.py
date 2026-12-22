"""Converts logbooks between JSON and database rows, and cleans the values."""
import re

from rest_framework import serializers

from .models import Logbook, Medication


def clean_time(value):
    """'7:35' -> '07:35'; anything that is not a valid time -> ''."""
    match = re.fullmatch(r"\s*(\d{1,2}):(\d{2})\s*", str(value or ""))
    if not match:
        return ""
    hours, minutes = int(match[1]), int(match[2])
    return f"{hours:02d}:{minutes:02d}" if hours < 24 and minutes < 60 else ""


def clean_logbook(data):
    """Prepares the data (from the AI or the form) before validating it."""
    data = dict(data)
    for key in ("log_date", "study_day", "feeling_score"):
        if data.get(key) in ("", None):
            data[key] = None
    if data.get("feeling_score") is not None:
        try:
            score = int(data["feeling_score"])
            data["feeling_score"] = score if 1 <= score <= 5 else None
        except (TypeError, ValueError):
            data["feeling_score"] = None
    for key in ("wake_up_time", "breakfast_time", "lunch_time", "dinner_time"):
        data[key] = clean_time(data.get(key))
    for key in ("participant_id", "notes", "file_name"):
        data[key] = data.get(key) or ""
    data["medications"] = [
        {
            "name": m.get("name") or "",
            "dose": m.get("dose") or "",
            "time_taken": clean_time(m.get("time_taken")),
            "taken": bool(m.get("taken")),
        }
        for m in (data.get("medications") or [])
    ]
    return data


class MedicationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Medication
        fields = ["name", "dose", "time_taken", "taken"]


class LogbookSerializer(serializers.ModelSerializer):
    medications = MedicationSerializer(many=True, required=False)

    class Meta:
        model = Logbook
        fields = [
            "id", "participant_id", "log_date", "study_day",
            "wake_up_time", "breakfast_time", "lunch_time", "dinner_time",
            "feeling_score", "medications", "notes", "file_name", "reviewed_at",
        ]
        read_only_fields = ["id", "reviewed_at"]
        extra_kwargs = {"participant_id": {"allow_blank": True}}

    def to_internal_value(self, data):
        return super().to_internal_value(clean_logbook(data))

    def create(self, validated_data):
        """Saves the logbook and its medications in the same order as the paper."""
        medications = validated_data.pop("medications", [])
        logbook = Logbook.objects.create(**validated_data)
        Medication.objects.bulk_create(
            Medication(logbook=logbook, position=i, **med) for i, med in enumerate(medications)
        )
        return logbook
