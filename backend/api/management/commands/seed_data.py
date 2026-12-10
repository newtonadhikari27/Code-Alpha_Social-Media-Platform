"""
Populate the database with realistic demo data:

    python manage.py seed_data            # seed if empty
    python manage.py seed_data --force    # wipe seed users and re-seed

Creates 8 demo users (password: Alpha@2026), an admin superuser
(admin / Admin@2026), posts with generated images, likes, comments,
follow relationships and notifications.
"""

import math
import os
import random
from datetime import timedelta

from django.conf import settings
from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand
from django.utils import timezone

User = get_user_model()

SEED_USERS = [
    ('alice_johnson', 'Alice', 'Johnson',
     'Travel photographer & coffee lover ☕ | Sharing my world one photo at a time',
     'Lisbon, Portugal', 'https://alicejohnson.example.com'),
    ('bob_smith', 'Bob', 'Smith',
     'Full-stack developer building cool things with Django 🐍',
     'Austin, TX', ''),
    ('carla_dev', 'Carla', 'Mendes',
     'UI/UX designer. Pixels with purpose. Typography nerd. #design',
     'Berlin, Germany', ''),
    ('david_kim', 'David', 'Kim',
     'Runner, reader, foodie. Documenting the journey one mile at a time.',
     'Seoul, South Korea', ''),
    ('emma_wilson', 'Emma', 'Wilson',
     'Plant mom 🌿 | Vintage markets & film photography',
     'Portland, OR', ''),
    ('frank_miles', 'Frank', 'Miles',
     'On a mission to visit 50 countries before 40 ✈️ #travel',
     'Nairobi, Kenya', ''),
    ('grace_liu', 'Grace', 'Liu',
     'ML researcher by day, baker by night 🥐',
     'Toronto, Canada', ''),
    ('henry_diaz', 'Henry', 'Diaz',
     'Music producer. Vinyl collector. Dog person. 🎧',
     'Medellín, Colombia', ''),
]

SEED_ADMIN = ('admin', 'admin@codealpha.local', 'Admin', 'User', 'Admin@2026')
SEED_PASSWORD = 'Alpha@2026'

CAPTIONS = [
    'Golden hour in the old town ✨ #sunset #travel',
    'Shippped a new feature today. Django + DRF never disappoints 🚀 #coding',
    'New design system explorations — clean, bold, accessible. #ui #design',
    'Morning run along the river: 10k done ✅ #fitness #running',
    'My monstera finally has a new leaf 🌿 #plants #greenhouse',
    'Third country of the year. The mountains here are unreal 🏔️ #wanderlust',
    'Fresh croissants out of the oven. Baking is just chemistry you can eat 🥐',
    'New track drops Friday. Synths, drums, and a lot of reverb 🎧 #music',
    'Coffee shop work session — espresso number three ☕ # remotework',
    'Sunset views from the train window. Sometimes the journey IS the destination.',
    'Refactored the feed algorithm today. Now showing posts from people you follow!',
    'Exploring color gradients for a client landing page 💜 #design',
    'Weekend hike with friends. 14 km, zero regrets 🥾 #hiking',
    'The plant corner is officially out of control (no regrets) 🪴',
    'Street food tour tonight — 6 stalls, 1 stomach. Wish me luck 🍜',
    'Late night studio session. Nothing beats analog warmth 🎛️ #vinyl',
    'Blue skies and big dreams over the harbor today ⛵ #citylife',
    'Reading "Designing Data-Intensive Applications" for the second time. Still brilliant 📚',
]

COMMENTS = [
    'This is amazing! 😍',
    'Great shot, love the colors!',
    'Where is this? Adding it to my list.',
    'So inspiring, keep it up!',
    'The composition here is perfect 🔥',
    'I need details on how you did this!',
    'Beautiful 😊',
    'This made my day!',
    'Congratulations, well deserved!',
    'Tell me your secret 🙌',
    'Wow, stunning view!',
    'Saving this for later, thanks for sharing.',
]

FOLLOW_PAIRS = [
    ('alice_johnson', ['bob_smith', 'carla_dev', 'david_kim', 'emma_wilson']),
    ('bob_smith', ['alice_johnson', 'carla_dev', 'grace_liu']),
    ('carla_dev', ['alice_johnson', 'bob_smith', 'emma_wilson', 'henry_diaz']),
    ('david_kim', ['alice_johnson', 'frank_miles', 'grace_liu']),
    ('emma_wilson', ['alice_johnson', 'carla_dev', 'frank_miles']),
    ('frank_miles', ['alice_johnson', 'david_kim', 'emma_wilson', 'bob_smith']),
    ('grace_liu', ['bob_smith', 'david_kim', 'henry_diaz']),
    ('henry_diaz', ['carla_dev', 'grace_liu', 'alice_johnson']),
]

