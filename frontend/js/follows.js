/* ==========================================================================
   CodeAlpha Social — follows.js
   Follow / unfollow buttons (delegated), followers & following modals.
   ========================================================================== */

'use strict';

const CAFollows = (() => {
  let bound = false;

  function requireLogin() {
    if (CAAuth.isLoggedIn()) return true;
    toast('Please log in to follow people.', 'info');
    setTimeout(() => { window.location.href = 'login.html'; }, 700);
    return false;
  }

  function updateButtons(userId, following) {
    document.querySelectorAll(`.follow-btn[data-user-id="${userId}"]`).forEach((btn) => {
      btn.dataset.following = following ? 'true' : 'false';
      btn.classList.toggle('following', following);
      btn.textContent = following ? 'Following' : 'Follow';
    });
  }

  async function toggleFollow(btn) {
    if (!requireLogin()) return;
    const userId = btn.dataset.userId;
    const wasFollowing = btn.dataset.following === 'true';
    btn.disabled = true;
    try {
      const data = wasFollowing
        ? await apiFetch(`/api/users/${userId}/unfollow/`, { method: 'DELETE' })
        : await apiFetch(`/api/users/${userId}/follow/`, { method: 'POST' });
      updateButtons(userId, data.following);
      document.dispatchEvent(new CustomEvent('ca:follow-change', {
        detail: {
          userId: parseInt(userId, 10),
          following: data.following,
          followersCount: data.followers_count,
        },
      }));
      toast(data.detail, 'success');
    } catch (err) {
      toast(err.message || 'Could not update follow state.', 'error');
    } finally {
      btn.disabled = false;
    }
  }

  /* ---------- Followers / following modal ---------- */
  function renderUserRow(user) {
    const name = user.full_name || user.username || '';
    const isSelf = CAAuth.getUser() && CAAuth.getUser().id === user.id;
    return `
      <div class="user-row" data-username="${escapeHtml(user.username || '')}">
        <img class="avatar" src="${avatarSrc(user.avatar, name)}" alt="${escapeHtml(name)}">
        <div class="info">
          <strong>${escapeHtml(name)}</strong>
          <span>@${escapeHtml(user.username || '')}</span>
        </div>
        ${isSelf ? '' : `
          <button type="button"
             class="follow-btn ${user.is_following ? 'following' : ''}"
             data-user-id="${user.id}"
             data-following="${user.is_following ? 'true' : 'false'}">
            ${user.is_following ? 'Following' : 'Follow'}
          </button>`}
      </div>`;
  }

  function showModal(title, usersHTML, count) {
    closeModal();
    const root = document.getElementById('modal-root');
    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay';
    overlay.innerHTML = `
      <div class="modal">
        <div class="modal-head">
          <h3>${escapeHtml(title)} ${typeof count === 'number' ? `<span class="muted" style="font-size:13.5px;font-weight:600">· ${count}</span>` : ''}</h3>
          <button type="button" class="modal-close" data-close>${Icons.x()}</button>
        </div>
        <div class="modal-body">
          ${usersHTML || '<p class="muted" style="padding:16px 0;text-align:center">Nothing here yet.</p>'}
        </div>
      </div>`;
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay || e.target.closest('[data-close]')) closeModal();
    });
    // navigate to profile when clicking a row's identity area
    overlay.addEventListener('click', (e) => {
      const row = e.target.closest('.user-row');
      if (!row || e.target.closest('.follow-btn')) return;
      window.location.href = `profile.html?username=${encodeURIComponent(row.dataset.username)}`;
    });
    root.appendChild(overlay);
  }

  function closeModal() {
    const existing = document.querySelector('#modal-root .modal-overlay');
    if (existing) existing.remove();
  }

  async function showUsersModal(title, fetchUrl) {
    const loadingOverlay = showModal(title, '<div class="spinner center"></div>');
    try {
      const data = await apiFetch(fetchUrl);
      const rows = (data.results || []).map(renderUserRow).join('');
      showModal(title, rows, data.count);
    } catch (err) {
      showModal(title, `<p class="muted" style="text-align:center;padding:16px 0">${escapeHtml(err.message)}</p>`);
    }
  }

  function bind() {
    if (bound) return;
    bound = true;
    document.addEventListener('click', (e) => {
      const btn = e.target.closest('.follow-btn');
      if (!btn || !btn.dataset.userId) return;
      e.preventDefault();
      toggleFollow(btn);
    });
  }

  return { bind, updateButtons, showModal, closeModal, showUsersModal, renderUserRow };
})();

CAFollows.bind();
window.CAFollows = CAFollows;
