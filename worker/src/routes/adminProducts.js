/**
 * Admin Product, Variant, Inventory, Category & Collection Management Routes
 */
import { generateId } from '../utils/crypto.js';
import { HttpError, json, parsePagination, readJsonBody, safeJsonParse } from '../utils/response.js';
import { cleanText, isSafeUrlOrPath, isValidHex, isValidSlug, toSlug } from '../utils/validation.js';
import { authenticateAdmin } from '../middleware/auth.js';
import { logActivity } from '../services/audit.js';

export async function handleAdminProducts(request, env, path, url) {
  const method = request.method.toUpperCase();

  // ---------------- PRODUCTS ----------------
  if (path === '/api/admin/products' && method === 'GET') {
    await authenticateAdmin(request, env, 'products');
    const { page, limit, offset } = parsePagination(url, 20, 100);
    const search = cleanText(url.searchParams.get('q') || '', 120);
    const status = cleanText(url.searchParams.get('status') || '', 30);
    const categoryId = cleanText(url.searchParams.get('categoryId') || '', 80);
    const sort = cleanText(url.searchParams.get('sort') || 'featured', 30);

    const where = [];
    const params = [];
    if (search) {
      where.push('(p.name LIKE ? OR p.slug LIKE ? OR p.short_description LIKE ?)');
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }
    if (status && ['draft', 'active', 'archived'].includes(status)) {
      where.push('p.status = ?');
      params.push(status);
    }
    if (categoryId) {
      where.push('p.category_id = ?');
      params.push(categoryId);
    }
    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const orderBy =
      sort === 'price_asc' ? 'p.price ASC' :
      sort === 'price_desc' ? 'p.price DESC' :
      sort === 'newest' ? 'p.created_at DESC' :
      'p.is_featured DESC, p.featured_rank ASC, p.created_at DESC';

    const countRow = await env.DB.prepare(`SELECT COUNT(*) AS total FROM products p ${whereSql}`).bind(...params).first();
    const rows = await env.DB.prepare(
      `SELECT p.*, c.name AS category_name,
        (SELECT COUNT(*) FROM product_variants v WHERE v.product_id = p.id) AS variant_count,
        (SELECT COALESCE(SUM(v.stock_quantity), 0) FROM product_variants v WHERE v.product_id = p.id) AS total_stock,
        (SELECT MIN(v.stock_quantity) FROM product_variants v WHERE v.product_id = p.id AND v.status = 'active') AS min_variant_stock
       FROM products p
       LEFT JOIN categories c ON c.id = p.category_id
       ${whereSql}
       ORDER BY ${orderBy}
       LIMIT ? OFFSET ?`
    )
      .bind(...params, limit, offset)
      .all();

    return json({
      ok: true,
      items: rows.results || [],
      pagination: { page, limit, total: countRow?.total || 0 }
    });
  }

  if (path === '/api/admin/products' && method === 'POST') {
    const admin = await authenticateAdmin(request, env, 'products');
    const body = await readJsonBody(request);
    const name = cleanText(body.name, 160);
    const slug = toSlug(body.slug || name);
    const price = parseInt(body.price, 10);
    const salePrice = body.sale_price !== null && body.sale_price !== undefined && body.sale_price !== '' ? parseInt(body.sale_price, 10) : null;
    const status = ['draft', 'active', 'archived'].includes(body.status) ? body.status : 'draft';

    if (name.length < 2) throw new HttpError(400, 'INVALID_NAME', 'Product name is required.');
    if (!isValidSlug(slug)) throw new HttpError(400, 'INVALID_SLUG', 'Valid product slug is required.');
    if (!Number.isFinite(price) || price < 0) throw new HttpError(400, 'INVALID_PRICE', 'Valid non-negative price is required.');
    if (salePrice !== null && (!Number.isFinite(salePrice) || salePrice < 0 || salePrice > price)) {
      throw new HttpError(400, 'INVALID_SALE_PRICE', 'Sale price must be between 0 and regular price.');
    }

    const dup = await env.DB.prepare('SELECT id FROM products WHERE slug = ?').bind(slug).first();
    if (dup) throw new HttpError(409, 'SLUG_EXISTS', 'A product with this slug already exists.');

    const id = generateId('prod');
    await env.DB.prepare(
      `INSERT INTO products (id, name, slug, short_description, description, price, sale_price, category_id, tier_label, has_ai, is_pro, spec_groups_json, box_json, status, is_featured, featured_rank, release_order)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
      .bind(
        id,
        name,
        slug,
        cleanText(body.short_description, 300),
        cleanText(body.description, 4000),
        price,
        salePrice,
        body.category_id ? cleanText(body.category_id, 80) : null,
        cleanText(body.tier_label, 80),
        body.has_ai ? 1 : 0,
        body.is_pro ? 1 : 0,
        JSON.stringify(Array.isArray(body.spec_groups) ? body.spec_groups : []),
        JSON.stringify(Array.isArray(body.box) ? body.box : []),
        status,
        body.is_featured ? 1 : 0,
        parseInt(body.featured_rank, 10) || 99,
        parseInt(body.release_order, 10) || 99
      )
      .run();

    await logActivity(env.DB, {
      admin,
      action: 'product.create',
      resourceType: 'product',
      resourceId: id,
      summary: `Created product "${name}" (${status})`,
      request
    });

    return json({ ok: true, id, slug }, 201);
  }

  let match = path.match(/^\/api\/admin\/products\/([^/]+)$/);
  if (match && method === 'GET') {
    await authenticateAdmin(request, env, 'products');
    const id = decodeURIComponent(match[1]);
    const product = await env.DB.prepare('SELECT * FROM products WHERE id = ?').bind(id).first();
    if (!product) throw new HttpError(404, 'NOT_FOUND', 'Product not found.');

    const variants = await env.DB.prepare('SELECT * FROM product_variants WHERE product_id = ? ORDER BY display_order ASC, created_at ASC').bind(id).all();
    const images = await env.DB.prepare('SELECT * FROM product_images WHERE product_id = ? ORDER BY display_order ASC, created_at ASC').bind(id).all();
    const movements = await env.DB.prepare(
      `SELECT m.*, v.colour_name, v.sku FROM stock_movements m
       JOIN product_variants v ON v.id = m.variant_id
       WHERE m.product_id = ? ORDER BY m.created_at DESC LIMIT 30`
    ).bind(id).all();

    return json({
      ok: true,
      product: {
        ...product,
        spec_groups: safeJsonParse(product.spec_groups_json, []),
        box: safeJsonParse(product.box_json, [])
      },
      variants: variants.results || [],
      images: images.results || [],
      stockMovements: movements.results || []
    });
  }

  if (match && method === 'PUT') {
    const admin = await authenticateAdmin(request, env, 'products');
    const id = decodeURIComponent(match[1]);
    const existing = await env.DB.prepare('SELECT * FROM products WHERE id = ?').bind(id).first();
    if (!existing) throw new HttpError(404, 'NOT_FOUND', 'Product not found.');

    const body = await readJsonBody(request);
    const name = body.name !== undefined ? cleanText(body.name, 160) : existing.name;
    const slug = body.slug !== undefined ? toSlug(body.slug) : existing.slug;
    const price = body.price !== undefined ? parseInt(body.price, 10) : existing.price;
    const salePrice = body.sale_price === '' || body.sale_price === null
      ? null
      : (body.sale_price !== undefined ? parseInt(body.sale_price, 10) : existing.sale_price);
    const status = body.status !== undefined ? body.status : existing.status;

    if (name.length < 2) throw new HttpError(400, 'INVALID_NAME', 'Product name is required.');
    if (!isValidSlug(slug)) throw new HttpError(400, 'INVALID_SLUG', 'Valid product slug is required.');
    if (!['draft', 'active', 'archived'].includes(status)) throw new HttpError(400, 'INVALID_STATUS', 'Invalid product status.');
    if (!Number.isFinite(price) || price < 0) throw new HttpError(400, 'INVALID_PRICE', 'Valid price is required.');
    if (salePrice !== null && (!Number.isFinite(salePrice) || salePrice < 0 || salePrice > price)) {
      throw new HttpError(400, 'INVALID_SALE_PRICE', 'Sale price must be between 0 and regular price.');
    }

    if (slug !== existing.slug) {
      const dup = await env.DB.prepare('SELECT id FROM products WHERE slug = ? AND id != ?').bind(slug, id).first();
      if (dup) throw new HttpError(409, 'SLUG_EXISTS', 'Another product already uses this slug.');
    }

    const nowIso = new Date().toISOString();
    await env.DB.prepare(
      `UPDATE products SET
        name = ?, slug = ?, short_description = ?, description = ?, price = ?, sale_price = ?,
        category_id = ?, tier_label = ?, has_ai = ?, is_pro = ?,
        spec_groups_json = ?, box_json = ?, status = ?, is_featured = ?,
        featured_rank = ?, release_order = ?, updated_at = ?
       WHERE id = ?`
    )
      .bind(
        name,
        slug,
        body.short_description !== undefined ? cleanText(body.short_description, 300) : existing.short_description,
        body.description !== undefined ? cleanText(body.description, 4000) : existing.description,
        price,
        salePrice,
        body.category_id !== undefined ? (body.category_id || null) : existing.category_id,
        body.tier_label !== undefined ? cleanText(body.tier_label, 80) : existing.tier_label,
        body.has_ai !== undefined ? (body.has_ai ? 1 : 0) : existing.has_ai,
        body.is_pro !== undefined ? (body.is_pro ? 1 : 0) : existing.is_pro,
        body.spec_groups !== undefined ? JSON.stringify(body.spec_groups) : existing.spec_groups_json,
        body.box !== undefined ? JSON.stringify(body.box) : existing.box_json,
        status,
        body.is_featured !== undefined ? (body.is_featured ? 1 : 0) : existing.is_featured,
        body.featured_rank !== undefined ? (parseInt(body.featured_rank, 10) || 99) : existing.featured_rank,
        body.release_order !== undefined ? (parseInt(body.release_order, 10) || 99) : existing.release_order,
        nowIso,
        id
      )
      .run();

    const priceNote = price !== existing.price ? ` (price ${existing.price} -> ${price})` : '';
    await logActivity(env.DB, {
      admin,
      action: 'product.update',
      resourceType: 'product',
      resourceId: id,
      summary: `Updated product "${name}"${priceNote}`,
      request
    });

    return json({ ok: true, id });
  }

  if (match && method === 'DELETE') {
    const admin = await authenticateAdmin(request, env, 'products');
    const id = decodeURIComponent(match[1]);
    const existing = await env.DB.prepare('SELECT id, name FROM products WHERE id = ?').bind(id).first();
    if (!existing) throw new HttpError(404, 'NOT_FOUND', 'Product not found.');

    const usedInOrders = await env.DB.prepare('SELECT COUNT(*) AS total FROM order_items WHERE product_id = ?').bind(id).first();
    if ((usedInOrders?.total || 0) > 0) {
      throw new HttpError(409, 'PRODUCT_HAS_ORDERS', 'Cannot delete a product linked to existing orders. Archive it instead.');
    }

    await env.DB.prepare('DELETE FROM products WHERE id = ?').bind(id).run();
    await logActivity(env.DB, {
      admin,
      action: 'product.delete',
      resourceType: 'product',
      resourceId: id,
      summary: `Deleted product "${existing.name}"`,
      request
    });
    return json({ ok: true });
  }

  // POST /api/admin/products/:id/duplicate
  match = path.match(/^\/api\/admin\/products\/([^/]+)\/duplicate$/);
  if (match && method === 'POST') {
    const admin = await authenticateAdmin(request, env, 'products');
    const sourceId = decodeURIComponent(match[1]);
    const src = await env.DB.prepare('SELECT * FROM products WHERE id = ?').bind(sourceId).first();
    if (!src) throw new HttpError(404, 'NOT_FOUND', 'Product not found.');

    const newId = generateId('prod');
    const suffix = Date.now().toString(36).slice(-4);
    const newSlug = `${src.slug}-copy-${suffix}`;
    const newName = `${src.name} (Copy)`;

    await env.DB.prepare(
      `INSERT INTO products (id, name, slug, short_description, description, price, sale_price, category_id, tier_label, has_ai, is_pro, spec_groups_json, box_json, status, is_featured, featured_rank, release_order)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'draft', 0, ?, ?)`
    )
      .bind(newId, newName, newSlug, src.short_description, src.description, src.price, src.sale_price, src.category_id, src.tier_label, src.has_ai, src.is_pro, src.spec_groups_json, src.box_json, src.featured_rank, src.release_order)
      .run();

    const vars = await env.DB.prepare('SELECT * FROM product_variants WHERE product_id = ?').bind(sourceId).all();
    for (const v of vars.results || []) {
      await env.DB.prepare(
        `INSERT INTO product_variants (id, product_id, colour_name, colour_slug, finish_label, colour_hex, sku, stock_quantity, low_stock_threshold, price_override, status, display_order, description)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
        .bind(generateId('var'), newId, v.colour_name, v.colour_slug, v.finish_label, v.colour_hex, `${v.sku}-${suffix}`.toUpperCase(), v.stock_quantity, v.low_stock_threshold, v.price_override, v.status, v.display_order, v.description)
        .run();
    }

    await logActivity(env.DB, {
      admin,
      action: 'product.duplicate',
      resourceType: 'product',
      resourceId: newId,
      summary: `Duplicated "${src.name}" into "${newName}"`,
      request
    });
    return json({ ok: true, id: newId, slug: newSlug }, 201);
  }

  // ---------------- VARIANTS ----------------
  match = path.match(/^\/api\/admin\/products\/([^/]+)\/variants$/);
  if (match && method === 'POST') {
    const admin = await authenticateAdmin(request, env, 'variants');
    const productId = decodeURIComponent(match[1]);
    const prod = await env.DB.prepare('SELECT id, name FROM products WHERE id = ?').bind(productId).first();
    if (!prod) throw new HttpError(404, 'NOT_FOUND', 'Product not found.');

    const body = await readJsonBody(request);
    const colourName = cleanText(body.colour_name, 60);
    const colourSlug = toSlug(body.colour_slug || colourName);
    const colourHex = cleanText(body.colour_hex || '#212224', 7);
    const sku = cleanText(body.sku, 64).toUpperCase();
    const stockQty = Math.max(0, parseInt(body.stock_quantity ?? 0, 10) || 0);
    const lowThresh = Math.max(0, parseInt(body.low_stock_threshold ?? 5, 10) || 5);
    const status = ['active', 'out_of_stock', 'coming_soon', 'disabled'].includes(body.status) ? body.status : 'active';

    if (!colourName || !colourSlug) throw new HttpError(400, 'INVALID_COLOUR', 'Colour name is required.');
    if (!isValidHex(colourHex)) throw new HttpError(400, 'INVALID_HEX', 'Valid 6-digit hex colour (#RRGGBB) is required.');
    if (!sku) throw new HttpError(400, 'INVALID_SKU', 'SKU is required.');

    const varId = generateId('var');
    try {
      await env.DB.prepare(
        `INSERT INTO product_variants (id, product_id, colour_name, colour_slug, finish_label, colour_hex, sku, stock_quantity, low_stock_threshold, price_override, status, display_order, description)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
        .bind(
          varId,
          productId,
          colourName,
          colourSlug,
          cleanText(body.finish_label, 80),
          colourHex,
          sku,
          stockQty,
          lowThresh,
          body.price_override !== undefined && body.price_override !== null && body.price_override !== '' ? parseInt(body.price_override, 10) : null,
          status,
          parseInt(body.display_order, 10) || 0,
          cleanText(body.description, 400)
        )
        .run();
    } catch (e) {
      throw new HttpError(409, 'VARIANT_CONFLICT', 'SKU or colour already exists for this product.');
    }

    if (stockQty > 0) {
      await env.DB.prepare(
        'INSERT INTO stock_movements (id, product_id, variant_id, delta, previous_qty, new_qty, reason, reference_type, admin_id) VALUES (?, ?, ?, ?, 0, ?, ?, ?, ?)'
      )
        .bind(generateId('stk'), productId, varId, stockQty, stockQty, 'Initial variant stock', 'manual', admin.id)
        .run();
    }

    await logActivity(env.DB, {
      admin,
      action: 'variant.create',
      resourceType: 'variant',
      resourceId: varId,
      summary: `Added variant "${colourName}" (${sku}) to "${prod.name}"`,
      request
    });
    return json({ ok: true, id: varId }, 201);
  }

  match = path.match(/^\/api\/admin\/variants\/([^/]+)$/);
  if (match && method === 'PUT') {
    const admin = await authenticateAdmin(request, env, 'variants');
    const varId = decodeURIComponent(match[1]);
    const existing = await env.DB.prepare('SELECT * FROM product_variants WHERE id = ?').bind(varId).first();
    if (!existing) throw new HttpError(404, 'NOT_FOUND', 'Variant not found.');

    const body = await readJsonBody(request);
    const nextQty = body.stock_quantity !== undefined ? Math.max(0, parseInt(body.stock_quantity, 10) || 0) : existing.stock_quantity;
    const colourHex = body.colour_hex !== undefined ? cleanText(body.colour_hex, 7) : existing.colour_hex;
    if (!isValidHex(colourHex)) throw new HttpError(400, 'INVALID_HEX', 'Valid 6-digit hex colour is required.');
    const status = body.status !== undefined ? body.status : existing.status;
    if (!['active', 'out_of_stock', 'coming_soon', 'disabled'].includes(status)) {
      throw new HttpError(400, 'INVALID_STATUS', 'Invalid variant status.');
    }

    const nowIso = new Date().toISOString();
    await env.DB.prepare(
      `UPDATE product_variants SET
        colour_name = ?, finish_label = ?, colour_hex = ?, sku = ?,
        stock_quantity = ?, low_stock_threshold = ?, price_override = ?,
        status = ?, display_order = ?, description = ?, updated_at = ?
       WHERE id = ?`
    )
      .bind(
        body.colour_name !== undefined ? cleanText(body.colour_name, 60) : existing.colour_name,
        body.finish_label !== undefined ? cleanText(body.finish_label, 80) : existing.finish_label,
        colourHex,
        body.sku !== undefined ? cleanText(body.sku, 64).toUpperCase() : existing.sku,
        nextQty,
        body.low_stock_threshold !== undefined ? Math.max(0, parseInt(body.low_stock_threshold, 10) || 0) : existing.low_stock_threshold,
        body.price_override === '' || body.price_override === null ? null : (body.price_override !== undefined ? parseInt(body.price_override, 10) : existing.price_override),
        status,
        body.display_order !== undefined ? (parseInt(body.display_order, 10) || 0) : existing.display_order,
        body.description !== undefined ? cleanText(body.description, 400) : existing.description,
        nowIso,
        varId
      )
      .run();

    if (nextQty !== existing.stock_quantity) {
      const delta = nextQty - existing.stock_quantity;
      await env.DB.prepare(
        'INSERT INTO stock_movements (id, product_id, variant_id, delta, previous_qty, new_qty, reason, reference_type, admin_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
      )
        .bind(generateId('stk'), existing.product_id, varId, delta, existing.stock_quantity, nextQty, cleanText(body.stock_reason || 'Admin stock adjustment', 200), 'manual', admin.id)
        .run();
    }

    await logActivity(env.DB, {
      admin,
      action: 'variant.update',
      resourceType: 'variant',
      resourceId: varId,
      summary: `Updated variant ${existing.sku}${nextQty !== existing.stock_quantity ? ` (stock ${existing.stock_quantity} -> ${nextQty})` : ''}`,
      request
    });
    return json({ ok: true, id: varId });
  }

  if (match && method === 'DELETE') {
    const admin = await authenticateAdmin(request, env, 'variants');
    const varId = decodeURIComponent(match[1]);
    const existing = await env.DB.prepare('SELECT id, sku FROM product_variants WHERE id = ?').bind(varId).first();
    if (!existing) throw new HttpError(404, 'NOT_FOUND', 'Variant not found.');

    const usedInOrders = await env.DB.prepare('SELECT COUNT(*) AS total FROM order_items WHERE variant_id = ?').bind(varId).first();
    if ((usedInOrders?.total || 0) > 0) {
      throw new HttpError(409, 'VARIANT_HAS_ORDERS', 'Cannot delete a variant linked to existing orders. Disable it instead.');
    }

    await env.DB.prepare('DELETE FROM product_variants WHERE id = ?').bind(varId).run();
    await logActivity(env.DB, {
      admin,
      action: 'variant.delete',
      resourceType: 'variant',
      resourceId: varId,
      summary: `Deleted variant ${existing.sku}`,
      request
    });
    return json({ ok: true });
  }

  // ---------------- PRODUCT IMAGES ----------------
  match = path.match(/^\/api\/admin\/products\/([^/]+)\/images$/);
  if (match && method === 'POST') {
    const admin = await authenticateAdmin(request, env, 'products');
    const productId = decodeURIComponent(match[1]);
    const body = await readJsonBody(request);
    const imageUrl = cleanText(body.image_url, 1000);
    const thumbUrl = cleanText(body.thumb_url || imageUrl, 1000);
    if (!imageUrl || !isSafeUrlOrPath(imageUrl) || !isSafeUrlOrPath(thumbUrl)) {
      throw new HttpError(400, 'INVALID_IMAGE_URL', 'Valid image URL is required.');
    }
    const imgId = generateId('pimg');
    await env.DB.prepare(
      'INSERT INTO product_images (id, product_id, variant_id, image_url, thumb_url, alt_text, caption, display_order) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
    )
      .bind(imgId, productId, body.variant_id || null, imageUrl, thumbUrl, cleanText(body.alt_text, 250), cleanText(body.caption, 200), parseInt(body.display_order, 10) || 0)
      .run();

    await logActivity(env.DB, {
      admin,
      action: 'product_image.add',
      resourceType: 'product',
      resourceId: productId,
      summary: `Attached product image (${imgId})`,
      request
    });
    return json({ ok: true, id: imgId }, 201);
  }

  match = path.match(/^\/api\/admin\/product-images\/([^/]+)$/);
  if (match && method === 'DELETE') {
    const admin = await authenticateAdmin(request, env, 'products');
    const imgId = decodeURIComponent(match[1]);
    await env.DB.prepare('DELETE FROM product_images WHERE id = ?').bind(imgId).run();
    await logActivity(env.DB, {
      admin,
      action: 'product_image.delete',
      resourceType: 'product_image',
      resourceId: imgId,
      summary: `Removed product image (${imgId})`,
      request
    });
    return json({ ok: true });
  }

  // ---------------- CATEGORIES & COLLECTIONS ----------------
  if (path === '/api/admin/categories' && method === 'GET') {
    await authenticateAdmin(request, env, 'categories');
    const rows = await env.DB.prepare('SELECT * FROM categories ORDER BY display_order ASC, name ASC').all();
    return json({ ok: true, items: rows.results || [] });
  }

  if (path === '/api/admin/categories' && method === 'POST') {
    const admin = await authenticateAdmin(request, env, 'categories');
    const body = await readJsonBody(request);
    const name = cleanText(body.name, 100);
    const slug = toSlug(body.slug || name);
    if (!name || !isValidSlug(slug)) throw new HttpError(400, 'INVALID_CATEGORY', 'Valid category name and slug are required.');
    const id = generateId('cat');
    await env.DB.prepare('INSERT INTO categories (id, name, slug, description, display_order, is_active) VALUES (?, ?, ?, ?, ?, ?)')
      .bind(id, name, slug, cleanText(body.description, 300), parseInt(body.display_order, 10) || 0, body.is_active === false ? 0 : 1)
      .run();
    await logActivity(env.DB, { admin, action: 'category.create', resourceType: 'category', resourceId: id, summary: `Created category "${name}"`, request });
    return json({ ok: true, id }, 201);
  }

  if (path === '/api/admin/collections' && method === 'GET') {
    await authenticateAdmin(request, env, 'collections');
    const rows = await env.DB.prepare('SELECT * FROM collections ORDER BY display_order ASC').all();
    return json({ ok: true, items: rows.results || [] });
  }

  if (path === '/api/admin/collections' && method === 'POST') {
    const admin = await authenticateAdmin(request, env, 'collections');
    const body = await readJsonBody(request);
    const title = cleanText(body.title, 120);
    const slug = toSlug(body.slug || title);
    if (!title || !isValidSlug(slug)) throw new HttpError(400, 'INVALID_COLLECTION', 'Valid collection title and slug are required.');
    const id = slug;
    await env.DB.prepare(
      'INSERT INTO collections (id, title, slug, eyebrow, description, image_url, thumb_url, shop_href, display_order, is_active) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
    )
      .bind(id, title, slug, cleanText(body.eyebrow, 80), cleanText(body.description, 400), cleanText(body.image_url, 500), cleanText(body.thumb_url, 500), cleanText(body.shop_href || 'shop.html', 200), parseInt(body.display_order, 10) || 0, body.is_active === false ? 0 : 1)
      .run();
    await logActivity(env.DB, { admin, action: 'collection.create', resourceType: 'collection', resourceId: id, summary: `Created collection "${title}"`, request });
    return json({ ok: true, id }, 201);
  }

  return null;
}
