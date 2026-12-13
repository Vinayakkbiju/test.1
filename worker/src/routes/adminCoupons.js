/**
 * Admin Coupons & Discounts Management Routes
 */
import { generateId } from '../utils/crypto.js';
import { HttpError, json, parsePagination, readJsonBody, safeJsonParse } from '../utils/response.js';
import { cleanText } from '../utils/validation.js';
import { authenticateAdmin } from '../middleware/auth.js';
import { logActivity } from '../services/audit.js';

export async function handleAdminCoupons(request, env, path, url) {
  const method = request.method.toUpperCase();

  if (path === '/api/admin/coupons' && method === 'GET') {
    await authenticateAdmin(request, env, 'coupons');
    const { page, limit, offset } = parsePagination(url, 20, 100);
    const countRow = await env.DB.prepare('SELECT COUNT(*) AS total FROM coupons').first();
    const rows = await env.DB.prepare('SELECT * FROM coupons ORDER BY created_at DESC LIMIT ? OFFSET ?').bind(limit, offset).all();
    return json({
      ok: true,
      items: (rows.results || []).map((c) => ({
        ...c,
        applicable_product_ids: safeJsonParse(c.applicable_product_ids_json, []),
        applicable_collection_ids: safeJsonParse(c.applicable_collection_ids_json, [])
      })),
      pagination: { page, limit, total: countRow?.total || 0 }
    });
  }

  if (path === '/api/admin/coupons' && method === 'POST') {
    const admin = await authenticateAdmin(request, env, 'coupons');
    const body = await readJsonBody(request);
    const code = cleanText(body.code, 40).toUpperCase().replace(/[^A-Z0-9_-]/g, '');
    const discountType = body.discount_type;
    const discountValue = parseInt(body.discount_value, 10);

    if (code.length < 3) throw new HttpError(400, 'INVALID_CODE', 'Coupon code must be at least 3 alphanumeric characters.');
    if (!['percentage', 'fixed'].includes(discountType)) throw new HttpError(400, 'INVALID_TYPE', 'Discount type must be percentage or fixed.');
    if (!Number.isFinite(discountValue) || discountValue <= 0) throw new HttpError(400, 'INVALID_VALUE', 'Discount value must be positive.');
    if (discountType === 'percentage' && discountValue > 100) throw new HttpError(400, 'INVALID_PERCENTAGE', 'Percentage discount cannot exceed 100%.');

    const dup = await env.DB.prepare('SELECT id FROM coupons WHERE code = ?').bind(code).first();
    if (dup) throw new HttpError(409, 'CODE_EXISTS', 'A coupon with this code already exists.');

    const id = generateId('cpn');
    await env.DB.prepare(
      `INSERT INTO coupons (id, code, description, discount_type, discount_value, min_order_value, max_discount, usage_limit, per_customer_limit, applicable_product_ids_json, applicable_collection_ids_json, start_at, end_at, is_active)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
      .bind(
        id,
        code,
        cleanText(body.description, 300),
        discountType,
        discountValue,
        Math.max(0, parseInt(body.min_order_value || 0, 10) || 0),
        body.max_discount ? parseInt(body.max_discount, 10) : null,
        body.usage_limit ? parseInt(body.usage_limit, 10) : null,
        body.per_customer_limit ? parseInt(body.per_customer_limit, 10) : 1,
        JSON.stringify(Array.isArray(body.applicable_product_ids) ? body.applicable_product_ids : []),
        JSON.stringify(Array.isArray(body.applicable_collection_ids) ? body.applicable_collection_ids : []),
        body.start_at ? cleanText(body.start_at, 40) : null,
        body.end_at ? cleanText(body.end_at, 40) : null,
        body.is_active === false ? 0 : 1
      )
      .run();

    await logActivity(env.DB, {
      admin,
      action: 'coupon.create',
      resourceType: 'coupon',
      resourceId: id,
      summary: `Created coupon ${code} (${discountType} ${discountValue})`,
      request
    });
    return json({ ok: true, id, code }, 201);
  }

  const match = path.match(/^\/api\/admin\/coupons\/([^/]+)$/);
  if (match && method === 'PUT') {
    const admin = await authenticateAdmin(request, env, 'coupons');
    const id = decodeURIComponent(match[1]);
    const existing = await env.DB.prepare('SELECT * FROM coupons WHERE id = ?').bind(id).first();
    if (!existing) throw new HttpError(404, 'NOT_FOUND', 'Coupon not found.');

    const body = await readJsonBody(request);
    const discountType = body.discount_type !== undefined ? body.discount_type : existing.discount_type;
    const discountValue = body.discount_value !== undefined ? parseInt(body.discount_value, 10) : existing.discount_value;
    if (!['percentage', 'fixed'].includes(discountType)) throw new HttpError(400, 'INVALID_TYPE', 'Invalid discount type.');
    if (!Number.isFinite(discountValue) || discountValue <= 0) throw new HttpError(400, 'INVALID_VALUE', 'Discount value must be positive.');
    if (discountType === 'percentage' && discountValue > 100) throw new HttpError(400, 'INVALID_PERCENTAGE', 'Percentage discount cannot exceed 100%.');

    await env.DB.prepare(
      `UPDATE coupons SET description = ?, discount_type = ?, discount_value = ?, min_order_value = ?, max_discount = ?, usage_limit = ?, per_customer_limit = ?, start_at = ?, end_at = ?, is_active = ?, updated_at = ? WHERE id = ?`
    )
      .bind(
        body.description !== undefined ? cleanText(body.description, 300) : existing.description,
        discountType,
        discountValue,
        body.min_order_value !== undefined ? Math.max(0, parseInt(body.min_order_value, 10) || 0) : existing.min_order_value,
        body.max_discount !== undefined ? (body.max_discount ? parseInt(body.max_discount, 10) : null) : existing.max_discount,
        body.usage_limit !== undefined ? (body.usage_limit ? parseInt(body.usage_limit, 10) : null) : existing.usage_limit,
        body.per_customer_limit !== undefined ? (body.per_customer_limit ? parseInt(body.per_customer_limit, 10) : null) : existing.per_customer_limit,
        body.start_at !== undefined ? (body.start_at ? cleanText(body.start_at, 40) : null) : existing.start_at,
        body.end_at !== undefined ? (body.end_at ? cleanText(body.end_at, 40) : null) : existing.end_at,
        body.is_active !== undefined ? (body.is_active ? 1 : 0) : existing.is_active,
        new Date().toISOString(),
        id
      )
      .run();

    await logActivity(env.DB, {
      admin,
      action: 'coupon.update',
      resourceType: 'coupon',
      resourceId: id,
      summary: `Updated coupon ${existing.code}`,
      request
    });
    return json({ ok: true, id });
  }

  if (match && method === 'DELETE') {
    const admin = await authenticateAdmin(request, env, 'coupons');
    const id = decodeURIComponent(match[1]);
    const existing = await env.DB.prepare('SELECT id, code FROM coupons WHERE id = ?').bind(id).first();
    if (!existing) throw new HttpError(404, 'NOT_FOUND', 'Coupon not found.');
    await env.DB.prepare('DELETE FROM coupons WHERE id = ?').bind(id).run();
    await logActivity(env.DB, {
      admin,
      action: 'coupon.delete',
      resourceType: 'coupon',
      resourceId: id,
      summary: `Deleted coupon ${existing.code}`,
      request
    });
    return json({ ok: true });
  }

  return null;
}
