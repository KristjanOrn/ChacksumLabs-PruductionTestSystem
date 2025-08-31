from django.shortcuts import render
from django.contrib.auth.decorators import login_required
from django.http import HttpResponse
from django.template import loader
from .models import Devices, Scans, DeviceTypes
from testing.models import TestRuns
from users.models import Profile, Organization
from django.db.models import OuterRef, Subquery, DateTimeField, IntegerField, BooleanField
import json
from django.core.serializers.json import DjangoJSONEncoder
from django.http import JsonResponse
# Create your views here.

@login_required
def index(request):
    scans = Scans.objects.all()
    title = 'Scanner'
    context = {
        'scans': scans,
        'title': title,
    }
    return render(request, 'scanning/index.html', context)

@login_required
def scanner(request):
    return render(request, 'scanning/scanner.html', {})

@login_required
def device_manager(request):
    # Get device types for the user's organization
    device_types = DeviceTypes.objects.filter(
        org=request.user.profile.org
    ).order_by('device_type')
    
    # Convert ID_TYPE_CHOICES to a list of dicts
    id_types = [{"value": value, "label": label} for value, label in DeviceTypes.supported_id_types]
    
    title = "Device Manager"
    context = {
        'title': title,
        'device_type': device_types,
        'id_type': id_types
    }
    
    return render(request, 'scanning/device_manager.html', context)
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
            'id_type': entry.id_type,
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
        entry.id_type=request.POST['id_type']
        entry.lowest_id = int(request.POST['lowest_id'])
        entry.highest_id = int(request.POST['highest_id'])
        entry.save()
        return HttpResponse('ok')
    else:
        return HttpResponse('error')

@login_required
def api_add_device_type(request):
    ret = {}
    existing_devices = DeviceTypes.objects.filter(org = request.user.profile.org)
    if existing_devices.filter(device_type=request.POST['name']).exists():
        return JsonResponse({
            'status':'exists',
            'msg':'A device already has the selected name'
        })
    if request.POST['id_type'] == 'int':
        min_id=int(request.POST['lowest_id'])
        max_id=int(request.POST['highest_id'])
    else:
        min_id=0
        max_id=0
    if request.user.profile.org.name != 'NoOrgSelected':
        new_device_type = DeviceTypes.objects.create(
            device_type=request.POST['name'],
            id_type=request.POST['id_type'],
            lowest_id=min_id,
            highest_id=max_id,
            org=request.user.profile.org
        )
        
        new_device_type.save()
        ret = {
            'status': 'ok',
            'id': new_device_type.device_type_id
        }
    else:
        ret = {
            'status': 'error',
            'msg': 'Your account is not associated with an organization, pleas contact Kristjan +354-849-8036, orninn96@gmail.com to fix this'
        }
    return JsonResponse(ret)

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

@login_required
def api_get_device_info(request):
    device = Devices.objects.get(device_id=request.POST['device_id'], device_type__device_type=request.POST['device_type'])
    if device.org == request.user.profile.org:
        test_runs = TestRuns.objects.filter(device_id=device).order_by('test_id').values_list('test_id',flat=True).reverse()
        info = {
            'status': "ok",
            'device_id': request.POST['device_id'],
            'mfg_date': device.date_of_mfg,
            'device_status': device.status.status,
            'device_type': device.device_type.device_type, 
            'test_ids': list(test_runs)
        }
        return HttpResponse(json.dumps(info,  cls=DjangoJSONEncoder))
    info = {
        'status': "error",
        'msg': "You do not have access to this data"
    }
    return HttpResponse(json.dumps(info,  cls=DjangoJSONEncoder))
