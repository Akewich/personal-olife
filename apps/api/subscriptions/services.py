from typing import Any
from uuid import UUID

from django.db.models import F

from core.services import Conflict, apply_once

from .models import Subscription, SubscriptionReceipt


def write_subscription(request_id: UUID, change: dict[str, Any]) -> None:
    apply_once(SubscriptionReceipt, request_id, change, _apply)


def _apply(change: dict[str, Any]) -> None:
    action = change["type"]
    if action == "create":
        Subscription.objects.create(**change["subscription"])
        return

    records = Subscription.objects.filter(pk=change["id"], version=change["version"])
    if action == "delete":
        affected, _ = records.delete()
    else:
        affected = records.update(**change["subscription"], version=F("version") + 1)
    if not affected:
        raise Conflict()
