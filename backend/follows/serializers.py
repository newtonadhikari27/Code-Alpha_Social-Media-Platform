"""Follow serializers."""

from rest_framework import serializers

from accounts.serializers import UserBriefSerializer
from follows.models import Follow


class FollowSerializer(serializers.ModelSerializer):
    follower = UserBriefSerializer(read_only=True)
    following = UserBriefSerializer(read_only=True)

    class Meta:
        model = Follow
        fields = ('id', 'follower', 'following', 'created_at')
        read_only_fields = fields


class FollowListUserSerializer(UserBriefSerializer):
    """User row inside followers/following lists, with follow state."""

    is_following = serializers.SerializerMethodField()

    class Meta(UserBriefSerializer.Meta):
        fields = UserBriefSerializer.Meta.fields + ('is_following',)

    def get_is_following(self, obj):
        request = self.context.get('request')
        user = getattr(request, 'user', None)
        if not user or not user.is_authenticated or user == obj:
            return False
        return user.following.filter(following=obj).exists()
