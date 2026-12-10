from django.urls import path

from notifications.views import (
    NotificationListView,
    NotificationReadView,
    mark_all_read_view,
    unread_count_view,
)

urlpatterns = [
    path('notifications/', NotificationListView.as_view(), name='notification-list'),
    path('notifications/unread-count/', unread_count_view, name='notification-unread-count'),
    path('notifications/read-all/', mark_all_read_view, name='notification-read-all'),
    path('notifications/<int:pk>/read/', NotificationReadView.as_view(),
         name='notification-read'),
]
