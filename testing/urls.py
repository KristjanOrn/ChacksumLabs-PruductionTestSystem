from django.urls import path
from . import views

urlpatterns = [
    path('device_test_list/', views.device_test_list, name='device test list'),
    path('pcb_test_list/', views.pcb_test_list, name='pcb test list')
]