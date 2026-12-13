/**
 * KEY WEAR — Product Detail Page Controller
 * Multi-angle zoom/swipe gallery, synced 8-colour variant selection,
 * wishlist button, orbital 8-feature interactive device explorer,
 * expandable specifications, confirmed box contents, customer reviews,
 * product FAQs, and related colour editions.
 */
(function (global) {
  'use strict';

  const KW = (global.KEYWEAR = global.KEYWEAR || {});
  const esc = KW.escape;
  const $ = function (id) { return document.getElementById(id); };

  const params = new URLSearchParams(global.location.search);
  let product = KW.getProduct(params.get('product'));
  let variant = KW.getVariant(params.get('color'), product);
  const urlEdition = KW.getEdition && KW.getEdition(params.get('edition'));
  let customEnabled = !!urlEdition;
  let activeEdition = urlEdition ? urlEdition.id : KW.EDITIONS[0].id;
  let pickedFeatures = (KW.getEdition(activeEdition) && KW.getEdition(activeEdition).defaultFeatures.slice()) || [];
  let slides = [];
  let slideIdx = 0;
  let qty = 1;
  let rating = 5;
  let engine = null;

  const initialFeature = params.get('feature');
  let activeFeature = KW.FEATURES.some(function (f) { return f.id === initialFeature; })
    ? initialFeature
    : KW.FEATURES[0].id;

  /* ---------------- Gallery ---------------- */
  function buildSlides() {
    slides = [
      {
        src: variant.image,
        thumb: variant.thumb,
        alt: product.name + ' in ' + variant.name + ', front view',
        caption: variant.name + ' · ' + variant.finishLabel + ' — Front View'
      }
    ].concat(product.gallery);
  }

  function renderGallery() {
    const s = slides[slideIdx];
    const img = $('pdp-main-img');
    const stage = $('pdp-stage');
    stage.classList.remove('is-zoomed');
    img.style.transformOrigin = 'center';
    img.style.opacity = '0.35';
    img.onload = function () { img.style.opacity = '1'; };
    img.src = s.src;
    img.alt = s.alt;
    if (img.complete) img.style.opacity = '1';
    $('pdp-caption').textContent = s.caption;
    $('pdp-count').textContent = (slideIdx + 1) + ' / ' + slides.length;
    $('pdp-zoom-hint').textContent = 'Click to zoom';
    $('pdp-thumbs').innerHTML = slides
      .map(function (sl, i) {
        return (
          '<button type="button" class="pdp-thumb' +
          (i === slideIdx ? ' is-active' : '') +
          '" data-idx="' +
          i +
          '" aria-label="Show image ' +
          (i + 1) +
          ': ' +
          esc(sl.caption) +
          '" aria-current="' +
          (i === slideIdx) +
          '"><img src="' +
          sl.thumb +
          '" alt="" width="72" height="72" loading="lazy"></button>'
        );
      })
      .join('');
  }

  function go(delta) {
    slideIdx = (slideIdx + delta + slides.length) % slides.length;
    renderGallery();
  }

  function bindGallery() {
    const stage = $('pdp-stage');
    const img = $('pdp-main-img');
    $('gallery-prev').addEventListener('click', function (e) { e.stopPropagation(); go(-1); });
    $('gallery-next').addEventListener('click', function (e) { e.stopPropagation(); go(1); });
    $('pdp-thumbs').addEventListener('click', function (e) {
      const b = e.target.closest('[data-idx]');
      if (b) {
        slideIdx = parseInt(b.getAttribute('data-idx'), 10);
        renderGallery();
      }
    });
    stage.addEventListener('click', function (e) {
      if (e.target.closest('button')) return;
      const z = stage.classList.toggle('is-zoomed');
      $('pdp-zoom-hint').textContent = z ? 'Click to reset' : 'Click to zoom';
    });
    stage.addEventListener('mousemove', function (e) {
      if (!stage.classList.contains('is-zoomed')) return;
      const r = stage.getBoundingClientRect();
      img.style.transformOrigin =
        (((e.clientX - r.left) / r.width) * 100).toFixed(1) +
        '% ' +
        (((e.clientY - r.top) / r.height) * 100).toFixed(1) +
        '%';
    });
    stage.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); }
      if (e.key === 'ArrowRight') { e.preventDefault(); go(1); }
      if (e.key === 'Enter') { stage.click(); }
    });
    let startX = 0;
    stage.addEventListener('touchstart', function (e) {
      if (e.touches.length === 1) startX = e.touches[0].clientX;
    }, { passive: true });
    stage.addEventListener('touchend', function (e) {
      if (!e.changedTouches.length) return;
      const dx = e.changedTouches[0].clientX - startX;
      if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
    }, { passive: true });
  }

  /* ---------------- Variant & Wishlist Selection ---------------- */
  function renderModelControls() {
    const mount = $('pdp-models');
    if (!mount) return;
    mount.innerHTML = KW.PRODUCTS.map(function (p) {
      const on = p.id === product.id;
      return (
        '<button type="button" class="filter-pill" role="radio" aria-checked="' +
        on +
        '" aria-pressed="' +
        on +
        '" data-model="' +
        p.handle +
        '">' +
        esc(p.shortName) +
        '</button>'
      );
    }).join('');
  }

  function renderColourControls() {
    $('pdp-colours').innerHTML = product.variants
      .map(function (v) {
        const on = v.slug === variant.slug;
        return (
          '<button type="button" class="swatch-btn' +
          (on ? ' is-selected' : '') +
          '" role="radio" aria-checked="' +
          on +
          '" aria-label="' +
          esc(v.name) +
          '" title="' +
          esc(v.name + ' · ' + v.finishLabel) +
          '" data-colour="' +
          v.slug +
          '"><span class="swatch" style="background-color:' +
          v.hex +
          ';"></span></button>'
        );
      })
      .join('');
  }

  function syncPdpWishlist() {
    const btn = $('pdp-wishlist');
    if (!btn) return;
    const wished = KW.Store.isWishlisted(product.id, variant.slug);
    btn.classList.toggle('is-wishlisted', wished);
    btn.setAttribute('aria-pressed', String(wished));
    btn.setAttribute('aria-label', wished ? 'Remove ' + variant.name + ' from wishlist' : 'Save ' + variant.name + ' to wishlist');
  }

  function applyVariant(syncUrl) {
    const av = KW.availability(variant);
    document.title = product.name + ' — ' + variant.name + ' | KEY WEAR';
    $('bc-name').textContent = product.name;
    $('pdp-title').textContent = product.name;
    $('pdp-desc').textContent = product.description;
    $('pdp-variant-desc').textContent = variant.description;
    $('pdp-sku').textContent = 'SKU ' + variant.sku;
    $('pdp-price').textContent = KW.formatPrice(variant.price);
    if ($('pdp-model-label')) $('pdp-model-label').textContent = product.tierLabel || product.type;
    $('pdp-colour-label').textContent = variant.name + ' · ' + variant.finishLabel;
    const badge = $('pdp-availability');
    badge.textContent = av.label;
    badge.className = 'badge ' + av.badge;

    ['add-to-cart', 'buy-now', 'sticky-add'].forEach(function (id) {
      const b = $(id);
      if (b) b.disabled = !av.purchasable;
    });
    $('add-to-cart').textContent = av.purchasable ? 'Add to Cart' : av.label;
    $('sticky-colour').textContent = variant.name;
    $('sticky-price').textContent = KW.formatPrice(variant.price);

    if ($('rev-colour')) $('rev-colour').value = variant.slug;

    if (syncUrl) {
      try {
        const url = new URL(global.location.href);
        url.searchParams.set('product', product.handle);
        url.searchParams.set('color', variant.slug);
        global.history.replaceState({}, '', url.toString());
      } catch (e) {
        /* ignore file:// restrictions */
      }
    }

    buildSlides();
    slideIdx = 0;
    renderGallery();
    renderModelControls();
    renderColourControls();
    renderEditionControls();
    syncPdpWishlist();
    renderExplorerStage();
    renderBox();
    if (KW.Store.addRecentView) {
      KW.Store.addRecentView(product.id, variant.slug);
    }
    renderRecentViews();
    syncTopRatingBadge();
  }

  function renderEditionControls() {
    const toggleEl = $('toggle-customisation');
    const rowEl = $('pdp-edition-row');
    const pillsMount = $('pdp-editions');
    const pdpFeatMount = $('pdp-features');
    const pdpFeatCount = $('pdp-feat-count');
    const labelEl = $('pdp-edition-label');
    const edObj = KW.getEdition ? KW.getEdition(activeEdition) : KW.EDITIONS[0];

    if (toggleEl) toggleEl.checked = customEnabled;
    if (rowEl) rowEl.hidden = !customEnabled;

    if (!customEnabled) return;

    if (labelEl) {
      labelEl.textContent = edObj ? edObj.name : 'Parent Edition';
    }
    if (pdpFeatCount) {
      pdpFeatCount.textContent = pickedFeatures.length + ' picked';
    }

    if (pillsMount && Array.isArray(KW.EDITIONS)) {
      pillsMount.innerHTML = KW.EDITIONS.map(function (ed) {
        const on = ed.id === activeEdition;
        return (
          '<button type="button" class="filter-pill" role="radio" aria-checked="' +
          on +
          '" aria-pressed="' +
          on +
          '" data-edition="' +
          esc(ed.id) +
          '">' +
          esc(ed.name) +
          '</button>'
        );
      }).join('');
    }

    const featureMarkup = KW.FEATURES.map(function (f) {
      const on = pickedFeatures.indexOf(f.id) > -1;
      return `
        <button type="button" class="feature-pick${on ? ' is-picked' : ''}" aria-pressed="${on}" data-pick-feature="${esc(f.id)}">
          <span class="feature-pick__check" aria-hidden="true">${on ? '✓' : '+'}</span>
          <span>${esc(f.title)}</span>
        </button>`;
    }).join('');

    if (pdpFeatMount) pdpFeatMount.innerHTML = featureMarkup;
  }

  function selectEdition(id) {
    const ed = KW.getEdition ? KW.getEdition(id) : null;
    if (!ed) return;
    activeEdition = ed.id;
    pickedFeatures = ed.defaultFeatures.slice();
    renderEditionControls();
  }

  function togglePickedFeature(featureId) {
    const idx = pickedFeatures.indexOf(featureId);
    if (idx > -1) pickedFeatures.splice(idx, 1);
    else pickedFeatures.push(featureId);
    renderEditionControls();
  }

  function selectModel(handle) {
    product = KW.getProduct(handle);
    variant = KW.getVariant(variant.slug, product);
    renderSpecs();
    renderReviews();
    applyVariant(true);
  }

  function selectColour(slug) {
    variant = KW.getVariant(slug, product);
    applyVariant(true);
  }

  function addToBag(goCheckout) {
    const edToSave = customEnabled ? activeEdition : null;
    const featsToSave = customEnabled ? pickedFeatures : [];
    const v = KW.Store.addItem(product.id, variant.slug, qty, edToSave, featsToSave);
    if (!v) return;
    if (goCheckout) {
      global.location.href = 'checkout.html';
      return;
    }
    const ed = customEnabled && KW.getEdition ? KW.getEdition(activeEdition) : null;
    KW.UI.showToast('Added ' + qty + ' × ' + v.name + (ed ? ' (' + ed.name + ')' : '') + ' to your bag');
    KW.UI.openCartDrawer();
  }

  function bindPurchase() {
    const onModel = function (e) {
      const b = e.target.closest('[data-model]');
      if (b) selectModel(b.getAttribute('data-model'));
    };
    const onColour = function (e) {
      const b = e.target.closest('[data-colour]');
      if (b) selectColour(b.getAttribute('data-colour'));
    };
    const toggleEl = $('toggle-customisation');
    if (toggleEl) {
      toggleEl.addEventListener('change', function () {
        customEnabled = toggleEl.checked;
        renderEditionControls();
      });
    }
    const onEdition = function (e) {
      const b = e.target.closest('[data-edition]');
      if (b) {
        selectEdition(b.getAttribute('data-edition'));
      }
    };
    if ($('pdp-editions')) $('pdp-editions').addEventListener('click', onEdition);
    const onPickFeat = function (e) {
      const f = e.target.closest('[data-pick-feature]');
      if (f) togglePickedFeature(f.getAttribute('data-pick-feature'));
    };
    if ($('pdp-features')) $('pdp-features').addEventListener('click', onPickFeat);
    if ($('pdp-models')) $('pdp-models').addEventListener('click', onModel);
    $('pdp-colours').addEventListener('click', onColour);
    $('qty-dec').addEventListener('click', function () {
      qty = Math.max(1, qty - 1);
      $('qty-val').textContent = qty;
    });
    $('qty-inc').addEventListener('click', function () {
      qty = Math.min(99, qty + 1);
      $('qty-val').textContent = qty;
    });
    $('add-to-cart').addEventListener('click', function () { addToBag(false); });
    $('buy-now').addEventListener('click', function () { addToBag(true); });
    $('sticky-add').addEventListener('click', function () { addToBag(false); });
    $('pdp-wishlist').addEventListener('click', function () {
      const res = KW.Store.toggleWishlist(product.id, variant.slug);
      syncPdpWishlist();
      KW.UI.showToast(res.added ? 'Saved ' + res.variant.name + ' to wishlist' : 'Removed ' + res.variant.name + ' from wishlist');
    });

    KW.Store.subscribe(syncPdpWishlist);

    const pillsMount = $('pdp-payment-pills');
    if (pillsMount && Array.isArray(KW.CONFIG.plannedPaymentMethods)) {
      pillsMount.innerHTML = KW.CONFIG.plannedPaymentMethods
        .map(function (m) { return '<span class="payment-pill">' + esc(m) + '</span>'; })
        .join('');
    }

    const pinForm = $('pincode-form');
    const pinInput = $('pdp-pincode');
    const pinStatus = $('pincode-status');
    if (pinForm && pinInput && pinStatus) {
      pinForm.addEventListener('submit', function (e) {
        e.preventDefault();
        const pin = pinInput.value.trim();
        if (!/^[1-9][0-9]{5}$/.test(pin)) {
          pinInput.classList.add('is-invalid');
          pinStatus.textContent = 'Please enter a valid 6-digit Indian PIN code (e.g. 560001).';
          pinInput.focus();
          return;
        }
        pinInput.classList.remove('is-invalid');
        pinStatus.textContent = 'Checking PIN code…';
        KW.INTEGRATIONS.pincodeServiceability.check(pin).then(function (res) {
          pinStatus.textContent = res.message;
        }).catch(function () {
          pinStatus.textContent = 'Unable to check serviceability right now.';
        });
      });
    }

    const sticky = $('sticky-atc');
    if ('IntersectionObserver' in global) {
      new IntersectionObserver(function (entries) {
        const e = entries[0];
        sticky.classList.toggle('is-visible', !e.isIntersecting && e.boundingClientRect.top < 0);
      }).observe($('pdp-buy'));
    }
  }

  /* ---------------- Section 3: Orbital Feature Explorer ---------------- */
  function pillMarkup(f, idx) {
    const on = f.id === activeFeature;
    const num = '0' + (idx + 1);
    return (
      '<button type="button" class="orbital-pill" data-feature="' +
      f.id +
      '" aria-pressed="' +
      on +
      '"><span>' +
      esc(f.title) +
      '</span><span class="orbital-pill__num">' +
      num +
      '</span></button>'
    );
  }

  function renderExplorerPills() {
    const left = KW.FEATURES.slice(0, 4);
    const right = KW.FEATURES.slice(4, 8);
    $('explorer-pills-left').innerHTML = left.map(function (f, i) { return pillMarkup(f, i); }).join('');
    $('explorer-pills-right').innerHTML = right.map(function (f, i) { return pillMarkup(f, i + 4); }).join('');
  }

  function renderExplorerStage() {
    const idx = KW.FEATURES.findIndex(function (x) { return x.id === activeFeature; });
    const f = KW.FEATURES[idx >= 0 ? idx : 0];
    const displayNum = '0' + ((idx >= 0 ? idx : 0) + 1) + ' / 0' + KW.FEATURES.length;

    $('explorer-detail-title').textContent = f.title;
    $('explorer-detail-num').textContent = displayNum;
    $('explorer-detail-desc').textContent = f.description;

    const img = $('explorer-img');
    const isVariant = f.photo === 'variant';
    const src = isVariant ? variant.image : 'assets/images/' + f.photo + '.jpg';
    img.classList.toggle('is-contain', false);
    if (img.getAttribute('src') !== src) {
      img.style.opacity = '0.3';
      img.onload = function () { img.style.opacity = '1'; };
      img.src = src;
    }
    img.alt = isVariant ? product.name + ' in ' + variant.name + ' — ' + f.alt : f.alt;
    if (engine) engine.setMode(f.mode);
  }

  function initExplorer() {
    renderExplorerPills();
    const canvas = $('explorer-canvas');
    engine = KW.createOLEDEngine(canvas, { mode: KW.FEATURES[0].mode, interactive: false });
    if (engine && 'IntersectionObserver' in global) {
      new IntersectionObserver(function (entries) {
        engine.setPaused(!entries[0].isIntersecting);
      }).observe(canvas);
    }
    $('orbital-explorer').addEventListener('click', function (e) {
      const b = e.target.closest('[data-feature]');
      if (!b) return;
      activeFeature = b.getAttribute('data-feature');
      renderExplorerPills();
      renderExplorerStage();
    });
    $('explorer-press').addEventListener('click', function () {
      if (engine) engine.pressAction();
    });
    renderExplorerStage();
  }

  /* ---------------- Section 5: Expandable Specifications ---------------- */
  function renderSpecs() {
    const mount = $('spec-groups');
    if (!mount) return;
    mount.innerHTML = product.specGroups
      .map(function (group, idx) {
        const open = group.open !== false;
        const panelId = 'spec-panel-' + idx;
        const btnId = 'spec-btn-' + idx;
        const rows = group.rows
          .map(function (s) {
            const val = s.value ? esc(s.value) : '<span class="tbc">To be confirmed · Editable</span>';
            return '<div class="spec-row"><dt>' + esc(s.label) + '</dt><dd>' + val + '</dd></div>';
          })
          .join('');

        return (
          '<div class="accordion__item' +
          (open ? ' is-open' : '') +
          '">' +
          '<h3 class="accordion__heading"><button type="button" class="accordion__trigger" aria-expanded="' +
          open +
          '" aria-controls="' +
          panelId +
          '" id="' +
          btnId +
          '"><span>' +
          esc(group.title) +
          '</span><span class="accordion__icon" aria-hidden="true">+</span></button></h3>' +
          '<div class="accordion__panel" id="' +
          panelId +
          '" role="region" aria-labelledby="' +
          btnId +
          '"><div class="accordion__content"><div class="accordion__inner" style="padding-top:0;"><dl class="spec-table">' +
          rows +
          '</dl></div></div></div></div>'
        );
      })
      .join('');

    if (!mount.__kwSpecBound) {
      mount.__kwSpecBound = true;
      mount.addEventListener('click', function (e) {
        const t = e.target.closest('.accordion__trigger');
        if (!t) return;
        const item = t.closest('.accordion__item');
        t.setAttribute('aria-expanded', String(item.classList.toggle('is-open')));
      });
    }
  }

  /* ---------------- Section 6: What's in the Box? ---------------- */
  function renderBox() {
    const confirmedItems = product.box.filter(function (b) { return b.confirmed; });
    $('box-grid').innerHTML = confirmedItems
      .map(function (b) {
        const media = b.useVariantImage
          ? '<img src="' + variant.thumb + '" alt="' + esc(product.name + ' in ' + variant.name) + '" width="320" height="320" loading="lazy">'
          : '<img src="' + b.image.thumb + '" alt="' + esc(b.title) + '" width="320" height="240" loading="lazy">';
        return (
          '<article class="box-item">' +
          '<div class="box-item__media">' +
          media +
          '</div>' +
          '<div class="box-item__body"><span class="badge badge--stock">Confirmed Included</span><h3>' +
          esc(b.title) +
          '</h3><p>' +
          esc(b.note) +
          '</p></div></article>'
        );
      })
      .join('');
    if ($('box-note')) {
      $('box-note').textContent = product.boxUnconfirmedNote || '';
    }
  }

  /* ---------------- Section 7: Customer Reviews ---------------- */
  function renderStarPicker() {
    $('star-picker').innerHTML = [1, 2, 3, 4, 5]
      .map(function (n) {
        return (
          '<button type="button" class="star-btn' +
          (n <= rating ? ' is-filled' : '') +
          '" role="radio" aria-checked="' +
          (n === rating) +
          '" aria-label="' +
          n +
          (n === 1 ? ' star' : ' stars') +
          '" data-star="' +
          n +
          '">★</button>'
        );
      })
      .join('');
  }

  async function renderReviews() {
    const summary = $('reviews-summary');
    const box = $('reviews-list');
    let list = [];
    let avg = 0;

    if (KW.API && window.location.protocol !== 'file:') {
      try {
        const res = await KW.API.getReviews(product.id);
        list = (res.items || []).map(function (r) {
          return {
            id: r.id,
            rating: r.rating,
            author: r.customer_name,
            colorSlug: (r.variant_colour || 'orange').toLowerCase(),
            title: r.title,
            body: r.comment,
            isVerified: !!r.is_verified_purchase,
            adminReply: r.admin_reply,
            createdAt: r.created_at
          };
        });
        avg = (res.summary && res.summary.average) || 0;
      } catch {
        list = [];
      }
    } else {
      list = KW.Store.getReviews(product.id);
      avg = list.length ? list.reduce(function (s, r) { return s + r.rating; }, 0) / list.length : 0;
    }

    if (!list.length) {
      summary.innerHTML =
        '<div class="empty-state" style="text-align:left;padding:28px;"><h3 class="display-sub" style="font-size:1.25rem;margin-bottom:6px;">No approved reviews yet</h3><p class="muted" style="font-size:14px;">We never display synthetic ratings or placeholder reviews. Be the first to share your experience below.</p></div>';
      box.innerHTML = '';
      return;
    }
    summary.innerHTML =
      '<div style="display:flex;align-items:center;gap:16px;padding:20px 22px;border-radius:var(--radius-xl);background:var(--oat-milk);border:1px solid var(--border-strong);"><strong style="font-family:var(--font-display);font-size:34px;line-height:1;">' +
      Number(avg).toFixed(1) +
      '</strong><div><div class="stars" aria-hidden="true">' +
      '★'.repeat(Math.round(avg)) +
      '☆'.repeat(5 - Math.round(avg)) +
      '</div><span class="muted" style="font-size:12px;">' +
      list.length +
      (list.length === 1 ? ' approved review' : ' approved reviews') +
      '</span></div></div>';

    box.innerHTML = list
      .map(function (r) {
        const v = KW.getVariant(r.colorSlug, product);
        return (
          '<article class="review-card"><div style="display:flex;justify-content:space-between;gap:10px;"><span class="stars" role="img" aria-label="' +
          r.rating +
          ' out of 5 stars">' +
          '★'.repeat(r.rating) +
          '☆'.repeat(5 - r.rating) +
          '</span><span class="muted" style="font-size:12px;">' +
          new Date(r.createdAt).toLocaleDateString() +
          '</span></div><h4 style="font-size:15px;font-weight:700;">' +
          esc(r.title) +
          (r.isVerified ? ' <span class="badge badge--stock" style="font-size:11px;margin-left:6px;">Verified Purchase</span>' : '') +
          '</h4><p class="muted" style="font-size:14px;">' +
          esc(r.body) +
          '</p>' +
          (r.adminReply
            ? '<div style="margin-top:8px;padding:10px 12px;border-radius:10px;background:var(--bg-elevated);font-size:13px;"><strong>KEY WEAR Team:</strong> ' + esc(r.adminReply) + '</div>'
            : '') +
          '<div style="display:flex;align-items:center;gap:8px;font-size:12px;color:var(--text-secondary);"><strong>' +
          esc(r.author) +
          '</strong><span>·</span><span class="swatch swatch--sm" style="background-color:' +
          v.hex +
          ';"></span><span>' +
          esc(v.name) +
          '</span></div></article>'
        );
      })
      .join('');
  }

  function initReviews() {
    $('rev-colour').innerHTML = product.variants
      .map(function (v) { return '<option value="' + v.slug + '">' + esc(v.name) + '</option>'; })
      .join('');
    $('rev-colour').value = variant.slug;
    renderStarPicker();
    $('star-picker').addEventListener('click', function (e) {
      const b = e.target.closest('[data-star]');
      if (b) {
        rating = parseInt(b.getAttribute('data-star'), 10);
        renderStarPicker();
      }
    });
    renderReviews();

    const form = $('review-form');
    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      let ok = true;
      [
        ['rev-author', 'err-rev-author', 'Please enter your name.'],
        ['rev-email', 'err-rev-email', 'Please enter a valid email address.'],
        ['rev-title', 'err-rev-title', 'Please add a short headline.'],
        ['rev-body', 'err-rev-body', 'Please share a few words about your experience.']
      ].forEach(function (t) {
        const input = $(t[0]);
        if (!input) return;
        const val = input.value.trim();
        const bad = t[0] === 'rev-email' ? !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val) : !val;
        input.classList.toggle('is-invalid', bad);
        input.setAttribute('aria-invalid', String(bad));
        $(t[1]).textContent = bad ? t[2] : '';
        if (bad) ok = false;
      });
      if (!ok) return;

      if (KW.API && window.location.protocol !== 'file:') {
        try {
          const res = await KW.API.submitReview({
            product_id: product.id,
            customer_name: $('rev-author').value.trim(),
            customer_email: $('rev-email').value.trim(),
            variant_colour: $('rev-colour').value,
            rating: rating,
            title: $('rev-title').value.trim(),
            comment: $('rev-body').value.trim()
          });
          form.reset();
          $('rev-colour').value = variant.slug;
          KW.UI.showToast(res.message || 'Review submitted for moderation');
        } catch (err) {
          KW.UI.showToast(err.message || 'Could not submit review');
        }
        return;
      }

      KW.Store.addReview({
        productId: product.id,
        rating: rating,
        author: $('rev-author').value,
        colorSlug: $('rev-colour').value,
        title: $('rev-title').value,
        body: $('rev-body').value
      });
      form.reset();
      $('rev-colour').value = variant.slug;
      renderReviews();
      syncTopRatingBadge();
      KW.UI.showToast('Review saved locally on this device');
    });
  }

  function syncTopRatingBadge() {
    const mount = $('pdp-rating-badge');
    if (!mount || !KW.Store.getReviewSummary) return;
    const sum = KW.Store.getReviewSummary(product.id);
    if (!sum.count) {
      mount.hidden = true;
      mount.innerHTML = '';
      return;
    }
    mount.hidden = false;
    mount.innerHTML = `<a href="#reviews" class="product-card__rating">★ ${sum.average.toFixed(1)} · ${sum.count} ${sum.count === 1 ? 'review' : 'reviews'}</a>`;
  }

  function renderRecentViews() {
    const sec = $('pdp-recent-section');
    const grid = $('pdp-recent-grid');
    if (!sec || !grid || !KW.Store.getRecentViews) return;
    const others = KW.Store.getRecentViews(5).filter(function (entry) {
      return !(entry.product.id === product.id && entry.variant.slug === variant.slug);
    }).slice(0, 4);
    if (!others.length) {
      sec.hidden = true;
      return;
    }
    sec.hidden = false;
    grid.innerHTML = others
      .map(function (entry) {
        return KW.UI.productCard(entry.product, { colorSlug: entry.variant.slug, swatches: false });
      })
      .join('');
    KW.UI.bindProductCards(grid);
  }

  document.addEventListener('DOMContentLoaded', function () {
    bindGallery();
    bindPurchase();
    initExplorer();
    renderSpecs();
    initReviews();
    KW.UI.renderAccordion(
      $('product-faq-list'),
      KW.FAQS.filter(function (f) { return f.productFaq; }),
      { openFirst: true }
    );
    applyVariant(false);
    KW.UI.initScrollReveals();
  });
})(window);
