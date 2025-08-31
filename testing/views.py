from django.shortcuts import render
from django.http import HttpResponse
from django.template import loader
from .models import TestRuns, TestConfig
from scanning.models import Devices, DeviceStatus, DeviceTypes
from django.views.decorators.csrf import csrf_exempt
import json
from ruamel.yaml import YAML
from django.db.models import Max
from django.core.serializers.json import DjangoJSONEncoder
from django.contrib.auth.decorators import login_required
from datetime import datetime
import yaml
from django.http import JsonResponse
from django.db.models import Max
from django.db.models.functions import Cast
from django.db import models
from testing.models import TestConfig

# Create your views here.

@login_required
def device_test_list(request):
    test_list = TestRuns.objects.filter(org=request.user.profile.org).order_by('-test_date')
    template = loader.get_template('testing/test_list.html')
    title = 'Device Test Reports'
    context = {
        'test_list': test_list,
        'title': title
    }
    return HttpResponse(template.render(context, request))

@login_required
def test_runner(request):
    # Get all configs with revisions greater than 0
    configs_with_positive_revisions = TestConfig.objects.filter(
        org=request.user.profile.org,
        revision__gt=0
    )

    # Retrieve the device types for configs with positive revisions
    device_types_of_configs_with_positive_revisions = configs_with_positive_revisions.values_list(
        'device_type__device_type_id', flat=True
    ).distinct()

   # Filter DeviceTypes by device types from configs with positive revisions
    device_info_list = DeviceTypes.objects.filter(
        org=request.user.profile.org,
        device_type_id__in=device_types_of_configs_with_positive_revisions
    )
    
    title = "Test Runner"
    return render(request, 'testing/test_runner.html', {'title': title, 'device_type': device_info_list})

@login_required
def config_manager(request):
    device_types = DeviceTypes.objects.filter(org=request.user.profile.org).order_by('device_type')
    title = "Test Config Manager"
    return render(request, 'testing/config_manager.html', {'title': title, 'device_type': device_types})

@login_required
@csrf_exempt
def api_device_add(request):

    """ Adds test results to database, if device does not exist 
        in database a new entry will be created.
        Device status will be sett to 'Production' automatically 
        after device is registered to database
        Creates 'production' status if not in status database table
    """ 
    ret = {}
    device_type = DeviceTypes.objects.get(device_type_id=request.POST['device_type'])
    if request.user.profile.org != device_type.org:
        ret ={
            'status':'error',
            'msg': 'The requested data does not belong to you'
        }
        return JsonResponse(ret)
   

    #Validate ID
    try:
        if device_type.id_type == 'hex':
            int(request.POST['device_id'], 16) # Check if valid hex
            dut_device_id = request.POST['device_id']
        elif device_type.id_type == 'int':
            dut_device_id = (int)(request.POST['device_id'])
            if dut_device_id < device_type.lowest_id or dut_device_id > device_type.highest_id:
                ret = {
                    'status':'error',
                    'msg':'Assigned ID out of device ID range'
                }
                return JsonResponse(ret)
    except:
        ret = {
            'status':'error',
            'msg':'Assigned ID is not valid'
        }
        return JsonResponse(ret)
   
    test_report = json.loads(request.POST['report'])
    if request.POST['result'] == "true":
        result = True
    else:
        result = False

    if not DeviceStatus.objects.filter(status='production').exists():
            status = DeviceStatus.objects.create(status='production')
            status.save()

    if not Devices.objects.filter(device_id=dut_device_id, device_type=device_type).exists():
        device_data = Devices.objects.create(
            #ForeignKey's
            device_type = device_type,
            status = DeviceStatus.objects.get(status='production'),
            device_id = dut_device_id,
            org = request.user.profile.org,
        )
        device_data.save()

    test_data = TestRuns.objects.create(
        # ForeignKey's
        device_id = Devices.objects.get(device_id=dut_device_id, device_type=device_type),
        device_type = DeviceTypes.objects.get(device_type_id = device_type),
        org = request.user.profile.org,
        tester = request.user,
        test_conf_rev = TestConfig.objects.get(config_id=request.POST['id']),
    )
    test_data.report=json.dumps(test_report)
    test_data.results=result
    test_data.save()
    ret = {'status':'ok'}
    return JsonResponse(ret)

@login_required
def api_save_test_conf(request):

    entry = TestConfig.objects.get(config_id=request.POST['id'])
    if entry.org == request.user.profile.org:
    # update entry with received data
        time = datetime.now().strftime('%Y-%m-%d %H:%M:%S')
        if entry.revision > 0: # Is saved config already released
            #Create a new entry in the test config with the same config as the one with the ID received
            new_config = TestConfig.objects.create(
                # Primary Keys
                name = request.POST['name'],
                changelog = "- "+time+" - "+request.user.username+"\n"+request.POST['changelog']+"\n"+entry.changelog+"\n\n",
                device_type = entry.device_type,
                config = entry.config,
                json_commands = request.POST['json_commands'],
                updated = datetime.now(),
                revision = 0,
                org = entry.org,
            )
            new_config.save()
            response = {
                'status': 'ok',
                'id': new_config.config_id
            }
        else:
            entry.changelog = "- "+time+" - "+request.user.username+"\n"+request.POST['changelog']+"\n"+entry.changelog+"\n\n"
            entry.config = request.POST['config']
            entry.json_commands = request.POST['json_commands']
            entry.updated = datetime.now()
            entry.revision = 0
            entry.save()
            response = {
                'status': 'ok',
                'id': entry.config_id
            } 
        return HttpResponse(json.dumps(response,  cls=DjangoJSONEncoder))
    response = {
            'status': 'error',
            'id': None
    } 
    return HttpResponse(json.dumps(response,  cls=DjangoJSONEncoder))
    
