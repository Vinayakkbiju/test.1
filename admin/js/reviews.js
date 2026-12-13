/**
 * KEY WEAR Admin — Review Moderation Controller
 */
(function (global) {
  'use strict';

  const API = global.KWAdminAPI;
  const UI = global.KWAdminUI;
  const esc = UI.esc;

  async function loadReviews() {
    const mount = document.getElementById('reviews-mount');
    const params = new URLSearchParams();
    const q = document.getElementById('rev-q').value.trim();
    const status = document.getElementById('rev-status').value;
    const rating = document.getElementById('rev-rating').value;
    const from = document.getElementById('rev-from').value;
    const to = document.getElementById('rev-to').value;
    if (q) params.set('q', q);
    if (status) params.set('status', status);
    if (rating) params.set('rating', rating);
    if (from) params.set('dateFrom', from);
    if (to) params.set('dateTo', to);

    try {
      const res = await API.get('/api/admin/reviews?' + params.toString());
      if (!res.items.length) {
        mount.innerHTML = '<div class="empty-state">No reviews match the selected filters.</div>';
        return;
      }

      mount.innerHTML = `<div class="table-wrap"><table class="data-table">
        <thead>
          <tr><th>Customer</th><th>Product</th><th>Rating</th><th>Review</th><th>Date</th><th>Status</th><th style="text-align:right;">Actions</th></tr>
        </thead>
        <tbody>
          ${res.items.map((r) => {
            const badge = r.status === 'approved' ? 'success' : r.status === 'pending' ? 'warning' : 'danger';
            return `<tr>
              <td><strong>${esc(r.customer_name)}</strong>${r.is_verified_purchase ? '<br><span class="badge badge--success">Verified</span>' : ''}</td>
              <td>${esc(r.product_name || '—')}${r.variant_colour ? '<br><span style="font-size:12px;color:var(--text-muted);">' + esc(r.variant_colour) + '</span>' : ''}</td>
              <td>${r.rating} ★</td>
              <td><strong>${esc(r.title)}</strong><br><span style="font-size:12.5px;color:var(--text-muted);">${esc(r.comment.slice(0, 80))}${r.comment.length > 80 ? '…' : ''}</span></td>
              <td style="white-space:nowrap;">${UI.formatDate(r.created_at)}</td>
              <td><span class="badge badge--${badge}">${esc(r.status)}</span></td>
              <td style="text-align:right;white-space:nowrap;">
                <button type="button" class="btn btn--secondary btn--sm" data-view="${esc(r.id)}">View</button>
                <button type="button" class="btn btn--primary btn--sm" data-act="approve" data-id="${esc(r.id)}">Approve</button>
                <button type="button" class="btn btn--secondary btn--sm" data-act="reject" data-id="${esc(r.id)}">Reject</button>
                <button type="button" class="btn btn--danger btn--sm" data-del="${esc(r.id)}">Delete</button>
              </td>
            </tr>`;
          }).join('')}
        </tbody>
      </table></div>`;

      mount.querySelectorAll('[data-act]').forEach((btn) => {
        btn.addEventListener('click', async function () {
          try {
            await API.post('/api/admin/reviews/' + encodeURIComponent(btn.dataset.id) + '/' + btn.dataset.act, {});
            UI.toast('Review ' + btn.dataset.act + 'd');
            loadReviews();
          } catch (err) {
            UI.toast(err.message, true);
          }
        });
      });

      mount.querySelectorAll('[data-del]').forEach((btn) => {
        btn.addEventListener('click', async function () {
          if (!global.confirm('Permanently delete this review?')) return;
          try {
            await API.del('/api/admin/reviews/' + encodeURIComponent(btn.dataset.del));
            UI.toast('Review deleted');
            loadReviews();
          } catch (err) {
            UI.toast(err.message, true);
          }
        });
      });

      mount.querySelectorAll('[data-view]').forEach((btn) => {
        btn.addEventListener('click', () => openReviewModal(btn.dataset.view));
      });
    } catch (err) {
      mount.innerHTML = `<div class="alert alert--error">${esc(err.message)}</div>`;
    }
  }

  async function openReviewModal(id) {
    const modal = document.getElementById('review-modal');
    const body = document.getElementById('rev-modal-body');
    const foot = document.getElementById('rev-modal-foot');
    modal.hidden = false;
    body.innerHTML = 'Loading…';
    foot.innerHTML = '';

    try {
      const res = await API.get('/api/admin/reviews/' + encodeURIComponent(id));
      const r = res.review;
      body.innerHTML = `
        <p><strong>${esc(r.customer_name)}</strong> (${esc(r.customer_email)}) · ${r.rating} ★ · <span class="badge badge--neutral">${esc(r.status)}</span></p>
        <p style="font-size:12.5px;color:var(--text-muted);">Product: ${esc(r.product_name || '—')} ${r.variant_colour ? '· ' + esc(r.variant_colour) : ''}</p>
        <h3 style="margin:12px 0 6px;">${esc(r.title)}</h3>
        <p style="white-space:pre-wrap;">${esc(r.comment)}</p>
        <hr style="border:none;border-top:1px solid var(--border);margin:16px 0;">
        <div class="field">
          <label class="field__label" for="rev-reply-input">Official Admin Reply</label>
          <textarea id="rev-reply-input" class="field__textarea" rows="3" placeholder="Write a public response...">${esc(r.admin_reply || '')}</textarea>
        </div>
      `;
      foot.innerHTML = `
        <button type="button" class="btn btn--secondary" id="m-flag">Flag</button>
        <button type="button" class="btn btn--secondary" id="m-reject">Reject</button>
        <button type="button" class="btn btn--primary" id="m-approve">Approve</button>
        <button type="button" class="btn btn--primary" id="m-reply">Save Reply</button>
      `;

      ['approve', 'reject', 'flag'].forEach((act) => {
        document.getElementById('m-' + act).addEventListener('click', async function () {
          await API.post('/api/admin/reviews/' + encodeURIComponent(id) + '/' + act, {});
          UI.toast('Review updated');
          modal.hidden = true;
          loadReviews();
        });
      });

      document.getElementById('m-reply').addEventListener('click', async function () {
        const reply = document.getElementById('rev-reply-input').value.trim();
        if (!reply) return;
        await API.post('/api/admin/reviews/' + encodeURIComponent(id) + '/reply', { reply });
        UI.toast('Reply saved');
        modal.hidden = true;
        loadReviews();
      });
    } catch (err) {
      body.innerHTML = `<div class="alert alert--error">${esc(err.message)}</div>`;
    }
  }

  document.addEventListener('DOMContentLoaded', async function () {
    await UI.initShell('reviews', 'Review Moderation');
    document.getElementById('rev-filter-btn').addEventListener('click', loadReviews);
    document.getElementById('rev-modal-close').addEventListener('click', function () {
      document.getElementById('review-modal').hidden = true;
    });
    loadReviews();
  });
})(window);
