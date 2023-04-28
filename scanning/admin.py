from django.contrib import admin
from .models import BlindsDriver, BlindsDriverPcb, DeviceStatus, Scans, DeviceTypes

# Register your models here.
admin.site.register(DeviceStatus)
admin.site.register(BlindsDriver)
admin.site.register(BlindsDriverPcb)
admin.site.register(Scans)
admin.site.register(DeviceTypes)