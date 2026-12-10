"""Follow model: follower -> following, one relationship per pair."""

from django.conf import settings
from django.db import models
from django.db.models import F, Q


class Follow(models.Model):
    follower = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='following',   # users this account follows
    )
    following = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='followers',   # accounts following this user
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = 'Follow'
        verbose_name_plural = 'Follows'
        ordering = ('-created_at',)
        constraints = [
            models.UniqueConstraint(fields=('follower', 'following'),
                                    name='unique_follow_pair'),
            models.CheckConstraint(check=~Q(follower=F('following')),
                                   name='no_self_follow'),
        ]

    def __str__(self):
        return f'{self.follower.username} follows {self.following.username}'

    def clean(self):
        from django.core.exceptions import ValidationError
        if self.follower_id and self.follower_id == self.following_id:
            raise ValidationError('A user cannot follow themselves.')
