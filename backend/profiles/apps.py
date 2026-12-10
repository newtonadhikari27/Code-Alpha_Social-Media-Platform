from django.apps import AppConfig


class ProfilesConfig(AppConfig):
    default_auto_field = 'django.db.models.BigAutoField'
    name = 'profiles'
    verbose_name = 'Profiles'

    def ready(self):
        # Auto-create a Profile for every new User.
        from profiles import signals  # noqa: F401
