// Profile Cards: server-side validation, JSON storage and safe HTML card pages.
const path = require('node:path');
const os = require('node:os');
const crypto = require('node:crypto');
const express = require('express');
const { createStore } = require('./store');

const app = express();
const PORT = process.env.PORT || 3000;
// Vercel's deployed bundle is read-only; use its temporary directory there.
// Local development and traditional hosts keep the JSON file beside the app.
const profilesFile = process.env.PROFILES_FILE || (process.env.VERCEL
  ? path.join(os.tmpdir(), 'profile-cards', 'profiles.json')
  : path.join(__dirname, 'data', 'profiles.json'));
const profiles = createStore(profilesFile, []);

const LIMITS = { name: 60, bio: 280, skills: 8, skill: 24 };
const COLORS = ['#4f46e5', '#0f766e', '#b45309', '#be185d', '#1d4ed8', '#6d28d9', '#047857', '#9f1239'];
const LINK_LABELS = { github: 'GitHub', linkedin: 'LinkedIn', website: 'Website' };
const LINK_HOSTS = { github: ['github.com'], linkedin: ['linkedin.com'], website: undefined };
const LINK_FIELDS = Object.keys(LINK_LABELS);

app.use(express.json({ limit: '20kb' }));
app.use(express.static(path.join(__dirname, 'public')));

function cleanText(value) {
  if (typeof value !== 'string') return '';
  return value.replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim();
}

function initialsOf(name) {
  const words = name.split(' ').filter(Boolean);
  const first = [...(words[0] || '')][0] || '';
  const last = words.length > 1 ? [...words[words.length - 1]][0] : '';
  return (first + last).toUpperCase();
}

function slugify(name) {
  const base = name.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'profile';
  return `${base}-${crypto.randomBytes(2).toString('hex')}`;
}

function colorFor(name) {
  let hash = 0;
  for (const ch of name) hash = (hash * 31 + ch.codePointAt(0)) >>> 0;
  return COLORS[hash % COLORS.length];
}

