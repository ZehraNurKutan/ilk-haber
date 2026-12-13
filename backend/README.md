# Haber Sitesi REST API

Node.js **Express 4** + **better-sqlite3** ile çalışan production odaklı haber backend’i. Frontend `http://localhost:5502` üzerinden CORS ile bu API’ye bağlanır.

## Kurulum

```bash
cd backend
copy .env.example .env    # Windows; Linux/macOS: cp .env.example .env
# .env içinde JWT_SECRET mutlaka değiştirin
npm install
npm run dev                  # geliştirme (nodemon)
# veya
npm start
```

İlk çalıştırmada `database.sqlite` ve tablolar otomatik oluşur.

**Örnek seed**

- Varsayılan **admin**: `admin@example.com` / `Admin123!` (ilk `users` boşken)
- 3 kategori: `gündem` → slug `gundem`, `ekonomi`, `dunya`

> Eski başka bir şema kullanan `database.sqlite` dosyanız varsa yeni şema ile çakışabilir; yedek alıp dosyayı silerek sıfırdan başlatın.

## Ortam Değişkenleri

| Değişken | Açıklama |
|----------|----------|
| `PORT` | Dinleme portu (varsayılan `3000`) |
| `JWT_SECRET` | JWT imzalama anahtarı (zorunlu) |
| `NODE_ENV` | `development` \| `production` |
| `CORS_ORIGIN` | CORS kökeni (varsayılan `http://localhost:5502`) |
| `DATABASE_PATH` | Opsiyonel; SQLite dosya yolu (varsayılan `backend/database.sqlite`) |

## Cevap formatı

- Başarı: `{ "success": true, "data": ... }`
- Hata: `{ "success": false, "message": "...", "error": "KOD VEYA STACK" }`

## Endpoint özeti

### Sağlık

| Method | Yol |
|--------|-----|
| GET | `/health` |

### Auth — `/api/auth`

| Method | Yol | Auth |
|--------|-----|------|
| POST | `/api/auth/register` | — |
| POST | `/api/auth/login` | — |
| POST | `/api/auth/logout` | — *(istemci token siler)* |
| GET | `/api/auth/me` | Bearer |
| PUT | `/api/auth/me` | Bearer |

### Haber — `/api/news`

| Method | Yol | Auth |
|--------|-----|------|
| GET | `/api/news` | — (yayındakiler + sayfalama) |
| GET | `/api/news/featured` | — |
| GET | `/api/news/admin/all` | Admin |
| POST | `/api/news` | Admin / Editor |
| PUT | `/api/news/:id` | Admin / Editor |
| DELETE | `/api/news/:id` | Admin |
| GET | `/api/news/:slug` | — (detay; görüntülenme +1) |

**GET `/api/news` query:** `page`, `limit`, `category` (slug), `tag` (slug), `search`  
**GET `/api/news/admin/all` query:** ayrıca `status=draft|published|archived`

### Kategori — `/api/categories`

| Method | Yol | Auth |
|--------|-----|------|
| GET | `/api/categories` | — |
| GET | `/api/categories/:slug` | — |
| POST | `/api/categories` | Admin |
| PUT | `/api/categories/:id` | Admin |
| DELETE | `/api/categories/:id` | Admin |

### Etiket — `/api/tags`

| Method | Yol | Auth |
|--------|-----|------|
| GET | `/api/tags` | — |
| POST | `/api/tags` | Admin / Editor |
| DELETE | `/api/tags/:id` | Admin |

### Yorum — `/api/comments`

| Method | Yol | Auth |
|--------|-----|------|
| GET | `/api/comments/news/:newsId` | — (yalnız onaylı) |
| POST | `/api/comments/news/:newsId` | Bearer (varsayılan `pending`) |
| PUT | `/api/comments/:id/status` | Admin (body: `status`) |
| DELETE | `/api/comments/:id` | Admin veya yorum sahibi |

### Yükleme — `/api/upload`

| Method | Yol | Auth |
|--------|-----|------|
| POST | `/api/upload/image` | Admin / Editor (`multipart/form-data`, alan: `image`) |
| DELETE | `/api/upload/:filename` | Admin |

Statik dosyalar: `/uploads/...`

### Admin — `/api/admin`

| Method | Yol | Auth |
|--------|-----|------|
| GET | `/api/admin/stats` | Admin |

`data`: `newsTotal`, `usersTotal`, `commentsTotal`, `viewsToday`, `pendingComments`

---

## Örnek `curl`

```bash
# Giriş
curl -s -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d "{\"email\":\"admin@example.com\",\"password\":\"Admin123!\"}"

# TOKEN değişkenine yapıştırın
TOKEN="...."

# Kategoriler
curl -s http://localhost:3000/api/categories | jq .

# Haberler (liste)
curl -s "http://localhost:3000/api/news?page=1&limit=5" | jq .

# Haber detay (slug)
curl -s http://localhost:3000/api/news/ornek-slug | jq .

# Yeni haber (editor/admin)
curl -s -X POST http://localhost:3000/api/news \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d "{\"title\":\"Test\",\"summary\":\"Özet\",\"content\":\"<p>İçerik</p>\",\"category_id\":1,\"status\":\"published\"}"

# Resim yükleme
curl -s -X POST http://localhost:3000/api/upload/image \
  -H "Authorization: Bearer $TOKEN" \
  -F "image=@./local-photo.jpg"

# İstatistik
curl -s http://localhost:3000/api/admin/stats \
  -H "Authorization: Bearer $TOKEN" | jq .
```

## Roller

| Rol | Açıklama |
|-----|-----------|
| `admin` | Tüm yazma/silme, istatistik, zorunlu onay işlemleri |
| `editor` | Haber CRUD (silme admin), etiket ekleme, yükleme |
| `user` | Kayıtlı kullanıcı; örn. yorum ekleme |

İlk kayıtlı kullanıcı **seed ile admin**, sonraki **register** çağrılarıyla gelen kullanıcılar varsayılan `user`dır (sayım `users` tablosundan).
