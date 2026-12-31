import * as generated from './models.mjs';

for (const panel of document.querySelectorAll('[data-system]')) {
  const name = panel.dataset.system;
  const params = generated['defaultParams$' + name]();
  const status = panel.querySelector('[role=status]');
  const fields = panel.querySelectorAll('[data-field]');
  const initial = generated['init$' + name](params);
  if (initial.status !== 'committed') throw new Error('Cannot initialize ' + name);
  let state = initial.next_state;

  function paint(message, refused) {
    for (const cell of fields) {
      const current = String(state[cell.dataset.field]);
      cell.classList.toggle('changed', cell.textContent !== current);
      cell.textContent = current;
    }
    status.textContent = message;
    status.classList.toggle('refused', refused);
  }

  for (const form of panel.querySelectorAll('form')) {
    form.addEventListener('submit', event => {
      event.preventDefault();
      const operation = form.dataset.operation;
      const inputs = {};
      for (const [key, raw] of new FormData(form)) {
        const digits = raw.replace(/^-?0*/, '');
        if (!/^-?[0-9]+$/.test(raw) || digits.length > 19) {
          paint('Enter a signed 64-bit integer for ' + key, true);
          return;
        }
        const value = BigInt((raw.startsWith('-') ? '-' : '') + (digits || '0'));
        if (BigInt.asIntN(64, value) !== value) {
          paint('Enter a signed 64-bit integer for ' + key, true);
          return;
        }
        inputs[key] = value;
      }
      const answer = generated.step(name, params, state, operation, inputs);
      if (answer.status === 'committed') {
        state = answer.next_state;
        paint('Accepted · ' + operation, false);
      } else if (answer.status === 'refused') {
        paint('Refused · ' + answer.code, true);
      } else {
        paint('Error · ' + (answer.code || answer.status), true);
      }
    });
  }
  panel.querySelector('.restart').addEventListener('click', () => {
    state = initial.next_state;
    for (const form of panel.querySelectorAll('form')) form.reset();
    paint('Ready', false);
  });
  panel.querySelector('.model-actions').hidden = false;
}
