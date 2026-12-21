from django.urls import path

from .views import LoginView, SessionView

urlpatterns = [path("login/", LoginView.as_view()), path("session/", SessionView.as_view())]
