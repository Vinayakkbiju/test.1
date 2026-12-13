/**
 * Admin Analytics, R2 Media Upload, Store Settings, Admin Users & Activity Logs
 */
import { generateId, hashPassword } from '../utils/crypto.js';
import { HttpError, json, parsePagination, readJsonBody, safeJsonParse } from '../utils/response.js';
import { ALLOWED_ROLES, cleanText, isValidEmail } from '../utils/validation.js';
import { authenticateAdmin } from '../middleware/auth.js';
import { logActivity } from '../services/audit.js';

const ALLOWED_IMAGE_TYPES = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/avif': 'avif'
};
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB

function verifyImageMagicBytes(bytes, mimeType) {
  if (bytes.length < 12) return false;
  if (mimeType === 'image/jpeg') {
    return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  }
  if (mimeType === 'image/png') {
    return bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47;
  }
  if (mimeType === 'image/webp') {
    return (
      bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 &&
      bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50
    );
  }
  if (mimeType === 'image/avif') {
    return bytes[4] === 0x66 && bytes[5] === 0x74 && bytes[6] === 0x79 && bytes[7] === 0x70;
  }
  return false;
}

export async function handleAdminSystem(request, env, path, url) {
  const method = request.method.toUpperCase();

  // ---------------- MEDIA UPLOAD (R2) ----------------
  if (path === '/api/admin/media/upload' && method === 'POST') {
    const admin = await authenticateAdmin(request, env, 'media');
    if (!env.MEDIA_BUCKET) {
      throw new HttpError(500, 'R2_NOT_CONFIGURED', 'R2 MEDIA_BUCKET binding is not configured.');
    }

    const formData = await request.formData();
    const file = formData.get('file');
    const folder = cleanText(formData.get('folder') || 'general', 40).replace(/[^a-z0-9_-]/gi, '') || 'general';

    if (!file || typeof file === 'string') {
      throw new HttpError(400, 'MISSING_FILE', 'Image file is required.');
    }
    if (!ALLOWED_IMAGE_TYPES[file.type]) {
      throw new HttpError(400, 'INVALID_FILE_TYPE', 'Only JPEG, PNG, WEBP, and AVIF images are allowed.');
    }
    if (file.size <= 0 || file.size > MAX_UPLOAD_BYTES) {
      throw new HttpError(400, 'INVALID_FILE_SIZE', 'Image must be between 1 byte and 5 MB.');
    }

    const arrayBuffer = await file.arrayBuffer();
    const bytes = new Uint8Array(arrayBuffer);
    if (!verifyImageMagicBytes(bytes, file.type)) {
      throw new HttpError(400, 'INVALID_IMAGE_CONTENT', 'Uploaded file content does not match its declared image type.');
    }

    const ext = ALLOWED_IMAGE_TYPES[file.type];
    const assetId = generateId('img');
    const objectKey = `${folder}/${assetId}.${ext}`;

    await env.MEDIA_BUCKET.put(objectKey, arrayBuffer, {
      httpMetadata: {
        contentType: file.type,
        cacheControl: 'public, max-age=31536000, immutable'
      }
    });

    const publicUrl = `${env.PUBLIC_MEDIA_PREFIX || '/media'}/${objectKey}`;
    await env.DB.prepare(
      'INSERT INTO media_assets (id, object_key, public_url, content_type, byte_size, folder, uploaded_by) VALUES (?, ?, ?, ?, ?, ?, ?)'
    )
      .bind(assetId, objectKey, publicUrl, file.type, file.size, folder, admin.id)
      .run();

    await logActivity(env.DB, {
      admin,
      action: 'media.upload',
      resourceType: 'media',
      resourceId: assetId,
      summary: `Uploaded image ${objectKey} (${file.size} bytes)`,
      request
    });

    return json({ ok: true, asset: { id: assetId, object_key: objectKey, public_url: publicUrl, content_type: file.type, byte_size: file.size } }, 201);
  }

  if (path === '/api/admin/media' && method === 'GET') {
    await authenticateAdmin(request, env, 'media');
    const { page, limit, offset } = parsePagination(url, 30, 100);
    const rows = await env.DB.prepare('SELECT * FROM media_assets ORDER BY created_at DESC LIMIT ? OFFSET ?').bind(limit, offset).all();
    return json({ ok: true, items: rows.results || [], pagination: { page, limit } });
  }

  let match = path.match(/^\/api\/admin\/media\/([^/]+)$/);
  if (match && method === 'DELETE') {
    const admin = await authenticateAdmin(request, env, 'media');
    const id = decodeURIComponent(match[1]);
    const asset = await env.DB.prepare('SELECT * FROM media_assets WHERE id = ?').bind(id).first();
    if (!asset) throw new HttpError(404, 'NOT_FOUND', 'Media asset not found.');
    if (env.MEDIA_BUCKET) {
      await env.MEDIA_BUCKET.delete(asset.object_key);
    }
    await env.DB.prepare('DELETE FROM media_assets WHERE id = ?').bind(id).run();
    await logActivity(env.DB, {
      admin,
      action: 'media.delete',
      resourceType: 'media',
      resourceId: id,
      summary: `Deleted media asset ${asset.object_key}`,
      request
    });
    return json({ ok: true });
  }

  // ---------------- ANALYTICS ----------------
  if (path === '/api/admin/analytics/overview' && method === 'GET') {
    await authenticateAdmin(request, env, 'analytics.read');

    const [
      revRow,
      orderCounts,
      custRow,
      prodRow,
      lowStockRows,
      pendingRevRow,
      recentOrders,
      recentReviews,
      recentActivity,
      topProducts
    ] = await Promise.all([
      env.DB.prepare(
        `SELECT
           COALESCE(SUM(CASE WHEN payment_status = 'paid' THEN total_amount ELSE 0 END), 0) AS paid_revenue,
           COALESCE(SUM(CASE WHEN payment_status = 'pending' AND status != 'cancelled' THEN total_amount ELSE 0 END), 0) AS pending_revenue,
           COALESCE(SUM(CASE WHEN payment_status IN ('refunded', 'partially_refunded') THEN total_amount ELSE 0 END), 0) AS refunded_amount,
           COALESCE(AVG(CASE WHEN payment_status = 'paid' THEN total_amount END), 0) AS avg_order_value
         FROM orders`
      ).first(),
      env.DB.prepare(
        `SELECT
           COUNT(*) AS total_orders,
           SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) AS pending_orders,
           SUM(CASE WHEN status IN ('confirmed', 'processing') THEN 1 ELSE 0 END) AS processing_orders,
           SUM(CASE WHEN status = 'shipped' THEN 1 ELSE 0 END) AS shipped_orders,
           SUM(CASE WHEN status = 'delivered' THEN 1 ELSE 0 END) AS delivered_orders,
           SUM(CASE WHEN status = 'cancelled' THEN 1 ELSE 0 END) AS cancelled_orders
         FROM orders`
      ).first(),
      env.DB.prepare('SELECT COUNT(*) AS total_customers FROM customers').first(),
      env.DB.prepare(`SELECT COUNT(*) AS active_products FROM products WHERE status = 'active'`).first(),
      env.DB.prepare(
        `SELECT v.id, v.product_id, p.name AS product_name, v.colour_name, v.sku, v.stock_quantity, v.low_stock_threshold
         FROM product_variants v
         JOIN products p ON p.id = v.product_id
         WHERE v.status = 'active' AND v.stock_quantity <= v.low_stock_threshold
         ORDER BY v.stock_quantity ASC LIMIT 20`
      ).all(),
      env.DB.prepare(`SELECT COUNT(*) AS pending_reviews FROM reviews WHERE status = 'pending'`).first(),
      env.DB.prepare('SELECT id, order_reference, customer_name, total_amount, status, payment_status, created_at FROM orders ORDER BY created_at DESC LIMIT 6').all(),
      env.DB.prepare('SELECT r.id, r.customer_name, r.rating, r.title, r.status, r.created_at, p.name AS product_name FROM reviews r LEFT JOIN products p ON p.id = r.product_id ORDER BY r.created_at DESC LIMIT 6').all(),
      env.DB.prepare('SELECT id, admin_email, admin_role, action, resource_type, summary, created_at FROM activity_logs ORDER BY created_at DESC LIMIT 8').all(),
      env.DB.prepare(
        `SELECT oi.product_id, oi.product_name, SUM(oi.quantity) AS units_sold, SUM(oi.line_total) AS revenue
         FROM order_items oi
         JOIN orders o ON o.id = oi.order_id
         WHERE o.payment_status = 'paid'
         GROUP BY oi.product_id, oi.product_name
         ORDER BY units_sold DESC LIMIT 5`
      ).all()
    ]);

    return json({
      ok: true,
      kpis: {
        paidRevenue: revRow?.paid_revenue || 0,
        pendingRevenue: revRow?.pending_revenue || 0,
        refundedAmount: revRow?.refunded_amount || 0,
        avgOrderValue: Math.round(revRow?.avg_order_value || 0),
        totalOrders: orderCounts?.total_orders || 0,
        pendingOrders: orderCounts?.pending_orders || 0,
        cancelledOrders: orderCounts?.cancelled_orders || 0,
        totalCustomers: custRow?.total_customers || 0,
        activeProducts: prodRow?.active_products || 0,
        lowStockCount: (lowStockRows.results || []).length,
        pendingReviews: pendingRevRow?.pending_reviews || 0
      },
      lowStockVariants: lowStockRows.results || [],
      recentOrders: recentOrders.results || [],
      recentReviews: recentReviews.results || [],
      recentActivity: recentActivity.results || [],
      topProducts: topProducts.results || []
    });
  }

  if (path === '/api/admin/analytics/sales' && method === 'GET') {
    await authenticateAdmin(request, env, 'analytics.read');
    const dateFrom = cleanText(url.searchParams.get('from') || '', 30);
    const dateTo = cleanText(url.searchParams.get('to') || '', 30);
    const groupBy = url.searchParams.get('groupBy') === 'month' ? 'month' : 'day';
    const format = url.searchParams.get('format') || 'json';

    const where = [];
    const params = [];
    if (dateFrom) {
      where.push('created_at >= ?');
      params.push(dateFrom);
    }
    if (dateTo) {
      where.push('created_at <= ?');
      params.push(dateTo + 'T23:59:59.999Z');
    }
    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const bucketExpr = groupBy === 'month' ? "substr(created_at, 1, 7)" : "substr(created_at, 1, 10)";

    const rows = await env.DB.prepare(
      `SELECT ${bucketExpr} AS period,
        COUNT(*) AS orders_count,
        COALESCE(SUM(CASE WHEN payment_status = 'paid' THEN total_amount ELSE 0 END), 0) AS paid_revenue,
        COALESCE(SUM(CASE WHEN payment_status = 'pending' AND status != 'cancelled' THEN total_amount ELSE 0 END), 0) AS pending_revenue,
        COALESCE(SUM(CASE WHEN status = 'cancelled' THEN 1 ELSE 0 END), 0) AS cancelled_count,
        COALESCE(SUM(CASE WHEN payment_status IN ('refunded', 'partially_refunded') THEN total_amount ELSE 0 END), 0) AS refunded_amount
       FROM orders
       ${whereSql}
       GROUP BY period
       ORDER BY period ASC`
    ).bind(...params).all();

    const byStatus = await env.DB.prepare(
      `SELECT status, COUNT(*) AS count, COALESCE(SUM(total_amount), 0) AS amount FROM orders ${whereSql} GROUP BY status`
    ).bind(...params).all();

    const couponUsage = await env.DB.prepare(
      `SELECT code, usage_count, discount_type, discount_value FROM coupons ORDER BY usage_count DESC LIMIT 20`
    ).all();

    if (format === 'csv') {
      const header = 'Period,Orders,Paid Revenue,Pending Revenue,Cancelled Orders,Refunded Amount\n';
      const csvRows = (rows.results || []).map((r) => `${r.period},${r.orders_count},${r.paid_revenue},${r.pending_revenue},${r.cancelled_count},${r.refunded_amount}`).join('\n');
      return new Response(header + csvRows, {
        headers: {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': 'attachment; filename="keywear-sales-report.csv"'
        }
      });
    }

    return json({
      ok: true,
      series: rows.results || [],
      ordersByStatus: byStatus.results || [],
      couponUsage: couponUsage.results || []
    });
  }

  if (path === '/api/admin/analytics/products' && method === 'GET') {
    await authenticateAdmin(request, env, 'analytics.read');
    const [topVariants, lowStock, wishlistProducts, wishlistVariants] = await Promise.all([
      env.DB.prepare(
        `SELECT oi.variant_id, oi.product_name, oi.variant_colour, oi.sku, SUM(oi.quantity) AS units_sold, SUM(oi.line_total) AS revenue
         FROM order_items oi
         JOIN orders o ON o.id = oi.order_id
         WHERE o.payment_status = 'paid'
         GROUP BY oi.variant_id, oi.product_name, oi.variant_colour, oi.sku
         ORDER BY units_sold DESC LIMIT 20`
      ).all(),
      env.DB.prepare(
        `SELECT v.id, p.name AS product_name, v.colour_name, v.sku, v.stock_quantity, v.low_stock_threshold
         FROM product_variants v JOIN products p ON p.id = v.product_id
         WHERE v.stock_quantity <= v.low_stock_threshold ORDER BY v.stock_quantity ASC`
      ).all(),
      env.DB.prepare(
        `SELECT w.product_id, p.name AS product_name, COUNT(*) AS wishlist_count
         FROM wishlists w JOIN products p ON p.id = w.product_id
         GROUP BY w.product_id, p.name ORDER BY wishlist_count DESC LIMIT 10`
      ).all(),
      env.DB.prepare(
        `SELECT w.variant_id, p.name AS product_name, v.colour_name, v.colour_hex, COUNT(*) AS wishlist_count
         FROM wishlists w
         JOIN products p ON p.id = w.product_id
         JOIN product_variants v ON v.id = w.variant_id
         GROUP BY w.variant_id, p.name, v.colour_name, v.colour_hex ORDER BY wishlist_count DESC LIMIT 10`
      ).all()
    ]);

    return json({
      ok: true,
      bestSellingVariants: topVariants.results || [],
      lowStockReport: lowStock.results || [],
      wishlists: {
        topProducts: wishlistProducts.results || [],
        topVariants: wishlistVariants.results || []
      }
    });
  }

  if (path === '/api/admin/analytics/reviews' && method === 'GET') {
    await authenticateAdmin(request, env, 'analytics.read');
    const dist = await env.DB.prepare(
      `SELECT rating, COUNT(*) AS count FROM reviews WHERE status = 'approved' GROUP BY rating ORDER BY rating DESC`
    ).all();
    const byStatus = await env.DB.prepare(
      `SELECT status, COUNT(*) AS count FROM reviews GROUP BY status`
    ).all();
    return json({
      ok: true,
      ratingDistribution: dist.results || [],
      statusBreakdown: byStatus.results || []
    });
  }

  // ---------------- ADMIN USERS (SUPER ADMIN ONLY) ----------------
  if (path === '/api/admin/users' && method === 'GET') {
    await authenticateAdmin(request, env, '*');
    const rows = await env.DB.prepare(
      'SELECT id, email, name, role, status, failed_login_attempts, locked_until, created_at, updated_at, last_login_at FROM administrators ORDER BY created_at ASC'
    ).all();
    return json({ ok: true, items: rows.results || [] });
  }

  if (path === '/api/admin/users' && method === 'POST') {
    const admin = await authenticateAdmin(request, env, '*');
    const body = await readJsonBody(request);
    const email = cleanText(body.email, 254).toLowerCase();
    const name = cleanText(body.name, 120);
    const role = cleanText(body.role, 40);
    const password = String(body.password || '');

    if (!isValidEmail(email)) throw new HttpError(400, 'INVALID_EMAIL', 'Valid email is required.');
    if (name.length < 2) throw new HttpError(400, 'INVALID_NAME', 'Name is required.');
    if (!ALLOWED_ROLES.includes(role)) throw new HttpError(400, 'INVALID_ROLE', 'Invalid administrator role.');
    if (password.length < 10) throw new HttpError(400, 'WEAK_PASSWORD', 'Password must be at least 10 characters.');

    const dup = await env.DB.prepare('SELECT id FROM administrators WHERE email = ?').bind(email).first();
    if (dup) throw new HttpError(409, 'EMAIL_EXISTS', 'An administrator with this email already exists.');

    const newId = generateId('adm');
    const pwHash = await hashPassword(password);
    await env.DB.prepare('INSERT INTO administrators (id, email, name, password_hash, role, status) VALUES (?, ?, ?, ?, ?, ?)')
      .bind(newId, email, name, pwHash, role, 'active')
      .run();

    await logActivity(env.DB, {
      admin,
      action: 'admin_user.create',
      resourceType: 'administrator',
      resourceId: newId,
      summary: `Created administrator ${email} with role ${role}`,
      request
    });
    return json({ ok: true, id: newId }, 201);
  }

  match = path.match(/^\/api\/admin\/users\/([^/]+)$/);
  if (match && method === 'PUT') {
    const admin = await authenticateAdmin(request, env, '*');
    const targetId = decodeURIComponent(match[1]);
    const existing = await env.DB.prepare('SELECT id, email, name, role, status FROM administrators WHERE id = ?').bind(targetId).first();
    if (!existing) throw new HttpError(404, 'NOT_FOUND', 'Administrator not found.');

    const body = await readJsonBody(request);
    const nextRole = body.role !== undefined ? body.role : existing.role;
    const nextStatus = body.status !== undefined ? body.status : existing.status;

    if (!ALLOWED_ROLES.includes(nextRole)) throw new HttpError(400, 'INVALID_ROLE', 'Invalid role.');
    if (!['active', 'disabled'].includes(nextStatus)) throw new HttpError(400, 'INVALID_STATUS', 'Invalid status.');
    if (targetId === admin.id && nextStatus === 'disabled') {
      throw new HttpError(400, 'CANNOT_DISABLE_SELF', 'You cannot disable your own active account.');
    }

    const nowIso = new Date().toISOString();
    let pwSql = '';
    const binds = [
      body.name !== undefined ? cleanText(body.name, 120) : existing.name,
      nextRole,
      nextStatus,
      nowIso
    ];

    if (body.password) {
      if (String(body.password).length < 10) throw new HttpError(400, 'WEAK_PASSWORD', 'Password must be at least 10 characters.');
      pwSql = ', password_hash = ?, failed_login_attempts = 0, locked_until = NULL';
      binds.push(await hashPassword(String(body.password)));
    }
    binds.push(targetId);

    await env.DB.prepare(`UPDATE administrators SET name = ?, role = ?, status = ?, updated_at = ?${pwSql} WHERE id = ?`)
      .bind(...binds)
      .run();

    if (nextStatus === 'disabled') {
      await env.DB.prepare('DELETE FROM admin_sessions WHERE admin_id = ?').bind(targetId).run();
    }

    await logActivity(env.DB, {
      admin,
      action: 'admin_user.update',
      resourceType: 'administrator',
      resourceId: targetId,
      summary: `Updated administrator ${existing.email} (role: ${nextRole}, status: ${nextStatus})`,
      request
    });
    return json({ ok: true, id: targetId });
  }

  // ---------------- STORE SETTINGS (SUPER ADMIN ONLY) ----------------
  if (path === '/api/admin/settings' && method === 'GET') {
    await authenticateAdmin(request, env, '*');
    const rows = await env.DB.prepare('SELECT key, value_json, updated_at FROM site_settings').all();
    const settings = {};
    for (const r of rows.results || []) {
      settings[r.key] = safeJsonParse(r.value_json, {});
    }
    return json({ ok: true, settings });
  }

  match = path.match(/^\/api\/admin\/settings\/([^/]+)$/);
  if (match && method === 'PUT') {
    const admin = await authenticateAdmin(request, env, '*');
    const key = cleanText(decodeURIComponent(match[1]), 60);
    if (!['store', 'shipping', 'tax', 'payment', 'social'].includes(key)) {
      throw new HttpError(400, 'INVALID_SETTING_KEY', 'Unsupported settings group.');
    }
    const body = await readJsonBody(request);
    // Never allow enabling payment gateway without real configuration
    if (key === 'payment' && body.configured === true && (!body.provider || body.provider === 'none')) {
      throw new HttpError(400, 'INVALID_PAYMENT_CONFIG', 'Select a valid payment provider before marking as configured.');
    }

    const nowIso = new Date().toISOString();
    await env.DB.prepare(
      'INSERT INTO site_settings (key, value_json, updated_by, updated_at) VALUES (?, ?, ?, ?) ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_by = excluded.updated_by, updated_at = excluded.updated_at'
    )
      .bind(key, JSON.stringify(body), admin.id, nowIso)
      .run();

    await logActivity(env.DB, {
      admin,
      action: 'settings.update',
      resourceType: 'site_settings',
      resourceId: key,
      summary: `Updated "${key}" store settings`,
      request
    });
    return json({ ok: true, key });
  }

  // ---------------- ACTIVITY LOGS ----------------
  if (path === '/api/admin/activity-logs' && method === 'GET') {
    await authenticateAdmin(request, env, '*');
    const { page, limit, offset } = parsePagination(url, 30, 100);
    const resourceType = cleanText(url.searchParams.get('resourceType') || '', 60);
    const where = resourceType ? 'WHERE resource_type = ?' : '';
    const params = resourceType ? [resourceType] : [];
    const countRow = await env.DB.prepare(`SELECT COUNT(*) AS total FROM activity_logs ${where}`).bind(...params).first();
    const rows = await env.DB.prepare(`SELECT * FROM activity_logs ${where} ORDER BY created_at DESC LIMIT ? OFFSET ?`)
      .bind(...params, limit, offset)
      .all();
    return json({ ok: true, items: rows.results || [], pagination: { page, limit, total: countRow?.total || 0 } });
  }

  return null;
}
