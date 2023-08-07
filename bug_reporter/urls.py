from django.urls import path
from . import views

app_name="bug_reporter"
urlpatterns = [
    path('', views.index, name='index'),
    path('api/save_bug_report', views.api_save_bug_report, name='api_save_bug_report'),
]
