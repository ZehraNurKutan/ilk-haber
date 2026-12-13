import { BRAND } from '../config/constants';

export default function IletisimPage() {
  return (
    <div className="static-page">
      <h1>İletişim</h1>
      <p>
        <strong>{BRAND.name}</strong> ile iletişime geçmek için aşağıdaki kanalları kullanabilirsiniz.
      </p>
      <ul>
        <li>
          E-posta: <a href="mailto:iletisim@ilkhaber.com">iletisim@ilkhaber.com</a>
        </li>
        <li>Adres: İstanbul, Türkiye</li>
      </ul>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          alert('Mesajınız alındı (demo).');
        }}
        style={{ marginTop: '1.5rem', maxWidth: 480 }}
      >
        <label htmlFor="ad">Ad Soyad</label>
        <input id="ad" name="ad" required style={{ width: '100%', padding: '0.5rem', marginBottom: '0.75rem' }} />
        <label htmlFor="eposta">E-posta</label>
        <input
          id="eposta"
          type="email"
          required
          style={{ width: '100%', padding: '0.5rem', marginBottom: '0.75rem' }}
        />
        <label htmlFor="mesaj">Mesaj</label>
        <textarea id="mesaj" rows={4} required style={{ width: '100%', padding: '0.5rem', marginBottom: '0.75rem' }} />
        <button type="submit" className="admin-btn" style={{ maxWidth: 200 }}>
          Gönder
        </button>
      </form>
    </div>
  );
}
