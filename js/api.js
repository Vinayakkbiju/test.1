/**
 * KEY WEAR — Storefront Live API Client & Catalog Hydration
 * Connects the existing HTML/CSS/Vanilla JS storefront to the Cloudflare Worker backend.
 * Gracefully falls back to js/catalog.js defaults if opened offline (e.g. file://).
 */
(function (global) {
  'use strict';

  const KW = (global.KEYWEAR = global.KEYWEAR || {});
  const API_BASE = '';

  function normalizeImg(url, fallback) {
    if (!url) return fallback || 'assets/images/color-orange.jpg';
    return url;
  }

  async function fetchJson(path, options) {
    const res = await fetch(API_BASE + path, options || {});
    const data = await res.json();
    if (!res.ok) {
      const msg = (data && data.error && data.error.message) || 'API request failed';
      const err = new Error(msg);
      err.status = res.status;
      throw err;
    }
    return data;
  }

  function mapApiProductToCatalog(apiProd, existingCatalogMap) {
    const existing = existingCatalogMap[apiProd.id] || existingCatalogMap[apiProd.slug] || null;
    const basePrice = apiProd.sale_price !== null && apiProd.sale_price !== undefined ? apiProd.sale_price : apiProd.price;

    const variants = (apiProd.variants || []).map(function (v, idx) {
      const existingVar = existing && existing.variants
        ? existing.variants.find(function (ev) { return ev.slug === v.colour_slug; })
        : null;
      const varImg = (apiProd.images || []).find(function (im) { return im.variant_id === v.id; });
      const defaultImg = 'assets/images/color-' + v.colour_slug + '.jpg';
      const defaultThumb = 'assets/images/sm/color-' + v.colour_slug + '.jpg';
      const availability =
        v.status === 'coming_soon' ? 'coming_soon' :
        (v.status === 'out_of_stock' || v.stock_quantity <= 0) ? 'sold_out' :
        'in_stock';

      return {
        id: v.id,
        slug: v.colour_slug,
        sku: v.sku,
        name: v.colour_name,
        finishLabel: v.finish_label || v.colour_name,
        hex: v.colour_hex,
        shellHex: v.colour_hex,
        image: normalizeImg(varImg && varImg.image_url, (existingVar && existingVar.image) || defaultImg),
        thumb: normalizeImg(varImg && (varImg.thumb_url || varImg.image_url), (existingVar && existingVar.thumb) || defaultThumb),
        price: v.price_override !== null && v.price_override !== undefined ? v.price_override : basePrice,
        regularPrice: apiProd.price,
        stockQuantity: v.stock_quantity,
        availability: availability,
        featuredRank: v.display_order || idx + 1,
        releaseOrder: v.display_order || idx + 1,
        description: v.description || (existingVar && existingVar.description) || ''
      };
    });

    return {
      id: apiProd.id,
      handle: apiProd.slug,
      name: apiProd.name,
      shortName: (existing && existing.shortName) || apiProd.name.replace(/^KEY WEAR\s+/i, ''),
      type: (existing && existing.type) || apiProd.tier_label || 'Keychain',
      tierLabel: apiProd.tier_label || (existing && existing.tierLabel) || '',
      hasAI: !!apiProd.has_ai,
      isPro: !!apiProd.is_pro,
      searchKeywords: (existing && existing.searchKeywords) || (apiProd.name + ' ' + apiProd.short_description + ' ' + apiProd.description).toLowerCase(),
      description: apiProd.description || apiProd.short_description || '',
      featuredRank: apiProd.featured_rank || 99,
      releaseOrder: apiProd.release_order || 99,
      averageRating: apiProd.average_rating || 0,
      reviewCount: apiProd.review_count || 0,
      variants: variants,
      gallery: (existing && existing.gallery) || (apiProd.images || []).map(function (im) {
        return { src: im.image_url, thumb: im.thumb_url || im.image_url, alt: im.alt_text, caption: im.caption };
      }),
      specGroups: (apiProd.spec_groups && apiProd.spec_groups.length) ? apiProd.spec_groups : ((existing && existing.specGroups) || []),
      specs: (existing && existing.specs) || [],
      box: (apiProd.box && apiProd.box.length) ? apiProd.box : ((existing && existing.box) || []),
      boxUnconfirmedNote: existing && existing.boxUnconfirmedNote
    };
  }

  KW.API = {
    hydrated: false,
    getProducts: function (params) {
      const qs = params ? '?' + new URLSearchParams(params).toString() : '';
      return fetchJson('/api/products' + qs);
    },
    getProduct: function (slugOrId) {
      return fetchJson('/api/products/' + encodeURIComponent(slugOrId));
    },
    getReviews: function (productId) {
      return fetchJson('/api/products/' + encodeURIComponent(productId) + '/reviews');
    },
    submitReview: function (payload) {
      return fetchJson('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
    },
    getHomepage: function () {
      return fetchJson('/api/homepage');
    },
    getBanners: function () {
      return fetchJson('/api/banners');
    },
    getCollections: function () {
      return fetchJson('/api/collections');
    },
    getPage: function (slug) {
      return fetchJson('/api/pages/' + encodeURIComponent(slug));
    },
    getPublicSettings: function () {
      return fetchJson('/api/settings/public');
    },
    validateCoupon: function (code, items, email) {
      return fetchJson('/api/coupons/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: code, items: items, email: email })
      });
    },
    createOrder: function (orderDraft) {
      return fetchJson('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(orderDraft)
      });
    },
    toggleWishlist: function (productId, colorSlug, active) {
      let sessionToken = '';
      try {
        sessionToken = localStorage.getItem('keywear_wl_sid') || '';
        if (!sessionToken) {
          sessionToken = 'wl-' + Math.random().toString(36).slice(2) + Date.now().toString(36);
          localStorage.setItem('keywear_wl_sid', sessionToken);
        }
      } catch {}
      return fetchJson('/api/wishlists/toggle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionToken: sessionToken, productId: productId, colorSlug: colorSlug, active: !!active })
      }).catch(function () {});
    }
  };

  async function hydrateStorefront() {
    if (global.location.protocol === 'file:') return false;

    const existingMap = {};
    (KW.PRODUCTS || []).forEach(function (p) {
      existingMap[p.id] = p;
      existingMap[p.handle] = p;
    });

    try {
      const [prodRes, homeRes, colRes, setRes] = await Promise.all([
        KW.API.getProducts({ limit: 50 }).catch(function () { return null; }),
        KW.API.getHomepage().catch(function () { return null; }),
        KW.API.getCollections().catch(function () { return null; }),
        KW.API.getPublicSettings().catch(function () { return null; })
      ]);

      if (prodRes && Array.isArray(prodRes.items) && prodRes.items.length) {
        KW.PRODUCTS = prodRes.items.map(function (p) {
          return mapApiProductToCatalog(p, existingMap);
        });
        KW.PRODUCT = KW.PRODUCTS[0];
        KW.VARIANTS = KW.PRODUCT ? KW.PRODUCT.variants : [];
      }

      if (colRes && Array.isArray(colRes.items) && colRes.items.length) {
        KW.COLLECTIONS = colRes.items.map(function (c) {
          return {
            id: c.id,
            title: c.title,
            eyebrow: c.eyebrow,
            description: c.description,
            href: 'collections.html#' + c.slug,
            shopHref: c.shop_href || 'shop.html',
            image: c.image_url || 'assets/images/lifestyle-backpack.jpg',
            thumb: c.thumb_url || c.image_url || 'assets/images/sm/lifestyle-backpack.jpg',
            productHandles: c.productHandles || [],
            variantSlugs: ['orange', 'burgundy', 'black', 'white']
          };
        });
      }

      if (homeRes) {
        KW.HOMEPAGE = homeRes;
      }

      if (setRes && setRes.ok) {
        if (setRes.store) {
          KW.CONFIG.brandName = setRes.store.storeName || KW.CONFIG.brandName;
          KW.CONFIG.currency = setRes.store.currency || KW.CONFIG.currency;
          KW.CONFIG.currencySymbol = setRes.store.currencySymbol || KW.CONFIG.currencySymbol;
          KW.CONFIG.announcement.enabled = setRes.store.announcementEnabled !== false;
          KW.CONFIG.announcement.text = setRes.store.announcementText || KW.CONFIG.announcement.text;
          KW.CONFIG.contact.email = setRes.store.contactEmail || '';
          KW.CONFIG.contact.phone = setRes.store.supportPhone || '';
        }
        if (setRes.shipping && Array.isArray(setRes.shipping.methods) && setRes.shipping.methods.length) {
          KW.CONFIG.shippingMethods = setRes.shipping.methods.filter(function (m) { return m.enabled !== false; }).map(function (m) {
            return {
              id: m.id,
              label: m.label,
              eta: m.eta || '',
              price: Number(m.price || 0),
              priceDisplay: Number(m.price || 0) === 0 ? 'Complimentary' : (KW.CONFIG.currencySymbol || '₹') + m.price
            };
          });
        }
        if (setRes.payment && KW.INTEGRATIONS) {
          KW.INTEGRATIONS.paymentGateway.configured = !!setRes.payment.configured;
          KW.INTEGRATIONS.paymentGateway.providerName = setRes.payment.provider || null;
        }
        KW.TURNSTILE_SITE_KEY = setRes.turnstileSiteKey || '';
      }

      KW.API.hydrated = true;
      global.dispatchEvent(new CustomEvent('keywear:catalog-hydrated'));
      return true;
    } catch {
      return false;
    }
  }

  KW.ready = hydrateStorefront();
})(window);
