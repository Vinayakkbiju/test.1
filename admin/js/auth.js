/**
 * KEY WEAR Admin — Authentication & Session Guard
 */
(function (global) {
  'use strict';

  const Auth = (global.KWAdminAuth = {});

  Auth.requireSession = async function () {
    try {
      const res = await global.KWAdminAPI.get('/api/admin/me');
      global.KWAdminAPI.setCsrfToken(res.csrfToken);
      return res.admin;
    } catch (err) {
      global.location.href = '/admin/login.html';
      throw err;
    }
  };

  Auth.logout = async function () {
    try {
      await global.KWAdminAPI.post('/api/admin/logout', {});
    } finally {
      global.location.href = '/admin/login.html';
    }
  };

  Auth.hasPermission = function (admin, perm) {
    if (!admin || !Array.isArray(admin.permissions)) return false;
    return admin.permissions.includes('*') || admin.permissions.includes(perm);
  };
})(window);
