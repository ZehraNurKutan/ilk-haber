(function () {
  'use strict';

  window.adminLogout = function adminLogout() {
    try {
      localStorage.removeItem('haberAuthToken');
      localStorage.removeItem('haberAuthUser');
    } catch (e) {
      /* ignore */
    }
    window.location.href = 'login.html';
  };

  window.adminGetToken = function () {
    try {
      return localStorage.getItem('haberAuthToken');
    } catch (e) {
      return null;
    }
  };

  window.adminGetUser = function () {
    try {
      var raw = localStorage.getItem('haberAuthUser');
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  };
})();
