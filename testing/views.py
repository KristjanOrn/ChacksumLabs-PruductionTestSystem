from django.shortcuts import render
from django.http import HttpResponse
from django.template import loader
from .models import DeviceTest, PcbTest
# Create your views here.

def device_test_list(request):
    test_list = DeviceTest.objects.order_by('test_date')
    template = loader.get_template('testing/test_list.html')
    title = 'Device Testreports'
    context = {
        'test_list': test_list,
        'title': title
    }
    return HttpResponse(template.render(context, request))

def pcb_test_list(request):
    test_list = PcbTest.objects.order_by('test_date')
    template = loader.get_template('testing/test_list.html')
    title = 'PCB Testreports'
    context = {
        'test_list': test_list,
        'title' : title
    }
    return HttpResponse(template.render(context, request))

def test_runner(request):
    return render(request, 'testing/test_runner.html', {})
