/**
 * KEY WEAR — Integration boundaries
 * --------------------------------------------------------------------------
 * Everything in this file that says `configured: false` is NOT live.
 * The UI reads these flags so it never claims a feature works when it does not.
 * Never put secret keys in front-end code — call your own server endpoints.
 */
(function (global) {
  'use strict';

  const KW = (global.KEYWEAR = global.KEYWEAR || {});

  const NEWSLETTER_KEY = 'keywear_newsletter_v1';

  KW.INTEGRATIONS = {
    paymentGateway: {
      configured: false,
      providerName: null, // e.g. 'Stripe Checkout'
      endpoint: null, // server endpoint that creates a hosted checkout session
      statusMessage:
        'No payment provider is connected yet, so this store cannot take payments or create orders.'
    },

    inventory: {
      configured: true,
      endpoint: '/api/products',
      statusMessage: 'Live inventory is connected via KEY WEAR API.'
    },

    newsletter: {
      configured: false,
      endpoint: null, // e.g. '/api/newsletter/subscribe'
      subscribe: function (email) {
        if (this.configured && this.endpoint) {
          return fetch(this.endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: email })
          }).then(function (res) {
            if (!res.ok) throw new Error('Subscription failed');
            return { ok: true, live: true, message: 'Thanks — you are subscribed.' };
          });
        }
        // Honest fallback: remembered on this device only. Nothing is sent anywhere.
        let list = [];
        try {
          list = JSON.parse(localStorage.getItem(NEWSLETTER_KEY) || '[]');
        } catch (e) {
          list = [];
        }
        const normalized = email.trim().toLowerCase();
        if (list.indexOf(normalized) === -1) list.push(normalized);
        try {
          localStorage.setItem(NEWSLETTER_KEY, JSON.stringify(list));
        } catch (e) {
          /* ignore */
        }
        return Promise.resolve({
          ok: true,
          live: false,
          message:
            'Newsletter sign-up isn’t connected yet, so your email was only saved on this device and no subscription was created.'
        });
      }
    },

    supportForm: {
      configured: true,
      endpoint: '/api/contact',
      submit: function (payload) {
        if (this.configured && this.endpoint && window.location.protocol !== 'file:') {
          return fetch(this.endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
          }).then(async function (res) {
            const data = await res.json().catch(function () { return {}; });
            if (!res.ok) throw new Error((data.error && data.error.message) || 'Message could not be sent');
            return { ok: true, live: true, message: data.message || 'Thanks — your message has been sent.' };
          });
        }
        return Promise.resolve({ ok: false, live: false });
      }
    },

    orderTracking: {
      configured: true,
      endpoint: '/api/orders/track',
      statusMessage:
        'Enter your Order ID and email or phone number to view real-time dispatch updates.',
      lookup: function (orderId, contact) {
        if (this.configured && this.endpoint && window.location.protocol !== 'file:') {
          return fetch(this.endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ orderId: orderId, contact: contact })
          }).then(function (res) {
            if (!res.ok) throw new Error('Order lookup failed');
            return res.json();
          });
        }
        return Promise.resolve({
          status: 'not_connected',
          found: false,
          message: this.statusMessage
        });
      }
    },

    pincodeServiceability: {
      configured: false,
      endpoint: null, // e.g. '/api/shipping/pincode'
      check: function (pincode) {
        if (this.configured && this.endpoint) {
          return fetch(this.endpoint + '?pincode=' + encodeURIComponent(pincode)).then(function (res) {
            if (!res.ok) throw new Error('Serviceability check failed');
            return res.json();
          });
        }
        return Promise.resolve({
          status: 'not_connected',
          pincode: pincode,
          message:
            'PIN code ' +
            pincode +
            ' format is valid. Live courier dispatch dates and shipping rates will appear here once carrier APIs are connected.'
        });
      }
    },

    checkout: {
      /**
       * With no gateway configured this NEVER pretends an order or payment happened.
       * It only reports that the details were valid.
       */
      submitOrder: function (orderDraft) {
        const gw = KW.INTEGRATIONS.paymentGateway;
        if (gw.configured && gw.endpoint) {
          return fetch(gw.endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(orderDraft)
          }).then(function (res) {
            if (!res.ok) throw new Error('Checkout session could not be created');
            return res.json();
          });
        }
        return Promise.resolve({
          status: 'not_connected',
          orderPlaced: false,
          paymentProcessed: false,
          message: gw.statusMessage
        });
      }
    }
  };
})(window);
