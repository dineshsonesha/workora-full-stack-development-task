// Study Locker: create an account, sign in, and keep a list of study goals that only you can see.
// Start it with "npm run dev", then open http://localhost:3000

const crypto = require('node:crypto');
const path = require('node:path');
const express = require('express');
const cookieParser = require('cookie-parser');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { createStore } = require('./store');

// Read settings from the .env file next to this one, if there is one (done). Online, the host's
// settings are used instead, and there is no .env file.
try {
  process.loadEnvFile(path.join(__dirname, '.env'));
} catch {
  // no .env file: that is fine
}

const app = express();
const PORT = process.env.PORT || 3000;
const ONLINE = process.env.NODE_ENV === 'production';

// The secret that signs every token (done). Anyone who knows it can make a token for any account, so
// it lives in .env on your computer and in the host's settings online: never in the code, never on GitHub.
let JWT_SECRET = process.env.JWT_SECRET || '';
if (JWT_SECRET.length < 32) {
  if (ONLINE) {
    console.error('JWT_SECRET is missing or shorter than 32 characters. Add it to your host\'s environment settings.');
    process.exit(1);
  }
  JWT_SECRET = crypto.randomBytes(32).toString('hex');
  console.warn('No JWT_SECRET in .env yet, so this run uses a random one and every restart signs everyone out.');
  console.warn('Step 2 of the guide shows how to make one.');
}

const TOKEN_HOURS = 1;                 // how long one sign-in lasts
const BCRYPT_COST = 10;                // each step up doubles the time it takes to hash or check a password
const COOKIE = {
  httpOnly: true,                      // page scripts cannot read it
  sameSite: 'lax',                     // not sent with other sites' forms and fetches
  secure: ONLINE,                      // online, only ever sent over https
  path: '/',
};

const users = createStore(path.join(__dirname, 'data', 'users.json'));
const goals = createStore(path.join(__dirname, 'data', 'goals.json'));

app.disable('x-powered-by');           // do not tell visitors which framework runs the site
app.use(express.json({ limit: '10kb' }));
app.use(cookieParser());               // turns the Cookie header into req.cookies
app.use(express.static(path.join(__dirname, 'public')));

// ------------------------------------------------------------------ helpers (done)
function cleanText(value) {
  return String(value ?? '').replace(/\s+/g, ' ').trim();
}

