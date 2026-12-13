/**
 * KEY WEAR — Homepage Controller
 * Renders interactive hero colour preview swatches, the 4 KEY WEAR Keychain models
 * (with 8 colour swatches per model or 8-colour view per selected model),
 * Featured Collections, Trust & Shopping Benefits, and FAQ Preview.
 */
(function (global) {
  'use strict';

  const KW = (global.KEYWEAR = global.KEYWEAR || {});
  const esc = KW.escape;

  let activeModel = 'all';
  let heroColour = KW.PRODUCT.variants[0].slug;

  const TRUST_ICONS = {
    checkout:
      '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>',
    shipping:
      '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="1" y="4" width="15" height="13" rx="2"/><path d="M16 8h4l3 3v6h-7V8z"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/></svg>',
    support:
      '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>',
    returns:
      '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"/></svg>'
  };

  function renderHeroPreview() {
    const swatchesMount = document.getElementById('hero-swatches');
    if (!swatchesMount) return;
    const product = KW.PRODUCT;
    const selected = KW.getVariant(heroColour, product);

    swatchesMount.innerHTML = product.variants
      .map(function (v) {
        const on = v.slug === selected.slug;
        return `<button type="button" class="swatch-btn${on ? ' is-selected' : ''}" role="radio" aria-checked="${on}" aria-label="Preview ${esc(v.name)}" title="${esc(v.name)}" data-hero-swatch="${v.slug}"><span class="swatch" style="background-color:${v.hex};"></span></button>`;
      })
      .join('');

    const nameEl = document.getElementById('hero-colour-name');
    const imgEl = document.getElementById('hero-preview-img');
    const capEl = document.getElementById('hero-preview-caption');
    const cardEl = document.getElementById('hero-preview-card');
    const discoverEl = document.getElementById('hero-discover-cta');
    const url = KW.productUrl(product, selected.slug);

    if (nameEl) nameEl.textContent = selected.name + ' · ' + selected.finishLabel;
    if (imgEl) {
      imgEl.src = selected.thumb;
      imgEl.alt = product.name + ' in ' + selected.name;
    }
    if (capEl) capEl.textContent = selected.name + ' · View →';
    if (cardEl) cardEl.setAttribute('href', url);
    if (discoverEl) discoverEl.setAttribute('href', url);
  }

  function bindHeroPreview() {
    const swatchesMount = document.getElementById('hero-swatches');
    if (!swatchesMount) return;
    swatchesMount.addEventListener('click', function (e) {
      const btn = e.target.closest('[data-hero-swatch]');
      if (!btn) return;
      heroColour = btn.getAttribute('data-hero-swatch');
      renderHeroPreview();
    });
  }

  function renderFeaturedCollections() {
    const mount = document.getElementById('featured-collections-grid');
    if (!mount || !Array.isArray(KW.COLLECTIONS)) return;
    mount.innerHTML = KW.COLLECTIONS.map(function (c) {
      const count = Array.isArray(c.productHandles) && c.productHandles.length > 1
        ? c.productHandles.length + ' models'
        : c.variantSlugs.length + ' editions';
      return `
        <a href="${esc(c.href)}" class="featured-collection-card">
          <img src="${esc(c.thumb)}" alt="${esc(c.title)}" class="featured-collection-card__img" width="96" height="96" loading="lazy">
          <div>
            <span class="featured-collection-card__eyebrow">${esc(c.eyebrow)}</span>
            <h3 class="featured-collection-card__title">${esc(c.title)}</h3>
            <p class="featured-collection-card__sub">${esc(count)}</p>
          </div>
          <span class="featured-collection-card__arrow" aria-hidden="true">→</span>
        </a>`;
    }).join('');
  }

  function renderBestSellers() {
    const grid = document.getElementById('bestsellers-grid');
    if (!grid) return;

    if (activeModel === 'all') {
      grid.innerHTML = KW.PRODUCTS.map(function (p, idx) {
        const defaultSlug = p.variants[idx % p.variants.length].slug;
        return KW.UI.productCard(p, { colorSlug: defaultSlug, swatches: true });
      }).join('');
    } else {
      const product = KW.getProduct(activeModel);
      grid.innerHTML = product.variants
        .map(function (v) {
          return KW.UI.productCard(product, { colorSlug: v.slug, swatches: false });
        })
        .join('');
    }
    KW.UI.bindProductCards(grid);
  }

  function bindModelTabs() {
    const tabs = document.getElementById('home-model-tabs');
    if (!tabs) return;
    tabs.addEventListener('click', function (e) {
      const btn = e.target.closest('[data-model-tab]');
      if (!btn) return;
      activeModel = btn.getAttribute('data-model-tab');
      tabs.querySelectorAll('[data-model-tab]').forEach(function (b) {
        b.setAttribute('aria-pressed', String(b === btn));
      });
      renderBestSellers();
    });
  }

  function renderTrustBenefits() {
    const mount = document.getElementById('trust-benefits-grid');
    if (!mount || !Array.isArray(KW.TRUST_BENEFITS)) return;
    mount.innerHTML = KW.TRUST_BENEFITS.map(function (b) {
      return `
        <article class="trust-card">
          <div class="trust-card__icon">${TRUST_ICONS[b.id] || ''}</div>
          <h3>${esc(b.title)}</h3>
          <p>${esc(b.description)}</p>
        </article>`;
    }).join('');
  }

  function renderFaqPreview() {
    const mount = document.getElementById('faq-preview-list');
    if (!mount) return;
    const order = ['what-is', 'features', 'charge', 'colours', 'contact'];
    const items = order
      .map(function (id) {
        return KW.FAQS.find(function (f) {
          return f.id === id;
        });
      })
      .filter(Boolean);
    KW.UI.renderAccordion(mount, items, { openFirst: true });
  }

  function applyHomepageCms() {
    if (!KW.HOMEPAGE) return;
    const banners = KW.HOMEPAGE.banners || [];
    if (banners.length) {
      const b = banners[0];
      const titleEl = document.getElementById('hero-title');
      const leadEl = document.querySelector('.hero-editorial__lead');
      const ctaEl = document.getElementById('hero-shop-cta');
      const heroImg = document.querySelector('.hero-cutout__img');
      if (titleEl && b.title) titleEl.textContent = b.title;
      if (leadEl && b.subtitle) leadEl.textContent = b.subtitle;
      if (ctaEl && b.button_text) ctaEl.textContent = b.button_text;
      if (ctaEl && b.button_url) ctaEl.setAttribute('href', b.button_url);
      if (heroImg && b.desktop_image_url) {
        const isMobile = global.innerWidth < 768 && b.mobile_image_url;
        heroImg.src = isMobile ? b.mobile_image_url : b.desktop_image_url;
        heroImg.removeAttribute('srcset');
      }
    }

    const sections = KW.HOMEPAGE.sections || [];
    const prodSec = sections.find(function (s) { return s.section_type === 'featured_product'; });
    if (prodSec) {
      const h = document.getElementById('bestsellers-heading');
      if (h && prodSec.title) h.textContent = prodSec.title;
    }
  }

  document.addEventListener('DOMContentLoaded', function () {
    renderHeroPreview();
    bindHeroPreview();
    renderFeaturedCollections();
    renderBestSellers();
    bindModelTabs();
    renderTrustBenefits();
    renderFaqPreview();
    applyHomepageCms();
  });

  global.addEventListener('keywear:catalog-hydrated', function () {
    renderHeroPreview();
    renderFeaturedCollections();
    renderBestSellers();
    applyHomepageCms();
  });
})(window);
