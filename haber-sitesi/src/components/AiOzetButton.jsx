import { useState } from 'react';
import { fetchAiOzet } from '../api/newsApi';

export default function AiOzetButton({ article }) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [ozet, setOzet] = useState('');
  const [error, setError] = useState('');

  const plain =
    [article?.summary, article?.content?.replace(/<[^>]+>/g, ' ')]
      .filter(Boolean)
      .join('\n\n')
      .slice(0, 12000) || article?.title || '';

  async function handleClick(e) {
    e.preventDefault();
    e.stopPropagation();
    if (open) {
      setOpen(false);
      return;
    }
    if (ozet) {
      setOpen(true);
      return;
    }
    setLoading(true);
    setError('');
    setOpen(true);
    try {
      const text = await fetchAiOzet(plain);
      setOzet(text);
    } catch (err) {
      setError(err.message || 'Hata');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="ai-ozet-wrap" onClick={(e) => e.stopPropagation()}>
      {!open && (
        <button type="button" className="ai-btn" onClick={handleClick}>
          <span className="ai-btn__inner">
            <span className="ai-btn__mark" aria-hidden="true" />
            <span className="ai-btn__txt">AI Özet</span>
          </span>
        </button>
      )}
      {open && (
        <div className="ai-kutu acik" style={{ display: 'block' }}>
          {loading && (
            <div className="ai-yukleniyor">
              <span className="spinner" /> Yükleniyor...
            </div>
          )}
          {error && <p style={{ color: 'red', padding: 10 }}>{error}</p>}
          {!loading && !error && ozet && (
            <div className="ai-ozet-kart">
              <div className="ai-ozet-kart-top">
                <div className="ai-ozet-header">
                  <span className="ai-icon">✨</span>
                  <span className="ai-baslik">Yapay Zeka Özeti</span>
                  <span className="ai-model">Groq · Llama 3.3</span>
                </div>
                <button
                  type="button"
                  className="ai-ozet-kart-close"
                  onClick={() => setOpen(false)}
                  aria-label="Kapat"
                >
                  ×
                </button>
              </div>
              <p className="ai-ozet-metin">{ozet}</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

