const AppError = require('../utils/AppError');

function notFound(req, res, next) {
  next(new AppError(404, 'Kaynak bulunamadı', 'NOT_FOUND'));
}

function errorHandler(err, req, res, _next) {
  const status = err.statusCode || 500;
  const msg =
    status === 500 && process.env.NODE_ENV === 'production'
      ? 'Sunucu hatası oluştu'
      : err.message || 'Sunucu hatası';

  const body = {
    success: false,
    message: msg
  };
  if (err.errorCode) {
    body.error = String(err.errorCode);
  }
  if (process.env.NODE_ENV !== 'production' && err.stack) {
    body.error =
      `${err.errorCode ? `${err.errorCode}: ` : ''}${err.stack}`;
  }

  if (process.env.NODE_ENV !== 'production' && err.details) {
    body.details = err.details;
  }

  res.status(status).json(body);
}

module.exports = { errorHandler, notFound };
