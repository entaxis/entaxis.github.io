import { matches, previewScene } from './example-index.js';

const cards = [...document.querySelectorAll('[data-scene]')];
const stage = document.querySelector('.scene-stage');
const screen = stage.querySelector('.scene-screen');
const link = stage.querySelector('#open-scene');
const actions = stage.querySelector('.scene-actions');
const dialog = document.querySelector('#scene-dialog');
const controls = stage.querySelector('.scene-controls');
const motion = controls.querySelector('#motion');
const search = document.querySelector('.scene-tools input');
const empty = document.querySelector('#no-scenes');
const params = new URLSearchParams(location.search);
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let animate = !reduced.matches;
let active;
let visible;

function showMotion(playing) {
  motion.setAttribute('aria-label', playing ? 'Stop preview' : 'Play preview');
  motion.querySelector('path').setAttribute('d', playing ? 'M8 5v14m8-14v14' : 'M6 4v16l13-8Z');
}

function play() {
  motion.hidden = !active.dataset.preview;
  showMotion(animate);
  previewScene(screen, animate && active.dataset.preview, active.querySelector('span').textContent,
    () => showMotion(false));
}

function select(card) {
  const url = new URL(location.href);
  if (search.value) url.searchParams.set('q', search.value);
  else url.searchParams.delete('q');
  if (card && card !== cards[0]) url.searchParams.set('scene', card.dataset.scene);
  else url.searchParams.delete('scene');
  if (url.href !== location.href) history.replaceState(null, '', url);
  if (active && active === card) return;
  document.querySelector('[data-scene][aria-current]')?.removeAttribute('aria-current');
  active = card;
  if (!card) {
    screen.querySelector('iframe')?.remove();
    return;
  }
  card.setAttribute('aria-current', 'true');
  stage.querySelector('#scene-title').textContent = card.querySelector('span').textContent;
  stage.querySelector('.scene-kind').textContent = card.dataset.kind;
  stage.querySelector('.scene-detail').textContent = card.dataset.detail;
  link.setAttribute('href', card.getAttribute('href'));
  link.title = card.dataset.action;
  screen.querySelector('img').src = card.querySelector('img').src;
  play();
}

function filter(preferred) {
  visible = cards.filter(card => {
    card.hidden = !matches(card, search.value);
    return !card.hidden;
  });
  stage.hidden = !visible.length;
  empty.hidden = !!visible.length;
  for (const button of controls.querySelectorAll('#previous, #next')) button.hidden = visible.length < 2;
  select(visible.includes(preferred) ? preferred : visible[0]);
}

// On a short screen the last row can be a full viewport below Play.
// Keep focus with the visible controls when moving back to the stage.
function revealActions() {
  const { top, bottom } = actions.getBoundingClientRect();
  if (top >= 8 && bottom <= innerHeight - 8) return;
  link.focus({ preventScroll: true });
  stage.scrollIntoView({ block: stage.offsetHeight > innerHeight ? 'end' : 'center' });
}

function move(step, from) {
  select(visible[(visible.indexOf(from ?? active) + step + visible.length) % visible.length]);
  if (from) active.focus();
  revealActions();
}

for (const card of cards) {
  card.addEventListener('click', event => {
    if (card === active || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button) return;
    event.preventDefault();
    select(card);
    revealActions();
  });
}

for (const item of [...cards, actions]) {
  item.addEventListener('keydown', event => {
    if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    move(event.key === 'ArrowLeft' ? -1 : 1, item === actions ? undefined : item);
  });
}

for (const view of ['inspect', 'build']) {
  const button = actions.querySelector('#' + view + '-scene');
  button.hidden = false;
  button.addEventListener('click', () => {
    dialog.dataset.view = view;
    dialog.querySelector('#scene-task').textContent = button.textContent + ' · ' + active.dataset.kind;
    dialog.querySelector('#scene-heading').textContent = active.querySelector('span').textContent;
    for (const guide of dialog.querySelector('.scene-notes').children) {
      guide.hidden = guide.id !== 'guide-' + active.dataset.scene;
    }
    dialog.showModal();
    dialog.querySelector('.scene-notes').scrollTop = 0;
  });
}
dialog.querySelector('#close-scene').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', async event => {
  const button = event.target.closest('.copy-commands');
  if (!button) return;
  const code = button.previousElementSibling.querySelector('code');
  try {
    await navigator.clipboard.writeText(code.textContent);
    button.textContent = 'Copied';
  } catch {
    window.getSelection().selectAllChildren(code);
    button.textContent = 'Commands selected';
  }
});
dialog.addEventListener('close', () => {
  for (const button of dialog.querySelectorAll('.copy-commands')) button.textContent = 'Copy commands';
});

controls.querySelector('#previous').addEventListener('click', () => move(-1));
controls.querySelector('#next').addEventListener('click', () => move(1));
motion.addEventListener('click', () => {
  animate = !screen.querySelector('iframe');
  play();
});
reduced.addEventListener('change', () => { animate = !reduced.matches; if (active) play(); });
search.addEventListener('input', () => filter(active));
empty.querySelector('button').addEventListener('click', () => {
  search.value = '';
  filter();
  search.focus();
});
search.closest('label').hidden = controls.hidden = false;
search.value = params.get('q') ?? '';
filter(cards.find(card => card.dataset.scene === params.get('scene')));
