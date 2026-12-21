from collections.abc import Callable
from datetime import date
from hashlib import sha256
import json
from typing import Any
from uuid import UUID

from django.db import connection, models, transaction
from rest_framework.exceptions import APIException


class Conflict(APIException):
    status_code = 409
    default_detail = "The record has changed."
    default_code = "stale"


def apply_once(
    receipt_model: type[models.Model],
    request_id: UUID,
    change: dict[str, Any],
    operation: Callable[[dict[str, Any]], None],
) -> None:
    # Keep compatibility with receipts written by the previous TypeScript service.
    fingerprint = sha256(json.dumps(change, ensure_ascii=False, separators=(",", ":"), default=_json_scalar).encode()).hexdigest()
    with transaction.atomic():
        with connection.cursor() as cursor:
            cursor.execute("SELECT pg_advisory_xact_lock(%s, %s)", (15012, 2))
        receipt = receipt_model.objects.filter(pk=request_id).first()
        if receipt:
            if receipt.fingerprint != fingerprint:
                raise Conflict("Request ID already used.", code="replay")
            return
        operation(change)
        receipt_model.objects.create(pk=request_id, fingerprint=fingerprint)


def _json_scalar(value: date | UUID) -> str:
    return str(value)
