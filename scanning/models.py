from django.db import models
from django.utils import timezone

# Create your models here.
class DeviceStatus(models.Model):
    state_id = models.AutoField(primary_key=True)
    status  = models.CharField(max_length=40)

    def __str__(self):
        return self.status
    

class BlindsDriverPcb(models.Model):
    pcb_id = models.AutoField(primary_key=True)
    status = models.ForeignKey(DeviceStatus, on_delete=models.CASCADE)
    date_of_mfg = models.DateTimeField('Date of manufacturing', default=timezone.now)

    def mfg_date(self):
        return self.date_of_mfg

    def id(self):
        return self.pcb_id

class BlindsDriver(models.Model):
    device_id = models.AutoField(primary_key=True)
    status = models.ForeignKey(DeviceStatus, on_delete=models.CASCADE)
    date_of_mfg = models.DateTimeField('date of manufacturing', default=timezone.now)
    pcb_id  = models.ForeignKey(BlindsDriverPcb, on_delete=models.CASCADE)

    def mfg_date(self):
        return self.date_of_mfg
    
    def id(self):
        return self.device_id
