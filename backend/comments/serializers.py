"""Comment serializers."""

from rest_framework import serializers

from accounts.serializers import UserBriefSerializer
from comments.models import Comment


class CommentSerializer(serializers.ModelSerializer):
    author = UserBriefSerializer(source='user', read_only=True)
    post = serializers.PrimaryKeyRelatedField(read_only=True)
    can_edit = serializers.SerializerMethodField()

    class Meta:
        model = Comment
        fields = ('id', 'post', 'author', 'content', 'created_at',
                  'updated_at', 'can_edit')
        read_only_fields = ('id', 'post', 'created_at', 'updated_at')

    def get_can_edit(self, obj):
        request = self.context.get('request')
        user = getattr(request, 'user', None)
        if not user or not user.is_authenticated:
            return False
        return user == obj.user or user.is_staff


class CommentWriteSerializer(serializers.ModelSerializer):
    content = serializers.CharField(max_length=1000, min_length=1,
                                    trim_whitespace=True)

    class Meta:
        model = Comment
        fields = ('content',)
