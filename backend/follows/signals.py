"""Notify a user when someone follows them."""

from django.db.models.signals import post_save
from django.dispatch import receiver

from follows.models import Follow
from notifications.models import Notification


@receiver(post_save, sender=Follow)
def notify_user_on_follow(sender, instance, created, **kwargs):
    if not created:
        return
    if instance.follower_id == instance.following_id:
        return
    Notification.objects.create(
        recipient_id=instance.following_id,
        sender=instance.follower,
        notification_type=Notification.TYPE_FOLLOW,
    )
