from django.shortcuts import render
from django.templatetags.static import static

def user_guide(request):
    return render(request, 'docs/user_guide.html', {'documentation_path': static('user_guide/build/html/index.html')})
