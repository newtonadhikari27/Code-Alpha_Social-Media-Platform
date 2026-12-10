"""Notify the post author when someone comments on their post."""

from django.db.models.signals import post_save
from django.dispatch import receiver

from comments.models import Comment
from notifications.models import Notification


@receiver(post_save, sender=Comment)
def notify_post_author_on_comment(sender, instance, created, **kwargs):
    if not created:
        return
    post_author = instance.post.user_id
    if post_author == instance.user_id:
        return
    Notification.objects.create(
        recipient_id=post_author,
        sender=instance.user,
        notification_type=Notification.TYPE_COMMENT,
        post=instance.post,
        preview=instance.content[:120],
    )
