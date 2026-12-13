/**
 * SQLite `news` tablosuna 500 Türkçe haber ekler.
 * Not: Veritabanı tablosu `haberler` değil `news` (şema uyumu).
 */
const path = require('path');
const bcrypt = require('bcryptjs');

require('dotenv').config({ path: path.join(__dirname, '.env') });

const db = require('./src/config/database');
const { newsSlug } = require('./src/utils/slug');

const BATCH_SIZE = 50;
const TARGET_TOTAL = 500;

/** Kategori dağılımı */
const DISTRIBUTION = [
  { slug: 'gundem', name: 'Gündem', count: 120, color: '#d4002a' },
  { slug: 'spor', name: 'Spor', count: 100, color: '#1b5e20' },
  { slug: 'ekonomi', name: 'Ekonomi', count: 100, color: '#0c2340' },
  { slug: 'teknoloji', name: 'Teknoloji', count: 80, color: '#283593' },
  { slug: 'dunya', name: 'Dünya', count: 80, color: '#1565c0' },
  { slug: 'saglik', name: 'Sağlık', count: 20, color: '#00695c' }
];

const CITIES = [
  'İstanbul',
  'Ankara',
  'İzmir',
  'Bursa',
  'Antalya',
  'Konya',
  'Gaziantep',
  'Adana',
  'Kayseri',
  'Mersin',
  'Eskişehir',
  'Trabzon'
];

/** 10 yazar — users.username olarak kayıtlı */
const AUTHOR_SEEDS = [
  { username: 'ayse_yildiz', display: 'Ayşe Yıldız', email: 'ayse.yildiz@seed.local' },
  { username: 'mehmet_kaya', display: 'Mehmet Kaya', email: 'mehmet.kaya@seed.local' },
  { username: 'zeynep_ozturk', display: 'Zeynep Öztürk', email: 'zeynep.ozturk@seed.local' },
  { username: 'can_arslan', display: 'Can Arslan', email: 'can.arslan@seed.local' },
  { username: 'elif_demir', display: 'Elif Demir', email: 'elif.demir@seed.local' },
  { username: 'burak_celik', display: 'Burak Çelik', email: 'burak.celik@seed.local' },
  { username: 'selin_aktas', display: 'Selin Aktaş', email: 'selin.aktas@seed.local' },
  { username: 'emre_turan', display: 'Emre Turan', email: 'emre.turan@seed.local' },
  { username: 'deniz_koc', display: 'Deniz Koç', email: 'deniz.koc@seed.local' },
  { username: 'murat_sahin', display: 'Murat Şahin', email: 'murat.sahin@seed.local' }
];

function rngInt(min, max) {
  return min + Math.floor(Math.random() * (max - min + 1));
}

