from django.contrib import admin

from core.admin import ReadOnlyAdmin

from .models import Entry


@admin.register(Entry)
class EntryAdmin(ReadOnlyAdmin):
    list_display = ("booking_date", "kind", "category", "amount_satang")
    list_filter = ("kind", "booking_date")
    search_fields = ("category", "note")
