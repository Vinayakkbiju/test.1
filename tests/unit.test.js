/**
 * KEY WEAR — Unit Tests (Node built-in test runner: `node --test tests/unit.test.js`)
 * Covers: PBKDF2 password hashing, timingSafeEqual, validation, XSS/URL sanitization,
 * RBAC permissions, and server-side coupon discount calculation.
 */
import test from 'node:test';
import assert from 'node:assert/strict';

import { hashPassword, verifyPassword, timingSafeEqual, sha256Hex } from '../worker/src/utils/crypto.js';
import {
  isValidEmail,
  isValidSlug,
  isValidHex,
  isSafeUrlOrPath,
  stripDangerousHtml,
  calculateCouponDiscount
} from '../worker/src/utils/validation.js';
import { hasPermission } from '../worker/src/middleware/auth.js';

test('Password hashing and verification', async () => {
  const hash = await hashPassword('KeyWear#2026Strong');
  assert.ok(hash.startsWith('pbkdf2_sha256$100000$'));
  assert.equal(await verifyPassword('KeyWear#2026Strong', hash), true);
  assert.equal(await verifyPassword('WrongPassword123', hash), false);
});

test('timingSafeEqual compares strings safely', () => {
  assert.equal(timingSafeEqual('abc123', 'abc123'), true);
  assert.equal(timingSafeEqual('abc123', 'abc124'), false);
  assert.equal(timingSafeEqual('abc', 'abcd'), false);
});

test('sha256Hex produces deterministic 64-char hex', async () => {
  const h = await sha256Hex('session-token');
  assert.equal(h.length, 64);
  assert.equal(h, await sha256Hex('session-token'));
});

test('Validation helpers reject unsafe URLs and scripts', () => {
  assert.equal(isValidEmail('owner@keywear.in'), true);
  assert.equal(isValidEmail('not-an-email'), false);
  assert.equal(isValidSlug('keychain-pro-with-ai'), true);
  assert.equal(isValidSlug('Invalid Slug!'), false);
  assert.equal(isValidHex('#E95B2B'), true);
  assert.equal(isValidHex('#ZZZ'), false);

  assert.equal(isSafeUrlOrPath('shop.html'), true);
  assert.equal(isSafeUrlOrPath('/media/banners/1.jpg'), true);
  assert.equal(isSafeUrlOrPath('https://keywear.in/shop.html'), true);
  assert.equal(isSafeUrlOrPath('javascript:alert(1)'), false);
  assert.equal(isSafeUrlOrPath('data:text/html,<script>alert(1)</script>'), false);

  const cleaned = stripDangerousHtml('Hello <script>alert(1)</script>World');
  assert.equal(cleaned.includes('<script'), false);
});

test('RBAC role permissions matrix', () => {
  assert.equal(hasPermission('super_admin', 'settings'), true);
  assert.equal(hasPermission('product_manager', 'products'), true);
  assert.equal(hasPermission('product_manager', 'reviews'), false);
  assert.equal(hasPermission('review_moderator', 'reviews'), true);
  assert.equal(hasPermission('review_moderator', 'orders'), false);
  assert.equal(hasPermission('content_manager', 'banners'), true);
  assert.equal(hasPermission('order_manager', 'orders'), true);
});

test('Server-side coupon discount calculation', () => {
  const pctCoupon = {
    is_active: 1,
    discount_type: 'percentage',
    discount_value: 20,
    min_order_value: 1000,
    max_discount: 300,
    usage_limit: 100,
    usage_count: 5
  };
  const res1 = calculateCouponDiscount(pctCoupon, 2000, 2000);
  assert.equal(res1.valid, true);
  assert.equal(res1.discount, 300); // capped at max_discount

  const resLow = calculateCouponDiscount(pctCoupon, 800, 800);
  assert.equal(resLow.valid, false);
});
