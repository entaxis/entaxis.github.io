import { makeSearch } from './search-match.mjs';

// Find targets by ID without treating a URL fragment as a CSS selector.
function reveal() {
  const id = location.hash.slice(1);
  if (!/^(flag|fn|system|package)-/.test(id)) return;
  const target = document.getElementById(id);
  const card = target?.closest('details.file-card, details.cli-help');
  if (!card) return;
  card.open = true;
  target.scrollIntoView({ block: 'center' });
}
window.addEventListener('hashchange', reveal);
reveal();

function element(tag, attrs = {}, text = '') {
  const node = document.createElement(tag);
  for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, value);
  node.textContent = text;
  return node;
}

const trigger = document.querySelector('[data-site-search]');
const dialog = element('dialog', { id: 'site-search', 'aria-label': 'Search site' });
const box = element('div', { class: 'search-panel' });
const field = element('div', { class: 'search-field' });
const results = element('div', { id: 'site-search-results', role: 'listbox', 'aria-label': 'Results' });
const status = element('div', { role: 'status', 'aria-atomic': 'true' });
const close = element('button', { type: 'button', 'aria-label': 'Close search' }, 'Close');
const input = element('input', {
  id: 'site-search-input', type: 'search', role: 'combobox', 'aria-label': 'Search site',
  'aria-controls': results.id, 'aria-expanded': 'true', 'aria-autocomplete': 'list',
  autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', maxlength: 120,
  placeholder: 'Search docs, scenes, CLI and SDK', autofocus: '',
});
const hint = element('div', { class: 'search-hint', 'aria-hidden': 'true' });
hint.append(element('span', {}, '↑ ↓  Move'), element('span', {}, 'Enter  Open'), element('span', {}, 'Esc  Close'));
field.append(trigger.querySelector('svg').cloneNode(true), input, close);
box.append(field, status, results, hint);
dialog.append(box);
document.body.append(dialog);

let selected = -1;
let search, loading;
const limit = 16;

function select(index) {
  const options = results.children;
  options[selected]?.setAttribute('aria-selected', 'false');
  selected = index;
  const item = options[index];
  if (!item) {
    input.removeAttribute('aria-activedescendant');
    return;
  }
  item.setAttribute('aria-selected', 'true');
  input.setAttribute('aria-activedescendant', item.id);
  item.scrollIntoView({ block: 'nearest' });
}

function update() {
  if (!search) return;
  const hits = search(input.value);
  const options = hits.slice(0, limit).map(({ title, href, kind, detail }, index) => {
    const item = element('a', {
      id: 'site-hit-' + index, href, role: 'option', 'aria-selected': 'false', tabindex: '-1',
    });
    const copy = element('span');
    copy.append(element('strong', {}, title), element('small', {}, detail));
    item.append(copy, element('span', { class: 'search-kind' }, kind));
    item.addEventListener('pointermove', () => { if (index !== selected) select(index); });
    return item;
  });
  status.textContent = !input.value.trim() ? 'Quick links' :
    !hits.length ? 'No results. Try a command, function or page title.' :
    (hits.length > limit ? 'Top ' + limit + ' of ' : '') + hits.length + (hits.length === 1 ? ' result' : ' results');
  results.replaceChildren(...options);
  results.scrollTop = 0;
  select(hits.length ? 0 : -1);
}

async function open() {
  if (!dialog.open) dialog.showModal();
  input.focus();
  input.select();
  if (search) return;
  status.textContent = 'Loading search…';
  try {
    loading ??= fetch('search-index.json').then(response => {
      if (!response.ok) throw Error(response.statusText);
      return response.json();
    }).then(makeSearch);
    search = await loading;
    update();
  } catch {
    loading = undefined;
    status.textContent = 'Search could not load. Close and reopen to retry.';
  }
}

input.addEventListener('input', update);
input.addEventListener('keydown', event => {
  if (event.isComposing || !results.children.length) return;
  if (event.key === 'Enter') {
    event.preventDefault();
    results.children[selected]?.click();
  }
  if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
    event.preventDefault();
    const length = results.children.length;
    select((selected + (event.key === 'ArrowDown' ? 1 : -1) + length) % length);
  }
});
dialog.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !event.isComposing) {
    event.preventDefault();
    dialog.close();
  }
});
dialog.addEventListener('click', event => {
  if (event.target === dialog) dialog.close();
});
results.addEventListener('click', event => {
  const item = event.target.closest('a');
  if (!item || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  dialog.close();
  if (location.href === item.href) reveal();
});
close.addEventListener('click', () => dialog.close());
trigger.addEventListener('click', open);
document.addEventListener('keydown', event => {
  if ((!event.metaKey && !event.ctrlKey) || event.altKey || event.shiftKey ||
      event.isComposing || event.key.toLowerCase() !== 'k') return;
  event.preventDefault();
  open();
});
const key = trigger.querySelector('kbd');
if (/Mac|iPhone|iPad/.test(navigator.platform)) key.textContent = '⌘ K';
trigger.title = 'Search site (' + key.textContent + ')';
trigger.setAttribute('aria-label', 'Search ' + key.textContent);
trigger.setAttribute('aria-controls', dialog.id);
trigger.hidden = false;
