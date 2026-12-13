/**
 * Admin Homepage CMS, Banners, Content Pages & Contact Messages Routes
 */
import { generateId } from '../utils/crypto.js';
import { HttpError, json, parsePagination, readJsonBody, safeJsonParse } from '../utils/response.js';
import { ALLOWED_SECTION_TYPES, cleanText, isSafeUrlOrPath, stripDangerousHtml } from '../utils/validation.js';
import { authenticateAdmin } from '../middleware/auth.js';
import { logActivity } from '../services/audit.js';

export async function handleAdminCms(request, env, path, url) {
  const method = request.method.toUpperCase();

  // ---------------- BANNERS ----------------
  if (path === '/api/admin/banners' && method === 'GET') {
    await authenticateAdmin(request, env, 'banners');
    const rows = await env.DB.prepare('SELECT * FROM banners ORDER BY display_order ASC, created_at DESC').all();
    return json({ ok: true, items: rows.results || [] });
  }

  if (path === '/api/admin/banners' && method === 'POST') {
    const admin = await authenticateAdmin(request, env, 'banners');
    const body = await readJsonBody(request);
    const title = cleanText(body.title, 160);
    const desktopUrl = cleanText(body.desktop_image_url, 1000);
    const mobileUrl = cleanText(body.mobile_image_url || '', 1000);
    const buttonUrl = cleanText(body.button_url || '', 500);
    const status = ['draft', 'published', 'disabled'].includes(body.status) ? body.status : 'draft';

    if (!title) throw new HttpError(400, 'INVALID_TITLE', 'Banner headline is required.');
    if (!desktopUrl || !isSafeUrlOrPath(desktopUrl)) throw new HttpError(400, 'INVALID_IMAGE_URL', 'Valid desktop image URL is required.');
    if (mobileUrl && !isSafeUrlOrPath(mobileUrl)) throw new HttpError(400, 'INVALID_MOBILE_URL', 'Invalid mobile image URL.');
    if (buttonUrl && !isSafeUrlOrPath(buttonUrl)) throw new HttpError(400, 'INVALID_CTA_URL', 'Invalid CTA destination URL.');

    const id = generateId('ban');
    await env.DB.prepare(
      `INSERT INTO banners (id, title, subtitle, desktop_image_url, mobile_image_url, button_text, button_url, status, display_order, start_at, end_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
      .bind(
        id,
        title,
        cleanText(body.subtitle, 300),
        desktopUrl,
        mobileUrl,
        cleanText(body.button_text, 60),
        buttonUrl,
        status,
        parseInt(body.display_order, 10) || 0,
        body.start_at ? cleanText(body.start_at, 40) : null,
        body.end_at ? cleanText(body.end_at, 40) : null
      )
      .run();

    await logActivity(env.DB, {
      admin,
      action: 'banner.create',
      resourceType: 'banner',
      resourceId: id,
      summary: `Created banner "${title}" (${status})`,
      request
    });
    return json({ ok: true, id }, 201);
  }

  let match = path.match(/^\/api\/admin\/banners\/([^/]+)$/);
  if (match && method === 'PUT') {
    const admin = await authenticateAdmin(request, env, 'banners');
    const id = decodeURIComponent(match[1]);
    const existing = await env.DB.prepare('SELECT * FROM banners WHERE id = ?').bind(id).first();
    if (!existing) throw new HttpError(404, 'NOT_FOUND', 'Banner not found.');

    const body = await readJsonBody(request);
    const title = body.title !== undefined ? cleanText(body.title, 160) : existing.title;
    const desktopUrl = body.desktop_image_url !== undefined ? cleanText(body.desktop_image_url, 1000) : existing.desktop_image_url;
    const mobileUrl = body.mobile_image_url !== undefined ? cleanText(body.mobile_image_url, 1000) : existing.mobile_image_url;
    const buttonUrl = body.button_url !== undefined ? cleanText(body.button_url, 500) : existing.button_url;
    const status = body.status !== undefined ? body.status : existing.status;

    if (!title) throw new HttpError(400, 'INVALID_TITLE', 'Banner headline is required.');
    if (!desktopUrl || !isSafeUrlOrPath(desktopUrl)) throw new HttpError(400, 'INVALID_IMAGE_URL', 'Valid desktop image URL is required.');
    if (mobileUrl && !isSafeUrlOrPath(mobileUrl)) throw new HttpError(400, 'INVALID_MOBILE_URL', 'Invalid mobile image URL.');
    if (buttonUrl && !isSafeUrlOrPath(buttonUrl)) throw new HttpError(400, 'INVALID_CTA_URL', 'Invalid CTA destination URL.');
    if (!['draft', 'published', 'disabled'].includes(status)) throw new HttpError(400, 'INVALID_STATUS', 'Invalid banner status.');

    await env.DB.prepare(
      `UPDATE banners SET title = ?, subtitle = ?, desktop_image_url = ?, mobile_image_url = ?, button_text = ?, button_url = ?, status = ?, display_order = ?, start_at = ?, end_at = ?, updated_at = ? WHERE id = ?`
    )
      .bind(
        title,
        body.subtitle !== undefined ? cleanText(body.subtitle, 300) : existing.subtitle,
        desktopUrl,
        mobileUrl,
        body.button_text !== undefined ? cleanText(body.button_text, 60) : existing.button_text,
        buttonUrl,
        status,
        body.display_order !== undefined ? (parseInt(body.display_order, 10) || 0) : existing.display_order,
        body.start_at !== undefined ? (body.start_at ? cleanText(body.start_at, 40) : null) : existing.start_at,
        body.end_at !== undefined ? (body.end_at ? cleanText(body.end_at, 40) : null) : existing.end_at,
        new Date().toISOString(),
        id
      )
      .run();

    await logActivity(env.DB, {
      admin,
      action: 'banner.update',
      resourceType: 'banner',
      resourceId: id,
      summary: `Updated banner "${title}" (${status})`,
      request
    });
    return json({ ok: true, id });
  }

  if (match && method === 'DELETE') {
    const admin = await authenticateAdmin(request, env, 'banners');
    const id = decodeURIComponent(match[1]);
    const existing = await env.DB.prepare('SELECT id, title FROM banners WHERE id = ?').bind(id).first();
    if (!existing) throw new HttpError(404, 'NOT_FOUND', 'Banner not found.');
    await env.DB.prepare('DELETE FROM banners WHERE id = ?').bind(id).run();
    await logActivity(env.DB, {
      admin,
      action: 'banner.delete',
      resourceType: 'banner',
      resourceId: id,
      summary: `Deleted banner "${existing.title}"`,
      request
    });
    return json({ ok: true });
  }

  match = path.match(/^\/api\/admin\/banners\/([^/]+)\/(publish|disable)$/);
  if (match && method === 'POST') {
    const admin = await authenticateAdmin(request, env, 'banners');
    const id = decodeURIComponent(match[1]);
    const nextStatus = match[2] === 'publish' ? 'published' : 'disabled';
    const existing = await env.DB.prepare('SELECT id, title FROM banners WHERE id = ?').bind(id).first();
    if (!existing) throw new HttpError(404, 'NOT_FOUND', 'Banner not found.');
    await env.DB.prepare('UPDATE banners SET status = ?, updated_at = ? WHERE id = ?').bind(nextStatus, new Date().toISOString(), id).run();
    await logActivity(env.DB, {
      admin,
      action: `banner.${match[2]}`,
      resourceType: 'banner',
      resourceId: id,
      summary: `${nextStatus === 'published' ? 'Published' : 'Disabled'} banner "${existing.title}"`,
      request
    });
    return json({ ok: true, id, status: nextStatus });
  }

  // ---------------- HOMEPAGE SECTIONS ----------------
  if (path === '/api/admin/homepage-sections' && method === 'GET') {
    await authenticateAdmin(request, env, 'homepage');
    const rows = await env.DB.prepare('SELECT * FROM homepage_sections ORDER BY display_order ASC').all();
    return json({
      ok: true,
      allowedTypes: ALLOWED_SECTION_TYPES,
      items: (rows.results || []).map((r) => ({
        ...r,
        configuration: safeJsonParse(r.configuration_json, {})
      }))
    });
  }

  if (path === '/api/admin/homepage-sections' && method === 'POST') {
    const admin = await authenticateAdmin(request, env, 'homepage');
    const body = await readJsonBody(request);
    if (!ALLOWED_SECTION_TYPES.includes(body.section_type)) {
      throw new HttpError(400, 'INVALID_SECTION_TYPE', 'Unsupported homepage section type.');
    }
    const title = stripDangerousHtml(body.title, 160);
    if (!title) throw new HttpError(400, 'INVALID_TITLE', 'Section title is required.');
    const config = typeof body.configuration === 'object' && body.configuration !== null ? body.configuration : {};
    if (config.ctaUrl && !isSafeUrlOrPath(config.ctaUrl)) {
      throw new HttpError(400, 'INVALID_CTA_URL', 'Invalid CTA URL.');
    }

    const id = generateId('sec');
    await env.DB.prepare(
      'INSERT INTO homepage_sections (id, section_type, title, subtitle, configuration_json, display_order, is_active) VALUES (?, ?, ?, ?, ?, ?, ?)'
    )
      .bind(id, body.section_type, title, stripDangerousHtml(body.subtitle || '', 400), JSON.stringify(config), parseInt(body.display_order, 10) || 0, body.is_active === false ? 0 : 1)
      .run();

    await logActivity(env.DB, { admin, action: 'homepage_section.create', resourceType: 'homepage_section', resourceId: id, summary: `Created homepage section "${title}"`, request });
    return json({ ok: true, id }, 201);
  }

  match = path.match(/^\/api\/admin\/homepage-sections\/([^/]+)$/);
  if (match && method === 'PUT') {
    const admin = await authenticateAdmin(request, env, 'homepage');
    const id = decodeURIComponent(match[1]);
    const existing = await env.DB.prepare('SELECT * FROM homepage_sections WHERE id = ?').bind(id).first();
    if (!existing) throw new HttpError(404, 'NOT_FOUND', 'Section not found.');

    const body = await readJsonBody(request);
    const title = body.title !== undefined ? stripDangerousHtml(body.title, 160) : existing.title;
    const subtitle = body.subtitle !== undefined ? stripDangerousHtml(body.subtitle, 400) : existing.subtitle;
    const config = body.configuration !== undefined ? body.configuration : safeJsonParse(existing.configuration_json, {});
    if (config && config.ctaUrl && !isSafeUrlOrPath(config.ctaUrl)) {
      throw new HttpError(400, 'INVALID_CTA_URL', 'Invalid CTA URL.');
    }

    await env.DB.prepare(
      'UPDATE homepage_sections SET title = ?, subtitle = ?, configuration_json = ?, display_order = ?, is_active = ?, updated_at = ? WHERE id = ?'
    )
      .bind(
        title,
        subtitle,
        JSON.stringify(config),
        body.display_order !== undefined ? (parseInt(body.display_order, 10) || 0) : existing.display_order,
        body.is_active !== undefined ? (body.is_active ? 1 : 0) : existing.is_active,
        new Date().toISOString(),
        id
      )
      .run();

    await logActivity(env.DB, { admin, action: 'homepage_section.update', resourceType: 'homepage_section', resourceId: id, summary: `Updated homepage section "${title}"`, request });
    return json({ ok: true, id });
  }

  if (match && method === 'DELETE') {
    const admin = await authenticateAdmin(request, env, 'homepage');
    const id = decodeURIComponent(match[1]);
    await env.DB.prepare('DELETE FROM homepage_sections WHERE id = ?').bind(id).run();
    await logActivity(env.DB, { admin, action: 'homepage_section.delete', resourceType: 'homepage_section', resourceId: id, summary: `Deleted homepage section (${id})`, request });
    return json({ ok: true });
  }

  // ---------------- CONTENT PAGES ----------------
  if (path === '/api/admin/pages' && method === 'GET') {
    await authenticateAdmin(request, env, 'pages');
    const rows = await env.DB.prepare('SELECT * FROM content_pages ORDER BY slug ASC').all();
    return json({
      ok: true,
      items: (rows.results || []).map((r) => ({ ...r, content: safeJsonParse(r.content_json, {}) }))
    });
  }

  match = path.match(/^\/api\/admin\/pages\/([^/]+)$/);
  if (match && method === 'PUT') {
    const admin = await authenticateAdmin(request, env, 'pages');
    const slug = decodeURIComponent(match[1]);
    const existing = await env.DB.prepare('SELECT * FROM content_pages WHERE slug = ?').bind(slug).first();
    if (!existing) throw new HttpError(404, 'NOT_FOUND', 'Page not found.');

    const body = await readJsonBody(request);
    const title = body.title !== undefined ? stripDangerousHtml(body.title, 160) : existing.title;
    const rawContent = typeof body.content === 'object' && body.content !== null ? body.content : {};
    // Sanitize string fields recursively (no executable HTML/JS)
    const sanitized = JSON.parse(
      JSON.stringify(rawContent, (k, v) => (typeof v === 'string' ? stripDangerousHtml(v, 10000) : v))
    );

    await env.DB.prepare('UPDATE content_pages SET title = ?, content_json = ?, updated_by = ?, updated_at = ? WHERE slug = ?')
      .bind(title, JSON.stringify(sanitized), admin.id, new Date().toISOString(), slug)
      .run();

    await logActivity(env.DB, { admin, action: 'page.update', resourceType: 'content_page', resourceId: slug, summary: `Updated page "${title}" (${slug})`, request });
    return json({ ok: true, slug });
  }

  // ---------------- CONTACT MESSAGES ----------------
  if (path === '/api/admin/contact-messages' && method === 'GET') {
    await authenticateAdmin(request, env, 'contact_messages');
    const { page, limit, offset } = parsePagination(url, 20, 100);
    const status = cleanText(url.searchParams.get('status') || '', 30);
    const where = status && ['new', 'in_progress', 'resolved'].includes(status) ? 'WHERE status = ?' : '';
    const params = where ? [status] : [];

    const countRow = await env.DB.prepare(`SELECT COUNT(*) AS total FROM contact_messages ${where}`).bind(...params).first();
    const rows = await env.DB.prepare(`SELECT * FROM contact_messages ${where} ORDER BY created_at DESC LIMIT ? OFFSET ?`)
      .bind(...params, limit, offset)
      .all();

    return json({ ok: true, items: rows.results || [], pagination: { page, limit, total: countRow?.total || 0 } });
  }

  match = path.match(/^\/api\/admin\/contact-messages\/([^/]+)$/);
  if (match && method === 'PUT') {
    const admin = await authenticateAdmin(request, env, 'contact_messages');
    const id = decodeURIComponent(match[1]);
    const existing = await env.DB.prepare('SELECT * FROM contact_messages WHERE id = ?').bind(id).first();
    if (!existing) throw new HttpError(404, 'NOT_FOUND', 'Contact message not found.');

    const body = await readJsonBody(request);
    const status = body.status !== undefined ? body.status : existing.status;
    if (!['new', 'in_progress', 'resolved'].includes(status)) {
      throw new HttpError(400, 'INVALID_STATUS', 'Invalid message status.');
    }

    await env.DB.prepare('UPDATE contact_messages SET status = ?, internal_notes = ?, assigned_to = ?, updated_at = ? WHERE id = ?')
      .bind(
        status,
        body.internal_notes !== undefined ? cleanText(body.internal_notes, 2000) : existing.internal_notes,
        admin.id,
        new Date().toISOString(),
        id
      )
      .run();

    await logActivity(env.DB, {
      admin,
      action: 'contact_message.update',
      resourceType: 'contact_message',
      resourceId: id,
      summary: `Updated contact message status (${existing.status} -> ${status})`,
      request
    });
    return json({ ok: true, id, status });
  }

  return null;
}
