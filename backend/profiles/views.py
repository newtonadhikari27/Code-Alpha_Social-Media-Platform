"""Profile and user-directory API views."""

from django.contrib.auth import get_user_model
from django.db.models import Count
from django.shortcuts import get_object_or_404
from rest_framework import generics, permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.serializers import UserSerializer
from profiles.models import Profile
from profiles.serializers import ProfileDetailSerializer, ProfileUpdateSerializer

User = get_user_model()


class ProfileDetailView(APIView):
    """GET /api/profiles/<username>/ - public profile page data."""

    permission_classes = [permissions.AllowAny]

    def get(self, request, username):
        profile = get_object_or_404(Profile, user__username__iexact=username)
        return Response(ProfileDetailSerializer(profile, context={'request': request}).data)


class ProfileUpdateView(APIView):
    """PUT/PATCH /api/profiles/update/ - update the logged-in user's profile."""

    permission_classes = [permissions.IsAuthenticated]

    def get_object(self):
        profile, _ = Profile.objects.get_or_create(user=self.request.user)
        return profile

    def put(self, request):
        return self._update(request, partial=False)

    def patch(self, request):
        return self._update(request, partial=True)

    def _update(self, request, partial):
        profile = self.get_object()
        serializer = ProfileUpdateSerializer(
            profile, data=request.data, partial=partial,
            context={'request': request},
        )
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(ProfileDetailSerializer(profile, context={'request': request}).data)


class UserListView(generics.ListAPIView):
    """GET /api/users/ - directory of users, optional ?q= search filter."""

    serializer_class = UserSerializer
    permission_classes = [permissions.AllowAny]

    def get_queryset(self):
        queryset = User.objects.select_related('profile').order_by('id')
        query = self.request.query_params.get('q', '').strip()
        if query:
            from django.db.models import Q
            queryset = queryset.filter(
                Q(username__icontains=query)
                | Q(first_name__icontains=query)
                | Q(last_name__icontains=query)
            )
        return queryset


class UserDetailView(APIView):
    """GET /api/users/<id>/ - full data of a single user."""

    permission_classes = [permissions.AllowAny]

    def get(self, request, pk):
        user = get_object_or_404(User.objects.select_related('profile'), pk=pk)
        return Response(UserSerializer(user, context={'request': request}).data)


class SuggestedUsersView(APIView):
    """GET /api/users/suggested/ - users the viewer does not follow yet."""

    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        followed_ids = request.user.following.values_list('following_id', flat=True)
        queryset = (
            User.objects.exclude(id=request.user.id)
            .exclude(id__in=list(followed_ids))
            .annotate(followers_total=Count('followers', distinct=True))
            .order_by('-followers_total', 'id')[:12]
        )
        data = UserSerializer(queryset, many=True, context={'request': request}).data
        return Response({'count': len(data), 'results': data})
