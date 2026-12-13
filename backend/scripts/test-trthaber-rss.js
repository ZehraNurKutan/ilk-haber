const Parser = require('rss-parser');
const parser = new Parser({
  timeout: 15000,
  headers: { 'User-Agent': 'Mozilla/5.0 (compatible; HaberBot/1.0)' },
  customFields: {
    item: [
      ['media:content', 'mediaContents', { keepArray: true }],
      ['media:thumbnail', 'mediaThumbnails', { keepArray: true }],
      ['enclosure', 'enclosures', { keepArray: true }]
    ]
  }
});

(async () => {
  const feed = await parser.parseURL('https://www.trthaber.com/sondakika.rss');
  const item = feed.items[0];
  console.log('title', item.title);
  console.log('enclosure', item.enclosure);
  console.log('mediaContents', item.mediaContents);
  console.log('content snippet', (item.content || '').slice(0, 300));
})();
