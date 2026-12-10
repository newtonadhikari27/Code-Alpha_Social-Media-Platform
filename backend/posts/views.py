"""Post API views: CRUD, personalized feed and per-profile post lists."""

from django.contrib.auth import get_user_model
from django.db.models import Q
from django.shortcuts import get_object_or_404
from rest_framework import generics, permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView

from follows.models import Follow
from posts.models import Post
from posts.permissions import IsPostOwnerOrAdmin
from posts.serializers import PostSerializer, PostWriteSerializer

User = get_user_model()


class PostListCreateView(generics.ListCreateAPIView):
    """GET /api/posts/ (recent posts) and POST /api/posts/create/."""

    permission_classes = [permissions.IsAuthenticatedOrReadOnly]

    def get_queryset(self):
        return (
            Post.objects.select_related('user__profile')
            .prefetch_related('likes', 'comments')
            .all()
        )

    def get_serializer_class(self):
        if self.request.method == 'POST':
            return PostWriteSerializer
        return PostSerializer

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        post = serializer.save(user=request.user)
        output = PostSerializer(post, context=self.get_serializer_context())
        headers = self.get_success_headers(output.data)
        return Response(
            {'post': output.data, 'detail': 'Post created successfully.'},
            status=status.HTTP_201_CREATED,
            headers=headers,
        )


class PostDetailView(generics.RetrieveUpdateDestroyAPIView):
    """GET /api/posts/<id>/, PUT /api/posts/<id>/update/, DELETE .../delete/."""

    queryset = Post.objects.select_related('user__profile')
    permission_classes = [permissions.IsAuthenticatedOrReadOnly,
                          IsPostOwnerOrAdmin]

    def get_serializer_class(self):
        if self.request.method in ('PUT', 'PATCH'):
            return PostWriteSerializer
        return PostSerializer

    def retrieve(self, request, *args, **kwargs):
        post = self.get_object()
        return Response({'post': PostSerializer(post, context=self.get_serializer_context()).data})

    def update(self, request, *args, **kwargs):
        partial = request.method == 'PATCH' or kwargs.get('partial', False)
        instance = self.get_object()
        serializer = self.get_serializer(instance, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        post = serializer.save()
        return Response(
            {'post': PostSerializer(post, context=self.get_serializer_context()).data,
             'detail': 'Post updated successfully.'}
        )

    def destroy(self, request, *args, **kwargs):
        instance = self.get_object()
        instance.delete()
        return Response({'detail': 'Post deleted successfully.'},
                        status=status.HTTP_200_OK)


class FeedView(generics.ListAPIView):
    """GET /api/feed/ - posts from followed users + own posts."""

    serializer_class = PostSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        followed_ids = Follow.objects.filter(follower=self.request.user)\
            .values_list('following_id', flat=True)
        return (
            Post.objects.filter(
                Q(user_id__in=followed_ids) | Q(user=self.request.user)
            )
            .select_related('user__profile')
            .prefetch_related('likes', 'comments')
            .order_by('-created_at')
        )


class UserPostsView(generics.ListAPIView):
    """GET /api/profiles/<username>/posts/ - posts published by a user."""

    serializer_class = PostSerializer
    permission_classes = [permissions.AllowAny]

    def get_queryset(self):
        user = get_object_or_404(User.objects, username__iexact=self.kwargs['username'])
        return (
            Post.objects.filter(user=user)
            .select_related('user__profile')
            .prefetch_related('likes', 'comments')
            .order_by('-created_at')
        )
