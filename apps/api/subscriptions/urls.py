from django.urls import path

from .views import SubscriptionChangeView, SubscriptionListView

urlpatterns = [
    path("", SubscriptionListView.as_view()),
    path("changes/", SubscriptionChangeView.as_view()),
]
