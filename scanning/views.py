from django.shortcuts import render
from django.http import HttpResponse
from django.template import loader
from .models import BlindsDriver, BlindsDriverPcb, Scans
from testing.models import PcbTest, DeviceTest
from django.db.models import OuterRef, Subquery, DateTimeField, IntegerField, BooleanField
# Create your views here.

def index(request):
    scans = Scans.objects.all()
    title = 'Scanner'
    context = {
        'scanns': scans,
        'title': title,
    }
    return render(request, 'scanning/index.html', context)

def scanner(request):
    return render(request, 'scanning/scanner.html', {})

def device_list(request):
    latest = DeviceTest.objects.filter(device_id=OuterRef('pk')
                    ).order_by('-test_date')[:1]

    devices = BlindsDriver.objects.annotate(
        test_id=Subquery(latest.values('test_id'), output_field=IntegerField()),
        results=Subquery(latest.values('results'), output_field=BooleanField()),
        test_date=Subquery(latest.values('test_date'), output_field=DateTimeField())
    )
    template = loader.get_template('scanning/device_list.html')
    title = "Device List"
    context = {
        'devices': devices,
        'title' : title,
    }
    return HttpResponse(template.render(context, request))

def pcb_list(request):
    latest = PcbTest.objects.filter(pcb_id=OuterRef('pk')
                    ).order_by('-test_date')[:1]

    devices = BlindsDriverPcb.objects.annotate(
        test_id=Subquery(latest.values('test_id'), output_field=IntegerField()),
        results=Subquery(latest.values('results'), output_field=BooleanField()),
        test_date=Subquery(latest.values('test_date'), output_field=DateTimeField())
    )

    template = loader.get_template('scanning/pcb_list.html')
    title = "PCB List"
    context = {
        'devices': devices,
        'title' : title,
    }
    return HttpResponse(template.render(context, request))

