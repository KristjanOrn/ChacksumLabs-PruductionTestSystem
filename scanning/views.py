from django.shortcuts import render
from django.contrib.auth.decorators import login_required
from django.http import HttpResponse
from django.template import loader
from .models import Devices, Scans
from testing.models import TestRuns
from users.models import Profile, Organisation
from django.db.models import OuterRef, Subquery, DateTimeField, IntegerField, BooleanField
from django.contrib.auth.models import User
# Create your views here.

@login_required
def index(request):
    scans = Scans.objects.all()
    title = 'Scanner'
    context = {
        'scanns': scans,
        'title': title,
    }
    return render(request, 'scanning/index.html', context)

@login_required
def scanner(request):
    return render(request, 'scanning/scanner.html', {})

@login_required
def device_list(request):
    latest = TestRuns.objects.filter(device_id=OuterRef('pk')
                    )[:1]

    devices = Devices.objects.filter(org=request.user.profile.org).annotate(
        test_id=Subquery(latest.values('test_id'), output_field=IntegerField()),
        results=Subquery(latest.values('results'), output_field=BooleanField()),
        test_date=Subquery(latest.values('test_date'), output_field=DateTimeField())
    ).order_by('-test_date')
    template = loader.get_template('scanning/device_list.html')
    title = "Device List"
    context = {
        'devices': devices,
        'title' : title,
    }
    return HttpResponse(template.render(context, request))
