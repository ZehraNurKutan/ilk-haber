const Parser = require('rss-parser');
(async () => {
  const p = new Parser();
  const x = await p.parseURL(
    'https://news.google.com/rss?hl=tr&gl=TR&ceid=TR:tr'
  );
  const it = x.items[0];
  const c = it.content || '';
  console.log('has img', c.includes('<img'));
  console.log('has encrypted', c.includes('encrypted-tbn'));
  console.log('link', it.link);
})();
