// The contrast example reads the same design tokens used by the current page.
const themeExample = document.querySelector('.demo[data-demo="theme"]');
if (themeExample) {
  function showPalette() {
    const declarations = getComputedStyle(document.documentElement);
    const list = document.createElement('ul');
    list.className = 'swatches';
    for (const token of ['ink', 'bg', 'card', 'teal', 'teal-text', 'muted', 'line', 'bad']) {
      const row = document.createElement('li');
      const color = document.createElement('i');
      color.style.background = 'var(--' + token + ')';
      row.append(color, token + ' ' + declarations.getPropertyValue('--' + token).trim());
      list.append(row);
    }
    themeExample.querySelector('.out').replaceChildren(list);
  }
  showPalette();
  document.addEventListener('entaxis-theme', showPalette);
  themeExample.querySelector('[data-run]').addEventListener('click', () =>
    document.querySelector('[data-theme-toggle]').click());
}
