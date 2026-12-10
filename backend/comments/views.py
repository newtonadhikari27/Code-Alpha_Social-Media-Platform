"""Comment API views: list/create per post, edit/delete own comments."""

from django.shortcuts import get_object_or_404
from rest_framework import generics, permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView

from comments.models import Comment
from comments.serializers import CommentSerializer, CommentWriteSerializer
from posts.models import Post
from posts.permissions import IsCommentOwnerOrAdmin


class PostCommentListCreateView(generics.ListCreateAPIView):
    """GET/POST /api/posts/<post_id>/comments/."""

    serializer_class = CommentSerializer
    permission_classes = [permissions.IsAuthenticatedOrReadOnly]

    def get_queryset(self):
        post = get_object_or_404(Post, pk=self.kwargs['post_id'])
        return (
            Comment.objects.filter(post=post)
            .select_related('user__profile', 'post')
            .order_by('created_at')
        )

    def create(self, request, *args, **kwargs):
        post = get_object_or_404(Post, pk=self.kwargs['post_id'])
        write_serializer = CommentWriteSerializer(data=request.data)
        write_serializer.is_valid(raise_exception=True)
        comment = Comment.objects.create(
            post=post,
            user=request.user,
            content=write_serializer.validated_data['content'],
        )
        output = CommentSerializer(comment, context={'request': request})
        return Response(
            {'comment': output.data, 'detail': 'Comment added.'},
            status=status.HTTP_201_CREATED,
        )


class CommentDetailView(generics.RetrieveUpdateDestroyAPIView):
    """GET / PUT / PATCH / DELETE /api/comments/<id>/ (owner or admin only)."""

    queryset = Comment.objects.select_related('user__profile', 'post')
    permission_classes = [permissions.IsAuthenticatedOrReadOnly,
                          IsCommentOwnerOrAdmin]

    def get_serializer_class(self):
        if self.request.method in ('PUT', 'PATCH'):
            return CommentWriteSerializer
        return CommentSerializer

    def update(self, request, *args, **kwargs):
        instance = self.get_object()
        serializer = self.get_serializer(instance, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        output = CommentSerializer(instance, context={'request': request})
        return Response({'comment': output.data, 'detail': 'Comment updated.'})

    def destroy(self, request, *args, **kwargs):
        instance = self.get_object()
        instance.delete()
        return Response({'detail': 'Comment deleted.'}, status=status.HTTP_200_OK)