PALETTES = [
    ((99, 102, 241), (168, 85, 247)),    # indigo -> violet
    ((236, 72, 153), (251, 146, 60)),    # pink -> orange
    ((16, 185, 129), (59, 130, 246)),    # emerald -> blue
    ((245, 158, 11), (239, 68, 68)),     # amber -> red
    ((14, 165, 233), (139, 92, 246)),    # sky -> purple
    ((20, 184, 166), (34, 197, 94)),     # teal -> green
    ((244, 63, 94), (168, 85, 247)),     # rose -> purple
    ((59, 130, 246), (6, 182, 212)),     # blue -> cyan
    ((251, 191, 36), (244, 114, 182)),   # yellow -> pink
    ((129, 140, 248), (232, 121, 249)),  # periwinkle -> fuchsia
]


def _load_font(size, bold=True):
    candidates = [
        '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',
        '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',
        'C:/Windows/Fonts/arialbd.ttf',
        'C:/Windows/Fonts/arial.ttf',
        '/System/Library/Fonts/Helvetica.ttc',
    ]
    from PIL import ImageFont
    for path in candidates:
        if os.path.exists(path):
            try:
                return ImageFont.truetype(path, size)
            except Exception:
                continue
    return ImageFont.load_default()


def _gradient_image(size, color_top, color_bottom):
    from PIL import Image, ImageDraw
    img = Image.new('RGB', (size, size))
    draw = ImageDraw.Draw(img)
    for y in range(size):
        ratio = y / max(size - 1, 1)
        r = int(color_top[0] + (color_bottom[0] - color_top[0]) * ratio)
        g = int(color_top[1] + (color_bottom[1] - color_top[1]) * ratio)
        b = int(color_top[2] + (color_bottom[2] - color_top[2]) * ratio)
        draw.line((0, y, size, y), fill=(r, g, b))
    return img


def generate_avatar(path, initials, palette):
    """A 400x400 gradient avatar with the user's initials."""
    from PIL import Image, ImageDraw
    size = 400
    c1, c2 = palette
    img = _gradient_image(size, c1, c2)
    overlay = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    draw = ImageDraw.Draw(overlay)
    draw.ellipse((-size * 0.35, size * 0.55, size * 0.6, size * 1.45),
                 fill=(255, 255, 255, 38))
    img = Image.alpha_composite(img.convert('RGBA'), overlay).convert('RGB')

    draw = ImageDraw.Draw(img)
    font = _load_font(150)
    text = initials.upper()
    bbox = draw.textbbox((0, 0), text, font=font)
    text_w, text_h = bbox[2] - bbox[0], bbox[3] - bbox[1]
    draw.text(((size - text_w) / 2 - bbox[0], (size - text_h) / 2 - bbox[1]),
              text, font=font, fill=(255, 255, 255))
    img.save(path, 'JPEG', quality=90)


def generate_post_image(path, index):
    """An abstract 1080x1080 gradient artwork for a demo post."""
    from PIL import Image, ImageDraw, ImageFilter
    size = 1080
    rng = random.Random(index)
    c1, c2 = PALETTES[index % len(PALETTES)]
    img = _gradient_image(size, c1, c2)

    overlay = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    draw = ImageDraw.Draw(overlay)
    # large soft circles
    for _ in range(rng.randint(4, 7)):
        radius = rng.randint(120, 420)
        x, y = rng.randint(-100, size + 100), rng.randint(-100, size + 100)
        alpha = rng.randint(18, 46)
        color = (255, 255, 255, alpha) if rng.random() < 0.7 else (0, 0, 0, alpha)
        draw.ellipse((x - radius, y - radius, x + radius, y + radius), fill=color)
    # one crisp ring
    ring_x = rng.randint(200, size - 200)
    ring_y = rng.randint(200, size - 200)
    ring_r = rng.randint(150, 300)
    draw.ellipse((ring_x - ring_r, ring_y - ring_r, ring_x + ring_r, ring_y + ring_r),
                 outline=(255, 255, 255, 130), width=10)
    # diagonal light band
    band = rng.randint(60, 140)
    offset = rng.randint(0, size)
    draw.polygon([(0, offset), (size, offset - band - 200),
                  (size, offset - band - 60), (0, offset + 140)],
                 fill=(255, 255, 255, 26))
    overlay = overlay.filter(ImageFilter.GaussianBlur(6))
    img = Image.alpha_composite(img.convert('RGBA'), overlay).convert('RGB')

    img.save(path, 'JPEG', quality=88)


