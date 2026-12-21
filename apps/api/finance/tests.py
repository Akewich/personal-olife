from datetime import date

from django.test import TestCase
from rest_framework.test import APIRequestFactory

from .models import Entry
from .views import LedgerView


class LedgerRangeTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        for day in ("2026-12-26", "2026-12-27", "2026-12-28", "2027-01-01", "2027-01-02"):
            Entry.objects.create(booking_date=date.fromisoformat(day), kind="expense",
                                 amount_satang=1500, category="Food")

    def ledger(self, **params):
        request = APIRequestFactory().get("/", params)
        return LedgerView.as_view(authentication_classes=[], permission_classes=[])(request)

    def test_inclusive_range_across_weeks(self):
        response = self.ledger(start="2026-12-27", end="2027-01-01")
        self.assertEqual(response.status_code, 200)
        self.assertEqual([row["date"] for row in response.data], ["2027-01-01", "2026-12-28", "2026-12-27"])

    def test_single_day_and_legacy_week(self):
        day = "2026-12-27"
        self.assertEqual([row["date"] for row in self.ledger(start=day, end=day).data], [day])
        self.assertEqual(len(self.ledger(week=day).data), 2)

    def test_bad_ranges(self):
        for query in ({}, {"start": "2026-12-27"}, {"start": "2026-12-28", "end": "2026-12-27"},
                      {"week": "2026-12-27", "start": "2026-12-27", "end": "2026-12-28"}):
            self.assertEqual(self.ledger(**query).status_code, 400)
