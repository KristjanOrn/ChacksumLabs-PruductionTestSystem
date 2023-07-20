from django.urls import path
from . import views
from django.conf.urls.static import static
from django.conf import settings

app_name="users"

urlpatterns = [
    path('', views.profile, name='index'),
    path('profile', views.profile, name='profile')
]


if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, dockument_root=settings.MEDIA_ROOT)