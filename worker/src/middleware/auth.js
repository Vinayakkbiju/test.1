/**
 * Admin session authentication, CSRF protection, and Role-Based Access Control (RBAC).
 */
import { sha256Hex, timingSafeEqual } from '../utils/crypto.js';
import { HttpError } from '../utils/response.js';

export const SESSION_COOKIE_NAME = 'kw_admin_session';

export const ROLE_PERMISSIONS = {
  super_admin: ['*'],
  product_manager: ['products', 'variants', 'inventory', 'categories', 'collections', 'media', 'analytics.read'],
  review_moderator: ['reviews', 'analytics.read'],
  content_manager: ['banners', 'homepage', 'pages', 'collections', 'media'],
  order_manager: ['orders', 'customers', 'contact_messages', 'coupons', 'analytics.read']
};

export function hasPermission(role, permission) {
  const perms = ROLE_PERMISSIONS[role];
  if (!perms) return false;
  if (perms.includes('*')) return true;
  if (!permission) return true;
  return perms.includes(permission);
}

export function parseCookies(cookieHeader) {
  const out = {};
  if (!cookieHeader) return out;
  const parts = cookieHeader.split(';');
  for (const part of parts) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const name = part.slice(0, idx).trim();
    const value = part.slice(idx + 1).trim();
    if (name) {
      try {
        out[name] = decodeURIComponent(value);
      } catch {
        out[name] = value;
      }
    }
  }
  return out;
}

export function buildSessionCookie(token, requestUrl, maxAgeSeconds = 60 * 60 * 12) {
  const url = new URL(requestUrl);
  const isHttps = url.protocol === 'https:';
  const parts = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${maxAgeSeconds}`
  ];
  if (isHttps) parts.push('Secure');
  return parts.join('; ');
}

export function clearSessionCookie(requestUrl) {
  const url = new URL(requestUrl);
  const isHttps = url.protocol === 'https:';
  const parts = [
    `${SESSION_COOKIE_NAME}=`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    'Max-Age=0'
  ];
  if (isHttps) parts.push('Secure');
  return parts.join('; ');
}

export async function authenticateAdmin(request, env, requiredPermission = null) {
  const cookies = parseCookies(request.headers.get('Cookie') || '');
  const rawToken = cookies[SESSION_COOKIE_NAME];
  if (!rawToken) {
    throw new HttpError(401, 'UNAUTHORIZED', 'Administrator authentication required.');
  }

  const tokenHash = await sha256Hex(rawToken);
  const nowIso = new Date().toISOString();

  const row = await env.DB.prepare(
    `SELECT
       s.id AS session_id,
       s.csrf_token,
       s.expires_at,
       a.id AS admin_id,
       a.email,
       a.name,
       a.role,
       a.status
     FROM admin_sessions s
     JOIN administrators a ON a.id = s.admin_id
     WHERE s.token_hash = ?`
  )
    .bind(tokenHash)
    .first();

  if (!row || row.expires_at <= nowIso) {
    if (row) {
      await env.DB.prepare('DELETE FROM admin_sessions WHERE id = ?').bind(row.session_id).run();
    }
    throw new HttpError(401, 'SESSION_EXPIRED', 'Your session has expired. Please sign in again.');
  }

  if (row.status !== 'active') {
    throw new HttpError(403, 'ACCOUNT_DISABLED', 'This administrator account is disabled.');
  }

  // CSRF check on all state-changing requests
  const method = request.method.toUpperCase();
  if (method !== 'GET' && method !== 'HEAD' && method !== 'OPTIONS') {
    const csrfHeader = request.headers.get('X-CSRF-Token') || '';
    if (!csrfHeader || !timingSafeEqual(csrfHeader, row.csrf_token)) {
      throw new HttpError(403, 'CSRF_INVALID', 'Invalid or missing CSRF token.');
    }
  }

  const admin = {
    id: row.admin_id,
    email: row.email,
    name: row.name,
    role: row.role,
    status: row.status,
    sessionId: row.session_id,
    csrfToken: row.csrf_token
  };

  if (requiredPermission && !hasPermission(admin.role, requiredPermission)) {
    throw new HttpError(403, 'FORBIDDEN', 'You do not have permission to perform this action.');
  }

  return admin;
}
