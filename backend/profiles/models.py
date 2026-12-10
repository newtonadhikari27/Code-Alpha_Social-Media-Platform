"""User profile model: pictures, bio and social metadata."""

from django.conf import settings
from django.db import models


class Profile(models.Model):
    """Extends the built-in User with social-profile information."""

    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='profile',
    )
    picture = models.ImageField(
        upload_to='profiles/', blank=True, null=True, verbose_name='profile picture'
    )
    bio = models.TextField(blank=True, max_length=500)
    location = models.CharField(max_length=100, blank=True)
    website = models.URLField(max_length=200, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = 'Profile'
        verbose_name_plural = 'Profiles'
        ordering = ('-created_at',)

    def __str__(self):
        return f'Profile of {self.user.username}'

    @property
    def full_name(self):
        return self.user.get_full_name() or self.user.username
