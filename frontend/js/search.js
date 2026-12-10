/* ==========================================================================
   CodeAlpha Social — search.js
   Live search (users + posts) with debounced Fetch API calls.
   ========================================================================== */

'use strict';

(function () {
  if (!document.getElementById('search-input')) return;

  const input = document.getElementById('search-input');
  const tabs = document.getElementById('result-tabs');
  const tabUsers = document.getElementById('tab-users');
  const tabPosts = document.getElementById('tab-posts');
  const usersTabCount = document.getElementById('users-tab-count');
  const postsTabCount = document.getElementById('posts-tab-count');
  const results = document.getElementById('search-results');
  const trendingList = document.getElementById('trending-list');

  let lastQuery = '';
  let lastResults = null;
  let activeTab = 'users';
  let debounceTimer = null;

  /* ----- trending creators rail (default when query is empty) ----- */
  async function loadTrending() {
    if (!trendingList) return;
    trendingList.innerHTML = '<div class="spinner center"></div>';
    try {
      const data = await apiFetch('/api/users/');
      const users = (data.results || []).slice(0, 6);
      trendingList.innerHTML = users.map((u) => `
        <div class="suggestion-row">
          <img class="avatar" src="${avatarSrc((u.profile || {}).avatar, u.full_name || u.username)}" alt="">
          <div class="info" data-username="${escapeHtml(u.username)}" style="cursor:pointer">
            <strong>${escapeHtml(u.full_name || u.username)}</strong>
            <span>@${escapeHtml(u.username)}</span>
          </div>
          <button type="button" class="follow-btn" data-user-id="${u.id}"
                  data-following="${u.is_following ? 'true' : 'false'}">
            ${u.is_following ? 'Following' : 'Follow'}
          </button>
        </div>`).join('');
      trendingList.querySelectorAll('.info').forEach((el) => {
        el.addEventListener('click', () => {
          window.location.href = `profile.html?username=${encodeURIComponent(el.dataset.username)}`;
        });
      });
    } catch (err) {
      trendingList.innerHTML = '<p class="muted" style="font-size:13.5px">Could not load users.</p>';
    }
  }

  /* ----- search ----- */
  async function runSearch(term) {
    lastQuery = term;
    if (!term) {
      lastResults = null;
      tabs.classList.add('hidden');
      results.innerHTML = emptyStateHTML({
        icon: Icons.search(),
        title: 'Search CodeAlpha Social',
        text: 'Find people by username or full name, and discover posts by caption keywords.',
      });
      return;
    }

    results.innerHTML = '<div class="spinner center"></div>';
    try {
      const data = await apiFetch(`/api/search/?q=${encodeURIComponent(term)}`);
      lastResults = data;
      usersTabCount.textContent = String(data.users_count);
      postsTabCount.textContent = String(data.posts_count);
      tabs.classList.remove('hidden');

      if (data.users_count === 0 && data.posts_count === 0) {
        results.innerHTML = emptyStateHTML({
          icon: Icons.search(),
          title: `No results for "${term}"`,
          text: 'Try a different username, name or caption keyword.',
        });
        return;
      }
      activeTab = data.users_count > 0 ? 'users' : 'posts';
      renderTab();
    } catch (err) {
      results.innerHTML = emptyStateHTML({
        icon: Icons.alert(),
        title: 'Search failed',
        text: err.message || 'Please try again.',
      });
    }
  }

  function renderTab() {
    if (!lastResults) return;
    tabUsers.classList.toggle('active', activeTab === 'users');
    tabPosts.classList.toggle('active', activeTab === 'posts');

    if (activeTab === 'users') {
      const users = lastResults.users || [];
      results.innerHTML = users.length
        ? `<div class="result-list">${users.map(CARender.renderUserRow).join('')}</div>`
        : emptyStateHTML({ icon: Icons.userEmpty(), title: 'No users found', text: `No people match "${lastQuery}".` });
    } else {
      const posts = lastResults.posts || [];
      results.innerHTML = '';
      if (!posts.length) {
        results.innerHTML = emptyStateHTML({
          icon: Icons.imageEmpty(), title: 'No posts found',
          text: `No captions match "${lastQuery}".`,
        });
      } else {
        posts.forEach((post) => {
          results.insertAdjacentHTML('beforeend', CARender.renderPostCard(post, { inlineComments: false }));
        });
      }
    }
  }

  tabUsers.addEventListener('click', () => { activeTab = 'users'; renderTab(); });
  tabPosts.addEventListener('click', () => { activeTab = 'posts'; renderTab(); });

  input.addEventListener('input', () => {
    clearTimeout(debounceTimer);
    const term = input.value.trim();
    if (!term) {
      runSearch('');
      return;
    }
    debounceTimer = setTimeout(() => runSearch(term), 350);
  });

  // initial state: pre-fill from ?q= or show default
  const initial = qs('q');
  if (initial) {
    input.value = initial;
    runSearch(initial);
  } else {
    results.innerHTML = emptyStateHTML({
      icon: Icons.search(),
      title: 'Search CodeAlpha Social',
      text: 'Find people by username or full name, and discover posts by caption keywords.',
    });
  }
  loadTrending();
})();
