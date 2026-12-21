from typing import Any
from uuid import UUID

from django.db.models import Case, F, Value, When
from django.utils import timezone

from core.services import Conflict, apply_once

from .models import Goal, Task, WorkReceipt


def write_work(request_id: UUID, change: dict[str, Any]) -> None:
    apply_once(WorkReceipt, request_id, change, _apply)


def _apply(change: dict[str, Any]) -> None:
    action = change["type"]
    if action == "createGoal":
        Goal.objects.create(title=change["title"])
        return
    if action.endswith("Goal"):
        goals = Goal.objects.filter(pk=change["id"], version=change["version"])
        if action == "updateGoal":
            if not goals.update(title=change["title"], version=F("version") + 1):
                raise Conflict()
        else:
            if not goals.exists():
                raise Conflict()
            Task.objects.filter(goal_id=change["id"]).update(goal=None, version=F("version") + 1)
            goals.delete()
        return

    if action == "deleteTask":
        if not Task.objects.filter(pk=change["id"], version=change["version"]).delete()[0]:
            raise Conflict()
        return

    task = change["task"]
    if task["goalId"] and not Goal.objects.filter(pk=task["goalId"]).exists():
        raise Conflict("Goal no longer exists.", code="goal_removed")
    fields = {"title": task["title"], "due_date": task["dueDate"], "goal_id": task["goalId"]}
    now = timezone.now()
    if action == "createTask":
        Task.objects.create(**fields, completed_at=now if task["completed"] else None)
        return

    completed_at = Case(When(completed_at__isnull=True, then=Value(now)), default=F("completed_at")) if task["completed"] else None
    if not Task.objects.filter(pk=change["id"], version=change["version"]).update(
        **fields, completed_at=completed_at, version=F("version") + 1,
    ):
        raise Conflict()
