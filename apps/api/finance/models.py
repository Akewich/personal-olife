import uuid

from django.db import models


class Entry(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    version = models.PositiveIntegerField(default=1)
    kind = models.CharField(max_length=7, choices=[("income", "Income"), ("expense", "Expense")])
    booking_date = models.DateField()
    category = models.CharField(max_length=48)
    note = models.CharField(max_length=120, blank=True)
    amount_satang = models.PositiveIntegerField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "finance_entries"
        indexes = [models.Index(fields=["-booking_date", "-created_at", "id"], name="finance_entries_week_idx")]
        constraints = [
            models.CheckConstraint(condition=models.Q(kind__in=["income", "expense"]), name="finance_entry_kind"),
            models.CheckConstraint(
                condition=models.Q(amount_satang__gte=1, amount_satang__lte=999_999_999),
                name="finance_entry_amount",
            ),
        ]


class FinanceReceipt(models.Model):
    id = models.UUIDField(primary_key=True)
    fingerprint = models.TextField()

    class Meta:
        db_table = "finance_change_receipts"
