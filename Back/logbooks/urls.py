from django.urls import path

from . import views

urlpatterns = [
    path("health", views.health),
    path("logbooks/digitize", views.digitize),
    path("logbooks", views.logbook_list),
    path("logbooks/<int:logbook_id>", views.logbook_detail),
]
