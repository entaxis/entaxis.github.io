
const node = id => document.getElementById('rl-' + id);
const format = new Intl.NumberFormat('en').format;
const better = (a,b) => a.downtime - b.downtime || a.lost - b.lost || a.cost - b.cost;

function measuredPath(rows,budget) {
  const milestones = [], eligible = [0];
  for (const [i,row] of rows.entries()) {
    const fits = row.cost <= budget;
    eligible.push(eligible[i] + Number(fits));
    if (fits && (!milestones.length || better(row,rows[milestones[milestones.length - 1]]) < 0)) milestones.push(i);
  }
  return {milestones,eligible};
}

function incidentMeter(value,max) {
  const cell = document.createElement('td');
  const meter = document.createElement('div');
  meter.className = 'rl-meter';
  const number = document.createElement('span');
  number.textContent = value;
  const track = document.createElement('i');
  track.setAttribute('aria-hidden','true');
  const fill = document.createElement('b');
  fill.style.width = 100 * value / max + '%';
  track.append(fill); meter.append(number,track); cell.append(meter);
  return cell;
}

function deploymentEditor(rows,context) {
  const settings = [['primary','Primary workers'],['standby','Standby workers'],['lanes','Replication lanes'],
    ['cache','Cache units'],['detection','Failure detection (minutes)']];
  const keys = [...settings.map(([key]) => key),'defer_jobs'];
  const keyOf = config => keys.map(key => config[key]).join('/');
  const measured = new Map(rows.map(row => [keyOf(row.config),row]));
  const editor = node('editor'), controls = node('settings');
  const inputs = new Map(), values = new Map();
  let seeded = false;
  for (const [key,labelText] of settings) {
    const box = document.createElement('div'), label = document.createElement('label');
    const input = document.createElement('input'), output = document.createElement('output');
    const domain = rows.map(row => row.config[key]);
    input.id = 'rl-setting-' + key;
    input.type = 'range'; input.min = Math.min(...domain); input.max = Math.max(...domain); input.step = 1;
    label.htmlFor = input.id; label.textContent = labelText; output.setAttribute('for',input.id);
    box.append(label,output,input); controls.append(box);
    inputs.set(key,input); values.set(key,output);
  }
  const jobs = node('setting-jobs');
  function show() {
    if (!seeded) return;
    const config = {defer_jobs:jobs.checked};
    for (const [key,input] of inputs) {
      config[key] = input.valueAsNumber;
      values.get(key).value = input.value;
    }
    const row = measured.get(keyOf(config));
    const cap = context().budget, extra = row.cost - cap;
    node('custom-downtime').textContent = row.downtime + ' min';
    node('custom-lost').textContent = format(row.lost);
    node('custom-cost').textContent = row.cost + ' credits';
    node('custom-status').textContent = extra > 0
      ? 'Over the ' + cap + '-credit budget by ' + extra + (extra === 1 ? ' credit.' : ' credits.')
      : 'Within the ' + cap + '-credit budget.';
  }
  controls.addEventListener('input',show);
  jobs.addEventListener('change',show);
  editor.addEventListener('toggle',() => {
    if (!editor.open || seeded) return;
    const c = context().leader.config;
    for (const [key,input] of inputs) input.value = c[key];
    jobs.checked = c.defer_jobs; seeded = true; show();
  });
  editor.hidden = false;
  return show;
}

