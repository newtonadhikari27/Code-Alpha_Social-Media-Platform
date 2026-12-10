/* ==========================================================================
   CodeAlpha Social — profile.js
   Profile page (own + others) and edit-profile page.
   ========================================================================== */

'use strict';

/* =========================  Profile page  ========================= */

(function initProfilePage() {
  const container = document.getElementById('profile-container');
  if (!container || !window.location.pathname.endsWith('profile.html')) return;

  const usernameParam = qs('username');
  const me = CAAuth.getUser();
  const isOwnProfile = !usernameParam || (me && usernameParam.toLowerCase() === (me.username || '').toLowerCase());
  const profilePath = isOwnProfile ? 'profile.html' : `profile.html?username=${encodeURIComponent(usernameParam)}`;
  document.title = (isOwnProfile ? 'My profile' : `@${usernameParam}`) + ' — CodeAlpha Social';

  let currentProfile = null;
  let postsPage = 1;
  let postsHasMore = true;
  let postsLoading = false;

  const grid = document.getElementById('profile-posts-grid');
  const loadMoreBtn = document.getElementById('load-more-btn');

  /* ----- header ----- */
  async function loadProfile() {
    const target = isOwnProfile ? (me ? me.username : null) : usernameParam;
    if (!target) {
      if (!CAAuth.requireAuth()) return;
      return;
    }
    // The static card markup doubles as the loading state ("Loading…", "–").

    try {
      const data = await apiFetch(`/api/profiles/${encodeURIComponent(target)}/`);
      currentProfile = data;
      renderHeader(data);
      loadPosts();
    } catch (err) {
      container.innerHTML = err.status === 404
        ? emptyStateHTML({
            icon: Icons.userEmpty(),
            title: 'User not found',
            text: `No user named "${usernameParam}" exists on CodeAlpha Social.`,
            actionHTML: '<a class="btn btn-primary" href="search.html">Search people</a>',
          })
        : emptyStateHTML({
            icon: Icons.alert(),
            title: 'Could not load profile',
            text: err.message || 'Please try again.',
            actionHTML: '<a class="btn btn-primary" href="feed.html">Back to feed</a>',
          });
      grid.innerHTML = '';
    }
  }

  function renderHeader(profile) {
    const avatarImg = document.getElementById('profile-avatar');
    avatarImg.src = avatarSrc(profile.avatar, profile.full_name || profile.username);
    avatarImg.onerror = () => { avatarImg.src = initialsAvatar(profile.full_name || profile.username); };

    document.getElementById('profile-fullname').textContent = profile.full_name || profile.username;
    document.getElementById('profile-username').textContent = '@' + profile.username;
    document.getElementById('stat-posts').textContent = profile.posts_count;
    document.getElementById('stat-followers').textContent = profile.followers_count;
    document.getElementById('stat-following').textContent = profile.following_count;

    const bioEl = document.getElementById('profile-bio');
    bioEl.textContent = profile.bio || '';
    bioEl.style.display = profile.bio ? '' : 'none';

    const locLine = document.getElementById('meta-location');
    if (profile.location) {
      locLine.classList.remove('hidden');
      locLine.querySelector('span').textContent = profile.location;
    }
    const webLine = document.getElementById('meta-website');
    if (profile.website) {
      webLine.classList.remove('hidden');
      const link = webLine.querySelector('a');
      link.href = profile.website;
      link.textContent = profile.website.replace(/^https?:\/\//, '');
    }

    renderActions(profile);
  }

  function renderActions(profile) {
    const actions = document.getElementById('profile-actions');
    if (profile.is_self) {
      actions.innerHTML = `
        <a class="btn btn-primary" href="edit-profile.html">${Icons.edit()} Edit profile</a>
        <a class="btn btn-light" href="create-post.html">${Icons.plus()} New post</a>`;
    } else if (CAAuth.isLoggedIn()) {
      actions.innerHTML = `
        <button type="button" class="btn ${profile.is_following ? 'btn-light' : 'btn-primary'}"
                id="profile-follow-btn"
                data-user-id="${profile.user_id}"
                data-following="${profile.is_following ? 'true' : 'false'}">
          ${profile.is_following ? 'Following ✓' : 'Follow'}
        </button>
        <a class="btn btn-light" href="search.html">${Icons.searchBig()} Discover</a>`;
      const btn = document.getElementById('profile-follow-btn');
      btn.addEventListener('click', async () => {
        btn.disabled = true;
        try {
          const wasFollowing = btn.dataset.following === 'true';
          const data = wasFollowing
            ? await apiFetch(`/api/users/${profile.user_id}/unfollow/`, { method: 'DELETE' })
            : await apiFetch(`/api/users/${profile.user_id}/follow/`, { method: 'POST' });
          btn.dataset.following = data.following ? 'true' : 'false';
          btn.className = `btn ${data.following ? 'btn-light' : 'btn-primary'}`;
          btn.textContent = data.following ? 'Following ✓' : 'Follow';
          document.getElementById('stat-followers').textContent = data.followers_count;
          toast(data.detail, 'success');
        } catch (err) {
          toast(err.message || 'Could not update follow state.', 'error');
        } finally {
          btn.disabled = false;
        }
      });
    } else {
      actions.innerHTML = '<a class="btn btn-primary" href="login.html">Log in to follow</a>';
    }
  }

  /* ----- stat modals ----- */
  const followersBtn = document.getElementById('stat-followers-btn');
  const followingBtn = document.getElementById('stat-following-btn');
  if (followersBtn) followersBtn.addEventListener('click', () => {
    if (!currentProfile) return;
    CAFollows.showUsersModal('Followers', `/api/users/${currentProfile.user_id}/followers/`);
  });
  if (followingBtn) followingBtn.addEventListener('click', () => {
    if (!currentProfile) return;
    CAFollows.showUsersModal('Following', `/api/users/${currentProfile.user_id}/following/`);
  });

  /* ----- posts grid ----- */
  async function loadPosts() {
    if (!currentProfile) return;
    postsLoading = true;
    if (postsPage === 1) {
      grid.innerHTML = `
        ${'<div class="skeleton" style="aspect-ratio:1/1;border-radius:10px"></div>'.repeat(6)}`;
    }
    loadMoreBtn.classList.add('hidden');
    try {
      const data = await apiFetch(
        `/api/profiles/${encodeURIComponent(currentProfile.username)}/posts/?page=${postsPage}`);
      const posts = data.results || [];
      if (postsPage === 1) grid.innerHTML = '';

      if (posts.length === 0 && postsPage === 1) {
        grid.innerHTML = '';
        grid.insertAdjacentHTML('beforeend', `
          <div style="grid-column:1/-1">
            ${emptyStateHTML({
              icon: Icons.imageEmpty(),
              title: 'No posts yet',
              text: currentProfile.is_self
                ? 'When you publish posts, they will appear here.'
                : `@${currentProfile.username} hasn't published anything yet.`,
              actionHTML: currentProfile.is_self
                ? '<a class="btn btn-primary" href="create-post.html">Create your first post</a>'
                : '',
            })}
          </div>`);
        postsHasMore = false;
        return;
      }

      posts.forEach((post) => grid.insertAdjacentHTML('beforeend', CARender.renderPostGridItem(post)));
      postsHasMore = !!data.next;
      if (postsHasMore) loadMoreBtn.classList.remove('hidden');
    } catch (err) {
      if (postsPage === 1) grid.innerHTML = '';
      toast(err.message || 'Could not load posts.', 'error');
    } finally {
      postsLoading = false;
    }
  }

  loadMoreBtn.addEventListener('click', () => {
    if (postsLoading || !postsHasMore) return;
    postsPage += 1;
    loadPosts();
  });

  loadProfile();
})();

/* =========================  Edit profile page  ========================= */

(function initEditProfilePage() {
  const form = document.getElementById('edit-profile-form');
  if (!form || !window.location.pathname.endsWith('edit-profile.html')) return;
  if (!CAAuth.requireAuth()) return;

  const inputs = {
    firstName: document.getElementById('ep-first-name'),
    lastName: document.getElementById('ep-last-name'),
    email: document.getElementById('ep-email'),
    bio: document.getElementById('ep-bio'),
    location: document.getElementById('ep-location'),
    website: document.getElementById('ep-website'),
  };
  const counter = document.getElementById('bio-counter');
  const avatarPreview = document.getElementById('avatar-preview');
  const pictureInput = document.getElementById('picture-input');
  const removePictureBtn = document.getElementById('remove-picture-btn');
  const submitBtn = document.getElementById('edit-submit');

  let newPictureFile = null;
  let currentAvatarUrl = '';

  async function fillForm() {
    try {
      const user = await apiFetch('/api/auth/profile/');
      const profile = user.profile || {};
      inputs.firstName.value = user.first_name || '';
      inputs.lastName.value = user.last_name || '';
      inputs.email.value = user.email || '';
      inputs.bio.value = profile.bio || '';
      inputs.location.value = profile.location || '';
      inputs.website.value = profile.website || '';
      counter.textContent = `${inputs.bio.value.length} / 500`;
      currentAvatarUrl = profile.avatar || '';
      avatarPreview.src = avatarSrc(currentAvatarUrl, user.username);
    } catch (err) {
      showAlert('edit-alert', err.message || 'Could not load your profile.');
    }
  }

  pictureInput.addEventListener('change', () => {
    const file = pictureInput.files[0];
    if (!file) return;
    const ALLOWED = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    if (!ALLOWED.includes(file.type)) {
      showAlert('edit-alert', 'Unsupported image type. Use JPG, PNG, WebP or GIF.');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      showAlert('edit-alert', 'Picture is too large (max 2 MB).');
      return;
    }
    hideAlert('edit-alert');
    newPictureFile = file;
    avatarPreview.src = URL.createObjectURL(file);
    removePictureBtn.classList.remove('hidden');
  });

  removePictureBtn.addEventListener('click', () => {
    newPictureFile = null;
    pictureInput.value = '';
    avatarPreview.src = avatarSrc(currentAvatarUrl, 'me');
    removePictureBtn.classList.add('hidden');
  });

  inputs.bio.addEventListener('input', () => {
    counter.textContent = `${inputs.bio.value.length} / 500`;
    counter.classList.toggle('over', inputs.bio.value.length > 500);
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    hideAlert('edit-alert');

    const email = inputs.email.value.trim();
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      showAlert('edit-alert', 'Please enter a valid email address.');
      return;
    }

    const fd = new FormData();
    fd.append('first_name', inputs.firstName.value.trim());
    fd.append('last_name', inputs.lastName.value.trim());
    fd.append('email', email);
    fd.append('bio', inputs.bio.value.trim());
    fd.append('location', inputs.location.value.trim());
    fd.append('website', inputs.website.value.trim());
    if (newPictureFile) fd.append('picture', newPictureFile);

    setBtnLoading(submitBtn, true, 'Saving…');
    try {
      const updated = await apiFetch('/api/profiles/update/', { method: 'PUT', formData: fd });
      // refresh cached session user
      const fresh = await apiFetch('/api/auth/profile/');
      CAAuth.setUser(fresh);
      toast('Profile updated successfully.', 'success');
      setTimeout(() => { window.location.href = 'profile.html'; }, 700);
    } catch (err) {
      setBtnLoading(submitBtn, false);
      showAlert('edit-alert', err.message || 'Could not save your profile.');
    }
  });

  fillForm();
})();
