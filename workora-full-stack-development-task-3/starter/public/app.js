// Brew Board in the browser: instant votes, fresh counts and a ranked Top 5.
const grid = document.querySelector('#grid');
const board = document.querySelector('#board');
const statusLine = document.querySelector('#status');
const boardNote = document.querySelector('#board-note');
const REFRESH_MS = 10000;

let voterId = localStorage.getItem('voterId');
if (!voterId) {
  voterId = crypto.randomUUID();
  localStorage.setItem('voterId', voterId);
}

let coffees = [];

function showStatus(text) {
  statusLine.textContent = text;
}

async function loadCoffees() {
  try {
    const res = await fetch('/api/coffees', { headers: { 'X-Voter-Id': voterId } });
    if (!res.ok) throw new Error(`The server answered ${res.status}`);
    coffees = await res.json();
    renderGrid();
    showStatus(`Updated ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}`);
  } catch {
    showStatus('Could not load the coffees. Retrying soon...');
  }
}

function renderGrid() {
  grid.replaceChildren(...coffees.map((coffee) => {
    const item = document.createElement('li');
    item.className = `coffee roast-${coffee.roast.toLowerCase()}`;

    const roast = document.createElement('span');
    roast.className = 'roast';
    roast.textContent = `${coffee.roast} roast`;
    const name = document.createElement('h3');
    name.textContent = coffee.name;
    const origin = document.createElement('p');
    origin.className = 'origin';
    origin.textContent = coffee.origin;
    const notes = document.createElement('p');
    notes.className = 'notes';
    notes.textContent = coffee.notes;

    const foot = document.createElement('div');
    foot.className = 'coffee-foot';
    const price = document.createElement('span');
    price.className = 'price';
    price.textContent = `\u20b9${coffee.priceInr} / 250 g`;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'vote';
    button.dataset.id = coffee.id;
    button.disabled = coffee.myVote;
    button.setAttribute('aria-pressed', String(coffee.myVote));
    button.setAttribute('aria-label', coffee.myVote ? `You voted for ${coffee.name}` : `Vote for ${coffee.name}`);
    const arrow = document.createElement('span');
    arrow.className = 'arrow';
    arrow.setAttribute('aria-hidden', 'true');
    const count = document.createElement('span');
    count.className = 'count';
    count.textContent = coffee.votes;
    button.append(arrow, count);
    foot.append(price, button);

    item.append(roast, name, origin, notes, foot);
    return item;
  }));
}

async function loadLeaderboard() {
  try {
    const res = await fetch('/api/leaderboard');
    if (!res.ok) throw new Error(`The server answered ${res.status}`);
    const rows = await res.json();
    board.replaceChildren(...rows.map((row) => {
      const item = document.createElement('li');
      const rank = document.createElement('span');
      rank.className = 'rank';
      rank.textContent = row.rank;
      const name = document.createElement('span');
      name.className = 'board-name';
      name.textContent = row.name;
      const count = document.createElement('span');
      count.className = 'board-votes';
      count.textContent = `${row.votes} ${row.votes === 1 ? 'vote' : 'votes'}`;
      item.append(rank, name, count);
      return item;
    }));
    boardNote.textContent = 'Rankings update after every vote.';
  } catch {
    boardNote.textContent = 'Could not load the leaderboard. The previous rankings are still shown.';
  }
}

grid.addEventListener('click', async (event) => {
  const button = event.target.closest('button.vote');
  if (!button || button.disabled) return;
  const coffee = coffees.find((item) => item.id === Number(button.dataset.id));
  if (!coffee) return;

  // Optimistically update the card and leaderboard before waiting for the network.
  coffee.votes += 1;
  coffee.myVote = true;
  renderGrid();
  loadLeaderboard();

  try {
    const res = await fetch(`/api/coffees/${coffee.id}/vote`, {
      method: 'POST',
      headers: { 'X-Voter-Id': voterId },
    });
    const data = await res.json().catch(() => ({}));
    if (res.status === 409) {
      await loadCoffees();
      await loadLeaderboard();
      showStatus(data.error || 'You already voted for this coffee.');
      return;
    }
    if (!res.ok) throw new Error(data.error || `The server answered ${res.status}`);

    const current = coffees.find((item) => item.id === coffee.id);
    if (current) current.votes = data.votes;
    renderGrid();
    await loadLeaderboard();
    showStatus('Your vote was counted.');
  } catch (error) {
    const current = coffees.find((item) => item.id === coffee.id);
    if (current) {
      current.votes = Math.max(0, current.votes - 1);
      current.myVote = false;
    }
    renderGrid();
    await loadLeaderboard();
    showStatus(error.message || 'Your vote was not saved. Please try again.');
  }
});

setInterval(() => {
  if (!document.hidden) {
    loadCoffees();
    loadLeaderboard();
  }
}, REFRESH_MS);
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) {
    loadCoffees();
    loadLeaderboard();
  }
});

loadCoffees();
loadLeaderboard();