
const get = id => document.getElementById(id);
const fields = [['pickers','Pickers'], ['packers','Packers'], ['dispatch_every','Dispatch interval'],
  ['inspectors','Inspectors'], ['replenishment','Replenishment carts'], ['loaders','Loading teams']];
const kpis = [['Shipped','shipped'], ['Backlog','backlog'], ['Waiting','waiting'], ['Cost','cost']];
const format = new Intl.NumberFormat('en').format;

function tableRow(index, values) {
  const tr = document.createElement('tr');
  tr.dataset.index = index;
  for (const value of values) tr.insertCell().textContent = value;
  return tr;
}
function describe(row) {
  return fields.map(([key,label]) => label + ' ' + row[key]).join(' · ');
}

function scorePlot(rows) {
  const figure = get('search-plot');
  const canvas = figure.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return () => {};
  const scores = rows.map(r => r.score);
  const lo = Math.min(...scores), hi = Math.max(...scores);
  get('score-low').textContent = format(lo);
  get('score-high').textContent = format(hi);
  const y = score => 4 + (hi - score) * (canvas.height - 8) / Math.max(1,hi - lo);
  figure.hidden = false;
  return (samples, limit) => {
    get('score-limit').textContent = format(limit);
    const x = i => 3 + i * (canvas.width - 6) / Math.max(1,limit - 1);
    ctx.clearRect(0,0,canvas.width,canvas.height);
    ctx.fillStyle = '#9ccbb2';
    let best = -Infinity;
    ctx.beginPath();
    for (let i = 0; i < samples.length; i++) {
      const score = scores[samples[i]];
      ctx.fillRect(x(i) - 1,y(score) - 1,2.4,2.4);
      best = Math.max(best,score);
      if (i === 0) ctx.moveTo(x(i),y(best)); else ctx.lineTo(x(i),y(best));
    }
    ctx.strokeStyle = '#ffd096';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.fillStyle = ctx.strokeStyle;
    ctx.fillRect(x(samples.length - 1) - 2,y(best) - 2,4,4);
  };
}

function floorView(run) {
  const slider = get('floor-period');
  const stations = Array.from(get('shift-floor').querySelectorAll('[data-queue]'));
  const allFrames = run.baseline_trace.concat(run.winner_trace);
  const ceiling = Math.max(1,...allFrames.flatMap(frame => stations.map(s => frame[s.dataset.queue])));
  let winner = false;
  function paint() {
    const frames = winner ? run.winner_trace : run.baseline_trace;
    const frame = frames[slider.valueAsNumber - 1];
    get('floor-base').setAttribute('aria-pressed', String(!winner));
    get('floor-best').setAttribute('aria-pressed', String(winner));
    get('floor-time').value = frame.period + ' / ' + frames.length;
    for (const s of stations) {
      const n = frame[s.dataset.queue];
      s.textContent = n;
      s.parentElement.querySelector('i').style.width = 100 * n / ceiling + '%';
    }
    get('floor-balance').textContent = frame.arrived + ' orders received · ' + frame.shipped + ' shipped · ' + frame.backlog + ' still inside';
  }
  slider.value = 1 + run.baseline_trace.findIndex(f => f.backlog === Math.max(...run.baseline_trace.map(x => x.backlog)));
  slider.oninput = paint;
  get('floor-base').onclick = () => { winner = false; paint(); };
  get('floor-best').onclick = () => { winner = true; paint(); };
  paint();
  get('shift-floor').hidden = false;
}

