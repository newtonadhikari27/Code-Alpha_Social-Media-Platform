/* ==========================================================================
   CodeAlpha Social — comments.js
   Inline comment box on cards + full comment section on post details.
   Add / edit / delete without page reloads.
   ========================================================================== */

'use strict';

const CAComments = (() => {
  const cache = new Map(); // commentId -> comment object
  let detailCtx = null;    // { postId } when on post-details page
  let bound = false;

  function requireLogin() {
    if (CAAuth.isLoggedIn()) return true;
    toast('Please log in to comment.', 'info');
    setTimeout(() => { window.location.href = 'login.html'; }, 700);
    return false;
  }

  /* ---------- Rendering ---------- */
  function renderCommentRow(comment) {
    cache.set(comment.id, comment);
    const author = comment.author || {};
    const name = author.full_name || author.username || '';
    return `
      <div class="comment-row" data-comment-id="${comment.id}">
        <img class="avatar avatar-sm" src="${avatarSrc(author.avatar, name)}" alt="${escapeHtml(name)}">
        <div class="bubble">
          <div class="bubble-head"><b data-username="${escapeHtml(author.username || '')}">@${escapeHtml(author.username || '')}</b><time>${escapeHtml(timeAgo(comment.created_at))}</time></div>
          <div class="bubble-body">${highlightTags(escapeHtml(comment.content))}</div>
          ${comment.can_edit ? `
            <div class="comment-actions">
              <button type="button" class="edit-btn" data-comment-id="${comment.id}">Edit</button>
              <button type="button" class="delete-btn" data-comment-id="${comment.id}">Delete</button>
            </div>` : ''}
        </div>
      </div>`;
  }

  /* ---------- Inline comment bars on post cards (feed / search) ---------- */
  function bindInlineBar(root) {
    root.addEventListener('keydown', (e) => {
      if (!e.target.matches('.inline-comment-bar input')) return;
      if (e.key === 'Enter') {
        e.preventDefault();
        submitInline(e.target.closest('.inline-comment-bar'));
      }
    });
    root.addEventListener('click', (e) => {
      const btn = e.target.closest('.post-comment-btn');
      if (!btn) return;
      submitInline(btn.closest('.inline-comment-bar'));
    });
  }

  async function submitInline(bar) {
    if (!bar) return;
    const input = bar.querySelector('input');
    const btn = bar.querySelector('.post-comment-btn');
    const content = (input.value || '').trim();
    if (!content) return;
    if (!requireLogin()) return;

    const postId = btn.dataset.postId;
    btn.disabled = true;
    try {
      const data = await apiFetch(`/api/posts/${postId}/comments/`, {
        method: 'POST',
        body: { content },
      });
      input.value = '';
      updateCardCommentUI(postId, data.comment, data.detail !== undefined);
      toast('Comment added.', 'success');
    } catch (err) {
      toast(err.message || 'Could not add comment.', 'error');
    } finally {
      btn.disabled = false;
    }
  }

  function updateCardCommentUI(postId, comment) {
    cache.set(comment.id, comment);
    document.querySelectorAll(`.post-card[data-post-id="${postId}"]`).forEach((card) => {
      // comments count text
      const countEl = card.querySelector('.comments-count');
      if (countEl) countEl.textContent = String(parseInt(countEl.textContent || '0', 10) + 1);
      const viewBtn = card.querySelector('.view-comments');
      if (viewBtn) {
        const total = parseInt(countEl ? countEl.textContent : '1', 10) || 1;
        viewBtn.textContent = `View all ${total} comment${total === 1 ? '' : 's'}`;
      }
      // show latest comment under the caption
      let mini = card.querySelector('.mini-comment');
      if (!mini) {
        mini = document.createElement('div');
        mini.className = 'mini-comment';
        const captionLine = card.querySelector('.caption-line');
        (captionLine && captionLine.parentNode) ? captionLine.after(mini) : card.querySelector('.post-body').appendChild(mini);
      }
      mini.innerHTML = `<b>@${escapeHtml(comment.author.username)}</b>${escapeHtml(comment.content.length > 90 ? comment.content.slice(0, 90) + '…' : comment.content)}`;
    });
  }

  /* ---------- Comment section on post-details ---------- */
  function initDetail(postId, initialComments) {
    detailCtx = { postId };
    const list = document.getElementById('comments-list');
    const title = document.getElementById('comments-title');
    if (!list) return;

    if (initialComments.length === 0) {
      list.innerHTML = `<p class="muted" style="padding:14px 0;font-size:14px">No comments yet. Be the first to comment!</p>`;
    } else {
      list.innerHTML = initialComments.map(renderCommentRow).join('');
    }
    updateDetailTitle(initialComments.length);

    const form = document.getElementById('add-comment-form');
    const input = document.getElementById('comment-input');
    const submit = document.getElementById('comment-submit');
    const avatarEl = document.getElementById('comment-avatar');

    if (CAAuth.isLoggedIn()) {
      const me = CAAuth.getUser() || {};
      if (avatarEl) {
        avatarEl.src = avatarSrc((me.profile || {}).avatar, me.username);
        avatarEl.onerror = () => { avatarEl.src = initialsAvatar(me.username || 'me'); };
      }
    } else {
      if (avatarEl) avatarEl.src = initialsAvatar('guest');
      if (input) {
        input.placeholder = 'Log in to join the conversation…';
        input.disabled = true;
      }
      if (submit) submit.disabled = true;
    }

    if (form) {
      input.addEventListener('input', () => { submit.disabled = !input.value.trim(); });
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (!requireLogin()) return;
        const content = input.value.trim();
        if (!content) return;
        setBtnLoading(submit, true, 'Posting…');
        try {
          const data = await apiFetch(`/api/posts/${postId}/comments/`, {
            method: 'POST', body: { content },
          });
          const empty = list.querySelector('p.muted');
          if (empty) empty.remove();
          list.insertAdjacentHTML('beforeend', renderCommentRow(data.comment));
          input.value = '';
          submit.disabled = true;
          bumpCount(1);
          toast('Comment added.', 'success');
        } catch (err) {
          toast(err.message || 'Could not add comment.', 'error');
        } finally {
          setBtnLoading(submit, false, 'Post');
          submit.disabled = !input.value.trim();
        }
      });
    }

    // edit / delete delegation
    list.addEventListener('click', async (e) => {
      const row = e.target.closest('.comment-row');
      if (!row) return;
      const id = parseInt(row.dataset.commentId, 10);

      const editBtn = e.target.closest('.edit-btn');
      if (editBtn) { startEdit(row, id); return; }

      const deleteBtn = e.target.closest('.delete-btn');
      if (deleteBtn) {
        const ok = await confirmDialog({
          title: 'Delete comment?',
          message: 'This comment will be permanently removed.',
          confirmText: 'Delete',
          danger: true,
        });
        if (!ok) return;
        try {
          await apiFetch(`/api/comments/${id}/`, { method: 'DELETE' });
          row.remove();
          cache.delete(id);
          bumpCount(-1);
          toast('Comment deleted.', 'success');
        } catch (err) {
          toast(err.message || 'Could not delete comment.', 'error');
        }
        return;
      }

      const saveBtn = e.target.closest('.save-edit-btn');
      if (saveBtn) {
        const textarea = row.querySelector('textarea');
        const content = (textarea.value || '').trim();
        if (!content) { toast('Comment cannot be empty.', 'error'); return; }
        try {
          const data = await apiFetch(`/api/comments/${id}/`, {
            method: 'PUT', body: { content },
          });
          cache.set(data.comment.id, data.comment);
          const bubble = row.querySelector('.bubble');
          if (bubble) bubble.outerHTML = renderBubbleOnly(data.comment);
          toast('Comment updated.', 'success');
        } catch (err) {
          toast(err.message || 'Could not update comment.', 'error');
        }
        return;
      }

      const cancelBtn = e.target.closest('.cancel-edit-btn');
      if (cancelBtn) {
        const comment = cache.get(id);
        if (comment) {
          const bubble = row.querySelector('.bubble');
          if (bubble) bubble.outerHTML = bubbleOnlyHTML(comment);
        }
      }
    });
  }

  function renderBubbleOnly(comment) {
    const author = comment.author || {};
    return `
      <div class="bubble">
        <div class="bubble-head"><b>@${escapeHtml(author.username || '')}</b><time>${escapeHtml(timeAgo(comment.created_at))}</time></div>
        <div class="bubble-body">${highlightTags(escapeHtml(comment.content))}</div>
        ${comment.can_edit ? `
          <div class="comment-actions">
            <button type="button" class="edit-btn" data-comment-id="${comment.id}">Edit</button>
            <button type="button" class="delete-btn" data-comment-id="${comment.id}">Delete</button>
          </div>` : ''}
      </div>`;
  }

  function startEdit(row, id) {
    const comment = cache.get(id);
    if (!comment) return;
    const bubble = row.querySelector('.bubble');
    if (!bubble || bubble.querySelector('textarea')) return;
    bubble.innerHTML = `
      <div class="caption-edit-box">
        <textarea class="form-control" maxlength="1000">${escapeHtml(comment.content)}</textarea>
        <div class="edit-actions">
          <button type="button" class="btn btn-primary btn-sm save-edit-btn">Save</button>
          <button type="button" class="btn btn-light btn-sm cancel-edit-btn">Cancel</button>
        </div>
      </div>`;
    bubble.querySelector('textarea').focus();
  }

  function updateDetailTitle(count) {
    const title = document.getElementById('comments-title');
    if (title) title.textContent = `Comments (${count})`;
  }

  function bumpCount(delta) {
    const title = document.getElementById('comments-title');
    if (!title) return;
    const match = title.textContent.match(/Comments \((\d+)\)/);
    const current = match ? parseInt(match[1], 10) : 0;
    updateDetailTitle(Math.max(0, current + delta));
    const countEl = document.querySelector('.post-detail-card .comments-count');
    if (countEl) countEl.textContent = String(Math.max(0, parseInt(countEl.textContent || '0', 10) + delta));
  }

  function bind() {
    if (bound) return;
    bound = true;
    bindInlineBar(document);
  }

  return { bind, renderCommentRow, renderBubbleOnly, initDetail, cache };
})();

CAComments.bind();
window.CAComments = CAComments;
