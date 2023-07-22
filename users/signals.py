from django.db.models.signals import post_save
from django.contrib.auth.models import User
from django.dispatch import receiver
from .models import Profile
from .models import Role
from .models import Organisation

@receiver(post_save, sender=User)
def create_profile(sender, instance, created, **kwargs):
    if created:

        if not Role.objects.filter(user_role='Developer').exists():
            status = Role.objects.create(user_role='Developer')
            status.save()
        
        if not Organisation.objects.filter(name='NoOrgSelected').exists():
            status = Organisation.objects.create(name='NoOrgSelected',no_of_licenses=0)
            status.save()

        Profile.objects.create(
            user=instance,
            org= Organisation.objects.get(name="NoOrgSelected"),
            role=Role.objects.get(user_role="Developer")
        )

@receiver(post_save, sender=User)
def save_profile(sender, instance, **kwargs):
    instance.profile.save()