/** Son 6 ay içinde rastgele yerel datetime string */
function randomPublishedAt() {
  const msDay = 86400000;
  const maxDays = 180;
  const d = new Date();
  d.setTime(d.getTime() - rngInt(0, maxDays) * msDay);
  d.setHours(rngInt(6, 22), rngInt(0, 59), rngInt(0, 59), 0);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function pick(arr, i) {
  return arr[i % arr.length];
}

/** Her başlık benzersiz sıra numarası içerir (1–500) */
function buildTitleAndBodies(catSlug, seq, city) {
  const ref = `#${seq}`;
  let title;
  let summary;
  let content;

  switch (catSlug) {
    case 'gundem':
      title = `${city}’de kamu düzenine ilişkin yeni çalıştay düzenlendi (${ref})`;
      summary = `${city} yerel yönetimi, vatandaş bilgilendirme oturumunun ardından öncelikli başlıkları değerlendirdi. Toplantıda güvenlik ve altyapı vurgulandı.`;
      content =
        `<p>${city} genelinde hafta boyunca süren hazırlıkların ardından düzenlenen çalıştaya çok sayıda paydaş katıldı. Kurumlar, ortak takvim ve şeffaf iletişim konusunda mutabakat aradı.</p>` +
        `<p>İlk oturumda kent içi trafik ve acil müdahale hatları masaya yatırıldı. İkinci bölümde ise sosyal yardım kanalları ve dijital başvuruların hızlandırılması ele alındı.</p>` +
        `<p>Yerel yöneticiler, verileri aylık raporlarla kamuoyuyla paylaşacaklarını duyurdu. Uzmanlar, özellikle riskli bölgelerde saha denetiminin artırılmasının faydalı olacağını belirtti.</p>` +
        `<p>Çalıştay sonunda alınan notlar, ${city} için yol haritası taslağının güncellenmesinde kullanılacak. Takip toplantılarına ilişkin tarihler ise önümüzdeki günlerde açıklanacak.</p>`;
      break;
    case 'spor':
      title = `Lig öncesi ${city} kulübünde kadro ve taktik mesaisi sürüyor (${ref})`;
      summary = `Teknik ekip, sezon hazırlıklarının bu aşamasında oyuncu yükünü ve sakatlık protokollerini yakından izliyor. Taraftarlar kamp haberlerini heyecanla takip ediyor.`;
      content =
        `<p>${city} temsilcisinde hazırlıklar yoğun tempoda ilerliyor; antrenmanlarda dayanıklılık ve pas trafiği öne çıkarıldı. Medya mensuplarına kısmi açık antrenman izni verildi.</p>` +
        `<p>Başantrenör, rotasyon planının fikstüre göre şekilleneceğini ve genç oyunculara süre tanınacağını söyledi. Kulüp doktoru ise izin süreçlerinin federasyon rehberine uygun yürüdüğünü aktardı.</p>` +
        `<p>Altyapıdan yükselen iki isim A takım kadrosuna davet edildi. Menajerlik ekibi, transfer tünelinin son günlerine kadar değerlendirme yapacağını belirtti.</p>` +
        `<p>Hazırlık maçlarında denenen varyasyonlar, sezonun ilk haftasındaki rakip analizleriyle birlikte raporlanacak. Taraftar temsilcileri de tribün düzenine ilişkin önerilerini iletti.</p>`;
      break;
    case 'ekonomi':
      title = `Piyasalar ${city} sanayi verilerini yakından izliyor: büyüme ve ihracat tartışılıyor (${ref})`;
      summary = `Analistler, üretim endekslerindeki değişimi ve döviz hareketlerini birlikte okuyor. Yatırımcılar için risk iştahı haftaya göre değişken seyretti.`;
      content =
        `<p>Makroeko­nomik göstergeler ışığında ${city} bölgesindeki ihracat kalemleri yeniden ölçüldü. Bazı sektörlerde kapasite kullanım oranlarında hafif düşüş gözlenirken kimyada toparlanma sinyali var.</p>` +
        `<p>Finans kuruluşları, işletmelere nakit akışı yönetiminde esnek vade seçenekleri sunduğunu duyurdu. Döviz kuru oynaklığı nedeniyle hedge araçlarına talep arttı.</p>` +
        `<p>KOBİ’ler için destek paketlerinin detayları bakanlıkça açıklandı. Özellikle yeşil dönüşüm yatırımlarında vergi teşvikleri ön plana çıkarıldı.</p>` +
        `<p>Piyasaların önümüzdeki aya dair beklentileri temkinli iyimser olarak özetleniyor. Uzun vadeli yatırım fonları ise seçici alım stratejilerini sürdürüyor.</p>`;
      break;
    case 'teknoloji':
      title = `Dijital altyapıda ${city} odaklı yeni pilot uygulama duyuruldu (${ref})`;
      summary = `Kurumlar, veri güvenliği ve uç kullanıcı deneyimini iyileştirmek için sınırlı kapsamlı denemeye başladı. Geri bildirimler ürün yol haritasını şekillendirecek.`;
      content =
        `<p>Pilot kapsamında vatandaşların sık kullandığı iki hizmet çevrim içi kanaldan birleştirildi. Sistem, yük dengeleme ve erişilebilirlik gereksinimleriyle test ediliyor.</p>` +
        `<p>Siber güvenlik ekipleri, çok faktörlü doğrulama ve oturum izleme araçlarını güçlendirdi. Olası kimlik avı senaryolarına karşı kırmızı takım tatbikatı yapıldı.</p>` +
        `<p>Yerel startup’larla yapılan iş birliği, açık API üzerinden küçük işletmelere entegrasyon kolaylığı sağlamayı hedefliyor. Gizlilik politikası, KVKK çerçevesinde güncellendi.</p>` +
        `<p>Proje yöneticileri, ilk iki ayda performans göstergelerinin toplanacağını ve gerekiyorsa kapsamın genişletileceğini belirtti. Kullanıcı eğitim videoları da yayına alındı.</p>`;
      break;
    case 'dunya':
      title = `Diplomasi gündeminde yeni görüşmeler: ${city} bağlamında bölgesel etkiler değerlendirildi (${ref})`;
      summary = `Uzmanlar, ticaret koridorları ve insani yardım başlıklarında çok taraflı zeminin korunmasının önemine işaret etti. Zirve öncesi temas trafiği yoğunlaştı.`;
      content =
        `<p>Küresel ölçekte gündem oluşturan başlıklar, ${city} üzerinden yürütülen diplomatik temaslarda da yankı buldu. Taraflar, güven artırıcı adımların sürdürülebilirliğini tartıştı.</p>` +
        `<p>Enerji ve lojistik maliyetlerindeki dalgalanmalar, komşu ülkelerle yapılan anlaşmaların yeniden gözden geçirilmesini gündeme getirdi. İnsani koridorlar için teknik çalışma grubu toplandı.</p>` +
        `<p>Uluslararası kuruluşların raporu, küçük çaplı ticaret anlaşmalarının bile istikrara katkı sağlayabileceğini öne sürdü. Sivil toplum temsilcileri ise şeffaflık çağrısını yineledi.</p>` +
        `<p>Önümüzdeki hafta yapılacak bakanlar düzeyindeki toplantıda müzakere takvimi netleşecek. Basın ön brifinginde taraflar ihtiyatlı iyimserlik mesajı verdi.</p>`;
      break;
    case 'saglik':
      title = `Sağlık sisteminde ${city} çevresinde erişim ve önleyici hizmetler gündemde (${ref})`;
      summary = `Uzmanlar, tarama programları ve aşı takvimine uyumu hatırlattı. Acil servislerde yaşanan yoğunluk kış ayları için planlanıyor.`;
      content =
        `<p>Sağlık müdürlüğü, ${city} ve çevresindeki birinci basamak başvurularında artış olduğunu açıkladı. Önleyici danışmanlık hatları telefon ve çevrim içi olarak genişletildi.</p>` +
        `<p>Hastanelerde enfeksiyon kontrol protokolleri yeniden gözden geçirildi. Personel için sürekli eğitim modülleri devreye alındı.</p>` +
        `<p>Toplum sağlığı merkezleri, kronik hastalığı bulunan hastalar için uzaktan takip randevularını artırdı. Diyetisyen ve psikolog desteğine talep yükseldi.</p>` +
        `<p>Bilim kurulu üyeleri, güncel rehberlerin uygulanmasında bölgesel farklılıkların azaltılması gerektiğini vurguladı. Önümüzdeki hafta kampanya kapsamında saha ekipleri bilgilendirme yapacak.</p>`;
      break;
    default:
      title = `Genel haber başlığı (${ref})`;
      summary = 'Özet metin.';
      content = '<p>İçerik.</p>'.repeat(4);
  }

  return { title, summary, content };
}

async function ensureCategories() {
  const map = {};
  for (const c of DISTRIBUTION) {
    const existing = await db.get('SELECT id FROM categories WHERE slug = ?', c.slug);
    if (existing) {
      map[c.slug] = existing.id;
      continue;
    }
    await db.run(
      `INSERT INTO categories (name, slug, color) VALUES (@name, @slug, @color)`,
      { '@name': c.name, '@slug': c.slug, '@color': c.color }
    );
    const row = await db.get('SELECT id FROM categories WHERE slug = ?', c.slug);
    map[c.slug] = row.id;
  }
  return map;
}

async function ensureAuthors() {
  const hash = bcrypt.hashSync('SeedAuthor1!', 10);
  const ids = [];
  for (const a of AUTHOR_SEEDS) {
    let row = await db.get(
      'SELECT id FROM users WHERE email = ? OR username = ?',
      a.email,
      a.username
    );
    if (!row) {
      await db.run(
        `INSERT INTO users (username, email, password, role) VALUES (@username, @email, @password, 'editor')`,
        {
          '@username': a.username,
          '@email': a.email,
          '@password': hash
        }
      );
      row = await db.get(
        'SELECT id FROM users WHERE email = ? OR username = ?',
        a.email,
        a.username
      );
    }
    ids.push(row.id);
  }
  return ids;
}

/** Mevcut haberleri ve bağlı kayıtları temizler (tablo adı: news) */
async function clearAllNews() {
  await db.exec('DELETE FROM news_tags');
  await db.exec('DELETE FROM comments');
  await db.exec('DELETE FROM view_events');
  await db.exec('DELETE FROM news');
}

function buildPlanRows() {
  const rows = [];
  let seq = 0;
  for (const def of DISTRIBUTION) {
    for (let k = 0; k < def.count; k += 1) {
      seq += 1;
      rows.push({
        seq,
        categorySlug: def.slug,
        city: pick(CITIES, seq)
      });
    }
  }
  return shuffle(rows);
}

async function main() {
  let insertedTotal = 0;
  try {
    await db.init();
    await clearAllNews();

    const catIds = await ensureCategories();
    const authorIds = await ensureAuthors();

    const plan = buildPlanRows();
    if (plan.length !== TARGET_TOTAL) {
      throw new Error(
        `Plan uyumsuz: ${plan.length} satır, beklenen ${TARGET_TOTAL}`
      );
    }

    const totalBatches = Math.ceil(plan.length / BATCH_SIZE);

    for (let b = 0; b < totalBatches; b += 1) {
      const start = b * BATCH_SIZE;
      const chunk = plan.slice(start, start + BATCH_SIZE);

      await db.transaction(async (tx) => {
        for (const item of chunk) {
          const { title, summary, content } = buildTitleAndBodies(
            item.categorySlug,
            item.seq,
            item.city
          );
          let baseSlug = newsSlug(title);
          let slug = baseSlug;
          let n = 0;
          while (n < 500) {
            // eslint-disable-next-line no-await-in-loop
            const clash = await tx.get('SELECT id FROM news WHERE slug = ?', slug);
            if (!clash) break;
            n += 1;
            slug = `${baseSlug}-${item.seq}-${n}`;
          }

          const category_id = catIds[item.categorySlug];
          const author_id = authorIds[rngInt(0, authorIds.length - 1)];
          const views = rngInt(100, 50000);
          const published_at = randomPublishedAt();

          // eslint-disable-next-line no-await-in-loop
          const info = await tx.run(
            `
            INSERT INTO news (
              title, slug, summary, content, cover_image,
              category_id, author_id, status, views, is_featured,
              published_at, updated_at
            ) VALUES (
              @title, @slug, @summary, @content, NULL,
              @category_id, @author_id, 'published', @views, 0,
              @published_at, datetime('now')
            )
          `,
            {
              '@title': title,
              '@slug': slug,
              '@summary': summary,
              '@content': content,
              '@category_id': category_id,
              '@author_id': author_id,
              '@views': views,
              '@published_at': published_at
            }
          );

          const nid = info.lastInsertRowid;
          const gorselUrl = `https://picsum.photos/seed/${nid}/800/450`;
          // eslint-disable-next-line no-await-in-loop
          await tx.run('UPDATE news SET cover_image = @c WHERE id = @id', {
            '@c': gorselUrl,
            '@id': nid
          });
        }
      });

      insertedTotal += chunk.length;
    }

    console.log(`✅ ${insertedTotal} haber başarıyla eklendi`);
  } catch (err) {
    console.error('[seed] Hata:', err);
    process.exitCode = 1;
    throw err;
  } finally {
    await db.close().catch(() => {});
  }
}

if (require.main === module) {
  main();
}