@login_required
def api_save_new_test_conf(request):
    try:
        device_type = DeviceTypes.objects.get(device_type_id=request.POST['device_type'])
        time = datetime.now().strftime('%Y-%m-%d %H:%M:%S')
        conf_template = {
            "equipment": {
                "dut": {
                    "com-type": "serial",
                    "format": "shell",
                    "usbVendorId": 6790,
                    "baud-rate": 9600
                }
            },
            "identify": {
                "dut":{
                    "get": [
                        "dut:$get_id_command"
                    ],
                    "set": [
                        "dut:$set_id_command"
                    ]
                }
            },
            "test1": {
                "description": [
                    "Short description of test1 for test report"
                ],
                "criteria": {
                    "max": 110,
                    "min": 90
                },
                "test": [
                    "dut:$test command that returns value"
                ]
            }
        }
        new_config = TestConfig.objects.create(
            name = request.POST['name'],
            changelog = "- "+time+" - "+request.user.username+"\n"+request.POST['changelog'],
            device_type = device_type,
            config = yaml.dump(conf_template),
            updated = datetime.now(),
            revision = 0,
            org = request.user.profile.org,
        )
        new_config.save()
        response = {
            'status':'ok',
            'id':new_config.config_id
        }
        return HttpResponse(json.dumps(response,  cls=DjangoJSONEncoder))
    except:
        response = {
            'status':'error',
            'id':None
        }
        return HttpResponse(json.dumps(response,  cls=DjangoJSONEncoder))
   
@login_required
def api_release_config(request):
    release_config = TestConfig.objects.get(config_id=request.POST['id'])
    latest_conf = TestConfig.objects.filter(
        device_type__device_type_id=release_config.device_type.device_type_id
        ).filter(org=request.user.profile.org).order_by('-revision')[0]
    if release_config.org == request.user.profile.org:
        release_config.revision = latest_conf.revision+1
        release_config.changelog = request.POST['changelog']
        release_config.save()
        return HttpResponse("ok")
    else:
        return HttpResponse("No")

@login_required
def api_get_latest_test_conf(request, device):
    entry = TestConfig.objects.filter(device_type__device_type_id=device).order_by('-revision')[0]

    if entry.org == request.user.profile.org:
        if entry.revision == 0:
            config = {
                'status': 'error',
                'msg': 'No config has been released for requested device'
            }
            return HttpResponse(json.dumps(config))
        yaml = YAML(typ='safe')
        test_config = yaml.load(entry.config)
        if entry.json_commands:
            json_commands = json.loads(entry.json_commands)
        else:
            json_commands = {}
        config = {
            'status': "ok",
            'config': test_config,
            'json_commands': json_commands,
            'id':  entry.config_id
        }
        return HttpResponse(json.dumps(config))
    return HttpResponse("error")

@login_required
def api_get_test_conf_by_id(request, config_id):
    entry = TestConfig.objects.get(config_id=config_id)
    
    if entry.org == request.user.profile.org:
        config = {
            'config': entry.config,
            'json_commands': entry.json_commands,
            'changelog': entry.changelog,
            'name': entry.name
        }
        return HttpResponse(json.dumps(config))
    else:
        return HttpResponse("What are you trying??")

@login_required
def api_is_conf_released(request, config_id):
    entry = TestConfig.objects.get(config_id=config_id)
    
    if entry.org == request.user.profile.org:
        if entry.revision > 0:
            return HttpResponse("yes")
        else:
            return HttpResponse("no")
    else:
        return HttpResponse("What are you trying??")

@login_required
def api_get_device_test_conf_history(request, device_type_id):
    """Returns a json list of test config history with revision number and date"""
    entry = TestConfig.objects.filter(device_type__device_type_id=device_type_id).filter(org=request.user.profile.org).order_by('-revision')
    if len(entry)>0:
        history = []
        for i in entry:
            entry_data = {
                'revision': i.revision,
                'date': i.updated,
                'id': i.config_id,
                'name': i.name
            }
            history.append(entry_data)
        return HttpResponse(json.dumps(history,  cls=DjangoJSONEncoder))
    return HttpResponse(json.dumps({},  cls=DjangoJSONEncoder))

@login_required
def api_get_test_report(request, id):
    entry = TestRuns.objects.get(test_id=id)
    if entry.org == request.user.profile.org:
        report ={
            "test_id": entry.test_id,
            "device_id": entry.device_id.device_id,
            "test_date": entry.test_date,
            "report": entry.report,
            "result": entry.results,
            "device_type": entry.device_type.device_type,
            "test_conf_rev": entry.test_conf_rev.revision
        }
        return HttpResponse(json.dumps(report, cls=DjangoJSONEncoder))
    return HttpResponse("error")

@login_required
@csrf_exempt
def api_get_new_id(request):
    
    device_type = DeviceTypes.objects.get(device_type_id = request.POST['device_type'])
    ret = {}
    if device_type.org != request.user.profile.org:
        ret ={
            'status': 'error',
            'msg': 'The requested data does not belong to you'
        }
        return JsonResponse(ret)

    # The supported id types can be found in scanning models.py in the DeviceTypes model
    if device_type.id_type == 'int':
        highest_id_of_device_type = Devices.objects.filter(device_type=device_type
            ).annotate(id_as_int=Cast('device_id', models.IntegerField())
            ).aggregate(max_number=Max('id_as_int'))['max_number']

        # If no device registered in range create first ID
        if highest_id_of_device_type is None:
            ret ={
                'status': 'ok',
                'id': device_type.lowest_id
            }
        else:
            ret = {
                'status': 'ok',
                'id': highest_id_of_device_type + 1
            }
    else:
        ret = {
            'status': 'error',
            'msg': 'Unsupported ID type'
        }
    
    return JsonResponse(ret)