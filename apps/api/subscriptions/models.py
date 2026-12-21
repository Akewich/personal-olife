import uuid

from django.db import models


class Subscription(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    name = models.CharField(max_length=120)
    amount_satang = models.PositiveIntegerField()
    cycle = models.CharField(max_length=7, choices=[("monthly", "Monthly"), ("yearly", "Yearly")])
    next_bill_date = models.DateField(db_index=True)
    version = models.PositiveIntegerField(default=1)

    class Meta:
        constraints = [
            models.CheckConstraint(
                condition=models.Q(amount_satang__gte=1, amount_satang__lte=999_999_999),
                name="subscription_amount",
            ),
            models.CheckConstraint(
                condition=models.Q(cycle__in=["monthly", "yearly"]),
                name="subscription_cycle",
            ),
        ]


class SubscriptionReceipt(models.Model):
    id = models.UUIDField(primary_key=True)
    fingerprint = models.TextField()
