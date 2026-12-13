const jwt = require('jsonwebtoken');
const AppError = require('../utils/AppError');

function authRequired(req, _res, next) {
  const header = req.headers.authorization || '';
  const [, token] = header.split(/\s+/);
  if (!token) {
    return next(new AppError(401, 'Yetkilendirme gerekli', 'UNAUTHORIZED'));
  }
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = {
      id: decoded.id,
      role: decoded.role,
      username: decoded.username,
      email: decoded.email
    };
    next();
  } catch {
    next(new AppError(401, 'Geçersiz veya süresi dolmuş token', 'JWT_INVALID'));
  }
}

module.exports = { authRequired };
