from django.urls import path

from follows.views import (
    FollowersListView,
    FollowView,
    FollowingListView,
    UnfollowView,
)

urlpatterns = [
    path('users/<int:user_id>/follow/', FollowView.as_view(), name='user-follow'),
    path('users/<int:user_id>/unfollow/', UnfollowView.as_view(), name='user-unfollow'),
    path('users/<int:user_id>/followers/', FollowersListView.as_view(), name='user-followers'),
    path('users/<int:user_id>/following/', FollowingListView.as_view(), name='user-following'),
]
