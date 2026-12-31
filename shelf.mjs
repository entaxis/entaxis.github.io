import {
  init$library_LibraryBookShelf, kernel$library_available, step,
} from './library.mjs';

const panel = document.querySelector('#loans');
const books = panel.querySelectorAll('.book');
const status = panel.querySelector('.status');
const buttons = panel.querySelector('[data-controls]');
const output = key => panel.querySelector('[data-count="' + key + '"]');

function display(state, label, refused = false) {
  const count = kernel$library_available(state.copies, state.on_loan);
  if (count.status !== 'returned') throw new Error('Invalid shelf state');
  books.forEach((book, i) => {
    book.classList.toggle('in', i < count.value);
    book.classList.toggle('out', i >= count.value);
  });
  output('available').textContent = count.value;
  output('loans').textContent = state.on_loan;
  output('total').textContent = state.total_loans;
  status.classList.toggle('refused', refused);
  status.querySelector('b').textContent = label;
}

function reset() {
  const result = init$library_LibraryBookShelf({});
  if (result.status !== 'committed') throw new Error('Invalid initial state');
  display(result.next_state, 'Shelf ready');
  return result.next_state;
}

let state = reset();
buttons.addEventListener('click', event => {
  const action = event.target.closest('button')?.value;
  if (!action) return;
  if (action === 'reset') {
    state = reset();
    return;
  }
  const answer = step('library_LibraryBookShelf', {}, state, action, {});
  if (answer.status === 'committed') {
    state = answer.next_state;
    display(state, action === 'lend' ? 'Loan accepted' : 'Copy returned');
  } else if (answer.status === 'refused') {
    display(state, 'Refused · ' + answer.code, true);
  } else {
    throw new Error('Unexpected outcome ' + answer.status);
  }
});

// With scripts disabled the static trace remains keyboard accessible.
buttons.hidden = false;
panel.hidden = false;
document.querySelector('#recorded-trace').hidden = true;
