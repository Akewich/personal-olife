from typing import Any

from rest_framework import serializers

from core.serializers import VersionedChange

from .models import Subscription


class SubscriptionFields(serializers.Serializer):
    name = serializers.CharField(max_length=120)
    amountSatang = serializers.IntegerField(min_value=1, max_value=999_999_999, source="amount_satang")
    cycle = serializers.ChoiceField(choices=["monthly", "yearly"])
    nextBillDate = serializers.DateField(source="next_bill_date")


class SubscriptionChange(VersionedChange):
    type = serializers.ChoiceField(choices=["create", "update", "delete"])
    subscription = SubscriptionFields(required=False)

    def validate(self, attrs: dict[str, Any]) -> dict[str, Any]:
        attrs = super().validate(attrs)
        if attrs["type"] != "delete" and "subscription" not in attrs:
            raise serializers.ValidationError({"subscription": "This field is required."})
        return attrs


class SubscriptionRequest(serializers.Serializer):
    requestId = serializers.UUIDField()
    change = SubscriptionChange()


class SubscriptionOutput(serializers.ModelSerializer):
    amountSatang = serializers.IntegerField(source="amount_satang")
    nextBillDate = serializers.DateField(source="next_bill_date")

    class Meta:
        model = Subscription
        fields = ["id", "name", "amountSatang", "cycle", "nextBillDate", "version"]
