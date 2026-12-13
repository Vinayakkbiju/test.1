-- Migration 0005: Seed Initial KEY WEAR Catalog, 8-Colour Variants, Collections, CMS Sections, Pages, and Settings
PRAGMA foreign_keys = ON;

INSERT OR IGNORE INTO categories (id, name, slug, description, display_order, is_active) VALUES
  ('cat-keychains', 'Digital Smart Keychains', 'keychains', 'Pocket-sized OLED digital companions in eight signature colour editions.', 1, 1),
  ('cat-accessories', 'Accessories', 'accessories', 'Clips, cables, and everyday carry essentials.', 2, 1);

INSERT OR IGNORE INTO products (id, name, slug, short_description, description, price, sale_price, category_id, tier_label, has_ai, is_pro, status, is_featured, featured_rank, release_order) VALUES
  ('keywear-keychain', 'KEY WEAR Keychain', 'keychain', 'Essential Edition · OLED expressions, digital time, alerts, GPS & mini-games.', 'Our signature pocket-sized digital companion featuring an OLED display with animated facial expressions, time display, smart alerts, GPS-related functionality, mini-games, motion interaction, haptic feedback, and USB-C charging.', 1200, NULL, 'cat-keychains', 'Essential Edition', 0, 0, 'active', 1, 1, 1),
  ('keywear-keychain-ai', 'KEY WEAR Keychain with AI', 'keychain-with-ai', 'AI Companion · Core KEY WEAR features with built-in AI companion capabilities.', 'Combines every core KEY WEAR feature — OLED expressions, time, alerts, GPS support, mini-games, and USB-C — with built-in AI companion capabilities.', 1500, NULL, 'cat-keychains', 'AI Companion', 1, 0, 'active', 1, 2, 2),
  ('keywear-keychain-pro', 'KEY WEAR Keychain Pro', 'keychain-pro', 'Pro Hardware · Upgraded Pro-tier hardware with full OLED companion features.', 'Built for enthusiasts seeking our Pro-tier hardware alongside animated OLED expressions, digital time, smart alerts, GPS support, mini-games, motion haptics, and USB-C charging.', 2000, NULL, 'cat-keychains', 'Pro Hardware', 0, 1, 'active', 1, 3, 3),
  ('keywear-keychain-pro-ai', 'KEY WEAR Keychain Pro with AI', 'keychain-pro-with-ai', 'Flagship Pro + AI · Pro-tier hardware united with AI companion intelligence.', 'Our flagship Pro + AI edition uniting Pro-tier hardware with AI companion features, OLED expressions, digital clock, smart alerts, GPS support, mini-games, motion haptics, and USB-C charging.', 2200, NULL, 'cat-keychains', 'Flagship Pro + AI', 1, 1, 'active', 1, 4, 4);

-- 8 Official KEY WEAR Colour Variants for KEY WEAR Keychain
INSERT OR IGNORE INTO product_variants (id, product_id, colour_name, colour_slug, finish_label, colour_hex, sku, stock_quantity, low_stock_threshold, status, display_order, description) VALUES
  ('var-kw-orange',   'keywear-keychain', 'Orange',   'orange',   'Safety Orange', '#E95B2B', 'KW-01-ORG', 25, 5, 'active', 1, 'Vibrant matte orange that brings instant energy to any everyday bag.'),
  ('var-kw-burgundy', 'keywear-keychain', 'Burgundy', 'burgundy', 'Deep Burgundy', '#6B2432', 'KW-01-BRG', 25, 5, 'active', 2, 'Warm, architectural wine-red paired with brushed metal hardware.'),
  ('var-kw-black',    'keywear-keychain', 'Black',    'black',    'Matte Black',   '#212224', 'KW-01-BLK', 25, 5, 'active', 3, 'Understated matte black framing the crisp glowing OLED face.'),
  ('var-kw-white',    'keywear-keychain', 'White',    'white',    'Ceramic White', '#EAEAE6', 'KW-01-WHT', 25, 5, 'active', 4, 'Soft ceramic white shell contrasting cleanly with the jet-black display.'),
  ('var-kw-blue',     'keywear-keychain', 'Blue',     'blue',     'Cobalt Slate',  '#39679A', 'KW-01-BLU', 25, 5, 'active', 5, 'Calm slate-cobalt blue with a soft-touch matte finish.'),
  ('var-kw-green',    'keywear-keychain', 'Green',    'green',    'Forest Sage',   '#3D6957', 'KW-01-GRN', 25, 5, 'active', 6, 'Grounded botanical green inspired by timeless outdoor carry.'),
  ('var-kw-pink',     'keywear-keychain', 'Pink',     'pink',     'Blossom Pink',  '#E592A3', 'KW-01-PNK', 25, 5, 'active', 7, 'Playful, warm blossom pink with expressive pixel charm.'),
  ('var-kw-purple',   'keywear-keychain', 'Purple',   'purple',   'Iris Purple',   '#6B55A4', 'KW-01-PRP', 25, 5, 'active', 8, 'Expressive iris purple crafted to stand out on keys or straps.');

