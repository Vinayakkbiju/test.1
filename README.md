# KEY WEAR — E-Commerce Backend, Admin Panel & CMS

A complete, production-oriented Cloudflare Workers + D1 + R2 + Workers Static Assets backend and Modern Graphite Admin Dashboard connected to the existing KEY WEAR HTML/CSS/Vanilla JS storefront.

---

## 1. Architecture Overview

- **Storefront (`/`)**: Existing HTML, CSS, and Vanilla JS storefront hydrated dynamically via `js/api.js` from `/api/products`, `/api/homepage`, `/api/collections`, `/api/settings/public`, and `/api/products/:id/reviews`.
- **Admin Dashboard (`/admin/`)**: Separate, role-protected administrative interface styled in the Modern Graphite palette (`#202426`, `#45494B`, `#E9DDCA`, `#D8D7D2`, `#B8ADA3`).
- **Cloudflare Worker API (`/api/*` & `/media/*`)**: Handles public storefront APIs, admin authentication, RBAC, D1 database queries (parameterized SQL), R2 image uploads/delivery, Turnstile verification, rate limiting, and audit logs.
- **Database (`migrations/`)**: 5 SQLite/D1 migrations covering admins, sessions, audit logs, categories, products, 8-colour variants, product images, stock movements, reviews, banners, homepage sections, pages, contact messages, customers, orders, coupons, and wishlists.

---

## 2. Local Development Setup

