// Quote Keeper: fetch quotes through the server, cache the daily quote and save favorites.
const path = require('node:path');
const os = require('node:os');
const crypto = require('node:crypto');
const express = require('express');
const { createStore } = require('./store');

const app = express();
const PORT = process.env.PORT || 3000;
const QUOTES_API_URL = process.env.QUOTES_API_URL || 'https://dummyjson.com/quotes/random';
const TIMEOUT_MS = 3000;
const BUILT_IN = require('./data/quotes.seed.json');
const DATA_DIR = process.env.QUOTE_DATA_DIR || (process.env.VERCEL
  ? path.join(os.tmpdir(), 'quote-keeper')
  : path.join(__dirname, 'data'));
const favorites = createStore(path.join(DATA_DIR, 'favorites.json'), []);
const daily = createStore(path.join(DATA_DIR, 'today.json'), {});

app.use(express.json({ limit: '10kb' }));
app.use(express.static(path.join(__dirname, 'public')));

function cleanText(value) {
  return String(value ?? '').replace(/\s+/g, ' ').trim();
}

function textKey(text) {
  return cleanText(text).toLowerCase().replace(/[^\p{L}\p{N} ]/gu, '').replace(/ +/g, ' ').trim();
}

function indiaDate(now = new Date()) {
  return now.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
}

function builtInQuote(date) {
  const index = date ? Math.floor(Date.parse(date) / 86400000) % BUILT_IN.length : crypto.randomInt(BUILT_IN.length);
  return { text: BUILT_IN[index].text, author: BUILT_IN[index].author, source: 'built-in' };
}

async function fetchQuote() {
  try {
    const response = await fetch(QUOTES_API_URL, { signal: AbortSignal.timeout(TIMEOUT_MS) });
    if (!response.ok) throw new Error(`quote service answered ${response.status}`);
    const data = await response.json();
    const text = cleanText(data?.quote);
    const author = cleanText(data?.author) || 'Unknown';
    if (!text || text.length > 500) throw new Error('quote service returned an empty or overlong quote');
    if (author.length > 100) throw new Error('quote service returned an overlong author');
    return { text, author, source: 'api' };
  } catch (error) {
    console.warn(`Quote service unavailable; using built-in quote: ${error.message}`);
    return builtInQuote();
  }
}

app.get('/api/quotes/random', async (req, res) => {
  res.json(await fetchQuote());
});

app.get('/api/quotes/today', async (req, res) => {
  const date = indiaDate();
  const cached = daily.all();
  if (cached.date === date && cached.text && cached.author) return res.json(cached);

  let quote = await fetchQuote();
  if (quote.source === 'built-in') quote = builtInQuote(date);
  const today = { date, ...quote };
  daily.save(today);
  return res.json(today);
});

app.get('/api/favorites', (req, res) => {
  const q = cleanText(req.query.q).toLowerCase();
  const list = favorites.all()
    .filter((favorite) => !q || `${favorite.text} ${favorite.author}`.toLowerCase().includes(q))
    .sort((a, b) => b.savedAt.localeCompare(a.savedAt));
  res.json(list);
});

app.post('/api/favorites', (req, res) => {
  const text = cleanText(req.body?.text);
  const author = cleanText(req.body?.author) || 'Unknown';
  if (!text) return res.status(400).json({ error: 'Enter some quote text before saving.' });
  if (text.length > 500) return res.status(400).json({ error: 'Keep the quote to 500 characters or fewer.' });
  if (author.length > 100) return res.status(400).json({ error: 'Keep the author to 100 characters or fewer.' });

  const list = favorites.all();
  const duplicate = list.find((favorite) => textKey(favorite.text) === textKey(text));
  if (duplicate) return res.status(409).json({ error: 'This quote is already saved.', favorite: duplicate });

  const favorite = { id: crypto.randomUUID(), text, author, savedAt: new Date().toISOString() };
  favorites.save([favorite, ...list]);
  return res.status(201).json(favorite);
});

app.delete('/api/favorites/:id', (req, res) => {
  const list = favorites.all();
  const index = list.findIndex((favorite) => favorite.id === req.params.id);
  if (index === -1) return res.status(404).json({ error: 'That saved quote could not be found.' });
  list.splice(index, 1);
  favorites.save(list);
  return res.status(204).end();
});

app.use('/api', (req, res) => {
  res.status(404).json({ error: 'There is no API route at this address.' });
});

app.use((err, req, res, next) => {
  const status = err.status || err.statusCode || 500;
  if (status >= 500) console.error(err);
  res.status(status).json({ error: status >= 500 ? 'Something went wrong on the server.' : err.message });
});

app.listen(PORT, () => {
  console.log(`Quote Keeper is running at http://localhost:${PORT}`);
});