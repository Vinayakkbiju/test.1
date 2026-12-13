/**
 * KEY WEAR — Integration Tests against a running local Wrangler dev server
 * Run:
 *   1. Start local server: `cd worker && npm run db:migrate:local && npm run dev`
 *   2. Run tests: `node --test tests/integration.test.js`
 */
import test from 'node:test';
import assert from 'node:assert/strict';

const BASE_URL = process.env.KEYWEAR_TEST_URL || 'http://127.0.0.1:8787';

test('Health check & public catalog endpoints', async () => {
  const health = await fetch(`${BASE_URL}/api/health`);
  assert.equal(health.status, 200);

  const products = await fetch(`${BASE_URL}/api/products`);
  assert.equal(products.status, 200);
  const pData = await products.json();
  assert.equal(pData.ok, true);
  assert.ok(pData.items.length >= 4);
  assert.equal(pData.items[0].variants.length, 8);
});

test('Admin endpoints reject unauthenticated requests', async () => {
  const res = await fetch(`${BASE_URL}/api/admin/products`);
  assert.equal(res.status, 401);

  const rev = await fetch(`${BASE_URL}/api/admin/reviews/rev-1/approve`, { method: 'POST' });
  assert.equal(rev.status, 401);
});

test('Public review submission creates pending review hidden from public queries', async () => {
  const submit = await fetch(`${BASE_URL}/api/reviews`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      product_id: 'keywear-keychain',
      customer_name: 'Test Customer',
      customer_email: 'test@example.com',
      variant_colour: 'orange',
      rating: 5,
      title: 'Great OLED face',
      comment: 'Really compact and fun everyday companion.'
    })
  });
  assert.equal(submit.status, 201);
  const sData = await submit.json();
  assert.equal(sData.status, 'pending');

  const pub = await fetch(`${BASE_URL}/api/products/keywear-keychain/reviews`);
  const pubData = await pub.json();
  const found = (pubData.items || []).find((r) => r.id === sData.id);
  assert.equal(found, undefined);
});
