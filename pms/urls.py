"""pms URL Configuration

The `urlpatterns` list routes URLs to views. For more information please see:
    https://docs.djangoproject.com/en/4.1/topics/http/urls/
Examples:
Function views
    1. Add an import:  from my_app import views
    2. Add a URL to urlpatterns:  path('', views.home, name='home')
Class-based views
    1. Add an import:  from other_app.views import Home
    2. Add a URL to urlpatterns:  path('', Home.as_view(), name='home')
Including another URLconf
    1. Import the include() function: from django.urls import include, path
    2. Add a URL to urlpatterns:  path('blog/', include('blog.urls'))
"""
from django.contrib import admin
from django.urls import path,include
from django.contrib.auth import views as auth_view
from django.conf.urls.static import static
from django.conf import settings
from . import views as pms_views
from django.conf.urls import handler404

urlpatterns = [
    path('admin/', admin.site.urls),
    path('', include('landing_page.urls', namespace="landing_page")),
    #path('', pms_views.index, name="index"),
    path('login/', auth_view.LoginView.as_view(template_name='login.html'), name='login'),
    path('logout/', auth_view.LogoutView.as_view(next_page='/login'), name='logout'),
    path('404notfound', pms_views.page_not_found, name="404notfound"),
    path('scanning/', include('scanning.urls', namespace="scanning")),
    path('testing/', include('testing.urls', namespace="testing")),
    path('users/', include('users.urls', namespace="users")),
    path('bug_reporter/', include('bug_reporter.urls', namespace="bug_reporter")),    
    path('docs/', include('docs.urls', namespace="docs")),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
