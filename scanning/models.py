from django.db import models
from django.utils import timezone
from django.core.exceptions import ValidationError
from users.models import Organization


# Create your models here.

class DeviceTypes(models.Model):
    
    supported_id_types ={
        ('int', 'Integer number'),
        ('hex', 'Hexadecimal number'),
    }

    device_type_id = models.AutoField(primary_key=True)
    device_type = models.CharField(max_length = 128)
    id_type = models.CharField(max_length = 30, choices=supported_id_types)
    lowest_id = models.IntegerField()
    highest_id = models.IntegerField()
    org = models.ForeignKey(Organization, on_delete=models.CASCADE)

    class Meta:
        unique_together = ('device_type', 'org')

    def __str__(self):
        return self.device_type
    
    def __int__(self):
        return self.device_type_id
    
    def validate_id_range(self, low,high):
        if int(low) > int(high):
            raise ValidationError('Highest ID must be greater than Lowest ID, low: '+str(low)+', high: '+str(high))
    
    def clean(self):
        if self.id_type == 'int':
            self.validate_id_range(self.lowest_id, self.highest_id)

    def save(self, *args, **kwargs):
        self.clean()
        super().save(*args, **kwargs)

    
    
class DeviceStatus(models.Model):
    state_id = models.AutoField(primary_key=True)
    status  = models.CharField(max_length=40, unique=True)

    def __str__(self):
        return self.status
class Devices(models.Model):
    device_id = models.CharField(max_length=64 , editable=False)
    date_of_mfg = models.DateTimeField('date of manufacturing', default=timezone.now, editable=False)
    status = models.ForeignKey(DeviceStatus, on_delete=models.CASCADE)
    sub_assembly_id  = models.ForeignKey('self', on_delete=models.CASCADE,editable=False, null=True)
    device_type = models.ForeignKey(DeviceTypes, on_delete=models.CASCADE, editable=False)
    org = models.ForeignKey(Organization, on_delete=models.CASCADE, editable=False)

    class Meta:
        unique_together = ('device_id', 'device_type') 

    def mfg_date(self):
        return self.date_of_mfg
    
    def id(self):
        return self.device_id
    
class Scans(models.Model):
    scan_id = models.AutoField(primary_key=True)
    description = models.TextField(default='')
    date = models.DateTimeField('Date of Scan', default=timezone.now)
    devices = models.ManyToManyField(Devices)
    status = models.ForeignKey(DeviceStatus, on_delete=models.CASCADE)
    device_type = models.ForeignKey(DeviceTypes, on_delete=models.CASCADE)
    org = models.ForeignKey(Organization, on_delete=models.CASCADE, editable=False)


