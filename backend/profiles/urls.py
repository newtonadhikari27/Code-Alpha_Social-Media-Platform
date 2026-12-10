from django.urls import path

from posts.views import UserPostsView
from profiles.views import (
    ProfileDetailView,
    ProfileUpdateView,
    SuggestedUsersView,
    UserDetailView,
    UserListView,
)

urlpatterns = [
    # Fixed paths must come before dynamic <username> paths.
    path('profiles/update/', ProfileUpdateView.as_view(), name='profile-update'),

    path('users/', UserListView.as_view(), name='user-list'),
    path('users/suggested/', SuggestedUsersView.as_view(), name='user-suggested'),
    path('users/<int:pk>/', UserDetailView.as_view(), name='user-detail'),

    path('profiles/<str:username>/', ProfileDetailView.as_view(), name='profile-detail'),
    path('profiles/<str:username>/posts/', UserPostsView.as_view(), name='profile-posts'),
]
