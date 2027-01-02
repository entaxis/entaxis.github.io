import { previewScene } from './example-index.js';

// Keep only one running world. Unload the frame when the strip leaves
// view or the tab is hidden, leaving the same poster and link in place.
const cards = [...document.querySelectorAll('.feature-scene')];
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const visible = new Set();
const params = new URLSearchParams(location.search);
let enabled = !reduced.matches && !params.has('static') && !params.has('claim');
let active;

function controls() {
  for (const card of cards) {
    const button = card.querySelector('button');
    const title = card.querySelector('h3 a').firstChild.textContent.trim();
    const label = (card === active ? 'Pause' : 'Play') + ' preview of ' + title;
    button.setAttribute('aria-label', label);
    button.title = label;
    button.hidden = false;
    card.toggleAttribute('data-playing', card === active);
  }
}

function show(card) {
  const next = enabled && !document.hidden && visible.has(card) ? card : undefined;
  if (next === active) return;
  active?.querySelector('iframe')?.remove();
  active = next;
  controls();
  if (!next) return;
  const screen = next.querySelector('.feature-media');
  previewScene(screen, screen.dataset.preview, next.querySelector('h3 a').firstChild.textContent.trim(), () => {
    enabled = false;
    show();
  }, { compact: true });
}

function sync() {
  show(visible.has(active) ? active : visible.values().next().value);
}
const observer = new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (entry.intersectionRatio >= .4) visible.add(entry.target);
    else visible.delete(entry.target);
  }
  sync();
}, { threshold: .4 });

for (const card of cards) {
  observer.observe(card);
  // Moving directly onto the play button must not first turn it into Pause.
  card.querySelector('a').addEventListener('pointerenter', event => {
    if (event.pointerType === 'mouse' && enabled && visible.has(card)) show(card);
  });
  card.querySelector('a').addEventListener('focus', () => {
    if (enabled && visible.has(card)) show(card);
  });
  card.querySelector('button').addEventListener('click', () => {
    enabled = card !== active;
    // The button can be visible before the card meets the autoplay threshold.
    // Bring a requested preview into view even on a short or narrow screen.
    if (enabled && !visible.has(card)) {
      card.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' });
      visible.add(card);
    }
    show(card);
  });
}
controls();
document.addEventListener('visibilitychange', sync);
reduced.addEventListener('change', () => {
  enabled = !reduced.matches;
  sync();
});
