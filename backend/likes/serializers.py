"""Like serializers."""

from rest_framework import serializers

from accounts.serializers import UserBriefSerializer
from likes.models import Like


class LikeSerializer(serializers.ModelSerializer):
    user = UserBriefSerializer(read_only=True)
    post = serializers.PrimaryKeyRelatedField(read_only=True)

    class Meta:
        model = Like
        fields = ('id', 'user', 'post', 'created_at')
        read_only_fields = fields
