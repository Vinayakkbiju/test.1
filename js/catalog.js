/**
 * KEY WEAR — Catalog & Store Configuration (Single Source of Truth)
 * --------------------------------------------------------------------------
 * - Scalable catalog: push new products or accessories into KW.PRODUCTS and
 *   Homepage, Shop, Search, Bag, Wishlist and Checkout adapt automatically.
 * - Verified-only specs: unconfirmed fields remain `null` and render honestly
 *   as editable / "To be confirmed". Never fabricate technical claims.
 */
(function (global) {
  'use strict';

  const KW = (global.KEYWEAR = global.KEYWEAR || {});

  /* ------------------------------------------------------------------ */
  /* Store Configuration (Editable)                                      */
  /* ------------------------------------------------------------------ */
  KW.CONFIG = {
    brandName: 'KEY WEAR',
    currency: 'INR',
    currencySymbol: '₹',
    isPlaceholderPricing: false,

    // Section 1 — Editable Announcement Bar (set enabled: false to hide)
    announcement: {
      enabled: true,
      text: 'Meet KEY WEAR — Your New Digital Companion.',
      linkLabel: '',
      href: ''
    },

    // Support channels — fill in once live channels are active
    contact: {
      email: '',
      phone: '',
      hours: ''
    },

    // Planned payment options for Indian shoppers (active once gateway credentials are configured)
    plannedPaymentMethods: ['UPI', 'Debit & Credit Cards', 'Net Banking', 'Cash on Delivery'],

    shippingMethods: [
      {
        id: 'standard',
        label: 'Standard Delivery',
        eta: 'Delivery estimate configured at launch',
        price: 0,
        priceDisplay: 'Complimentary (Placeholder)'
      },
      {
        id: 'express',
        label: 'Express Courier',
        eta: 'Priority dispatch estimate configured at launch',
        price: 149,
        priceDisplay: '₹149 (Placeholder)'
      }
    ],
    taxRatePlaceholder: 0,

    socialLinks: {
      instagram: 'https://www.instagram.com/',
      x: 'https://x.com/',
      youtube: 'https://www.youtube.com/'
    }
  };

  KW.AVAILABILITY = {
    in_stock: { label: 'In Stock', badge: 'badge--stock', purchasable: true },
    coming_soon: { label: 'Coming Soon', badge: 'badge--soon', purchasable: false },
    sold_out: { label: 'Sold Out', badge: 'badge--soon', purchasable: false }
  };

  function img(name) {
    return {
      src: 'assets/images/' + name + '.jpg',
      thumb: 'assets/images/sm/' + name + '.jpg'
    };
  }

  /* ------------------------------------------------------------------ */
  /* Flagship Product & 8 Official Colour Editions                       */
  /* Order: Orange, Burgundy, Black, White, Blue, Green, Pink, Purple    */
  /* ------------------------------------------------------------------ */
  const KEYCHAIN_COLOURS = [
    ['orange', 'KW-01-ORG', 'Orange', 'Safety Orange', '#E95B2B', 1, 'Vibrant matte orange that brings instant energy to any everyday bag.'],
    ['burgundy', 'KW-01-BRG', 'Burgundy', 'Deep Burgundy', '#6B2432', 2, 'Warm, architectural wine-red paired with brushed metal hardware.'],
    ['black', 'KW-01-BLK', 'Black', 'Matte Black', '#212224', 3, 'Understated matte black framing the crisp glowing OLED face.'],
    ['white', 'KW-01-WHT', 'White', 'Ceramic White', '#EAEAE6', 4, 'Soft ceramic white shell contrasting cleanly with the jet-black display.'],
    ['blue', 'KW-01-BLU', 'Blue', 'Cobalt Slate', '#39679A', 5, 'Calm slate-cobalt blue with a soft-touch matte finish.'],
    ['green', 'KW-01-GRN', 'Green', 'Forest Sage', '#3D6957', 6, 'Grounded botanical green inspired by timeless outdoor carry.'],
    ['pink', 'KW-01-PNK', 'Pink', 'Blossom Pink', '#E592A3', 7, 'Playful, warm blossom pink with expressive pixel charm.'],
    ['purple', 'KW-01-PRP', 'Purple', 'Iris Purple', '#6B55A4', 8, 'Expressive iris purple crafted to stand out on keys or straps.']
  ];

  const sharedGallery = [
    Object.assign(img('detail-macro-hardware'), {
      alt: 'Macro view of the KEY WEAR OLED expressions display, brushed physical side button, and metallic keychain attachment',
      caption: 'OLED expressions, physical side button & metal attachment'
    }),
    Object.assign(img('detail-back-usbc'), {
      alt: 'Back and bottom edge of the KEY WEAR keychain showing debossed wordmark, side button, and USB-C charging port',
      caption: 'Back casing, side profile & USB-C charging port'
    }),
    Object.assign(img('lifestyle-hand'), {
      alt: 'KEY WEAR Digital Smart Keychain held in hand showing its compact everyday scale',
      caption: 'Compact scale in hand'
    }),
    Object.assign(img('lifestyle-keys'), {
      alt: 'Ceramic White KEY WEAR showing 09:41 digital time display alongside everyday keys on travertine stone',
      caption: 'Digital time display with everyday keys'
    }),
    Object.assign(img('lifestyle-backpack'), {
      alt: 'Safety Orange KEY WEAR clipped onto an everyday backpack ring',
      caption: 'Clipped to an everyday backpack'
    }),
    Object.assign(img('lifestyle-travel'), {
      alt: 'Deep Burgundy KEY WEAR attached to a canvas and leather travel bag',
      caption: 'Attached to a weekend travel bag'
    })
  ];

  function makeKeychainProduct(cfg) {
    const specGroups = [
      {
        id: 'spec-display',
        title: 'Display & Physical Controls',
        open: true,
        rows: [
          { label: 'Display', value: 'Compact OLED display with animated pixel facial expressions', confirmed: true },
          { label: 'Display dimensions & resolution', value: null },
          { label: 'Physical controls', value: 'Tactile cylindrical brushed-metal side button', confirmed: true },
          { label: 'Motion & haptics', value: 'Gyroscope motion interaction · Haptic vibration feedback', confirmed: true }
        ]
      },
      {
        id: 'spec-functions',
        title: 'Smart Functions & Connectivity',
        open: true,
        rows: [
          {
            label: 'Supported functions',
            value: 'Digital time display · Smart message & notification alerts · GPS-related functionality · Built-in mini-games (Flappy Bird-style & dinosaur-jumping)',
            confirmed: true
          },
          { label: 'AI companion capabilities', value: cfg.hasAI ? null : 'Not included on this edition', confirmed: !cfg.hasAI },
          { label: 'Pro hardware specification', value: cfg.isPro ? null : 'Standard edition hardware', confirmed: !cfg.isPro },
          { label: 'Connectivity & phone pairing', value: null }
        ]
      },
      {
        id: 'spec-power',
        title: 'Power, Dimensions & What’s Included',
        open: false,
        rows: [
          { label: 'Charging connection', value: 'USB-C port', confirmed: true },
          { label: 'Battery capacity', value: null },
          { label: 'Dimensions', value: null },
          { label: 'Weight', value: null },
          { label: 'Keychain attachment', value: 'Integrated brushed-metal top loop & carabiner clip', confirmed: true },
          { label: 'Available colours', value: 'Orange · Burgundy · Black · White · Blue · Green · Pink · Purple', confirmed: true },
          { label: 'What’s included in the box', value: cfg.name + ' · Integrated metal keychain attachment (additional box accessories to be confirmed)', confirmed: true }
        ]
      }
    ];

    const item = {
      id: cfg.id,
      handle: cfg.handle,
      name: cfg.name,
      shortName: cfg.shortName,
      type: cfg.type,
      tierLabel: cfg.tierLabel,
      hasAI: !!cfg.hasAI,
      isPro: !!cfg.isPro,
      searchKeywords:
        'oled display animated facial expressions digital time clock smart message notification alerts gps functionality mini games flappy bird dinosaur gyroscope motion interaction haptic feedback usb-c charging carabiner clip keychain ' +
        cfg.extraKeywords,
      description: cfg.description,
      featuredRank: cfg.featuredRank,
      releaseOrder: cfg.releaseOrder,
      variants: KEYCHAIN_COLOURS.map(function (c) {
        const im = img('color-' + c[0]);
        return {
          slug: c[0],
          sku: c[1].replace('KW-01-', cfg.skuPrefix + '-'),
          name: c[2],
          finishLabel: c[3],
          hex: c[4],
          shellHex: c[4],
          image: im.src,
          thumb: im.thumb,
          price: cfg.price, // Editable placeholder price
          availability: 'in_stock',
          featuredRank: c[5],
          releaseOrder: c[5],
          description: c[6]
        };
      }),
      gallery: sharedGallery,
      specGroups: specGroups,
      specs: specGroups.reduce(function (acc, g) { return acc.concat(g.rows); }, []),
      box: [
        {
          title: cfg.name,
          note: 'Finished in your chosen colour edition with integrated OLED display and side button.',
          confirmed: true,
          useVariantImage: true
        },
        {
          title: 'Integrated Metal Keychain Attachment',
          note: 'Brushed metallic top loop and carabiner clip ready for keys, straps, and bags.',
          confirmed: true,
          image: img('detail-macro-hardware')
        }
      ],
      boxUnconfirmedNote:
        'Charging cable inclusion, printed quick-start documentation, and final retail packaging photography remain editable in js/catalog.js until box contents are finalised.'
    };
    return item;
  }

  KW.PRODUCTS = [
    makeKeychainProduct({
      id: 'keywear-keychain',
      handle: 'keychain',
      name: 'KEY WEAR Keychain',
      shortName: 'Keychain',
      type: 'Keychain',
      tierLabel: 'Essential Edition',
      skuPrefix: 'KW-01',
      price: 1200,
      featuredRank: 1,
      releaseOrder: 1,
      hasAI: false,
      isPro: false,
      extraKeywords: 'standard essential classic digital smart keychain',
      description:
        'Our signature pocket-sized digital companion featuring an OLED display with animated facial expressions, time display, smart alerts, GPS-related functionality, mini-games, motion interaction, haptic feedback, and USB-C charging.'
    }),
    makeKeychainProduct({
      id: 'keywear-keychain-ai',
      handle: 'keychain-with-ai',
      name: 'KEY WEAR Keychain with AI',
      shortName: 'Keychain with AI',
      type: 'Keychain with AI',
      tierLabel: 'AI Companion',
      skuPrefix: 'KW-AI',
      price: 1500,
      featuredRank: 2,
      releaseOrder: 2,
      hasAI: true,
      isPro: false,
      extraKeywords: 'ai artificial intelligence assistant voice smart companion',
      description:
        'Combines every core KEY WEAR feature — OLED expressions, time, alerts, GPS support, mini-games, and USB-C — with built-in AI companion capabilities (detailed AI specs editable in js/catalog.js).'
    }),
    makeKeychainProduct({
      id: 'keywear-keychain-pro',
      handle: 'keychain-pro',
      name: 'KEY WEAR Keychain Pro',
      shortName: 'Keychain Pro',
      type: 'Keychain Pro',
      tierLabel: 'Pro Hardware',
      skuPrefix: 'KW-PRO',
      price: 2000,
      featuredRank: 3,
      releaseOrder: 3,
      hasAI: false,
      isPro: true,
      extraKeywords: 'pro upgraded hardware performance edition',
      description:
        'Built for enthusiasts seeking our Pro-tier hardware alongside animated OLED expressions, digital time, smart alerts, GPS support, mini-games, motion haptics, and USB-C charging (Pro specs editable in js/catalog.js).'
    }),
    makeKeychainProduct({
      id: 'keywear-keychain-pro-ai',
      handle: 'keychain-pro-with-ai',
      name: 'KEY WEAR Keychain Pro with AI',
      shortName: 'Keychain Pro with AI',
      type: 'Keychain Pro with AI',
      tierLabel: 'Flagship Pro + AI',
      skuPrefix: 'KW-PAI',
      price: 2200,
      featuredRank: 4,
      releaseOrder: 4,
      hasAI: true,
      isPro: true,
      extraKeywords: 'pro ai flagship artificial intelligence assistant top tier',
      description:
        'Our flagship Pro + AI edition uniting Pro-tier hardware with AI companion features, OLED expressions, digital clock, smart alerts, GPS support, mini-games, motion haptics, and USB-C charging.'
    })
  ];
  KW.PRODUCT = KW.PRODUCTS[0];
  KW.VARIANTS = KW.PRODUCT.variants;

  /* ------------------------------------------------------------------ */
  /* Curated Collections (Only collections containing actual products)   */
  /* ------------------------------------------------------------------ */
  KW.COLLECTIONS = [
    {
      id: 'best-sellers',
      title: 'Best Sellers',
      eyebrow: 'All 4 Keychain Models',
      description: 'Compare and shop Keychain, Keychain with AI, Keychain Pro, and Keychain Pro with AI.',
      href: 'collections.html#best-sellers',
      shopHref: 'shop.html?sort=featured',
      image: img('lifestyle-backpack').src,
      thumb: img('lifestyle-backpack').thumb,
      productHandles: ['keychain', 'keychain-with-ai', 'keychain-pro', 'keychain-pro-with-ai'],
      variantSlugs: ['orange', 'burgundy', 'black', 'white']
    },
    {
      id: 'new-arrivals',
      title: 'New Arrivals',
      eyebrow: 'AI & Pro Lineup',
      description: 'Explore our newest AI-enabled and Pro-tier KEY WEAR editions.',
      href: 'collections.html#new-arrivals',
      shopHref: 'shop.html?sort=newest',
      image: img('lifestyle-keys').src,
      thumb: img('lifestyle-keys').thumb,
      productHandles: ['keychain-with-ai', 'keychain-pro', 'keychain-pro-with-ai'],
      variantSlugs: ['blue', 'green', 'purple']
    },
    {
      id: 'popular-colours',
      title: 'Popular Colours',
      eyebrow: 'Signature Shades',
      description: 'Every keychain model is available in eight true-to-device matte finishes.',
      href: 'collections.html#popular-colours',
      shopHref: 'shop.html?color=orange',
      image: img('lifestyle-travel').src,
      thumb: img('lifestyle-travel').thumb,
      productHandles: ['keychain'],
      variantSlugs: ['orange', 'burgundy', 'black', 'white']
    }
  ];

  KW.POPULAR_SEARCHES = [
    'Keychain',
    'Keychain with AI',
    'Keychain Pro',
    'Keychain Pro with AI',
    'Orange',
    'OLED Expressions',
    'USB-C'
  ];

  /* ------------------------------------------------------------------ */
  /* Product Customisation Editions                                      */
  /* ------------------------------------------------------------------ */
  KW.EDITIONS = [
    {
      id: 'parent',
      name: 'Parent Edition',
      badge: 'Family & Everyday Care',
      summary: 'Tailored for parents keeping keys, bags, and family routines organized.',
      defaultFeatures: ['time', 'notifications', 'gps', 'haptics', 'usbc']
    },
    {
      id: 'relationship',
      name: 'Relationship Edition',
      badge: 'Shared Moments',
      summary: 'Expressive OLED moods and playful features crafted for partners and close companions.',
      defaultFeatures: ['oled', 'notifications', 'games', 'haptics', 'usbc']
    },
    {
      id: 'student',
      name: 'Student Edition',
      badge: 'Campus & Commute',
      summary: 'Built for backpacks, study sessions, and quick downtime between classes.',
      defaultFeatures: ['oled', 'time', 'games', 'gyroscope', 'usbc']
    }
  ];

  KW.getEdition = function (id) {
    if (!id) return null;
    return KW.EDITIONS.find(function (e) { return e.id === id; }) || null;
  };

  KW.TRUST_BENEFITS = [
    {
      id: 'checkout',
      title: 'Secure Guest Checkout',
      description: 'Shop freely without forced account creation. Payment gateways connect via verified server endpoints.'
    },
    {
      id: 'shipping',
      title: 'Shipping Information',
      description: 'Check PIN code notes on product pages. Final dispatch windows and courier charges are shown before payment.'
    },
    {
      id: 'support',
      title: 'Customer Support',
      description: 'Browse our searchable FAQ help centre or message our support team directly for product or order help.'
    },
    {
      id: 'returns',
      title: 'Easy Returns',
      description: 'Transparent return terms and warranty details published clearly in our Store Policies.'
    }
  ];

  /* ------------------------------------------------------------------ */
  /* Section 4 (Home) — 6 Compact Feature Strip Items                    */
  /* ------------------------------------------------------------------ */
  KW.HOME_STRIP_FEATURES = [
    { id: 'oled', label: 'OLED Display' },
    { id: 'notifications', label: 'Smart Alerts' },
    { id: 'games', label: 'Mini Games' },
    { id: 'gps', label: 'GPS Support' },
    { id: 'gyroscope', label: 'Motion & Haptics' },
    { id: 'usbc', label: 'USB-C Charging' }
  ];

  /* ------------------------------------------------------------------ */
  /* Section 3 (PDP) — 8 Interactive Product Exploration Features        */
  /* ------------------------------------------------------------------ */
  KW.FEATURES = [
    {
      id: 'oled',
      mode: 'faces',
      title: 'OLED Expressions',
      description:
        'Animated pixel-art facial expressions bring shifting moods and character to a crisp compact OLED window. Press the virtual button to cycle expressions.',
      photo: 'variant',
      alt: 'KEY WEAR front view displaying animated OLED facial expressions'
    },
    {
      id: 'time',
      mode: 'time',
      title: 'Time Display',
      description:
        'Glance at a clean digital clock whenever you reach for your keys or bag — summoned effortlessly with the side button.',
      photo: 'lifestyle-keys',
      alt: 'KEY WEAR next to everyday keys showing 09:41 on the OLED screen'
    },
    {
      id: 'notifications',
      mode: 'notify',
      title: 'Smart Notifications',
      description:
        'Receives supported message and notification alerts so subtle updates reach you quietly. Supported apps and phone OS details remain editable pending confirmation.',
      photo: 'detail-macro-hardware',
      alt: 'Macro view of the KEY WEAR OLED screen and brushed metal button'
    },
    {
      id: 'gps',
      mode: 'gps',
      title: 'GPS Functionality',
      description:
        'Built with GPS-related functionality for everyday carry peace of mind. Exact location modes and companion requirements will be published once finalised.',
      photo: 'lifestyle-travel',
      alt: 'KEY WEAR clipped to a canvas travel bag'
    },
    {
      id: 'games',
      mode: 'dino',
      title: 'Mini Games',
      description:
        'Pocket-sized downtime with built-in pixel games — including a dinosaur-jumping runner and a Flappy Bird-style flyer played using the physical side button.',
      photo: 'lifestyle-hand',
      alt: 'KEY WEAR held comfortably in one hand'
    },
    {
      id: 'gyroscope',
      mode: 'gyro',
      title: 'Gyroscope & Motion',
      description:
        'An internal gyroscope senses tilt, movement, and orientation so your keychain responds dynamically as you carry and handle it.',
      photo: 'lifestyle-backpack',
      alt: 'KEY WEAR hanging from an everyday backpack strap'
    },
    {
      id: 'haptics',
      mode: 'haptic',
      title: 'Haptic Feedback',
      description:
        'Subtle vibration pulses give tactile confirmation to alerts, games, and interactions without needing loud chimes.',
      photo: 'lifestyle-hand',
      alt: 'KEY WEAR held between thumb and fingers'
    },
    {
      id: 'usbc',
      mode: 'charge',
      title: 'USB-C Charging',
      description:
        'Tops up easily via the integrated bottom USB-C port using the same cable already on your desk. Battery capacity and charge duration are to be confirmed.',
      photo: 'detail-back-usbc',
      alt: 'Back and bottom view of KEY WEAR showing the USB-C charging port'
    }
  ];

  /* ------------------------------------------------------------------ */
  /* FAQs — Categorized, Searchable & Editable                           */
  /* ------------------------------------------------------------------ */
  KW.FAQ_CATEGORIES = [
    { id: 'product', label: 'About the Product' },
    { id: 'features', label: 'Features' },
    { id: 'usage', label: 'Charging & Usage' },
    { id: 'orders', label: 'Orders & Delivery' },
    { id: 'support', label: 'Returns & Support' }
  ];

  KW.FAQS = [
    {
      id: 'what-is',
      cat: 'product',
      preview: true,
      q: 'What is KEY WEAR?',
      a: 'KEY WEAR is a consumer technology accessories brand introducing a compact digital smart keychain. It combines everyday carry hardware with an expressive OLED face, digital time display, smart notification alerts, GPS-related functionality, built-in mini-games, motion interaction, haptic feedback, and USB-C charging.'
    },
    {
      id: 'different',
      cat: 'product',
      q: 'What makes it different from a normal keychain?',
      a: 'An ordinary keychain is static hardware. KEY WEAR clips onto your keys, backpack, or travel bag in the exact same way, yet brings a living OLED screen with animated facial expressions, glanceable time, smart alerts, pocket mini-games, gyroscope motion sensing, and tactile haptics.'
    },
    {
      id: 'features',
      cat: 'features',
      preview: true,
      productFaq: true,
      q: 'What features does it offer?',
      a: 'Confirmed features include an OLED display with animated facial expressions, digital time display, smart message and notification alerts, GPS-related functionality, built-in mini-games, gyroscope and motion interaction, haptic feedback, USB-C charging, and eight colour finishes.'
    },
    {
      id: 'oled',
      cat: 'features',
      productFaq: true,
      q: 'How does the OLED screen work?',
      a: 'A recessed high-contrast compact OLED display sits flush on the front face, illuminating crisp pixel expressions, digital clock digits, alerts, and mini-games against a deep black bezel. Exact screen dimensions and pixel resolution will be added once finalised.',
      placeholder: true
    },
    {
      id: 'faces',
      cat: 'features',
      q: 'How do animated faces work?',
      a: 'The OLED display renders expressive animated pixel faces that shift moods and react to button presses and movement. The complete expression catalogue and behaviour triggers will be detailed prior to launch.',
      placeholder: true
    },
    {
      id: 'notifications',
      cat: 'features',
      productFaq: true,
      q: 'How do notifications work?',
      a: 'KEY WEAR displays supported smart message and notification alerts paired with gentle haptic vibration. Supported mobile operating systems, companion app setup, and compatible messaging apps remain to be confirmed.',
      placeholder: true
    },
    {
      id: 'gps',
      cat: 'features',
      productFaq: true,
      q: 'How does GPS functionality work?',
      a: 'The keychain incorporates GPS-related functionality designed for everyday carry location support. Exact tracking modes, range, and app requirements will be confirmed before release.',
      placeholder: true
    },
    {
      id: 'games',
      cat: 'features',
      productFaq: true,
      q: 'What games are included?',
      a: 'KEY WEAR includes built-in pixel mini-games — including a dinosaur-jumping runner and a Flappy Bird-style arcade game — controlled directly with the physical side button.'
    },
    {
      id: 'charge',
      cat: 'usage',
      preview: true,
      productFaq: true,
      q: 'How do I charge it?',
      a: 'Simply connect a standard USB-C cable to the USB-C port on the bottom edge of the keychain. Exact battery capacity, runtime per charge, and whether a cable is included in the retail box are to be confirmed.',
      placeholder: true
    },
    {
      id: 'operate',
      cat: 'usage',
      productFaq: true,
      q: 'How do I operate the device?',
      a: 'You interact with KEY WEAR through its tactile brushed-metal side button alongside natural tilt and motion gestures detected by its internal gyroscope, accompanied by haptic vibration feedback.',
      placeholder: true
    },
    {
      id: 'compat',
      cat: 'usage',
      productFaq: true,
      q: 'What devices are compatible?',
      a: 'Smartphone platform compatibility and pairing specifications are currently being finalised and will be published here once verified rather than estimated.',
      placeholder: true
    },
    {
      id: 'colours',
      cat: 'product',
      preview: true,
      q: 'What colours are available?',
      a: 'The flagship KEY WEAR Digital Smart Keychain launches in eight vibrant, true-to-device colours: Orange, Burgundy, Black, White, Blue, Green, Pink, and Purple.'
    },
    {
      id: 'order',
      cat: 'orders',
      q: 'How do I place an order?',
      a: 'Select your preferred colour edition on the Shop or Product Detail page, add it to your bag, and proceed through our distraction-free guest checkout. Live payment processing activates as soon as a payment gateway is connected in js/integrations.js.',
      placeholder: true
    },
    {
      id: 'track',
      cat: 'orders',
      q: 'How can I track my order?',
      a: 'Once fulfilment and carrier integrations are active, dispatch confirmations with live tracking links will be sent automatically to the email provided at checkout.',
      placeholder: true
    },
    {
      id: 'payments',
      cat: 'orders',
      q: 'What payment methods are supported?',
      a: 'Accepted cards and digital wallets depend on the configured payment provider (such as Stripe Checkout) and will appear automatically at checkout once credentials are connected.',
      placeholder: true
    },
    {
      id: 'returns',
      cat: 'support',
      q: 'What is the return policy?',
      a: 'Final return window and warranty terms are being prepared for launch. You can review the editable policy section on our Store Policies page.',
      link: { href: 'policies.html#returns', label: 'View Return Policy' },
      placeholder: true
    },
    {
      id: 'problem',
      cat: 'support',
      q: 'How do I report a problem?',
      a: 'Visit our Support page and select “Report a problem” with a short note (and your order number if applicable) so our team can assist.',
      link: { href: 'contact.html', label: 'Open Support Form' }
    },
    {
      id: 'contact',
      cat: 'support',
      preview: true,
      q: 'How can I contact support?',
      a: 'You can reach out through the Contact & Support page form. Direct support email and operating hours will also appear there as soon as they are configured.',
      link: { href: 'contact.html', label: 'Contact Support' }
    }
  ];

  /* ------------------------------------------------------------------ */
  /* Catalog Helpers                                                     */
  /* ------------------------------------------------------------------ */
  KW.getProduct = function (idOrHandle) {
    return (
      KW.PRODUCTS.find(function (p) {
        return p.id === idOrHandle || p.handle === idOrHandle;
      }) || KW.PRODUCTS[0]
    );
  };

  KW.getVariant = function (slug, product) {
    const p = product || KW.PRODUCTS[0];
    return (
      p.variants.find(function (v) {
        return v.slug === slug;
      }) || p.variants[0]
    );
  };

  KW.availability = function (variant) {
    return KW.AVAILABILITY[variant.availability] || KW.AVAILABILITY.in_stock;
  };

  KW.isPurchasable = function (variant) {
    return KW.availability(variant).purchasable;
  };

  KW.productUrl = function (product, slug) {
    const params = [];
    if (product !== KW.PRODUCTS[0]) params.push('product=' + encodeURIComponent(product.handle));
    if (slug) params.push('color=' + encodeURIComponent(slug));
    return 'product.html' + (params.length ? '?' + params.join('&') : '');
  };

  KW.formatPrice = function (amount) {
    try {
      return new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: KW.CONFIG.currency,
        minimumFractionDigits: 0,
        maximumFractionDigits: 2
      }).format(amount);
    } catch (e) {
      return KW.CONFIG.currencySymbol + Number(amount).toFixed(0);
    }
  };

  KW.priceRange = function (product) {
    const prices = product.variants.map(function (v) {
      return v.price;
    });
    return { min: Math.min.apply(null, prices), max: Math.max.apply(null, prices) };
  };

  KW.productPriceLabel = function (product) {
    const r = KW.priceRange(product);
    return r.min === r.max ? KW.formatPrice(r.min) : 'From ' + KW.formatPrice(r.min);
  };

  KW.escape = function (str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  };
})(window);
