/* ==========================================================================
   CodeAlpha Social — likes.js
   Like / unlike with dynamic counts, double-tap heart animation.
   Delegated handlers work on every page that renders post cards.
   ========================================================================== */

'use strict';

const CALikes = (() => {
  let bound = false;

  function requireLogin() {
    if (CAAuth.isLoggedIn()) return true;
    toast('Please log in to interact with posts.', 'info');
    setTimeout(() => { window.location.href = 'login.html'; }, 700);
    return false;
  }

  function updatePostLikeUI(postId, liked, likesCount) {
    document.querySelectorAll(`.post-card[data-post-id="${postId}"], .post-detail-card[data-post-id="${postId}"]`)
      .forEach((card) => {
        const btn = card.querySelector('.like-btn');
        if (btn) {
          btn.dataset.liked = liked ? 'true' : 'false';
          btn.classList.toggle('liked', liked);
          const label = btn.querySelector('.action-label');
          if (label) label.textContent = liked ? 'Liked' : 'Like';
          const svgWrap = btn.querySelector('.like-ic');
          if (svgWrap) svgWrap.innerHTML = Icons.heart(liked);
        }
        const countEl = card.querySelector('.likes-count');
        if (countEl) countEl.textContent = String(likesCount);
        const likesLine = card.querySelector('.likes-line .likes-text');
        if (likesLine) likesLine.textContent = likesCount === 1 ? '1 like' : `${likesCount} likes`;
      });
  }

  async function toggleLike(postId) {
    if (!requireLogin()) return;
    const card = document.querySelector(`.post-card[data-post-id="${postId}"], .post-detail-card[data-post-id="${postId}"]`);
    const btn = card && card.querySelector('.like-btn');
    const wasLiked = btn ? btn.dataset.liked === 'true' : false;

    // Optimistic update + pop animation
    if (btn) {
      btn.classList.add('pop');
      setTimeout(() => btn.classList.remove('pop'), 500);
    }
    const currentCount = parseInt((card && card.querySelector('.likes-count') || {}).textContent || '0', 10);
    updatePostLikeUI(postId, !wasLiked, Math.max(0, currentCount + (wasLiked ? -1 : 1)));

    try {
      const data = wasLiked
        ? await apiFetch(`/api/posts/${postId}/unlike/`, { method: 'DELETE' })
        : await apiFetch(`/api/posts/${postId}/like/`, { method: 'POST' });
      updatePostLikeUI(postId, data.liked, data.likes_count);
      if (!wasLiked && data.detail === 'Post liked.' && data.likes_count === 1) {
        // first like — tiny celebration
      }
    } catch (err) {
      updatePostLikeUI(postId, wasLiked, Math.max(0, currentCount));
      toast(err.message || 'Could not update like.', 'error');
    }
  }

  function showBigHeart(imageWrap) {
    const overlay = imageWrap.querySelector('.big-heart');
    if (!overlay) return;
    overlay.innerHTML = Icons.bigHeart();
    overlay.classList.add('show');
    setTimeout(() => overlay.classList.remove('show'), 650);
  }

  function bind() {
    if (bound) return;
    bound = true;

    // Like button clicks
    document.addEventListener('click', (e) => {
      const btn = e.target.closest('.like-btn');
      if (!btn) return;
      e.preventDefault();
      toggleLike(btn.dataset.postId);
    });

    // Double-tap / double-click on the image = like (Instagram style)
    document.addEventListener('dblclick', (e) => {
      const img = e.target.closest('.post-image');
      if (!img) return;
      e.preventDefault();
      const card = img.closest('[data-post-id]');
      if (!card) return;
      const postId = card.dataset.postId;
      const btn = card.querySelector('.like-btn');
      if (btn && btn.dataset.liked !== 'true') {
        toggleLike(postId);
      }
      showBigHeart(img.closest('.post-image-wrap'));
    });
  }

  return { bind, toggleLike, updatePostLikeUI, requireLogin };
})();

CALikes.bind();
window.CALikes = CALikes;
