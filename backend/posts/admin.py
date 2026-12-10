from django.contrib import admin
from django.utils.html import format_html

from posts.models import Post


@admin.register(Post)
class PostAdmin(admin.ModelAdmin):
    list_display = ('id', 'author_username', 'short_caption', 'image_preview',
                    'likes_count_display', 'comments_count_display', 'created_at')
    list_filter = ('created_at', 'user')
    search_fields = ('caption', 'user__username')
    date_hierarchy = 'created_at'
    readonly_fields = ('created_at', 'updated_at', 'image_preview')

    @admin.display(description='Author', ordering='user__username')
    def author_username(self, obj):
        return obj.user.username

    @admin.display(description='Caption')
    def short_caption(self, obj):
        caption = (obj.caption or '').strip()
        return (caption[:60] + '…') if len(caption) > 60 else (caption or '(no caption)')

    @admin.display(description='Image')
    def image_preview(self, obj):
        if obj.image:
            return format_html(
                '<img src="{}" style="max-height:60px;border-radius:6px" />',
                obj.image.url,
            )
        return '—'

    @admin.display(description='Likes')
    def likes_count_display(self, obj):
        return obj.likes.count()

    @admin.display(description='Comments')
    def comments_count_display(self, obj):
        return obj.comments.count()
