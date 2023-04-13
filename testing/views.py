from django.shortcuts import render
from django.http import HttpResponse
from django.template import loader
from .models import DeviceTest, PcbTest
# Create your views here.

def device_test_list(request):
    test_report = DeviceTest.objects.order_by('test_date')
    template = loader.get_template('testing/test_list.html')
    
    context = {
        'test_report': test_report,
    }
    return HttpResponse(template.render(context, request))

def pcb_test_list(request):
    test_report = PcbTest.objects.order_by('test_date')
    template = loader.get_template('testing/test_list.html')
    title = 'PCB Testreports'
    context = {
        'test_report': test_report,
        'title' : title
    }
    return HttpResponse(template.render(context, request))