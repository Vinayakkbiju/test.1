/**
 * Cloudflare Turnstile verification helper.
 */

export async function verifyTurnstile(token, ip, env) {
  const secret = env.TURNSTILE_SECRET_KEY;
  if (!secret) {
    // Allow local development when Turnstile secret is not configured
    if ((env.ENVIRONMENT || 'development') === 'development') {
      return { ok: true, bypassed: true };
    }
    return { ok: false, error: 'Bot protection is not configured on the server.' };
  }

  if (!token || typeof token !== 'string') {
    return { ok: false, error: 'Please complete the bot verification challenge.' };
  }

  const formData = new FormData();
  formData.append('secret', secret);
  formData.append('response', token);
  if (ip) formData.append('remoteip', ip);

  try {
    const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body: formData
    });
    const data = await res.json();
    if (!data.success) {
      return { ok: false, error: 'Bot verification failed. Please try again.' };
    }
    return { ok: true, bypassed: false };
  } catch {
    return { ok: false, error: 'Unable to verify bot protection challenge.' };
  }
}
