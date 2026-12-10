from django.contrib import admin

from likes.models import Like


@admin.register(Like)
class LikeAdmin(admin.ModelAdmin):
    list_display = ('id', 'user', 'post_id', 'post_author', 'created_at')
    search_fields = ('user__username', 'post__caption')
    list_filter = ('created_at',)

    @admin.display(description='Post author')
    def post_author(self, obj):
        return obj.post.user.username
