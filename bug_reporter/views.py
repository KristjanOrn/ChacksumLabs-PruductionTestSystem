from django.shortcuts import render
from .models import BugReports
from django.http import HttpResponse

# Create your views here.

def index(request):
    reports = BugReports.objects.filter(user = request.user).order_by('-date')
    title = "Bug Reporter"
    return render(request, 'bug_reporter/index.html', {'title': title, 'reports':reports})

def api_save_bug_report(request):
    title = request.POST['title']
    report =  request.POST['report']
    if title == "" or report == "":
        return HttpResponse("error")
    new_report = BugReports.objects.create(
        title = title,
        report = report,
        status = 'Submitted',
        user = request.user
    )
    new_report.save()
    return HttpResponse("ok")
    # TODO: Send bug report to me via email