-- 8 Official KEY WEAR Colour Variants for KEY WEAR Keychain with AI
INSERT OR IGNORE INTO product_variants (id, product_id, colour_name, colour_slug, finish_label, colour_hex, sku, stock_quantity, low_stock_threshold, status, display_order, description) VALUES
  ('var-kwai-orange',   'keywear-keychain-ai', 'Orange',   'orange',   'Safety Orange', '#E95B2B', 'KW-AI-ORG', 20, 5, 'active', 1, 'Vibrant matte orange that brings instant energy to any everyday bag.'),
  ('var-kwai-burgundy', 'keywear-keychain-ai', 'Burgundy', 'burgundy', 'Deep Burgundy', '#6B2432', 'KW-AI-BRG', 20, 5, 'active', 2, 'Warm, architectural wine-red paired with brushed metal hardware.'),
  ('var-kwai-black',    'keywear-keychain-ai', 'Black',    'black',    'Matte Black',   '#212224', 'KW-AI-BLK', 20, 5, 'active', 3, 'Understated matte black framing the crisp glowing OLED face.'),
  ('var-kwai-white',    'keywear-keychain-ai', 'White',    'white',    'Ceramic White', '#EAEAE6', 'KW-AI-WHT', 20, 5, 'active', 4, 'Soft ceramic white shell contrasting cleanly with the jet-black display.'),
  ('var-kwai-blue',     'keywear-keychain-ai', 'Blue',     'blue',     'Cobalt Slate',  '#39679A', 'KW-AI-BLU', 20, 5, 'active', 5, 'Calm slate-cobalt blue with a soft-touch matte finish.'),
  ('var-kwai-green',    'keywear-keychain-ai', 'Green',    'green',    'Forest Sage',   '#3D6957', 'KW-AI-GRN', 20, 5, 'active', 6, 'Grounded botanical green inspired by timeless outdoor carry.'),
  ('var-kwai-pink',     'keywear-keychain-ai', 'Pink',     'pink',    'Blossom Pink',  '#E592A3', 'KW-AI-PNK', 20, 5, 'active', 7, 'Playful, warm blossom pink with expressive pixel charm.'),
  ('var-kwai-purple',   'keywear-keychain-ai', 'Purple',   'purple',   'Iris Purple',   '#6B55A4', 'KW-AI-PRP', 20, 5, 'active', 8, 'Expressive iris purple crafted to stand out on keys or straps.');

