from django.contrib import admin

from core.admin import ReadOnlyAdmin

from .models import Goal, Task


@admin.register(Goal)
class GoalAdmin(ReadOnlyAdmin):
    list_display = ("title", "version", "created_at")
    search_fields = ("title",)


@admin.register(Task)
class TaskAdmin(ReadOnlyAdmin):
    list_display = ("title", "due_date", "completed_at", "version")
    search_fields = ("title",)
