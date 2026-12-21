from typing import Any
from uuid import UUID

from django.db.models import F

from core.services import Conflict, apply_once

from .models import Entry, FinanceReceipt


def write_entry(request_id: UUID, change: dict[str, Any]) -> None:
    apply_once(FinanceReceipt, request_id, change, _apply)


def _apply(change: dict[str, Any]) -> None:
    if change["type"] == "delete":
        if not Entry.objects.filter(pk=change["id"], version=change["version"]).delete()[0]:
            raise Conflict()
        return

    entry = change["entry"]
    fields = {
        "kind": entry["kind"], "booking_date": entry["date"], "category": entry["category"],
        "note": entry["note"], "amount_satang": entry["amountSatang"],
    }
    if change["type"] == "create":
        Entry.objects.create(**fields)
        return
    if not Entry.objects.filter(pk=change["id"], version=change["version"]).update(
        **fields, version=F("version") + 1,
    ):
        raise Conflict()
