const path = require('path');
const fs = require('fs');
const AppError = require('../utils/AppError');
const { ok } = require('../utils/response');

const uploadsDir = path.join(__dirname, '..', '..', 'uploads');

function uploadOne(req, res, next) {
  try {
    if (!req.file)
      throw new AppError(
        400,
        'Yüklenecek dosya seçilmedi (alan adı: image)',
        'BAD_REQUEST'
      );
    ok(res, { url: `/uploads/${req.file.filename}` }, 201);
  } catch (e) {
    next(e);
  }
}

function removeFile(req, res, next) {
  try {
    const raw = String(req.params.filename || '');
    const base = path.basename(raw);
    if (!base || base !== raw.replace(/\\/g, '/').split('/').pop()) {
      throw new AppError(400, 'Geçersiz dosya adı', 'BAD_REQUEST');
    }

    const full = path.resolve(uploadsDir, base);
    if (!full.startsWith(path.resolve(uploadsDir))) {
      throw new AppError(400, 'Geçersiz yol', 'BAD_REQUEST');
    }
    if (!fs.existsSync(full)) {
      throw new AppError(404, 'Dosya bulunamadı', 'NOT_FOUND');
    }
    fs.unlinkSync(full);
    ok(res, { deleted: `/uploads/${base}` });
  } catch (e) {
    next(e);
  }
}

module.exports = {
  uploadOne,
  removeFile
};
