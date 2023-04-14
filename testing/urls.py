from django.urls import path
from . import views

app_name="testing"
urlpatterns = [
    path('device_test_list/', views.device_test_list, name='device_test_list'),
    path('pcb_test_list/', views.pcb_test_list, name='pcb_test_list'),
    path('', views.test_runner, name='index')
]
