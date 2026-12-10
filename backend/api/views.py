"""Search API: users by username/name and posts by caption."""

from django.contrib.auth import get_user_model
from django.db.models import Q
from rest_framework import permissions
from rest_framework.response import Response
from rest_framework.views import APIView

from follows.serializers import FollowListUserSerializer
from posts.serializers import PostSerializer
from posts.models import Post

User = get_user_model()

MAX_USERS = 20
MAX_POSTS = 20


class SearchView(APIView):
    """GET /api/search/?q=keyword"""

    permission_classes = [permissions.AllowAny]

    def get(self, request):
        query = (request.query_params.get('q') or '').strip()
        if not query:
            return Response(
                {'detail': 'Provide a search term via ?q=keyword.'},
                status=400,
            )

        users_queryset = User.objects.filter(
            Q(username__icontains=query)
            | Q(first_name__icontains=query)
            | Q(last_name__icontains=query)
        ).select_related('profile').order_by('username')[:MAX_USERS]

        posts_queryset = (
            Post.objects.filter(caption__icontains=query)
            .select_related('user__profile')
            .prefetch_related('likes', 'comments')
            .order_by('-created_at')[:MAX_POSTS]
        )

        users_data = FollowListUserSerializer(
            users_queryset, many=True, context={'request': request},
        ).data
        posts_data = PostSerializer(
            posts_queryset, many=True, context={'request': request},
        ).data

        return Response({
            'query': query,
            'users_count': len(users_data),
            'posts_count': len(posts_data),
            'users': users_data,
            'posts': posts_data,
        })
