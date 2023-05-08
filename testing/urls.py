from django.urls import path
from . import views

app_name="testing"
urlpatterns = [
    path('device_test_list/', views.device_test_list, name='device_test_list'),
    #path('pcb_test_list/', views.pcb_test_list, name='pcb_test_list'),
    path('', views.test_runner, name='index'),
    path('api/device-add', views.api_device_add, name='api_device_add'),
    #path('api/pcb-add', views.api_pcb_add, name='api_pcb_add'),
    path('api/config/<int:device>', views.api_get_test_conf, name='api_get_test_conf'),
    path('api/get_new_id', views.api_get_new_id, name='api_get_new_id')
]
