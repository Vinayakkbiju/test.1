/**
 * KEY WEAR — Cloudflare Worker Entrypoint
 * Unified API, R2 Media Delivery, Security Headers & Static Assets Server
 */
import { errorJson, HttpError } from './utils/response.js';
import { authenticateAdmin } from './middleware/auth.js';
import { handleAdminAuth } from './routes/adminAuth.js';
import { handleAdminProducts } from './routes/adminProducts.js';
import { handleAdminReviews } from './routes/adminReviews.js';
import { handleAdminCms } from './routes/adminCms.js';
import { handleAdminOrders } from './routes/adminOrders.js';
import { handleAdminCoupons } from './routes/adminCoupons.js';
import { handleAdminSystem } from './routes/adminSystem.js';
import { handlePublicRoutes } from './routes/public.js';

function getCorsHeaders(request, env) {
  const origin = request.headers.get('Origin');
  if (!origin) return {};
  const allowed = (env.ALLOWED_ORIGINS || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  const reqOrigin = new URL(request.url).origin;
  if (origin === reqOrigin || allowed.includes(origin)) {
    return {
      'Access-Control-Allow-Origin': origin,
      'Access-Control-Allow-Credentials': 'true',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, X-CSRF-Token',
      Vary: 'Origin'
    };
  }
  return {};
}

function applySecurityHeaders(response, path) {
  const headers = new Headers(response.headers);
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('X-Frame-Options', 'DENY');
  headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');

  if (path.startsWith('/api/admin') || path.startsWith('/admin')) {
    headers.set('Cache-Control', 'no-store, no-cache, must-revalidate');
    headers.set(
      'Content-Security-Policy',
      "default-src 'self'; img-src 'self' data: blob: https:; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; script-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'"
    );
  }

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers
  });
}

async function handleMediaRequest(request, env, path) {
  if (!env.MEDIA_BUCKET) {
    return new Response('Media storage not configured', { status: 404 });
  }
  const key = decodeURIComponent(path.replace(/^\/media\//, ''));
  if (!key || key.includes('..')) {
    return new Response('Invalid media key', { status: 400 });
  }
  const object = await env.MEDIA_BUCKET.get(key);
  if (!object) {
    return new Response('Not found', { status: 404 });
  }
  const headers = new Headers();
  object.writeHttpMetadata(headers);
  headers.set('etag', object.httpEtag);
  headers.set('Cache-Control', 'public, max-age=31536000, immutable');
  return new Response(object.body, { headers });
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const path = url.pathname;
    const corsHeaders = getCorsHeaders(request, env);

    if (request.method === 'OPTIONS' && path.startsWith('/api/')) {
      return new Response(null, { status: 204, headers: corsHeaders });
    }

    try {
      // Serve R2 uploaded media
      if (path.startsWith('/media/') && (request.method === 'GET' || request.method === 'HEAD')) {
        const mediaRes = await handleMediaRequest(request, env, path);
        return applySecurityHeaders(mediaRes, path);
      }

      // API Routes
      if (path.startsWith('/api/')) {
        let res =
          (await handleAdminAuth(request, env, path, url)) ||
          (await handleAdminProducts(request, env, path, url)) ||
          (await handleAdminReviews(request, env, path, url)) ||
          (await handleAdminCms(request, env, path, url)) ||
          (await handleAdminOrders(request, env, path, url)) ||
          (await handleAdminCoupons(request, env, path, url)) ||
          (await handleAdminSystem(request, env, path, url)) ||
          (await handlePublicRoutes(request, env, path, url));

        if (!res) {
          res = errorJson(404, 'ROUTE_NOT_FOUND', 'API endpoint not found.');
        }

        const merged = new Headers(res.headers);
        for (const [k, v] of Object.entries(corsHeaders)) merged.set(k, v);
        const withCors = new Response(res.body, { status: res.status, headers: merged });
        return applySecurityHeaders(withCors, path);
      }

      // Server-side gate for Admin HTML pages: never serve admin dashboard HTML to unauthenticated users
      if (path.startsWith('/admin')) {
        const publicAdminPaths = [
          '/admin/login',
          '/admin/login.html',
          '/admin/setup',
          '/admin/setup.html',
          '/admin/reset-password',
          '/admin/reset-password.html'
        ];
        const isStaticAdminAsset = path.startsWith('/admin/css/') || path.startsWith('/admin/js/');
        if (!isStaticAdminAsset && !publicAdminPaths.includes(path)) {
          try {
            await authenticateAdmin(request, env);
          } catch {
            return Response.redirect(url.origin + '/admin/login.html', 302);
          }
        }
      }

      // Static Assets (Storefront & Admin HTML/CSS/JS)
      if (env.ASSETS) {
        const assetRes = await env.ASSETS.fetch(request);
        return applySecurityHeaders(assetRes, path);
      }

      return new Response('Not found', { status: 404 });
    } catch (err) {
      if (err instanceof HttpError) {
        const errRes = errorJson(err.status, err.code, err.message, err.details, corsHeaders);
        return applySecurityHeaders(errRes, path);
      }
      console.error('Unhandled Worker error:', err);
      const errRes = errorJson(500, 'INTERNAL_ERROR', 'An unexpected server error occurred.', undefined, corsHeaders);
      return applySecurityHeaders(errRes, path);
    }
  }
};
