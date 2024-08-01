from django.contrib import admin
from .models import Profile, Organization, Role

# Register your models here.
admin.site.register(Profile)
admin.site.register(Organization)
admin.site.register(Role)
