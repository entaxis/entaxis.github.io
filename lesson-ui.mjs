import * as models from './models.mjs';
import { lesson } from './lesson.mjs';

for (const panel of document.querySelectorAll('[data-lesson]')) {
  const run = lesson(models, panel.dataset.lesson);
  const form = panel.querySelector('form');
  const select = form.querySelector('select');
  const status = panel.querySelector('[role=status]');

  const buttons = form.querySelectorAll('button');
  buttons[0].classList.add('current');
  form.addEventListener('submit', event => {
    event.preventDefault();
    const action = (event.submitter ?? form.querySelector('button')).value;
    if (action === 'reset') form.reset();
    const result = run(action, Number(select.value));
    for (const button of buttons) button.classList.toggle('current', button.value === result.operation);
    for (const field of panel.querySelectorAll('[data-field]')) {
      field.textContent = result.fields[field.dataset.field];
    }
    for (const excerpt of panel.querySelectorAll('[data-rule]')) {
      excerpt.hidden = excerpt.dataset.rule !== result.operation;
    }
    status.classList.toggle('refused', result.refused);
    status.querySelector('strong').textContent = result.status;
    status.querySelector('span').textContent = result.detail;
  });
  panel.querySelector('[data-fallback]').hidden = true;
  form.hidden = false;
  status.hidden = false;
}
