from django.contrib import admin
from .models import BlindsDriver, BlindsDriverPcb, DeviceStatus

# Register your models here.
admin.site.register(DeviceStatus)
admin.site.register(BlindsDriver)
admin.site.register(BlindsDriverPcb)