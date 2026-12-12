// Brew Board: vote for favourite coffees with a saved count and live leaderboard.
const path = require('node:path');
const crypto = require('node:crypto');
const express = require('express');
const { createStore } = require('./store');

const app = express();
const PORT = process.env.PORT || 3000;
const coffees = createStore(path.join(__dirname, 'data', 'coffees.json'), require('./data/coffees.seed.json'));
const votes = createStore(path.join(__dirname, 'data', 'votes.json'), []);
const VOTER_ID = /^[A-Za-z0-9-]{8,64}$/;

app.use(express.json({ limit: '10kb' }));
app.use(express.static(path.join(__dirname, 'public')));

function voterOf(req) {
  const id = req.get('X-Voter-Id') || '';
  return VOTER_ID.test(id) ? id : null;
}

app.get('/api/coffees', (req, res) => {
  const voter = voterOf(req);
  const mine = new Set(votes.all().filter((vote) => vote.voterId === voter).map((vote) => vote.coffeeId));
  res.json(coffees.all().map((coffee) => ({ ...coffee, myVote: mine.has(coffee.id) })));
});

app.post('/api/coffees/:id/vote', (req, res) => {
  const voterId = voterOf(req);
  if (!voterId) return res.status(400).json({ error: 'Missing or invalid X-Voter-Id header.' });

  const coffeeId = Number(req.params.id);
  const coffeeList = coffees.all();
  const coffee = coffeeList.find((item) => item.id === coffeeId);
  if (!coffee) return res.status(404).json({ error: 'There is no coffee with that id.' });

  const voteList = votes.all();
  if (voteList.some((vote) => vote.coffeeId === coffeeId && vote.voterId === voterId)) {
    return res.status(409).json({ error: 'You have already voted for this coffee.', votes: coffee.votes });
  }

  // Keep the read/update/write sequence synchronous so simultaneous requests cannot lose increments.
  coffee.votes += 1;
  coffees.save(coffeeList);
  voteList.push({ coffeeId, voterId, at: new Date().toISOString() });
  votes.save(voteList);
  return res.status(200).json({ id: coffeeId, votes: coffee.votes, myVote: true });
});

app.get('/api/leaderboard', (req, res) => {
  const limit = req.query.limit === undefined ? 5 : Number(req.query.limit);
  if (!Number.isInteger(limit) || limit < 1 || limit > 12) {
    return res.status(400).json({ error: 'Limit must be a whole number from 1 to 12.' });
  }

  const sorted = [...coffees.all()].sort((a, b) => b.votes - a.votes || a.name.localeCompare(b.name));
  let rank = 0;
  let previousVotes;
  const rows = sorted.slice(0, limit).map((coffee, index) => {
    if (index === 0 || coffee.votes !== previousVotes) rank = index + 1;
    previousVotes = coffee.votes;
    return { rank, id: coffee.id, name: coffee.name, votes: coffee.votes };
  });
  return res.json(rows);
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
  console.log(`Brew Board is running at http://localhost:${PORT}`);
});