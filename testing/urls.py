from django.urls import path
from . import views

app_name="testing"
urlpatterns = [
    path('', views.test_runner, name='index'),
    path('device_test_list/', views.device_test_list, name='device_test_list'),
    path('config_manager', views.config_manager, name='config_manager'),
    path('api/device-add', views.api_device_add, name='api_device_add'),
    path('api/get_latest_config/<int:device>', views.api_get_latest_test_conf, name='api_get_test_conf'),
    path('api/report/<int:id>', views.api_get_test_report, name='api_get_test_report'),
    path('api/get_new_id', views.api_get_new_id, name='api_get_new_id'),
    path('api/get_config_history/<int:device_type_id>', views.api_get_device_test_conf_history, name='api_config_history'),
    path('api/get_config_by_id/<int:config_id>', views.api_get_test_conf_by_id, name='api_get_test_conf_by_id'),
    path('api/save_test_config', views.api_save_test_conf, name='api_save_test_config'),    
    path('api/save_new_test_config', views.api_save_new_test_conf, name='api_save_new_test_config'),    
    path('api/is_conf_released/<int:config_id>', views.api_is_conf_released, name='api_is_conf_released'),    
    path('api/release_config', views.api_release_config, name='api_release_config'),    
]