### Prerequisites
- [Node.js](https://nodejs.org/) (v20+)
- [Cloudflare Wrangler CLI](https://developers.cloudflare.com/workers/wrangler/) (`npm install` inside `worker/`)

### Steps
1. Install Worker dependencies:
   ```powershell
   cd worker
   npm install
   ```
2. Create local environment secrets from the template:
   ```powershell
   copy ..\.dev.vars.example .dev.vars
   ```
   Edit `worker/.dev.vars` and set strong random values for `INITIAL_SETUP_TOKEN` and `SESSION_SECRET`.
3. Apply D1 migrations locally:
   ```powershell
   npm run db:migrate:local
   ```
4. Start the unified local server (API + Storefront + Admin):
   ```powershell
   npm run dev
   ```
5. Open:
   - Storefront: `http://127.0.0.1:8787/`
   - Admin Setup (first run): `http://127.0.0.1:8787/admin/setup.html`

---

## 3. Initial Super Admin Provisioning

1. Ensure `INITIAL_SETUP_TOKEN` is set in `.dev.vars` (local) or via `wrangler secret put INITIAL_SETUP_TOKEN` (production).
2. Navigate to `/admin/setup.html`.
3. Enter the `INITIAL_SETUP_TOKEN`, your name, email, and a strong password (10+ characters with uppercase, lowercase, and numbers).
4. Once the first Super Admin is created, `POST /api/admin/setup` is **permanently disabled** (`403 SETUP_DISABLED`).

---

## 4. Production Deployment (Cloudflare)

1. Create the D1 database and R2 bucket:
   ```powershell
   npx wrangler d1 create keywear-db-prod
   npx wrangler r2 bucket create keywear-media-prod
   ```
2. Update `database_id` in `worker/wrangler.jsonc` under `env.production.d1_databases`.
3. Set production secrets:
   ```powershell
   cd worker
   npx wrangler secret put INITIAL_SETUP_TOKEN --env production
   npx wrangler secret put SESSION_SECRET --env production
   npx wrangler secret put ALLOWED_ORIGINS --env production
   npx wrangler secret put TURNSTILE_SECRET_KEY --env production
   ```
4. Apply remote D1 migrations:
   ```powershell
   npx wrangler d1 migrations apply keywear-db-prod --remote --env production
   ```
5. Deploy Worker + Static Assets:
   ```powershell
   npx wrangler deploy --env production
   ```
6. Complete one-time Super Admin provisioning at `https://<your-domain>/admin/setup.html`.

---

## 5. Database Backup & Recovery

Export a full SQLite dump from Cloudflare D1:
```powershell
cd worker
npx wrangler d1 export keywear-db-prod --remote --output=../backups/keywear-backup-$(Get-Date -Format yyyyMMdd).sql
```
To restore into a database:
```powershell
npx wrangler d1 execute keywear-db-prod --remote --file=../backups/keywear-backup-YYYYMMDD.sql
```

---

## 6. Integrations Requiring External Accounts / Credentials

The backend and storefront include integration boundaries for these external services, which remain inactive until you supply real credentials:
1. **Cloudflare Turnstile**: Set `TURNSTILE_SECRET_KEY` and `TURNSTILE_SITE_KEY` for production bot protection on public review and contact forms.
2. **Payment Gateway (Razorpay / Stripe)**: Configure `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` (or Stripe equivalents) and enable the provider in Admin Settings. Orders remain `payment_status = 'pending'` until a verified gateway webhook confirms payment.
3. **Transactional Email (Resend / MailChannels)**: Set `EMAIL_API_KEY` and `EMAIL_FROM` to send password reset links via email in production.

---

## 7. REST API Reference

### Public Storefront Endpoints
- `GET /api/health` — API health check
- `GET /api/products` — List active products (`q`, `category`, `sort`, `page`, `limit`)
- `GET /api/products/:slug` — Single active product with variants, images, and approved review summary
- `GET /api/products/:id/reviews` — Approved reviews for a product (emails excluded)
- `POST /api/reviews` — Submit review (Turnstile + rate limited; created as `pending`; verified purchase checked against paid orders)
- `GET /api/banners` — Published banners within active schedule window
- `GET /api/homepage` — Active homepage sections and published banners
- `GET /api/collections` — Active collections
- `GET /api/pages/:slug` — Structured page content (`about`, `faq`, `contact`, `shipping-policy`, `return-policy`, `privacy-policy`, `terms`)
- `POST /api/contact` — Submit contact enquiry (Turnstile + rate limited)
- `POST /api/coupons/validate` — Server-side coupon validation and discount calculation
- `POST /api/orders` — Create order with server-side prices, discounts, tax, shipping, and stock reservation
- `POST /api/orders/track` — Lookup order status and timeline by reference + email/phone
- `POST /api/webhooks/payment` — HMAC-SHA256 verified payment gateway webhook
- `POST /api/wishlists/toggle` — Record wishlist saves for analytics
- `GET /api/settings/public` — Public store config, shipping methods, and Turnstile site key

### Admin Endpoints (Cookie Session + `X-CSRF-Token` + RBAC)
- `GET /api/admin/setup-status`, `POST /api/admin/setup`, `POST /api/admin/login`, `POST /api/admin/logout`, `GET /api/admin/me`, `POST /api/admin/password-reset/request`, `POST /api/admin/password-reset/confirm`
- `GET/POST /api/admin/products`, `GET/PUT/DELETE /api/admin/products/:id`, `POST /api/admin/products/:id/duplicate`
- `POST /api/admin/products/:id/variants`, `PUT/DELETE /api/admin/variants/:id`
- `POST /api/admin/products/:id/images`, `DELETE /api/admin/product-images/:id`
- `GET/POST /api/admin/categories`, `GET/POST /api/admin/collections`
- `GET /api/admin/reviews`, `GET/DELETE /api/admin/reviews/:id`, `POST /api/admin/reviews/:id/{approve|reject|flag|reply}`
- `GET/POST /api/admin/banners`, `PUT/DELETE /api/admin/banners/:id`, `POST /api/admin/banners/:id/{publish|disable}`
- `GET/POST /api/admin/homepage-sections`, `PUT/DELETE /api/admin/homepage-sections/:id`
- `GET /api/admin/pages`, `PUT /api/admin/pages/:slug`
- `GET /api/admin/contact-messages`, `PUT /api/admin/contact-messages/:id`
- `GET /api/admin/orders`, `GET /api/admin/orders/:id`, `PUT /api/admin/orders/:id/{status|tracking}`
- `GET /api/admin/customers`, `GET/PUT /api/admin/customers/:id`
- `GET/POST /api/admin/coupons`, `PUT/DELETE /api/admin/coupons/:id`
- `POST /api/admin/media/upload`, `GET /api/admin/media`, `DELETE /api/admin/media/:id`
- `GET /api/admin/analytics/{overview|sales|products|reviews}`
- `GET/POST /api/admin/users`, `PUT /api/admin/users/:id`
- `GET /api/admin/settings`, `PUT /api/admin/settings/:key`
- `GET /api/admin/activity-logs`

---

## 8. Running Tests

- **Unit Tests** (crypto, validation, RBAC, coupon calculation):
  ```powershell
  node --test tests/unit.test.js
  ```
- **Integration Tests** (requires `npm run dev` running in `worker/`):
  ```powershell
  node --test tests/integration.test.js
  ```