-- 8 Official KEY WEAR Colour Variants for KEY WEAR Keychain Pro
INSERT OR IGNORE INTO product_variants (id, product_id, colour_name, colour_slug, finish_label, colour_hex, sku, stock_quantity, low_stock_threshold, status, display_order, description) VALUES
  ('var-kwpro-orange',   'keywear-keychain-pro', 'Orange',   'orange',   'Safety Orange', '#E95B2B', 'KW-PRO-ORG', 15, 5, 'active', 1, 'Vibrant matte orange that brings instant energy to any everyday bag.'),
  ('var-kwpro-burgundy', 'keywear-keychain-pro', 'Burgundy', 'burgundy', 'Deep Burgundy', '#6B2432', 'KW-PRO-BRG', 15, 5, 'active', 2, 'Warm, architectural wine-red paired with brushed metal hardware.'),
  ('var-kwpro-black',    'keywear-keychain-pro', 'Black',    'black',    'Matte Black',   '#212224', 'KW-PRO-BLK', 15, 5, 'active', 3, 'Understated matte black framing the crisp glowing OLED face.'),
  ('var-kwpro-white',    'keywear-keychain-pro', 'White',    'white',    'Ceramic White', '#EAEAE6', 'KW-PRO-WHT', 15, 5, 'active', 4, 'Soft ceramic white shell contrasting cleanly with the jet-black display.'),
  ('var-kwpro-blue',     'keywear-keychain-pro', 'Blue',     'blue',     'Cobalt Slate',  '#39679A', 'KW-PRO-BLU', 15, 5, 'active', 5, 'Calm slate-cobalt blue with a soft-touch matte finish.'),
  ('var-kwpro-green',    'keywear-keychain-pro', 'Green',    'green',    'Forest Sage',   '#3D6957', 'KW-PRO-GRN', 15, 5, 'active', 6, 'Grounded botanical green inspired by timeless outdoor carry.'),
  ('var-kwpro-pink',     'keywear-keychain-pro', 'Pink',     'pink',    'Blossom Pink',  '#E592A3', 'KW-PRO-PNK', 15, 5, 'active', 7, 'Playful, warm blossom pink with expressive pixel charm.'),
  ('var-kwpro-purple',   'keywear-keychain-pro', 'Purple',   'purple',   'Iris Purple',   '#6B55A4', 'KW-PRO-PRP', 15, 5, 'active', 8, 'Expressive iris purple crafted to stand out on keys or straps.');

-- 8 Official KEY WEAR Colour Variants for KEY WEAR Keychain Pro with AI
INSERT OR IGNORE INTO product_variants (id, product_id, colour_name, colour_slug, finish_label, colour_hex, sku, stock_quantity, low_stock_threshold, status, display_order, description) VALUES
  ('var-kwpai-orange',   'keywear-keychain-pro-ai', 'Orange',   'orange',   'Safety Orange', '#E95B2B', 'KW-PAI-ORG', 15, 5, 'active', 1, 'Vibrant matte orange that brings instant energy to any everyday bag.'),
  ('var-kwpai-burgundy', 'keywear-keychain-pro-ai', 'Burgundy', 'burgundy', 'Deep Burgundy', '#6B2432', 'KW-PAI-BRG', 15, 5, 'active', 2, 'Warm, architectural wine-red paired with brushed metal hardware.'),
  ('var-kwpai-black',    'keywear-keychain-pro-ai', 'Black',    'black',    'Matte Black',   '#212224', 'KW-PAI-BLK', 15, 5, 'active', 3, 'Understated matte black framing the crisp glowing OLED face.'),
  ('var-kwpai-white',    'keywear-keychain-pro-ai', 'White',    'white',    'Ceramic White', '#EAEAE6', 'KW-PAI-WHT', 15, 5, 'active', 4, 'Soft ceramic white shell contrasting cleanly with the jet-black display.'),
  ('var-kwpai-blue',     'keywear-keychain-pro-ai', 'Blue',     'blue',     'Cobalt Slate',  '#39679A', 'KW-PAI-BLU', 15, 5, 'active', 5, 'Calm slate-cobalt blue with a soft-touch matte finish.'),
  ('var-kwpai-green',    'keywear-keychain-pro-ai', 'Green',    'green',    'Forest Sage',   '#3D6957', 'KW-PAI-GRN', 15, 5, 'active', 6, 'Grounded botanical green inspired by timeless outdoor carry.'),
  ('var-kwpai-pink',     'keywear-keychain-pro-ai', 'Pink',     'pink',    'Blossom Pink',  '#E592A3', 'KW-PAI-PNK', 15, 5, 'active', 7, 'Playful, warm blossom pink with expressive pixel charm.'),
  ('var-kwpai-purple',   'keywear-keychain-pro-ai', 'Purple',   'purple',   'Iris Purple',   '#6B55A4', 'KW-PAI-PRP', 15, 5, 'active', 8, 'Expressive iris purple crafted to stand out on keys or straps.');

