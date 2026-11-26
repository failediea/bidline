import names from './markets.json' with {type:'json'};
const markets = new Set(Object.keys(names).map(symbol=>symbol+'-USD'));
const cache = new Map();

async function fetchBook(market) {
  const url = new URL('https://api.exchange.coinbase.com/products/' + market + '/book');
  url.searchParams.set('level', '2');
  url.searchParams.set('t', String(Date.now()));
  const response = await fetch(url, {signal: AbortSignal.timeout(5000)});
  if (!response.ok) throw Error('Feed unavailable');
  const {bids, time} = await response.json();
  if (!Array.isArray(bids) || !Number.isFinite(Date.parse(time))) throw Error('Invalid book');
  return JSON.stringify({bids, time});
}

function relay(req, res, next) {
  const path = req.url.split('?')[0];
  if (!path.startsWith('/api/book/')) return next();
  const market = path.slice('/api/book/'.length);
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'GET' || !markets.has(market)) {
    res.statusCode = req.method === 'GET' ? 404 : 405;
    return res.end('{"error":"Unsupported request"}');
  }
  let entry = cache.get(market);
  if (!entry || Date.now() - entry.started > 2000) {
    entry = {started: Date.now(), book: fetchBook(market)};
    cache.set(market, entry);
  }
  entry.book.then(body => res.end(body)).catch(() => {
    if (cache.get(market) === entry) cache.delete(market);
    res.statusCode = 502;
    res.end('{"error":"Feed unavailable"}');
  });
}

export default {
  plugins: [{
    name: 'coinbase-public-book',
    configureServer(server) { server.middlewares.use(relay); },
    configurePreviewServer(server) { server.middlewares.use(relay); }
  }]
};

