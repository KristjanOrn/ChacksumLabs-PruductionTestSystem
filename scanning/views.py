from django.shortcuts import render
from django.contrib.auth.decorators import login_required
from django.http import HttpResponse
from django.template import loader
from .models import Devices, Scans, DeviceTypes
from testing.models import TestRuns
from users.models import Profile, Organisation
from django.db.models import OuterRef, Subquery, DateTimeField, IntegerField, BooleanField
import json
from django.core.serializers.json import DjangoJSONEncoder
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
def device_manager(request):
    device_types = DeviceTypes.objects.filter(org=request.user.profile.org).order_by('device_type')
    title = "Device Manager"
    return render(request, 'scanning/device_manager.html', {'title': title, 'device_type': device_types})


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

@login_required
def api_get_device_type_info(request, device_type):
    entry = DeviceTypes.objects.get(device_type_id=device_type)

    if entry.org == request.user.profile.org:
        device_info = {
            'name': entry.device_type,
            'lowest_id': entry.lowest_id,
            'highest_id': entry.highest_id
        }
        return HttpResponse(json.dumps(device_info))
    else:
        return HttpResponse("What are you trying??")

@login_required
def api_edit_device_type(request):

    entry = DeviceTypes.objects.get(device_type_id=request.POST['device_type'])
    if entry.org == request.user.profile.org:
        entry.device_type = request.POST['name']
        entry.lowest_id = int(request.POST['lowest_id'])
        entry.highest_id = int(request.POST['highest_id'])
        entry.save()
        return HttpResponse('ok')
    else:
        return HttpResponse('error')

@login_required
def api_add_device_type(request):

    new_device_type = DeviceTypes.objects.create(
        device_type=request.POST['name'],
        lowest_id=request.POST['lowest_id'],
        highest_id=request.POST['highest_id'],
        org=request.user.profile.org
    )
    new_device_type.save()

    return HttpResponse('ok')

@login_required
def api_get_device_types(request):
    entry = DeviceTypes.objects.filter(org=request.user.profile.org)
    devices = []
    for i in entry:
        entry_data = {
            'id': i.device_type_id,
            'name': i.device_type
        }
        devices.append(entry_data)

    return HttpResponse(json.dumps(devices,  cls=DjangoJSONEncoder))