function escapeHtml(value) {
  const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  return String(value).replace(/[&<>"']/g, (ch) => entities[ch]);
}

function webAddress(value, hosts) {
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
    if (hosts && !hosts.some((host) => url.hostname === host || url.hostname.endsWith(`.${host}`))) return null;
    return url.href;
  } catch {
    return null;
  }
}

function normalizeSkills(value) {
  const candidates = typeof value === 'string' ? value.split(',') : Array.isArray(value) ? value : [];
  const seen = new Set();
  const skills = [];
  for (const candidate of candidates) {
    if (typeof candidate !== 'string') continue;
    const skill = cleanText(candidate);
    const key = skill.toLowerCase();
    if (!skill || seen.has(key)) continue;
    seen.add(key);
    skills.push(skill);
  }
  return skills;
}

function readProfile(body = {}) {
  const data = body && typeof body === 'object' && !Array.isArray(body) ? body : {};
  const errors = {};

  const name = cleanText(data.name);
  if (name.length < 2) errors.name = 'Enter a name of at least 2 characters.';
  else if (name.length > LIMITS.name) errors.name = `Keep the name to ${LIMITS.name} characters or fewer.`;

  let bio = '';
  if (data.bio !== undefined && data.bio !== null && typeof data.bio !== 'string') {
    errors.bio = 'Enter the bio as text.';
  } else {
    bio = cleanText(data.bio || '');
    if (bio.length > LIMITS.bio) errors.bio = `Keep the bio to ${LIMITS.bio} characters or fewer.`;
  }

  const rawSkills = data.skills === undefined || data.skills === null ? '' : data.skills;
  const skills = normalizeSkills(rawSkills);
  if (typeof rawSkills !== 'string' && !Array.isArray(rawSkills)) {
    errors.skills = 'Enter skills as comma-separated text or a list.';
  } else if (Array.isArray(rawSkills) && rawSkills.some((skill) => typeof skill !== 'string')) {
    errors.skills = 'Each skill must be text.';
  } else if (skills.length > LIMITS.skills) {
    errors.skills = `Add no more than ${LIMITS.skills} skills.`;
  } else if (skills.some((skill) => skill.length > LIMITS.skill)) {
    errors.skills = `Keep each skill to ${LIMITS.skill} characters or fewer.`;
  }

  const rawLinks = data.links === undefined || data.links === null ? {} : data.links;
  const links = {};
  if (!rawLinks || typeof rawLinks !== 'object' || Array.isArray(rawLinks)) {
    for (const key of LINK_FIELDS) errors[key] = 'Enter links in the correct fields.';
  } else {
    for (const key of LINK_FIELDS) {
      const raw = rawLinks[key];
      if (raw === undefined || raw === null || raw === '') continue;
      if (typeof raw !== 'string') {
        errors[key] = 'Enter a full web address.';
        continue;
      }
      const cleaned = cleanText(raw);
      if (!cleaned) continue;
      const address = webAddress(cleaned, LINK_HOSTS[key]);
      const secureEnough = key === 'website' || (address && address.startsWith('https://'));
      if (!address || !secureEnough) {
        errors[key] = key === 'website'
          ? 'Use a full http:// or https:// address.'
          : `Use a full https://${key === 'github' ? 'github.com' : 'linkedin.com'} address.`;
        continue;
      }
      links[key] = address;
    }
  }

  if (Object.keys(errors).length > 0) return { errors };
  return { profile: { name, bio, skills, links } };
}

function pageShell(title, body) {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(title)}</title>
  <link rel="stylesheet" href="/style.css">
</head>
<body class="card-page">
  <main>
    ${body}
    <p class="back"><a href="/">Make your own card</a></p>
  </main>
</body>
</html>`;
}

function renderCardPage(profile) {
  const bio = profile.bio ? `<p class="card-bio">${escapeHtml(profile.bio)}</p>` : '';
  const chips = profile.skills.length
    ? `<ul class="chips">${profile.skills.map((skill) => `<li>${escapeHtml(skill)}</li>`).join('')}</ul>`
    : '';
  const links = LINK_FIELDS.filter((key) => profile.links[key]).length
    ? `<div class="card-links">${LINK_FIELDS.filter((key) => profile.links[key]).map((key) =>
      `<a class="card-link" href="${escapeHtml(profile.links[key])}" target="_blank" rel="noopener noreferrer">${escapeHtml(LINK_LABELS[key])}</a>`
    ).join('')}</div>`
    : '';
  const card = `<article class="card" style="--card-color: ${escapeHtml(profile.color)}">
    <div class="card-band"></div>
    <div class="avatar" aria-hidden="true">${escapeHtml(profile.initials)}</div>
    <h1 class="card-name">${escapeHtml(profile.name)}</h1>
    ${bio}
    ${chips}
    ${links}
  </article>`;
  return pageShell(`${profile.name}: profile card`, card);
}

app.get('/api/profiles', (req, res) => {
  const list = profiles.all()
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 12)
    .map((profile) => ({ ...profile, url: `/p/${profile.slug}` }));
  res.json(list);
});

app.post('/api/profiles', (req, res) => {
  const { errors, profile: cleanProfile } = readProfile(req.body);
  if (errors) return res.status(400).json({ error: 'Please fix the marked fields.', fields: errors });

  const profile = {
    ...cleanProfile,
    id: crypto.randomUUID(),
    slug: slugify(cleanProfile.name),
    initials: initialsOf(cleanProfile.name),
    color: colorFor(cleanProfile.name),
    createdAt: new Date().toISOString(),
  };
  profiles.save([profile, ...profiles.all()]);
  return res.status(201).json({ ...profile, url: `/p/${profile.slug}` });
});

app.get('/p/:slug', (req, res) => {
  const profile = profiles.all().find((item) => item.slug === req.params.slug);
  if (!profile) {
    return res.status(404).send(pageShell('Card not found', '<h1>Card not found</h1><p>There is no card at this address.</p>'));
  }
  return res.send(renderCardPage(profile));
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
  console.log(`Profile Cards is running at http://localhost:${PORT}`);
});
