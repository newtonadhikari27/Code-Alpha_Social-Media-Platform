"""Notification serializers."""

from rest_framework import serializers

from accounts.serializers import UserBriefSerializer
from notifications.models import Notification


class NotificationSerializer(serializers.ModelSerializer):
    sender = UserBriefSerializer(read_only=True)
    post_id = serializers.IntegerField(source='post.id', read_only=True,
                                       default=None)
    post_image = serializers.SerializerMethodField()
    post_caption = serializers.SerializerMethodField()
    verb = serializers.SerializerMethodField()

    class Meta:
        model = Notification
        fields = ('id', 'sender', 'notification_type', 'verb', 'post_id',
                  'post_image', 'post_caption', 'preview', 'is_read',
                  'created_at')
        read_only_fields = fields

    def get_post_image(self, obj):
        if obj.post and obj.post.image:
            request = self.context.get('request')
            url = obj.post.image.url
            return request.build_absolute_uri(url) if request else url
        return None

    def get_post_caption(self, obj):
        return obj.post.caption if obj.post else ''

    def get_verb(self, obj):
        return {
            Notification.TYPE_LIKE: 'liked your post',
            Notification.TYPE_COMMENT: 'commented on your post',
            Notification.TYPE_FOLLOW: 'started following you',
        }.get(obj.notification_type, 'interacted with you')
