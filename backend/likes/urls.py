from django.urls import path

from likes.views import (
    LikeView,
    PostLikesListView,
    UnlikeView,
)

urlpatterns = [
    path('posts/<int:post_id>/like/', LikeView.as_view(), name='post-like'),
    path('posts/<int:post_id>/unlike/', UnlikeView.as_view(), name='post-unlike'),
    path('posts/<int:post_id>/likes/', PostLikesListView.as_view(), name='post-likes'),
]
