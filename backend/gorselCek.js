const axios = require('axios');
const cheerio = require('cheerio');

const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';

/** Google Haberler / AMP ikon görselleri — yayıncı kapak değil */
function isGoogleNewsPlaceholderImage(url) {
  if (!url || typeof url !== 'string') return true;
  const u = url.toLowerCase();
  if (u.includes('news.google.com') && u.includes('image')) return true;
  if (/\/gg\//i.test(u) && u.includes('gstatic')) return true;
  if (u.includes('play-lh.googleusercontent.com')) return true;
  if (u.includes('lh3.googleusercontent.com')) return true;
  if (u.includes('googleusercontent.com') && /\/news\/|\/icons?\//i.test(u))
    return true;
  return false;
}

/**
 * Sayfadan og:image / twitter:image / img sırasıyla okur; Google placeholder dönmez.
 * @param {string} url
 * @param {{ timeout?: number }} [opts]
 * @returns {Promise<string|null>}
 */
const gorselCek = async (url, opts = {}) => {
  if (!url || typeof url !== 'string' || !/^https?:\/\//i.test(url))
    return null;
  const timeout = typeof opts.timeout === 'number' ? opts.timeout : 6000;
  try {
    const res = await axios.get(url, {
      timeout,
      maxRedirects: 10,
      validateStatus: (code) => code >= 200 && code < 400,
      headers: {
        'User-Agent': UA,
        Accept:
          'text/html,application/xhtml+xml,application/xml;q=0.9,image/*;q=0.8'
      }
    });
    const responseUrl = res.request?.res?.responseUrl || url;
    const $ = cheerio.load(res.data);

    let gorsel =
      $('meta[property="og:image"]').attr('content') ||
      $('meta[name="twitter:image"]').attr('content') ||
      $('meta[property="og:image:url"]').attr('content') ||
      $('meta[name="twitter:image:src"]').attr('content') ||
      $('link[rel="image_src"]').attr('href') ||
      $('article img[src]').first().attr('src') ||
      $('img[src]').first().attr('src') ||
      null;

    if (gorsel && !/^https?:\/\//i.test(gorsel)) {
      try {
        const base = new URL(responseUrl);
        gorsel = new URL(gorsel, base.href).href;
      } catch (_) {
        return null;
      }
    }

    if (!gorsel || !gorsel.startsWith('http')) return null;
    if (isGoogleNewsPlaceholderImage(gorsel)) return null;
    return gorsel;
  } catch {
    return null;
  }
};

module.exports = gorselCek;
module.exports.isGoogleNewsPlaceholderImage = isGoogleNewsPlaceholderImage;
