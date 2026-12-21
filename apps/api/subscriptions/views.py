from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Subscription
from .serializers import SubscriptionOutput, SubscriptionRequest
from .services import write_subscription


class SubscriptionListView(APIView):
    def get(self, request: Request) -> Response:
        records = Subscription.objects.order_by("next_bill_date", "name", "id")
        return Response(SubscriptionOutput(records, many=True).data)


class SubscriptionChangeView(APIView):
    def post(self, request: Request) -> Response:
        serializer = SubscriptionRequest(data=request.data)
        serializer.is_valid(raise_exception=True)
        write_subscription(serializer.validated_data["requestId"], serializer.validated_data["change"])
        return Response(status=204)
