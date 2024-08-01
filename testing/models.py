from django.db import models
from django.utils import timezone
from scanning.models import DeviceTypes, Devices
from django.contrib.auth.models import User
from users.models import Organization

# Create your models here.

class TestConfig(models.Model):
    config_id = models.AutoField(primary_key=True)
    name = models.CharField(max_length=30, editable=False)
    changelog = models.TextField()
    device_type = models.ForeignKey(DeviceTypes,  on_delete=models.CASCADE, editable=False)
    config = models.TextField()
    json_commands = models.TextField(default="")
    updated = models.DateTimeField()
    revision = models.IntegerField()
    org = models.ForeignKey(Organization, on_delete=models.CASCADE, editable=False)
    developer = models.ManyToManyField(User)
    
    def __str__(self):
        return self.name

class TestRuns(models.Model):
    test_id = models.AutoField(primary_key=True)
    device_id = models.ForeignKey(Devices, on_delete=models.CASCADE )
    test_date = models.DateTimeField(default=timezone.now, editable=False)
    report = models.TextField(default=''  )
    results = models.BooleanField(default=False)
    device_type = models.ForeignKey(DeviceTypes, on_delete=models.CASCADE)
    test_conf_rev = models.ForeignKey(TestConfig, on_delete=models.CASCADE, default=0)
    org = models.ForeignKey(Organization, on_delete=models.CASCADE)
    tester = models.ForeignKey(User, on_delete=models.CASCADE)

    def __str__(self):
        return str(self.test_id)