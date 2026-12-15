
const byId = key => document.getElementById('sw-' + key);
const svgNS = 'http://www.w3.org/2000/svg';
const agentName = id => String.fromCharCode(65 + id);
const fmt = new Intl.NumberFormat('en').format;
const settingNames = {fanout: 'Peers per round', stride: 'Initial peer offset', patience: 'Retries before rewiring',
  packet_size: 'Tiles per packet', selection: 'Tile selection'};
const tileOrder = ['', 'Oldest first', 'Newest first', 'Rotating window'];
const settingValue = (key, value) => key === 'selection' ? tileOrder[value] : value;

function svg(tag, attributes = {}) {
  const element = document.createElementNS(svgNS, tag);
  for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, value);
  return element;
}

function textAt(parent, tag, attributes, value) {
  const element = svg(tag, attributes);
  element.textContent = value;
  parent.append(element);
}

function setupGraph(agents) {
  const graph = byId('graph');
  const markers = svg('defs');
  for (const [key, color] of [['fresh','#b6e9a1'], ['stale','#92aaa6'], ['drop','#f0bc86']]) {
    const marker = svg('marker', {id: 'sw-arrow-' + key, viewBox: '0 0 8 8',
      refX: 7, refY: 4, markerWidth: 6, markerHeight: 6, orient: 'auto'});
    marker.append(svg('path', {d: 'M0 0 L8 4 L0 8 L2 4 Z', fill: color}));
    markers.append(marker);
  }
  const paths = svg('g');
  graph.append(markers, svg('ellipse', {cx: 200, cy: 129, rx: 137, ry: 99, class: 'sw-ring'}), paths);
  const agentsAt = Array.from({length: agents}, (_, i) => {
    const angle = -Math.PI / 2 + i * Math.PI * 2 / agents;
    const x = 200 + 137 * Math.cos(angle), y = 129 + 99 * Math.sin(angle);
    const node = svg('g', {class: 'sw-node', transform: 'translate(' + x + ' ' + y + ')'});
    const gauge = svg('circle', {class:'sw-gauge', r: 21, pathLength: 100, transform:'rotate(-90)'});
    node.append(svg('circle', {r: 21}), gauge);
    textAt(node, 'text', {y: -1}, agentName(i));
    const count = svg('text', {y: 11, class: 'sw-known'});
    node.append(count);
    graph.append(node);
    return {x, y, node, count, gauge};
  });
  return (frame, tiles) => {
    paths.replaceChildren();
    for (const link of frame.links) {
      const a = agentsAt[link.from], b = agentsAt[link.to];
      const dx = b.x - a.x, dy = b.y - a.y;
      const length = Math.hypot(dx, dy);
      if (!length) continue;
      const ux = dx / length, uy = dy / length;
      // Separate opposite directions and leave a gap between arrowheads and nodes.
      const x1 = a.x + ux * 24 - uy * 4, y1 = a.y + uy * 24 + ux * 4;
      const x2 = b.x - ux * 26 - uy * 4, y2 = b.y - uy * 26 + ux * 4;
      const kind = !link.delivered ? 'drop' : link.fresh ? 'fresh' : 'stale';
      paths.append(svg('line', {x1, y1, x2, y2, class: 'sw-edge sw-' + kind,
        'marker-end': 'url(#sw-arrow-' + kind + ')'}));
    }
    frame.known.forEach((value, i) => {
      const agent = agentsAt[i];
      agent.count.textContent = value + '/' + tiles;
      agent.gauge.setAttribute('stroke-dasharray', 100 * value / tiles + ' 100');
      agent.node.classList.toggle('sw-complete', value === tiles);
    });
    byId('graph-desc').textContent = 'Tiles known by agent: ' + frame.known.map((n,i) => agentName(i) + ' ' + n).join(', ')
      + '. ' + frame.links.length + ' transmissions this round. The transmission table lists senders and receivers.';
  };
}

function cell(row, value, heading = false) {
  const element = document.createElement(heading ? 'th' : 'td');
  if (heading) element.scope = 'row';
  element.textContent = value;
  row.append(element);
}

