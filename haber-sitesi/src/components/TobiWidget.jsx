import { useState } from 'react';
import { tobiChat } from '../api/newsApi';

export default function TobiWidget() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState([
    {
      role: 'bot',
      text: 'Merhaba! Ben Tobi 👋 İlk Haber için buradayım; gündemi sorabilirsin.',
    },
  ]);
  const [loading, setLoading] = useState(false);

  async function send() {
    const soru = input.trim();
    if (!soru || loading) return;
    setInput('');
    setMessages((m) => [...m, { role: 'user', text: soru }]);
    setLoading(true);
    try {
      const cevap = await tobiChat(soru);
      setMessages((m) => [...m, { role: 'bot', text: cevap }]);
    } catch (e) {
      setMessages((m) => [
        ...m,
        { role: 'bot', text: e.message || 'Bağlantı hatası' },
      ]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div id="tobi-widget">
      <button
        type="button"
        id="tobi-toggle"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        aria-label="Tobi asistan"
      >
        <span className="tobi-fab-graphic" aria-hidden="true">🤖</span>
      </button>
      {open && (
        <div id="tobi-box" role="dialog" aria-label="Tobi sohbet">
          <div id="tobi-header">
            <div id="tobi-header-left">
              <div id="tobi-name">Tobi</div>
              <div id="tobi-status">● İlk Haber · Çevrimiçi</div>
            </div>
            <button type="button" id="tobi-kapat" onClick={() => setOpen(false)} aria-label="Kapat">
              ✕
            </button>
          </div>
          <div id="tobi-mesajlar">
            {messages.map((msg, i) => (
              <div key={i} className={`tobi-msg tobi-${msg.role}`}>
                {msg.text}
              </div>
            ))}
            {loading && <div className="tobi-msg tobi-bot">Yazıyor…</div>}
          </div>
          <div id="tobi-input-alan">
            <input
              id="tobi-input"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  send();
                }
              }}
              placeholder="Bir şey sor..."
              autoComplete="off"
            />
            <button type="button" id="tobi-gonder" onClick={send} aria-label="Gönder">
              ➤
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
