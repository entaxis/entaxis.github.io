import {
  kernel$thermal_simulate as thermal,
  kernel$thermal_optimize as optimize,
  kernel$replicas_simulate as replicas,
  kernel$warehouse_simulate as warehouse,
  kernel$resilience_measureDeployment as resilience,
  kernel$routing_simulate as routing,
} from './studies.mjs';

const simulations = { warehouse, resilience, routing, thermal, optimize, replicas };

self.onmessage = ({ data: { id, name, input } }) => {
  if (!Object.hasOwn(simulations, name)) return;
  const answer = simulations[name](input);
  if (answer.status !== 'returned') return self.postMessage({ id, error: 'The model refused these settings.' });
  // Frame histories already have dedicated players. Only post the scorecard.
  const metrics = Object.fromEntries(Object.entries(answer.value).filter(([, n]) => typeof n === 'bigint'));
  self.postMessage({ id, metrics });
};
