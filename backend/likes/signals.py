"""Notify the post author when someone likes their post."""

from django.db.models.signals import post_save
from django.dispatch import receiver

from likes.models import Like
from notifications.models import Notification


@receiver(post_save, sender=Like)
def notify_post_author_on_like(sender, instance, created, **kwargs):
    if not created:
        return
    if instance.post.user_id == instance.user_id:
        return
    Notification.objects.create(
        recipient_id=instance.post.user_id,
        sender=instance.user,
        notification_type=Notification.TYPE_LIKE,
        post=instance.post,
    )
