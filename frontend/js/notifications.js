/* ==========================================================================
   CodeAlpha Social — notifications.js
   Notification list, mark-as-read, mark-all-read, badge sync.
   ========================================================================== */

'use strict';

(function () {
  if (!document.getElementById('notifications-card')) return;
  if (!CAAuth.requireAuth()) return;

  const card = document.getElementById('notifications-card');
  const container = document.getElementById('notifications-container');
  const loadMoreBtn = document.getElementById('load-more-btn');
  const markAllBtn = document.getElementById('mark-all-btn');

  let page = 1;
  let hasMore = true;
  let loading = false;

  const TYPE_META = {
    like: { icon: Icons.heart(true), label: 'liked your post' },
    comment: { icon: Icons.comment(), label: 'commented on your post' },
    follow: { icon: Icons.user(), label: 'started following you' },
  };

  function renderRow(n) {
    const meta = TYPE_META[n.notification_type] || { icon: Icons.info(), label: 'interacted with you' };
    const sender = n.sender || {};
    const name = sender.full_name || sender.username || '';
    const target = n.notification_type === 'follow'
      ? `profile.html?username=${encodeURIComponent(sender.username || '')}`
      : (n.post_id ? `post-details.html?id=${n.post_id}` : 'feed.html');
    return `
      <div class="notification-row ${n.is_read ? '' : 'unread'}" data-id="${n.id}" data-target="${escapeHtml(target)}">
        <img class="avatar" src="${avatarSrc(sender.avatar, name)}" alt="${escapeHtml(name)}">
        <div class="n-icon type-${escapeHtml(n.notification_type)}">${meta.icon}</div>
        <div class="n-text">
          <b>@${escapeHtml(sender.username || '')}</b> ${escapeHtml(meta.label)}
          ${n.notification_type === 'comment' && n.preview ? `<span class="muted">· “${escapeHtml(n.preview.length > 60 ? n.preview.slice(0, 60) + '…' : n.preview)}”</span>` : ''}
          <time>${escapeHtml(timeAgo(n.created_at))}</time>
        </div>
        ${n.post_image ? `<img class="n-thumb" src="${absUrl(n.post_image)}" alt="Post thumbnail">` : ''}
        ${n.is_read ? '' : '<span class="unread-dot"></span>'}
      </div>`;
  }

  async function load() {
    loading = true;
    if (page === 1) {
      card.innerHTML = '<div class="spinner center" style="padding:30px 0"></div>';
    }
    loadMoreBtn.classList.add('hidden');
    try {
      const data = await apiFetch(`/api/notifications/?page=${page}`);
      const items = data.results || [];
      if (page === 1) card.innerHTML = '';

      if (items.length === 0 && page === 1) {
        container.innerHTML = emptyStateHTML({
          icon: Icons.bell(),
          title: 'No notifications yet',
          text: 'When people like your posts, comment on them or follow you, you will see it here.',
          actionHTML: '<a class="btn btn-primary" href="feed.html">Back to feed</a>',
        });
        hasMore = false;
        return;
      }

      items.forEach((n) => card.insertAdjacentHTML('beforeend', renderRow(n)));
      hasMore = !!data.next;
      if (hasMore) loadMoreBtn.classList.remove('hidden');
    } catch (err) {
      if (page === 1) {
        card.innerHTML = `<p class="muted" style="padding:20px;text-align:center">${escapeHtml(err.message || 'Could not load notifications.')}</p>`;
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

  /* click a row: mark read + navigate */
  card.addEventListener('click', async (e) => {
    const row = e.target.closest('.notification-row');
    if (!row) return;
    const id = row.dataset.id;
    if (row.classList.contains('unread')) {
      row.classList.remove('unread');
      const dot = row.querySelector('.unread-dot');
      if (dot) dot.remove();
      try {
        const data = await apiFetch(`/api/notifications/${id}/read/`, { method: 'PUT' });
        window.__ca_unread_count = data.unread_count || 0;
        updateBadges();
        const sidebarBadge = document.querySelector('.sidebar-item .badge-inline');
        if (sidebarBadge) {
          if (window.__ca_unread_count > 0) sidebarBadge.textContent = window.__ca_unread_count;
          else sidebarBadge.remove();
        }
      } catch (err) { /* navigation still proceeds */ }
    }
    window.location.href = row.dataset.target;
  });

  /* mark all as read */
  markAllBtn.addEventListener('click', async () => {
    setBtnLoading(markAllBtn, true, 'Marking…');
    try {
      await apiFetch('/api/notifications/read-all/', { method: 'PUT' });
      card.querySelectorAll('.notification-row.unread').forEach((row) => {
        row.classList.remove('unread');
        const dot = row.querySelector('.unread-dot');
        if (dot) dot.remove();
      });
      window.__ca_unread_count = 0;
      updateBadges();
      toast('All notifications marked as read.', 'success');
    } catch (err) {
      toast(err.message || 'Could not mark notifications as read.', 'error');
    } finally {
      setBtnLoading(markAllBtn, false);
      markAllBtn.innerHTML = `${Icons.check()} Mark all as read`;
    }
  });

  load();
})();
