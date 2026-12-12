// Team Pulse: update your status and listen for changes from the whole team.
const LABELS = { available: 'Available', busy: 'Busy', away: 'Away' };
const $ = (selector) => document.querySelector(selector);
const grid = $('#grid');
const meSelect = $('#me');
const note = $('#note');

let members = [];
const show = { status: 'all', team: 'all' };
let myId = localStorage.getItem('memberId') || '';

function say(text, isError = false) {
  $('#message').textContent = text;
  $('#message').classList.toggle('error', isError);
}

const relative = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });
function timeAgo(iso) {
  const minutes = Math.round((Date.now() - Date.parse(iso)) / 60000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return relative.format(-minutes, 'minute');
  if (minutes < 1440) return relative.format(-Math.round(minutes / 60), 'hour');
  return relative.format(-Math.round(minutes / 1440), 'day');
}

function initials(name) {
  return name.split(' ').map((part) => part[0]).slice(0, 2).join('').toUpperCase();
}

async function loadMembers() {
  try {
    const res = await fetch('/api/members');
    if (!res.ok) throw new Error(String(res.status));
    members = await res.json();
    render();
  } catch {
    say('Could not load the team. Is the server running?', true);
  }
}

async function loadSummary() {
  try {
    const res = await fetch('/api/summary');
    if (!res.ok) throw new Error(String(res.status));
    const summary = await res.json();
    for (const status of Object.keys(LABELS)) $(`#count-${status}`).textContent = summary[status];
    const teamSelect = $('#team');
    const chosen = teamSelect.value;
    teamSelect.replaceChildren(new Option('All teams', 'all'), ...summary.teams.map((team) =>
      new Option(`${team.team} (${team.available} of ${team.total} available)`, team.team)));
    teamSelect.value = chosen;
  } catch {
    for (const status of Object.keys(LABELS)) $(`#count-${status}`).textContent = '-';
  }
}

function render() {
  if (meSelect.options.length === 1) {
    meSelect.append(...members.map((member) => new Option(member.name, member.id)));
    meSelect.value = myId;
  }
  const mine = members.find((member) => member.id === myId);
  for (const button of document.querySelectorAll('.toggle')) {
    button.setAttribute('aria-pressed', String(Boolean(mine) && mine.status === button.dataset.status));
    button.disabled = !mine;
  }
  note.disabled = !mine;

  const visible = members.filter((member) =>
    (show.status === 'all' || member.status === show.status) && (show.team === 'all' || member.team === show.team));
  $('#empty').hidden = visible.length > 0;
  grid.replaceChildren(...visible.map((member) => {
    const li = document.createElement('li');
    li.className = `card ${member.status}${member.id === myId ? ' mine' : ''}`;
    const avatar = document.createElement('span');
    avatar.className = `avatar team-${member.team.toLowerCase()}`;
    avatar.setAttribute('aria-hidden', 'true');
    avatar.textContent = initials(member.name);
    const who = document.createElement('div');
    who.className = 'who';
    const name = document.createElement('h3');
    name.textContent = member.name;
    const role = document.createElement('p');
    role.className = 'role';
    role.textContent = member.role;
    who.append(name, role);
    const meta = document.createElement('div');
    meta.className = 'meta';
    const badge = document.createElement('span');
    badge.className = 'badge';
    badge.textContent = LABELS[member.status];
    const teamName = document.createElement('span');
    teamName.className = 'team-name';
    teamName.textContent = member.team;
    meta.append(badge, teamName);
    const memberNote = document.createElement('p');
    memberNote.className = 'note';
    memberNote.textContent = member.note;
    const when = document.createElement('p');
    when.className = 'when';
    when.textContent = `Updated ${timeAgo(member.updatedAt)}`;
    li.append(avatar, who, meta, memberNote, when);
    return li;
  }));
}

function upsert(member) {
  const index = members.findIndex((item) => item.id === member.id);
  if (index === -1) members.push(member); else members[index] = member;
  if (member.id === myId && document.activeElement !== note) {
    note.value = member.note;
    $('#note-count').textContent = `${note.value.length} / 80`;
  }
  render();
  loadSummary();
}

function setLive(state) {
  $('#live').dataset.state = state;
  $('#live-text').textContent = { live: 'Live', reconnecting: 'Reconnecting...', off: 'Not live yet' }[state];
}

async function updateMyStatus(status) {
  if (!myId) return;
  const toggles = [...document.querySelectorAll('.toggle')];
  toggles.forEach((button) => { button.disabled = true; });
  try {
    const res = await fetch(`/api/members/${encodeURIComponent(myId)}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status, note: note.value }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      say(data.error || `Could not update status (${res.status}).`, true);
      return;
    }
    upsert(data);
    say('Status updated.');
  } catch {
    say('Could not reach the server. Please try again.', true);
  } finally {
    toggles.forEach((button) => { button.disabled = !members.some((member) => member.id === myId); });
  }
}

function connectLive() {
  const source = new EventSource('/api/events');
  source.addEventListener('open', () => {
    setLive('live');
    loadMembers();
    loadSummary();
  });
  source.addEventListener('status', (event) => {
    try {
      upsert(JSON.parse(event.data));
    } catch {
      say('Received an unreadable live update.', true);
    }
  });
  source.addEventListener('error', () => setLive('reconnecting'));
}

meSelect.addEventListener('change', () => {
  myId = meSelect.value;
  localStorage.setItem('memberId', myId);
  const mine = members.find((member) => member.id === myId);
  note.value = mine ? mine.note : '';
  note.dispatchEvent(new Event('input'));
  say('');
  render();
});
for (const button of document.querySelectorAll('.toggle')) {
  button.addEventListener('click', () => updateMyStatus(button.dataset.status));
}
note.addEventListener('input', () => {
  $('#note-count').textContent = `${note.value.length} / 80`;
});
note.addEventListener('keydown', (event) => {
  const mine = members.find((member) => member.id === myId);
  if (event.key === 'Enter' && mine) updateMyStatus(mine.status);
});
for (const chip of document.querySelectorAll('.chip')) {
  chip.addEventListener('click', () => {
    show.status = chip.dataset.show;
    for (const item of document.querySelectorAll('.chip')) item.setAttribute('aria-pressed', String(item === chip));
    render();
  });
}
$('#team').addEventListener('change', (event) => {
  show.team = event.target.value;
  render();
});

setInterval(render, 30000);
loadMembers().then(() => {
  const mine = members.find((member) => member.id === myId);
  if (mine) note.value = mine.note;
  note.dispatchEvent(new Event('input'));
});
loadSummary();
connectLive();
