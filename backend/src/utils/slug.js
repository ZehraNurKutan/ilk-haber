const slugify = require('slugify');

function newsSlug(title) {
  return slugify(String(title || 'haber'), {
    lower: true,
    strict: true,
    locale: 'tr',
    trim: true
  });
}

module.exports = { newsSlug };