-- Seed variant images for all 4 KEY WEAR models + shared lifestyle/detail gallery
INSERT OR IGNORE INTO product_images (id, product_id, variant_id, image_url, thumb_url, alt_text, caption, display_order) VALUES
  ('img-kw-orange',   'keywear-keychain', 'var-kw-orange',   'assets/images/color-orange.jpg',   'assets/images/sm/color-orange.jpg',   'KEY WEAR Keychain in Orange',   'Safety Orange finish', 1),
  ('img-kw-burgundy', 'keywear-keychain', 'var-kw-burgundy', 'assets/images/color-burgundy.jpg', 'assets/images/sm/color-burgundy.jpg', 'KEY WEAR Keychain in Burgundy', 'Deep Burgundy finish', 2),
  ('img-kw-black',    'keywear-keychain', 'var-kw-black',    'assets/images/color-black.jpg',    'assets/images/sm/color-black.jpg',    'KEY WEAR Keychain in Black',    'Matte Black finish', 3),
  ('img-kw-white',    'keywear-keychain', 'var-kw-white',    'assets/images/color-white.jpg',    'assets/images/sm/color-white.jpg',    'KEY WEAR Keychain in White',    'Ceramic White finish', 4),
  ('img-kw-blue',     'keywear-keychain', 'var-kw-blue',     'assets/images/color-blue.jpg',     'assets/images/sm/color-blue.jpg',     'KEY WEAR Keychain in Blue',     'Cobalt Slate finish', 5),
  ('img-kw-green',    'keywear-keychain', 'var-kw-green',    'assets/images/color-green.jpg',    'assets/images/sm/color-green.jpg',    'KEY WEAR Keychain in Green',    'Forest Sage finish', 6),
  ('img-kw-pink',     'keywear-keychain', 'var-kw-pink',     'assets/images/color-pink.jpg',     'assets/images/sm/color-pink.jpg',     'KEY WEAR Keychain in Pink',     'Blossom Pink finish', 7),
  ('img-kw-purple',   'keywear-keychain', 'var-kw-purple',   'assets/images/color-purple.jpg',   'assets/images/sm/color-purple.jpg',   'KEY WEAR Keychain in Purple',   'Iris Purple finish', 8),

  ('img-kwai-orange',   'keywear-keychain-ai', 'var-kwai-orange',   'assets/images/color-orange.jpg',   'assets/images/sm/color-orange.jpg',   'KEY WEAR Keychain with AI in Orange',   'Safety Orange finish', 1),
  ('img-kwai-burgundy', 'keywear-keychain-ai', 'var-kwai-burgundy', 'assets/images/color-burgundy.jpg', 'assets/images/sm/color-burgundy.jpg', 'KEY WEAR Keychain with AI in Burgundy', 'Deep Burgundy finish', 2),
  ('img-kwai-black',    'keywear-keychain-ai', 'var-kwai-black',    'assets/images/color-black.jpg',    'assets/images/sm/color-black.jpg',    'KEY WEAR Keychain with AI in Black',    'Matte Black finish', 3),
  ('img-kwai-white',    'keywear-keychain-ai', 'var-kwai-white',    'assets/images/color-white.jpg',    'assets/images/sm/color-white.jpg',    'KEY WEAR Keychain with AI in White',    'Ceramic White finish', 4),
  ('img-kwai-blue',     'keywear-keychain-ai', 'var-kwai-blue',     'assets/images/color-blue.jpg',     'assets/images/sm/color-blue.jpg',     'KEY WEAR Keychain with AI in Blue',     'Cobalt Slate finish', 5),
  ('img-kwai-green',    'keywear-keychain-ai', 'var-kwai-green',    'assets/images/color-green.jpg',    'assets/images/sm/color-green.jpg',    'KEY WEAR Keychain with AI in Green',    'Forest Sage finish', 6),
  ('img-kwai-pink',     'keywear-keychain-ai', 'var-kwai-pink',     'assets/images/color-pink.jpg',     'assets/images/sm/color-pink.jpg',     'KEY WEAR Keychain with AI in Pink',     'Blossom Pink finish', 7),
  ('img-kwai-purple',   'keywear-keychain-ai', 'var-kwai-purple',   'assets/images/color-purple.jpg',   'assets/images/sm/color-purple.jpg',   'KEY WEAR Keychain with AI in Purple',   'Iris Purple finish', 8),

  ('img-kwpro-orange',   'keywear-keychain-pro', 'var-kwpro-orange',   'assets/images/color-orange.jpg',   'assets/images/sm/color-orange.jpg',   'KEY WEAR Keychain Pro in Orange',   'Safety Orange finish', 1),
  ('img-kwpro-burgundy', 'keywear-keychain-pro', 'var-kwpro-burgundy', 'assets/images/color-burgundy.jpg', 'assets/images/sm/color-burgundy.jpg', 'KEY WEAR Keychain Pro in Burgundy', 'Deep Burgundy finish', 2),
  ('img-kwpro-black',    'keywear-keychain-pro', 'var-kwpro-black',    'assets/images/color-black.jpg',    'assets/images/sm/color-black.jpg',    'KEY WEAR Keychain Pro in Black',    'Matte Black finish', 3),
  ('img-kwpro-white',    'keywear-keychain-pro', 'var-kwpro-white',    'assets/images/color-white.jpg',    'assets/images/sm/color-white.jpg',    'KEY WEAR Keychain Pro in White',    'Ceramic White finish', 4),
  ('img-kwpro-blue',     'keywear-keychain-pro', 'var-kwpro-blue',     'assets/images/color-blue.jpg',     'assets/images/sm/color-blue.jpg',     'KEY WEAR Keychain Pro in Blue',     'Cobalt Slate finish', 5),
  ('img-kwpro-green',    'keywear-keychain-pro', 'var-kwpro-green',    'assets/images/color-green.jpg',    'assets/images/sm/color-green.jpg',    'KEY WEAR Keychain Pro in Green',    'Forest Sage finish', 6),
  ('img-kwpro-pink',     'keywear-keychain-pro', 'var-kwpro-pink',     'assets/images/color-pink.jpg',     'assets/images/sm/color-pink.jpg',     'KEY WEAR Keychain Pro in Pink',     'Blossom Pink finish', 7),
  ('img-kwpro-purple',   'keywear-keychain-pro', 'var-kwpro-purple',   'assets/images/color-purple.jpg',   'assets/images/sm/color-purple.jpg',   'KEY WEAR Keychain Pro in Purple',   'Iris Purple finish', 8),

  ('img-kwpai-orange',   'keywear-keychain-pro-ai', 'var-kwpai-orange',   'assets/images/color-orange.jpg',   'assets/images/sm/color-orange.jpg',   'KEY WEAR Keychain Pro with AI in Orange',   'Safety Orange finish', 1),
  ('img-kwpai-burgundy', 'keywear-keychain-pro-ai', 'var-kwpai-burgundy', 'assets/images/color-burgundy.jpg', 'assets/images/sm/color-burgundy.jpg', 'KEY WEAR Keychain Pro with AI in Burgundy', 'Deep Burgundy finish', 2),
  ('img-kwpai-black',    'keywear-keychain-pro-ai', 'var-kwpai-black',    'assets/images/color-black.jpg',    'assets/images/sm/color-black.jpg',    'KEY WEAR Keychain Pro with AI in Black',    'Matte Black finish', 3),
  ('img-kwpai-white',    'keywear-keychain-pro-ai', 'var-kwpai-white',    'assets/images/color-white.jpg',    'assets/images/sm/color-white.jpg',    'KEY WEAR Keychain Pro with AI in White',    'Ceramic White finish', 4),
  ('img-kwpai-blue',     'keywear-keychain-pro-ai', 'var-kwpai-blue',     'assets/images/color-blue.jpg',     'assets/images/sm/color-blue.jpg',     'KEY WEAR Keychain Pro with AI in Blue',     'Cobalt Slate finish', 5),
  ('img-kwpai-green',    'keywear-keychain-pro-ai', 'var-kwpai-green',    'assets/images/color-green.jpg',    'assets/images/sm/color-green.jpg',    'KEY WEAR Keychain Pro with AI in Green',    'Forest Sage finish', 6),
  ('img-kwpai-pink',     'keywear-keychain-pro-ai', 'var-kwpai-pink',     'assets/images/color-pink.jpg',     'assets/images/sm/color-pink.jpg',     'KEY WEAR Keychain Pro with AI in Pink',     'Blossom Pink finish', 7),
  ('img-kwpai-purple',   'keywear-keychain-pro-ai', 'var-kwpai-purple',   'assets/images/color-purple.jpg',   'assets/images/sm/color-purple.jpg',   'KEY WEAR Keychain Pro with AI in Purple',   'Iris Purple finish', 8),

  ('img-kw-detail-macro', 'keywear-keychain', NULL, 'assets/images/detail-macro-hardware.jpg', 'assets/images/sm/detail-macro-hardware.jpg', 'Macro view of KEY WEAR OLED display and side button', 'OLED expressions & metal attachment', 9),
  ('img-kw-detail-usbc',  'keywear-keychain', NULL, 'assets/images/detail-back-usbc.jpg',      'assets/images/sm/detail-back-usbc.jpg',      'Back casing and USB-C charging port',                  'USB-C charging port', 10);

