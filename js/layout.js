/**
 * KEY WEAR — Shared Editorial Layout & Reusable Components
 * Announcement bar, sticky Cloud Dancer header with flower brand mark,
 * search dialog, account & saved wishlist modal, slide-over bag drawer,
 * quick view modal, product cards, accordions, newsletter, and footer.
 */
(function (global) {
  'use strict';

  const KW = (global.KEYWEAR = global.KEYWEAR || {});
  const esc = KW.escape;

  /* Minimal architectural 6-petal flower symbol — KEY WEAR signature identity */
  const FLOWER_SVG =
    '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true">' +
    '<g stroke="currentColor" stroke-width="1.55">' +
    '<ellipse cx="12" cy="6.2" rx="2.35" ry="3.8"/>' +
    '<ellipse cx="12" cy="17.8" rx="2.35" ry="3.8"/>' +
    '<ellipse cx="12" cy="6.2" rx="2.35" ry="3.8" transform="rotate(60 12 12)"/>' +
    '<ellipse cx="12" cy="17.8" rx="2.35" ry="3.8" transform="rotate(60 12 12)"/>' +
    '<ellipse cx="12" cy="6.2" rx="2.35" ry="3.8" transform="rotate(120 12 12)"/>' +
    '<ellipse cx="12" cy="17.8" rx="2.35" ry="3.8" transform="rotate(120 12 12)"/>' +
    '</g>' +
    '<circle cx="12" cy="12" r="2.1" fill="currentColor"/>' +
    '</svg>';

  const ICONS = {
    flower: FLOWER_SVG,
    mark: '<span style="width:18px;height:18px;display:block;">' + FLOWER_SVG + '</span>',
    search: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7.5"/><line x1="20" y1="20" x2="16.4" y2="16.4"/></svg>',
    account: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="3.8"/><path d="M4.8 20a7.2 7.2 0 0 1 14.4 0"/></svg>',
    bag: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 8h12l-1 12H7L6 8Z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/></svg>',
    heart: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20.4 4.9 13.6a4.7 4.7 0 0 1 6.6-6.7l.5.5.5-.5a4.7 4.7 0 0 1 6.6 6.7L12 20.4Z"/></svg>',
    menu: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" aria-hidden="true"><line x1="4" y1="7" x2="20" y2="7"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="17" x2="20" y2="17"/></svg>',
    close: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true"><line x1="6" y1="6" x2="18" y2="18"/><line x1="18" y1="6" x2="6" y2="18"/></svg>',
    instagram: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none"/></svg>',
    x: '<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>',
    youtube: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" aria-hidden="true"><rect x="2.5" y="5.5" width="19" height="13" rx="3.5"/><polygon points="10,9.5 15.5,12 10,14.5" fill="currentColor" stroke="none"/></svg>',
    trash: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="3 6 5 6 21 6"/><path d="M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/></svg>'
  };

  /* ------------------------------------------------------------------ */
  /* Header, Editable Announcement Bar & Global Overlays                 */
  /* ------------------------------------------------------------------ */
  function renderHeader() {
    const mount = document.getElementById('site-header-mount');
    if (!mount) return;
    const active = document.body.getAttribute('data-page') || 'home';
    const a = KW.CONFIG.announcement;

    const nav = [
      { key: 'home', label: 'Home', href: 'index.html' },
      { key: 'shop', label: 'Shop', href: 'shop.html', mega: true },
      { key: 'collections', label: 'Collections', href: 'collections.html' },
      { key: 'about', label: 'About', href: 'about.html' },
      { key: 'contact', label: 'Support', href: 'contact.html' }
    ];

    const megaItems = [
      {
        title: 'Keychain',
        sub: 'Essential OLED companion',
        href: 'product.html?product=keychain',
        thumb: 'assets/images/sm/color-orange.jpg'
      },
      {
        title: 'Keychain with AI',
        sub: 'AI companion edition',
        href: 'product.html?product=keychain-with-ai',
        thumb: 'assets/images/sm/color-blue.jpg'
      },
      {
        title: 'Keychain Pro',
        sub: 'Upgraded Pro hardware',
        href: 'product.html?product=keychain-pro',
        thumb: 'assets/images/sm/color-black.jpg'
      },
      {
        title: 'Keychain Pro with AI',
        sub: 'Flagship Pro + AI edition',
        href: 'product.html?product=keychain-pro-with-ai',
        thumb: 'assets/images/sm/color-purple.jpg'
      },
      {
        title: 'All Colours (8)',
        sub: 'Browse every matte finish',
        href: 'shop.html',
        thumb: 'assets/images/sm/lifestyle-travel.jpg'
      },
      {
        title: 'Accessories',
        sub: 'Hardware & launch roadmap',
        href: 'shop.html#accessories',
        thumb: 'assets/images/sm/detail-macro-hardware.jpg'
      }
    ];

    const link = function (item, cls) {
      const on = item.key === active;
      const anchor =
        '<a href="' +
        item.href +
        '" class="' +
        cls +
        (on ? ' is-active' : '') +
        '"' +
        (on ? ' aria-current="page"' : '') +
        '>' +
        item.label +
        (item.mega && cls === 'nav-link'
          ? '<svg class="nav-chevron" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>'
          : '') +
        '</a>';
      if (!item.mega || cls !== 'nav-link') return anchor;
      return `<div class="nav-item-wrap">
        ${anchor}
        <div class="mega-menu" aria-label="Shop categories">
          <div class="mega-menu__head">
            <span class="label-caps" style="color:var(--ocean-blue);">Browse KEY WEAR</span>
            <a href="shop.html" class="text-link" style="font-size:12px;">Shop All →</a>
          </div>
          <div class="mega-menu__grid">
            ${megaItems
              .map(function (m) {
                return `<a href="${m.href}" class="mega-menu__item">
                  <img src="${m.thumb}" alt="" class="mega-menu__thumb" width="44" height="44" loading="lazy">
                  <span>
                    <span class="mega-menu__title">${esc(m.title)}</span>
                    <span class="mega-menu__sub">${esc(m.sub)}</span>
                  </span>
                </a>`;
              })
              .join('')}
          </div>
        </div>
      </div>`;
    };

    mount.innerHTML = `
      <a href="#main-content" class="skip-link">Skip to content</a>
      ${
        a && a.enabled && a.text
          ? `<div class="announcement-bar" role="region" aria-label="Announcement">
              <div class="announcement-bar__inner">
                <span class="announcement-bar__flower">${ICONS.flower}</span>
                <p>${esc(a.text)}${a.href && a.linkLabel ? ` <a href="${esc(a.href)}">${esc(a.linkLabel)}</a>` : ''}</p>
              </div>
            </div>`
          : ''
      }
      <header class="site-header" id="site-header">
        <div class="container site-header__inner">
          <a href="index.html" class="brand-logo" aria-label="KEY WEAR — Home">
            <span class="brand-logo__mark">${ICONS.mark}</span>
            <span>KEY WEAR</span>
          </a>
          <nav class="nav-links" aria-label="Primary">
            ${nav.map(function (i) { return link(i, 'nav-link'); }).join('')}
          </nav>
          <div class="nav-actions">
            <button type="button" class="icon-btn" id="open-search-btn" aria-label="Search" aria-expanded="false" aria-controls="search-overlay">${ICONS.search}</button>
            <button type="button" class="icon-btn nav-account" id="open-account-btn" aria-label="Account and order tracking">${ICONS.account}</button>
            <a href="wishlist.html" class="icon-btn" id="header-wish-link" aria-label="Wishlist">
              ${ICONS.heart}
              <span class="cart-badge" id="header-wish-badge" data-count="0" aria-hidden="true">0</span>
            </a>
            <button type="button" class="icon-btn" id="open-cart-btn" aria-label="Open shopping bag" aria-controls="cart-drawer">
              ${ICONS.bag}
              <span class="cart-badge cart-badge--slate" id="header-cart-badge" data-count="0" aria-hidden="true">0</span>
            </button>
            <button type="button" class="icon-btn nav-hamburger" id="toggle-mobile-nav" aria-label="Open menu" aria-expanded="false" aria-controls="mobile-nav">${ICONS.menu}</button>
          </div>
        </div>
      </header>

      <div class="mobile-nav" id="mobile-nav" aria-hidden="true">
        <nav aria-label="Mobile">
          <div class="mobile-nav__list">
            ${nav.map(function (i) { return link(i, 'mobile-nav__link').replace('</a>', '<span aria-hidden="true">→</span></a>'); }).join('')}
            <a href="wishlist.html" class="mobile-nav__link${active === 'wishlist' ? ' is-active' : ''}">Wishlist<span aria-hidden="true">→</span></a>
            <a href="order-tracking.html" class="mobile-nav__link${active === 'tracking' ? ' is-active' : ''}">Order Tracking<span aria-hidden="true">→</span></a>
            <a href="faq.html" class="mobile-nav__link${active === 'faq' ? ' is-active' : ''}">FAQ<span aria-hidden="true">→</span></a>
            <button type="button" class="mobile-nav__link" id="mobile-account-btn" style="width:100%;text-align:left;">Account &amp; Saved<span aria-hidden="true">→</span></button>
          </div>
        </nav>
        <div class="mobile-nav__footer">
          <a href="shop.html" class="btn btn--primary btn--full">Shop KEY WEAR</a>
        </div>
      </div>

      <div class="search-overlay" id="search-overlay" role="dialog" aria-modal="true" aria-label="Search KEY WEAR">
        <div class="search-panel">
          <form class="search-panel__bar" id="global-search-form" role="search">
            ${ICONS.search}
            <label for="global-search-input" class="sr-only">Search KEY WEAR</label>
            <input type="search" id="global-search-input" class="search-panel__input" placeholder="Search product, colour, or feature (e.g. Orange, OLED, USB-C)…" autocomplete="off">
            <button type="submit" class="btn btn--secondary btn--sm">Search</button>
            <button type="button" class="icon-btn" id="close-search-btn" aria-label="Close search">${ICONS.close}</button>
          </form>
          <div class="search-panel__results" id="global-search-results" aria-live="polite"></div>
        </div>
      </div>

      <div class="modal-overlay" id="account-modal" role="dialog" aria-modal="true" aria-labelledby="account-modal-title">
        <div class="modal-card modal-card--narrow">
          <button type="button" class="modal-close" data-close-modal aria-label="Close">${ICONS.close}</button>
          <span class="eyebrow"><span class="eyebrow__flower">${ICONS.flower}</span>Account &amp; Saved</span>
          <h2 id="account-modal-title" class="display-sub" style="margin-top:8px;margin-bottom:10px;">Guest Shopping &amp; Wishlist</h2>
          <p class="muted" style="font-size:14px;margin-bottom:16px;">No account is required to shop — guest checkout is enabled by default. Any colours you save with the heart icon appear on your Wishlist.</p>
          <div id="account-wishlist-mount" style="margin-bottom:18px;"></div>
          <div class="integration-banner" style="margin-bottom:18px;">
            <strong style="color:var(--text-primary);">Customer sign-in not connected</strong>
            <span>Customer accounts activate once an identity provider is connected. You can still track orders or review saved items anytime.</span>
          </div>
          <div style="display:flex;gap:10px;flex-wrap:wrap;">
            <a href="wishlist.html" class="btn btn--primary">Open Wishlist</a>
            <a href="order-tracking.html" class="btn btn--secondary">Track Order</a>
            <a href="contact.html" class="btn btn--outline">Support</a>
          </div>
        </div>
      </div>

      <div class="modal-overlay" id="quickview-modal" role="dialog" aria-modal="true" aria-labelledby="qv-title">
        <div class="modal-card">
          <button type="button" class="modal-close" data-close-modal aria-label="Close quick view">${ICONS.close}</button>
          <div id="quickview-content"></div>
        </div>
      </div>

      <div class="drawer-backdrop" id="cart-drawer-backdrop"></div>
      <aside class="cart-drawer" id="cart-drawer" role="dialog" aria-modal="true" aria-label="Shopping bag" aria-hidden="true">
        <div class="cart-drawer__header">
          <h2 class="cart-drawer__title">Your Bag (<span id="drawer-cart-count">0</span>)</h2>
          <button type="button" class="icon-btn" id="close-cart-btn" aria-label="Close shopping bag">${ICONS.close}</button>
        </div>
        <div class="cart-drawer__body" id="cart-drawer-body"></div>
        <div class="cart-drawer__footer" id="cart-drawer-footer"></div>
      </aside>

      <div class="toast-region" id="toast-region" role="status" aria-live="polite"></div>
    `;
  }

  /* ------------------------------------------------------------------ */
  /* Section 8 — Footer (Warm Ivory & Midnight / Graphite)               */
  /* ------------------------------------------------------------------ */
  function renderFooter() {
    const mount = document.getElementById('site-footer-mount');
    if (!mount) return;
    const year = new Date().getFullYear();
    const s = KW.CONFIG.socialLinks;

    const col = function (title, links) {
      return `<nav aria-label="${title}">
        <h2 class="footer-col__title">${title}</h2>
        <ul class="footer-col__list">${links
          .map(function (l) { return '<li><a href="' + l[1] + '" class="footer-col__link">' + l[0] + '</a></li>'; })
          .join('')}</ul></nav>`;
    };

    mount.innerHTML = `
      <footer class="site-footer">
        <div class="container">
          <div class="footer-grid">
            <div class="footer-brand">
              <a href="index.html" class="brand-logo"><span class="brand-logo__mark">${ICONS.mark}</span><span>KEY WEAR</span></a>
              <p class="footer-brand__desc">Everyday digital accessories crafted with warmth and a little personality. Introducing the pocket-sized OLED smart keychain.</p>
              <div class="footer-socials">
                <a href="${s.instagram}" target="_blank" rel="noopener noreferrer" class="footer-social-link" aria-label="KEY WEAR on Instagram">${ICONS.instagram}</a>
                <a href="${s.x}" target="_blank" rel="noopener noreferrer" class="footer-social-link" aria-label="KEY WEAR on X">${ICONS.x}</a>
                <a href="${s.youtube}" target="_blank" rel="noopener noreferrer" class="footer-social-link" aria-label="KEY WEAR on YouTube">${ICONS.youtube}</a>
              </div>
            </div>
            ${col('Shop', [
              ['All Products', 'shop.html'],
              ['Digital Keychain', 'product.html'],
              ['Accessories', 'shop.html#accessories'],
              ['Collections', 'collections.html']
            ])}
            ${col('Information', [
              ['About Us', 'about.html'],
              ['Contact', 'contact.html'],
              ['FAQ', 'faq.html'],
              ['Support', 'contact.html#support'],
              ['Order Tracking', 'order-tracking.html']
            ])}
            ${col('Policies', [
              ['Shipping Policy', 'policies.html#shipping'],
              ['Return Policy', 'policies.html#returns'],
              ['Privacy Policy', 'policies.html#privacy'],
              ['Terms &amp; Conditions', 'policies.html#terms']
            ])}
          </div>
          <div class="footer-newsletter">
            <div>
              <h2 class="footer-col__title" style="margin-bottom:6px;">Stay in the loop</h2>
              <p class="muted" style="font-size:14px;">Get updates, new releases, and more from KEY WEAR.</p>
            </div>
            <div>
              <form class="newsletter-form" data-newsletter-form novalidate>
                <label for="footer-email" class="sr-only">Email address</label>
                <input type="email" id="footer-email" class="newsletter-form__input" placeholder="you@example.com" autocomplete="email" required>
                <button type="submit" class="btn btn--primary">Subscribe</button>
              </form>
              <p class="newsletter-status" data-newsletter-status role="status"></p>
            </div>
          </div>
          <div class="footer-bottom">
            <p class="footer-bottom__brand">
              <span style="width:13px;height:13px;display:inline-block;color:var(--warm-stone);">${ICONS.flower}</span>
              <span>&copy; ${year} KEY WEAR. All rights reserved.</span>
            </p>
            <p>Prices and unconfirmed specifications are editable placeholders.</p>
          </div>
        </div>
      </footer>`;
  }

  /* ------------------------------------------------------------------ */
  /* Toasts                                                              */
  /* ------------------------------------------------------------------ */
  function showToast(message) {
    const region = document.getElementById('toast-region');
    if (!region) return;
    const el = document.createElement('div');
    el.className = 'toast';
    el.innerHTML = '<span class="toast__flower">' + ICONS.flower + '</span><span>' + esc(message) + '</span>';
    region.appendChild(el);
    setTimeout(function () {
      el.style.transition = 'opacity 220ms ease, transform 220ms ease';
      el.style.opacity = '0';
      el.style.transform = 'translateY(8px)';
      setTimeout(function () { el.remove(); }, 230);
    }, 3200);
  }

  /* ------------------------------------------------------------------ */
  /* Reusable Editorial Product Card                                     */
  /* ------------------------------------------------------------------ */
  function productCard(product, opts) {
    opts = opts || {};
    const variant = KW.getVariant(opts.colorSlug, product);
    const av = KW.availability(variant);
    const showSwatches = opts.swatches !== false && product.variants.length > 1;
    const url = KW.productUrl(product, variant.slug);
    const wished = KW.Store.isWishlisted(product.id, variant.slug);
    const revSummary = KW.Store.getReviewSummary ? KW.Store.getReviewSummary(product.id) : { count: 0 };

    const swatches = showSwatches
      ? `<div class="product-card__swatches" role="radiogroup" aria-label="Select colour for ${esc(product.name)}">
          ${product.variants.map(function (v) {
            const on = v.slug === variant.slug;
            return `<button type="button" class="swatch-btn swatch-btn--sm${on ? ' is-selected' : ''}" role="radio" aria-checked="${on}" aria-label="${esc(v.name)}" title="${esc(v.name)}" data-card-swatch="${v.slug}"><span class="swatch" style="background-color:${v.hex};"></span></button>`;
          }).join('')}
        </div>`
      : '';

    return `
      <article class="product-card${opts.wide ? ' product-card--wide' : ''}" data-product-card data-product-id="${product.id}" data-color="${variant.slug}">
        <div class="product-card__media">
          <a href="${url}" class="js-card-link" aria-label="View ${esc(product.name)} in ${esc(variant.name)}" tabindex="-1">
            <img src="${opts.wide ? variant.image : variant.thumb}" alt="${esc(product.name)} in ${esc(variant.name)}" class="product-card__img js-card-img" width="640" height="640" loading="lazy" decoding="async">
          </a>
          <span class="badge ${av.badge} product-card__badge js-card-status">${av.label}</span>
          <button type="button" class="wishlist-btn js-card-wish${wished ? ' is-wishlisted' : ''}" data-wishlist-toggle aria-pressed="${wished}" aria-label="${wished ? 'Remove from wishlist' : 'Save to wishlist'}" title="Wishlist">${ICONS.heart}</button>
          <button type="button" class="product-card__quickview" data-quickview>Quick View</button>
        </div>
        <div class="product-card__body">
          ${opts.wide ? `<span class="eyebrow"><span class="eyebrow__flower">${ICONS.flower}</span>Flagship Edition · 8 Finishes</span>` : ''}
          <div>
            <h3 class="product-card__title"><a href="${url}" class="js-card-link">${esc(product.name)}</a></h3>
            <p class="product-card__meta js-card-meta">${esc(variant.name)} · ${esc(variant.finishLabel)}</p>
            ${revSummary.count > 0 ? `<span class="product-card__rating" style="margin-top:6px;">★ ${revSummary.average.toFixed(1)} (${revSummary.count})</span>` : ''}
            ${opts.wide ? `<p class="product-card__desc">${esc(product.description)}</p>` : ''}
          </div>
          ${swatches}
          <div class="product-card__footer">
            <span class="product-card__price js-card-price">${KW.formatPrice(variant.price)}</span>
            <div class="product-card__actions">
              <button type="button" class="btn btn--primary btn--sm js-card-add" data-quick-add ${av.purchasable ? '' : 'disabled'} aria-label="Quick add ${esc(product.name)} in ${esc(variant.name)} to bag">${av.purchasable ? 'Quick Add' : 'Unavailable'}</button>
              <a href="${url}" class="btn btn--secondary btn--sm js-card-link" aria-label="View product details">${opts.wide ? 'View Product' : 'View'}</a>
            </div>
          </div>
        </div>
      </article>`;
  }

  function setCardColour(card, slug) {
    const product = KW.getProduct(card.getAttribute('data-product-id'));
    const v = KW.getVariant(slug, product);
    const av = KW.availability(v);
    const isWide = card.classList.contains('product-card--wide');
    const wished = KW.Store.isWishlisted(product.id, v.slug);
    card.setAttribute('data-color', v.slug);

    const im = card.querySelector('.js-card-img');
    if (im) {
      im.style.opacity = '0.25';
      setTimeout(function () {
        im.src = isWide ? v.image : v.thumb;
        im.alt = product.name + ' in ' + v.name;
        im.style.opacity = '1';
      }, 110);
    }
    card.querySelectorAll('.js-card-link').forEach(function (a) {
      a.setAttribute('href', KW.productUrl(product, v.slug));
    });
    const meta = card.querySelector('.js-card-meta');
    if (meta) meta.textContent = v.name + ' · ' + v.finishLabel;
    const price = card.querySelector('.js-card-price');
    if (price) price.textContent = KW.formatPrice(v.price);
    const st = card.querySelector('.js-card-status');
    if (st) {
      st.textContent = av.label;
      st.className = 'badge ' + av.badge + ' product-card__badge js-card-status';
    }
    const add = card.querySelector('.js-card-add');
    if (add) {
      add.disabled = !av.purchasable;
      add.textContent = av.purchasable ? 'Quick Add' : 'Unavailable';
    }
    const wish = card.querySelector('.js-card-wish');
    if (wish) {
      wish.classList.toggle('is-wishlisted', wished);
      wish.setAttribute('aria-pressed', String(wished));
      wish.setAttribute('aria-label', wished ? 'Remove from wishlist' : 'Save to wishlist');
    }
    card.querySelectorAll('[data-card-swatch]').forEach(function (b) {
      const on = b.getAttribute('data-card-swatch') === v.slug;
      b.classList.toggle('is-selected', on);
      b.setAttribute('aria-checked', String(on));
    });
  }

  function syncWishlistButtons() {
    document.querySelectorAll('[data-product-card]').forEach(function (card) {
      const productId = card.getAttribute('data-product-id');
      const colour = card.getAttribute('data-color');
      const wish = card.querySelector('.js-card-wish');
      if (wish) {
        const on = KW.Store.isWishlisted(productId, colour);
        wish.classList.toggle('is-wishlisted', on);
        wish.setAttribute('aria-pressed', String(on));
      }
    });
  }

  function bindProductCards(root) {
    if (!root || root.__kwBound) return;
    root.__kwBound = true;
    root.addEventListener('click', function (e) {
      const card = e.target.closest('[data-product-card]');
      if (!card) return;
      const productId = card.getAttribute('data-product-id');
      const colour = card.getAttribute('data-color');

      const sw = e.target.closest('[data-card-swatch]');
      if (sw) {
        setCardColour(card, sw.getAttribute('data-card-swatch'));
        return;
      }
      if (e.target.closest('[data-wishlist-toggle]')) {
        const res = KW.Store.toggleWishlist(productId, colour);
        syncWishlistButtons();
        showToast(res.added ? 'Saved ' + res.variant.name + ' to wishlist' : 'Removed ' + res.variant.name + ' from wishlist');
        return;
      }
      if (e.target.closest('[data-quickview]')) {
        openQuickView(productId, colour);
        return;
      }
      if (e.target.closest('[data-quick-add]')) {
        const v = KW.Store.addItem(productId, colour, 1);
        if (v) {
          showToast('Added ' + v.name + ' to your bag');
          openCartDrawer();
        }
      }
    });
  }

  /* ------------------------------------------------------------------ */
  /* Account Wishlist Summary                                            */
  /* ------------------------------------------------------------------ */
  function renderAccountWishlist() {
    const mount = document.getElementById('account-wishlist-mount');
    if (!mount) return;
    const saved = KW.Store.getWishlist();
    if (!saved.length) {
      mount.innerHTML = '<p style="font-size:13px;color:var(--text-tertiary);padding:12px 14px;border-radius:var(--radius-md);background:var(--bg-elevated);border:1px solid var(--border);">Your saved wishlist is empty. Tap the heart icon on any colour edition to bookmark it here.</p>';
      return;
    }
    mount.innerHTML =
      '<p class="label-caps" style="margin-bottom:8px;color:var(--text-secondary);">Saved Editions (' + saved.length + ')</p>' +
      '<div style="display:flex;flex-direction:column;gap:8px;">' +
      saved.map(function (entry) {
        const url = KW.productUrl(entry.product, entry.variant.slug);
        return `<a href="${url}" style="display:flex;align-items:center;gap:12px;padding:8px 10px;border-radius:var(--radius-sm);background:var(--bg-elevated);border:1px solid var(--border);">
          <img src="${entry.variant.thumb}" alt="" width="44" height="44" style="width:44px;height:44px;border-radius:8px;object-fit:cover;">
          <div style="flex:1;min-width:0;">
            <strong style="display:block;font-size:13px;">${esc(entry.product.shortName)} — ${esc(entry.variant.name)}</strong>
            <span class="muted" style="font-size:12px;">${esc(entry.variant.finishLabel)} · ${KW.formatPrice(entry.variant.price)}</span>
          </div>
          <span style="font-size:13px;">→</span>
        </a>`;
      }).join('') +
      '</div>';
  }

  /* ------------------------------------------------------------------ */
  /* Quick View Modal                                                    */
  /* ------------------------------------------------------------------ */
  let qvState = { productId: null, colour: null };

  function renderQuickView() {
    const content = document.getElementById('quickview-content');
    if (!content) return;
    const product = KW.getProduct(qvState.productId);
    const v = KW.getVariant(qvState.colour, product);
    const av = KW.availability(v);

    content.innerHTML = `
      <div class="qv-grid">
        <div class="qv-media"><img src="${v.image}" alt="${esc(product.name)} in ${esc(v.name)}" width="640" height="640"></div>
        <div class="qv-info">
          <span class="badge ${av.badge}" style="align-self:flex-start;">${av.label}</span>
          <h2 id="qv-title" class="display-sub">${esc(product.name)}</h2>
          <p class="muted" style="font-size:14px;">${esc(v.description)}</p>
          <div style="display:flex;align-items:baseline;gap:10px;">
            <strong style="font-family:var(--font-display);font-size:26px;">${KW.formatPrice(v.price)}</strong>
            <span class="price-note">Editable placeholder price</span>
          </div>
          <div>
            <p style="font-size:13px;font-weight:600;margin-bottom:8px;">Colour: <span class="muted" style="font-weight:500;">${esc(v.name)} · ${esc(v.finishLabel)}</span></p>
            <div class="swatch-row" role="radiogroup" aria-label="Colour">
              ${product.variants.map(function (x) {
                const on = x.slug === v.slug;
                return `<button type="button" class="swatch-btn${on ? ' is-selected' : ''}" role="radio" aria-checked="${on}" aria-label="${esc(x.name)}" title="${esc(x.name)}" data-qv-color="${x.slug}"><span class="swatch" style="background-color:${x.hex};"></span></button>`;
              }).join('')}
            </div>
          </div>
          <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:6px;">
            <button type="button" class="btn btn--primary" id="qv-add-btn" ${av.purchasable ? '' : 'disabled'}>Add to Bag</button>
            <a href="${KW.productUrl(product, v.slug)}" class="btn btn--secondary">View Product Details</a>
          </div>
        </div>
      </div>`;
  }

  function openQuickView(productId, colour) {
    const modal = document.getElementById('quickview-modal');
    if (!modal) return;
    qvState = { productId: productId, colour: colour };
    renderQuickView();
    openLayer(modal, modal.querySelector('.modal-close'));
  }

  /* ------------------------------------------------------------------ */
  /* Accessible Layer Helpers                                            */
  /* ------------------------------------------------------------------ */
  let lastFocus = null;

  function openLayer(el, focusEl) {
    lastFocus = document.activeElement;
    el.classList.add('is-open');
    el.setAttribute('aria-hidden', 'false');
    if (focusEl) setTimeout(function () { focusEl.focus(); }, 60);
  }

  function closeLayer(el) {
    if (!el || !el.classList.contains('is-open')) return;
    el.classList.remove('is-open');
    el.setAttribute('aria-hidden', 'true');
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  function openCartDrawer() {
    const drawer = document.getElementById('cart-drawer');
    const backdrop = document.getElementById('cart-drawer-backdrop');
    if (!drawer) return;
    openLayer(drawer, document.getElementById('close-cart-btn'));
    backdrop.classList.add('is-open');
    document.body.style.overflow = 'hidden';
  }

  function closeCartDrawer() {
    const drawer = document.getElementById('cart-drawer');
    const backdrop = document.getElementById('cart-drawer-backdrop');
    if (!drawer) return;
    closeLayer(drawer);
    backdrop.classList.remove('is-open');
    document.body.style.overflow = '';
  }

  /* ------------------------------------------------------------------ */
  /* Slide-Over Bag Drawer                                               */
  /* ------------------------------------------------------------------ */
  function renderCartDrawer() {
    const items = KW.Store.getCart();
    const count = KW.Store.getItemCount();
    const badge = document.getElementById('header-cart-badge');
    if (badge) {
      badge.textContent = String(count);
      badge.setAttribute('data-count', String(count));
    }
    const wishCount = KW.Store.getWishlistCount ? KW.Store.getWishlistCount() : 0;
    const wishBadge = document.getElementById('header-wish-badge');
    if (wishBadge) {
      wishBadge.textContent = String(wishCount);
      wishBadge.setAttribute('data-count', String(wishCount));
    }
    const wishLink = document.getElementById('header-wish-link');
    if (wishLink) {
      wishLink.setAttribute('aria-label', 'Wishlist, ' + wishCount + (wishCount === 1 ? ' saved item' : ' saved items'));
    }
    const bagBtn = document.getElementById('open-cart-btn');
    if (bagBtn) bagBtn.setAttribute('aria-label', 'Open shopping bag, ' + count + (count === 1 ? ' item' : ' items'));
    const dc = document.getElementById('drawer-cart-count');
    if (dc) dc.textContent = String(count);

    renderAccountWishlist();
    syncWishlistButtons();

    const body = document.getElementById('cart-drawer-body');
    const footer = document.getElementById('cart-drawer-footer');
    if (!body || !footer) return;

    if (!items.length) {
      body.innerHTML = `
        <div class="cart-empty">
          <div class="cart-empty__icon"><span style="width:24px;height:24px;display:block;">${ICONS.flower}</span></div>
          <h3 class="display-sub" style="font-size:1.25rem;">Your bag is empty</h3>
          <p class="muted" style="font-size:14px;max-width:28ch;">Choose your favourite KEY WEAR colour and it will stay saved here across visits.</p>
          <a href="shop.html" class="btn btn--primary" style="margin-top:6px;">Explore Collection</a>
        </div>`;
      footer.innerHTML = '';
      footer.style.display = 'none';
      return;
    }

    footer.style.display = 'flex';
    body.innerHTML = items.map(function (i) {
      const url = KW.productUrl(i.product, i.colorSlug);
      return `
        <div class="cart-item">
          <a href="${url}"><img src="${i.variant.thumb}" alt="${esc(i.product.name)} in ${esc(i.variant.name)}" class="cart-item__img" width="78" height="78" loading="lazy"></a>
          <div>
            <div class="cart-item__top">
              <div>
                <a href="${url}" class="cart-item__name">${esc(i.product.name)}</a>
                <div class="cart-item__variant"><span class="swatch swatch--sm" style="background-color:${i.variant.hex};"></span><span>${esc(i.variant.name)} · ${esc(i.variant.finishLabel)}</span></div>
                ${i.edition ? `<div class="muted" style="font-size:11px;margin-top:2px;font-weight:600;color:var(--ocean-blue);">${esc(i.edition.name)}${i.features && i.features.length ? ' · ' + i.features.length + ' features' : ''}</div>` : ''}
              </div>
              <button type="button" class="icon-btn" style="width:30px;height:30px;" data-cart-remove="${i.key}" aria-label="Remove ${esc(i.variant.name)} from bag">${ICONS.trash}</button>
            </div>
            <div class="cart-item__bottom">
              <div class="qty-control" role="group" aria-label="Quantity for ${esc(i.variant.name)}">
                <button type="button" class="qty-control__btn" data-cart-dec="${i.key}" aria-label="Decrease quantity">−</button>
                <span class="qty-control__val" aria-live="polite">${i.quantity}</span>
                <button type="button" class="qty-control__btn" data-cart-inc="${i.key}" aria-label="Increase quantity">+</button>
              </div>
              <strong style="font-size:14px;">${KW.formatPrice(i.lineTotal)}</strong>
            </div>
          </div>
        </div>`;
    }).join('');

    footer.innerHTML = `
      <div class="summary-row"><span>Subtotal</span><strong style="color:var(--espresso);font-size:16px;">${KW.formatPrice(KW.Store.getSubtotal())}</strong></div>
      <div class="summary-row"><span>Shipping</span><span>Estimated at checkout</span></div>
      <a href="checkout.html" class="btn btn--primary btn--full">Proceed to Checkout</a>
      <a href="cart.html" class="btn btn--secondary btn--full">View Bag</a>`;
  }

  /* ------------------------------------------------------------------ */
  /* Global Search                                                       */
  /* ------------------------------------------------------------------ */
  const SITE_PAGES = [
    { title: 'Collections', href: 'collections.html', text: 'best sellers new arrivals popular colours collections' },
    { title: 'Wishlist', href: 'wishlist.html', text: 'wishlist saved favourites heart' },
    { title: 'Order Tracking', href: 'order-tracking.html', text: 'track order shipment carrier status delivery' },
    { title: 'About KEY WEAR', href: 'about.html', text: 'brand story why we exist technology personality everyday carry' },
    { title: 'Contact & Support', href: 'contact.html', text: 'contact support help message problem order inquiry' },
    { title: 'Frequently Asked Questions', href: 'faq.html', text: 'faq questions oled charging gps mini games compatibility' },
    { title: 'Shipping Policy', href: 'policies.html#shipping', text: 'shipping delivery carrier policy' },
    { title: 'Return Policy', href: 'policies.html#returns', text: 'returns refund warranty policy' },
    { title: 'Privacy Policy', href: 'policies.html#privacy', text: 'privacy data policy' },
    { title: 'Terms & Conditions', href: 'policies.html#terms', text: 'terms conditions legal' }
  ];

  function renderSearchResults(query) {
    const box = document.getElementById('global-search-results');
    if (!box) return;
    const raw = (query || '').trim();
    const q = raw.toLowerCase();
    let html = '';

    if (!q) {
      const recent = KW.Store.getRecentSearches ? KW.Store.getRecentSearches() : [];
      if (recent.length) {
        html += `<div class="search-chips-section">
          <div class="search-chips-head">
            <span class="search-group" style="padding:0;">Recent Searches</span>
            <button type="button" class="text-link" id="clear-recent-searches" style="font-size:11px;">Clear</button>
          </div>
          <div class="search-chips">
            ${recent.map(function (r) {
              return `<button type="button" class="search-chip" data-search-chip="${esc(r)}">${esc(r)}</button>`;
            }).join('')}
          </div>
        </div>`;
      }
      const popular = KW.POPULAR_SEARCHES || [];
      if (popular.length) {
        html += `<div class="search-chips-section">
          <div class="search-chips-head"><span class="search-group" style="padding:0;">Popular Searches</span></div>
          <div class="search-chips">
            ${popular.map(function (p) {
              return `<button type="button" class="search-chip" data-search-chip="${esc(p)}">${esc(p)}</button>`;
            }).join('')}
          </div>
        </div>`;
      }
    }

    const hits = [];
    KW.PRODUCTS.forEach(function (p) {
      const productText = (p.name + ' ' + p.type + ' ' + p.description + ' ' + (p.searchKeywords || '')).toLowerCase();
      const productMatch = !q || productText.indexOf(q) > -1;
      p.variants.forEach(function (v) {
        const variantMatch = (v.name + ' ' + v.finishLabel + ' ' + v.description).toLowerCase().indexOf(q) > -1;
        if (productMatch || variantMatch) hits.push({ p: p, v: v, exact: variantMatch && q });
      });
    });
    hits.sort(function (a, b) { return (b.exact ? 1 : 0) - (a.exact ? 1 : 0); });
    const shown = hits.slice(0, 8);

    if (shown.length) {
      html += `<div class="search-group-row">
        <span class="search-group">${q ? 'Matching Products' : 'Explore the Lineup'}</span>
        <span class="muted" style="font-size:11px;">${hits.length} ${hits.length === 1 ? 'edition' : 'editions'}</span>
      </div>` + shown.map(function (h) {
        const av = KW.availability(h.v);
        return `<a href="${KW.productUrl(h.p, h.v.slug)}" class="search-result">
          <img src="${h.v.thumb}" alt="" class="search-result__thumb" width="50" height="50">
          <div class="search-result__meta"><span class="search-result__title">${esc(h.p.name)} — ${esc(h.v.name)}</span>
          <span class="search-result__sub">${esc(h.v.finishLabel)} · ${KW.formatPrice(h.v.price)} · ${av.label}</span></div></a>`;
      }).join('');
    }

    if (q) {
      const faqs = KW.FAQS.filter(function (f) { return (f.q + ' ' + f.a).toLowerCase().indexOf(q) > -1; }).slice(0, 4);
      if (faqs.length) {
        html += '<p class="search-group">Questions (' + faqs.length + ')</p>' + faqs.map(function (f) {
          return `<a href="faq.html?q=${encodeURIComponent(raw)}#${f.id}" class="search-result"><div class="search-result__meta"><span class="search-result__title">${esc(f.q)}</span><span class="search-result__sub">${esc(f.a.slice(0, 92))}…</span></div></a>`;
        }).join('');
      }
      const pages = SITE_PAGES.filter(function (pg) { return (pg.title + ' ' + pg.text).toLowerCase().indexOf(q) > -1; });
      if (pages.length) {
        html += '<p class="search-group">Pages (' + pages.length + ')</p>' + pages.map(function (pg) {
          return `<a href="${pg.href}" class="search-result"><div class="search-result__meta"><span class="search-result__title">${esc(pg.title)}</span></div></a>`;
        }).join('');
      }
      if (!shown.length && !faqs.length && !pages.length) {
        html = `<div style="padding:24px;text-align:center;">
          <p class="muted" style="font-size:14px;margin-bottom:14px;">No matches for “${esc(raw)}”. Try a colour like “Orange” or a feature like “USB-C”.</p>
          <div class="search-chips" style="justify-content:center;">
            ${(KW.POPULAR_SEARCHES || []).slice(0, 4).map(function (p) {
              return `<button type="button" class="search-chip" data-search-chip="${esc(p)}">${esc(p)}</button>`;
            }).join('')}
          </div>
        </div>`;
      } else {
        html += `<div class="search-panel__footer">
          <span class="muted" style="font-size:12px;">Found ${hits.length} product ${hits.length === 1 ? 'match' : 'matches'}</span>
          <a href="shop.html?q=${encodeURIComponent(raw)}" class="text-link">Filter &amp; sort in Shop →</a>
        </div>`;
      }
    }
    box.innerHTML = html;
  }

  /* ------------------------------------------------------------------ */
  /* Rounded Editorial Accordion                                         */
  /* ------------------------------------------------------------------ */
  let accSeq = 0;
  function accordionItem(item, open) {
    accSeq += 1;
    const id = 'acc-' + accSeq;
    return `
      <div class="accordion__item${open ? ' is-open' : ''}" ${item.id ? 'id="' + item.id + '"' : ''}>
        <h3 class="accordion__heading">
          <button type="button" class="accordion__trigger" aria-expanded="${open}" aria-controls="${id}-panel" id="${id}-btn">
            <span>${esc(item.q)}</span><span class="accordion__icon" aria-hidden="true">+</span>
          </button>
        </h3>
        <div class="accordion__panel" id="${id}-panel" role="region" aria-labelledby="${id}-btn">
          <div class="accordion__content"><div class="accordion__inner">
            <p>${esc(item.a)}</p>
            ${item.placeholder ? '<p class="placeholder-note">Editable placeholder — final details to be confirmed.</p>' : ''}
            ${item.link ? '<p style="margin-top:12px;"><a class="text-link" href="' + item.link.href + '">' + esc(item.link.label) + ' →</a></p>' : ''}
          </div></div>
        </div>
      </div>`;
  }

  function renderAccordion(mount, items, opts) {
    if (!mount) return;
    opts = opts || {};
    mount.classList.add('accordion');
    mount.innerHTML = items.map(function (it, idx) { return accordionItem(it, !!opts.openFirst && idx === 0); }).join('');
    if (!mount.__kwAcc) {
      mount.__kwAcc = true;
      mount.addEventListener('click', function (e) {
        const t = e.target.closest('.accordion__trigger');
        if (!t) return;
        const item = t.closest('.accordion__item');
        t.setAttribute('aria-expanded', String(item.classList.toggle('is-open')));
      });
    }
  }

  /* ------------------------------------------------------------------ */
  /* Newsletter Binding                                                  */
  /* ------------------------------------------------------------------ */
  function bindNewsletter(form) {
    if (!form || form.__kwNews) return;
    form.__kwNews = true;
    const status = form.parentElement.querySelector('[data-newsletter-status]');
    const input = form.querySelector('input[type="email"]');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      const email = input.value.trim();
      const set = function (msg, cls) {
        if (status) {
          status.textContent = msg;
          status.className = 'newsletter-status ' + cls;
        }
      };
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        input.setAttribute('aria-invalid', 'true');
        set('Please enter a valid email address.', 'is-error');
        input.focus();
        return;
      }
      input.removeAttribute('aria-invalid');
      set('Subscribing…', '');
      KW.INTEGRATIONS.newsletter.subscribe(email).then(function (res) {
        input.value = '';
        set(res.message, res.live ? 'is-success' : 'is-notice');
      }).catch(function () {
        set('Something went wrong. Please try again shortly.', 'is-error');
      });
    });
  }

  /* ------------------------------------------------------------------ */
  /* Global Event Bindings                                               */
  /* ------------------------------------------------------------------ */
  function bindGlobalEvents() {
    const header = document.getElementById('site-header');
    const onScroll = function () {
      if (header) header.classList.toggle('is-scrolled', window.scrollY > 8);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    /* Mobile navigation */
    const mobileNav = document.getElementById('mobile-nav');
    const burger = document.getElementById('toggle-mobile-nav');
    function setMobileNav(open) {
      if (!mobileNav || !burger) return;
      if (open) mobileNav.style.top = Math.max(0, header.getBoundingClientRect().bottom) + 'px';
      mobileNav.classList.toggle('is-open', open);
      mobileNav.setAttribute('aria-hidden', String(!open));
      burger.setAttribute('aria-expanded', String(open));
      burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      burger.innerHTML = open ? ICONS.close : ICONS.menu;
      document.body.style.overflow = open ? 'hidden' : '';
    }
    if (burger) burger.addEventListener('click', function () { setMobileNav(!mobileNav.classList.contains('is-open')); });
    if (mobileNav) mobileNav.querySelectorAll('a').forEach(function (a) { a.addEventListener('click', function () { setMobileNav(false); }); });
    window.addEventListener('resize', function () { if (window.innerWidth > 960) setMobileNav(false); });

    /* Search */
    const searchOverlay = document.getElementById('search-overlay');
    const searchForm = document.getElementById('global-search-form');
    const searchInput = document.getElementById('global-search-input');
    const searchResults = document.getElementById('global-search-results');
    const openSearch = document.getElementById('open-search-btn');
    const closeSearch = function () {
      if (searchOverlay.classList.contains('is-open')) {
        closeLayer(searchOverlay);
        openSearch.setAttribute('aria-expanded', 'false');
      }
    };
    openSearch.addEventListener('click', function () {
      openLayer(searchOverlay, searchInput);
      openSearch.setAttribute('aria-expanded', 'true');
      renderSearchResults(searchInput.value);
    });
    document.getElementById('close-search-btn').addEventListener('click', closeSearch);
    searchOverlay.addEventListener('click', function (e) {
      if (e.target === searchOverlay) {
        closeSearch();
        return;
      }
      const anchor = e.target.closest('a');
      if (anchor) {
        if (searchInput.value.trim() && KW.Store.addRecentSearch) {
          KW.Store.addRecentSearch(searchInput.value.trim());
        }
        closeSearch();
      }
    });
    searchResults.addEventListener('click', function (e) {
      const chip = e.target.closest('[data-search-chip]');
      if (chip) {
        searchInput.value = chip.getAttribute('data-search-chip');
        if (KW.Store.addRecentSearch) KW.Store.addRecentSearch(searchInput.value);
        renderSearchResults(searchInput.value);
        searchInput.focus();
        return;
      }
      if (e.target.closest('#clear-recent-searches')) {
        if (KW.Store.clearRecentSearches) KW.Store.clearRecentSearches();
        renderSearchResults(searchInput.value);
      }
    });
    if (searchForm) {
      searchForm.addEventListener('submit', function (e) {
        e.preventDefault();
        const q = searchInput.value.trim();
        if (q && KW.Store.addRecentSearch) KW.Store.addRecentSearch(q);
        global.location.href = q ? 'shop.html?q=' + encodeURIComponent(q) : 'shop.html';
      });
    }
    searchInput.addEventListener('input', function () { renderSearchResults(searchInput.value); });

    /* Account & Quick View Modals */
    const accountModal = document.getElementById('account-modal');
    const quickModal = document.getElementById('quickview-modal');
    const openAccount = function () {
      setMobileNav(false);
      renderAccountWishlist();
      openLayer(accountModal, accountModal.querySelector('.modal-close'));
    };
    document.getElementById('open-account-btn').addEventListener('click', openAccount);
    const mobileAccount = document.getElementById('mobile-account-btn');
    if (mobileAccount) mobileAccount.addEventListener('click', openAccount);
    [accountModal, quickModal].forEach(function (m) {
      m.addEventListener('click', function (e) {
        if (e.target === m || e.target.closest('[data-close-modal]')) closeLayer(m);
      });
    });

    quickModal.addEventListener('click', function (e) {
      const c = e.target.closest('[data-qv-color]');
      if (c) {
        qvState.colour = c.getAttribute('data-qv-color');
        renderQuickView();
        return;
      }
      if (e.target.closest('#qv-add-btn')) {
        const v = KW.Store.addItem(qvState.productId, qvState.colour, 1);
        if (v) {
          closeLayer(quickModal);
          showToast('Added ' + v.name + ' to your bag');
          openCartDrawer();
        }
      }
    });

    /* Bag Drawer */
    document.getElementById('open-cart-btn').addEventListener('click', openCartDrawer);
    document.getElementById('close-cart-btn').addEventListener('click', closeCartDrawer);
    document.getElementById('cart-drawer-backdrop').addEventListener('click', closeCartDrawer);
    document.getElementById('cart-drawer-body').addEventListener('click', function (e) {
      const dec = e.target.closest('[data-cart-dec]');
      const inc = e.target.closest('[data-cart-inc]');
      const rem = e.target.closest('[data-cart-remove]');
      const find = function (k) { return KW.Store.getCart().find(function (i) { return i.key === k; }); };
      if (dec) {
        const l = find(dec.getAttribute('data-cart-dec'));
        if (l) KW.Store.updateQuantity(l.key, l.quantity - 1);
      } else if (inc) {
        const l = find(inc.getAttribute('data-cart-inc'));
        if (l) KW.Store.updateQuantity(l.key, l.quantity + 1);
      } else if (rem) {
        KW.Store.removeItem(rem.getAttribute('data-cart-remove'));
        showToast('Removed from your bag');
      }
    });

    /* Newsletter forms */
    document.querySelectorAll('[data-newsletter-form]').forEach(bindNewsletter);

    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      closeSearch();
      closeCartDrawer();
      closeLayer(accountModal);
      closeLayer(quickModal);
      setMobileNav(false);
    });
  }

  function initScrollReveals() {
    const els = document.querySelectorAll('.reveal:not(.is-visible)');
    if (!els.length) return;
    if (!('IntersectionObserver' in window)) {
      els.forEach(function (el) { el.classList.add('is-visible'); });
      return;
    }
    const io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          en.target.classList.add('is-visible');
          io.unobserve(en.target);
        }
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -20px 0px' });
    els.forEach(function (el) { io.observe(el); });
  }

  KW.UI = {
    ICONS: ICONS,
    escapeHtml: esc,
    showToast: showToast,
    openCartDrawer: openCartDrawer,
    closeCartDrawer: closeCartDrawer,
    openQuickView: openQuickView,
    productCard: productCard,
    bindProductCards: bindProductCards,
    renderAccordion: renderAccordion,
    bindNewsletter: bindNewsletter,
    initScrollReveals: initScrollReveals
  };

  document.addEventListener('DOMContentLoaded', function () {
    renderHeader();
    renderFooter();
    bindGlobalEvents();
    renderCartDrawer();
    KW.Store.subscribe(renderCartDrawer);
    initScrollReveals();
    document.dispatchEvent(new CustomEvent('keywear:layout-ready'));
  });
})(window);
