// Plays a topology refactoring plan. The engine (refactor.wasm) applies each typed
// operation, checks the invariants and lays the graph out; this file only draws and animates.
// ?step=<n> opens on step n without autoplay.
(() => {
  'use strict';

  const NS = 'http://www.w3.org/2000/svg';
  const $ = (id) => document.getElementById(id);
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const DUR = 850;

  const ui = {
    svg: $('rf-svg'), scroll: $('rf-scroll'), prev: $('rf-prev'), next: $('rf-next'), play: $('rf-play'),
    count: $('rf-count'), steps: $('rf-steps'), card: $('rf-card'), op: $('rf-op'), title: $('rf-title'),
    story: $('rf-story'), verdict: $('rf-verdict'), checks: $('rf-checks'), diff: $('rf-diff'),
    live: $('rf-live'), detail: $('rf-detail'), detailBody: $('rf-detail-body'), findings: $('rf-findings'),
  };

  let out = null;          // engine output
  let frames = [];         // [baseline, step 1, ...]
  let cur = -1;
  let playing = false;
  let playTimer = 0;
  let tickTimers = [];
  let anim = null;         // running transition
  let selected = null;
  const names = new Map(); // system id -> latest name
  const kin = new Map();   // system id -> ids it was split from / merged into (both ways)
  const nodeEls = new Map();
  const edgeEls = new Map();
  let pos = new Map();     // id -> {x, y, o} as drawn now
  let gEdges, gNodes, NW, NH;

  const el = (tag, attrs = {}, parent) => {
    const e = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
    if (parent) parent.appendChild(e);
    return e;
  };
  const h = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  };
  let frameNames = new Map();
  const nm = (id) => frameNames.get(id) || names.get(id) || id;

  // ---- engine ----

  async function engine() {
    const [buf, input] = await Promise.all([
      fetch('refactor.wasm').then((r) => { if (!r.ok) throw new Error('refactor.wasm: ' + r.status); return r.arrayBuffer(); }),
      fetch('refactor-data.json').then((r) => { if (!r.ok) throw new Error('refactor-data.json: ' + r.status); return r.text(); }),
    ]);
    const { instance } = await WebAssembly.instantiate(buf, {});
    const x = instance.exports;
    const bytes = new TextEncoder().encode(input);
    const p = x.alloc(bytes.length);
    new Uint8Array(x.memory.buffer, p, bytes.length).set(bytes);
    const r = x.run(p, bytes.length);
    x.dealloc(p, bytes.length);
    const len = new DataView(x.memory.buffer).getUint32(r, true);
    const json = new TextDecoder().decode(new Uint8Array(x.memory.buffer, r + 4, len).slice());
    x.dealloc(r, len + 4);
    const res = JSON.parse(json);
    if (res.error) throw new Error(res.error);
    return res;
  }

  // ---- static scene ----

  function scene() {
    const f = out.frame;
    NW = f.node_w; NH = f.node_h;
    ui.svg.setAttribute('viewBox', `0 0 ${f.width} ${f.height}`);
    const defs = el('defs', {}, ui.svg);
    for (const k of ['build', 'runtime', 'contract', 'semantic', 'added', 'warn', 'bad', 'gone']) {
      const m = el('marker', { id: 'rf-a-' + k, class: 'rf-arrow a-' + k, viewBox: '0 0 10 10', refX: '9', refY: '5', markerWidth: '7', markerHeight: '7', orient: 'auto-start-reverse' }, defs);
      el('path', { d: 'M0 1 L10 5 L0 9 z' }, m);
    }
    const bands = el('g', { class: 'rf-bands' }, ui.svg);
    for (const r of f.rows) {
      el('rect', { class: 'rf-band' + (r.foundation ? ' foundation' : ''), x: 4, y: r.top, width: f.width - 8, height: r.height, rx: 8 }, bands);
      el('text', { class: 'rf-band-label', x: 14, y: r.top + 16 }, bands).textContent = r.name + (r.foundation ? ' · foundation' : '');
    }
    gEdges = el('g', { class: 'rf-edges' }, ui.svg);
    gNodes = el('g', { class: 'rf-nodes' }, ui.svg);
  }

  function wrap(name) {
    const words = name.split(' ');
    if (name.length <= 10 || words.length === 1) return [name];
    let best = [name], score = Infinity;
    for (let i = 1; i < words.length; i++) {
      const a = words.slice(0, i).join(' '), b = words.slice(i).join(' ');
      const s = Math.max(a.length, b.length);
      if (s < score) { score = s; best = [a, b]; }
    }
    return best;
  }

  function makeNode(n) {
    const g = el('g', { class: 'rf-node', tabindex: '0', 'data-id': n.id }, gNodes);
    el('rect', { x: -NW / 2, y: -NH / 2, width: NW, height: NH, rx: 7 }, g);
    el('circle', { class: 'rf-dot', cx: -NW / 2 + 10, cy: 0, r: 3.6 }, g);
    const t = el('text', { x: -NW / 2 + 19, y: 0 }, g);
    const tip = el('title', {}, g);
    g.addEventListener('click', () => select(n.id));
    g.addEventListener('focus', () => select(n.id));
    g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); select(n.id); } });
    const rec = { g, t, tip, node: n };
    nodeEls.set(n.id, rec);
    return rec;
  }

  function fillNode(rec, n) {
    rec.node = n;
    const lines = wrap(n.name);
    if (rec.t.dataset.name !== n.name) {
      rec.t.textContent = '';
      lines.forEach((line, i) => {
        const s = el('tspan', { x: -NW / 2 + 19, dy: i === 0 ? (lines.length === 1 ? '0.35em' : '-0.25em') : '1.15em' }, rec.t);
        s.textContent = line;
      });
      rec.t.dataset.name = n.name;
    }
    rec.tip.textContent = `${n.name}: ${n.kind}, ${n.layer} layer, ${n.lifecycle}. ${n.purpose}`;
    rec.g.setAttribute('aria-label', `${n.name}, ${n.kind}, ${n.layer} layer, ${n.lifecycle}`);
  }

  // ---- geometry ----

  const lerp = (a, b, k) => a + (b - a) * k;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const typeOff = { build_depends_on: 0, uses_contract: -5, runtime_calls: 5, subscribes_event: 5, realizes: 9 };

  function pathD(s, t, type) {
    const hw = NW / 2, hh = NH / 2, off = typeOff[type] || 0;
    const dx = t.x - s.x, dy = t.y - s.y;
    if (Math.abs(dy) < 1) {
      const dir = Math.sign(dx) || 1;
      const sx = s.x + dir * hw * 0.45 + off, tx = t.x - dir * hw * 0.45 + off;
      const y = s.y - hh, lift = 22 + Math.abs(dx) * 0.1;
      return `M${sx.toFixed(1)} ${y} C${sx.toFixed(1)} ${(y - lift).toFixed(1)} ${tx.toFixed(1)} ${(y - lift).toFixed(1)} ${tx.toFixed(1)} ${y}`;
    }
    const down = dy > 0;
    const sy = s.y + (down ? hh : -hh), ty = t.y + (down ? -hh : hh);
    const sx = s.x + clamp(dx * 0.12, -hw * 0.7, hw * 0.7) + off;
    const tx = t.x + clamp(-dx * 0.12, -hw * 0.7, hw * 0.7) + off;
    const my = (sy + ty) / 2;
    return `M${sx.toFixed(1)} ${sy.toFixed(1)} C${sx.toFixed(1)} ${my.toFixed(1)} ${tx.toFixed(1)} ${my.toFixed(1)} ${tx.toFixed(1)} ${ty.toFixed(1)}`;
  }

  // ---- transitions ----

  function relatives(id) { return kin.get(id) || []; }
  function centre(ids, map) {
    const ps = ids.map((i) => map.get(i)).filter(Boolean);
    if (!ps.length) return null;
    return { x: ps.reduce((a, p) => a + p.x, 0) / ps.length, y: ps.reduce((a, p) => a + p.y, 0) / ps.length };
  }

  function finish() {
    if (!anim) return;
    cancelAnimationFrame(anim.raf);
    anim.draw(1);
    anim.done();
    anim = null;
  }

  function show(frame) {
    finish();
    const g = frame.graph;
    const target = new Map(g.nodes.map((n) => [n.id, n]));
    const from = new Map(), to = new Map();

    for (const [id, p] of pos) from.set(id, { ...p });
    for (const n of g.nodes) {
      if (!nodeEls.has(n.id)) {
        makeNode(n);
        const c = centre(relatives(n.id), pos) || { x: n.x, y: n.y };
        from.set(n.id, { x: c.x, y: c.y, o: 0 });
      }
      fillNode(nodeEls.get(n.id), n);
      to.set(n.id, { x: n.x, y: n.y, o: 1 });
    }
    const exiting = [];
    for (const id of pos.keys()) {
      if (target.has(id)) continue;
      const c = centre(relatives(id), target) || pos.get(id);
      to.set(id, { x: c.x, y: c.y, o: 0 });
      exiting.push(id);
    }

    // edges: keep, add, remove; an added edge that shares source or target and type with a
    // removed one is the same dependency rewired, and slides from the old ends to the new ones
    const tEdges = new Map(g.edges.map((e) => [e.id, e]));
    const removed = [...edgeEls.keys()].filter((id) => !tEdges.has(id)).map((id) => edgeEls.get(id));
    const pool = removed.slice();
    const morph = new Map();
    for (const e of g.edges) {
      if (edgeEls.has(e.id)) { edgeEls.get(e.id).edge = e; continue; }
      let k = pool.findIndex((r) => r.edge.type === e.type && r.edge.source === e.source);
      if (k < 0) k = pool.findIndex((r) => r.edge.type === e.type && r.edge.target === e.target);
      const path = el('path', { class: 'rf-edge' }, gEdges);
      const rec = { path, edge: e, fadeIn: k < 0 };
      if (k >= 0) {
        const r = pool.splice(k, 1)[0];
        rec.was = r.edge;
        r.path.remove();
        edgeEls.delete(r.edge.id);
      }
      edgeEls.set(e.id, rec);
      morph.set(e.id, rec);
    }
    const fading = pool;
    for (const r of fading) { edgeEls.delete(r.edge.id); r.path.setAttribute('class', 'rf-edge is-gone'); r.path.setAttribute('marker-end', 'url(#rf-a-gone)'); }

    decorate(frame);

    const now = new Map();
    const draw = (k) => {
      for (const [id, b] of to) {
        const a = from.get(id) || b;
        const p = { x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k), o: lerp(a.o, b.o, k) };
        now.set(id, p);
        const rec = nodeEls.get(id);
        if (rec) {
          rec.g.setAttribute('transform', `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})`);
          rec.g.style.opacity = p.o >= 0.999 ? '' : p.o.toFixed(3);
        }
      }
      for (const [, rec] of edgeEls) {
        const e = rec.edge;
        let s = now.get(e.source), t = now.get(e.target);
        if (!s || !t) continue;
        if (rec.was && k < 1) {
          const s0 = now.get(rec.was.source) || s, t0 = now.get(rec.was.target) || t;
          s = { x: lerp(s0.x, s.x, k), y: lerp(s0.y, s.y, k) };
          t = { x: lerp(t0.x, t.x, k), y: lerp(t0.y, t.y, k) };
        }
        rec.path.setAttribute('d', pathD(s, t, e.type));
        rec.path.style.opacity = rec.fadeIn && k < 1 ? k.toFixed(3) : '';
      }
      for (const r of fading) {
        const s = now.get(r.edge.source), t = now.get(r.edge.target);
        if (s && t) r.path.setAttribute('d', pathD(s, t, r.edge.type));
        r.path.style.opacity = (1 - k).toFixed(3);
      }
    };
    const done = () => {
      for (const id of exiting) { nodeEls.get(id)?.g.remove(); nodeEls.delete(id); }
      for (const r of fading) r.path.remove();
      for (const rec of edgeEls.values()) { rec.was = null; rec.fadeIn = false; rec.path.style.opacity = ''; }
      pos = new Map(g.nodes.map((n) => [n.id, { x: n.x, y: n.y, o: 1 }]));
    };

    const first = from.size === 0 || pos.size === 0;
    if (reduced.matches || first) {
      draw(1); done();
      return;
    }
    const t0 = performance.now();
    anim = { draw, done, raf: 0 };
    const tick = (t) => {
      const u = Math.min(1, (t - t0) / DUR);
      const k = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
      draw(k);
      if (u < 1) anim.raf = requestAnimationFrame(tick);
      else { done(); anim = null; }
    };
    anim.raf = requestAnimationFrame(tick);
  }

  // classes for diff and violations
  function decorate(frame) {
    const bad = new Set(), warn = new Set(), badE = new Set(), warnE = new Set();
    for (const c of frame.checks) for (const v of c.violations) {
      v.nodes.forEach((n) => (v.new ? bad : warn).add(n));
      v.edges.forEach((e) => (v.new ? badE : warnE).add(e));
    }
    const d = frame.diff;
    const added = new Set(d ? d.nodes_added.map((n) => n.id) : []);
    const changed = new Set(d ? d.nodes_changed.map((c) => c.id) : []);
    const addedE = new Set(d ? d.edges_added : []);
    for (const [id, rec] of nodeEls) {
      const n = rec.node;
      const cls = ['rf-node', 'lc-' + n.lifecycle];
      if (bad.has(id)) cls.push('is-bad');
      else if (warn.has(id)) cls.push('is-warn');
      else if (added.has(id)) cls.push('is-added');
      else if (changed.has(id)) cls.push('is-changed');
      if (id === selected) cls.push('is-selected');
      rec.g.setAttribute('class', cls.join(' '));
    }
    const move = !reduced.matches;
    for (const [id, rec] of edgeEls) {
      const e = rec.edge;
      let k = 'p-' + e.projection, m = e.projection;
      if (badE.has(id)) { k += ' is-bad' + (move ? ' animate' : ''); m = 'bad'; }
      else if (warnE.has(id)) { k += ' is-warn'; m = 'warn'; }
      else if (addedE.has(id)) { k += ' is-added'; m = 'added'; }
      if (selected && (e.source === selected || e.target === selected)) k += ' is-hot';
      rec.path.setAttribute('class', 'rf-edge ' + k);
      rec.path.setAttribute('marker-end', `url(#rf-a-${m})`);
      let tip = rec.path.firstChild;
      if (!tip) tip = el('title', {}, rec.path);
      tip.textContent = edgeText(e);
    }
    ui.svg.classList.toggle('is-rejected', !frame.accepted);
    ui.svg.classList.toggle('is-focus', !!selected && frame.accepted);
  }

  const typeWord = { build_depends_on: 'builds against', runtime_calls: 'calls', uses_contract: 'uses', subscribes_event: 'subscribes to', realizes: 'realizes' };
  function edgeText(e) {
    const c = e.contract ? ` (${e.contract})` : '';
    return `${nm(e.source)} ${typeWord[e.type] || e.type} ${nm(e.target)}${c}`;
  }
  function edgeFromId(id) {
    const [source, type, target, contract] = id.split('|');
    return { source, type, target, contract: contract || null };
  }

  // ---- side panels ----

  const statusWord = { pass: 'holds', baseline: 'known', fixed: 'resolved', new: 'new violation', pending: 'checking' };
  const statusIcon = { pass: '✓', fixed: '✓', baseline: '!', new: '✕', pending: '' };

  function buildChecks() {
    ui.checks.textContent = '';
    for (const inv of out.invariants) {
      const li = h('li', 's-pending');
      li.dataset.id = inv.id;
      li.title = inv.explain;
      const row = h('div', 'rf-check-row');
      row.append(h('span', 'ic', ''), h('span', 't', inv.title), h('span', 'st', ': ' + statusWord.pending));
      li.appendChild(row);
      ui.checks.appendChild(li);
    }
  }

  // fixed, baseline and new say their state in words; the words take their room at once, so the
  // chips do not reflow while they tick
  const worded = (c) => c.status === 'fixed' || c.status === 'baseline' || c.status === 'new';

  function setCheck(li, c, animate) {
    li.className = 's-' + c.status + (worded(c) ? ' worded' : '') + (animate ? ' tick' : '');
    li.querySelector('.ic').textContent = statusIcon[c.status];
    li.querySelector('.st').textContent = ': ' + statusWord[c.status];
    for (const v of c.violations) ui.findings.appendChild(h('li', v.new ? 'new' : 'known', v.message));
    for (const r of c.resolved) ui.findings.appendChild(h('li', 'res', r));
  }

  function tickChecks(frame) {
    tickTimers.forEach(clearTimeout);
    tickTimers = [];
    ui.findings.textContent = '';
    const lis = [...ui.checks.children];
    const byId = new Map(frame.checks.map((c) => [c.id, c]));
    if (reduced.matches) { lis.forEach((li) => setCheck(li, byId.get(li.dataset.id), false)); return; }
    lis.forEach((li) => {
      const c = byId.get(li.dataset.id);
      li.className = 's-pending' + (worded(c) ? ' worded' : '');
      li.querySelector('.ic').textContent = '';
      li.querySelector('.st').textContent = ': ' + (worded(c) ? statusWord[c.status] : statusWord.pending);
    });
    lis.forEach((li, i) => {
      tickTimers.push(setTimeout(() => setCheck(li, byId.get(li.dataset.id), true), 350 + i * 85));
    });
  }


  function diffPanel(frame) {
    ui.diff.textContent = '';
    const d = frame.diff;
    if (!d) { ui.diff.appendChild(h('p', '', 'The starting topology. Known violations are marked amber.')); return; }
    if (!frame.accepted) ui.diff.appendChild(h('p', 'note', 'Attempted change, not applied.'));
    const ul = h('ul');
    const item = (cls, mark, text) => { const li = h('li', cls); li.append(h('span', 'm', mark), h('span', '', text)); ul.appendChild(li); };
    for (const n of d.nodes_added) item('add', '+', `${nm(n.id)}${n.with.length ? ' (from ' + n.with.map(nm).join(', ') + ')' : ''}`);
    for (const n of d.nodes_removed) item('del', '−', `${nm(n.id)}${n.with.length ? ' (into ' + n.with.map(nm).join(', ') + ')' : ''}`);
    for (const c of d.nodes_changed) item('chg', '~', `${nm(c.id)}: ${c.field} ${c.from || '∅'} → ${c.to || '∅'}`);
    for (const e of d.edges_added) item('add', '+', edgeText(edgeFromId(e)));
    for (const e of d.edges_removed) item('del', '−', edgeText(edgeFromId(e)));
    if (!ul.children.length) ui.diff.appendChild(h('p', '', 'Nothing changed.'));
    else ui.diff.appendChild(ul);
  }

  function select(id) {
    selected = id;
    const rec = nodeEls.get(id);
    if (!rec) return;
    const n = rec.node;
    const b = ui.detailBody;
    b.textContent = '';
    const p = h('p');
    p.append(h('b', '', n.name), document.createTextNode(` — ${n.purpose}`));
    const dl = h('dl');
    const row = (k, v) => { if (!v) return; dl.append(h('dt', '', k), h('dd', '', v)); };
    row('kind', n.kind);
    row('layer', n.layer);
    row('lifecycle', n.lifecycle);
    row('owns', n.owns.join(', '));
    row('excludes', n.excludes.join(', '));
    row('contracts', n.contracts.join(', '));
    b.append(p, dl);
    decorate(frames[cur]);
  }

  // ---- navigation ----

  function stepButtons() {
    ui.steps.textContent = '';
    frames.forEach((f, i) => {
      const li = h('li');
      const b = h('button');
      b.type = 'button';
      b.append(h('b', '', String(i)), document.createTextNode(i === 0 ? 'Baseline' : f.title));
      if (!f.accepted) { b.classList.add('is-rejected'); b.append(h('span', 'rf-rej', ' rejected')); }
      b.addEventListener('click', () => { pause(); go(i); });
      li.appendChild(b);
      ui.steps.appendChild(li);
    });
  }

  function go(i) {
    i = clamp(i, 0, frames.length - 1);
    if (i === cur) return;
    cur = i;
    const f = frames[i];
    frameNames = new Map(f.graph.nodes.map((n) => [n.id, n.name]));
    [...ui.steps.querySelectorAll('button')].forEach((b, k) => {
      if (k === i) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
    });
    ui.count.textContent = i === 0 ? `Baseline · ${frames.length - 1} steps` : `Step ${i} of ${frames.length - 1}`;
    ui.prev.disabled = i === 0;
    ui.next.disabled = i === frames.length - 1;
    ui.card.classList.toggle('is-rejected', !f.accepted);
    ui.op.textContent = i === 0 ? `${out.ecosystem.name}: ${f.graph.nodes.length} systems, ${f.graph.edges.length} edges` : f.op_text;
    ui.title.textContent = i === 0 ? 'Where Kestrel starts' : f.title;
    ui.story.textContent = f.story;
    ui.verdict.textContent = f.verdict;
    ui.verdict.className = 'rf-verdict ' + (f.accepted ? 'ok' : 'bad');
    if (selected && !f.graph.nodes.some((n) => n.id === selected)) { selected = null; ui.detailBody.textContent = ''; ui.detailBody.appendChild(h('p', 'rf-hint', 'Select a system in the graph to see its boundaries and contracts.')); }
    show(f);
    tickChecks(f);
    diffPanel(f);
    ui.live.textContent = `${i === 0 ? 'Baseline' : 'Step ' + i}: ${i === 0 ? '' : f.title + '. '}${f.verdict}`;
    focusChange(f);
    ui.svg.dataset.step = String(i);
  }

  // on a narrow screen the graph scrolls sideways: bring the step's change into view
  function focusChange(f) {
    const sc = ui.scroll;
    if (sc.scrollWidth <= sc.clientWidth + 2) return;
    const ids = new Set();
    for (const c of f.checks) for (const v of c.violations) if (v.new) v.nodes.forEach((n) => ids.add(n));
    if (!ids.size && f.diff) {
      f.diff.nodes_added.forEach((n) => ids.add(n.id));
      f.diff.nodes_changed.forEach((n) => ids.add(n.id));
    }
    const xs = f.graph.nodes.filter((n) => ids.has(n.id)).map((n) => n.x);
    if (!xs.length) return;
    const scale = sc.scrollWidth / out.frame.width;
    const mid = (Math.min(...xs) + Math.max(...xs)) / 2 * scale;
    sc.scrollTo({ left: Math.max(0, mid - sc.clientWidth / 2), behavior: reduced.matches ? 'auto' : 'smooth' });
  }

  function dwell(f) { return f.accepted ? 4200 : 6500; }
  function schedule() {
    clearTimeout(playTimer);
    if (!playing) return;
    if (cur >= frames.length - 1) { pause(); return; }
    playTimer = setTimeout(() => { go(cur + 1); schedule(); }, dwell(frames[cur]));
  }
  function play() {
    if (cur >= frames.length - 1) go(0);
    playing = true;
    ui.play.setAttribute('aria-pressed', 'true');
    ui.play.querySelector('.rf-play-label').textContent = 'Pause';
    schedule();
  }
  function pause() {
    playing = false;
    clearTimeout(playTimer);
    ui.play.setAttribute('aria-pressed', 'false');
    ui.play.querySelector('.rf-play-label').textContent = 'Play';
  }

  function wire() {
    ui.prev.addEventListener('click', () => { pause(); go(cur - 1); });
    ui.next.addEventListener('click', () => { pause(); go(cur + 1); });
    ui.play.addEventListener('click', () => (playing ? pause() : play()));
    document.addEventListener('keydown', (e) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      const t = e.target;
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
      if (e.key === 'ArrowRight') { e.preventDefault(); pause(); go(cur + 1); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); pause(); go(cur - 1); }
      else if (e.key === 'Home') { e.preventDefault(); pause(); go(0); }
      else if (e.key === 'End') { e.preventDefault(); pause(); go(frames.length - 1); }
    });
    reduced.addEventListener?.('change', () => { if (frames[cur]) { decorate(frames[cur]); tickChecks(frames[cur]); } });
  }

  async function main() {
    try {
      out = await engine();
    } catch (err) {
      ui.count.textContent = '';
      ui.story.textContent = 'The engine did not load: ' + err.message;
      ui.story.className = 'rf-error';
      document.querySelector('.rf-stage').removeAttribute('aria-busy');
      return;
    }
    frames = [{ title: 'Baseline', story: out.summary, accepted: true, graph: out.initial.graph, checks: out.initial.checks, verdict: out.initial.verdict, diff: null }]
      .concat(out.steps);
    for (const f of frames) for (const n of f.graph.nodes) names.set(n.id, n.name);
    for (const s of out.steps) if (s.accepted) for (const n of s.graph.nodes) names.set(n.id, n.name);
    for (const s of out.steps) for (const n of s.diff.nodes_added) for (const p of n.with) {
      kin.set(n.id, [...(kin.get(n.id) || []), p]);
      kin.set(p, [...(kin.get(p) || []), n.id]);
    }
    scene();
    buildChecks();
    stepButtons();
    wire();
    const q = new URLSearchParams(location.search);
    const at = q.has('step') ? parseInt(q.get('step'), 10) || 0 : 0;
    go(at);
    document.querySelector('.rf-stage').removeAttribute('aria-busy');
    if (!q.has('step') && !reduced.matches) setTimeout(() => { if (cur === 0 && !playing) play(); }, 1500);
  }

  main();
})();
