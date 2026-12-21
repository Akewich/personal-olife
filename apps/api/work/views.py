from django.db.models import Case, F, Value, When
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Goal, Task
from .serializers import GoalOutput, TaskOutput, WorkRequest
from .services import write_work


class WorkspaceView(APIView):
    def get(self, request: Request) -> Response:
        tasks = Task.objects.order_by(
            Case(When(completed_at__isnull=True, then=Value(0)), default=Value(1)),
            F("due_date").asc(nulls_last=True), "-created_at", "id",
        )
        return Response({
            "goals": GoalOutput(Goal.objects.order_by("-created_at", "id"), many=True).data,
            "tasks": TaskOutput(tasks, many=True).data,
        })


class WorkChangeView(APIView):
    def post(self, request: Request) -> Response:
        serializer = WorkRequest(data=request.data)
        serializer.is_valid(raise_exception=True)
        write_work(serializer.validated_data["requestId"], serializer.validated_data["change"])
        return Response(status=204)
