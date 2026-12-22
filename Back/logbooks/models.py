"""Database tables in Neon: one logbook has many medications (one-to-many)."""
from django.db import models


class Logbook(models.Model):
    """One reviewed logbook page (one day of one participant)."""

    participant_id = models.CharField(max_length=50)
    log_date = models.DateField(null=True, blank=True)
    study_day = models.IntegerField(null=True, blank=True)
    wake_up_time = models.CharField(max_length=5, blank=True, default="")  # "HH:MM"
    breakfast_time = models.CharField(max_length=5, blank=True, default="")
    lunch_time = models.CharField(max_length=5, blank=True, default="")
    dinner_time = models.CharField(max_length=5, blank=True, default="")
    feeling_score = models.IntegerField(null=True, blank=True)  # 1 to 5
    notes = models.TextField(blank=True, default="")
    file_name = models.CharField(max_length=255, blank=True, default="")
    reviewed_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "logbooks"
        ordering = ["-reviewed_at"]


class Medication(models.Model):
    """One row of the medication table of a logbook."""

    logbook = models.ForeignKey(Logbook, related_name="medications", on_delete=models.CASCADE)
    position = models.IntegerField(default=0)  # keeps the order of the paper table
    name = models.CharField(max_length=120, blank=True, default="")
    dose = models.CharField(max_length=60, blank=True, default="")
    time_taken = models.CharField(max_length=5, blank=True, default="")
    taken = models.BooleanField(default=False)

    class Meta:
        db_table = "medications"
        ordering = ["position"]
