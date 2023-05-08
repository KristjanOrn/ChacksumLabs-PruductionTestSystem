from django.db import models
from django.utils import timezone
from django.core.exceptions import ValidationError


# Create your models here.

class DeviceTypes(models.Model):
    device_type_id = models.AutoField(primary_key=True)
    device_type = models.CharField(max_length = 128)
    lowest_id = models.IntegerField()
    highest_id = models.IntegerField()

    def __str__(self):
        return self.device_type
    
    def __int__(self):
        return self.device_type_id
    
    def validate_id_range(self, low,high):
        if low > high:
            raise ValidationError('Highest ID must be greater than Lowest ID')
    
    def clean(self):
        self.validate_id_range(self.lowest_id, self.highest_id)

    def save(self, *args, **kwargs):
        self.clean()
        super().save(*args, **kwargs)

    
    
class DeviceStatus(models.Model):
    state_id = models.AutoField(primary_key=True)
    status  = models.CharField(max_length=40)

    def __str__(self):
        return self.status
class Devices(models.Model):
    device_id = models.IntegerField(unique=True, editable=False)
    date_of_mfg = models.DateTimeField('date of manufacturing', default=timezone.now)
    status = models.ForeignKey(DeviceStatus, on_delete=models.CASCADE)
    sub_assembly_id  = models.ForeignKey('self', on_delete=models.CASCADE, null=True)
    device_type = models.ForeignKey(DeviceTypes, on_delete=models.CASCADE)

    def mfg_date(self):
        return self.date_of_mfg
    
    def id(self):
        return self.device_id

""" class BlindsDriverPcb(models.Model):
    pcb_id = models.AutoField(primary_key=True)
    status = models.ForeignKey(DeviceStatus, on_delete=models.CASCADE)
    date_of_mfg = models.DateTimeField('Date of manufacturing', default=timezone.now)

    def mfg_date(self):
        return self.date_of_mfg

    def id(self):
        return self.pcb_id """

""" class BlindsDriver(models.Model):
    device_id = models.AutoField(primary_key=True)
    status = models.ForeignKey(DeviceStatus, on_delete=models.CASCADE)
    date_of_mfg = models.DateTimeField('date of manufacturing', default=timezone.now)
    pcb_id  = models.ForeignKey(BlindsDriverPcb, on_delete=models.CASCADE)

    def mfg_date(self):
        return self.date_of_mfg
    
    def id(self):
        return self.device_id """
    
class Scans(models.Model):
    scan_id = models.AutoField(primary_key=True)
    description = models.TextField(default='')
    date = models.DateTimeField('Date of Scann', default=timezone.now)
    devices = models.TextField(default='')
    status = models.ForeignKey(DeviceStatus, on_delete=models.CASCADE)
    device_type = models.ForeignKey(DeviceTypes, on_delete=models.CASCADE)


