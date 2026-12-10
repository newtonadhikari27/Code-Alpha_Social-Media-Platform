/* ==========================================================================
   CodeAlpha Social — feed.js
   Personalized feed + discover (recent posts) tabs, suggestions rail.
   ========================================================================== */

'use strict';

(function () {
  if (!document.getElementById('feed-container')) return;
  if (!CAAuth.requireAuth()) return;

  const container = document.getElementById('feed-container');
  const loadMoreBtn = document.getElementById('load-more-btn');
  const tabFeed = document.getElementById('tab-my-feed');
  const tabDiscover = document.getElementById('tab-discover');

  let mode = 'feed';           // 'feed' | 'discover'
  let page = 1;
  let hasMore = true;
  let loading = false;

  /* ----- create-box avatar ----- */
  const me = CAAuth.getUser() || {};
  const meName = [me.first_name, me.last_name].filter(Boolean).join(' ') || me.username || '';
  const createAvatar = document.getElementById('create-box-avatar');
  if (createAvatar) {
    createAvatar.src = avatarSrc((me.profile || {}).avatar, meName);
    createAvatar.onerror = () => { createAvatar.src = initialsAvatar(meName || 'me'); };
  }

  /* ----- tabs ----- */
  tabFeed.addEventListener('click', () => switchMode('feed'));
  tabDiscover.addEventListener('click', () => switchMode('discover'));

  function switchMode(newMode) {
    if (mode === newMode) return;
    mode = newMode;
    page = 1;
    hasMore = true;
    tabFeed.classList.toggle('active', mode === 'feed');
    tabDiscover.classList.toggle('active', mode === 'discover');
    load();
  }

  /* ----- feed loading ----- */
  async function load() {
    loading = true;
    if (page === 1) {
      container.innerHTML = postSkeletonHTML() + postSkeletonHTML();
    }
    loadMoreBtn.classList.add('hidden');
    try {
      const endpoint = mode === 'feed' ? `/api/feed/?page=${page}` : `/api/posts/?page=${page}`;
      const data = await apiFetch(endpoint);
      const posts = data.results || [];

      if (page === 1) container.innerHTML = '';
      if (posts.length === 0 && page === 1) {
        container.innerHTML = mode === 'feed'
          ? emptyStateHTML({
              icon: Icons.userEmpty(),
              title: 'Your feed is quiet',
              text: 'Follow some people to see their posts here — or explore recent posts from the whole community.',
              actionHTML: '<a class="btn btn-primary" href="search.html">Find people</a>',
            })
          : emptyStateHTML({
              icon: Icons.imageEmpty(),
              title: 'No posts yet',
              text: 'Be the first to share something with the community!',
              actionHTML: '<a class="btn btn-primary" href="create-post.html">Create a post</a>',
            });
        hasMore = false;
        return;
      }

      posts.forEach((post) => {
        container.insertAdjacentHTML('beforeend', CARender.renderPostCard(post, { inlineComments: true }));
      });

      hasMore = !!data.next;
      if (hasMore) loadMoreBtn.classList.remove('hidden');
    } catch (err) {
      if (page === 1) {
        container.innerHTML = emptyStateHTML({
          icon: Icons.alert(),
          title: 'Could not load the feed',
          text: err.message || 'Please try again.',
        });
      } else {
        toast(err.message || 'Could not load more posts.', 'error');
      }
      hasMore = false;
    } finally {
      loading = false;
    }
  }

  loadMoreBtn.addEventListener('click', () => {
    if (loading || !hasMore) return;
    page += 1;
    load();
  });

  /* ----- right rail: me card + suggestions ----- */
  async function loadMeCard() {
    const card = document.getElementById('me-card');
    try {
      const user = await apiFetch('/api/auth/profile/');
      CAAuth.setUser(user); // refresh cached copy
      const name = user.full_name || user.username;
      card.innerHTML = `
        <div class="user-row" style="padding-top:0">
          <img class="avatar avatar-lg" src="${avatarSrc((user.profile || {}).avatar, name)}" alt="Your avatar">
          <div class="info" onclick="window.location.href='profile.html'" style="cursor:pointer">
            <strong>${escapeHtml(name)}</strong>
            <span>@${escapeHtml(user.username)}</span>
          </div>
        </div>
        <div style="display:flex;gap:18px;padding-top:10px;border-top:1px solid var(--border)">
          <div><b>${user.posts_count}</b> <span class="muted" style="font-size:12.5px">posts</span></div>
          <div><b>${user.followers_count}</b> <span class="muted" style="font-size:12.5px">followers</span></div>
          <div><b>${user.following_count}</b> <span class="muted" style="font-size:12.5px">following</span></div>
        </div>`;
    } catch (err) { /* non-critical */ }
  }

  async function loadSuggestions() {
    const list = document.getElementById('suggestions-list');
    if (!list) return;
    list.innerHTML = '<div class="spinner center"></div>';
    try {
      const data = await apiFetch('/api/users/suggested/');
      const users = data.results || [];
      if (users.length === 0) {
        list.innerHTML = '<p class="muted" style="font-size:13.5px">You follow everyone already! 🎉</p>';
        return;
      }
      list.innerHTML = users.slice(0, 6).map((u) => `
        <div class="suggestion-row">
          <img class="avatar" src="${avatarSrc((u.profile || {}).avatar, u.full_name || u.username)}"
               data-username="${escapeHtml(u.username)}" alt="">
          <div class="info" data-username="${escapeHtml(u.username)}" style="cursor:pointer">
            <strong>${escapeHtml(u.full_name || u.username)}</strong>
            <span>@${escapeHtml(u.username)}</span>
          </div>
          <button type="button" class="follow-btn" data-user-id="${u.id}" data-following="false">Follow</button>
        </div>`).join('');

      // navigate on avatar/name click
      list.querySelectorAll('[data-username]').forEach((el) => {
        el.addEventListener('click', () => {
          window.location.href = `profile.html?username=${encodeURIComponent(el.dataset.username)}`;
        });
      });
    } catch (err) {
      list.innerHTML = '<p class="muted" style="font-size:13.5px">Could not load suggestions.</p>';
    }
  }

  load();
  loadMeCard();
  loadSuggestions();
})();
