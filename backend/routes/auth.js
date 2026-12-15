
const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../db');

const router = express.Router();

// SADECE ADMIN GİRİŞİ
router.post('/login', (req, res) => {
  const { email, password } = req.body || {};

  if (!email || !password) {
    return res.status(400).json({
      error: 'E-posta ve şifre zorunludur.'
    });
  }

  const normalizedEmail = String(email).trim().toLowerCase();

  const user = db.prepare(
    'SELECT id, username, email, password, role FROM users WHERE email = ?'
  ).get(normalizedEmail);

  if (!user) {
    return res.status(401).json({
      error: 'E-posta veya şifre hatalı.'
    });
  }

  const passwordCorrect = bcrypt.compareSync(
    String(password),
    user.password
  );

  if (!passwordCorrect) {
    return res.status(401).json({
      error: 'E-posta veya şifre hatalı.'
    });
  }

  // Admin olmayan kullanıcı giriş yapamaz.
  if (user.role !== 'admin') {
    return res.status(403).json({
      error: 'Bu alana yalnızca yöneticiler giriş yapabilir.'
    });
  }

  const secret = process.env.JWT_SECRET;

  if (!secret) {
    return res.status(500).json({
      error: 'JWT_SECRET eksik.'
    });
  }

  const token = jwt.sign(
    {
      id: user.id,
      email: user.email,
      username: user.username,
      role: 'admin'
    },
    secret,
    { expiresIn: '7d' }
  );

  return res.json({
    token,
    user: {
      id: user.id,
      username: user.username,
      email: user.email,
      role: 'admin'
    }
  });
});

module.exports = router;
