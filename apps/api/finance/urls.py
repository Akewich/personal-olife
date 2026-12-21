from django.urls import path

from .views import FinanceChangeView, LedgerView

urlpatterns = [path("", LedgerView.as_view()), path("changes/", FinanceChangeView.as_view())]
