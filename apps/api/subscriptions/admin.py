from django.contrib import admin

from core.admin import ReadOnlyAdmin

from .models import Subscription


@admin.register(Subscription)
class SubscriptionAdmin(ReadOnlyAdmin):
    list_display = ("name", "next_bill_date", "cycle", "amount_satang")
    search_fields = ("name",)
