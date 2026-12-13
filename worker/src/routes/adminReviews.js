/**
 * Admin Review Moderation Routes
 */
import { HttpError, json, parsePagination, readJsonBody } from '../utils/response.js';
import { cleanText } from '../utils/validation.js';
import { authenticateAdmin } from '../middleware/auth.js';
import { logActivity } from '../services/audit.js';

export async function handleAdminReviews(request, env, path, url) {
  const method = request.method.toUpperCase();

  if (path === '/api/admin/reviews' && method === 'GET') {
    await authenticateAdmin(request, env, 'reviews');
    const { page, limit, offset } = parsePagination(url, 20, 100);
    const status = cleanText(url.searchParams.get('status') || '', 30);
    const rating = parseInt(url.searchParams.get('rating') || '0', 10);
    const productId = cleanText(url.searchParams.get('productId') || '', 80);
    const q = cleanText(url.searchParams.get('q') || '', 120);
    const dateFrom = cleanText(url.searchParams.get('dateFrom') || '', 30);
    const dateTo = cleanText(url.searchParams.get('dateTo') || '', 30);

    const where = [];
    const params = [];
    if (status && ['pending', 'approved', 'rejected', 'flagged'].includes(status)) {
      where.push('r.status = ?');
      params.push(status);
    }
    if (rating >= 1 && rating <= 5) {
      where.push('r.rating = ?');
      params.push(rating);
    }
    if (productId) {
      where.push('r.product_id = ?');
      params.push(productId);
    }
    if (q) {
      where.push('(r.customer_name LIKE ? OR r.title LIKE ? OR r.comment LIKE ? OR r.customer_email LIKE ?)');
      params.push(`%${q}%`, `%${q}%`, `%${q}%`, `%${q}%`);
    }
    if (dateFrom) {
      where.push('r.created_at >= ?');
      params.push(dateFrom);
    }
    if (dateTo) {
      where.push('r.created_at <= ?');
      params.push(dateTo + 'T23:59:59.999Z');
    }

    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const countRow = await env.DB.prepare(`SELECT COUNT(*) AS total FROM reviews r ${whereSql}`).bind(...params).first();
    const rows = await env.DB.prepare(
      `SELECT r.*, p.name AS product_name, p.slug AS product_slug
       FROM reviews r
       LEFT JOIN products p ON p.id = r.product_id
       ${whereSql}
       ORDER BY r.created_at DESC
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

  let match = path.match(/^\/api\/admin\/reviews\/([^/]+)$/);
  if (match && method === 'GET') {
    await authenticateAdmin(request, env, 'reviews');
    const id = decodeURIComponent(match[1]);
    const review = await env.DB.prepare(
      `SELECT r.*, p.name AS product_name FROM reviews r LEFT JOIN products p ON p.id = r.product_id WHERE r.id = ?`
    ).bind(id).first();
    if (!review) throw new HttpError(404, 'NOT_FOUND', 'Review not found.');
    const images = await env.DB.prepare('SELECT * FROM review_images WHERE review_id = ?').bind(id).all();
    return json({ ok: true, review, images: images.results || [] });
  }

  if (match && method === 'DELETE') {
    const admin = await authenticateAdmin(request, env, 'reviews');
    const id = decodeURIComponent(match[1]);
    const existing = await env.DB.prepare('SELECT id, title, customer_name FROM reviews WHERE id = ?').bind(id).first();
    if (!existing) throw new HttpError(404, 'NOT_FOUND', 'Review not found.');
    await env.DB.prepare('DELETE FROM reviews WHERE id = ?').bind(id).run();
    await logActivity(env.DB, {
      admin,
      action: 'review.delete',
      resourceType: 'review',
      resourceId: id,
      summary: `Deleted review "${existing.title}" by ${existing.customer_name}`,
      request
    });
    return json({ ok: true });
  }

  match = path.match(/^\/api\/admin\/reviews\/([^/]+)\/(approve|reject|flag)$/);
  if (match && method === 'POST') {
    const admin = await authenticateAdmin(request, env, 'reviews');
    const id = decodeURIComponent(match[1]);
    const action = match[2];
    const nextStatus = action === 'approve' ? 'approved' : action === 'reject' ? 'rejected' : 'flagged';

    const existing = await env.DB.prepare('SELECT id, title, status FROM reviews WHERE id = ?').bind(id).first();
    if (!existing) throw new HttpError(404, 'NOT_FOUND', 'Review not found.');

    const nowIso = new Date().toISOString();
    await env.DB.prepare(
      `UPDATE reviews SET status = ?, approved_by = ?, approved_at = ?, updated_at = ? WHERE id = ?`
    )
      .bind(
        nextStatus,
        nextStatus === 'approved' ? admin.id : null,
        nextStatus === 'approved' ? nowIso : null,
        nowIso,
        id
      )
      .run();

    await logActivity(env.DB, {
      admin,
      action: `review.${action}`,
      resourceType: 'review',
      resourceId: id,
      summary: `Changed review "${existing.title}" status: ${existing.status} -> ${nextStatus}`,
      request
    });
    return json({ ok: true, id, status: nextStatus });
  }

  match = path.match(/^\/api\/admin\/reviews\/([^/]+)\/reply$/);
  if (match && method === 'POST') {
    const admin = await authenticateAdmin(request, env, 'reviews');
    const id = decodeURIComponent(match[1]);
    const body = await readJsonBody(request);
    const reply = cleanText(body.reply, 2000);
    if (!reply) throw new HttpError(400, 'INVALID_REPLY', 'Reply text is required.');

    const existing = await env.DB.prepare('SELECT id, title FROM reviews WHERE id = ?').bind(id).first();
    if (!existing) throw new HttpError(404, 'NOT_FOUND', 'Review not found.');

    const nowIso = new Date().toISOString();
    await env.DB.prepare('UPDATE reviews SET admin_reply = ?, replied_by = ?, replied_at = ?, updated_at = ? WHERE id = ?')
      .bind(reply, admin.id, nowIso, nowIso, id)
      .run();

    await logActivity(env.DB, {
      admin,
      action: 'review.reply',
      resourceType: 'review',
      resourceId: id,
      summary: `Replied to review "${existing.title}"`,
      request
    });
    return json({ ok: true, id, admin_reply: reply });
  }

  return null;
}
