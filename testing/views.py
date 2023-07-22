from django.shortcuts import render
from django.http import HttpResponse
from django.template import loader
from .models import TestRuns, TestConfig
from scanning.models import Devices, DeviceStatus, DeviceTypes
from django.views.decorators.csrf import csrf_exempt
import json
from ruamel.yaml import YAML
from django.db.models import Max
from django.core import serializers
from django.core.serializers.json import DjangoJSONEncoder
from django.contrib.auth.decorators import login_required


# Create your views here.

@login_required
def device_test_list(request):
    test_list = TestRuns.objects.filter(org=request.user.profile.org).order_by('-test_date')
    template = loader.get_template('testing/test_list.html')
    title = 'Device Testreports'
    context = {
        'test_list': test_list,
        'title': title
    }
    return HttpResponse(template.render(context, request))

@login_required
def test_runner(request):
    device_type = DeviceTypes.objects.order_by('device_type_id')
    title = "Test Runner"
    print(device_type)
    return render(request, 'testing/test_runner.html', {'title': title, 'device_type': device_type})

@login_required
@csrf_exempt
def api_device_add(request):

    """ Adds test results to database, if device does not exist 
        in database a new entry will be created.
        Device status will be sett to 'Production' automaticly 
        after device is registered to database
        Creates 'production' status if not in status database table
    """

    dut_device_id = request.POST['device_id']
    device_type = request.POST['device_type']

    test_report = json.loads(request.POST['report'])
    if request.POST['result'] == "true":
        result = True
    else:
        result = False

    if not DeviceStatus.objects.filter(status='production').exists():
            status = DeviceStatus.objects.create(status='production')
            status.save()

    if not Devices.objects.filter(device_id=dut_device_id).exists():
        print("Creating new device entry")
        device_data = Devices.objects.create(
            #ForeignKey's
            #pcb_id = Devices.objects.get(pcb_id=1), #allways assigns PCB_ID = 1, need to improve implimentation
            device_type = DeviceTypes.objects.get(device_type_id = device_type),
            status = DeviceStatus.objects.get(status='production'),
            device_id = dut_device_id,
            org = request.user.profile.org
        )
        device_data.save()

    test_data = TestRuns.objects.create(
        # ForeignKey's
        device_id = Devices.objects.get(device_id=dut_device_id),
        device_type = DeviceTypes.objects.get(device_type_id = device_type),
        org = request.user.profile.org,
        tester = request.user,
    )
    test_data.report=json.dumps(test_report)
    test_data.results=result
    test_data.save()
    return HttpResponse('ok')

@login_required
def api_get_test_conf(request, device):
    entry = TestConfig.objects.filter(device_type__device_type_id=device).order_by('-updated')[0]

    yaml = YAML(typ='safe')
    test_config = yaml.load(entry.config)

    return HttpResponse(json.dumps(test_config))

@login_required
def api_get_test_report(request, id):
    entry = TestRuns.objects.get(test_id=id)
    print(entry.device_id.device_id)
    report ={
        "test_id": entry.test_id,
    	"device_id": entry.device_id.device_id,
        "test_date": entry.test_date,
        "report": entry.report,
        "result": entry.results,
        "device_type": entry.device_type.device_type,
        "test_conf": entry.test_conf_rev.config_id
    }
    return HttpResponse(json.dumps(report, cls=DjangoJSONEncoder))

@login_required
@csrf_exempt
def api_get_new_id(request):
     device_type = request.POST['device_type']
     device = DeviceTypes.objects.get(device_type_id = device_type)
     highest_id_of_device_type = Devices.objects.filter(
          device_id__gte=device.lowest_id, device_id__lte=device.highest_id
          ).aggregate(max_value=Max('device_id'))['max_value']
     print("higest ID: "+ str(highest_id_of_device_type))

    # If no device registered in range create first ID
     if highest_id_of_device_type is None:
          id = device.lowest_id
          return HttpResponse(id)
     
     id = highest_id_of_device_type + 1

     return HttpResponse(id)