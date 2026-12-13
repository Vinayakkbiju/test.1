/**
 * Public Storefront API Routes
 * - Never exposes draft products, unpublished banners, unapproved reviews, or customer emails in reviews.
 * - All totals, prices, discounts, and stock updates are calculated server-side.
 */
import { generateId, timingSafeEqual, toHex } from '../utils/crypto.js';
import { HttpError, json, parsePagination, readJsonBody, safeJsonParse } from '../utils/response.js';
import { calculateCouponDiscount, cleanText, isValidEmail } from '../utils/validation.js';
import { verifyTurnstile } from '../utils/turnstile.js';
import { checkRateLimit, getClientIp } from '../middleware/rateLimit.js';

const PUBLIC_CACHE = 'public, max-age=30, stale-while-revalidate=60';

export async function handlePublicRoutes(request, env, path, url) {
  const method = request.method.toUpperCase();

  if (path === '/api/health' && method === 'GET') {
    return json({ ok: true, service: 'keywear-api', timestamp: new Date().toISOString() });
  }

  // ---------------- PUBLIC SETTINGS ----------------
  if (path === '/api/settings/public' && method === 'GET') {
    const rows = await env.DB.prepare("SELECT key, value_json FROM site_settings WHERE key IN ('store', 'shipping', 'tax', 'payment', 'social')").all();
    const map = {};
    for (const r of rows.results || []) {
      map[r.key] = safeJsonParse(r.value_json, {});
    }
    const payment = map.payment || {};
    return json(
      {
        ok: true,
        store: map.store || {},
        shipping: map.shipping || { methods: [] },
        tax: map.tax || { enabled: false, rate: 0 },
        payment: {
          configured: !!payment.configured && !!payment.provider && payment.provider !== 'none',
          provider: payment.provider || 'none',
          codEnabled: !!payment.codEnabled
        },
        social: map.social || {},
        turnstileSiteKey: env.TURNSTILE_SITE_KEY || ''
      },
      200,
      { 'Cache-Control': PUBLIC_CACHE }
    );
  }

  // ---------------- PUBLIC PRODUCTS ----------------
  if (path === '/api/products' && method === 'GET') {
    const { page, limit, offset } = parsePagination(url, 50, 100);
    const q = cleanText(url.searchParams.get('q') || '', 120);
    const category = cleanText(url.searchParams.get('category') || '', 80);
    const sort = cleanText(url.searchParams.get('sort') || 'featured', 30);

    const where = ["p.status = 'active'"];
    const params = [];
    if (q) {
      where.push('(p.name LIKE ? OR p.short_description LIKE ? OR p.description LIKE ?)');
      params.push(`%${q}%`, `%${q}%`, `%${q}%`);
    }
    if (category) {
      where.push('c.slug = ?');
      params.push(category);
    }

    const whereSql = `WHERE ${where.join(' AND ')}`;
    const orderBy =
      sort === 'price_asc' ? 'COALESCE(p.sale_price, p.price) ASC' :
      sort === 'price_desc' ? 'COALESCE(p.sale_price, p.price) DESC' :
      sort === 'newest' ? 'p.release_order DESC, p.created_at DESC' :
      'p.is_featured DESC, p.featured_rank ASC';

    const productsRes = await env.DB.prepare(
      `SELECT p.*, c.name AS category_name, c.slug AS category_slug,
        (SELECT COUNT(*) FROM reviews r WHERE r.product_id = p.id AND r.status = 'approved') AS review_count,
        (SELECT ROUND(AVG(r.rating), 1) FROM reviews r WHERE r.product_id = p.id AND r.status = 'approved') AS average_rating
       FROM products p
       LEFT JOIN categories c ON c.id = p.category_id
       ${whereSql}
       ORDER BY ${orderBy}
       LIMIT ? OFFSET ?`
    )
      .bind(...params, limit, offset)
      .all();

    const products = productsRes.results || [];
    const productIds = products.map((p) => p.id);

    let variantsByProduct = {};
    let imagesByProduct = {};
    if (productIds.length > 0) {
      const placeholders = productIds.map(() => '?').join(',');
      const [varRes, imgRes] = await Promise.all([
        env.DB.prepare(
          `SELECT id, product_id, colour_name, colour_slug, finish_label, colour_hex, sku, stock_quantity, low_stock_threshold, price_override, status, display_order, description
           FROM product_variants WHERE product_id IN (${placeholders}) AND status != 'disabled' ORDER BY display_order ASC`
        ).bind(...productIds).all(),
        env.DB.prepare(
          `SELECT id, product_id, variant_id, image_url, thumb_url, alt_text, caption, display_order
           FROM product_images WHERE product_id IN (${placeholders}) ORDER BY display_order ASC`
        ).bind(...productIds).all()
      ]);

      for (const v of varRes.results || []) {
        (variantsByProduct[v.product_id] = variantsByProduct[v.product_id] || []).push(v);
      }
      for (const img of imgRes.results || []) {
        (imagesByProduct[img.product_id] = imagesByProduct[img.product_id] || []).push(img);
      }
    }

    const items = products.map((p) => ({
      ...p,
      spec_groups: safeJsonParse(p.spec_groups_json, []),
      box: safeJsonParse(p.box_json, []),
      variants: variantsByProduct[p.id] || [],
      images: imagesByProduct[p.id] || []
    }));

    return json({ ok: true, items, pagination: { page, limit } }, 200, { 'Cache-Control': PUBLIC_CACHE });
  }

  let match = path.match(/^\/api\/products\/([^/]+)$/);
  if (match && method === 'GET') {
    const slugOrId = decodeURIComponent(match[1]);
    const product = await env.DB.prepare(
      `SELECT p.*, c.name AS category_name, c.slug AS category_slug,
        (SELECT COUNT(*) FROM reviews r WHERE r.product_id = p.id AND r.status = 'approved') AS review_count,
        (SELECT ROUND(AVG(r.rating), 1) FROM reviews r WHERE r.product_id = p.id AND r.status = 'approved') AS average_rating
       FROM products p
       LEFT JOIN categories c ON c.id = p.category_id
       WHERE (p.slug = ? OR p.id = ?) AND p.status = 'active'`
    )
      .bind(slugOrId, slugOrId)
      .first();

    if (!product) throw new HttpError(404, 'NOT_FOUND', 'Product not found.');

    const [variants, images] = await Promise.all([
      env.DB.prepare(
        `SELECT id, product_id, colour_name, colour_slug, finish_label, colour_hex, sku, stock_quantity, low_stock_threshold, price_override, status, display_order, description
         FROM product_variants WHERE product_id = ? AND status != 'disabled' ORDER BY display_order ASC`
      ).bind(product.id).all(),
      env.DB.prepare(
        `SELECT id, product_id, variant_id, image_url, thumb_url, alt_text, caption, display_order
         FROM product_images WHERE product_id = ? ORDER BY display_order ASC`
      ).bind(product.id).all()
    ]);

    return json(
      {
        ok: true,
        product: {
          ...product,
          spec_groups: safeJsonParse(product.spec_groups_json, []),
          box: safeJsonParse(product.box_json, []),
          variants: variants.results || [],
          images: images.results || []
        }
      },
      200,
      { 'Cache-Control': PUBLIC_CACHE }
    );
  }

  // ---------------- PUBLIC REVIEWS (APPROVED ONLY, NO EMAILS) ----------------
  match = path.match(/^\/api\/products\/([^/]+)\/reviews$/);
  if (match && method === 'GET') {
    const productId = decodeURIComponent(match[1]);
    const { page, limit, offset } = parsePagination(url, 20, 50);

    const [stats, rows] = await Promise.all([
      env.DB.prepare(
        `SELECT COUNT(*) AS count, ROUND(AVG(rating), 1) AS average
         FROM reviews WHERE product_id = ? AND status = 'approved'`
      ).bind(productId).first(),
      env.DB.prepare(
        `SELECT id, product_id, customer_name, variant_colour, rating, title, comment, is_verified_purchase, admin_reply, replied_at, created_at
         FROM reviews WHERE product_id = ? AND status = 'approved'
         ORDER BY created_at DESC LIMIT ? OFFSET ?`
      ).bind(productId, limit, offset).all()
    ]);

    return json(
      {
        ok: true,
        summary: { count: stats?.count || 0, average: stats?.average || 0 },
        items: rows.results || [],
        pagination: { page, limit }
      },
      200,
      { 'Cache-Control': PUBLIC_CACHE }
    );
  }

  // POST /api/reviews — always created as 'pending', verified purchase checked against real orders
  if (path === '/api/reviews' && method === 'POST') {
    const ip = getClientIp(request);
    const rl = await checkRateLimit(env.DB, `review:${ip}`, 5, 600, 600);
    if (!rl.allowed) {
      throw new HttpError(429, 'RATE_LIMITED', 'Too many review submissions. Please try again later.');
    }

    const body = await readJsonBody(request);
    const turnstile = await verifyTurnstile(body.turnstileToken, ip, env);
    if (!turnstile.ok) throw new HttpError(400, 'BOT_VERIFICATION_FAILED', turnstile.error);

    const productId = cleanText(body.product_id, 80);
    const customerName = cleanText(body.customer_name, 80);
    const customerEmail = cleanText(body.customer_email, 254).toLowerCase();
    const rating = parseInt(body.rating, 10);
    const title = cleanText(body.title, 120);
    const comment = cleanText(body.comment, 2000);
    const variantColour = cleanText(body.variant_colour || '', 60);

    if (!productId) throw new HttpError(400, 'INVALID_PRODUCT', 'Product is required.');
    const prod = await env.DB.prepare("SELECT id FROM products WHERE id = ? AND status = 'active'").bind(productId).first();
    if (!prod) throw new HttpError(404, 'PRODUCT_NOT_FOUND', 'Product not found.');

    if (customerName.length < 2) throw new HttpError(400, 'INVALID_NAME', 'Please enter your name.');
    if (!isValidEmail(customerEmail)) throw new HttpError(400, 'INVALID_EMAIL', 'Please enter a valid email address.');
    if (!Number.isFinite(rating) || rating < 1 || rating > 5) throw new HttpError(400, 'INVALID_RATING', 'Rating must be between 1 and 5.');
    if (title.length < 3) throw new HttpError(400, 'INVALID_TITLE', 'Please add a short review headline.');
    if (comment.length < 10) throw new HttpError(400, 'INVALID_COMMENT', 'Please write at least 10 characters.');

    // Check verified purchase against actual paid/confirmed orders
    const verifiedOrder = await env.DB.prepare(
      `SELECT o.id FROM orders o
       JOIN order_items oi ON oi.order_id = o.id
       WHERE o.customer_email = ? AND oi.product_id = ? AND o.payment_status = 'paid'
       LIMIT 1`
    ).bind(customerEmail, productId).first();

    const reviewId = generateId('rev');
    await env.DB.prepare(
      `INSERT INTO reviews (id, product_id, customer_name, customer_email, variant_colour, rating, title, comment, status, is_verified_purchase)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?)`
    )
      .bind(reviewId, productId, customerName, customerEmail, variantColour, rating, title, comment, verifiedOrder ? 1 : 0)
      .run();

    return json(
      {
        ok: true,
        id: reviewId,
        status: 'pending',
        message: 'Thank you! Your review has been submitted and is awaiting moderation.'
      },
      201
    );
  }

  // ---------------- BANNERS & HOMEPAGE CMS ----------------
  if (path === '/api/banners' && method === 'GET') {
    const nowIso = new Date().toISOString();
    const rows = await env.DB.prepare(
      `SELECT id, title, subtitle, desktop_image_url, mobile_image_url, button_text, button_url, display_order
       FROM banners
       WHERE status = 'published'
         AND (start_at IS NULL OR start_at <= ?)
         AND (end_at IS NULL OR end_at >= ?)
       ORDER BY display_order ASC, created_at DESC`
    )
      .bind(nowIso, nowIso)
      .all();

    return json({ ok: true, items: rows.results || [] }, 200, { 'Cache-Control': PUBLIC_CACHE });
  }

  if (path === '/api/homepage' && method === 'GET') {
    const nowIso = new Date().toISOString();
    const [banners, sections] = await Promise.all([
      env.DB.prepare(
        `SELECT id, title, subtitle, desktop_image_url, mobile_image_url, button_text, button_url, display_order
         FROM banners
         WHERE status = 'published'
           AND (start_at IS NULL OR start_at <= ?)
           AND (end_at IS NULL OR end_at >= ?)
         ORDER BY display_order ASC`
      ).bind(nowIso, nowIso).all(),
      env.DB.prepare(
        `SELECT id, section_type, title, subtitle, configuration_json, display_order
         FROM homepage_sections WHERE is_active = 1 ORDER BY display_order ASC`
      ).all()
    ]);

    return json(
      {
        ok: true,
        banners: banners.results || [],
        sections: (sections.results || []).map((s) => ({
          ...s,
          configuration: safeJsonParse(s.configuration_json, {})
        }))
      },
      200,
      { 'Cache-Control': PUBLIC_CACHE }
    );
  }

  // ---------------- COLLECTIONS & PAGES ----------------
  if (path === '/api/collections' && method === 'GET') {
    const cols = await env.DB.prepare('SELECT * FROM collections WHERE is_active = 1 ORDER BY display_order ASC').all();
    const links = await env.DB.prepare(
      `SELECT cp.collection_id, p.slug FROM collection_products cp
       JOIN products p ON p.id = cp.product_id
       WHERE p.status = 'active' ORDER BY cp.display_order ASC`
    ).all();
    const map = {};
    for (const l of links.results || []) {
      (map[l.collection_id] = map[l.collection_id] || []).push(l.slug);
    }
    return json(
      {
        ok: true,
        items: (cols.results || []).map((c) => ({ ...c, productHandles: map[c.id] || [] }))
      },
      200,
      { 'Cache-Control': PUBLIC_CACHE }
    );
  }

  match = path.match(/^\/api\/pages\/([^/]+)$/);
  if (match && method === 'GET') {
    const slug = decodeURIComponent(match[1]);
    const page = await env.DB.prepare('SELECT id, slug, title, content_json, updated_at FROM content_pages WHERE slug = ?').bind(slug).first();
    if (!page) throw new HttpError(404, 'NOT_FOUND', 'Page not found.');
    return json({ ok: true, page: { ...page, content: safeJsonParse(page.content_json, {}) } }, 200, { 'Cache-Control': PUBLIC_CACHE });
  }

  // ---------------- CONTACT MESSAGES ----------------
  if (path === '/api/contact' && method === 'POST') {
    const ip = getClientIp(request);
    const rl = await checkRateLimit(env.DB, `contact:${ip}`, 5, 600, 600);
    if (!rl.allowed) throw new HttpError(429, 'RATE_LIMITED', 'Too many messages. Please wait before trying again.');

    const body = await readJsonBody(request);
    const turnstile = await verifyTurnstile(body.turnstileToken, ip, env);
    if (!turnstile.ok) throw new HttpError(400, 'BOT_VERIFICATION_FAILED', turnstile.error);

    const name = cleanText(body.name, 100);
    const email = cleanText(body.email, 254).toLowerCase();
    const topic = cleanText(body.topic || 'General', 80);
    const orderRef = cleanText(body.order || body.order_reference || '', 60);
    const subject = cleanText(body.subject || `[${topic}] KEY WEAR Enquiry`, 160);
    const message = cleanText(body.message, 3000);

    if (name.length < 2) throw new HttpError(400, 'INVALID_NAME', 'Please enter your name.');
    if (!isValidEmail(email)) throw new HttpError(400, 'INVALID_EMAIL', 'Please enter a valid email address.');
    if (message.length < 10) throw new HttpError(400, 'INVALID_MESSAGE', 'Please write a message of at least 10 characters.');

    const id = generateId('msg');
    await env.DB.prepare(
      'INSERT INTO contact_messages (id, name, email, topic, order_reference, subject, message, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
    )
      .bind(id, name, email, topic, orderRef, subject, message, 'new')
      .run();

    return json({ ok: true, id, message: 'Thank you — your message has been received by our support team.' }, 201);
  }

  // ---------------- COUPONS VALIDATE (SERVER-SIDE) ----------------
  if (path === '/api/coupons/validate' && method === 'POST') {
    const body = await readJsonBody(request);
    const code = cleanText(body.code, 40).toUpperCase();
    const email = cleanText(body.email || '', 254).toLowerCase();
    const items = Array.isArray(body.items) ? body.items : [];
    if (!code) throw new HttpError(400, 'INVALID_CODE', 'Coupon code is required.');

    const coupon = await env.DB.prepare('SELECT * FROM coupons WHERE code = ?').bind(code).first();
    if (!coupon) throw new HttpError(404, 'COUPON_NOT_FOUND', 'Coupon code not found.');

    // Recompute subtotal from DB prices, never trust client prices
    let subtotal = 0;
    let eligibleSubtotal = 0;
    const allowedProducts = safeJsonParse(coupon.applicable_product_ids_json, []);

    for (const item of items) {
      const qty = Math.max(1, Math.min(99, parseInt(item.quantity, 10) || 1));
      const row = await env.DB.prepare(
        `SELECT p.id AS product_id, COALESCE(v.price_override, p.sale_price, p.price) AS unit_price
         FROM product_variants v JOIN products p ON p.id = v.product_id
         WHERE p.id = ? AND v.colour_slug = ? AND p.status = 'active'`
      ).bind(cleanText(item.productId, 80), cleanText(item.colorSlug, 40)).first();
      if (!row) continue;
      const line = row.unit_price * qty;
      subtotal += line;
      if (!allowedProducts.length || allowedProducts.includes(row.product_id)) {
        eligibleSubtotal += line;
      }
    }

    if (email && coupon.per_customer_limit) {
      const used = await env.DB.prepare('SELECT COUNT(*) AS cnt FROM coupon_redemptions WHERE coupon_id = ? AND customer_email = ?')
        .bind(coupon.id, email)
        .first();
      if ((used?.cnt || 0) >= coupon.per_customer_limit) {
        throw new HttpError(400, 'COUPON_LIMIT_REACHED', 'You have already used this coupon the maximum number of times.');
      }
    }

    const calc = calculateCouponDiscount(coupon, eligibleSubtotal, subtotal);
    if (!calc.valid) throw new HttpError(400, 'COUPON_INVALID', calc.reason);

    return json({ ok: true, code: coupon.code, discountAmount: calc.discount, subtotal });
  }

  // ---------------- ORDERS CREATE (SERVER-SIDE TOTALS & STOCK) ----------------
  if (path === '/api/orders' && method === 'POST') {
    const ip = getClientIp(request);
    const rl = await checkRateLimit(env.DB, `order:${ip}`, 10, 600, 600);
    if (!rl.allowed) throw new HttpError(429, 'RATE_LIMITED', 'Too many order attempts. Please wait.');

    const body = await readJsonBody(request);
    const email = cleanText(body.email, 254).toLowerCase();
    const phone = cleanText(body.phone, 40);
    const address = body.address || {};
    const firstName = cleanText(address.firstName, 80);
    const lastName = cleanText(address.lastName, 80);
    const items = Array.isArray(body.items) ? body.items : [];

    if (!isValidEmail(email)) throw new HttpError(400, 'INVALID_EMAIL', 'Valid email is required.');
    if (phone.length < 7) throw new HttpError(400, 'INVALID_PHONE', 'Valid phone number is required.');
    if (!firstName || !lastName || !cleanText(address.line1, 200) || !cleanText(address.city, 100)) {
      throw new HttpError(400, 'INVALID_ADDRESS', 'Complete shipping address is required.');
    }
    if (!items.length) throw new HttpError(400, 'EMPTY_CART', 'Your bag is empty.');

    // Check if payment gateway is configured (never fake payment when not configured unless COD is explicitly enabled)
    const paymentSetting = await env.DB.prepare("SELECT value_json FROM site_settings WHERE key = 'payment'").first();
    const paymentCfg = safeJsonParse(paymentSetting?.value_json, { configured: false, codEnabled: false });

    // Validate items & compute server-side subtotal
    const resolvedItems = [];
    let subtotal = 0;
    for (const rawItem of items) {
      const qty = Math.max(1, Math.min(99, parseInt(rawItem.quantity, 10) || 1));
      const row = await env.DB.prepare(
        `SELECT p.id AS product_id, p.name AS product_name, v.id AS variant_id, v.colour_name, v.sku, v.stock_quantity, v.status AS variant_status,
                COALESCE(v.price_override, p.sale_price, p.price) AS unit_price
         FROM product_variants v
         JOIN products p ON p.id = v.product_id
         WHERE p.id = ? AND v.colour_slug = ? AND p.status = 'active'`
      )
        .bind(cleanText(rawItem.productId, 80), cleanText(rawItem.colorSlug, 40))
        .first();

      if (!row || row.variant_status !== 'active') {
        throw new HttpError(400, 'ITEM_UNAVAILABLE', `Selected item (${rawItem.productId}) is not currently available.`);
      }
      if (row.stock_quantity < qty) {
        throw new HttpError(409, 'INSUFFICIENT_STOCK', `Insufficient stock for ${row.product_name} (${row.colour_name}). Available: ${row.stock_quantity}`);
      }
      const lineTotal = row.unit_price * qty;
      subtotal += lineTotal;
      resolvedItems.push({
        ...row,
        quantity: qty,
        lineTotal,
        editionId: rawItem.editionId ? cleanText(rawItem.editionId, 60) : null,
        features: Array.isArray(rawItem.features) ? rawItem.features.slice(0, 10) : []
      });
    }

    // Shipping & tax from settings
    const [shipRow, taxRow] = await Promise.all([
      env.DB.prepare("SELECT value_json FROM site_settings WHERE key = 'shipping'").first(),
      env.DB.prepare("SELECT value_json FROM site_settings WHERE key = 'tax'").first()
    ]);
    const shipCfg = safeJsonParse(shipRow?.value_json, { methods: [{ id: 'standard', price: 0 }] });
    const taxCfg = safeJsonParse(taxRow?.value_json, { enabled: false, rate: 0 });
    const chosenShip = (shipCfg.methods || []).find((m) => m.id === body.shippingMethod) || (shipCfg.methods || [])[0] || { id: 'standard', price: 0 };
    const shippingCost = Math.max(0, parseInt(chosenShip.price || 0, 10));

    // Coupon calculation server-side
    let discountAmount = 0;
    let appliedCoupon = null;
    if (body.couponCode) {
      const code = cleanText(body.couponCode, 40).toUpperCase();
      const coupon = await env.DB.prepare('SELECT * FROM coupons WHERE code = ?').bind(code).first();
      if (coupon) {
        const calc = calculateCouponDiscount(coupon, subtotal, subtotal);
        if (calc.valid) {
          discountAmount = calc.discount;
          appliedCoupon = coupon;
        }
      }
    }

    const taxable = Math.max(0, subtotal - discountAmount);
    const taxAmount = taxCfg.enabled && taxCfg.rate > 0 ? Math.round((taxable * taxCfg.rate) / 100) : 0;
    const totalAmount = taxable + shippingCost + taxAmount;

    // Upsert customer
    let customer = await env.DB.prepare('SELECT id FROM customers WHERE email = ?').bind(email).first();
    const fullName = `${firstName} ${lastName}`.trim();
    if (!customer) {
      const custId = generateId('cust');
      await env.DB.prepare('INSERT INTO customers (id, name, email, phone) VALUES (?, ?, ?, ?)').bind(custId, fullName, email, phone).run();
      customer = { id: custId };
    }

    const orderId = generateId('ord');
    const orderRef = 'KW-' + Math.floor(100000 + Math.random() * 900000);
    const nowIso = new Date().toISOString();

    await env.DB.prepare(
      `INSERT INTO orders (id, order_reference, customer_id, customer_email, customer_phone, customer_name, shipping_address_json, shipping_method, shipping_cost, subtotal, discount_amount, tax_amount, total_amount, coupon_code, status, payment_status, payment_provider)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', 'pending', ?)`
    )
      .bind(
        orderId,
        orderRef,
        customer.id,
        email,
        phone,
        fullName,
        JSON.stringify({
          firstName,
          lastName,
          line1: cleanText(address.line1, 200),
          line2: cleanText(address.line2 || '', 200),
          city: cleanText(address.city, 100),
          region: cleanText(address.region, 100),
          postalCode: cleanText(address.postalCode, 30),
          country: cleanText(address.country || 'India', 80)
        }),
        chosenShip.id,
        shippingCost,
        subtotal,
        discountAmount,
        taxAmount,
        totalAmount,
        appliedCoupon ? appliedCoupon.code : null,
        paymentCfg.configured ? paymentCfg.provider : 'unconfigured'
      )
      .run();

    for (const item of resolvedItems) {
      await env.DB.prepare(
        `INSERT INTO order_items (id, order_id, product_id, variant_id, product_name, variant_colour, sku, edition_id, custom_features_json, unit_price, quantity, line_total)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
        .bind(generateId('oi'), orderId, item.product_id, item.variant_id, item.product_name, item.colour_name, item.sku, item.editionId, JSON.stringify(item.features), item.unit_price, item.quantity, item.lineTotal)
        .run();

      const nextQty = item.stock_quantity - item.quantity;
      await env.DB.prepare('UPDATE product_variants SET stock_quantity = ?, updated_at = ? WHERE id = ?').bind(nextQty, nowIso, item.variant_id).run();
      await env.DB.prepare(
        'INSERT INTO stock_movements (id, product_id, variant_id, delta, previous_qty, new_qty, reason, reference_type, reference_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
      )
        .bind(generateId('stk'), item.product_id, item.variant_id, -item.quantity, item.stock_quantity, nextQty, `Order ${orderRef} created`, 'order', orderId)
        .run();
    }

    if (appliedCoupon) {
      await env.DB.prepare('UPDATE coupons SET usage_count = usage_count + 1 WHERE id = ?').bind(appliedCoupon.id).run();
      await env.DB.prepare('INSERT INTO coupon_redemptions (id, coupon_id, order_id, customer_id, customer_email, discount_amount) VALUES (?, ?, ?, ?, ?, ?)')
        .bind(generateId('cred'), appliedCoupon.id, orderId, customer.id, email, discountAmount)
        .run();
    }

    await env.DB.prepare('INSERT INTO order_events (id, order_id, event_type, message, actor_type) VALUES (?, ?, ?, ?, ?)')
      .bind(generateId('oevt'), orderId, 'order_created', `Order ${orderRef} created (payment pending)`, 'customer')
      .run();

    return json(
      {
        ok: true,
        orderId,
        orderReference: orderRef,
        status: 'pending',
        paymentStatus: 'pending',
        paymentConfigured: !!paymentCfg.configured,
        subtotal,
        discountAmount,
        shippingCost,
        taxAmount,
        totalAmount
      },
      201
    );
  }

  // ---------------- ORDER TRACKING ----------------
  if (path === '/api/orders/track' && method === 'POST') {
    const body = await readJsonBody(request);
    const ref = cleanText(body.orderId || body.orderReference, 60).toUpperCase();
    const contact = cleanText(body.contact, 254).toLowerCase();
    if (!ref || !contact) throw new HttpError(400, 'INVALID_QUERY', 'Order reference and email or phone are required.');

    const order = await env.DB.prepare(
      `SELECT id, order_reference, status, payment_status, tracking_carrier, tracking_number, tracking_url, total_amount, currency, created_at
       FROM orders WHERE UPPER(order_reference) = ? AND (LOWER(customer_email) = ? OR customer_phone = ?)`
    )
      .bind(ref, contact, contact)
      .first();

    if (!order) {
      return json({ ok: true, found: false, message: 'No matching order was found for that reference and contact.' });
    }

    const events = await env.DB.prepare('SELECT event_type, message, created_at FROM order_events WHERE order_id = ? ORDER BY created_at DESC')
      .bind(order.id)
      .all();

    return json({
      ok: true,
      found: true,
      orderId: order.order_reference,
      stage: order.status,
      paymentStatus: order.payment_status,
      carrier: order.tracking_carrier,
      trackingNumber: order.tracking_number,
      trackingUrl: order.tracking_url,
      events: events.results || []
    });
  }

  // ---------------- PAYMENT GATEWAY WEBHOOK (HMAC-SHA256 VERIFIED) ----------------
  if (path === '/api/webhooks/payment' && method === 'POST') {
    const rawBody = await request.text();
    const rzpSig = request.headers.get('X-Razorpay-Signature');
    if (!env.RAZORPAY_WEBHOOK_SECRET) {
      throw new HttpError(501, 'WEBHOOK_NOT_CONFIGURED', 'Payment webhook secret is not configured.');
    }
    if (!rzpSig) {
      throw new HttpError(401, 'MISSING_SIGNATURE', 'Webhook signature header is required.');
    }
    const key = await crypto.subtle.importKey(
      'raw',
      new TextEncoder().encode(env.RAZORPAY_WEBHOOK_SECRET),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['sign']
    );
    const sigBuf = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(rawBody));
    const expectedSig = toHex(sigBuf);
    if (!timingSafeEqual(expectedSig, rzpSig)) {
      throw new HttpError(403, 'INVALID_SIGNATURE', 'Invalid webhook signature.');
    }

    const evt = safeJsonParse(rawBody, {});
    const orderRef = cleanText(evt?.payload?.payment?.entity?.notes?.order_reference || evt?.order_reference || '', 60);
    const paymentRef = cleanText(evt?.payload?.payment?.entity?.id || evt?.payment_reference || '', 120);
    if (!orderRef) {
      return json({ ok: true, ignored: true });
    }

    const order = await env.DB.prepare('SELECT id, payment_status FROM orders WHERE order_reference = ?').bind(orderRef).first();
    if (!order) {
      return json({ ok: true, ignored: true });
    }

    if (evt.event === 'payment.captured' || evt.event === 'order.paid') {
      const nowIso = new Date().toISOString();
      await env.DB.prepare(
        "UPDATE orders SET payment_status = 'paid', status = 'confirmed', payment_reference = ?, updated_at = ? WHERE id = ?"
      )
        .bind(paymentRef, nowIso, order.id)
        .run();
      await env.DB.prepare(
        'INSERT INTO order_events (id, order_id, event_type, message, actor_type) VALUES (?, ?, ?, ?, ?)'
      )
        .bind(generateId('oevt'), order.id, 'payment_captured', `Payment verified via webhook (${paymentRef})`, 'webhook')
        .run();
    } else if (evt.event === 'refund.processed') {
      await env.DB.prepare(
        "UPDATE orders SET payment_status = 'refunded', status = 'refunded', updated_at = ? WHERE id = ?"
      )
        .bind(new Date().toISOString(), order.id)
        .run();
    }

    return json({ ok: true });
  }

  // ---------------- WISHLIST TRACKING ----------------
  if (path === '/api/wishlists/toggle' && method === 'POST') {
    const body = await readJsonBody(request);
    const sessionToken = cleanText(body.sessionToken || 'anon', 120);
    const productId = cleanText(body.productId, 80);
    const colorSlug = cleanText(body.colorSlug, 40);
    if (!productId || !colorSlug) return json({ ok: false }, 400);

    const variant = await env.DB.prepare('SELECT id FROM product_variants WHERE product_id = ? AND colour_slug = ?').bind(productId, colorSlug).first();
    if (!variant) return json({ ok: false }, 404);

    if (body.active) {
      await env.DB.prepare('INSERT OR IGNORE INTO wishlists (id, session_token, product_id, variant_id) VALUES (?, ?, ?, ?)')
        .bind(generateId('wl'), sessionToken, productId, variant.id)
        .run();
    } else {
      await env.DB.prepare('DELETE FROM wishlists WHERE session_token = ? AND product_id = ? AND variant_id = ?')
        .bind(sessionToken, productId, variant.id)
        .run();
    }
    return json({ ok: true });
  }

  return null;
}