class Command(BaseCommand):
    help = 'Seed the database with demo users, posts, likes, comments, follows.'

    def add_arguments(self, parser):
        parser.add_argument('--force', action='store_true',
                            help='Delete previously seeded users first.')

    def handle(self, *args, **options):
        force = options['force']
        rng = random.Random(2026)
        seed_usernames = [u[0] for u in SEED_USERS] + [SEED_ADMIN[0]]

        existing = User.objects.filter(username__in=seed_usernames)
        if existing.exists():
            if not force:
                self.stdout.write(self.style.WARNING(
                    'Seed users already exist. Use --force to re-seed.'))
                return
            self.stdout.write('Deleting previous seed data...')
            existing.delete()

        self.stdout.write('Creating superuser...')
        if not User.objects.filter(username=SEED_ADMIN[0]).exists():
            User.objects.create_superuser(
                username=SEED_ADMIN[0],
                email=SEED_ADMIN[1],
                password=SEED_ADMIN[4],
                first_name=SEED_ADMIN[2],
                last_name=SEED_ADMIN[3],
            )

        self.stdout.write('Creating demo users and profiles...')
        users = {}
        media_root = settings.MEDIA_ROOT
        for idx, (username, first, last, bio, location, website) in enumerate(SEED_USERS):
            user = User.objects.create_user(
                username=username,
                email=f'{username}@codealpha.social',
                password=SEED_PASSWORD,
                first_name=first,
                last_name=last,
            )
            profile = user.profile
            initials = (first[0] + last[0]).upper()
            avatar_rel = f'profiles/{username}_avatar.jpg'
            avatar_abs = os.path.join(media_root, avatar_rel)
            os.makedirs(os.path.dirname(avatar_abs), exist_ok=True)
            generate_avatar(avatar_abs, initials, PALETTES[idx % len(PALETTES)])
            profile.picture.name = avatar_rel
            profile.bio = bio
            profile.location = location
            profile.website = website
            profile.save()
            users[username] = user

        self.stdout.write('Creating follows...')
        follows = {}
        for follower_name, following_names in FOLLOW_PAIRS:
            follower = users[follower_name]
            for target_name in following_names:
                follow = follower.following.create(following=users[target_name])
                follows[(follower_name, target_name)] = follow

        self.stdout.write('Creating posts with generated images...')
        posts = []
        post_index = 0
        now = timezone.now()
        for username, first, last, *_ in SEED_USERS:
            user = users[username]
            post_count = rng.randint(2, 4)
            for p in range(post_count):
                caption = CAPTIONS[post_index % len(CAPTIONS)]
                image_rel = f'posts/{username}_post{p + 1}.jpg'
                image_abs = os.path.join(media_root, image_rel)
                os.makedirs(os.path.dirname(image_abs), exist_ok=True)
                generate_post_image(image_abs, post_index)
                post = user.posts.create(caption=caption)
                post.image.name = image_rel
                post.save()
                post_index += 1
                posts.append(post)

        self.stdout.write('Creating likes and comments...')
        like_count = comment_count = 0
        for i, post in enumerate(posts):
            likers = rng.sample(list(users.values()), rng.randint(2, 6))
            for liker in likers:
                if liker.id == post.user_id:
                    continue
                like, created = post.likes.get_or_create(user=liker)
                if created:
                    like_count += 1
            commenters = rng.sample(list(users.values()), rng.randint(1, 4))
            for commenter in commenters:
                if commenter.id == post.user_id:
                    continue
                post.comments.create(
                    user=commenter,
                    content=rng.choice(COMMENTS),
                )
                comment_count += 1

        self.stdout.write('Backdating content for a realistic feed...')
        for i, post in enumerate(posts):
            created = now - timedelta(hours=(len(posts) - i) * 9 + rng.randint(0, 5))
            post.likes.update(created_at=created + timedelta(hours=1))
            post.comments.update(created_at=created + timedelta(hours=2))
            Post_model = type(post)
            Post_model.objects.filter(pk=post.pk).update(created_at=created,
                                                         updated_at=created)

        # Spread follow dates out a bit (always in the past)
        for j, ((follower_name, target_name), follow) in enumerate(follows.items()):
            type(follow).objects.filter(pk=follow.pk).update(
                created_at=now - timedelta(days=1 + (j % 20)))

        self.stdout.write('Marking older notifications as read...')
        from notifications.models import Notification
        notifications = list(Notification.objects.order_by('created_at'))
        if len(notifications) > 3:
            older_ids = [n.id for n in notifications[:-3]]
            Notification.objects.filter(id__in=older_ids).update(is_read=True)

        self.stdout.write(self.style.SUCCESS(
            f'Seeded {len(users)} users, {len(posts)} posts, '
            f'{like_count} likes, {comment_count} comments, '
            f'{len(follows)} follows.'))
        self.stdout.write(self.style.SUCCESS(
            'Demo accounts: username "alice_johnson" (or any seeded user), '
            f'password "{SEED_PASSWORD}".'))
        self.stdout.write(self.style.SUCCESS(
            'Admin account: username "admin", password "Admin@2026" '
            '-> /admin/'))
