"""Serializers for profiles and user listings."""

from rest_framework import serializers

from api.validators import validate_image_file
from profiles.models import Profile


class ProfileSerializer(serializers.ModelSerializer):
    """Read-only public profile data (nested inside UserSerializer)."""

    username = serializers.CharField(source='user.username', read_only=True)
    full_name = serializers.SerializerMethodField()
    avatar = serializers.SerializerMethodField()

    class Meta:
        model = Profile
        fields = ('username', 'full_name', 'avatar', 'bio', 'location',
                  'website', 'created_at')
        read_only_fields = fields

    def get_full_name(self, obj):
        return obj.full_name

    def get_avatar(self, obj):
        if obj.picture and obj.picture.name:
            request = self.context.get('request')
            url = obj.picture.url
            return request.build_absolute_uri(url) if request else url
        return None


class ProfileDetailSerializer(ProfileSerializer):
    """Rich profile payload for the profile page."""

    user_id = serializers.IntegerField(source='user.id', read_only=True)
    posts_count = serializers.SerializerMethodField()
    followers_count = serializers.SerializerMethodField()
    following_count = serializers.SerializerMethodField()
    is_following = serializers.SerializerMethodField()
    is_self = serializers.SerializerMethodField()

    class Meta(ProfileSerializer.Meta):
        fields = ProfileSerializer.Meta.fields + (
            'user_id', 'posts_count', 'followers_count', 'following_count',
            'is_following', 'is_self',
        )

    def get_posts_count(self, obj):
        return obj.user.posts.count()

    def get_followers_count(self, obj):
        return obj.user.followers.count()

    def get_following_count(self, obj):
        return obj.user.following.count()

    def _request_user(self):
        request = self.context.get('request')
        user = getattr(request, 'user', None)
        return user if user and user.is_authenticated else None

    def get_is_following(self, obj):
        viewer = self._request_user()
        if viewer is None or viewer == obj.user:
            return False
        return viewer.following.filter(following=obj.user).exists()

    def get_is_self(self, obj):
        viewer = self._request_user()
        return viewer is not None and viewer == obj.user


class ProfileUpdateSerializer(serializers.ModelSerializer):
    """Updates the profile AND the related user fields (owner only)."""

    first_name = serializers.CharField(source='user.first_name', max_length=30,
                                       required=False, allow_blank=True)
    last_name = serializers.CharField(source='user.last_name', max_length=30,
                                      required=False, allow_blank=True)
    email = serializers.EmailField(source='user.email', required=False)
    picture = serializers.ImageField(required=False, allow_null=True,
                                     write_only=True,
                                     validators=[validate_image_file(max_mb=2)])
    avatar = serializers.SerializerMethodField(read_only=True)

    class Meta:
        model = Profile
        fields = ('picture', 'avatar', 'bio', 'location', 'website',
                  'first_name', 'last_name', 'email')
        extra_kwargs = {
            'bio': {'required': False, 'allow_blank': True, 'max_length': 500},
            'location': {'required': False, 'allow_blank': True},
            'website': {'required': False, 'allow_blank': True},
        }

    def get_avatar(self, obj):
        return ProfileSerializer(obj, context=self.context).data['avatar']

    def validate_email(self, value):
        user = self.context['request'].user
        value = value.strip().lower()
        from django.contrib.auth import get_user_model
        User = get_user_model()
        if User.objects.filter(email__iexact=value).exclude(pk=user.pk).exists():
            raise serializers.ValidationError('That email is already in use.')
        return value

    def validate_website(self, value):
        if value and not value.startswith(('http://', 'https://')):
            return 'https://' + value
        return value

    def update(self, instance, validated_data):
        user_data = validated_data.pop('user', {})
        user = instance.user
        for field, value in user_data.items():
            setattr(user, field, value)
        user.save()
        for field, value in validated_data.items():
            setattr(instance, field, value)
        instance.save()
        return instance
