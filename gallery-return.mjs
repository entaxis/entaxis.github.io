// Standalone showcases link to their bundle's index. In the website edition
// the index can recover the scene from the referring page without changing
// any signed bundle files. Only the optional filter needs tab storage.
const key = 'entaxis.gallery.selection';
const referrer = document.referrer && new URL(document.referrer);
const previous = referrer?.origin === location.origin ? referrer : null;
const gallery = document.querySelector('.scene-gallery');
const redirect = document.querySelector('[data-gallery-return]');

if (gallery) {
  function remember(event) {
    const link = event.target.closest('a[data-scene], #open-scene');
    if (!link || event.defaultPrevented) return;
    try {
      sessionStorage.setItem(key, JSON.stringify({
        path: link.pathname, query: new URLSearchParams(location.search).get('q'),
      }));
    } catch { /* The selected scene still has its own URL. */ }
  }
  gallery.addEventListener('click', remember);
  gallery.addEventListener('auxclick', remember);
} else if (redirect) {
  const target = new URL(redirect.href);
  const scene = previous?.pathname.match(/\/showcases\/([a-z0-9-]+)\/(?:index\.html)?$/)?.[1];
  if (scene) {
    target.searchParams.set('scene', scene);
    try {
      const selection = JSON.parse(sessionStorage.getItem(key));
      sessionStorage.removeItem(key);
      if (selection?.path === previous.pathname && selection.query) target.searchParams.set('q', selection.query);
    } catch { /* Storage is optional. */ }
  }
  location.replace(target);
} else if (previous?.pathname === new URL('examples.html', location.href).pathname) {
  // The recorded scene is a direct child of the gallery, so its referrer
  // already carries both the filter and the scene ID.
  const link = document.querySelector('main a.back[href^="examples.html"]');
  if (link) link.href = previous.href;
  else {
    const back = document.createElement('a');
    back.href = previous.href;
    back.textContent = '← All scenes';
    back.className = 'back';
    document.querySelector('main').prepend(back);
  }
}
