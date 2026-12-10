"""Like model: one like per user per post (enforced at DB level)."""

from django.conf import settings
from django.db import models


class Like(models.Model):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='likes',
    )
    post = models.ForeignKey(
        'posts.Post',
        on_delete=models.CASCADE,
        related_name='likes',
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = 'Like'
        verbose_name_plural = 'Likes'
        ordering = ('-created_at',)
        constraints = [
            models.UniqueConstraint(fields=('user', 'post'),
                                    name='unique_like_per_user_per_post'),
        ]

    def __str__(self):
        return f'{self.user.username} likes post {self.post_id}'
