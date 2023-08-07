from django.db import models
from django.utils import timezone
from django.contrib.auth.models import User

# Create your models here.

class BugReports(models.Model):
    title = models.CharField(max_length=100)
    report = models.TextField()
    status = models.CharField(max_length=20,choices=[
        ('Submitted', 'Submitted'),
        ('In Progress', 'In Progress'),
        ('Fixed', 'Fixed'), 
    ])
    date = models.DateTimeField(default=timezone.now, editable=False)
    user = models.ForeignKey(User, on_delete=models.CASCADE)

    def __str__(self):
        return self.title