/**
 * Audit logging service — never stores passwords, tokens, or payment secrets.
 */
import { generateId } from '../utils/crypto.js';
import { cleanText } from '../utils/validation.js';
import { getClientIp } from '../middleware/rateLimit.js';

export async function logActivity(db, { admin, action, resourceType, resourceId = null, summary, request = null }) {
  try {
    await db
      .prepare(
        'INSERT INTO activity_logs (id, admin_id, admin_email, admin_role, action, resource_type, resource_id, summary, ip_address) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
      )
      .bind(
        generateId('log'),
        admin ? admin.id : null,
        admin ? admin.email : 'system',
        admin ? admin.role : 'system',
        cleanText(action, 80),
        cleanText(resourceType, 80),
        resourceId ? cleanText(resourceId, 120) : null,
        cleanText(summary, 500),
        request ? getClientIp(request) : null
      )
      .run();
  } catch (err) {
    console.error('Failed to write activity log:', err);
  }
}
