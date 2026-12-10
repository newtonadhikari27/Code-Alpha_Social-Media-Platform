"""Serializers for posts."""

from rest_framework import serializers

from accounts.serializers import UserBriefSerializer
from api.validators import validate_image_file
from posts.models import Post


class PostSerializer(serializers.ModelSerializer):
    """Read representation of a post shown in feeds and detail pages."""

    author = UserBriefSerializer(source='user', read_only=True)
    image = serializers.SerializerMethodField()
    likes_count = serializers.SerializerMethodField()
    comments_count = serializers.SerializerMethodField()
    is_liked = serializers.SerializerMethodField()
    can_edit = serializers.SerializerMethodField()

    class Meta:
        model = Post
        fields = ('id', 'author', 'caption', 'image', 'created_at', 'updated_at',
                  'likes_count', 'comments_count', 'is_liked', 'can_edit')
        read_only_fields = fields

    def get_image(self, obj):
        if obj.image and obj.image.name:
            request = self.context.get('request')
            url = obj.image.url
            return request.build_absolute_uri(url) if request else url
        return None

    def get_likes_count(self, obj):
        return obj.likes.count()

    def get_comments_count(self, obj):
        return obj.comments.count()

    def _viewer(self):
        request = self.context.get('request')
        user = getattr(request, 'user', None)
        return user if user and user.is_authenticated else None

    def get_is_liked(self, obj):
        viewer = self._viewer()
        if viewer is None:
            return False
        return obj.likes.filter(user=viewer).exists()

    def get_can_edit(self, obj):
        viewer = self._viewer()
        return viewer is not None and (viewer == obj.user or viewer.is_staff)


class PostWriteSerializer(serializers.ModelSerializer):
    """Create/update payload: caption optional, image required & validated."""

    image = serializers.ImageField(required=False, allow_null=True,
                                   validators=[validate_image_file(max_mb=5)])

    class Meta:
        model = Post
        fields = ('caption', 'image')
        extra_kwargs = {'caption': {'required': False, 'allow_blank': True,
                                    'max_length': 2200}}

    def validate_image(self, value):
        if value is None and self.instance is None:
            raise serializers.ValidationError('An image is required to create a post.')
        return value

    def validate_caption(self, value):
        if value and len(value.strip()) == 0:
            return ''
        return value
