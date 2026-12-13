const Parser = require('rss-parser');
const { RSS_URLS } = require('../haberCek');

const parser = new Parser({
  timeout: 15000,
  headers: {
    'User-Agent': 'Mozilla/5.0 (compatible; HaberBot/1.0)',
    Accept: 'application/rss+xml, application/xml, text/xml, */*'
  },
  customFields: {
    item: [
      ['media:content', 'mediaContents', { keepArray: true }],
      ['media:thumbnail', 'mediaThumbnails', { keepArray: true }],
      ['media:group', 'mediaGroup'],
      ['enclosure', 'enclosures', { keepArray: true }]
    ]
  }
});

function keys(item) {
  return Object.keys(item).filter((k) =>
    /media|image|enclos|content/i.test(k)
  );
}

(async () => {
  const url = RSS_URLS[0];
  const feed = await parser.parseURL(url);
  console.log('feed', url, 'items', feed.items.length);
  if (feed.image) console.log('feed.image', feed.image);
  const item = feed.items[0];
  console.log('item keys', keys(item));
  console.log('enclosure', item.enclosure);
  console.log('media:content', item['media:content']);
  console.log('mediaContents', item.mediaContents);
})().catch((e) => console.error(e));
