"""Serializers for registration, login and the authenticated user."""

import re

from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password
from django.db.models import Q
from rest_framework import serializers
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer

from profiles.models import Profile
from profiles.serializers import ProfileSerializer

User = get_user_model()

USERNAME_PATTERN = re.compile(r'^\w+$')  # letters, digits, underscore


class UserBriefSerializer(serializers.ModelSerializer):
    """Compact user representation used inside other serializers."""

    full_name = serializers.SerializerMethodField()
    avatar = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = ('id', 'username', 'full_name', 'avatar')

    def get_full_name(self, obj):
        return obj.get_full_name() or obj.username

    def get_avatar(self, obj):
        request = self.context.get('request')
        profile = getattr(obj, 'profile', None)
        picture = getattr(profile, 'picture', None)
        if picture and picture.name:
            url = picture.url
            return request.build_absolute_uri(url) if request else url
        return None


class UserSerializer(serializers.ModelSerializer):
    """Full user representation with profile and social counters."""

    profile = serializers.SerializerMethodField()
    full_name = serializers.SerializerMethodField()
    followers_count = serializers.SerializerMethodField()
    following_count = serializers.SerializerMethodField()
    posts_count = serializers.SerializerMethodField()
    is_following = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = (
            'id', 'username', 'email', 'first_name', 'last_name', 'full_name',
            'profile', 'date_joined', 'followers_count', 'following_count',
            'posts_count', 'is_following',
        )
        read_only_fields = ('id', 'username', 'email', 'date_joined')

    def get_profile(self, obj):
        profile = getattr(obj, 'profile', None)
        if profile is None:
            profile = Profile.objects.create(user=obj)
        return ProfileSerializer(profile, context=self.context).data

    def get_full_name(self, obj):
        return obj.get_full_name() or obj.username

    def get_followers_count(self, obj):
        return obj.followers.count()

    def get_following_count(self, obj):
        return obj.following.count()

    def get_posts_count(self, obj):
        return obj.posts.count()

    def get_is_following(self, obj):
        request = self.context.get('request')
        if request is None or not getattr(request, 'user', None) or request.user.is_anonymous:
            return False
        if request.user == obj:
            return False
        return request.user.following.filter(following=obj).exists()


class RegisterSerializer(serializers.ModelSerializer):
    """Validates and creates a new account (unique username AND email)."""

    password = serializers.CharField(
        write_only=True, style={'input_type': 'password'}, trim_whitespace=False
    )
    password2 = serializers.CharField(
        write_only=True, label='Confirm password',
        style={'input_type': 'password'}, trim_whitespace=False
    )

    class Meta:
        model = User
        fields = ('username', 'email', 'first_name', 'last_name',
                  'password', 'password2')
        extra_kwargs = {
            'first_name': {'required': False, 'allow_blank': True, 'max_length': 30},
            'last_name': {'required': False, 'allow_blank': True, 'max_length': 30},
        }

    def validate_username(self, value):
        value = value.strip().lower()
        if not USERNAME_PATTERN.match(value):
            raise serializers.ValidationError(
                'Username may only contain letters, numbers and underscores.'
            )
        if len(value) < 3:
            raise serializers.ValidationError('Username must be at least 3 characters.')
        if User.objects.filter(username__iexact=value).exists():
            raise serializers.ValidationError('A user with that username already exists.')
        return value

    def validate_email(self, value):
        value = value.strip().lower()
        if not value:
            raise serializers.ValidationError('Email is required.')
        if User.objects.filter(email__iexact=value).exists():
            raise serializers.ValidationError('A user with that email already exists.')
        return value

    def validate(self, attrs):
        if attrs['password'] != attrs['password2']:
            raise serializers.ValidationError({'password': 'Passwords do not match.'})
        validate_password(attrs['password'])
        return attrs

    def create(self, validated_data):
        validated_data.pop('password2')
        password = validated_data.pop('password')
        user = User(**validated_data)
        user.username = validated_data['username']
        user.email = validated_data['email']
        user.set_password(password)  # secure hashing
        user.save()
        return user


class LoginSerializer(TokenObtainPairSerializer):
    """Accepts username OR email and returns tokens + user payload."""

    def validate(self, attrs):
        identifier = (attrs.get(self.username_field) or '').strip()
        if identifier:
            user_obj = (
                User.objects.filter(
                    Q(username__iexact=identifier) | Q(email__iexact=identifier)
                ).order_by('id').first()
            )
            if user_obj:
                attrs[self.username_field] = user_obj.username
        data = super().validate(attrs)
        data['user'] = UserSerializer(self.user, context=self.context).data
        return data


class LogoutSerializer(serializers.Serializer):
    refresh = serializers.CharField(required=False, allow_blank=True)
