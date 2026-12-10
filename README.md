# CodeAlpha_SocialMediaPlatform

A complete, modern, fully functional social media platform built for the
**CodeAlpha Full Stack Development Internship — Task 2**.

Users can register, create profiles, publish photo posts, like, comment,
follow each other, search, and receive notifications — all through a
Django REST Framework API consumed by a vanilla-JS single-page-style
frontend.

---

## ✨ Features

| # | Feature | Highlights |
|---|---------|-----------|
| 1 | **Home page / social feed** | Responsive navbar, search bar, "My Feed" (followed users) & "Discover" (recent posts) tabs, create-post box, suggested users, sidebar, bottom nav on mobile |
| 2 | **Registration & authentication** | Register / login / logout, JWT (Simple JWT) with silent refresh, secure password hashing, unique username & email validation, error & success messages |
| 3 | **User profiles** | Profile picture upload, bio, location, website, followers / following / posts counts, edit profile, view others' profiles, follow & unfollow buttons |
| 4 | **Posts management** | Create posts with image + caption, edit caption, delete, view details, author + date display, multiple posts per user, image validation (type & size) |
| 5 | **Like system** | Like / unlike, total likes, one like per user per post (DB constraint), double-tap heart animation, list of users who liked a post |
| 6 | **Comment system** | Add / edit / delete comments (own only), author + timestamp, updates without page reloads |
| 7 | **Follow & unfollow** | Follow / unfollow, no self-follow, no duplicates (DB constraint), followers & following lists, personalized feed |
| 8 | **Search** | Users by username / first / last name, posts by caption, tabbed results |
| 9 | **Notifications** | Likes, comments and follows create notifications; unread badge; mark one / all as read |
| 10 | **User dashboard** | Profile shortcut, edit profile, manage posts, view followers & following, notifications, logout |
| 11 | **Admin panel** | Django admin for users, posts, comments, likes, follows, notifications with search, filters and image previews |
| 12 | **Database models** | Profile, Post, Like, Comment, Follow, Notification (+ Django's built-in `User`) |

---

## 🛠 Technology stack

**Backend**
- Python 3 + Django 5
- Django REST Framework
- JWT authentication — `djangorestframework-simplejwt`
- SQLite (development) · PostgreSQL-ready (environment variables)
- Django ORM, migrations, signals, custom management command
- Pillow for image validation and generated demo images

**Frontend**
- HTML5, CSS3, vanilla JavaScript
- Fetch API for all backend communication
- No frameworks — a hand-crafted Instagram/Facebook/Twitter-inspired UI

---

## 📁 Project structure

```
CodeAlpha_SocialMediaPlatform/
├── backend/
│   ├── manage.py
│   ├── config/                 # settings, urls, wsgi, asgi
│   ├── accounts/               # register / login / logout / me (JWT)
│   ├── profiles/               # Profile model, profile & user endpoints
│   ├── posts/                  # Post model, CRUD, feed
│   ├── comments/               # Comment model + endpoints
│   ├── likes/                  # Like model + endpoints
│   ├── follows/                # Follow model + endpoints
│   ├── notifications/          # Notification model + endpoints
│   ├── api/                    # search endpoint, pagination, validators, seed_data
│   ├── requirements.txt
│   └── .env.example
├── frontend/
│   ├── index.html              # landing page
│   ├── login.html / register.html
│   ├── feed.html / profile.html / edit-profile.html
│   ├── create-post.html / post-details.html
│   ├── search.html / notifications.html
│   ├── css/  (style.css, responsive.css, auth.css)
│   └── js/   (main, auth, feed, posts, profile, likes, comments, follows, search, notifications)
├── README.md
└── .gitignore
```

In development the Django server also serves the `frontend/` folder, so the
whole product runs from a single command (see below). In production the
frontend can be served by any static host — set the API origin in
`frontend/js/main.js` (`API_BASE`) if it differs.

---

## 🚀 Getting started

### 1. Prerequisites
- Python 3.10+ (3.12 recommended)

### 2. Clone & enter the project
```bash
git clone https://github.com/<your-username>/CodeAlpha_SocialMediaPlatform.git
cd CodeAlpha_SocialMediaPlatform/backend
```

### 3. Create a virtual environment & install dependencies
```bash
# Windows
python -m venv venv
venv\Scripts\activate
# macOS / Linux
python3 -m venv venv
source venv/bin/activate

pip install -r requirements.txt
```

### 4. Configure environment variables (optional in dev)
```bash
cp .env.example .env        # Windows: copy .env.example .env
```
Development works with the defaults (SQLite + a development secret key).
For anything public, set `SECRET_KEY`, `DEBUG=False`, `ALLOWED_HOSTS`,
and optionally the PostgreSQL variables.

### 5. Run migrations
```bash
python manage.py makemigrations
python manage.py migrate
```

### 6. Create a superuser (or use the seeded one)
```bash
python manage.py createsuperuser
```

### 7. Seed the database with demo content
```bash
python manage.py seed_data            # seeds if empty
python manage.py seed_data --force    # wipe seed users and re-seed
```
This creates 8 demo users, 25 posts with generated artwork images,
likes, comments, follows and notifications. Re-running is safe.

### 8. Start the server
```bash
python manage.py runserver
```

### 9. Open the app
- **Landing page:** http://127.0.0.1:8000/
- **Admin panel:** http://127.0.0.1:8000/admin/

### 🔑 Demo accounts (after seeding)

| Role | Username | Password |
|------|----------|----------|
| Demo user (any of 8) | `alice_johnson`, `bob_smith`, `carla_dev`, `david_kim`, `emma_wilson`, `frank_miles`, `grace_liu`, `henry_diaz` | `Alpha@2026` |
| Admin | `admin` | `Admin@2026` |

---

## 🔌 REST API reference

Base URL: `http://127.0.0.1:8000`
Protected endpoints require the header `Authorization: Bearer <access_token>`.

### Authentication
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | `/api/auth/register/` | Create account (returns tokens + user) | Public |
| POST | `/api/auth/login/` | Login with username **or** email → tokens | Public |
| POST | `/api/auth/logout/` | Blacklist refresh token | ✅ |
| POST | `/api/auth/refresh/` | Rotate access token | Public (refresh token) |
| GET | `/api/auth/profile/` | Current authenticated user | ✅ |

### Users & profiles
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/api/users/` | User directory (`?q=`, paginated) | Public |
| GET | `/api/users/<id>/` | Single user detail | Public |
| GET | `/api/users/suggested/` | Suggested users to follow | ✅ |
| GET | `/api/profiles/<username>/` | Public profile data | Public |
| PUT / PATCH | `/api/profiles/update/` | Update **own** profile (multipart allowed) | ✅ |
| GET | `/api/profiles/<username>/posts/` | Posts of a user (paginated) | Public |

### Posts
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/api/posts/` | Recent posts (paginated) | Public |
| POST | `/api/posts/create/` (or `POST /api/posts/`) | Create post (image + caption) | ✅ |
| GET | `/api/posts/<id>/` | Post detail | Public |
| PUT / PATCH | `/api/posts/<id>/update/` | Update own post | Owner |
| DELETE | `/api/posts/<id>/delete/` | Delete own post | Owner |
| GET | `/api/feed/` | Posts from followed users + own | ✅ |

### Likes
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | `/api/posts/<id>/like/` | Like (duplicate-safe) | ✅ |
| DELETE | `/api/posts/<id>/unlike/` | Remove like | ✅ |
| GET | `/api/posts/<id>/likes/` | Users who liked | Public |

### Comments
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/api/posts/<id>/comments/` | Comments for a post (paginated) | Public |
| POST | `/api/posts/<id>/comments/` | Add comment | ✅ |
| PUT / PATCH | `/api/comments/<id>/` | Edit own comment | Owner |
| DELETE | `/api/comments/<id>/` | Delete own comment | Owner |

### Follow system
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | `/api/users/<id>/follow/` | Follow (no self / duplicates) | ✅ |
| DELETE | `/api/users/<id>/unfollow/` | Unfollow | ✅ |
| GET | `/api/users/<id>/followers/` | Followers list | Public |
| GET | `/api/users/<id>/following/` | Following list | Public |

### Search & notifications
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/api/search/?q=keyword` | Users + posts matching | Public |
| GET | `/api/notifications/` | Own notifications (paginated) | ✅ |
| PUT | `/api/notifications/<id>/read/` | Mark one as read | ✅ |
| PUT | `/api/notifications/read-all/` | Mark all as read | ✅ |
| GET | `/api/notifications/unread-count/` | Badge counter | ✅ |

Pagination: `?page=2`, page size override `?page_size=20` (max 50).

---

## 🧪 Testing the workflows

Run the server, then walk through this checklist (all flows are wired up):

1. **Register** a new account at `register.html` → you are logged in automatically.
2. **Log out** from the avatar dropdown, **log in** again (try the email address too).
3. **Create a post** with an image at `create-post.html` (drag & drop works).
4. **Edit** the post caption and **delete** a post from the card menu / details page.
5. **Like / unlike** posts (try double-clicking the photo).
6. **Comment**, then **edit** and **delete** your comment on the post details page.
7. **Follow / unfollow** users from suggestions, search or a profile page.
8. **View followers / following** lists via the profile stats.
9. **Search** for users (`alice`) and posts (`travel`) at `search.html`.
10. **Check notifications** — like/comment/follow as another user, then view the badge and page as the recipient; mark all as read.
11. **Personalized feed** — the *My Feed* tab only shows posts from followed users + your own; *Discover* shows everything.
12. **Permissions** — verify you cannot see edit/delete controls on other users' posts/comments; the API rejects attempts with `403`.

The Django admin (`/admin/`) additionally lets you review every model, delete
inappropriate content and monitor platform activity.

---

## 🔒 Security

- Passwords hashed with Django's PBKDF2 hasher + password validators.
- JWT access (60 min) / refresh (7 days) tokens with rotation & blacklisting on logout.
- Protected API endpoints; object-level owner checks for edits/deletes.
- Input validation server-side (DRF serializers) and client-side; uploaded images
  validated for type, size and integrity; uploaded size limits configured.
- Duplicate likes / follows prevented by database constraints; self-follow blocked.
- Profile modifications restricted to the owner; user content HTML-escaped in the UI.
- Secret key, debug mode and database credentials read from environment variables (`.env`).
- CORS configured via `django-cors-headers` (open in DEBUG, restricted via env in production).

---

## ☁️ GitHub upload instructions

1. Create a new empty repository on GitHub named `CodeAlpha_SocialMediaPlatform`
   (do **not** initialize it with a README).
2. From the project root:
   ```bash
   git init
   git add .
   git commit -m "CodeAlpha Task 2: Social Media Platform"
   git branch -M main
   git remote add origin https://github.com/<your-username>/CodeAlpha_SocialMediaPlatform.git
   git push -u origin main
   ```
3. Add screenshots to a `docs/` folder and reference them in this README for
   extra polish. `.gitignore` already excludes `venv/`, `db.sqlite3`, `media/`
   and `.env`.

## 🌍 Deployment instructions

### 1. Environment & database (PostgreSQL)
Provision PostgreSQL and set in `backend/.env` (or your platform's env vars):
```
SECRET_KEY=<long random string>
DEBUG=False
ALLOWED_HOSTS=your-domain.com,your-api-host
CORS_ALLOWED_ORIGINS=https://your-frontend-domain.com
POSTGRES_DB=socialmedia
POSTGRES_USER=social_user
POSTGRES_PASSWORD=<password>
POSTGRES_HOST=<host>
POSTGRES_PORT=5432
```

### 2. Production server
```bash
pip install -r requirements.txt gunicorn whitenoise
python manage.py migrate
python manage.py collectstatic
gunicorn config.wsgi:application --bind 0.0.0.0:8000
```
Enable `whitenoise` by adding it to `MIDDLEWARE` (right after
`SecurityMiddleware`) and serve the `frontend/` folder from nginx or any
static host (point it at the folder, with `index.html` as the default).
Nginx should also serve `/media/` from `backend/media/` and proxy `/api/`,
`/admin/` and `/` to gunicorn.

### 3. One-click platforms
- **Render / Railway:** start command
  `python manage.py migrate && python manage.py collectstatic --noinput && gunicorn config.wsgi:application`
  — add the environment variables from step 1, and a persistent disk for `media/`.
- **PythonAnywhere:** upload the project, create a virtualenv, set the WSGI
  module to `config.wsgi`, run migrations in a console, serve the frontend
  from the static files section.

### 4. Demo data on a fresh deployment
```bash
python manage.py seed_data
```

---

## 📄 Notes

- Demo profile/post images are generated programmatically at seed time —
  no external downloads required.
- This project was created for the CodeAlpha Full Stack Development
  Internship (Task 2) and is free to use for learning purposes.
