from django.shortcuts import render
from django.http import HttpResponse
from django.template import loader
from .models import TestRuns, TestConfig
from scanning.models import Devices, DeviceStatus, DeviceTypes
from django.views.decorators.csrf import csrf_exempt
import json
from ruamel.yaml import YAML
# Create your views here.

def device_test_list(request):
    test_list = TestRuns.objects.order_by('test_date')
    template = loader.get_template('testing/test_list.html')
    title = 'Device Testreports'
    context = {
        'test_list': test_list,
        'title': title
    }
    return HttpResponse(template.render(context, request))

""" def pcb_test_list(request):
    test_list = PcbTest.objects.order_by('test_date')
    template = loader.get_template('testing/test_list.html')
    title = 'PCB Testreports'
    context = {
        'test_list': test_list,
        'title' : title
    }
    return HttpResponse(template.render(context, request))
 """
def test_runner(request):
    device_type = DeviceTypes.objects.order_by('device_type_id')
    title = "Test Runner"
    print(device_type)
    return render(request, 'testing/test_runner.html', {'title': title, 'device_type': device_type})

@csrf_exempt
def api_device_add(request):

    """ Adds test results to data, if device does not exist 
        in database a new entry will be created.
        Device status will be sett to 'Production' automaticly 
        after test compleating
        Creates 'production' status if not in status database table
    """

    dut_device_id = request.POST['device_id']
    device_type = request.POST['device_type']
    print("Device type:")
    print(device_type)
    test_report = json.loads(request.POST['results'])

    if not DeviceStatus.objects.filter(status='production').exists():
            status = DeviceStatus.objects.create(status='production')
            status.save()

    if not Devices.objects.filter(device_id=dut_device_id).exists():
        print("Creating new device entry")
        device_data = Devices.objects.create(
            #ForeignKey's
            #pcb_id = Devices.objects.get(pcb_id=1), #allways assigns PCB_ID = 1, need to improve implimentation
            device_type = DeviceTypes.objects.get(device_type_id = device_type),
            status = DeviceStatus.objects.get(status='production')
        )
        device_data.save()

    test_data = TestRuns.objects.create(
        # ForeignKey's
        device_id = Devices.objects.get(device_id=dut_device_id),
        device_type = DeviceTypes.objects.get(device_type_id = device_type)
    )
    test_data.report=json.dumps(test_report)
    test_data.save()
    return HttpResponse('ok')



""" @csrf_exempt
def api_pcb_add(request):
    dut_pcb_id = request.POST['pcb_id']

    if not DeviceStatus.objects.filter(status='production').exists():
            status = DeviceStatus.objects.create(status='production')
            status.save()

    if not BlindsDriverPcb.objects.filter(pcb_id=dut_pcb_id).exists():
        print("Creating new pcb entry")
        pcb_data = BlindsDriverPcb.objects.create(
            #ForeignKey's
            status = DeviceStatus.objects.get(status='production')
        )
        pcb_data.save()

    test_data = PcbTest.objects.create(
        # ForeignKey's
        pcb_id = BlindsDriverPcb.objects.get(pcb_id=dut_pcb_id),
        results = True
    )
    
    if request.POST['results'] == 'on':
        test_data.results = True
    test_data.save()
    return HttpResponse('ok')
 """
def api_get_test_conf(request, device):
    entry = TestConfig.objects.filter(device_type__device_type_id=device).order_by('-updated')[0]
    print(entry)
    yaml = YAML(typ='safe')
    test_config = yaml.load(entry.config)

    return HttpResponse(json.dumps(test_config))