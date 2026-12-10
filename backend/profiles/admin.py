from django.contrib import admin
from django.contrib.auth import get_user_model

from profiles.models import Profile

User = get_user_model()


@admin.register(Profile)
class ProfileAdmin(admin.ModelAdmin):
    list_display = ('user', 'location', 'website', 'has_picture', 'created_at')
    search_fields = ('user__username', 'user__email', 'user__first_name', 'user__last_name')
    list_filter = ('created_at',)
    readonly_fields = ('created_at',)

    @admin.display(boolean=True, description='Picture')
    def has_picture(self, obj):
        return bool(obj.picture)
