const path = require('path');
const multer = require('multer');
const fs = require('fs');

const uploadsDir = path.join(__dirname, '..', '..', 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const allowedMime =
  /^image\/(jpeg|jpg|png|gif|webp)$/i;

const storage = multer.diskStorage({
  destination(_req, _file, cb) {
    cb(null, uploadsDir);
  },
  filename(_req, file, cb) {
    const safe = String(file.originalname || 'image').replace(
      /[^a-zA-Z0-9._-]/g,
      '_'
    );
    cb(null, `${Date.now()}-${safe}`);
  }
});

function imageFilter(_req, file, cb) {
  if (!allowedMime.test(file.mimetype || '')) {
    cb(
      new Error(
        'Yalnızca resim yüklenebilir (jpeg, png, gif, webp)'
      )
    );
    return;
  }
  cb(null, true);
}

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: imageFilter
});

module.exports = {
  uploadSingle: upload.single('image'),
  uploadsDir
};
