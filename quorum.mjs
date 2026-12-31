// Use the same generated operations for the no-script trace and the visitor's split.
// The model counts reachable peers. Their positions in the drawing are illustrative.
export function quorumTrace(models, down = 3n) {
  const name = 'consensus_QuorumCluster';
  const params = models.defaultParams$consensus_QuorumCluster();
  const first = models.init$consensus_QuorumCluster(params);
  if (first.status !== 'committed') throw Error('Cannot initialize ' + name);
  let state = first.next_state;
  const frames = [];

  function record(label, description) {
    const { nodes, healthy, term, has_leader } = state;
    const quorum = models.kernel$consensus_hasQuorum(healthy, nodes);
    if (quorum.status !== 'returned' || (has_leader && !quorum.value)) throw Error('Invalid quorum');
    const roles = Array.from({ length: Number(nodes) }, (_, i) =>
      i >= healthy ? 'offline' : has_leader && !i ? 'elected' : 'peer');
    frames.push({ label, description: typeof description === 'function' ? description(quorum.value) : description,
      healthy, nodes, term, has_leader, majority: quorum.value, roles });
  }

  function step(operation, inputs = {}) {
    const answer = models.step(name, params, state, operation, inputs);
    if (answer.status === 'committed' && !answer.effects.length) {
      state = answer.next_state;
      return;
    }
    if (operation === 'electLeader' && answer.status === 'refused' && answer.code === 'no-quorum') {
      return 'Refused · ' + answer.code;
    }
    throw Error('Unexpected outcome for ' + operation);
  }

  record('Start', 'Leader active');
  step('partition', { down });
  const lost = ['One node', 'Two nodes', 'Three nodes', 'Four nodes', 'Five nodes'];
  record('Split', lost[Number(down) - 1] + ' lost');
  record('Elect', step('electLeader') ?? 'New leader elected');
  const before = frames.at(-1).majority;
  step('heal', { up: 1n });
  record('Heal', majority => before ? 'One node restored' :
    majority ? 'Majority restored' : 'Still below quorum');
  record('Retry', step('electLeader') ?? 'New leader elected');
  return frames;
}
