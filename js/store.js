/**
 * KEY WEAR — Persistent Bag, Wishlist & Customer Review Store (localStorage)
 * Cart and wishlist entries are keyed by productId + colour so future products
 * and accessories scale seamlessly.
 */
(function (global) {
  'use strict';

  const KW = (global.KEYWEAR = global.KEYWEAR || {});
  const CART_KEY = 'keywear_cart_v1';
  const WISHLIST_KEY = 'keywear_wishlist_v1';
  const REVIEWS_KEY = 'keywear_reviews_v1';
  const RECENT_VIEWS_KEY = 'keywear_recent_views_v1';
  const RECENT_SEARCHES_KEY = 'keywear_recent_searches_v1';
  const listeners = new Set();

  function read(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
      return fallback;
    }
  }

  function write(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (e) {
      /* storage unavailable */
    }
  }

  function notify() {
    const snapshot = KW.Store.getCart();
    listeners.forEach(function (fn) {
      try {
        fn(snapshot);
      } catch (e) {
        /* isolate subscriber errors */
      }
    });
  }

  function lineKey(productId, colorSlug, editionId, features) {
    const featKey = Array.isArray(features) && features.length ? features.slice().sort().join(',') : '';
    return productId + ':' + colorSlug + (editionId ? ':' + editionId : '') + (featKey ? ':' + featKey : '');
  }

  function rawCart() {
    const items = read(CART_KEY, []);
    if (!Array.isArray(items)) return [];
    return items.map(function (i) {
      return {
        productId: i.productId || KW.PRODUCTS[0].id,
        colorSlug: i.colorSlug,
        editionId: i.editionId || null,
        features: Array.isArray(i.features) ? i.features : [],
        quantity: i.quantity
      };
    });
  }

  function rawWishlist() {
    const items = read(WISHLIST_KEY, []);
    return Array.isArray(items) ? items : [];
  }

  KW.Store = {
    subscribe: function (fn) {
      listeners.add(fn);
      return function () {
        listeners.delete(fn);
      };
    },

    /* ---------------- Shopping Bag ---------------- */
    getCart: function () {
      return rawCart()
        .map(function (entry) {
          const product = KW.PRODUCTS.find(function (p) {
            return p.id === entry.productId;
          });
          if (!product) return null;
          const variant = product.variants.find(function (v) {
            return v.slug === entry.colorSlug;
          });
          if (!variant) return null;
          const qty = Math.max(1, Math.min(99, parseInt(entry.quantity, 10) || 1));
          const edition = KW.getEdition ? KW.getEdition(entry.editionId) : null;
          const features = Array.isArray(entry.features) ? entry.features : [];
          return {
            key: lineKey(product.id, variant.slug, edition ? edition.id : null, features),
            product: product,
            variant: variant,
            edition: edition,
            editionId: edition ? edition.id : null,
            features: features,
            colorSlug: variant.slug,
            quantity: qty,
            unitPrice: variant.price,
            lineTotal: variant.price * qty
          };
        })
        .filter(Boolean);
    },

    getItemCount: function () {
      return this.getCart().reduce(function (s, i) {
        return s + i.quantity;
      }, 0);
    },

    getSubtotal: function () {
      return this.getCart().reduce(function (s, i) {
        return s + i.lineTotal;
      }, 0);
    },

    addItem: function (productId, colorSlug, quantity, editionId, features) {
      const product = KW.getProduct(productId);
      const variant = KW.getVariant(colorSlug, product);
      if (!KW.isPurchasable(variant)) return null;
      const edition = KW.getEdition ? KW.getEdition(editionId) : null;
      const edId = edition ? edition.id : null;
      const featList = Array.isArray(features) ? features.slice().sort() : [];
      const targetKey = lineKey(product.id, variant.slug, edId, featList);
      const qty = Math.max(1, parseInt(quantity, 10) || 1);
      const raw = rawCart();
      const existing = raw.find(function (i) {
        return lineKey(i.productId, i.colorSlug, i.editionId, i.features) === targetKey;
      });
      if (existing) {
        existing.quantity = Math.min(99, (parseInt(existing.quantity, 10) || 1) + qty);
      } else {
        raw.push({ productId: product.id, colorSlug: variant.slug, editionId: edId, features: featList, quantity: Math.min(99, qty) });
      }
      write(CART_KEY, raw);
      notify();
      return variant;
    },

    updateQuantity: function (key, nextQty) {
      const qty = parseInt(nextQty, 10);
      let raw = rawCart();
      if (isNaN(qty) || qty <= 0) {
        raw = raw.filter(function (i) {
          return lineKey(i.productId, i.colorSlug, i.editionId, i.features) !== key;
        });
      } else {
        raw.forEach(function (i) {
          if (lineKey(i.productId, i.colorSlug, i.editionId, i.features) === key) i.quantity = Math.min(99, qty);
        });
      }
      write(CART_KEY, raw);
      notify();
    },

    removeItem: function (key) {
      write(
        CART_KEY,
        rawCart().filter(function (i) {
          return lineKey(i.productId, i.colorSlug, i.editionId, i.features) !== key;
        })
      );
      notify();
    },

    clearCart: function () {
      write(CART_KEY, []);
      notify();
    },

    /* ---------------- Wishlist ---------------- */
    getWishlist: function () {
      return rawWishlist()
        .map(function (key) {
          const parts = String(key).split(':');
          const product = KW.PRODUCTS.find(function (p) {
            return p.id === parts[0];
          });
          if (!product) return null;
          const variant = product.variants.find(function (v) {
            return v.slug === parts[1];
          });
          if (!variant) return null;
          return { key: key, product: product, variant: variant };
        })
        .filter(Boolean);
    },

    isWishlisted: function (productId, colorSlug) {
      const product = KW.getProduct(productId);
      const variant = KW.getVariant(colorSlug, product);
      return rawWishlist().indexOf(lineKey(product.id, variant.slug)) > -1;
    },

    toggleWishlist: function (productId, colorSlug) {
      const product = KW.getProduct(productId);
      const variant = KW.getVariant(colorSlug, product);
      const key = lineKey(product.id, variant.slug);
      const list = rawWishlist();
      const idx = list.indexOf(key);
      let added = false;
      if (idx > -1) {
        list.splice(idx, 1);
      } else {
        list.unshift(key);
        added = true;
      }
      write(WISHLIST_KEY, list);
      notify();
      return { added: added, variant: variant, product: product };
    },

    getWishlistCount: function () {
      return this.getWishlist().length;
    },

    clearWishlist: function () {
      write(WISHLIST_KEY, []);
      notify();
    },

    /* ---------------- Recently Viewed Products ---------------- */
    addRecentView: function (productId, colorSlug) {
      const product = KW.getProduct(productId);
      const variant = KW.getVariant(colorSlug, product);
      const key = lineKey(product.id, variant.slug);
      let list = read(RECENT_VIEWS_KEY, []);
      if (!Array.isArray(list)) list = [];
      list = list.filter(function (k) {
        return k !== key;
      });
      list.unshift(key);
      write(RECENT_VIEWS_KEY, list.slice(0, 8));
    },

    getRecentViews: function (limit) {
      const list = read(RECENT_VIEWS_KEY, []);
      if (!Array.isArray(list)) return [];
      const mapped = list
        .map(function (key) {
          const parts = String(key).split(':');
          const product = KW.PRODUCTS.find(function (p) {
            return p.id === parts[0];
          });
          if (!product) return null;
          const variant = product.variants.find(function (v) {
            return v.slug === parts[1];
          });
          if (!variant) return null;
          return { key: key, product: product, variant: variant };
        })
        .filter(Boolean);
      return typeof limit === 'number' ? mapped.slice(0, limit) : mapped;
    },

    /* ---------------- Recent Searches ---------------- */
    getRecentSearches: function () {
      const list = read(RECENT_SEARCHES_KEY, []);
      return Array.isArray(list) ? list : [];
    },

    addRecentSearch: function (query) {
      const clean = String(query || '').trim();
      if (clean.length < 2) return;
      let list = this.getRecentSearches().filter(function (item) {
        return item.toLowerCase() !== clean.toLowerCase();
      });
      list.unshift(clean);
      write(RECENT_SEARCHES_KEY, list.slice(0, 6));
    },

    clearRecentSearches: function () {
      write(RECENT_SEARCHES_KEY, []);
    },

    /* ---------------- Customer Reviews (Never Pre-Populated) ---------------- */
    getReviews: function (productId) {
      const all = read(REVIEWS_KEY, []);
      if (!Array.isArray(all)) return [];
      return all.filter(function (r) {
        return !productId || !r.productId || r.productId === productId;
      });
    },

    getReviewSummary: function (productId) {
      const list = this.getReviews(productId);
      if (!list.length) return { count: 0, average: 0 };
      const total = list.reduce(function (sum, r) {
        return sum + (Number(r.rating) || 0);
      }, 0);
      return {
        count: list.length,
        average: total / list.length
      };
    },

    addReview: function (review) {
      const all = read(REVIEWS_KEY, []);
      const list = Array.isArray(all) ? all : [];
      list.unshift({
        id: 'rev_' + Date.now().toString(36),
        productId: review.productId,
        rating: Math.max(1, Math.min(5, parseInt(review.rating, 10) || 5)),
        author: String(review.author || '').trim(),
        colorSlug: review.colorSlug,
        title: String(review.title || '').trim(),
        body: String(review.body || '').trim(),
        photoDataUrl: review.photoDataUrl || null,
        createdAt: new Date().toISOString()
      });
      write(REVIEWS_KEY, list);
    }
  };

  global.addEventListener('storage', function (e) {
    if (e.key === CART_KEY || e.key === WISHLIST_KEY) notify();
  });
})(window);
