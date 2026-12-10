"""Like API views: like, unlike and list users who liked a post."""

from django.shortcuts import get_object_or_404
from rest_framework import permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.serializers import UserBriefSerializer
from likes.models import Like
from posts.models import Post


def like_payload(post, liked):
    return {'liked': liked, 'likes_count': post.likes.count()}


class LikeView(APIView):
    """POST /api/posts/<post_id>/like/ - like a post (idempotent-safe)."""

    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, post_id):
        post = get_object_or_404(Post, pk=post_id)
        like, created = Like.objects.get_or_create(user=request.user, post=post)
        if created:
            return Response(
                {**like_payload(post, True), 'detail': 'Post liked.'},
                status=status.HTTP_201_CREATED,
            )
        return Response(
            {**like_payload(post, True), 'detail': 'You have already liked this post.'},
            status=status.HTTP_200_OK,
        )


class UnlikeView(APIView):
    """DELETE /api/posts/<post_id>/unlike/ - remove the viewer's like."""

    permission_classes = [permissions.IsAuthenticated]

    def delete(self, request, post_id):
        post = get_object_or_404(Post, pk=post_id)
        deleted, _ = Like.objects.filter(user=request.user, post=post).delete()
        if not deleted:
            return Response(
                {**like_payload(post, False),
                 'detail': 'You have not liked this post.'},
                status=status.HTTP_200_OK,
            )
        return Response(
            {**like_payload(post, False), 'detail': 'Like removed.'},
            status=status.HTTP_200_OK,
        )


class PostLikesListView(APIView):
    """GET /api/posts/<post_id>/likes/ - users who liked this post."""

    permission_classes = [permissions.AllowAny]

    def get(self, request, post_id):
        post = get_object_or_404(Post, pk=post_id)
        users = (
            post.likes.select_related('user__profile')
            .order_by('-created_at')
        )
        data = [
            UserBriefSerializer(like.user, context={'request': request}).data
            for like in users
        ]
        return Response({'count': len(data), 'results': data})