-- Collections
INSERT OR IGNORE INTO collections (id, title, slug, eyebrow, description, image_url, thumb_url, shop_href, display_order, is_active) VALUES
  ('best-sellers', 'Best Sellers', 'best-sellers', 'All 4 Keychain Models', 'Compare and shop Keychain, Keychain with AI, Keychain Pro, and Keychain Pro with AI.', 'assets/images/lifestyle-backpack.jpg', 'assets/images/sm/lifestyle-backpack.jpg', 'shop.html?sort=featured', 1, 1),
  ('new-arrivals', 'New Arrivals', 'new-arrivals', 'AI & Pro Lineup', 'Explore our newest AI-enabled and Pro-tier KEY WEAR editions.', 'assets/images/lifestyle-keys.jpg', 'assets/images/sm/lifestyle-keys.jpg', 'shop.html?sort=newest', 2, 1),
  ('signature-colours', 'Eight Signature Colours', 'signature-colours', 'Complete Palette', 'Orange, Burgundy, Black, White, Blue, Green, Pink, and Purple.', 'assets/images/hero-campaign-wide.jpg', 'assets/images/sm/hero-campaign-wide.jpg', 'shop.html', 3, 1);

INSERT OR IGNORE INTO collection_products (collection_id, product_id, display_order) VALUES
  ('best-sellers', 'keywear-keychain', 1),
  ('best-sellers', 'keywear-keychain-ai', 2),
  ('best-sellers', 'keywear-keychain-pro', 3),
  ('best-sellers', 'keywear-keychain-pro-ai', 4),
  ('new-arrivals', 'keywear-keychain-ai', 1),
  ('new-arrivals', 'keywear-keychain-pro', 2),
  ('new-arrivals', 'keywear-keychain-pro-ai', 3),
  ('signature-colours', 'keywear-keychain', 1);

