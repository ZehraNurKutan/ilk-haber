(function () {
  'use strict';

  var path = window.location.pathname.split(/[/\\]/).pop();
  var publicPages = { 'login.html': true };

  if (publicPages[path]) return;

  var tok = '';
  try {
    tok = localStorage.getItem('haberAuthToken') || '';
  } catch (_e) {
    tok = '';
  }

  var u = null;
  try {
    u = JSON.parse(localStorage.getItem('haberAuthUser') || 'null');
  } catch (_e) {
    u = null;
  }

  var ok = tok && u && ['admin', 'editor'].includes(String(u.role));
  if (!ok) window.location.href = 'login.html';
})();
