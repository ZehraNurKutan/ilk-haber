const { GoogleGenerativeAI } = require('@google/generative-ai');

// Sadece modül yüklendiğinde bir kere instance alalım
let genAI = null;

function getGenAIInstance() {
  if (!genAI) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (apiKey) {
      genAI = new GoogleGenerativeAI(apiKey);
    }
  }
  return genAI;
}

/**
 * Gemini modeline istek atan yardımcı servis fonksiyonu.
 * @param {string} prompt - Gönderilecek prompt
 * @param {number} maxTokens - Maksimum token sayısı (varsayılan 500)
 * @returns {Promise<string>} Model yanıtı
 */
async function generateWithGemini(prompt, maxTokens = 500) {
  const ai = getGenAIInstance();
  if (!ai) {
    throw new Error('GEMINI_API_KEY çevre değişkeni bulunamadı.');
  }

  const model = ai.getGenerativeModel({ 
    model: 'gemini-1.5-flash',
    generationConfig: {
      maxOutputTokens: maxTokens,
    }
  });

  // 15 saniyelik timeout ayarlayalım
  const timeoutPromise = new Promise((_, reject) =>
    setTimeout(() => reject(new Error('Zaman aşımı (Timeout).')), 15000)
  );

  try {
    // Model isteği ile timeout'u yarıştır
    const result = await Promise.race([
      model.generateContent(prompt),
      timeoutPromise
    ]);

    if (!result || !result.response) {
      throw new Error('API boş yanıt döndü.');
    }

    const responseText = result.response.text();
    if (!responseText || responseText.trim() === '') {
      throw new Error('API anlamlı bir metin dönmedi.');
    }
    
    return responseText.trim();
  } catch (error) {
    console.error('Gemini Service Hatası:', error.message);
    throw new Error(error.message || 'Bilinmeyen bir hata oluştu.');
  }
}

module.exports = { generateWithGemini };
