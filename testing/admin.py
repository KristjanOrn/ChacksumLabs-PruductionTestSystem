from django.contrib import admin
from .models import PcbTest,DeviceTest, TestConfig

# Register your models here.
admin.site.register(PcbTest)
admin.site.register(DeviceTest)
admin.site.register(TestConfig)
