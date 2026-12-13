/**
 * D1-backed rate limiting & progressive throttling.
 */

export async function checkRateLimit(db, key, maxRequests, windowSeconds, blockSeconds = 60) {
  const now = Math.floor(Date.now() / 1000);
  const row = await db
    .prepare('SELECT count, window_start, blocked_until FROM rate_limits WHERE key = ?')
    .bind(key)
    .first();

  if (row && row.blocked_until > now) {
    return {
      allowed: false,
      retryAfter: row.blocked_until - now
    };
  }

  if (!row || now - row.window_start >= windowSeconds) {
    await db
      .prepare(
        'INSERT INTO rate_limits (key, count, window_start, blocked_until) VALUES (?, 1, ?, 0) ON CONFLICT(key) DO UPDATE SET count = 1, window_start = excluded.window_start, blocked_until = 0'
      )
      .bind(key, now)
      .run();
    return { allowed: true, remaining: maxRequests - 1 };
  }

  const nextCount = row.count + 1;
  if (nextCount > maxRequests) {
    const blockedUntil = now + blockSeconds;
    await db
      .prepare('UPDATE rate_limits SET count = ?, blocked_until = ? WHERE key = ?')
      .bind(nextCount, blockedUntil, key)
      .run();
    return {
      allowed: false,
      retryAfter: blockSeconds
    };
  }

  await db.prepare('UPDATE rate_limits SET count = ? WHERE key = ?').bind(nextCount, key).run();
  return { allowed: true, remaining: Math.max(0, maxRequests - nextCount) };
}

export function getClientIp(request) {
  return (
    request.headers.get('CF-Connecting-IP') ||
    (request.headers.get('X-Forwarded-For') || '').split(',')[0].trim() ||
    'unknown'
  );
}
