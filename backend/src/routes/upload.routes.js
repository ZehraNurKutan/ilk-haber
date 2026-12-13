const express = require('express');
const multer = require('multer');
const uploadCtrl = require('../controllers/upload.controller');
const { authRequired } = require('../middleware/auth');
const { requireRoles } = require('../middleware/admin');
const { uploadSingle } = require('../middleware/upload');
const AppError = require('../utils/AppError');

const router = express.Router();

function multerWare(req, res, next) {
  uploadSingle(req, res, (err) => {
    if (!err) return next();

    const message =
      err instanceof multer.MulterError
        ? err.code === 'LIMIT_FILE_SIZE'
          ? 'Dosya 5 MB sınırını aşıyor'
          : err.message
        : err.message || 'Dosya yükleme hatası';

    next(new AppError(400, message, 'UPLOAD_FAILED'));
  });
}

router.post(
  '/image',
  authRequired,
  requireRoles('admin', 'editor'),
  multerWare,
  uploadCtrl.uploadOne
);

router.delete(
  '/:filename',
  authRequired,
  requireRoles('admin'),
  uploadCtrl.removeFile
);

module.exports = router;
