// Render the initial reading at build time and use exactly the same model
// and fields when the visitor tries an operation.
export function lesson(models, file) {
  const shelf = file === 'library';
  const name = shelf ? 'library_LibraryBookShelf' : 'consensus_QuorumCluster';
  const params = models['defaultParams$' + name]();
  const first = models['init$' + name](params);
  if (first.status !== 'committed') throw Error('Cannot initialize ' + name);
  let state = first.next_state;

  function reading(operation, status, detail, refused = false) {
    const derived = shelf ? models.kernel$library_available(state.copies, state.on_loan)
      : models.kernel$consensus_hasQuorum(state.healthy, state.nodes);
    if (derived.status !== 'returned') throw Error('Cannot read ' + name);
    const fields = shelf
      ? { available: derived.value, on_loan: state.on_loan, total_loans: state.total_loans }
      : { healthy: state.healthy, quorum: derived.value ? 'Yes' : 'No', term: state.term };
    return { operation, status, detail, refused, fields };
  }

  return function run(action = 'reset', amount = 1) {
    if (action === 'reset') {
      state = first.next_state;
      return reading(shelf ? 'lend' : 'partition', 'Ready',
        shelf ? 'Try four loan requests.' : 'Try taking three nodes offline.');
    }
    const inputs = action === 'partition' ? { down: BigInt(amount) } : action === 'heal' ? { up: 1n } : {};
    const requests = action === 'lend' ? amount : 1;
    for (let i = 0; i < requests; i++) {
      const answer = models.step(name, params, state, action, inputs);
      if (answer.status === 'refused') {
        const detail = {
          'none-left': 'Return a copy, then lend one.',
          'none-on-loan': 'Lend a copy before returning it.',
          'no-quorum': 'Restore a node and try the election again.',
          'invalid-partition': 'Take fewer nodes offline or reset.',
          'invalid-heal': 'All nodes are online.',
        }[answer.code] ?? 'The refused request left the state unchanged.';
        return reading(action, 'Refused · ' + answer.code,
          (requests > 1 ? i + ' of ' + requests + ' accepted. ' : '') + detail, true);
      }
      if (answer.status !== 'committed') throw Error('Unexpected outcome for ' + action);
      state = answer.next_state;
    }
    const detail = {
      lend: requests === 1 ? 'One copy lent.' : requests + ' copies lent.',
      returnCopy: 'One copy returned. Total loans stay the same.',
      partition: 'Try electing a leader with the nodes still online.',
      electLeader: 'A new leader took office in term ' + state.term + '.',
      heal: 'One node is back. Try electing a leader.',
    }[action];
    return reading(action, 'Accepted · ' + action, detail);
  };
}
