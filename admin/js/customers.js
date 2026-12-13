/**
 * KEY WEAR Admin — Customer Management Controller
 */
(function (global) {
  'use strict';

  const API = global.KWAdminAPI;
  const UI = global.KWAdminUI;
  const esc = UI.esc;

  async function loadCustomers() {
    const mount = document.getElementById('customers-mount');
    const q = document.getElementById('cust-q').value.trim();
    const res = await API.get('/api/admin/customers' + (q ? '?q=' + encodeURIComponent(q) : ''));
    if (!res.items.length) {
      mount.innerHTML = '<div class="empty-state">No customers recorded yet.</div>';
      return;
    }
    mount.innerHTML = `<div class="table-wrap"><table class="data-table">
      <thead><tr><th>Name</th><th>Email</th><th>Phone</th><th>Orders</th><th>Paid Spend</th><th>Status</th><th style="text-align:right;">Profile</th></tr></thead>
      <tbody>${res.items.map((c) => `<tr>
        <td><strong>${esc(c.name)}</strong></td>
        <td>${esc(c.email)}</td>
        <td>${esc(c.phone || '—')}</td>
        <td>${c.order_count}</td>
        <td>${UI.formatMoney(c.total_spent)}</td>
        <td><span class="badge badge--${c.status === 'active' ? 'success' : 'danger'}">${esc(c.status)}</span></td>
        <td style="text-align:right;"><button type="button" class="btn btn--secondary btn--sm" data-cust="${esc(c.id)}">View</button></td>
      </tr>`).join('')}</tbody>
    </table></div>`;

    mount.querySelectorAll('[data-cust]').forEach((btn) => {
      btn.addEventListener('click', () => openCustomer(btn.dataset.cust));
    });
  }

  async function openCustomer(id) {
    const modal = document.getElementById('cust-modal');
    const body = document.getElementById('cust-modal-body');
    modal.hidden = false;
    body.innerHTML = 'Loading…';

    const res = await API.get('/api/admin/customers/' + encodeURIComponent(id));
    const c = res.customer;
    body.innerHTML = `
      <p><strong>${esc(c.name)}</strong> · ${esc(c.email)} · ${esc(c.phone || 'No phone')}</p>
      <div class="grid-2" style="margin:12px 0;">
        <div class="field">
          <label class="field__label" for="c-status">Account Status</label>
          <select id="c-status" class="field__select">
            <option value="active"${c.status === 'active' ? ' selected' : ''}>Active</option>
            <option value="blocked"${c.status === 'blocked' ? ' selected' : ''}>Blocked</option>
          </select>
        </div>
        <div class="field" style="justify-content:flex-end;">
          <button type="button" id="c-save" class="btn btn--primary btn--sm">Save Status</button>
        </div>
      </div>
      <strong>Order History (${res.orders.length})</strong>
      <div style="margin:6px 0 14px;">${res.orders.length ? res.orders.map((o) => `<div>${esc(o.order_reference)} · ${UI.formatMoney(o.total_amount)} · ${esc(o.status)}</div>`).join('') : '<span style="color:var(--text-muted);">No orders</span>'}</div>
      <strong>Support Enquiries (${res.enquiries.length})</strong>
      <div>${res.enquiries.length ? res.enquiries.map((e) => `<div>${esc(e.subject)} · ${esc(e.status)}</div>`).join('') : '<span style="color:var(--text-muted);">No enquiries</span>'}</div>
    `;
    document.getElementById('c-save').addEventListener('click', async () => {
      await API.put('/api/admin/customers/' + encodeURIComponent(c.id), { status: document.getElementById('c-status').value });
      UI.toast('Customer updated');
      modal.hidden = true;
      loadCustomers();
    });
  }

  document.addEventListener('DOMContentLoaded', async function () {
    await UI.initShell('customers', 'Customers');
    document.getElementById('cust-filter-btn').addEventListener('click', loadCustomers);
    document.getElementById('cust-modal-close').addEventListener('click', () => {
      document.getElementById('cust-modal').hidden = true;
    });
    loadCustomers();
  });
})(window);