function replay(run) {
  const trials = run.trials;
  const capacity = run.agents * run.tiles;
  const drawGraph = setupGraph(run.agents);
  // Scores are compared in the measured order; a tied score keeps the earlier trial.
  const leaders = [];
  for (const [i, trial] of trials.entries()) {
    const previous = i ? leaders[i-1] : 0;
    leaders.push(trial.score > trials[previous].score ? i : previous);
  }
  let trial = 0, horizon = 0, frame = 0, timer = null, finished = false;
  function winner() { return horizon + 1 === trials.length ? run.winner : leaders[horizon]; }
  const metrics = [['Score','score'],['Known tile copies','coverage'],['Messages sent','messages'],
    ['Tile copies sent','traffic'],['Missing tile-rounds','delay'],['Peer changes','rewires']];
  const metricValue = (row, key) => key === 'coverage' ? row[key] + ' / ' + capacity : fmt(row[key]);

  function showSweep() {
    const local = trials[run.winner], full = run.exhaustive;
    byId('sweep-title').textContent = 'Compare with all ' + fmt(full.count) + ' policies';
    byId('sweep-summary').textContent = 'The local search stopped at ' + fmt(local.score) +
      ' when changing one setting by one level gave no improvement. The independent full search tested every combination and found a best score of ' +
      fmt(full.score) + '.';
    const rows = [...metrics.map(([label, key]) => [label, metricValue(local,key), metricValue(full,key)]),
      ...Object.entries(settingNames).map(([key,label]) => [label, settingValue(key,local.policy[key]), settingValue(key,full.policy[key])])];
    byId('sweep-rows').replaceChildren(...rows.map(([label,a,b]) => {
      const tr = document.createElement('tr'); cell(tr,label,true); cell(tr,a); cell(tr,b); return tr;
    }));
    byId('sweep').hidden = false;
  }

  function displayFrame() {
    const frames = trials[trial].frames;
    const current = frames[frame];
    drawGraph(current, run.tiles);
    byId('tick').max = frames.length - 1;
    byId('tick').value = frame;
    byId('tick').setAttribute('aria-valuetext', 'Round ' + current.tick);
    byId('tick-label').textContent = 'Round ' + current.tick + ' / ' + run.ticks;
    byId('frame-note').textContent = current.coverage + ' of ' + capacity + ' tile copies known · ' +
      current.messages + ' messages sent · ' + current.rewires + ' peer changes so far';
    const rows = current.links.map(link => {
      const row = document.createElement('tr');
      cell(row, agentName(link.from)); cell(row, agentName(link.to));
      cell(row, link.delivered ? 'Delivered' : 'Link unavailable');
      cell(row, link.tiles.map(agentName).join(' · ')); cell(row, link.fresh);
      return row;
    });
    byId('links').replaceChildren(...rows);
    byId('link-note').textContent = rows.length ?
      'New tiles are counted against the receiver’s map at the start of the round.' :
      'No messages were transmitted in this round.';
  }
  function displayTrial() {
    const row = trials[trial], best = trials[winner()];
    const number = trial + 1;
    byId('trial-label').textContent = number + ' / ' + trials.length;
    byId('trial').value = number;
    byId('trial').setAttribute('aria-valuetext', 'Candidate ' + number + ' of ' + trials.length);
    const parent = trials[row.parent];
    const changes = Object.keys(settingNames).filter(key => parent.policy[key] !== row.policy[key]);
    byId('mutation').textContent = trial === 0 ? 'Baseline policy' :
      'From candidate ' + (row.parent + 1) + ' · ' + changes.map(key => settingNames[key] + ' ' + settingValue(key,parent.policy[key]) + ' → ' + settingValue(key,row.policy[key])).join(', ');
    for (const key of Object.keys(settingNames)) byId(key).textContent = settingValue(key,row.policy[key]);
    const rows = metrics.map(([label, key]) => {
      const tr = document.createElement('tr');
      cell(tr, label, true); cell(tr, metricValue(row,key)); cell(tr, metricValue(best,key));
      return tr;
    });
    byId('kpis').replaceChildren(...rows);
    byId('baseline').disabled = trial === 0;
    byId('best').disabled = trial === winner();
    displayFrame();
  }
  function controls() {
    byId('play').textContent = timer !== null ? 'Pause' : finished ? 'Replay' : 'Play';
    byId('play').dataset.playing = String(timer !== null);
    byId('finish').textContent = finished ? 'Compare scores' : 'Finish search';
  }
  function stop() {
    if (timer !== null) window.clearTimeout(timer);
    timer = null;
    controls();
  }
  function pause() {
    if (timer !== null) {
      stop();
      byId('status').textContent = 'Paused at candidate ' + (trial + 1) + '.';
    }
  }
  function finish() {
    finished = true; horizon = trials.length - 1;
    trial = winner();
    frame = Math.max(0, trials[trial].frames.findLastIndex(f => f.links.length));
    stop(); displayTrial(); showSweep();
    byId('status').textContent = 'Complete · Best score ' + fmt(trials[trial].score) + ' at candidate ' + (trial + 1) + ' of ' + trials.length + '.';
  }
  function advance() {
    if (frame + 1 < trials[trial].frames.length) {
      frame++; displayFrame();
    } else if (trial + 1 < trials.length) {
      trial++; horizon = Math.max(trial, horizon); frame = 0; displayTrial();
    } else { finish(); return; }
    timer = window.setTimeout(advance, 170);
  }
  byId('play').onclick = () => {
    if (timer !== null) { pause(); return; }
    if (finished) {
      finished = false; trial = 0; horizon = 0; frame = 0;
      byId('sweep').open = false; byId('sweep').hidden = true; displayTrial();
    }
    byId('status').textContent = 'Playing ' + trials.length + ' policies · ' + run.ticks + ' rounds each.';
    timer = window.setTimeout(advance, 170); controls();
  };
  byId('finish').disabled = false;
  byId('finish').onclick = () => {
    if (!finished) return finish();
    byId('sweep').open = true;
    byId('sweep-title').focus({ preventScroll: true });
    byId('sweep').scrollIntoView({ block: 'center' });
  };
  byId('trial').oninput = event => {
    pause(); trial = Number(event.target.value) - 1; horizon = Math.max(horizon,trial);
    frame = Math.min(frame, trials[trial].frames.length - 1); displayTrial();
  };
  byId('tick').oninput = event => { pause(); frame = Number(event.target.value); displayFrame(); };
  function inspect(index) {
    pause(); trial = index; frame = Math.min(frame, trials[trial].frames.length - 1); displayTrial();
  }
  byId('baseline').onclick = () => inspect(0);
  byId('best').onclick = () => inspect(winner());
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
  window.addEventListener('pagehide', pause);
  byId('trial').max = trials.length;
  for (const key of ['play','trial','tick']) byId(key).disabled = false;
  byId('status').textContent = trials.length + ' trials · ' + fmt(run.domain_size) + ' possible policies.';
  displayTrial(); controls();
}

try {
  const response = await fetch('source/swarm-run.json');
  if (!response.ok) throw new Error('Measurements unavailable');
  replay(await response.json());
} catch {
  byId('status').textContent = 'The measurement record could not be loaded. Reload to try again.';
}
