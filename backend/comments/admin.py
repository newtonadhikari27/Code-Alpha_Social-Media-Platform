from django.contrib import admin

from comments.models import Comment


@admin.register(Comment)
class CommentAdmin(admin.ModelAdmin):
    list_display = ('id', 'author', 'post_id', 'short_content', 'created_at')
    search_fields = ('content', 'user__username')
    list_filter = ('created_at',)

    @admin.display(description='Author', ordering='user__username')
    def author(self, obj):
        return obj.user.username

    @admin.display(description='Content')
    def short_content(self, obj):
        return (obj.content[:80] + '…') if len(obj.content) > 80 else obj.content
