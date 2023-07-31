from django.db import models
from django.contrib.auth.models import User

class Organisation(models.Model):
    name = models.CharField(max_length=30)
    no_of_licenses = models.IntegerField()

    def __str__(self):
        return f'{self.name}'
     
class Role(models.Model):
    user_role = models.CharField(max_length=20)

    def __str__(self):
        return f'{self.user_role}'

class Profile(models.Model):
    user = models.OneToOneField(User, on_delete=models.CASCADE, editable=False)
    image = models.ImageField(default='default.jpg', upload_to='profile_pics')
    org = models.ForeignKey(Organisation, on_delete=models.CASCADE)
    role = models.ForeignKey(Role, on_delete=models.CASCADE)

    def __str__(self):
        return f'{self.user.username} Profile'