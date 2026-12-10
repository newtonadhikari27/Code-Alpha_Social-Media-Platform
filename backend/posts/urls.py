from django.urls import path

from posts.views import (
    FeedView,
    PostDetailView,
    PostListCreateView,
)

urlpatterns = [
    path('feed/', FeedView.as_view(), name='feed'),

    path('posts/', PostListCreateView.as_view(), name='post-list-create'),
    path('posts/create/', PostListCreateView.as_view(), name='post-create'),

    path('posts/<int:pk>/', PostDetailView.as_view(), name='post-detail'),
    path('posts/<int:pk>/update/', PostDetailView.as_view(), name='post-update'),
    path('posts/<int:pk>/delete/', PostDetailView.as_view(), name='post-delete'),
]
