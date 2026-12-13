const jwt = require('jsonwebtoken');

function auth(req, res, next) {
  try {
    const header = req.headers.authorization || '';
    const match = header.match(/^Bearer\s+(.+)$/i);
    if (!match) return res.status(401).json({ error: 'Yetkisiz' });

    const token = match[1];
    const secret = process.env.JWT_SECRET;
    if (!secret) return res.status(500).json({ error: 'JWT_SECRET eksik' });

    const payload = jwt.verify(token, secret);
    req.user = payload;
    return next();
  } catch (_err) {
    return res.status(401).json({ error: 'Yetkisiz' });
  }
}

module.exports = { auth };

