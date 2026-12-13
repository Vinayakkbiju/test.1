/**
 * KEY WEAR Admin — Orders & Fulfilment Controller
 */
(function (global) {
  'use strict';

  const API = global.KWAdminAPI;
  const UI = global.KWAdminUI;
  const esc = UI.esc;

  async function loadOrders() {
    const mount = document.getElementById('orders-mount');
    const params = new URLSearchParams();
    const q = document.getElementById('ord-q').value.trim();
    const status = document.getElementById('ord-status').value;
    const pay = document.getElementById('ord-pay').value;
    if (q) params.set('q', q);
    if (status) params.set('status', status);
    if (pay) params.set('paymentStatus', pay);

    const res = await API.get('/api/admin/orders?' + params.toString());
    if (!res.items.length) {
      mount.innerHTML = '<div class="empty-state">No orders found.</div>';
      return;
    }

    mount.innerHTML = `<div class="table-wrap"><table class="data-table">
      <thead><tr><th>Order Ref</th><th>Customer</th><th>Total</th><th>Order Status</th><th>Payment</th><th>Date</th><th style="text-align:right;">Manage</th></tr></thead>
      <tbody>${res.items.map((o) => `<tr>
        <td><strong>${esc(o.order_reference)}</strong></td>
        <td>${esc(o.customer_name)}<br><span style="font-size:12px;color:var(--text-muted);">${esc(o.customer_email)}</span></td>
        <td>${UI.formatMoney(o.total_amount)}</td>
        <td><span class="badge badge--neutral">${esc(o.status)}</span></td>
        <td><span class="badge badge--${o.payment_status === 'paid' ? 'success' : o.payment_status === 'pending' ? 'warning' : 'danger'}">${esc(o.payment_status)}</span></td>
        <td style="white-space:nowrap;">${UI.formatDate(o.created_at)}</td>
        <td style="text-align:right;"><button type="button" class="btn btn--secondary btn--sm" data-view-ord="${esc(o.id)}">Details</button></td>
      </tr>`).join('')}</tbody>
    </table></div>`;

    mount.querySelectorAll('[data-view-ord]').forEach((btn) => {
      btn.addEventListener('click', () => openOrderModal(btn.dataset.viewOrd));
    });
  }

  async function openOrderModal(id) {
    const modal = document.getElementById('order-modal');
    const body = document.getElementById('ord-modal-body');
    modal.hidden = false;
    body.innerHTML = 'Loading…';

    const res = await API.get('/api/admin/orders/' + encodeURIComponent(id));
    const o = res.order;
    const addr = o.shipping_address || {};

    body.innerHTML = `
      <div class="grid-2" style="margin-bottom:16px;">
        <div>
          <strong>Customer</strong><br>
          ${esc(o.customer_name)}<br>${esc(o.customer_email)}<br>${esc(o.customer_phone)}
        </div>
        <div>
          <strong>Shipping Address</strong><br>
          ${esc(addr.line1 || '')} ${esc(addr.line2 || '')}<br>
          ${esc(addr.city || '')}, ${esc(addr.region || '')} ${esc(addr.postalCode || '')}<br>
          ${esc(addr.country || '')}
        </div>
      </div>

      <strong>Items</strong>
      <div class="table-wrap" style="margin:8px 0 16px;"><table class="data-table">
        <thead><tr><th>Product</th><th>Colour</th><th>SKU</th><th>Qty</th><th>Total</th></tr></thead>
        <tbody>${res.items.map((i) => `<tr><td>${esc(i.product_name)}</td><td>${esc(i.variant_colour)}</td><td><code>${esc(i.sku)}</code></td><td>${i.quantity}</td><td>${UI.formatMoney(i.line_total)}</td></tr>`).join('')}</tbody>
      </table></div>

      <p>Subtotal: ${UI.formatMoney(o.subtotal)} · Discount: -${UI.formatMoney(o.discount_amount)} · Shipping: ${UI.formatMoney(o.shipping_cost)} · <strong>Total: ${UI.formatMoney(o.total_amount)}</strong></p>

      <div class="grid-2" style="margin-top:16px;">
        <div>
          <div class="field">
            <label class="field__label" for="m-ord-status">Fulfilment Status</label>
            <select id="m-ord-status" class="field__select">
              ${['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled', 'refunded'].map((s) => `<option value="${s}"${o.status === s ? ' selected' : ''}>${s}</option>`).join('')}
            </select>
          </div>
          <button type="button" id="m-save-status" class="btn btn--primary btn--sm">Update Status</button>
        </div>
        <div>
          <div class="field"><label class="field__label" for="m-carrier">Carrier</label><input type="text" id="m-carrier" class="field__input" value="${esc(o.tracking_carrier || '')}"></div>
          <div class="field"><label class="field__label" for="m-track-num">Tracking Number</label><input type="text" id="m-track-num" class="field__input" value="${esc(o.tracking_number || '')}"></div>
          <button type="button" id="m-save-track" class="btn btn--secondary btn--sm">Save Tracking</button>
        </div>
      </div>

      <div style="margin-top:18px;">
        <strong>Order Timeline</strong>
        <ul style="padding-left:18px;font-size:12.5px;color:var(--text-muted);">
          ${res.events.map((e) => `<li><strong>${UI.formatDate(e.created_at)}:</strong> ${esc(e.message)}</li>`).join('')}
        </ul>
      </div>
    `;

    document.getElementById('m-save-status').addEventListener('click', async function () {
      await API.put('/api/admin/orders/' + encodeURIComponent(o.id) + '/status', {
        status: document.getElementById('m-ord-status').value
      });
      UI.toast('Order status updated');
      modal.hidden = true;
      loadOrders();
    });

    document.getElementById('m-save-track').addEventListener('click', async function () {
      await API.put('/api/admin/orders/' + encodeURIComponent(o.id) + '/tracking', {
        tracking_carrier: document.getElementById('m-carrier').value.trim(),
        tracking_number: document.getElementById('m-track-num').value.trim()
      });
      UI.toast('Tracking updated');
      openOrderModal(o.id);
    });
  }

  document.addEventListener('DOMContentLoaded', async function () {
    await UI.initShell('orders', 'Orders & Fulfilment');
    document.getElementById('ord-filter-btn').addEventListener('click', loadOrders);
    document.getElementById('ord-modal-close').addEventListener('click', () => {
      document.getElementById('order-modal').hidden = true;
    });
    loadOrders();
  });
})(window);
