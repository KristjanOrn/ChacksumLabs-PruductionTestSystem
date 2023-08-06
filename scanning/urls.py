from django.urls import path
from . import views

app_name = "scanning"
urlpatterns = [
    #path('', views.index, name='index'),
    path('device_list/', views.device_list, name='device_list'),
    path('scanner/', views.scanner, name='scanner'),
]