// Emails are kept in lowercase, so Ananya.Rao@Example.com and ananya.rao@example.com are one account.
function cleanEmail(value) {
  return String(value ?? '').trim().toLowerCase();
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// What is wrong with a new password, or '' if nothing is. Change the rules here and only here.
function passwordProblem(password) {
  if (password.length < 8) return 'A password needs at least 8 characters.';
  // bcrypt only uses the first 72 bytes of a password, so refuse longer ones instead of cutting them.
  if (Buffer.byteLength(password, 'utf8') > 72) return 'That password is too long. Please use a shorter one.';
  if (!/\p{L}/u.test(password) || !/\p{N}/u.test(password)) {
    return 'A password needs at least one letter and one number.';
  }
  return '';
}

// What the API shows of a person: never the password hash.
function publicUser(user) {
  return { id: user.id, name: user.name, email: user.email };
}

function publicGoal(goal) {
  return { id: goal.id, text: goal.text, done: goal.done, createdAt: goal.createdAt };
}

const newestFirst = (a, b) => b.createdAt.localeCompare(a.createdAt);

// The hash of a password nobody has (done). Sign-in checks against it when the email is unknown, so a
// wrong email takes as long as a wrong password, and the timing does not reveal who has an account.
const NO_SUCH_USER = bcrypt.hashSync(crypto.randomBytes(16).toString('hex'), BCRYPT_COST);

// ------------------------------------------------------------------ slowing down password guessing (done)
// After 5 wrong passwords for one email within 15 minutes, sign-in for that email answers 429 until the
// 15 minutes are up. It watches the status code the sign-in route answers with, so TODO 3 needs nothing
// extra for it.
const MAX_WRONG = 5;
const LOCK_MS = 15 * 60 * 1000;
const wrongTries = new Map();          // email -> { count, since }

function loginLimit(req, res, next) {
  const email = cleanEmail(req.body?.email);
  const old = wrongTries.get(email);
  if (old && Date.now() - old.since > LOCK_MS) wrongTries.delete(email);
  const tries = wrongTries.get(email);
  if (tries && tries.count >= MAX_WRONG) {
    const seconds = Math.ceil((tries.since + LOCK_MS - Date.now()) / 1000);
    const minutes = Math.ceil(seconds / 60);
    res.set('Retry-After', String(seconds));
    return res.status(429).json({
      error: `Too many wrong passwords. Please try again in ${minutes} minute${minutes === 1 ? '' : 's'}.`,
    });
  }
  res.on('finish', () => {
    if (res.statusCode === 401) {
      const entry = wrongTries.get(email) || { count: 0, since: Date.now() };
      entry.count += 1;
      wrongTries.set(email, entry);
    } else if (res.statusCode === 200) {
      wrongTries.delete(email);
    }
  });
  next();
}

// Forget old entries every 15 minutes, so the list cannot grow for ever.
setInterval(() => {
  for (const [email, entry] of wrongTries) {
    if (Date.now() - entry.since > LOCK_MS) wrongTries.delete(email);
  }
}, LOCK_MS).unref();

// ------------------------------------------------------------------ signing up and signing in
// Give the browser a signed token in a cookie. Sign-up and sign-in both use this.
function signIn(res, user) {
  // TODO 2: make the token and put it in a cookie.
  //   a. const token = jwt.sign({ sub: user.id }, JWT_SECRET, { algorithm: 'HS256', expiresIn: `${TOKEN_HOURS}h` });
  //      sub ("subject") is the standard name for whose token it is. Anyone holding the token can read
  //      its payload, so never put the password, its hash or anything private in it.
  //   b. res.cookie('token', token, { ...COOKIE, maxAge: TOKEN_HOURS * 60 * 60 * 1000 }), so the cookie
  //      ends when the token does.
}

// POST /api/auth/register: create an account and sign in. Send { name, email, password }.
app.post('/api/auth/register', async (req, res) => {
  // TODO 1: create the account.
  //   a. name: cleanText(), 1 to 60 characters. email: cleanEmail(), must match EMAIL, at most 254
  //      characters. password: exactly as sent (never trim a password), and passwordProblem() must
  //      give ''. Anything wrong: 400 { error }.
  //   b. const passwordHash = await bcrypt.hash(password, BCRYPT_COST); never save the password itself.
  //   c. Read the list now, after hashing, and if someone already has this email: 409 { error }.
  //      (Hashing takes a moment, and another sign-up with the same email could finish meanwhile.)
  //   d. Save { id: crypto.randomUUID(), name, email, passwordHash, createdAt }, call signIn(res, user),
  //      then answer 201 { user: publicUser(user) }.
  res.status(501).json({ error: 'Not built yet: see TODO 1 in server.js' });
});

// POST /api/auth/login: sign in. Send { email, password }. loginLimit (above) runs first.
app.post('/api/auth/login', loginLimit, async (req, res) => {
  // TODO 3: check the password.
  //   a. email: cleanEmail(). password: exactly as sent. Either one missing: 400 { error }.
  //   b. Find the user with that email, then compare, even when there is no such user:
  //        const ok = await bcrypt.compare(password, user ? user.passwordHash : NO_SUCH_USER);
  //   c. No user, or ok is false: 401 { error: 'Wrong email or password.' }. One message for both, so
  //      nobody can use this form to find out which emails have accounts.
  //   d. Otherwise signIn(res, user) and answer 200 { user: publicUser(user) }.
  res.status(501).json({ error: 'Not built yet: see TODO 3 in server.js' });
});

// POST /api/auth/logout: sign out (done). Clearing a cookie needs the options it was set with.
app.post('/api/auth/logout', (req, res) => {
  res.clearCookie('token', COOKIE);
  res.status(204).end();
});

// ------------------------------------------------------------------ protecting routes
// requireAuth runs before every route that needs a signed-in person. It either answers 401, or sets
// req.user and calls next(), which runs the route itself.
function requireAuth(req, res, next) {
  // TODO 4: check the token.
  //   a. const token = req.cookies.token; none: 401 { error: 'Please sign in.' }.
  //   b. payload = jwt.verify(token, JWT_SECRET, { algorithms: ['HS256'] }), inside try/catch. verify()
  //      throws when the signature is wrong, the token was changed or it has expired. Catch it and
  //      answer 401; if err.name is 'TokenExpiredError', say 'Your session has ended. Please sign in again.'
  //   c. Find the user whose id is payload.sub. Gone (the account was deleted): 401.
  //   d. req.user = publicUser(user); req.tokenExpiresAt = payload.exp * 1000; then call next().
  res.status(401).json({ error: 'Please sign in. (Signing in is not built yet: see TODO 4 in server.js)' });
}

// GET /api/auth/me: who is signed in, and when the sign-in ends (done).
app.get('/api/auth/me', requireAuth, (req, res) => {
  res.json({ user: req.user, expiresAt: req.tokenExpiresAt ? new Date(req.tokenExpiresAt).toISOString() : null });
});

// DELETE /api/auth/me: delete the account and every goal in it, then sign out (done).
app.delete('/api/auth/me', requireAuth, (req, res) => {
  users.save(users.all().filter((u) => u.id !== req.user.id));
  goals.save(goals.all().filter((g) => g.userId !== req.user.id));
  res.clearCookie('token', COOKIE);
  res.status(204).end();
});

// ------------------------------------------------------------------ goals: each person's own
// TODO 5: these routes work, but on everyone's goals at once: any signed-in person can see, tick and
// remove anybody's. Make them use only the signed-in person's goals (req.user.id, set by requireAuth):
//   a. GET /api/goals: keep only the goals whose userId is req.user.id.
//   b. POST /api/goals: save userId: req.user.id with each new goal.
//   c. findGoal(), used by PATCH and DELETE: match the id AND the userId. Someone else's goal then
//      answers 404, exactly like one that does not exist, so an id tells a stranger nothing.

// Find the goal named in the address.
function findGoal(list, req) {
  return list.find((g) => g.id === req.params.id);
}

// GET /api/goals: your goals, newest first.
app.get('/api/goals', requireAuth, (req, res) => {
  const mine = goals.all();
  res.json(mine.sort(newestFirst).map(publicGoal));
});

// POST /api/goals: add a goal. Send { text }.
app.post('/api/goals', requireAuth, (req, res) => {
  const text = cleanText(req.body?.text);
  if (!text || text.length > 120) {
    return res.status(400).json({ error: 'A goal needs some text, up to 120 characters.' });
  }
  const goal = {
    id: crypto.randomUUID(),
    text,
    done: false,
    createdAt: new Date().toISOString(),
  };
  const list = goals.all();
  list.push(goal);
  goals.save(list);
  res.status(201).json(publicGoal(goal));
});

// PATCH /api/goals/:id: tick or untick a goal. Send { done: true } or { done: false }.
app.patch('/api/goals/:id', requireAuth, (req, res) => {
  if (typeof req.body?.done !== 'boolean') {
    return res.status(400).json({ error: 'Send done as true or false.' });
  }
  const list = goals.all();
  const goal = findGoal(list, req);
  if (!goal) {
    return res.status(404).json({ error: 'There is no goal with that id in your list.' });
  }
  goal.done = req.body.done;
  goals.save(list);
  res.json(publicGoal(goal));
});

// DELETE /api/goals/:id: remove a goal.
app.delete('/api/goals/:id', requireAuth, (req, res) => {
  const list = goals.all();
  const goal = findGoal(list, req);
  if (!goal) {
    return res.status(404).json({ error: 'There is no goal with that id in your list.' });
  }
  goals.save(list.filter((g) => g !== goal));
  res.status(204).end();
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
  console.log(`Study Locker is running at http://localhost:${PORT}`);
});
