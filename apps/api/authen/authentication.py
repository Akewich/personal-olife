import hmac
import re
import time
from dataclasses import dataclass
from uuid import uuid4

from django.conf import settings
from rest_framework.authentication import BaseAuthentication, get_authorization_header
from rest_framework.exceptions import AuthenticationFailed
from rest_framework.request import Request

SESSION_SECONDS = 12 * 60 * 60
TOKEN = re.compile(r"([0-9a-f-]{36})\.(\d{13})\.([0-9a-f]{64})", re.ASCII)


def _sign(value: str) -> str:
    return hmac.digest(settings.SECRET_KEY.encode(), value.encode(), "sha256").hex()


def make_token() -> str:
    expires = int((time.time() + SESSION_SECONDS) * 1000)
    value = f"{uuid4()}.{expires}"
    return f"{value}.{_sign(value)}"


@dataclass(frozen=True)
class Owner:
    is_authenticated: bool = True


class OwnerAuthentication(BaseAuthentication):
    def authenticate_header(self, request: Request) -> str:
        return "Bearer"

    def authenticate(self, request: Request) -> tuple[Owner, str] | None:
        header = get_authorization_header(request).split()
        if not header:
            return None
        token = header[1].decode("ascii", errors="replace") if len(header) == 2 else ""
        match = TOKEN.fullmatch(token)
        if header[0].lower() != b"bearer" or not match:
            raise AuthenticationFailed("Invalid session.")
        nonce, expires, signature = match.groups()
        if int(expires) <= time.time() * 1000 or not hmac.compare_digest(signature, _sign(f"{nonce}.{expires}")):
            raise AuthenticationFailed("Invalid session.")
        return Owner(), token