function playback(run) {
  const {rows, baseline, probes} = run;
  const base = rows[baseline];
  const count = rows.length;
  const actions = document.querySelector('.shift-actions');
  const plot = scorePlot(rows);
  // Replay the stopping rule using only scores observed by the end of each round.
  const patience = fields.length;
  const rounds = [];
  let high = base.score, quiet = 0, tested = 1;
  for (const probe of probes) {
    const next = Math.max(high, ...probe.tested.map(i => rows[i].score));
    quiet = next > high ? 0 : quiet + 1;
    high = next;
    tested += probe.tested.length;
    rounds.push({quiet, tested});
    if (quiet === patience) break;
  }
  const shortCount = rounds.length ? rounds[rounds.length - 1].tested : 1;
  let full = false;
  let round = 0;
  let samples = [baseline];
  let ranking = [baseline];
  let timer = null;
  const done = () => round === (full ? probes.length : rounds.length);
  function accept(probe) {
    samples.push(...probe.tested);
    ranking = ranking.concat(probe.tested).sort((a,b) => rows[b].score - rows[a].score || a-b).slice(0,12);
  }
  function draw() {
    const leader = ranking[0];
    const current = rows[leader];
    const delta = current.score - base.score;
    const probe = round ? probes[round - 1] : {parent:baseline, tested:[baseline]};
    get('climb-score').textContent = current.score;
    get('climb-leader').textContent = describe(current);
    const exhaustive = samples.length === count;
    get('leader-title').textContent = exhaustive ? 'Best shift for this workload'
      : done() ? 'Best shift at the stopping point' : 'Best shift so far';
    get('climb-delta').textContent = delta ? '+' + delta + ' vs. the reference shift' : 'Reference score';
    const limit = full ? count : shortCount;
    get('climb-count').textContent = format(samples.length) + ' of ' + format(limit) + ' configurations in this replay';
    get('climb-progress').max = limit;
    get('climb-progress').value = samples.length;
    get('climb-stopping').textContent = exhaustive
      ? 'Full sweep complete. ' + (high === current.score ? 'It confirmed the same best score.' : 'It found a higher score.')
      : 'Rounds without a higher score · ' + (round ? rounds[round - 1].quiet : 0) + ' / ' + patience;
    plot(samples, limit);
    get('climb-comparison').tBodies[0].replaceChildren(...kpis.map(([label,key]) =>
      tableRow(leader,[label,base[key],current[key]])));
    get('climb-parent').textContent = round ? 'Mutations from ' + describe(rows[probe.parent]) : 'Reference shift';
    get('climb-verdict').textContent = exhaustive ? 'All configurations tested. The best score matches the native objective sweep.'
      : done() ? 'The search stopped after ' + patience + ' rounds without improvement. Check all ' + format(count) + ' configurations to see whether a better shift exists.'
      : round ? 'Round ' + format(round) + ' · ' + probe.tested.length + ' new configurations.'
      : 'Baseline measurements before the first mutation.';
    get('climb-mutations').tBodies[0].replaceChildren(...probe.tested.map(i => {
      const row = rows[i];
      let change = 'Starting settings';
      if (round) {
        const parent = rows[probe.parent];
        const [key,label] = fields.find(([key]) => parent[key] !== row[key]);
        change = label + ' ' + parent[key] + ' → ' + row[key];
      }
      return tableRow(i,[change,row.shipped,row.waiting,row.cost,row.score]);
    }));
    get('climb-results').tBodies[0].replaceChildren(...ranking.map(i => {
      const r = rows[i];
      return tableRow(i,[...fields.map(([key]) => r[key]),r.shipped,r.backlog,r.waiting,r.cost,r.score]);
    }));
    const showTrace = done() && leader === run.winner;
    get('winner-curve').style.display = showTrace ? '' : 'none';
    get('winner-key').hidden = !showTrace;
    get('climb-play').textContent = timer !== null ? 'Pause' : done() ? 'Replay' : round ? 'Resume' : 'Play';
    get('climb-play').toggleAttribute('data-playing', timer !== null);
    get('climb-finish').textContent = done() && !exhaustive ? 'Check all ' + format(count) : 'Finish search';
    get('climb-finish').disabled = exhaustive;
    get('climb-reset').disabled = round === 0;
  }
  function stop() {
    window.clearInterval(timer);
    timer = null;
  }
  function reset() {
    stop();
    full = false;
    round = 0;
    samples = [baseline];
    ranking = [baseline];
  }
  function advance(n) {
    const end = Math.min(round + n, full ? probes.length : rounds.length);
    while (round < end) accept(probes[round++]);
    if (done()) {
      stop();
      get('play-status').textContent = 'Search complete. Best score ' + rows[ranking[0]].score + '.';
    }
    draw();
  }
  function pause() {
    stop();
    draw();
    get('play-status').textContent = 'Paused at ' + format(samples.length) + ' configurations.';
  }
  get('climb-play').onclick = () => {
    if (timer !== null) { pause(); return; }
    if (done()) reset();
    timer = window.setInterval(() => advance(1), 400);
    get('play-status').textContent = 'Playing the configuration search.';
    advance(1);
  };
  get('climb-finish').onclick = () => {
    if (done()) full = true;
    advance(probes.length);
  };
  get('climb-reset').onclick = () => { reset(); draw(); get('play-status').textContent = 'Back at the reference shift.'; };
  document.addEventListener('visibilitychange', () => { if (document.hidden && timer !== null) pause(); });
  window.addEventListener('pagehide', () => { if (timer !== null) pause(); });
  draw();
  actions.hidden = false;
}

async function loadRun() {
  try {
    const response = await fetch('source/warehouse-run.json');
    if (!response.ok) throw new Error('Measurements unavailable');
    const run = await response.json();
    floorView(run);
    playback(run);
  } catch {
    const message = get('climb-verdict');
    const retry = document.createElement('button');
    retry.type = 'button';
    retry.textContent = 'Retry loading measurements';
    retry.onclick = () => { retry.disabled = true; loadRun(); };
    message.replaceChildren('Could not load the warehouse runs. ', retry);
  }
}
loadRun();
