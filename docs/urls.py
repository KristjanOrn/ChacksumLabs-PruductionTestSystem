from django.urls import path
from . import views

app_name = "scanning"
urlpatterns = [
    #path('', views.index, name='index'),
    path('', views.user_guide, name='user_guide'),
]