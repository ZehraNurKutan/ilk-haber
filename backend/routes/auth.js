const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../db');

const router = express.Router();

router.post('/register', (req, res) => {
  const { username, email, password } = req.body || {};
  if (!username || !email || !password) {
    return res.status(400).json({ error: 'username, email, password zorunlu' });
  }

  const normalizedEmail = String(email).trim().toLowerCase();
  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(normalizedEmail);
  if (existing) return res.status(409).json({ error: 'Bu email zaten kayıtlı' });

  const password_hash = bcrypt.hashSync(String(password), 10);
  const info = db
    .prepare('INSERT INTO users (username, email, password) VALUES (?, ?, ?)')
    .run(String(username).trim(), normalizedEmail, password_hash);

  return res.status(201).json({ id: info.lastInsertRowid, username, email: normalizedEmail });
});

router.post('/login', (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) return res.status(400).json({ error: 'email, password zorunlu' });

  const normalizedEmail = String(email).trim().toLowerCase();
  const user = db.prepare('SELECT id, username, email, password FROM users WHERE email = ?').get(normalizedEmail);
  if (!user) return res.status(401).json({ error: 'Email veya şifre hatalı' });

  const ok = bcrypt.compareSync(String(password), user.password);
  if (!ok) return res.status(401).json({ error: 'Email veya şifre hatalı' });

  const secret = process.env.JWT_SECRET;
  if (!secret) return res.status(500).json({ error: 'JWT_SECRET eksik' });

  const token = jwt.sign({ id: user.id, email: user.email, username: user.username }, secret, {
    expiresIn: '7d'
  });

  return res.json({ token, user: { id: user.id, email: user.email, username: user.username } });
});

module.exports = router;

