"""Notification API views."""

from rest_framework import generics, permissions
from rest_framework.decorators import api_view, permission_classes
from rest_framework.generics import get_object_or_404
from rest_framework.response import Response
from rest_framework.views import APIView

from notifications.models import Notification
from notifications.serializers import NotificationSerializer


class NotificationListView(generics.ListAPIView):
    """GET /api/notifications/ - the viewer's notifications, newest first."""

    serializer_class = NotificationSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return (
            Notification.objects.filter(recipient=self.request.user)
            .select_related('sender__profile', 'post')
        )


class NotificationReadView(APIView):
    """PUT /api/notifications/<id>/read/ - mark one notification as read."""

    permission_classes = [permissions.IsAuthenticated]

    def put(self, request, pk):
        notification = get_object_or_404(
            Notification, pk=pk, recipient=request.user,
        )
        notification.is_read = True
        notification.save(update_fields=('is_read',))
        return Response({
            'detail': 'Notification marked as read.',
            'id': notification.id,
            'is_read': True,
            'unread_count': Notification.objects.filter(
                recipient=request.user, is_read=False,
            ).count(),
        })


@api_view(['GET'])
@permission_classes([permissions.IsAuthenticated])
def unread_count_view(request):
    """GET /api/notifications/unread-count/ - badge counter for the navbar."""
    count = Notification.objects.filter(
        recipient=request.user, is_read=False,
    ).count()
    return Response({'count': count})


@api_view(['PUT'])
@permission_classes([permissions.IsAuthenticated])
def mark_all_read_view(request):
    """PUT /api/notifications/read-all/ - mark every notification as read."""
    updated = Notification.objects.filter(
        recipient=request.user, is_read=False,
    ).update(is_read=True)
    return Response({'detail': f'{updated} notification(s) marked as read.',
                     'unread_count': 0})
