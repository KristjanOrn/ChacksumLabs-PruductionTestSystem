from django.contrib import admin
from .models import Devices, DeviceStatus, Scans, DeviceTypes

# Register your models here.
admin.site.register(DeviceStatus)
admin.site.register(Devices)
admin.site.register(Scans)
admin.site.register(DeviceTypes)