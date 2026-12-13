/**
 * KEY WEAR Admin — Overview Dashboard Controller
 */
(function (global) {
  'use strict';

  const API = global.KWAdminAPI;
  const UI = global.KWAdminUI;
  const esc = UI.esc;

  function renderSalesChart(series) {
    if (!series || !series.length) {
      return '<div class="empty-state">No paid or pending orders recorded yet. Sales chart will populate automatically once orders arrive.</div>';
    }
    const maxVal = Math.max(1, ...series.map((s) => s.paid_revenue + s.pending_revenue));
    const width = 600;
    const height = 180;
    const barW = Math.max(12, Math.min(40, Math.floor((width - 40) / series.length) - 6));
    const bars = series.map((s, idx) => {
      const total = s.paid_revenue + s.pending_revenue;
      const barH = Math.round((total / maxVal) * (height - 40));
      const x = 24 + idx * (barW + 8);
      const y = height - 24 - barH;
      return `<g>
        <rect x="${x}" y="${y}" width="${barW}" height="${barH}" rx="4" fill="#202426"></rect>
        <text x="${x + barW / 2}" y="${height - 8}" text-anchor="middle" font-size="10" fill="#5A5F62">${esc(s.period.slice(-5))}</text>
      </g>`;
    }).join('');
    return `<svg viewBox="0 0 ${width} ${height}" style="width:100%;height:auto;max-height:210px;" role="img" aria-label="Sales chart">${bars}</svg>`;
  }

  document.addEventListener('DOMContentLoaded', async function () {
    const admin = await UI.initShell('dashboard', 'Overview Dashboard');
    const mount = document.getElementById('dashboard-mount');

    if (!global.KWAdminAuth.hasPermission(admin, 'analytics.read')) {
      mount.innerHTML = `
        <div class="card"><div class="card__body">
          <h2 class="card__title">Welcome, ${esc(admin.name)}</h2>
          <p style="color:var(--text-muted);margin-top:8px;">Signed in as <strong>${esc(admin.role.replace('_', ' '))}</strong>. Use the sidebar navigation to access your assigned modules.</p>
        </div></div>`;
      return;
    }

    try {
      const [overview, sales] = await Promise.all([
        API.get('/api/admin/analytics/overview'),
        API.get('/api/admin/analytics/sales?groupBy=day')
      ]);

      const k = overview.kpis;
      mount.innerHTML = `
        <section class="kpi-grid">
          <div class="kpi-card">
            <div class="kpi-card__label">Paid Revenue</div>
            <div class="kpi-card__value">${UI.formatMoney(k.paidRevenue)}</div>
            <div class="kpi-card__sub">Pending: ${UI.formatMoney(k.pendingRevenue)}</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-card__label">Orders</div>
            <div class="kpi-card__value">${k.totalOrders}</div>
            <div class="kpi-card__sub">${k.pendingOrders} pending · ${k.cancelledOrders} cancelled</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-card__label">Customers</div>
            <div class="kpi-card__value">${k.totalCustomers}</div>
            <div class="kpi-card__sub">Avg Order: ${UI.formatMoney(k.avgOrderValue)}</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-card__label">Catalog &amp; Reviews</div>
            <div class="kpi-card__value">${k.activeProducts} Active</div>
            <div class="kpi-card__sub">${k.lowStockCount} low-stock · ${k.pendingReviews} pending reviews</div>
          </div>
        </section>

        <div class="grid-2">
          <div class="card">
            <div class="card__head"><h2 class="card__title">Sales Activity</h2></div>
            <div class="card__body">${renderSalesChart(sales.series)}</div>
          </div>
          <div class="card">
            <div class="card__head"><h2 class="card__title">Top-Selling Products (Paid)</h2></div>
            <div class="card__body">
              ${overview.topProducts.length ? `
                <div class="table-wrap"><table class="data-table">
                  <thead><tr><th>Product</th><th>Units</th><th>Revenue</th></tr></thead>
                  <tbody>${overview.topProducts.map((p) => `<tr><td>${esc(p.product_name)}</td><td>${p.units_sold}</td><td>${UI.formatMoney(p.revenue)}</td></tr>`).join('')}</tbody>
                </table></div>` : '<div class="empty-state">No paid product sales yet.</div>'}
            </div>
          </div>
        </div>

        <div class="grid-2">
          <div class="card">
            <div class="card__head">
              <h2 class="card__title">Recent Orders</h2>
              <a href="/admin/orders.html" class="btn btn--secondary btn--sm">View All</a>
            </div>
            <div class="card__body">
              ${overview.recentOrders.length ? `
                <div class="table-wrap"><table class="data-table">
                  <thead><tr><th>Ref</th><th>Customer</th><th>Total</th><th>Status</th></tr></thead>
                  <tbody>${overview.recentOrders.map((o) => `<tr>
                    <td><strong>${esc(o.order_reference)}</strong></td>
                    <td>${esc(o.customer_name)}</td>
                    <td>${UI.formatMoney(o.total_amount)}</td>
                    <td><span class="badge badge--neutral">${esc(o.status)}</span></td>
                  </tr>`).join('')}</tbody>
                </table></div>` : '<div class="empty-state">No orders yet.</div>'}
            </div>
          </div>

          <div class="card">
            <div class="card__head">
              <h2 class="card__title">Low-Stock Variants</h2>
              <a href="/admin/products.html" class="btn btn--secondary btn--sm">Manage Stock</a>
            </div>
            <div class="card__body">
              ${overview.lowStockVariants.length ? `
                <div class="table-wrap"><table class="data-table">
                  <thead><tr><th>Product</th><th>Colour</th><th>SKU</th><th>Stock</th></tr></thead>
                  <tbody>${overview.lowStockVariants.map((v) => `<tr>
                    <td>${esc(v.product_name)}</td>
                    <td>${esc(v.colour_name)}</td>
                    <td><code>${esc(v.sku)}</code></td>
                    <td><span class="badge badge--danger">${v.stock_quantity} left</span></td>
                  </tr>`).join('')}</tbody>
                </table></div>` : '<div class="empty-state">All active variants are above their low-stock thresholds.</div>'}
            </div>
          </div>
        </div>

        <div class="grid-2">
          <div class="card">
            <div class="card__head">
              <h2 class="card__title">Recent Reviews</h2>
              <a href="/admin/reviews.html" class="btn btn--secondary btn--sm">Moderate</a>
            </div>
            <div class="card__body">
              ${overview.recentReviews.length ? `
                <div class="table-wrap"><table class="data-table">
                  <thead><tr><th>Customer</th><th>Product</th><th>Rating</th><th>Status</th></tr></thead>
                  <tbody>${overview.recentReviews.map((r) => `<tr>
                    <td>${esc(r.customer_name)}</td>
                    <td>${esc(r.product_name || '—')}</td>
                    <td>${r.rating} ★</td>
                    <td><span class="badge badge--${r.status === 'approved' ? 'success' : r.status === 'pending' ? 'warning' : 'danger'}">${esc(r.status)}</span></td>
                  </tr>`).join('')}</tbody>
                </table></div>` : '<div class="empty-state">No customer reviews submitted yet.</div>'}
            </div>
          </div>

          <div class="card">
            <div class="card__head"><h2 class="card__title">Recent Admin Activity</h2></div>
            <div class="card__body">
              ${overview.recentActivity.length ? `
                <div class="table-wrap"><table class="data-table">
                  <thead><tr><th>Admin</th><th>Summary</th><th>Time</th></tr></thead>
                  <tbody>${overview.recentActivity.map((a) => `<tr>
                    <td>${esc(a.admin_email)}</td>
                    <td>${esc(a.summary)}</td>
                    <td style="white-space:nowrap;">${UI.formatDate(a.created_at)}</td>
                  </tr>`).join('')}</tbody>
                </table></div>` : '<div class="empty-state">No activity recorded yet.</div>'}
            </div>
          </div>
        </div>
      `;
    } catch (err) {
      mount.innerHTML = `<div class="alert alert--error">${esc(err.message)}</div>`;
    }
  });
})(window);
