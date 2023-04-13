from django.urls import path
from . import views

urlpatterns = [
    path('', views.index, name='index'),
    path('device_list/', views.device_list, name='detail'),
    path('pcb_list/', views.pcb_list, name='detail')
]