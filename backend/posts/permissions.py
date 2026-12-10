"""Object-level permission: only the author (or an admin) can modify."""

from rest_framework import permissions


class IsPostOwnerOrAdmin(permissions.BasePermission):
    message = 'You do not have permission to modify this post.'

    def has_object_permission(self, request, view, obj):
        if request.method in permissions.SAFE_METHODS:
            return True
        return obj.user == request.user or request.user.is_staff


class IsCommentOwnerOrAdmin(permissions.BasePermission):
    message = 'You do not have permission to modify this comment.'

    def has_object_permission(self, request, view, obj):
        if request.method in permissions.SAFE_METHODS:
            return True
        return obj.user == request.user or request.user.is_staff
