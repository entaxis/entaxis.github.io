// Raft lab: a Raft implementation compiled to WebAssembly, driven by a deterministic simulator.
// The page only renders what the engine reports; every state change comes from Raft itself.
(() => {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const NS = 'http://www.w3.org/2000/svg';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const narrow = matchMedia('(max-width: 640px)');
  const R = 140; // ring radius in svg units
  const NODE = 30;

  let ex = null;
  let snap = null;
  let playing = false;
  let speed = 0.1;
  let acc = 0; // simulated ms owed to the engine, fractional
  let lastFrame = 0;
  let nodeEls = [];
  let rowEls = [];
  const msgEls = new Map();
  let linkEls = [];

  // ---- engine ----

  async function load() {
    let inst;
    try {
      inst = await WebAssembly.instantiateStreaming(fetch('raft.wasm'), {});
    } catch (_) {
      const bytes = await (await fetch('raft.wasm')).arrayBuffer();
      inst = await WebAssembly.instantiate(bytes, {});
    }
    ex = inst.instance.exports;
  }

  const enc = new TextEncoder();
  const dec = new TextDecoder();
  function call(req) {
    const bytes = enc.encode(JSON.stringify(req));
    const p = ex.alloc(bytes.length);
    new Uint8Array(ex.memory.buffer, p, bytes.length).set(bytes);
    const r = ex.call(p, bytes.length);
    ex.dealloc(p, bytes.length);
    const n = new DataView(ex.memory.buffer).getUint32(r, true);
    const out = dec.decode(new Uint8Array(ex.memory.buffer, r + 4, n));
    ex.dealloc(r, n + 4);
    const s = JSON.parse(out);
    if (s.error) throw new Error(s.error);
    snap = s;
    addEvents(s.events);
    return s;
  }

  // ---- geometry ----

  function pos(id, n) {
    const a = -Math.PI / 2 + ((id - 1) * 2 * Math.PI) / n;
    return [R * Math.cos(a), R * Math.sin(a)];
  }

  function el(name, attrs, parent) {
    const e = document.createElementNS(NS, name);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }

  function arc(frac) {
    const f = Math.max(0, Math.min(0.9999, frac));
    if (f <= 0) return '';
    const r = NODE + 6;
    const a = -Math.PI / 2 + f * 2 * Math.PI;
    const x = r * Math.cos(a);
    const y = r * Math.sin(a);
    return `M 0 ${-r} A ${r} ${r} 0 ${f > 0.5 ? 1 : 0} 1 ${x.toFixed(2)} ${y.toFixed(2)}`;
  }

  // ---- build once per cluster ----

  const svg = $('ring');
  let gLinks, gMsgs, gNodes, centerA, centerB;

  function build() {
    const n = snap.nodes.length;
    svg.textContent = '';
    gLinks = el('g', { 'aria-hidden': 'true' }, svg);
    gMsgs = el('g', { 'aria-hidden': 'true' }, svg);
    gNodes = el('g', {}, svg);
    centerA = el('text', { class: 'center big', x: 0, y: -4, 'aria-hidden': 'true' }, svg);
    centerB = el('text', { class: 'center', x: 0, y: 16, 'aria-hidden': 'true' }, svg);
    linkEls = [];
    for (let a = 1; a <= n; a++) {
      for (let b = a + 1; b <= n; b++) {
        const [x1, y1] = pos(a, n);
        const [x2, y2] = pos(b, n);
        linkEls.push({ a, b, e: el('line', { class: 'link', x1, y1, x2, y2 }, gLinks) });
      }
    }
    msgEls.forEach((e) => e.remove());
    msgEls.clear();
    nodeEls = snap.nodes.map((nd) => {
      const [x, y] = pos(nd.id, n);
      const g = el('g', { class: 'node', transform: `translate(${x} ${y})`, tabindex: '0', role: 'button' }, gNodes);
      const body = el('circle', { class: 'body', r: NODE }, g);
      const timer = el('path', { class: 'timer', d: '' }, g);
      const label = el('text', {}, g);
      const name = el('tspan', { class: 'name', x: 0, y: -2 }, label);
      name.textContent = 'n' + nd.id;
      label.appendChild(document.createTextNode(' '));
      const term = el('tspan', { class: 'sub', x: 0, y: 15 }, label);
      label.appendChild(document.createTextNode(' '));
      const sub = el('tspan', { class: 'role-l', x: 0, y: NODE + 22 }, label);
      const toggle = () => crashOrRestart(nd.id);
      g.addEventListener('click', toggle);
      g.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); }
      });
      return { g, body, timer, sub, term, label };
    });

    const host = $('nodes');
    host.textContent = '';
    rowEls = snap.nodes.map((nd) => {
      const row = document.createElement('article');
      row.className = 'srv';
      row.setAttribute('aria-label', 'Server n' + nd.id);
      row.innerHTML =
        `<div class="head"><span class="id">n${nd.id}</span><span class="role"></span>` +
        `<span>term <b class="term"></b></span><span>voted <b class="vote"></b></span>` +
        `<span>commit <b class="commit"></b></span><span>applied <b class="applied"></b></span>` +
        `<span class="kv"></span><button type="button"></button></div>` +
        `<ol class="log" aria-label="Log of n${nd.id}"></ol>`;
      row.querySelector('button').addEventListener('click', () => crashOrRestart(nd.id));
      host.appendChild(row);
      return {
        row,
        role: row.querySelector('.role'),
        term: row.querySelector('.term'),
        vote: row.querySelector('.vote'),
        commit: row.querySelector('.commit'),
        applied: row.querySelector('.applied'),
        kv: row.querySelector('.kv'),
        btn: row.querySelector('button'),
        log: row.querySelector('.log'),
        key: '',
      };
    });
    fillPartitions();
  }

  // ---- render ----

  function kindClass(k) {
    if (k.startsWith('vote') || k.startsWith('prevote')) return 'vote';
    if (k.startsWith('append')) return 'append';
    if (k.startsWith('heartbeat')) return 'heartbeat';
    return 'other';
  }
  const KIND_NAME = {
    append: 'AppendEntries', append_resp: 'AppendEntries reply', vote: 'RequestVote', vote_resp: 'RequestVote reply',
    heartbeat: 'Heartbeat', heartbeat_resp: 'Heartbeat reply', propose: 'forwarded proposal',
  };

  function render() {
    if (!snap) return;
    const n = snap.nodes.length;
    const simNow = snap.now + acc;
    const since = simNow - snap.now;
    const groups = snap.nodes.map((x) => x.group);

    for (const l of linkEls) {
      l.e.setAttribute('class', groups[l.a - 1] === groups[l.b - 1] ? 'link' : 'link cut');
    }

    snap.nodes.forEach((nd, i) => {
      const v = nodeEls[i];
      v.g.setAttribute('class', `node ${nd.up ? nd.role : 'down'}`);
      v.term.textContent = 'T' + nd.term;
      v.sub.textContent = nd.up ? nd.role : 'crashed';
      if (nd.timer) {
        v.timer.setAttribute('d', arc((nd.timer.elapsed_ms + since) / nd.timer.timeout_ms));
      } else {
        v.timer.setAttribute('d', '');
      }
      const label = `${v.label.textContent}: server n${nd.id}, term ${nd.term}, ` + (nd.up
        ? `${nd.log_len} log entries, commit ${nd.commit_index}. Press to crash.`
        : `log and vote kept on disk. Press to restart.`);
      v.g.setAttribute('aria-label', label);
    });

    const live = new Set();
    for (const m of snap.messages) {
      live.add(m.id);
      let c = msgEls.get(m.id);
      const resp = m.kind.endsWith('_resp');
      if (!c) {
        const big = m.kind === 'vote' || (m.kind === 'append' && m.entries > 0);
        c = el('circle', { r: big ? 6.5 : resp ? 4.5 : 4.5 }, gMsgs);
        msgEls.set(m.id, c);
      }
      const span = Math.max(1, m.at - m.sent);
      let p = Math.max(0, Math.min(1, (simNow - m.sent) / span));
      let op = 1;
      let cls = `msg ${kindClass(m.kind)}${resp ? ' resp' : ''}`;
      if (m.lost) {
        if (p > 0.5) { op = Math.max(0, 1 - (p - 0.5) * 2); cls = 'msg lost'; }
        p = Math.min(p, 0.5);
      }
      const [x1, y1] = pos(m.from, n);
      const [x2, y2] = pos(m.to, n);
      const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1;
      const off = m.from < m.to ? 5 : -5; // keep the two directions apart
      const x = x1 + dx * p + (-dy / len) * off;
      const y = y1 + dy * p + (dx / len) * off;
      c.setAttribute('cx', x.toFixed(1));
      c.setAttribute('cy', y.toFixed(1));
      c.setAttribute('class', cls);
      c.setAttribute('opacity', op.toFixed(2));
    }
    for (const [id, c] of msgEls) {
      if (!live.has(id)) { c.remove(); msgEls.delete(id); }
    }

    const leader = snap.nodes.find((x) => x.id === snap.leader);
    centerA.textContent = leader ? `leader n${leader.id}` : 'no leader';
    centerB.textContent = leader ? `term ${leader.term}` : 'election pending';

    $('clock').textContent = `t = ${Math.floor(simNow)} ms simulated`;
  }

  function hue(term) {
    return (170 + term * 67) % 360;
  }

  function esc(s) {
    return String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  }

  function renderPanels() {
    const max = narrow.matches ? 12 : 40;
    snap.nodes.forEach((nd, i) => {
      const r = rowEls[i];
      const key = JSON.stringify([nd.up, nd.role, nd.term, nd.voted_for, nd.commit_index, nd.last_applied, nd.log_len, nd.log.length && nd.log[nd.log.length - 1], nd.kv, nd.peers, max]);
      if (key === r.key) return;
      r.key = key;
      r.row.className = `srv ${nd.up ? nd.role : 'down'}`;
      r.role.textContent = nd.up ? nd.role : 'crashed';
      r.term.textContent = nd.term;
      r.vote.textContent = nd.voted_for ? 'n' + nd.voted_for : '–';
      r.commit.textContent = nd.commit_index ?? '–';
      r.applied.textContent = nd.last_applied ?? '–';
      const kv = Object.entries(nd.kv).map(([k, v]) => `${k}=${v}`).join(' ');
      let extra = nd.up ? (kv ? `state: ${kv}` : 'state: empty') : 'volatile state lost';
      if (nd.peers.length) extra += ' · match ' + nd.peers.map((p) => `n${p.id}:${p.match_index}`).join(' ');
      r.kv.textContent = extra;
      r.btn.textContent = nd.up ? `Crash n${nd.id}` : `Restart n${nd.id}`;
      const shown = nd.log.slice(-max);
      const hidden = nd.log_len - shown.length;
      const commit = nd.commit_index ?? 0;
      let html = hidden > 0 ? `<li class="more" title="${hidden} earlier entries"><b>…</b><span>+${hidden}</span></li>` : '';
      for (const e of shown) {
        const cmd = e.cmd == null ? '·' : esc(e.cmd);
        html += `<li class="${e.index <= commit ? 'c' : ''}" style="--h:${hue(e.term)}" title="entry ${e.index}, term ${e.term}${e.cmd ? ', ' + esc(e.cmd) : ', no-op'}${e.index <= commit ? ', committed' : ''}"><b>${e.term}</b><span>${cmd}</span></li>`;
      }
      if (!nd.log_len) html = '<li class="more"><b>∅</b><span>empty</span></li>';
      r.log.innerHTML = html;
    });

    const s = snap.safety;
    const props = [
      ['Election Safety', 'At most one leader per term.', s.election_safety],
      ['Log Matching', 'Logs that share an entry share every entry before it.', s.log_matching],
      ['Leader Completeness', 'A leader holds every entry committed before its term.', s.leader_completeness],
      ['State Machine Safety', 'No two servers apply different commands at one index.', s.state_machine_safety],
    ];
    const html = props.map(([name, what, p]) =>
      `<li class="${p.ok ? 'ok' : 'bad'}"><span class="mark" aria-hidden="true">${p.ok ? '✓' : '✗'}</span>` +
      `<span><b>${name}</b> <span class="sr-only">${p.ok ? 'holds' : 'violated'}</span></span>` +
      `<span class="what">${p.ok ? what : esc(p.violation)}</span>` +
      `<span class="count">${p.ok ? 'holds' : 'VIOLATED'} · ${p.checks.toLocaleString('en')} checks</span></li>`).join('');
    const st = snap.stats;
    const stats = `${st.steps.toLocaleString('en')} events · ${st.sent.toLocaleString('en')} messages sent, ` +
      `${(st.dropped + st.cut).toLocaleString('en')} lost · ${st.leaders} leaders elected · ${st.writes} writes`;
    const sEl = $('safety');
    if (sEl.dataset.k !== html + stats) {
      sEl.dataset.k = html + stats;
      sEl.innerHTML = html;
      $('stats').textContent = stats;
    }
    const counts = {};
    for (const m of snap.messages) {
      const k = (m.lost ? 'lost ' : '') + (KIND_NAME[m.kind] || m.kind);
      counts[k] = (counts[k] || 0) + 1;
    }
    $('inflight').textContent = snap.messages.length
      ? 'In flight: ' + Object.entries(counts).map(([k, v]) => `${v} ${k}`).join(', ')
      : 'No messages in flight.';
  }

  // ---- timeline ----

  function fmt(t) {
    return (t / 1000).toFixed(3) + ' s';
  }
  function addEvents(evs) {
    if (!evs || !evs.length) return;
    const ol = $('events');
    const frag = document.createDocumentFragment();
    for (const e of evs) {
      const li = document.createElement('li');
      li.innerHTML = `<time>${fmt(e.t)}</time><span class="${e.kind}">${esc(e.text)}</span>`;
      frag.prepend(li);
      if (e.kind === 'leader' || e.kind === 'violation') $('announce').textContent = e.text;
    }
    ol.prepend(frag);
    while (ol.children.length > 300) ol.lastChild.remove();
  }

  // ---- controls ----

  function crashOrRestart(id) {
    const nd = snap.nodes.find((x) => x.id === id);
    call({ op: nd.up ? 'crash' : 'restart', node: id });
    refresh();
  }

  function fillPartitions() {
    const n = snap.nodes.length;
    const ids = snap.nodes.map((x) => x.id);
    const sel = $('partition');
    const opts = [['heal', 'Connected']];
    opts.push(['leader', 'Isolate the current leader']);
    opts.push(['leader+1', 'Leader and one follower apart']);
    const half = Math.floor(n / 2);
    const show = (g) => g.map((x) => 'n' + x).join(' ');
    const add = (groups) => opts.push([JSON.stringify(groups), groups.map(show).join(' | ')]);
    add([ids.slice(0, half), ids.slice(half)]);
    add([ids.slice(0, n - half), ids.slice(n - half)]);
    if (n >= 3) {
      const t = Math.ceil(n / 3);
      add([ids.slice(0, t), ids.slice(t, 2 * t), ids.slice(2 * t)].filter((g) => g.length));
    }
    sel.innerHTML = opts.map(([v, t]) => `<option value="${esc(v)}">${esc(t)}</option>`).join('');
  }

  function applyPartition() {
    const v = $('partition').value;
    const ids = snap.nodes.map((x) => x.id);
    if (v === 'heal') { call({ op: 'heal' }); refresh(); return; }
    let groups;
    if (v === 'leader' || v === 'leader+1') {
      const l = snap.leader;
      if (!l) {
        addEvents([{ t: snap.now, kind: 'reject', text: 'no leader to isolate right now' }]);
        $('partition').value = 'heal';
        return;
      }
      const side = [l];
      if (v === 'leader+1') side.push(ids.find((x) => x !== l));
      groups = [side, ids.filter((x) => !side.includes(x))];
    } else {
      groups = JSON.parse(v);
    }
    call({ op: 'partition', groups });
    refresh();
  }

  function setPlaying(on) {
    playing = on;
    const b = $('play');
    b.setAttribute('aria-pressed', String(on));
    b.textContent = on ? 'Pause' : 'Play';
    if (on) { lastFrame = 0; requestAnimationFrame(frame); }
  }

  function frame(ts) {
    if (!playing) return;
    if (lastFrame) {
      acc += Math.min(100, ts - lastFrame) * speed;
      const whole = Math.floor(acc);
      if (whole >= 1) {
        acc -= whole;
        call({ op: 'advance', ms: whole });
        renderPanels();
      }
      render();
    }
    lastFrame = ts;
    requestAnimationFrame(frame);
  }

  function refresh() {
    acc = 0;
    render();
    renderPanels();
  }

  function reset() {
    const seed = Math.max(1, Math.min(999999999, parseInt($('seed').value, 10) || 1));
    $('seed').value = seed;
    const nodes = parseInt($('count').value, 10) || 5;
    $('events').textContent = '';
    call({ op: 'create', seed, nodes });
    call({ op: 'wipe_disk', on: $('wipe').checked });
    build();
    refresh();
    const u = new URL(location.href);
    u.searchParams.set('seed', seed);
    u.searchParams.set('nodes', nodes);
    history.replaceState(null, '', u);
  }

  function wire() {
    $('play').addEventListener('click', () => setPlaying(!playing));
    $('step').addEventListener('click', () => { setPlaying(false); call({ op: 'next' }); refresh(); });
    $('plus').addEventListener('click', () => { call({ op: 'advance', ms: 100 }); refresh(); });
    $('speed').addEventListener('change', (e) => { speed = parseFloat(e.target.value); });
    $('partition').addEventListener('change', applyPartition);
    $('drop').addEventListener('change', (e) => { call({ op: 'drop_rate', p: parseFloat(e.target.value) }); refresh(); });
    $('wipe').addEventListener('change', (e) => { call({ op: 'wipe_disk', on: e.target.checked }); $('breakhint').hidden = !e.target.checked; refresh(); });
    $('writeform').addEventListener('submit', (e) => {
      e.preventDefault();
      const key = $('wkey').value.trim() || 'x';
      const value = $('wval').value.trim() || '1';
      call({ op: 'write', key, value });
      const num = parseInt(value, 10);
      if (String(num) === value) $('wval').value = String(num + 1);
      refresh();
    });
    $('resetform').addEventListener('submit', (e) => { e.preventDefault(); setPlaying(false); reset(); if (!reduced) setPlaying(true); });
    narrow.addEventListener('change', () => { rowEls.forEach((r) => (r.key = '')); renderPanels(); });
  }

  async function main() {
    try {
      await load();
    } catch (e) {
      $('clock').textContent = 'Could not load the WebAssembly engine.';
      throw e;
    }
    const q = new URLSearchParams(location.search);
    if (q.get('seed')) $('seed').value = q.get('seed');
    if (['3', '5', '7'].includes(q.get('nodes'))) $('count').value = q.get('nodes');
    if (q.get('speed') && [...$('speed').options].some((o) => o.value === q.get('speed'))) $('speed').value = q.get('speed');
    speed = parseFloat($('speed').value);
    wire();
    reset();
    if (!reduced && !q.has('paused')) setPlaying(true);
    window.raftLab = { call: (r) => { const s = call(r); refresh(); return s; }, get snapshot() { return snap; }, setPlaying };
  }

  main();
})();
