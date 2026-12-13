const AppError = require('../utils/AppError');

function requireRoles(...roles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new AppError(401, 'Yetkilendirme gerekli', 'UNAUTHORIZED'));
    }
    if (!roles.includes(req.user.role)) {
      return next(new AppError(403, 'Bu işlem için yetkiniz yok', 'FORBIDDEN'));
    }
    next();
  };
}

module.exports = { requireRoles };
