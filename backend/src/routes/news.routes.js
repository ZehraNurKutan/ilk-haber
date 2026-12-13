const express = require('express');
const newsCtrl = require('../controllers/news.controller');
const { authRequired } = require('../middleware/auth');
const { requireRoles } = require('../middleware/admin');

const router = express.Router();

router.get('/featured', newsCtrl.featured);

router.get(
  '/admin/all',
  authRequired,
  requireRoles('admin', 'editor'),
  newsCtrl.adminAll
);

/* Liste mutlaka GET /:slug’dan önce; aksi halde "featured" vb. dışı slug çakışmaları riski */
router.get('/', newsCtrl.listPublished);

router.post(
  '/',
  authRequired,
  requireRoles('admin', 'editor'),
  newsCtrl.createNews
);

router.put(
  '/:id',
  authRequired,
  requireRoles('admin', 'editor'),
  newsCtrl.updateNews
);

router.delete(
  '/:id',
  authRequired,
  requireRoles('admin'),
  newsCtrl.deleteNews
);

router.get('/:slug', newsCtrl.detailBySlug);

module.exports = router;
