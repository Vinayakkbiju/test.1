/**
 * Admin Authentication & One-Time Setup Routes
 */
import { generateId, hashPassword, randomToken, sha256Hex, timingSafeEqual, verifyPassword } from '../utils/crypto.js';
import { HttpError, json, readJsonBody } from '../utils/response.js';
import { cleanText, isValidEmail } from '../utils/validation.js';
import { authenticateAdmin, buildSessionCookie, clearSessionCookie, ROLE_PERMISSIONS } from '../middleware/auth.js';
import { checkRateLimit, getClientIp } from '../middleware/rateLimit.js';
import { logActivity } from '../services/audit.js';

const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_MINUTES = 15;
const SESSION_TTL_SECONDS = 60 * 60 * 12; // 12 hours

function validateStrongPassword(password) {
  if (typeof password !== 'string' || password.length < 10 || password.length > 128) {
    return 'Password must be between 10 and 128 characters.';
  }
  if (!/[a-z]/.test(password) || !/[A-Z]/.test(password) || !/[0-9]/.test(password)) {
    return 'Password must include uppercase, lowercase, and numeric characters.';
  }
  return null;
}

export async function handleAdminAuth(request, env, path) {
  const method = request.method.toUpperCase();

  // GET /api/admin/setup-status
  if (path === '/api/admin/setup-status' && method === 'GET') {
    const countRow = await env.DB.prepare('SELECT COUNT(*) AS total FROM administrators').first();
    return json({ ok: true, setupRequired: (countRow?.total || 0) === 0 });
  }

  // POST /api/admin/setup — one-time Super Admin creation, disabled after provisioning
  if (path === '/api/admin/setup' && method === 'POST') {
    const ip = getClientIp(request);
    const rl = await checkRateLimit(env.DB, `setup:${ip}`, 10, 300, 300);
    if (!rl.allowed) {
      throw new HttpError(429, 'RATE_LIMITED', 'Too many setup attempts. Please wait and try again.');
    }

    const existing = await env.DB.prepare('SELECT COUNT(*) AS total FROM administrators').first();
    if ((existing?.total || 0) > 0) {
      throw new HttpError(403, 'SETUP_DISABLED', 'Initial setup has already been completed and is permanently disabled.');
    }

    const body = await readJsonBody(request);
    const expectedToken = env.INITIAL_SETUP_TOKEN;
    if (!expectedToken) {
      throw new HttpError(500, 'SETUP_TOKEN_NOT_CONFIGURED', 'INITIAL_SETUP_TOKEN is not configured on the server.');
    }
    if (!body.setupToken || !timingSafeEqual(String(body.setupToken), String(expectedToken))) {
      throw new HttpError(403, 'INVALID_SETUP_TOKEN', 'Invalid setup token.');
    }

    const email = cleanText(body.email, 254).toLowerCase();
    const name = cleanText(body.name, 120);
    const password = String(body.password || '');

    if (!isValidEmail(email)) throw new HttpError(400, 'INVALID_EMAIL', 'Please enter a valid email address.');
    if (name.length < 2) throw new HttpError(400, 'INVALID_NAME', 'Please enter your full name.');
    const pwErr = validateStrongPassword(password);
    if (pwErr) throw new HttpError(400, 'WEAK_PASSWORD', pwErr);

    const passwordHash = await hashPassword(password);
    const adminId = generateId('adm');

    await env.DB.prepare(
      'INSERT INTO administrators (id, email, name, password_hash, role, status) VALUES (?, ?, ?, ?, ?, ?)'
    )
      .bind(adminId, email, name, passwordHash, 'super_admin', 'active')
      .run();

    await logActivity(env.DB, {
      admin: { id: adminId, email, role: 'super_admin' },
      action: 'admin.setup',
      resourceType: 'administrator',
      resourceId: adminId,
      summary: `Initial Super Admin provisioned (${email})`,
      request
    });

    return json({ ok: true, message: 'Super Admin account created. Setup is now disabled.' }, 201);
  }

  // POST /api/admin/login
  if (path === '/api/admin/login' && method === 'POST') {
    const ip = getClientIp(request);
    const ipLimit = await checkRateLimit(env.DB, `login:ip:${ip}`, 15, 300, 300);
    if (!ipLimit.allowed) {
      throw new HttpError(429, 'RATE_LIMITED', `Too many login attempts. Try again in ${ipLimit.retryAfter}s.`);
    }

    const body = await readJsonBody(request);
    const email = cleanText(body.email, 254).toLowerCase();
    const password = String(body.password || '');

    if (!isValidEmail(email) || !password) {
      throw new HttpError(400, 'INVALID_CREDENTIALS', 'Email and password are required.');
    }

    const admin = await env.DB.prepare(
      'SELECT id, email, name, password_hash, role, status, failed_login_attempts, locked_until FROM administrators WHERE email = ?'
    )
      .bind(email)
      .first();

    const nowIso = new Date().toISOString();

    if (!admin) {
      // Constant-ish delay to reduce timing oracle
      await sha256Hex(password);
      throw new HttpError(401, 'INVALID_CREDENTIALS', 'Invalid email or password.');
    }

    if (admin.status !== 'active') {
      throw new HttpError(403, 'ACCOUNT_DISABLED', 'This administrator account is disabled.');
    }

    if (admin.locked_until && admin.locked_until > nowIso) {
      throw new HttpError(423, 'ACCOUNT_LOCKED', 'Account temporarily locked due to repeated failed sign-in attempts. Please try again later.');
    }

    const valid = await verifyPassword(password, admin.password_hash);
    if (!valid) {
      const nextFails = (admin.failed_login_attempts || 0) + 1;
      const lockUntil =
        nextFails >= MAX_FAILED_ATTEMPTS
          ? new Date(Date.now() + LOCKOUT_MINUTES * 60 * 1000).toISOString()
          : null;

      await env.DB.prepare(
        'UPDATE administrators SET failed_login_attempts = ?, locked_until = ?, updated_at = ? WHERE id = ?'
      )
        .bind(nextFails, lockUntil, nowIso, admin.id)
        .run();

      await logActivity(env.DB, {
        admin: { id: admin.id, email: admin.email, role: admin.role },
        action: 'admin.login_failed',
        resourceType: 'administrator',
        resourceId: admin.id,
        summary: `Failed login attempt (${nextFails}/${MAX_FAILED_ATTEMPTS})`,
        request
      });

      throw new HttpError(401, 'INVALID_CREDENTIALS', 'Invalid email or password.');
    }

    // Successful login: reset counters & create session
    const rawSessionToken = randomToken(32);
    const tokenHash = await sha256Hex(rawSessionToken);
    const csrfToken = randomToken(24);
    const sessionId = generateId('sess');
    const expiresAt = new Date(Date.now() + SESSION_TTL_SECONDS * 1000).toISOString();

    await env.DB.prepare(
      'UPDATE administrators SET failed_login_attempts = 0, locked_until = NULL, last_login_at = ?, updated_at = ? WHERE id = ?'
    )
      .bind(nowIso, nowIso, admin.id)
      .run();

    await env.DB.prepare(
      'INSERT INTO admin_sessions (id, admin_id, token_hash, csrf_token, ip_address, user_agent, expires_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
    )
      .bind(
        sessionId,
        admin.id,
        tokenHash,
        csrfToken,
        ip,
        cleanText(request.headers.get('User-Agent'), 250),
        expiresAt
      )
      .run();

    await logActivity(env.DB, {
      admin: { id: admin.id, email: admin.email, role: admin.role },
      action: 'admin.login',
      resourceType: 'administrator',
      resourceId: admin.id,
      summary: 'Signed in to admin dashboard',
      request
    });

    return json(
      {
        ok: true,
        admin: {
          id: admin.id,
          email: admin.email,
          name: admin.name,
          role: admin.role,
          permissions: ROLE_PERMISSIONS[admin.role] || []
        },
        csrfToken
      },
      200,
      { 'Set-Cookie': buildSessionCookie(rawSessionToken, request.url, SESSION_TTL_SECONDS) }
    );
  }

  // POST /api/admin/logout
  if (path === '/api/admin/logout' && method === 'POST') {
    const admin = await authenticateAdmin(request, env);
    await env.DB.prepare('DELETE FROM admin_sessions WHERE id = ?').bind(admin.sessionId).run();
    await logActivity(env.DB, {
      admin,
      action: 'admin.logout',
      resourceType: 'administrator',
      resourceId: admin.id,
      summary: 'Signed out of admin dashboard',
      request
    });
    return json(
      { ok: true },
      200,
      { 'Set-Cookie': clearSessionCookie(request.url) }
    );
  }

  // GET /api/admin/me
  if (path === '/api/admin/me' && method === 'GET') {
    const admin = await authenticateAdmin(request, env);
    return json({
      ok: true,
      admin: {
        id: admin.id,
        email: admin.email,
        name: admin.name,
        role: admin.role,
        permissions: ROLE_PERMISSIONS[admin.role] || []
      },
      csrfToken: admin.csrfToken
    });
  }

  // POST /api/admin/password-reset (request reset link/token)
  if ((path === '/api/admin/password-reset' || path === '/api/admin/password-reset/request') && method === 'POST') {
    const ip = getClientIp(request);
    const rl = await checkRateLimit(env.DB, `pwreset:${ip}`, 5, 600, 600);
    if (!rl.allowed) {
      throw new HttpError(429, 'RATE_LIMITED', 'Too many password reset requests. Please try again later.');
    }

    const body = await readJsonBody(request);
    const email = cleanText(body.email, 254).toLowerCase();
    if (!isValidEmail(email)) {
      throw new HttpError(400, 'INVALID_EMAIL', 'Please enter a valid email address.');
    }

    const admin = await env.DB.prepare('SELECT id, email, name, role, status FROM administrators WHERE email = ?')
      .bind(email)
      .first();

    let devResetToken = null;
    if (admin && admin.status === 'active') {
      const rawReset = randomToken(32);
      const tokenHash = await sha256Hex(rawReset);
      const expiresAt = new Date(Date.now() + 30 * 60 * 1000).toISOString();
      await env.DB.prepare(
        'INSERT INTO password_resets (id, admin_id, token_hash, expires_at) VALUES (?, ?, ?, ?)'
      )
        .bind(generateId('pwr'), admin.id, tokenHash, expiresAt)
        .run();

      await logActivity(env.DB, {
        admin: { id: admin.id, email: admin.email, role: admin.role },
        action: 'admin.password_reset_requested',
        resourceType: 'administrator',
        resourceId: admin.id,
        summary: 'Password reset requested',
        request
      });

      if (env.EMAIL_API_KEY && env.EMAIL_FROM) {
        const origin = new URL(request.url).origin;
        const resetUrl = `${origin}/admin/reset-password.html?token=${encodeURIComponent(rawReset)}`;
        await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${env.EMAIL_API_KEY}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            from: env.EMAIL_FROM,
            to: [admin.email],
            subject: 'KEY WEAR Admin Password Reset',
            text: `Reset your KEY WEAR Admin password (valid for 30 minutes): ${resetUrl}`
          })
        }).catch(() => {});
      } else if ((env.ENVIRONMENT || 'development') === 'development') {
        devResetToken = rawReset;
      }
    }

    const response = {
      ok: true,
      message: 'If an active administrator account matches that email, a password reset link has been issued.'
    };
    if (devResetToken) response.devResetToken = devResetToken;
    return json(response);
  }

  // POST /api/admin/password-reset/confirm
  if (path === '/api/admin/password-reset/confirm' && method === 'POST') {
    const body = await readJsonBody(request);
    const token = cleanText(body.token, 200);
    const newPassword = String(body.newPassword || '');
    if (!token) throw new HttpError(400, 'INVALID_TOKEN', 'Reset token is required.');
    const pwErr = validateStrongPassword(newPassword);
    if (pwErr) throw new HttpError(400, 'WEAK_PASSWORD', pwErr);

    const tokenHash = await sha256Hex(token);
    const nowIso = new Date().toISOString();
    const row = await env.DB.prepare(
      'SELECT pr.id, pr.admin_id, pr.expires_at, pr.used_at, a.email, a.role FROM password_resets pr JOIN administrators a ON a.id = pr.admin_id WHERE pr.token_hash = ?'
    )
      .bind(tokenHash)
      .first();

    if (!row || row.used_at || row.expires_at <= nowIso) {
      throw new HttpError(400, 'INVALID_OR_EXPIRED_TOKEN', 'This password reset token is invalid or has expired.');
    }

    const newHash = await hashPassword(newPassword);
    await env.DB.prepare('UPDATE administrators SET password_hash = ?, failed_login_attempts = 0, locked_until = NULL, updated_at = ? WHERE id = ?')
      .bind(newHash, nowIso, row.admin_id)
      .run();
    await env.DB.prepare('UPDATE password_resets SET used_at = ? WHERE id = ?').bind(nowIso, row.id).run();
    await env.DB.prepare('DELETE FROM admin_sessions WHERE admin_id = ?').bind(row.admin_id).run();

    await logActivity(env.DB, {
      admin: { id: row.admin_id, email: row.email, role: row.role },
      action: 'admin.password_reset_completed',
      resourceType: 'administrator',
      resourceId: row.admin_id,
      summary: 'Password reset completed and existing sessions invalidated',
      request
    });

    return json({ ok: true, message: 'Password updated. Please sign in with your new password.' });
  }

  return null;
}
