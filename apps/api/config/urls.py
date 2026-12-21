from django.contrib import admin
from django.urls import include, path

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/v1/auth/", include("authen.urls")),
    path("api/v1/work/", include("work.urls")),
    path("api/v1/finance/", include("finance.urls")),
    path("api/v1/subscriptions/", include("subscriptions.urls")),
]
