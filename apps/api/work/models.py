import uuid

from django.db import models


class Goal(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    title = models.CharField(max_length=160)
    version = models.PositiveIntegerField(default=1)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "goals"


class Task(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    title = models.CharField(max_length=160)
    version = models.PositiveIntegerField(default=1)
    due_date = models.DateField(null=True)
    goal = models.ForeignKey(Goal, null=True, on_delete=models.SET_NULL)
    completed_at = models.DateTimeField(null=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "tasks"


class WorkReceipt(models.Model):
    id = models.UUIDField(primary_key=True)
    fingerprint = models.TextField()

    class Meta:
        db_table = "work_change_receipts"
