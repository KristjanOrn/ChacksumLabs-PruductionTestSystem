from django.shortcuts import redirect
from django.contrib.auth.decorators import login_required
from django.shortcuts import render

@login_required
def index(request):
    return redirect('/landing_page/')

@login_required
def page_not_found(request, exception=None):
    print("404 page not found")
    return render(request, 'not_found.html', status=404)