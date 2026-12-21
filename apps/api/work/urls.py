from django.urls import path

from .views import WorkChangeView, WorkspaceView

urlpatterns = [path("", WorkspaceView.as_view()), path("changes/", WorkChangeView.as_view())]
