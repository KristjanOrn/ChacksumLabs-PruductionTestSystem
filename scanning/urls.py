from django.urls import path
from . import views

app_name = "scanning"
urlpatterns = [
    #path('', views.index, name='index'),
    path('device_list/', views.device_list, name='device_list'),
    path('scanner/', views.scanner, name='scanner'),
    path('device_manager/', views.device_manager, name='device_manager'),
    path('api/get_device_type_info/<int:device_type>', views.api_get_device_type_info, name='api_get_device_type_info'),    
]