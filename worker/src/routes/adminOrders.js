/**
 * Admin Order & Customer Management Routes
 */
import { generateId } from '../utils/crypto.js';
import { HttpError, json, parsePagination, readJsonBody, safeJsonParse } from '../utils/response.js';
import { ALLOWED_ORDER_STATUSES, cleanText } from '../utils/validation.js';
import { authenticateAdmin } from '../middleware/auth.js';
import { logActivity } from '../services/audit.js';

export async function handleAdminOrders(request, env, path, url) {
  const method = request.method.toUpperCase();

  // ---------------- ORDERS ----------------
  if (path === '/api/admin/orders' && method === 'GET') {
    await authenticateAdmin(request, env, 'orders');
    const { page, limit, offset } = parsePagination(url, 20, 100);
    const q = cleanText(url.searchParams.get('q') || '', 120);
    const status = cleanText(url.searchParams.get('status') || '', 30);
    const paymentStatus = cleanText(url.searchParams.get('paymentStatus') || '', 30);

    const where = [];
    const params = [];
    if (q) {
      where.push('(order_reference LIKE ? OR customer_name LIKE ? OR customer_email LIKE ?)');
      params.push(`%${q}%`, `%${q}%`, `%${q}%`);
    }
    if (status && ALLOWED_ORDER_STATUSES.includes(status)) {
      where.push('status = ?');
      params.push(status);
    }
    if (paymentStatus && ['pending', 'paid', 'failed', 'refunded', 'partially_refunded'].includes(paymentStatus)) {
      where.push('payment_status = ?');
      params.push(paymentStatus);
    }

    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const countRow = await env.DB.prepare(`SELECT COUNT(*) AS total FROM orders ${whereSql}`).bind(...params).first();
    const rows = await env.DB.prepare(
      `SELECT id, order_reference, customer_name, customer_email, subtotal, discount_amount, shipping_cost, total_amount, currency, status, payment_status, tracking_carrier, tracking_number, created_at
       FROM orders ${whereSql} ORDER BY created_at DESC LIMIT ? OFFSET ?`
    )
      .bind(...params, limit, offset)
      .all();

    return json({ ok: true, items: rows.results || [], pagination: { page, limit, total: countRow?.total || 0 } });
  }

  let match = path.match(/^\/api\/admin\/orders\/([^/]+)$/);
  if (match && method === 'GET') {
    await authenticateAdmin(request, env, 'orders');
    const id = decodeURIComponent(match[1]);
    const order = await env.DB.prepare('SELECT * FROM orders WHERE id = ? OR order_reference = ?').bind(id, id).first();
    if (!order) throw new HttpError(404, 'NOT_FOUND', 'Order not found.');

    const items = await env.DB.prepare('SELECT * FROM order_items WHERE order_id = ?').bind(order.id).all();
    const events = await env.DB.prepare('SELECT * FROM order_events WHERE order_id = ? ORDER BY created_at DESC').bind(order.id).all();

    return json({
      ok: true,
      order: {
        ...order,
        shipping_address: safeJsonParse(order.shipping_address_json, {})
      },
      items: (items.results || []).map((i) => ({ ...i, custom_features: safeJsonParse(i.custom_features_json, []) })),
      events: events.results || []
    });
  }

  match = path.match(/^\/api\/admin\/orders\/([^/]+)\/status$/);
  if (match && method === 'PUT') {
    const admin = await authenticateAdmin(request, env, 'orders');
    const id = decodeURIComponent(match[1]);
    const order = await env.DB.prepare('SELECT * FROM orders WHERE id = ?').bind(id).first();
    if (!order) throw new HttpError(404, 'NOT_FOUND', 'Order not found.');

    const body = await readJsonBody(request);
    const nextStatus = cleanText(body.status, 30);
    if (!ALLOWED_ORDER_STATUSES.includes(nextStatus)) {
      throw new HttpError(400, 'INVALID_STATUS', 'Invalid order status.');
    }

    const nowIso = new Date().toISOString();
    await env.DB.prepare('UPDATE orders SET status = ?, notes = ?, updated_at = ? WHERE id = ?')
      .bind(nextStatus, body.notes !== undefined ? cleanText(body.notes, 1000) : order.notes, nowIso, id)
      .run();

    // If cancelled from a non-cancelled state, restore variant stock
    if (nextStatus === 'cancelled' && order.status !== 'cancelled' && order.status !== 'refunded') {
      const items = await env.DB.prepare('SELECT product_id, variant_id, quantity FROM order_items WHERE order_id = ?').bind(id).all();
      for (const item of items.results || []) {
        const variant = await env.DB.prepare('SELECT stock_quantity FROM product_variants WHERE id = ?').bind(item.variant_id).first();
        if (variant) {
          const newQty = variant.stock_quantity + item.quantity;
          await env.DB.prepare('UPDATE product_variants SET stock_quantity = ?, updated_at = ? WHERE id = ?')
            .bind(newQty, nowIso, item.variant_id)
            .run();
          await env.DB.prepare(
            'INSERT INTO stock_movements (id, product_id, variant_id, delta, previous_qty, new_qty, reason, reference_type, reference_id, admin_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
          )
            .bind(generateId('stk'), item.product_id, item.variant_id, item.quantity, variant.stock_quantity, newQty, `Order ${order.order_reference} cancelled`, 'order', id, admin.id)
            .run();
        }
      }
    }

    await env.DB.prepare(
      'INSERT INTO order_events (id, order_id, event_type, message, actor_type, actor_id) VALUES (?, ?, ?, ?, ?, ?)'
    )
      .bind(generateId('oevt'), id, 'status_change', `Order status changed: ${order.status} -> ${nextStatus}`, 'admin', admin.id)
      .run();

    await logActivity(env.DB, {
      admin,
      action: 'order.status_update',
      resourceType: 'order',
      resourceId: id,
      summary: `Order ${order.order_reference} status: ${order.status} -> ${nextStatus}`,
      request
    });
    return json({ ok: true, id, status: nextStatus });
  }

  match = path.match(/^\/api\/admin\/orders\/([^/]+)\/tracking$/);
  if (match && method === 'PUT') {
    const admin = await authenticateAdmin(request, env, 'orders');
    const id = decodeURIComponent(match[1]);
    const order = await env.DB.prepare('SELECT * FROM orders WHERE id = ?').bind(id).first();
    if (!order) throw new HttpError(404, 'NOT_FOUND', 'Order not found.');

    const body = await readJsonBody(request);
    const carrier = cleanText(body.tracking_carrier, 120);
    const trackingNumber = cleanText(body.tracking_number, 120);
    const trackingUrl = cleanText(body.tracking_url || '', 500);

    await env.DB.prepare('UPDATE orders SET tracking_carrier = ?, tracking_number = ?, tracking_url = ?, updated_at = ? WHERE id = ?')
      .bind(carrier, trackingNumber, trackingUrl, new Date().toISOString(), id)
      .run();

    await env.DB.prepare(
      'INSERT INTO order_events (id, order_id, event_type, message, actor_type, actor_id) VALUES (?, ?, ?, ?, ?, ?)'
    )
      .bind(generateId('oevt'), id, 'tracking_updated', `Tracking updated: ${carrier} (${trackingNumber})`, 'admin', admin.id)
      .run();

    await logActivity(env.DB, {
      admin,
      action: 'order.tracking_update',
      resourceType: 'order',
      resourceId: id,
      summary: `Updated tracking for ${order.order_reference}: ${carrier} ${trackingNumber}`,
      request
    });
    return json({ ok: true, id });
  }

  // ---------------- CUSTOMERS ----------------
  if (path === '/api/admin/customers' && method === 'GET') {
    await authenticateAdmin(request, env, 'customers');
    const { page, limit, offset } = parsePagination(url, 20, 100);
    const q = cleanText(url.searchParams.get('q') || '', 120);
    const where = q ? 'WHERE c.name LIKE ? OR c.email LIKE ? OR c.phone LIKE ?' : '';
    const params = q ? [`%${q}%`, `%${q}%`, `%${q}%`] : [];

    const countRow = await env.DB.prepare(`SELECT COUNT(*) AS total FROM customers c ${where}`).bind(...params).first();
    const rows = await env.DB.prepare(
      `SELECT c.*,
        (SELECT COUNT(*) FROM orders o WHERE o.customer_id = c.id) AS order_count,
        (SELECT COALESCE(SUM(o.total_amount), 0) FROM orders o WHERE o.customer_id = c.id AND o.payment_status = 'paid') AS total_spent
       FROM customers c
       ${where}
       ORDER BY c.created_at DESC
       LIMIT ? OFFSET ?`
    )
      .bind(...params, limit, offset)
      .all();

    return json({ ok: true, items: rows.results || [], pagination: { page, limit, total: countRow?.total || 0 } });
  }

  match = path.match(/^\/api\/admin\/customers\/([^/]+)$/);
  if (match && method === 'GET') {
    await authenticateAdmin(request, env, 'customers');
    const id = decodeURIComponent(match[1]);
    const customer = await env.DB.prepare('SELECT * FROM customers WHERE id = ?').bind(id).first();
    if (!customer) throw new HttpError(404, 'NOT_FOUND', 'Customer not found.');

    const orders = await env.DB.prepare('SELECT id, order_reference, total_amount, status, payment_status, created_at FROM orders WHERE customer_id = ? ORDER BY created_at DESC').bind(id).all();
    const enquiries = await env.DB.prepare('SELECT id, subject, topic, status, created_at FROM contact_messages WHERE email = ? ORDER BY created_at DESC').bind(customer.email).all();

    return json({
      ok: true,
      customer,
      orders: orders.results || [],
      enquiries: enquiries.results || []
    });
  }

  if (match && method === 'PUT') {
    const admin = await authenticateAdmin(request, env, 'customers');
    const id = decodeURIComponent(match[1]);
    const existing = await env.DB.prepare('SELECT * FROM customers WHERE id = ?').bind(id).first();
    if (!existing) throw new HttpError(404, 'NOT_FOUND', 'Customer not found.');

    const body = await readJsonBody(request);
    const status = body.status !== undefined ? body.status : existing.status;
    if (!['active', 'blocked'].includes(status)) throw new HttpError(400, 'INVALID_STATUS', 'Invalid customer status.');

    await env.DB.prepare('UPDATE customers SET status = ?, notes = ?, updated_at = ? WHERE id = ?')
      .bind(status, body.notes !== undefined ? cleanText(body.notes, 1000) : existing.notes, new Date().toISOString(), id)
      .run();

    await logActivity(env.DB, {
      admin,
      action: 'customer.update',
      resourceType: 'customer',
      resourceId: id,
      summary: `Updated customer ${existing.email} (status: ${status})`,
      request
    });
    return json({ ok: true, id });
  }

  return null;
}
