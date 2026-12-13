import { useState } from 'react';
import { fetchAiOzet } from '../../api/ai';

export default function AiOzetButton({ content, inline = false }) {
  const [loading, setLoading] = useState(false);
  const [ozet, setOzet] = useState('');
  const [err, setErr] = useState('');

  async function handleClick(e) {
    e.preventDefault();
    e.stopPropagation();
    if (!content?.trim()) return;
    setLoading(true);
    setErr('');
    try {
      const text = await fetchAiOzet(content.slice(0, 8000));
      setOzet(text);
    } catch (ex) {
      setErr(ex.message || 'Özet alınamadı');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={inline ? {} : { display: 'inline-block' }}>
      <button
        type="button"
        className="ai-ozet-btn"
        onClick={handleClick}
        disabled={loading}
        title="Yapay zeka ile özet"
        aria-label="AI Özet"
      >
        {loading ? '…' : 'AI Özet'}
      </button>
      {(ozet || err) && (
        <div className="ai-ozet-panel">
          <h3>AI Özet (Groq)</h3>
          {err ? <p style={{ color: 'var(--ilk-red)' }}>{err}</p> : <p style={{ margin: 0 }}>{ozet}</p>}
        </div>
      )}
    </div>
  );
}
