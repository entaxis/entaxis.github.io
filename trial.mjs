const panel = document.querySelector('[data-study]');
const form = panel.querySelector('form');
const status = panel.querySelector('[role=status]');
const fields = [...status.querySelectorAll('[data-value]')];
const message = status.querySelector('p');
const progress = form.querySelector('.trial-progress');
const fmt = new Intl.NumberFormat('en');
const thousandths = new Set(['temperature', 'energy', 'cold']);
let worker, active, queued, selection, generation = 0;

// The worker runs a synchronous search. Keep only the newest settings
// received during that search and never display a superseded result.
function submit() {
  if (active || !queued) return;
  active = queued;
  queued = null;
  try { worker.postMessage(active); }
  catch { failed(); }
}

function failed() {
  active = queued = selection = null;
  progress.textContent = '';
  status.removeAttribute('aria-busy');
  for (const cell of fields) cell.textContent = '—';
  message.textContent = 'The model could not run. You can still download the source.';
  worker?.terminate();
  worker = null;
}

function run() {
  if (!panel.open) return;
  try {
    // Opening the same panel again should retain its answer or pending run.
    const values = new FormData(form);
    const settings = new URLSearchParams(values).toString();
    if (selection === settings) return;
    selection = settings;
    if (!worker) {
      worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
      worker.onerror = failed;
      worker.onmessage = ({ data }) => {
        if (data.id !== active?.id) return;
        active = null;
        if (queued) return submit();
        if (data.error || fields.some(cell => typeof data.metrics?.[cell.dataset.value] !== 'bigint')) return failed();
        for (const cell of fields) {
          const key = cell.dataset.value, n = data.metrics[key];
          cell.textContent = fmt.format(thousandths.has(key) ? Number(n) / 1000 : n);
        }
        progress.textContent = '';
        status.removeAttribute('aria-busy');
      };
    }
    const input = Object.fromEntries([...values].map(([key, n]) =>
      [key, key === 'defer_jobs' ? n === '1' : BigInt(n)]));
    status.setAttribute('aria-busy', 'true');
    for (const cell of fields) cell.textContent = '…';
    message.textContent = '';
    progress.textContent = 'Calculating…';
    queued = { id: ++generation, name: panel.dataset.study, input };
    submit();
  } catch { failed(); }
}
form.hidden = false;
form.addEventListener('change', run);
// The native reset event precedes the controls' default action. Read the
// restored values after the browser has finished processing the click.
form.addEventListener('reset', () => requestAnimationFrame(run));
panel.addEventListener('toggle', run);
if (panel.open) run();
else if (location.hash === '#try') panel.open = true;
window.addEventListener('hashchange', () => { if (location.hash === '#try') panel.open = true; });
// A second click on the same fragment does not fire hashchange.
for (const link of document.querySelectorAll('a[href="#try"]')) {
  link.addEventListener('click', event => {
    if (!event.defaultPrevented && !event.ctrlKey && !event.metaKey && !event.altKey && !event.shiftKey) {
      panel.open = true;
    }
  });
}
