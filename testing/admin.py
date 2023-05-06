from django.contrib import admin
from .models import TestRuns, TestConfig

# Register your models here.
admin.site.register(TestRuns)
admin.site.register(TestConfig)