-- Default Homepage Sections
INSERT OR IGNORE INTO homepage_sections (id, section_type, title, subtitle, configuration_json, display_order, is_active) VALUES
  ('sec-hero', 'hero_banner', 'SMALL TECH. BIG PERSONALITY.', 'Meet your new favourite everyday companion. An expressive OLED smart keychain with digital time, alerts, mini-games, motion haptics, and USB-C charging.', '{"ctaText":"Shop Now","ctaUrl":"shop.html","secondaryCtaText":"Discover More","secondaryCtaUrl":"product.html?color=orange"}', 1, 1),
  ('sec-featured-products', 'featured_product', 'Shop KEY WEAR Editions', '4 Keychain Models · 8 Colours Each', '{"productIds":["keywear-keychain","keywear-keychain-ai","keywear-keychain-pro","keywear-keychain-pro-ai"]}', 2, 1),
  ('sec-featured-collections', 'featured_collection', 'Curated Collections', 'Explore by edition or colourway', '{"collectionIds":["best-sellers","new-arrivals","signature-colours"]}', 3, 1),
  ('sec-brand-info', 'brand_information', 'Built for Everyday Carry', 'Compact hardware, expressive OLED personality, and USB-C simplicity.', '{"eyebrow":"KEY WEAR Engineering"}', 4, 1),
  ('sec-faq-preview', 'faq_preview', 'Questions & Answers', 'Everything you need to know about KEY WEAR.', '{"limit":4}', 5, 1);

