from django.db import models
from django.utils import timezone
from scanning.models import DeviceTypes, Devices
from django.contrib.auth.models import User
from users.models import Organisation

# Create your models here.

class TestConfig(models.Model):
    config_id = models.AutoField(primary_key=True)
    device_type = models.ForeignKey(DeviceTypes,  on_delete=models.CASCADE)
    config = models.TextField()
    updated = models.DateTimeField()
    revision = models.IntegerField()
    org = models.ForeignKey(Organisation, on_delete=models.CASCADE, null=True)
    draft = models.BooleanField(default=False)
    
    def __int__(self):
        return self.revision

class ReleaseConfig(models.Model):
    device_type = models.ForeignKey(DeviceTypes, on_delete=models.CASCADE)
    config_revision = models.ForeignKey(TestConfig, on_delete=models.CASCADE)

class TestRuns(models.Model):
    test_id = models.AutoField(primary_key=True)
    device_id = models.ForeignKey(Devices, on_delete=models.CASCADE)
    test_date = models.DateTimeField(default=timezone.now)
    report = models.TextField(default='')
    results = models.BooleanField(default=False)
    device_type = models.ForeignKey(DeviceTypes, on_delete=models.CASCADE)
    test_conf_rev = models.ForeignKey(TestConfig, on_delete=models.CASCADE, default=1)
    org = models.ForeignKey(Organisation, on_delete=models.CASCADE, null=True)
    tester = models.ForeignKey(User, on_delete=models.CASCADE, null=True)