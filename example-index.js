// The rendered links are the index, including any locally built scenes.
export function matches(card, query) {
  const { kind, detail, preview, scene } = card.dataset;
  const aliases = {
    'living-techno': 'studio music',
    'catalog-transformer': 'machine learning neural attention classifier trigrams',
    'catalog-planner': 'solver planning synthesis packet opus roles reachability missing ambiguous',
  };
  const terms = [card.textContent, scene, kind, detail, preview && 'animation',
    aliases[scene] ?? '3D'].join(' ').toLowerCase();
  return query.toLowerCase().trim().split(/\s+/).every(word => terms.includes(word));
}

export function previewScene(screen, src, title, failed, { compact = false } = {}) {
  screen.querySelector('iframe')?.remove();
  if (!src) return;
  const frame = document.createElement('iframe');
  frame.title = title + ' preview';
  frame.tabIndex = -1;
  // Small cards do not need the full landscape's shadows and grass density.
  frame.src = src + '?background&motion=1' + (compact ? '&quality=low' : '');
  // A loaded document can still be waiting for its worker or lack WebGL.
  // Leave the poster visible until the renderer has produced a frame.
  const deadline = performance.now() + 20000;
  function reveal() {
    if (!frame.isConnected) return;
    const view = frame.contentWindow;
    const ready = view.document.documentElement?.dataset.ready === '1' || view.__techno?.stats.draws > 0 ||
      Array.from(view.document.querySelectorAll('canvas')).some(canvas => view.EntaxisSurface?.frames(canvas) > 0);
    if (ready) frame.classList.add('rendered');
    else if (view.document.documentElement?.dataset.status === 'error' ||
      performance.now() >= deadline || view.document.querySelector('.no-webgl, .hero-fallback, .no-canvas')) {
      frame.remove();
      failed();
    } else requestAnimationFrame(reveal);
  }
  screen.append(frame);
  requestAnimationFrame(reveal);
}
