from typing import Any

from rest_framework.response import Response
from rest_framework.views import exception_handler

from .services import Conflict


def handle_exception(exc: Exception, context: dict[str, Any]) -> Response | None:
    response = exception_handler(exc, context)
    if response is not None and isinstance(exc, Conflict):
        response.data = {"detail": str(exc.detail), "code": exc.get_codes()}
    return response
