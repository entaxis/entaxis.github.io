import * as sip from './sip-model.mjs';

// This transport is a local FIFO. Only the two generated systems decide
// whether a message is valid, how either endpoint changes or what it sends.
const panel = document.querySelector('#dialog [data-call]');
const log = panel.querySelector('[data-log]');
const result = panel.querySelector('[data-result]');
const button = op => panel.querySelector(`[data-op="${op}"]`);
const field = key => panel.querySelector(`[data-field="${key}"]`);
const queue = [];
let caller, receiver;

function phone(role, name) {
  const unit = 'protocols_sip_dialog_' + name;
  const params = sip['defaultParams$' + unit]();
  const initial = sip['init$' + unit](params);
  if (initial.status !== 'committed') throw new Error('Cannot initialize ' + unit);
  return { unit, params, role, state: initial.next_state };
}

function event(message) {
  const item = document.createElement('li');
  item.textContent = message;
  log.prepend(item);
  if (log.children.length > 6) log.lastChild.remove();
}

function reset() {
  caller = phone('Caller', 'SipCaller');
  receiver = phone('Receiver', 'SipCallee');
  queue.length = 0;
  log.replaceChildren();
  return 'Ready to place a call.';
}

function run(op) {
  if (op === 'reset') return reset();
  if (op === 'drop') {
    const { body } = queue.shift();
    event('Dropped · ' + body);
    return 'Message dropped.';
  }
  const packet = op === 'deliver' ? queue.shift() : undefined;
  const current = packet?.target ?? caller;
  const target = current === caller ? receiver : caller;
  const inputs = packet ? { from: target.role, body: packet.body } : {};
  const action = packet ? 'on_receive' : op;
  const response = sip.step(current.unit, current.params, current.state, action, inputs);
  if (response.status === 'refused') {
    event(current.role + ' refused ' + action + ' · ' + response.code);
    return 'Refused · ' + response.code;
  }
  if (response.status !== 'committed') throw new Error('Unexpected outcome for ' + action);
  current.state = response.next_state;
  if (packet) event(target.role + ' → ' + current.role + ' · ' + packet.body);
  for (const effect of response.effects) {
    if (effect.kind !== 'NetSend') throw new Error('Unexpected effect ' + effect.kind);
    queue.push({ target, body: effect.payload.body });
  }
  return packet ? 'Delivered ' + packet.body + '.' : 'Accepted.';
}

function show(message) {
  field('caller').textContent = caller.state.phase;
  field('callee').textContent = receiver.state.phase;
  field('invites').textContent = caller.state.invites_sent;
  field('completed').textContent = receiver.state.completed_calls;
  button('deliver').disabled = button('drop').disabled = !queue.length;
  button('on_tick').disabled = !['calling', 'terminating'].includes(caller.state.phase);
  const next = queue[0];
  const following = queue.length > 1 ? ' (+' + (queue.length - 1) + ' more)' : '';
  result.textContent = message + (next ? ` Next · ${next.body} → ${next.target.role}${following}` : ' No messages waiting.');
  const primary = next ? 'deliver' : caller.state.phase === 'idle' ? 'place_call' :
    caller.state.phase === 'established' ? 'hangup' : caller.state.phase === 'terminated' ? 'reset' : 'on_tick';
  for (const control of panel.querySelectorAll('button')) control.classList.toggle('next', control === button(primary));
}

panel.addEventListener('click', e => {
  const op = e.target.closest('button')?.dataset.op;
  if (op) show(run(op));
});
show(reset());
panel.hidden = false;
