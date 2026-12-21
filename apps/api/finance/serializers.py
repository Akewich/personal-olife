from datetime import date, timedelta
from typing import Any

from rest_framework import serializers

from core.serializers import VersionedChange

from .models import Entry


class LedgerDate(serializers.DateField):
    def to_internal_value(self, value: Any) -> date:
        result = super().to_internal_value(value)
        if not 1900 <= result.year <= 9998:
            raise serializers.ValidationError("Date outside supported range.")
        return result


class LedgerQuery(serializers.Serializer):
    week = LedgerDate(required=False)
    start = LedgerDate(required=False)
    end = LedgerDate(required=False)

    def validate(self, attrs: dict[str, date]) -> dict[str, date]:
        if "week" in attrs and len(attrs) == 1:
            week = attrs["week"]
            monday = week - timedelta(days=week.weekday())
            return {"start": monday, "end": monday + timedelta(days=6)}
        if set(attrs) != {"start", "end"} or attrs["start"] > attrs["end"]:
            raise serializers.ValidationError("Provide a week or an ordered start and end.")
        return attrs


class EntryFields(serializers.Serializer):
    kind = serializers.ChoiceField(choices=["income", "expense"])
    date = LedgerDate()
    category = serializers.CharField(max_length=48)
    note = serializers.CharField(max_length=120, allow_blank=True)
    amountSatang = serializers.IntegerField(min_value=1, max_value=999_999_999)


class EntryChange(VersionedChange):
    type = serializers.ChoiceField(choices=["create", "update", "delete"])
    entry = EntryFields(required=False)

    def validate(self, attrs: dict[str, Any]) -> dict[str, Any]:
        attrs = super().validate(attrs)
        action = attrs["type"]
        result = {"type": action}
        if action != "create":
            result.update(id=attrs["id"], version=attrs["version"])
        if action != "delete":
            if "entry" not in attrs:
                raise serializers.ValidationError({"entry": "This field is required."})
            result["entry"] = attrs["entry"]
        return result


class FinanceRequest(serializers.Serializer):
    requestId = serializers.UUIDField()
    change = EntryChange()


class EntryOutput(serializers.ModelSerializer):
    date = serializers.DateField(source="booking_date")
    amountSatang = serializers.IntegerField(source="amount_satang")

    class Meta:
        model = Entry
        fields = ["id", "version", "kind", "date", "category", "note", "amountSatang"]
