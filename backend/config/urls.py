"""
Root URL configuration.

- /admin/      Django administration
- /api/...     REST API (JWT protected where appropriate)
- /media/...   uploaded files (development)
- /            static frontend pages (development)
"""

from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.http import FileResponse
from django.urls import include, path, re_path
from django.views.static import serve as static_serve


def frontend_index(request):
    """Serve the frontend landing page (frontend/index.html)."""
    index_file = settings.FRONTEND_DIR / 'index.html'
    if not index_file.exists():
        from django.http import JsonResponse
        return JsonResponse(
            {'detail': 'Frontend not found. Expected at frontend/index.html.'},
            status=404,
        )
    return FileResponse(index_file.open('rb'), content_type='text/html')


urlpatterns = [
    path('admin/', admin.site.urls),

    # REST API
    path('api/auth/', include('accounts.urls')),
    path('api/', include('profiles.urls')),
    path('api/', include('posts.urls')),
    path('api/', include('comments.urls')),
    path('api/', include('likes.urls')),
    path('api/', include('follows.urls')),
    path('api/', include('notifications.urls')),
    path('api/', include('api.urls')),

    # Static frontend (development convenience)
    path('', frontend_index, name='frontend-index'),
    re_path(r'^(?P<path>(?:css|js)/.+)$', static_serve,
            {'document_root': str(settings.FRONTEND_DIR)}),
    re_path(r'^(?P<path>[a-z\-]+\.html)$', static_serve,
            {'document_root': str(settings.FRONTEND_DIR)}),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)

# Serve uploaded media outside DEBUG too (simple deployments); nginx is
# recommended in production (see README -> Deployment).
if not settings.DEBUG:
    urlpatterns += re_path(r'^media/(?P<path>.*)$', static_serve,
                           {'document_root': str(settings.MEDIA_ROOT)}),
