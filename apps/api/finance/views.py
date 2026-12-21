from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Entry
from .serializers import EntryOutput, FinanceRequest, LedgerQuery
from .services import write_entry


class LedgerView(APIView):
    def get(self, request: Request) -> Response:
        serializer = LedgerQuery(data=request.query_params)
        serializer.is_valid(raise_exception=True)
        dates = serializer.validated_data
        entries = Entry.objects.filter(booking_date__range=(dates["start"], dates["end"]))
        return Response(EntryOutput(entries.order_by("-booking_date", "-created_at", "id"), many=True).data)


class FinanceChangeView(APIView):
    def post(self, request: Request) -> Response:
        serializer = FinanceRequest(data=request.data)
        serializer.is_valid(raise_exception=True)
        write_entry(serializer.validated_data["requestId"], serializer.validated_data["change"])
        return Response(status=204)
