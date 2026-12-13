/**
 * KEY WEAR Admin — Shared Shell, RBAC Navigation, Modals, Toasts & Formatters
 */
(function (global) {
  'use strict';

  const UI = (global.KWAdminUI = {});

  const NAV_ITEMS = [
    { group: 'Overview', items: [
      { id: 'dashboard', label: 'Dashboard', href: '/admin/dashboard.html', perm: null }
    ]},
    { group: 'Catalog & Stock', items: [
      { id: 'products', label: 'Products & Variants', href: '/admin/products.html', perm: 'products' }
    ]},
    { group: 'Operations', items: [
      { id: 'orders', label: 'Orders', href: '/admin/orders.html', perm: 'orders' },
      { id: 'customers', label: 'Customers', href: '/admin/customers.html', perm: 'customers' },
      { id: 'coupons', label: 'Coupons & Discounts', href: '/admin/coupons.html', perm: 'coupons' }
    ]},
    { group: 'Community & CMS', items: [
      { id: 'reviews', label: 'Reviews', href: '/admin/reviews.html', perm: 'reviews' },
      { id: 'banners', label: 'Banners & Homepage', href: '/admin/banners.html', perm: 'banners' },
      { id: 'pages', label: 'Pages & Messages', href: '/admin/pages.html', perm: 'pages' }
    ]},
    { group: 'Insights & System', items: [
      { id: 'analytics', label: 'Analytics & Wishlists', href: '/admin/analytics.html', perm: 'analytics.read' },
      { id: 'settings', label: 'Settings & Admins', href: '/admin/settings.html', perm: '*' }
    ]}
  ];

  UI.esc = function (str) {
    return String(str === null || str === undefined ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  };

  UI.formatMoney = function (amount, symbol) {
    const sym = symbol || '₹';
    const num = Number(amount || 0);
    return sym + num.toLocaleString('en-IN');
  };

  UI.formatDate = function (iso) {
    if (!iso) return '—';
    try {
      return new Date(iso).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
    } catch {
      return iso;
    }
  };

  UI.toast = function (message, isError) {
    let container = document.querySelector('.toast-container');
    if (!container) {
      container = document.createElement('div');
      container.className = 'toast-container';
      document.body.appendChild(container);
    }
    const el = document.createElement('div');
    el.className = 'toast' + (isError ? ' toast--error' : '');
    el.textContent = message;
    container.appendChild(el);
    setTimeout(function () { el.remove(); }, 3500);
  };

  UI.initShell = async function (activeId, pageTitle) {
    const admin = await global.KWAdminAuth.requireSession();
    const mount = document.getElementById('admin-sidebar');
    const titleEl = document.getElementById('topbar-title');
    if (titleEl && pageTitle) titleEl.textContent = pageTitle;

    if (mount) {
      let navHtml = '';
      for (const grp of NAV_ITEMS) {
        const visible = grp.items.filter((i) => !i.perm || global.KWAdminAuth.hasPermission(admin, i.perm));
        if (!visible.length) continue;
        navHtml += `<div class="nav-group-label">${UI.esc(grp.group)}</div>`;
        for (const item of visible) {
          navHtml += `<a href="${item.href}" class="nav-link${item.id === activeId ? ' is-active' : ''}">${UI.esc(item.label)}</a>`;
        }
      }

      mount.innerHTML = `
        <div class="sidebar__head">
          <span class="sidebar__logo">KEY WEAR</span>
          <a href="/" target="_blank" style="font-size:11.5px;color:var(--stone);">Storefront ↗</a>
        </div>
        <nav class="sidebar__nav">${navHtml}</nav>
        <div class="sidebar__foot">
          <div class="sidebar__user">${UI.esc(admin.name)}</div>
          <div class="sidebar__role">${UI.esc(admin.role.replace('_', ' '))}</div>
          <button type="button" id="admin-logout-btn" class="btn btn--secondary btn--sm" style="width:100%;margin-top:10px;">Sign Out</button>
        </div>
      `;

      const logoutBtn = document.getElementById('admin-logout-btn');
      if (logoutBtn) logoutBtn.addEventListener('click', global.KWAdminAuth.logout);
    }

    const menuBtn = document.getElementById('mobile-menu-btn');
    if (menuBtn && mount) {
      menuBtn.addEventListener('click', function () {
        mount.classList.toggle('is-open');
      });
    }

    return admin;
  };
})(window);
