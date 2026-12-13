/**
 * Eski news.google.com linkleri için yayıncı URL’si (gorselGuncelle).
 */
const axios = require('axios');
const cheerio = require('cheerio');

const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';

function isPlausibleArticlePublisherUrl(u) {
  try {
    const { hostname, pathname } = new URL(u);
    const h = hostname.toLowerCase();
    if (!h || h.length < 4) return false;
    if (h.endsWith('.google.com') || h === 'google.com') return false;
    if (h.endsWith('googleapis.com') || h.endsWith('gstatic.com')) return false;
    if (h.includes('googleusercontent.com')) return false;
    if (h.includes('google-analytics') || h.includes('googletagmanager')) return false;
    if (h.includes('doubleclick.net')) return false;
    if (h.endsWith('w3.org')) return false;
    const badHosts = [
      'angular.dev',
      'react.dev',
      'vitejs.dev',
      'vuejs.org',
      'reactjs.org',
      'github.com',
      'gist.github.com',
      'npmjs.com',
      'unpkg.com',
      'jsdelivr.net',
      'developer.mozilla.org'
    ];
    if (badHosts.some((x) => h === x || h.endsWith(`.${x}`))) return false;
    const base = pathname.split(/[?#]/)[0];
    if (base.length < 2 || /^\/(css|js|fonts|assets|dist)\//i.test(base)) return false;
    return true;
  } catch (_) {
    return false;
  }
}

async function resolvePublisherArticleUrl(googleLink) {
  try {
    const res = await axios.get(googleLink, {
      timeout: 14000,
      maxRedirects: 10,
      headers: {
        'User-Agent': UA,
        Accept:
          'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8'
      },
      validateStatus: (code) => code >= 200 && code < 500
    });
    const finalUrl = res.request?.res?.responseUrl || googleLink;
    if (!/news\.google\.com/i.test(String(finalUrl))) return finalUrl;

    const html = String(res.data || '');
    const $ = cheerio.load(html);
    let found = null;
    $('a[href^="http"]').each(function () {
      const h = $(this).attr('href');
      if (
        h &&
        !/news\.google|google\.com\/url|youtube\.com\/redirect|gstatic\.com|googleusercontent\.com\/gg/i.test(
          h
        )
      ) {
        if (/^https?:\/\/[^/]+\.[^/]{2,}\/.+/i.test(h)) {
          const candidate = h.split('&')[0];
          if (isPlausibleArticlePublisherUrl(candidate)) {
            found = candidate;
            return false;
          }
        }
      }
    });
    if (found) return found;

    const jm = html.match(/https?:\/\/[a-z0-9.-]+\.[a-z]{2,}\/[^\s"'<>]+/gi);
    if (jm) {
      for (const raw of jm) {
        const u = raw.split('&amp;')[0];
        if (isPlausibleArticlePublisherUrl(u)) return u;
      }
    }
  } catch (_) {
    /* ağ */
  }
  return googleLink;
}

module.exports = { resolvePublisherArticleUrl };
