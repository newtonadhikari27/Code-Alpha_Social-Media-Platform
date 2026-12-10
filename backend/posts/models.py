"""Post model: caption + image, authored by a user."""

from django.conf import settings
from django.db import models


class Post(models.Model):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='posts',
    )
    caption = models.TextField(blank=True, max_length=2200)
    image = models.ImageField(upload_to='posts/%Y/%m/')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = 'Post'
        verbose_name_plural = 'Posts'
        ordering = ('-created_at',)
        indexes = [
            models.Index(fields=['user', '-created_at']),
        ]

    def __str__(self):
        caption = (self.caption or '').strip()
        preview = (caption[:40] + '…') if len(caption) > 40 else caption
        return f'{self.user.username}: {preview or "(image post)"}'
