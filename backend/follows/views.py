"""Follow API views: follow, unfollow, followers & following lists."""

from django.contrib.auth import get_user_model
from django.shortcuts import get_object_or_404
from rest_framework import permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.serializers import UserBriefSerializer
from follows.models import Follow
from follows.serializers import FollowListUserSerializer

User = get_user_model()


def _follow_state(target_user, viewer):
    return {
        'following': viewer.following.filter(following=target_user).exists(),
        'followers_count': target_user.followers.count(),
        'following_count': viewer.following.count(),
    }


class FollowView(APIView):
    """POST /api/users/<user_id>/follow/ - follow another user."""

    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, user_id):
        target = get_object_or_404(User, pk=user_id)
        if target == request.user:
            return Response(
                {'detail': 'You cannot follow yourself.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        follow, created = Follow.objects.get_or_create(
            follower=request.user, following=target,
        )
        payload = _follow_state(target, request.user)
        payload['detail'] = ('You are now following @%s.' % target.username
                             if created else 'You already follow @%s.' % target.username)
        return Response(payload,
                        status=status.HTTP_201_CREATED if created else status.HTTP_200_OK)


class UnfollowView(APIView):
    """DELETE /api/users/<user_id>/unfollow/ - stop following a user."""

    permission_classes = [permissions.IsAuthenticated]

    def delete(self, request, user_id):
        target = get_object_or_404(User, pk=user_id)
        if target == request.user:
            return Response(
                {'detail': 'You cannot unfollow yourself.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        deleted, _ = Follow.objects.filter(
            follower=request.user, following=target,
        ).delete()
        payload = _follow_state(target, request.user)
        payload['detail'] = ('Unfollowed @%s.' % target.username if deleted
                             else 'You do not follow @%s.' % target.username)
        return Response(payload)


class FollowersListView(APIView):
    """GET /api/users/<user_id>/followers/ - accounts following this user."""

    permission_classes = [permissions.AllowAny]

    def get(self, request, user_id):
        user = get_object_or_404(User, pk=user_id)
        queryset = (
            User.objects.filter(following__following=user)
            .select_related('profile')
            .order_by('-following__created_at')
        )
        data = FollowListUserSerializer(
            queryset, many=True, context={'request': request},
        ).data
        return Response({'count': len(data), 'results': data})


class FollowingListView(APIView):
    """GET /api/users/<user_id>/following/ - accounts this user follows."""

    permission_classes = [permissions.AllowAny]

    def get(self, request, user_id):
        user = get_object_or_404(User, pk=user_id)
        queryset = (
            User.objects.filter(followers__follower=user)
            .select_related('profile')
            .order_by('-followers__created_at')
        )
        data = FollowListUserSerializer(
            queryset, many=True, context={'request': request},
        ).data
        return Response({'count': len(data), 'results': data})
