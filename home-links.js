const bookmark = location.hash.slice(1);
if (bookmark && !document.getElementById(bookmark)) {
  const reports = ['goal', 'matrix', 'target', 'limits', 'limits-open'];
  const manuals = ['product-entaxis-ui', 'ui-open', 'also', 'spec-open', 'studio-open', 'slot-open', 'worktree-open', 'syntax'];
  if (reports.includes(bookmark)) location.replace('archive.html#reports');
  else if (manuals.includes(bookmark)) location.replace('archive.html#manuals');
  else location.replace('field-guide.html' + location.hash);
}

const figure = document.querySelector('.quorum');
const source = figure.querySelector('.spec-code');
const steps = figure.querySelector('.kit-tabs');
// A short signal burst accompanies each selected step.
figure.addEventListener('change', () => figure.setAttribute('data-tracing', ''));
const wide = matchMedia('(min-width: 48rem)');

// Keep the DOM, Tab order and visible order together across rotations.
function arrange() {
  if (wide.matches === (source.nextElementSibling === steps)) return;
  const focused = document.activeElement === source;
  if (wide.matches) steps.before(source);
  else steps.after(source);
  if (focused) source.focus({ preventScroll: true });
}
wide.addEventListener('change', arrange);
arrange();

// A failed or blocked module download leaves the static radio trace intact.
async function enableSplit() {
  const [{ quorumTrace }, models] = await Promise.all([import('./quorum.mjs'), import('./models.mjs')]);
  const control = figure.querySelector('.split-control');
  const select = control.querySelector('select');
  const scenes = steps.querySelectorAll('.scene');

  function update() {
    const frames = quorumTrace(models, BigInt(select.value));
    scenes.forEach((scene, i) => {
      const { healthy, nodes, term, majority, roles, description } = frames[i];
      scene.querySelectorAll('svg > path').forEach((link, j) =>
        link.setAttribute('class', j + 1 < healthy ? 'linked' : 'cut'));
      scene.querySelectorAll('g').forEach((peer, j) => peer.setAttribute('class', roles[j]));
      const [online, epoch] = scene.querySelectorAll('.reading strong');
      online.textContent = healthy + '/' + nodes;
      epoch.textContent = term;
      scene.querySelector('.status').classList.toggle('refused', !majority);
      scene.querySelector('.status b').textContent = description;
      scene.querySelector('.quorum-value').textContent = 'hasQuorum → ' + majority;
      scene.previousElementSibling.querySelector('.sr').textContent =
        ' · ' + description + ', ' + healthy + ' online, term ' + term;
    });
  }

  update();
  select.addEventListener('change', () => {
    update();
    const election = steps.querySelector('#step-2');
    election.checked = true;
    figure.querySelector('[role=status]').textContent = election.labels[0].textContent;
  });
  figure.querySelector('[data-recorded]').hidden = true;
  control.hidden = false;
}
enableSplit().catch(error => console.warn('Using the saved quorum trace.', error));
