from django.contrib import admin
from .models import Profile, Organisation, Role

# Register your models here.
admin.site.register(Profile)
admin.site.register(Organisation)
admin.site.register(Role)
