/**
 * KEY WEAR Admin — Analytics, Reports & Wishlist Analytics Controller
 */
(function (global) {
  'use strict';

  const API = global.KWAdminAPI;
  const UI = global.KWAdminUI;
  const esc = UI.esc;

  async function loadAnalytics() {
    const mount = document.getElementById('analytics-mount');
    const params = new URLSearchParams({ groupBy: document.getElementById('an-group').value });
    const from = document.getElementById('an-from').value;
    const to = document.getElementById('an-to').value;
    if (from) params.set('from', from);
    if (to) params.set('to', to);

    const [sales, prods, revs] = await Promise.all([
      API.get('/api/admin/analytics/sales?' + params.toString()),
      API.get('/api/admin/analytics/products'),
      API.get('/api/admin/analytics/reviews')
    ]);

    mount.innerHTML = `
      <div class="grid-2">
        <div class="card">
          <div class="card__head"><h2 class="card__title">Revenue Breakdown (${esc(document.getElementById('an-group').value)})</h2></div>
          <div class="card__body">
            ${sales.series.length ? `<div class="table-wrap"><table class="data-table">
              <thead><tr><th>Period</th><th>Orders</th><th>Paid</th><th>Pending</th><th>Refunded</th></tr></thead>
              <tbody>${sales.series.map((s) => `<tr><td>${esc(s.period)}</td><td>${s.orders_count}</td><td>${UI.formatMoney(s.paid_revenue)}</td><td>${UI.formatMoney(s.pending_revenue)}</td><td>${UI.formatMoney(s.refunded_amount)}</td></tr>`).join('')}</tbody>
            </table></div>` : '<div class="empty-state">No order data in this period.</div>'}
          </div>
        </div>

        <div class="card">
          <div class="card__head"><h2 class="card__title">Orders by Status</h2></div>
          <div class="card__body">
            ${sales.ordersByStatus.length ? `<div class="table-wrap"><table class="data-table">
              <thead><tr><th>Status</th><th>Count</th><th>Amount</th></tr></thead>
              <tbody>${sales.ordersByStatus.map((s) => `<tr><td>${esc(s.status)}</td><td>${s.count}</td><td>${UI.formatMoney(s.amount)}</td></tr>`).join('')}</tbody>
            </table></div>` : '<div class="empty-state">No orders recorded yet.</div>'}
          </div>
        </div>
      </div>

      <div class="grid-2">
        <div class="card">
          <div class="card__head"><h2 class="card__title">Best-Selling Variants (Paid)</h2></div>
          <div class="card__body">
            ${prods.bestSellingVariants.length ? `<div class="table-wrap"><table class="data-table">
              <thead><tr><th>Product</th><th>Colour</th><th>SKU</th><th>Units</th><th>Revenue</th></tr></thead>
              <tbody>${prods.bestSellingVariants.map((v) => `<tr><td>${esc(v.product_name)}</td><td>${esc(v.variant_colour)}</td><td><code>${esc(v.sku)}</code></td><td>${v.units_sold}</td><td>${UI.formatMoney(v.revenue)}</td></tr>`).join('')}</tbody>
            </table></div>` : '<div class="empty-state">No paid variant sales yet.</div>'}
          </div>
        </div>

        <div class="card">
          <div class="card__head"><h2 class="card__title">Wishlist Analytics</h2></div>
          <div class="card__body">
            ${prods.wishlists.topVariants.length ? `<div class="table-wrap"><table class="data-table">
              <thead><tr><th>Product</th><th>Colour</th><th>Saves</th></tr></thead>
              <tbody>${prods.wishlists.topVariants.map((w) => `<tr><td>${esc(w.product_name)}</td><td><span class="swatch-dot" style="background:${esc(w.colour_hex)};"></span> ${esc(w.colour_name)}</td><td>${w.wishlist_count}</td></tr>`).join('')}</tbody>
            </table></div>` : '<div class="empty-state">No wishlist saves recorded yet.</div>'}
          </div>
        </div>
      </div>

      <div class="grid-2">
        <div class="card">
          <div class="card__head"><h2 class="card__title">Approved Review Rating Distribution</h2></div>
          <div class="card__body">
            ${revs.ratingDistribution.length ? `<div class="table-wrap"><table class="data-table">
              <thead><tr><th>Rating</th><th>Approved Reviews</th></tr></thead>
              <tbody>${revs.ratingDistribution.map((r) => `<tr><td>${r.rating} ★</td><td>${r.count}</td></tr>`).join('')}</tbody>
            </table></div>` : '<div class="empty-state">No approved reviews yet.</div>'}
          </div>
        </div>

        <div class="card">
          <div class="card__head"><h2 class="card__title">Coupon Usage</h2></div>
          <div class="card__body">
            ${sales.couponUsage.length ? `<div class="table-wrap"><table class="data-table">
              <thead><tr><th>Code</th><th>Discount</th><th>Redemptions</th></tr></thead>
              <tbody>${sales.couponUsage.map((c) => `<tr><td><code>${esc(c.code)}</code></td><td>${c.discount_type === 'percentage' ? c.discount_value + '%' : UI.formatMoney(c.discount_value)}</td><td>${c.usage_count}</td></tr>`).join('')}</tbody>
            </table></div>` : '<div class="empty-state">No coupons created yet.</div>'}
          </div>
        </div>
      </div>
    `;
  }

  document.addEventListener('DOMContentLoaded', async function () {
    await UI.initShell('analytics', 'Analytics & Reports');
    document.getElementById('an-apply').addEventListener('click', loadAnalytics);
    loadAnalytics();
  });
})(window);
