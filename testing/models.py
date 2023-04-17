from django.db import models
from django.utils import timezone
import scanning

# Create your models here.

class PcbTest(models.Model):
    test_id = models.AutoField(primary_key=True)
    pcb_id = models.ForeignKey('scanning.BlindsDriverPcb', on_delete=models.CASCADE)
    test_date = models.DateTimeField(default=timezone.now)
    report = models.TextField()
    results = models.BooleanField()
    

class DeviceTest(models.Model):
    test_id = models.AutoField(primary_key=True)
    device_id = models.ForeignKey('scanning.BlindsDriver', on_delete=models.CASCADE)
    test_date = models.DateTimeField(default=timezone.now)
    report = models.TextField(default='')
    results = models.BooleanField(default=False)