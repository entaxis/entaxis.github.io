const input = document.getElementById('filter');
const kind = input.dataset.kind;
const search = document.getElementById('command-search');
const clear = search.querySelector('button');
const map = document.getElementById('catalog-3d');
const shortcuts = document.querySelector('.jump-list');
const narrow = matchMedia('(max-width: 44.99rem)');
function arrange() { shortcuts.open = !narrow.matches; }
narrow.addEventListener('change', arrange);
arrange();
const entries = new Map([...document.querySelectorAll('[data-entry]')].map(row =>
  [row, (row.textContent + ' ' + row.dataset.entry).toLowerCase()]));
const folders = new Map([...document.querySelectorAll('[data-folder]')].map(group =>
  [group, group.querySelector('[data-total]')]));
let autoOpened, autoFile;

function filter() {
  if (map) map.href = 'world.html' + (input.value.trim() ? '?q=' + encodeURIComponent(input.value.trim()) : '');
  clear.hidden = !input.value;
  const terms = input.value.toLowerCase().trim().split(/\s+/);
  const number = terms.find(term => /^rfc:\d+$/.test(term));
  let count = 0;
  for (const [row, text] of entries) {
    const hidden = (number && row.dataset.entry !== number) || !terms.every(term => text.includes(term));
    if (row.hidden !== hidden) row.hidden = hidden;
    if (!hidden) count++;
  }

  const file = kind === 'file' && count === 1
    ? document.querySelector('[data-entry]:not([hidden]) > .file-card') : null;
  if (autoFile && autoFile !== file) {
    autoFile.open = false;
    autoFile = null;
  }
  if (file && !file.open) {
    file.open = true;
    autoFile = file;
  }
  const matching = [];
  for (const [group, subtotal] of folders) {
    const found = group.querySelectorAll('[data-entry]:not([hidden])').length;
    group.hidden = !!terms[0] && found === 0;
    if (subtotal) {
      subtotal.textContent = found && found < Number(subtotal.dataset.total) ? found + ' of ' : '';
      if (terms[0] && found) matching.push(group);
    }
  }
  // Keep the visitor's own choices when a different filter is applied.
  const only = matching.length === 1 ? matching[0] : null;
  if (autoOpened && autoOpened !== only) {
    autoOpened.open = false;
    autoOpened = null;
  }
  if (only && !only.open) {
    only.open = true;
    autoOpened = only;
  }
  document.getElementById('matches').textContent = count
    ? count + ' ' + kind + (count === 1 ? '' : 's')
    : 'No matches. Try another search.';
}

function reveal(hash) {
  const target = document.getElementById(hash.slice(1));
  if (target?.hidden && (entries.has(target) || folders.has(target))) {
    input.value = '';
    update(true);
    target.scrollIntoView();
  }
  if (target?.matches('details[data-folder]')) target.open = true;
}

// A copied URL restores the same search. Typing starts a new search even
// when the page was opened at a section that would now be hidden.
function update(keepHash = false) {
  const url = new URL(location.href);
  if (!keepHash) url.hash = '';
  if (input.value.trim()) url.searchParams.set('q', input.value.trim());
  else url.searchParams.delete('q');
  if (url.href !== location.href) history.replaceState(history.state, '', url);
  filter();
}
function reset() {
  input.value = '';
  update();
  input.focus();
}
function restore() {
  input.value = new URLSearchParams(location.search).get('q') ?? '';
  filter();
  reveal(location.hash);
}
document.addEventListener('keydown', event => {
  if (event.defaultPrevented || event.isComposing || event.altKey || event.ctrlKey || event.metaKey) return;
  if (event.key === 'Escape' && event.target === input && input.value) {
    event.preventDefault();
    reset();
  }
  if (event.key === '/' && !event.target.matches('input, textarea, select, [contenteditable]')) {
    event.preventDefault();
    input.focus();
    input.select();
  }
});
input.addEventListener('input', () => update());
clear.addEventListener('click', reset);
window.addEventListener('popstate', restore);
window.addEventListener('hashchange', () => reveal(location.hash));
document.querySelector('.command-index').addEventListener('click', event => {
  const link = event.target.closest('a[href^="#"]');
  if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  if (link.closest('nav') || link.hash === '#rfc3261') {
    if (narrow.matches) shortcuts.open = false;
    if (input.value) {
      // Preserve the filtered entry for Back without reloading the index.
      event.preventDefault();
      const url = new URL(link.href);
      url.searchParams.delete('q');
      history.pushState(null, '', url);
      restore();
      const target = document.getElementById(link.hash.slice(1));
      if (target) {
        target.tabIndex = -1;
        target.focus({ preventScroll: true });
        target.scrollIntoView();
      }
      return;
    }
  }
  reveal(link.hash);
});
search.hidden = false;
restore();
