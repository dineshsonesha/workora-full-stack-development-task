// Quick Notes in the browser: talks to the API with fetch() and redraws the list without reloading.

const MAX = 500;
const form = document.querySelector('#note-form');
const input = document.querySelector('#note-text');
const saveButton = document.querySelector('#save');
const list = document.querySelector('#notes');
const empty = document.querySelector('#empty');
const count = document.querySelector('#count');
const chars = document.querySelector('#chars');
const formError = document.querySelector('#form-error');

// Ask the server for every note, then draw them. This one is finished: use it as your example.
async function loadNotes() {
  try {
    const res = await fetch('/api/notes');
    if (!res.ok) throw new Error(`The server answered ${res.status}`);
    render(await res.json());
  } catch (err) {
    count.textContent = 'Could not load your notes. Is the server running?';
  }
}

// textContent (never innerHTML) shows what people typed as plain text, so a note such as
// <img src=x onerror=alert(1)> is just words on the page and cannot run code.
function render(notes) {
  list.replaceChildren(...notes.map(noteItem));
  empty.hidden = notes.length > 0;
  count.textContent = notes.length === 1 ? '1 note' : `${notes.length} notes`;
}

function noteItem(note) {
  const item = document.createElement('li');
  item.className = 'note';
  item.dataset.id = note.id;

  const text = document.createElement('p');
  text.textContent = note.text;

  const meta = document.createElement('div');
  meta.className = 'note-meta';
  const time = document.createElement('time');
  time.dateTime = note.createdAt;
  time.textContent = new Date(note.createdAt).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });
  const del = document.createElement('button');
  del.type = 'button';
  del.className = 'delete';
  del.textContent = 'Delete';
  del.setAttribute('aria-label', 'Delete this note');

  meta.append(time, del);
  item.append(text, meta);
  return item;
}

function showError(message) {
  formError.textContent = message;
  formError.hidden = !message;
}

input.addEventListener('input', () => {
  chars.textContent = `${input.value.length} / ${MAX}`;
});

input.addEventListener('keydown', (event) => {
  if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) form.requestSubmit();
});

form.addEventListener('submit', async (event) => {
  event.preventDefault();                        // stop the browser reloading the page
  saveButton.disabled = true;
  showError('');
  try {
    const res = await fetch('/api/notes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: input.value }),
    });
    if (!res.ok) {
      const answer = await res.json().catch(() => ({}));
      throw new Error(answer.error || 'Your note could not be saved. Please try again.');
    }
    input.value = '';
    chars.textContent = `0 / ${MAX}`;
    await loadNotes();
  } catch (err) {
    showError(err.message || 'Could not reach the server. Check your connection and try again.');
  } finally {
    saveButton.disabled = false;
  }
});

// One listener on the whole list handles every Delete button, even ones added later.
list.addEventListener('click', async (event) => {
  const button = event.target.closest('button.delete');
  if (!button) return;
  const item = button.closest('.note');
  button.disabled = true;
  showError('');
  try {
    const res = await fetch(`/api/notes/${encodeURIComponent(item.dataset.id)}`, { method: 'DELETE' });
    if (!res.ok && res.status !== 404) {
      const answer = await res.json().catch(() => ({}));
      throw new Error(answer.error || 'This note could not be deleted. Please try again.');
    }
    await loadNotes();
  } catch (err) {
    showError(err.message || 'Could not reach the server. Check your connection and try again.');
    button.disabled = false;
  }
});

loadNotes();
