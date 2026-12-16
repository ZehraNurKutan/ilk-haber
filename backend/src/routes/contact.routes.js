
const express = require('express');
const db = require('../config/database');
const { authRequired } = require('../middleware/auth');
const { requireRoles } = require('../middleware/admin');

const router = express.Router();

router.get('/', authRequired, requireRoles('admin', 'editor'), async (req, res, next) => {
  try {
    const rows = await db.all(
      `SELECT id, name, email, message, created_at
       FROM contacts
       ORDER BY datetime(created_at) DESC, id DESC`
    );
    return res.json({ success: true, data: rows });
  } catch (error) {
    next(error);
  }
});

router.delete('/:id', authRequired, requireRoles('admin', 'editor'), async (req, res, next) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (Number.isNaN(id)) {
      return res.status(400).json({ success: false, message: 'Geçersiz mesaj kimliği' });
    }
    const info = await db.run(`DELETE FROM contacts WHERE id = ?`, id);
    if (!info.changes) {
      return res.status(404).json({ success: false, message: 'Mesaj bulunamadı' });
    }
    return res.json({ success: true, data: { deleted: id } });
  } catch (error) {
    next(error);
  }
});

// İletişim formundan gelen mesajı kaydet
router.post('/', async (req, res, next) => {
  try {
    const { name, email, message } = req.body || {};

    if (!name || !email || !message) {
      return res.status(400).json({
        success: false,
        error: 'Ad, e-posta ve mesaj alanları zorunludur.'
      });
    }

    const cleanName = String(name).trim();
    const cleanEmail = String(email).trim().toLowerCase();
    const cleanMessage = String(message).trim();

    if (
      cleanName.length > 100 ||
      cleanEmail.length > 254 ||
      cleanMessage.length > 5000
    ) {
      return res.status(400).json({
        success: false,
        error: 'Gönderilen bilgiler izin verilen uzunluğu aşıyor.'
      });
    }

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailPattern.test(cleanEmail)) {
      return res.status(400).json({
        success: false,
        error: 'Geçerli bir e-posta adresi giriniz.'
      });
    }

    const result = await db.run(
      `INSERT INTO contacts (name, email, message)
       VALUES (?, ?, ?)`,
      cleanName,
      cleanEmail,
      cleanMessage
    );

    return res.status(201).json({
      success: true,
      message: 'Mesajınız başarıyla alındı.',
      data: {
        id: result.lastInsertRowid
      }
    });

  } catch (error) {
    next(error);
  }
});

module.exports = router;
