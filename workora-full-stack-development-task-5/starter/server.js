// Team Pulse: live status updates, summary counts and Server-Sent Events.
const path = require('node:path');
const express = require('express');
const { createStore } = require('./store');

const app = express();
const PORT = process.env.PORT || 3000;
const STATUSES = ['available', 'busy', 'away'];
const SEED = require('./data/members.seed.json').map(({ minutesAgo, ...member }) => ({
  ...member,
  updatedAt: new Date(Date.now() - minutesAgo * 60000).toISOString(),
}));
const TEAMS = [...new Set(SEED.map((member) => member.team))];
const members = createStore(path.join(__dirname, 'data', 'members.json'), SEED);

app.use(express.json({ limit: '10kb' }));
app.use(express.static(path.join(__dirname, 'public')));

function cleanText(value) {
  return String(value ?? '').replace(/\s+/g, ' ').trim();
}

const byName = (a, b) => a.name.localeCompare(b.name);
const clients = new Set();

function broadcast(event, data) {
  const message = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
  for (const client of clients) client.write(message);
}

setInterval(() => {
  for (const client of clients) client.write(': still here\n\n');
}, 25000);

app.get('/api/events', (req, res) => {
  res.set({
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    'X-Accel-Buffering': 'no',
  });
  res.flushHeaders();
  res.write('retry: 3000\n\n');
  clients.add(res);
  req.on('close', () => clients.delete(res));
});

app.get('/api/members', (req, res) => {
  const { status, team } = req.query;
  if (status !== undefined && !STATUSES.includes(status)) {
    return res.status(400).json({ error: `Status must be one of: ${STATUSES.join(', ')}.` });
  }
  if (team !== undefined && !TEAMS.includes(team)) {
    return res.status(400).json({ error: `Team must be one of: ${TEAMS.join(', ')}.` });
  }
  let list = members.all();
  if (status !== undefined) list = list.filter((member) => member.status === status);
  if (team !== undefined) list = list.filter((member) => member.team === team);
  return res.json(list.sort(byName));
});

app.patch('/api/members/:id/status', (req, res) => {
  const status = req.body?.status;
  const note = cleanText(req.body?.note);
  if (!STATUSES.includes(status)) {
    return res.status(400).json({ error: `Status must be one of: ${STATUSES.join(', ')}.` });
  }
  if (note.length > 80) return res.status(400).json({ error: 'Keep the note to 80 characters or fewer.' });

  const list = members.all();
  const member = list.find((item) => item.id === req.params.id);
  if (!member) return res.status(404).json({ error: 'There is no team member with that id.' });

  member.status = status;
  member.note = note;
  member.updatedAt = new Date().toISOString();
  members.save(list);
  broadcast('status', member);
  return res.json(member);
});

app.get('/api/summary', (req, res) => {
  const list = members.all();
  const counts = Object.fromEntries(STATUSES.map((status) => [status, 0]));
  for (const member of list) counts[member.status] += 1;
  const teams = TEAMS.map((team) => {
    const people = list.filter((member) => member.team === team);
    return {
      team,
      available: people.filter((member) => member.status === 'available').length,
      total: people.length,
    };
  });
  return res.json({ total: list.length, ...counts, teams });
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
  console.log(`Team Pulse is running at http://localhost:${PORT}`);
});