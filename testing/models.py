from django.db import models
from django.utils import timezone
from scanning.models import DeviceTypes, Devices
import scanning

# Create your models here.

class TestConfig(models.Model):
    config_id = models.AutoField(primary_key=True)
    device_type = models.ForeignKey(DeviceTypes,  on_delete=models.CASCADE)
    config = models.TextField()
    updated = models.DateTimeField()
    revision = models.IntegerField()
    
    def __int__(self):
        return self.revision
    

class TestRuns(models.Model):
    test_id = models.AutoField(primary_key=True)
    device_id = models.ForeignKey(Devices, on_delete=models.CASCADE)
    test_date = models.DateTimeField(default=timezone.now)
    report = models.TextField(default='')
    results = models.BooleanField(default=False)
    device_type = models.ForeignKey(DeviceTypes, on_delete=models.CASCADE)
    test_conf_rev = models.ForeignKey(TestConfig, on_delete=models.CASCADE, default=1)

""" class PcbTest(models.Model):
    test_id = models.AutoField(primary_key=True)
    pcb_id = models.ForeignKey('scanning.BlindsDriverPcb', on_delete=models.CASCADE)
    test_date = models.DateTimeField(default=timezone.now)
    report = models.TextField()
    results = models.BooleanField()
    test_conf_rev = models.ForeignKey(TestConfig, on_delete=models.CASCADE, default=1)
    """ 

""" class DeviceTest(models.Model):
    test_id = models.AutoField(primary_key=True)
    device_id = models.ForeignKey('scanning.BlindsDriver', on_delete=models.CASCADE)
    test_date = models.DateTimeField(default=timezone.now)
    report = models.TextField(default='')
    results = models.BooleanField(default=False)
    test_conf_rev = models.ForeignKey(TestConfig, on_delete=models.CASCADE, default=1) """