from typing import Any

from rest_framework import serializers

from core.serializers import VersionedChange

from .models import Goal, Task


class TaskFields(serializers.Serializer):
    title = serializers.CharField(max_length=160)
    dueDate = serializers.DateField(allow_null=True)
    goalId = serializers.UUIDField(allow_null=True)
    completed = serializers.BooleanField()


class WorkChange(VersionedChange):
    type = serializers.ChoiceField(choices=[
        "createTask", "updateTask", "deleteTask", "createGoal", "updateGoal", "deleteGoal",
    ])
    task = TaskFields(required=False)
    title = serializers.CharField(max_length=160, required=False)

    def validate(self, attrs: dict[str, Any]) -> dict[str, Any]:
        attrs = super().validate(attrs)
        action = attrs["type"]
        result = {"type": action}
        if not action.startswith("create"):
            result.update(id=attrs["id"], version=attrs["version"])
        if not action.startswith("delete"):
            field = "task" if action.endswith("Task") else "title"
            if field not in attrs:
                raise serializers.ValidationError({field: "This field is required."})
            result[field] = attrs[field]
        return result


class WorkRequest(serializers.Serializer):
    requestId = serializers.UUIDField()
    change = WorkChange()


class GoalOutput(serializers.ModelSerializer):
    class Meta:
        model = Goal
        fields = ["id", "version", "title"]


class TaskOutput(serializers.ModelSerializer):
    dueDate = serializers.DateField(source="due_date")
    goalId = serializers.UUIDField(source="goal_id")
    completedAt = serializers.DateTimeField(source="completed_at")
    completed = serializers.SerializerMethodField()

    def get_completed(self, task: Task) -> bool:
        return task.completed_at is not None

    class Meta:
        model = Task
        fields = ["id", "version", "title", "dueDate", "goalId", "completedAt", "completed"]
