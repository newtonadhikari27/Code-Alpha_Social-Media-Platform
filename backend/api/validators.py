"""Shared upload validators: allowed formats and size limits."""

import os

from django.core.files.images import get_image_dimensions
from rest_framework import serializers

ALLOWED_IMAGE_EXTENSIONS = ('jpg', 'jpeg', 'png', 'webp', 'gif')


def validate_image_file(max_mb: float = 5,
                        allowed_extensions=ALLOWED_IMAGE_EXTENSIONS,
                        min_dimension: int = 50):
    """Return a serializer validator for uploaded images.

    Checks file size, extension and that Pillow can actually open the file.
    """

    def _validate(value):
        if value.size > max_mb * 1024 * 1024:
            raise serializers.ValidationError(
                f'Image is too large. Maximum allowed size is {max_mb:g} MB.'
            )
        extension = os.path.splitext(value.name)[1].lower().lstrip('.')
        if extension not in allowed_extensions:
            allowed = ', '.join(allowed_extensions)
            raise serializers.ValidationError(
                f'Unsupported image type ".{extension}". Allowed: {allowed}.'
            )
        try:
            width, height = get_image_dimensions(value)
        except Exception:
            width = height = None
        if not width or not height:
            raise serializers.ValidationError('Uploaded file is not a valid image.')
        if width < min_dimension or height < min_dimension:
            raise serializers.ValidationError(
                f'Image is too small. Minimum size is {min_dimension}x{min_dimension}px.'
            )
        return value

    return _validate
