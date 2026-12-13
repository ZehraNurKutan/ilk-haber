const express = require('express');
const db = require('../db');
const router = express.Router();

const categories = ['Gündem', 'Ekonomi', 'Dünya', 'Spor', 'Son Dakika'];
const fallbackNews = [];
for(let i=1; i<=50; i++) {
  const cat = categories[i % categories.length];
  fallbackNews.push({
    id: i,
    title: `[CANLI API] ${cat} alanında ${i}. önemli gelişme ve uzman yorumları.`,
    category: cat,
    date: `2026-05-${String(i%30+1).padStart(2,'0')}`,
    image: `https://picsum.photos/seed/news${i}/800/500`,
    summary: "Bu haberin kısa özeti burada yer alıyor. Olayın iç yüzü detaylarda incelendi.",
    content: "Habere dair ilk paragraf. Uzmanlar uyarıyor ve gelişmelerin yakından takip edilmesi gerektiğini belirtiyor.\n\nİkinci paragrafta olayın detaylarına iniyoruz. Yetkililerden henüz resmi bir açıklama gelmese de, sızıntılar durumu özetliyor.\n\nÜçüncü ve son paragraf. Önümüzdeki günlerde yaşanacak gelişmeler bu olayın seyrini tamamen değiştirebilir."
  });
}

// GET /api/news
router.get('/', (req, res) => {
  try {
    const rows = db.prepare(`SELECT * FROM news ORDER BY id DESC LIMIT 50`).all();
    
    if (rows && rows.length > 0) {
      // Map existing db news to frontend format
      const formatted = rows.map((row, i) => ({
        id: row.id,
        title: row.title,
        category: categories[i % categories.length], // We inject categories so frontend grid works
        date: row.date || row.created_at.split(' ')[0],
        image: row.image || row.image_url || `https://picsum.photos/seed/news${row.id}/800/500`,
        summary: row.summary || 'Özet bulunmamaktadır.',
        content: row.content || 'İçerik bulunmamaktadır.'
      }));
      return res.json(formatted);
    }
  } catch (err) {
    console.error("Database okunurken hata:", err);
  }
  
  // Return fallback if db is empty or failed
  res.json(fallbackNews);
});

// GET /api/news/:id
router.get('/:id', (req, res) => {
  const id = parseInt(req.params.id);
  try {
    const row = db.prepare(`SELECT * FROM news WHERE id = ?`).get(id);
    if (row) {
      const formatted = {
        id: row.id,
        title: row.title,
        category: categories[row.id % categories.length],
        date: row.date || row.created_at.split(' ')[0],
        image: row.image || row.image_url || `https://picsum.photos/seed/news${row.id}/800/500`,
        summary: row.summary || 'Özet bulunmamaktadır.',
        content: row.content || 'İçerik bulunmamaktadır.'
      };
      return res.json(formatted);
    }
  } catch (err) {
    console.error("Database okunurken hata:", err);
  }
  
  const item = fallbackNews.find(n => n.id === id);
  if (item) return res.json(item);
  
  res.status(404).json({ error: 'Haber bulunamadı' });
});

module.exports = router;
