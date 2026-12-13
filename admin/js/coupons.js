/**
 * KEY WEAR Admin — Coupons Controller
 */
(function (global) {
  'use strict';

  const API = global.KWAdminAPI;
  const UI = global.KWAdminUI;
  const esc = UI.esc;

  async function loadCoupons() {
    const mount = document.getElementById('coupons-mount');
    const res = await API.get('/api/admin/coupons');
    if (!res.items.length) {
      mount.innerHTML = '<div class="empty-state">No coupons created yet.</div>';
      return;
    }
    mount.innerHTML = `<div class="table-wrap"><table class="data-table">
      <thead><tr><th>Code</th><th>Discount</th><th>Min Order</th><th>Usage</th><th>Status</th><th style="text-align:right;">Actions</th></tr></thead>
      <tbody>${res.items.map((c) => `<tr>
        <td><code><strong>${esc(c.code)}</strong></code><br><span style="font-size:12px;color:var(--text-muted);">${esc(c.description || '')}</span></td>
        <td>${c.discount_type === 'percentage' ? c.discount_value + '%' : UI.formatMoney(c.discount_value)}</td>
        <td>${UI.formatMoney(c.min_order_value)}</td>
        <td>${c.usage_count} / ${c.usage_limit || '∞'}</td>
        <td><span class="badge badge--${c.is_active ? 'success' : 'neutral'}">${c.is_active ? 'Active' : 'Disabled'}</span></td>
        <td style="text-align:right;white-space:nowrap;">
          <button type="button" class="btn btn--secondary btn--sm" data-toggle="${esc(c.id)}" data-active="${c.is_active}">${c.is_active ? 'Disable' : 'Enable'}</button>
          <button type="button" class="btn btn--danger btn--sm" data-del="${esc(c.id)}">Delete</button>
        </td>
      </tr>`).join('')}</tbody>
    </table></div>`;

    mount.querySelectorAll('[data-toggle]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const active = btn.dataset.active === '1';
        await API.put('/api/admin/coupons/' + encodeURIComponent(btn.dataset.toggle), { is_active: !active });
        UI.toast('Coupon updated');
        loadCoupons();
      });
    });

    mount.querySelectorAll('[data-del]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (!global.confirm('Delete this coupon?')) return;
        await API.del('/api/admin/coupons/' + encodeURIComponent(btn.dataset.del));
        UI.toast('Coupon deleted');
        loadCoupons();
      });
    });
  }

  document.addEventListener('DOMContentLoaded', async function () {
    await UI.initShell('coupons', 'Coupons & Discounts');
    loadCoupons();

    document.getElementById('new-coupon-btn').addEventListener('click', () => {
      document.getElementById('coupon-modal').hidden = false;
    });
    document.getElementById('cpn-modal-close').addEventListener('click', () => {
      document.getElementById('coupon-modal').hidden = true;
    });
    document.getElementById('coupon-form').addEventListener('submit', async function (e) {
      e.preventDefault();
      try {
        await API.post('/api/admin/coupons', {
          code: document.getElementById('cp-code').value.trim(),
          discount_type: document.getElementById('cp-type').value,
          discount_value: parseInt(document.getElementById('cp-val').value, 10),
          min_order_value: parseInt(document.getElementById('cp-min').value || '0', 10),
          max_discount: document.getElementById('cp-max').value ? parseInt(document.getElementById('cp-max').value, 10) : null,
          usage_limit: document.getElementById('cp-limit').value ? parseInt(document.getElementById('cp-limit').value, 10) : null,
          per_customer_limit: document.getElementById('cp-per-cust').value ? parseInt(document.getElementById('cp-per-cust').value, 10) : 1,
          start_at: document.getElementById('cp-start').value ? new Date(document.getElementById('cp-start').value).toISOString() : null,
          end_at: document.getElementById('cp-end').value ? new Date(document.getElementById('cp-end').value).toISOString() : null,
          description: document.getElementById('cp-desc').value.trim()
        });
        document.getElementById('coupon-modal').hidden = true;
        document.getElementById('coupon-form').reset();
        UI.toast('Coupon created');
        loadCoupons();
      } catch (err) {
        UI.toast(err.message, true);
      }
    });
  });
})(window);