-- Default Content Pages
INSERT OR IGNORE INTO content_pages (id, slug, title, content_json) VALUES
  ('page-about', 'about', 'About KEY WEAR', '{"headline":"Small Tech. Big Personality.","body":"KEY WEAR creates compact, expressive digital companions designed for everyday carry."}'),
  ('page-faq', 'faq', 'Frequently Asked Questions', '{"items":[{"q":"What colours are available?","a":"All KEY WEAR models are available in Orange, Burgundy, Black, White, Blue, Green, Pink, and Purple."},{"q":"How does KEY WEAR charge?","a":"Every KEY WEAR keychain charges via a standard USB-C port."}]}'),
  ('page-contact', 'contact', 'Contact KEY WEAR', '{"headline":"Get in touch","note":"Use the contact form below and our team will respond shortly."}'),
  ('page-shipping', 'shipping-policy', 'Shipping Policy', '{"headline":"Shipping Policy","body":"Orders are dispatched from our fulfilment centre once confirmed. Tracking details are provided upon shipment."}'),
  ('page-returns', 'return-policy', 'Return Policy', '{"headline":"Return & Exchange Policy","body":"Unused items in original packaging may be eligible for return or exchange within the policy window."}'),
  ('page-privacy', 'privacy-policy', 'Privacy Policy', '{"headline":"Privacy Policy","body":"We collect only the information needed to process orders, respond to enquiries, and moderate customer reviews."}'),
  ('page-terms', 'terms', 'Terms & Conditions', '{"headline":"Terms & Conditions","body":"By placing an order on KEY WEAR, you agree to our pricing, shipping, and return terms."}');

-- Default Store Settings
INSERT OR IGNORE INTO site_settings (key, value_json) VALUES
  ('store', '{"storeName":"KEY WEAR","logoUrl":"","contactEmail":"","supportPhone":"","currency":"INR","currencySymbol":"₹","storeAddress":"","lowStockThreshold":5,"announcementEnabled":true,"announcementText":"Meet KEY WEAR — Your New Digital Companion."}'),
  ('shipping', '{"methods":[{"id":"standard","label":"Standard Delivery","eta":"3-5 business days","price":0,"enabled":true},{"id":"express","label":"Express Courier","eta":"1-2 business days","price":149,"enabled":true}]}'),
  ('tax', '{"enabled":false,"rate":0,"label":"GST"}'),
  ('payment', '{"provider":"none","configured":false,"codEnabled":false}'),
  ('social', '{"instagram":"https://www.instagram.com/","x":"https://x.com/","youtube":"https://www.youtube.com/"}');
