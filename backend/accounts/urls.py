from django.urls import path
from rest_framework_simplejwt.views import TokenRefreshView

from accounts.views import (
    CurrentProfileView,
    LoginView,
    LogoutView,
    RegisterView,
)

urlpatterns = [
    path('register/', RegisterView.as_view(), name='auth-register'),
    path('login/', LoginView.as_view(), name='auth-login'),
    path('logout/', LogoutView.as_view(), name='auth-logout'),
    path('refresh/', TokenRefreshView.as_view(), name='auth-refresh'),
    path('profile/', CurrentProfileView.as_view(), name='auth-profile'),
]
