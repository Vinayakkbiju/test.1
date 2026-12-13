/**
 * KEY WEAR — Collections Page Controller
 * Renders curated collections (Best Sellers, New Arrivals, Popular Colours)
 * across the 4 KEY WEAR Keychain models and 8 colour finishes.
 */
(function (global) {
  'use strict';

  const KW = (global.KEYWEAR = global.KEYWEAR || {});
  const esc = KW.escape;

  function renderCollections() {
    const mount = document.getElementById('collections-mount');
    if (!mount || !Array.isArray(KW.COLLECTIONS)) return;

    mount.innerHTML = KW.COLLECTIONS.map(function (c) {
      const handles = Array.isArray(c.productHandles) ? c.productHandles : ['keychain'];
      const products = handles
        .map(function (h) { return KW.PRODUCTS.find(function (p) { return p.handle === h; }); })
        .filter(Boolean);

      if (!products.length) return '';

      let cardsHtml = '';
      if (products.length > 1) {
        cardsHtml = products
          .map(function (p, idx) {
            const slug = (c.variantSlugs && c.variantSlugs[idx]) || p.variants[0].slug;
            return KW.UI.productCard(p, { colorSlug: slug, swatches: true });
          })
          .join('');
      } else {
        const p = products[0];
        const slugs = Array.isArray(c.variantSlugs) && c.variantSlugs.length ? c.variantSlugs : p.variants.map(function (v) { return v.slug; });
        cardsHtml = slugs
          .map(function (slug) { return KW.UI.productCard(p, { colorSlug: slug, swatches: false }); })
          .join('');
      }

      return `
        <section class="collection-band" id="${esc(c.id)}" aria-labelledby="heading-${esc(c.id)}">
          <div class="section-head section-head__row" style="margin-bottom:24px;">
            <div>
              <span class="eyebrow">${esc(c.eyebrow)}</span>
              <h2 id="heading-${esc(c.id)}" class="display-section" style="margin-top:6px;">${esc(c.title)}</h2>
              <p class="muted" style="margin-top:6px;max-width:56ch;">${esc(c.description)}</p>
            </div>
            <a href="${esc(c.shopHref)}" class="btn btn--secondary btn--sm">Filter in Shop →</a>
          </div>
          <div class="shop-grid" style="padding-top:0;">${cardsHtml}</div>
        </section>`;
    }).join('');

    KW.UI.bindProductCards(mount);
  }

  document.addEventListener('DOMContentLoaded', renderCollections);
})(window);
