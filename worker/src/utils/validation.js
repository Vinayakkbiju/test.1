/**
 * Input validation, sanitization, and server-side business calculations.
 */

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const HEX_RE = /^#[0-9a-fA-F]{6}$/;

export function cleanText(value, maxLength = 500) {
  if (value === null || value === undefined) return '';
  return String(value)
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim()
    .slice(0, maxLength);
}

export function stripDangerousHtml(value, maxLength = 5000) {
  return cleanText(value, maxLength)
    .replace(/<\s*script[^>]*>[\s\S]*?<\s*\/\s*script\s*>/gi, '')
    .replace(/<\s*iframe[^>]*>[\s\S]*?<\s*\/\s*iframe\s*>/gi, '')
    .replace(/on\w+\s*=\s*(['"]).*?\1/gi, '');
}

export function isValidEmail(email) {
  const s = cleanText(email, 254).toLowerCase();
  return EMAIL_RE.test(s);
}

export function isValidSlug(slug) {
  return SLUG_RE.test(String(slug || ''));
}

export function toSlug(text) {
  return String(text || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 100);
}

export function isValidHex(hex) {
  return HEX_RE.test(String(hex || ''));
}

export function isSafeUrlOrPath(raw) {
  const s = cleanText(raw, 1000);
  if (!s) return true;
  const lower = s.toLowerCase();
  if (lower.startsWith('javascript:') || lower.startsWith('data:') || lower.startsWith('vbscript:')) {
    return false;
  }
  if (s.startsWith('/') || s.startsWith('assets/') || /^[a-z0-9\-_]+\.html(\?.*)?(#.*)?$/i.test(s)) {
    return true;
  }
  try {
    const u = new URL(s);
    return u.protocol === 'https:' || u.protocol === 'http:';
  } catch {
    return false;
  }
}

export const ALLOWED_SECTION_TYPES = [
  'hero_banner',
  'featured_product',
  'featured_collection',
  'category_discovery',
  'promotional_section',
  'brand_information',
  'faq_preview'
];

export const ALLOWED_ROLES = [
  'super_admin',
  'product_manager',
  'review_moderator',
  'content_manager',
  'order_manager'
];

export const ALLOWED_ORDER_STATUSES = [
  'pending',
  'confirmed',
  'processing',
  'shipped',
  'delivered',
  'cancelled',
  'refunded'
];

export const ALLOWED_PAYMENT_STATUSES = [
  'pending',
  'paid',
  'failed',
  'refunded',
  'partially_refunded'
];

/**
 * Server-side coupon discount calculation.
 */
export function calculateCouponDiscount(coupon, eligibleSubtotal, totalSubtotal) {
  if (!coupon || !coupon.is_active) {
    return { valid: false, discount: 0, reason: 'Coupon is inactive or does not exist.' };
  }
  const now = new Date().toISOString();
  if (coupon.start_at && coupon.start_at > now) {
    return { valid: false, discount: 0, reason: 'Coupon is not active yet.' };
  }
  if (coupon.end_at && coupon.end_at < now) {
    return { valid: false, discount: 0, reason: 'Coupon has expired.' };
  }
  if (coupon.usage_limit !== null && coupon.usage_limit !== undefined && coupon.usage_count >= coupon.usage_limit) {
    return { valid: false, discount: 0, reason: 'Coupon usage limit has been reached.' };
  }
  if (totalSubtotal < (coupon.min_order_value || 0)) {
    return { valid: false, discount: 0, reason: `Minimum order value of ${coupon.min_order_value} is required.` };
  }
  if (eligibleSubtotal <= 0) {
    return { valid: false, discount: 0, reason: 'Coupon does not apply to the items in your bag.' };
  }

  let discount = 0;
  if (coupon.discount_type === 'percentage') {
    discount = Math.round((eligibleSubtotal * coupon.discount_value) / 100);
    if (coupon.max_discount !== null && coupon.max_discount !== undefined) {
      discount = Math.min(discount, coupon.max_discount);
    }
  } else {
    discount = Math.min(eligibleSubtotal, coupon.discount_value);
  }

  discount = Math.max(0, Math.min(eligibleSubtotal, discount));
  return { valid: true, discount, reason: null };
}
