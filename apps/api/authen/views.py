import hmac

from django.conf import settings
from rest_framework import serializers
from rest_framework.permissions import AllowAny
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.throttling import SimpleRateThrottle
from rest_framework.views import APIView

from .authentication import make_token


class LoginSerializer(serializers.Serializer):
    password = serializers.CharField(trim_whitespace=False, max_length=4096)


class LoginThrottle(SimpleRateThrottle):
    rate = "10/min"

    def get_cache_key(self, request: Request, view: APIView) -> str:
        return "olife-owner-login"


class LoginView(APIView):
    authentication_classes = []
    permission_classes = [AllowAny]
    throttle_classes = [LoginThrottle]

    def post(self, request: Request) -> Response:
        serializer = LoginSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        password = serializer.validated_data["password"]
        if not hmac.compare_digest(password.encode(), settings.OWNER_PASSWORD.encode()):
            return Response({"detail": "Invalid credentials."}, status=401)
        return Response({"token": make_token()}, headers={"Cache-Control": "no-store"})


class SessionView(APIView):
    def get(self, request: Request) -> Response:
        return Response(status=204, headers={"Cache-Control": "no-store"})
