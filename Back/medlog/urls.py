"""Main URLs: all the API lives under /api/."""
from django.urls import include, path

urlpatterns = [
    path("api/", include("logbooks.urls")),
]