function drill(run) {
  const {rows,budgets,incidents,minutes} = run;
  const base = rows[0], end = rows.length - 1;
  const maxDown = rows.reduce((max,row) => Math.max(max,...row.by_incident),1);
  const paths = new Map(budgets.map(b => [b,measuredPath(rows,b)]));
  let budget = budgets.includes(22) ? 22 : budgets[0], cursor = 0, timer = null;
  let leader = base;
  const updateEditor = deploymentEditor(rows,() => ({budget,leader}));
  const budgetsNode = node('budgets');
  const buttons = new Map();
  function stop() {
    window.clearInterval(timer);
    timer = null;
  }
  function nextMilestone() {
    return paths.get(budget).milestones.find(i => i > cursor) ?? end;
  }
  function paint() {
    const path = paths.get(budget);
    const leaderIndex = path.milestones.filter(i => i <= cursor).at(-1);
    const winner = rows[leaderIndex], c = winner.config;
    leader = winner;
    const count = cursor + 1, total = rows.length;
    for (const [b,button] of buttons) button.setAttribute('aria-pressed',String(b === budget));
    node('play').textContent = timer !== null ? 'Pause' : cursor === end ? 'Replay' : cursor === 0 ? 'Play' : 'Resume';
    node('play').dataset.playing = String(timer !== null);
    node('next').disabled = !path.milestones.some(i => i > cursor);
    node('finish').disabled = cursor === end;
    node('progress').max = total;
    node('progress').value = count;
    node('position').textContent = format(count) + ' / ' + format(total) + ' deployments measured';
    node('eligible').textContent = format(path.eligible[count]) + ' within budget · ' + format(count - path.eligible[count]) + ' over budget';
    node('result-title').textContent = cursor === end ? 'Best deployment within budget' : 'Best deployment so far';
    node('reference-bar').style.width = 100 * base.downtime / minutes + '%';
    node('best-bar').style.width = 100 * winner.downtime / minutes + '%';
    node('reference-minutes').textContent = base.downtime + ' min';
    node('best-minutes').textContent = winner.downtime + ' min';
    node('downtime').textContent = winner.downtime;
    const saved = base.downtime - winner.downtime;
    node('delta').textContent = saved > 0 ? saved + ' fewer minutes below 95% availability.'
      : 'Minutes with fewer than 95% of requests served.';
    node('lost').textContent = format(winner.lost);
    node('cost').textContent = winner.cost + ' / ' + budget + ' credits';
    node('cache').textContent = c.cache + (c.cache === 1 ? ' cache unit' : ' cache units');
    node('workers').textContent = c.primary + ' primary · ' + c.standby + ' standby';
    node('detection').textContent = c.detection + (c.detection === 1 ? ' minute' : ' minutes') + ' to detect failure';
    node('lanes').textContent = c.lanes + (c.lanes === 1 ? ' replication lane' : ' replication lanes');
    node('jobs').textContent = c.defer_jobs ? 'Background jobs deferred during recovery' : 'Background jobs run during recovery';
    node('incidents').replaceChildren(...incidents.map((incident,i) => {
      const tr = document.createElement('tr');
      const label = document.createElement('th');
      label.scope = 'row'; label.textContent = incident;
      tr.append(label,incidentMeter(base.by_incident[i],maxDown),incidentMeter(winner.by_incident[i],maxDown));
      return tr;
    }));
    return winner;
  }
  function advance() {
    cursor = nextMilestone();
    if (cursor === end) stop();
    const winner = paint();
    if (cursor === end || timer === null) {
      node('announcement').textContent = (cursor === end ? 'Sweep complete. ' : 'Best deployment updated. ')
        + winner.downtime + ' minutes below target and ' + format(winner.lost) + ' requests lost.';
    }
  }
  for (const b of budgets) {
    const button = document.createElement('button');
    button.type = 'button'; button.textContent = b + ' credits';
    button.onclick = () => {
      stop(); budget = b;
      const winner = paint();
      updateEditor();
      node('announcement').textContent = 'Budget ' + b + ' credits. ' + winner.downtime + ' minutes below target after ' + format(cursor+1) + ' measured deployments.';
    };
    budgetsNode.append(button); buttons.set(b,button);
  }
  node('play').disabled = false;
  node('play').onclick = () => {
    if (timer !== null) { stop(); paint(); return; }
    if (cursor === end) cursor = 0;
    timer = window.setInterval(advance,575);
    advance();
  };
  node('next').onclick = () => { stop(); advance(); };
  node('finish').onclick = () => {
    stop(); cursor = end;
    const winner = paint();
    node('announcement').textContent = 'Sweep complete. Best result ' + winner.downtime + ' minutes below target.';
  };
  document.addEventListener('visibilitychange',() => { if (document.hidden && timer !== null) { stop(); paint(); } });
  window.addEventListener('pagehide',stop);
  paint();
}

async function load() {
  try {
    const response = await fetch('source/resilience-run.json');
    if (!response.ok) throw new Error();
    drill(await response.json());
  } catch {
    const retry = document.createElement('button');
    retry.type = 'button'; retry.textContent = 'Retry';
    retry.onclick = () => { retry.disabled = true; load(); };
    node('position').replaceChildren('Could not load the measured deployments. ',retry);
  }
}
load();
