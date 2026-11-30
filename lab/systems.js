// Runs the model documents in the browser with the same engine the command line uses
// (compiled to WebAssembly), and draws the topology, the plots, the KPIs and the expected
// results. `?doc=<id>&scenario=<id>&t=<minute>` opens a given state without playing.
(async () => {
  const DOCS = [
    { id: "mitochondrion", tab: "Mitochondrion" },
    { id: "body", tab: "Body: energy supply" },
    { id: "energy", tab: "Meal to mitochondrion" },
  ];
  const $ = (s) => document.querySelector(s);
  const svgNS = "http://www.w3.org/2000/svg";
  const el = (tag, attrs = {}, text) => {
    const e = document.createElementNS(svgNS, tag);
    for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
    if (text !== undefined) e.textContent = text;
    return e;
  };
  const params = new URLSearchParams(location.search);
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

  const bytes = await (await fetch("sim.wasm")).arrayBuffer();
  const { instance } = await WebAssembly.instantiate(bytes, {});
  const ex = instance.exports;
  function simulate(doc, scenario, set) {
    const enc = new TextEncoder().encode(JSON.stringify({ doc, scenario, set }));
    const p = ex.alloc(enc.length);
    new Uint8Array(ex.memory.buffer, p, enc.length).set(enc);
    const r = ex.run(p, enc.length);
    ex.dealloc(p, enc.length);
    const len = new DataView(ex.memory.buffer).getUint32(r, true);
    const text = new TextDecoder().decode(new Uint8Array(ex.memory.buffer, r + 4, len));
    ex.dealloc(r, len + 4);
    return JSON.parse(text);
  }

  const store = {};
  await Promise.all(DOCS.map(async (d) => { store[d.id] = await (await fetch(`models/${d.id}.json`)).json(); }));

  let state = { doc: null, scenario: null, overrides: {}, run: null, t: 0, playing: false };
  const q = (model, name) => (state.doc.qualified ? `${model}.${name}` : name);

  const fmt = (v) => {
    if (v === null || v === undefined || Number.isNaN(v)) return "never";
    const a = Math.abs(v);
    if (a === 0) return "0";
    if (a >= 1000) return v.toFixed(0);
    if (a >= 10) return v.toFixed(1);
    if (a >= 0.1) return v.toFixed(3).replace(/0+$/, "").replace(/\.$/, "");
    return v.toExponential(1);
  };

  // tabs
  const tabs = $(".tabs");
  for (const d of DOCS) {
    const b = document.createElement("button");
    b.type = "button";
    b.setAttribute("role", "tab");
    const topics = [...new Set(store[d.id].doc.scenarios.map((s) => s.title.split(/[,:]/)[0].trim()))].join(" · ");
    const name = document.createElement("span");
    name.textContent = d.tab;
    const sub = document.createElement("small");
    sub.textContent = topics;
    b.append(name, sub);
    b.dataset.doc = d.id;
    b.addEventListener("click", () => openDoc(d.id));
    tabs.append(b);
  }

  function openDoc(id, scenario) {
    state.doc = store[id].doc;
    state.reference = store[id].reference;
    for (const b of tabs.children) b.setAttribute("aria-selected", String(b.dataset.doc === id));
    $(".doc-title").textContent = state.doc.title;
    $(".doc-summary").textContent = state.doc.summary;
    const sc = $(".scenarios");
    sc.replaceChildren();
    for (const s of state.doc.scenarios) {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = s.title;
      b.dataset.scenario = s.id;
      b.addEventListener("click", () => openScenario(s.id));
      sc.append(b);
    }
    drawSources();
    openScenario(scenario || state.doc.scenarios[0].id);
  }

  function openScenario(id) {
    state.scenario = state.doc.scenarios.find((s) => s.id === id);
    state.overrides = {};
    for (const b of $(".scenarios").children) b.setAttribute("aria-pressed", String(b.dataset.scenario === id));
    $(".scenario-summary").textContent = state.scenario.summary;
    drawControls();
    rerun();
  }

  function rerun() {
    const r = simulate(state.doc, state.scenario.id, state.overrides);
    if (r.error) {
      $(".parity").textContent = `Engine error: ${r.error}`;
      return;
    }
    state.run = r;
    const scrub = $(".scrub");
    scrub.min = r.t[0];
    scrub.max = r.t[r.t.length - 1];
    scrub.step = r.t[1] - r.t[0];
    if (state.t < r.t[0] || state.t > r.t[r.t.length - 1]) state.t = r.t[0];
    drawDiagram();
    drawPlots();
    drawResults();
    setTime(state.t);
  }

  // ---- topology diagram ----
  const width = () => (state.doc.models.length > 1 ? 190 : 100);
  function layout() {
    const models = state.doc.models;
    const nodes = [];
    models.forEach((m, mi) => {
      const span = width() / models.length;
      for (const s of m.systems) {
        const [x, y] = s.at || [50, 50];
        nodes.push({ key: `${m.model}/${s.id}`, model: m.model, sys: s, x: mi * span + (x / 100) * (span - 6) + 3, y: 8 + (y / 100) * 84 });
      }
    });
    return nodes;
  }

  function drawDiagram() {
    const svg = $(".diagram svg");
    svg.replaceChildren();
    svg.setAttribute("viewBox", `0 0 ${width()} 100`);
    const nodes = layout();
    const at = Object.fromEntries(nodes.map((n) => [n.key, n]));
    state.edges = [];
    state.nodes = [];
    const models = state.doc.models;
    if (models.length > 1) {
      models.forEach((m, mi) => svg.append(el("text", { class: "panel-label", x: mi * (width() / models.length) + 2, y: 4 }, m.title)));
      for (let i = 1; i < models.length; i++) svg.append(el("line", { class: "divider", x1: i * (width() / models.length), y1: 2, x2: i * (width() / models.length), y2: 98 }));
    }
    const edgeLayer = el("g");
    const nodeLayer = el("g");
    svg.append(edgeLayer, nodeLayer);
    const curve = (a, b, bend = 0.12) => {
      const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      const dx = b.x - a.x, dy = b.y - a.y;
      return `M${a.x} ${a.y} Q${mx - dy * bend} ${my + dx * bend} ${b.x} ${b.y}`;
    };
    for (const m of models) {
      for (const c of m.contracts) {
        const a = at[`${m.model}/${c.from}`], b = at[`${m.model}/${c.to}`];
        if (!a || !b) continue;
        const path = el("path", { class: "edge", d: curve(a, b) });
        const title = el("title", {}, `${c.carries}: ${a.sys.name} → ${b.sys.name}`);
        path.append(title);
        edgeLayer.append(path);
        state.edges.push({ path, series: c.flow ? q(m.model, c.flow) : null });
      }
    }
    for (const l of state.doc.links || []) {
      const fm = l.from.split(".")[0], tm = l.to.split(".")[0];
      const a = at[`${fm}/${l.from_system}`], b = at[`${tm}/${l.to_system}`];
      if (!a || !b) continue;
      const path = el("path", { class: "edge link", d: curve(a, b, 0.18) });
      path.append(el("title", {}, `${l.carries}: crosses from the ${fm} topology to the ${tm} topology`));
      edgeLayer.append(path);
      const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 - 1.5 };
      edgeLayer.append(el("text", { class: "edge-label", x: mid.x, y: mid.y }, l.carries));
      state.edges.push({ path, series: l.from });
    }
    for (const n of nodes) {
      const g = el("g", { class: `sys${n.sys.activity ? "" : " passive"}`, transform: `translate(${n.x} ${n.y})` });
      g.append(el("circle", { class: "halo", r: 3.6 }), el("circle", { class: "body", r: 2.6 }));
      const words = n.sys.name.split(" ");
      const lines = words.length > 2 ? [words.slice(0, Math.ceil(words.length / 2)).join(" "), words.slice(Math.ceil(words.length / 2)).join(" ")] : [n.sys.name];
      lines.forEach((line, i) => g.append(el("text", { y: 6 + i * 2.6 }, line)));
      g.append(el("title", {}, `${n.sys.name}: ${n.sys.summary}`));
      nodeLayer.append(g);
      state.nodes.push({ g, series: n.sys.activity ? q(n.model, n.sys.activity) : null });
    }
  }

  const scale = (name) => {
    const s = state.run.series[name];
    if (!s) return null;
    let max = 0;
    for (const v of s) if (Number.isFinite(v)) max = Math.max(max, Math.abs(v));
    return { s, max };
  };

  function paintDiagram(i) {
    for (const n of state.nodes) {
      if (!n.series) continue;
      const sc = scale(n.series);
      if (!sc) continue;
      const v = sc.max > 0 ? Math.abs(sc.s[i]) / sc.max : 0;
      n.g.querySelector(".body").setAttribute("fill-opacity", (0.12 + 0.88 * v).toFixed(3));
      n.g.querySelector(".halo").setAttribute("stroke-width", (0.2 + 0.9 * v).toFixed(3));
    }
    for (const e of state.edges) {
      if (!e.series) {
        e.path.classList.add("idle");
        continue;
      }
      const sc = scale(e.series);
      const v = sc && sc.max > 0 ? Math.abs(sc.s[i]) / sc.max : 0;
      e.path.classList.toggle("idle", v < 0.02);
      e.path.classList.toggle("run", v >= 0.02 && state.playing);
      e.path.style.setProperty("--dur", `${(0.6 / Math.max(v, 0.05)).toFixed(2)}s`);
      e.path.setAttribute("stroke-opacity", (0.35 + 0.65 * v).toFixed(3));
    }
  }

  // ---- plots ----
  function drawPlots() {
    const box = $(".plots");
    box.replaceChildren();
    const r = state.run;
    const t0 = r.t[0], t1 = r.t[r.t.length - 1];
    state.cursors = [];
    for (const p of state.doc.plots) {
      const vals = p.series.flatMap((n) => r.series[n] || []).filter(Number.isFinite);
      let [lo, hi] = p.range || [Math.min(0, ...vals), Math.max(...vals) * 1.08 || 1];
      if (hi <= lo) hi = lo + 1;
      const W = 600, H = 150, L = 34, B = 16;
      const x = (t) => L + ((t - t0) / (t1 - t0)) * (W - L - 6);
      const y = (v) => 6 + (1 - (v - lo) / (hi - lo)) * (H - B - 6);
      const div = document.createElement("div");
      div.className = "plot";
      const h = document.createElement("h4");
      h.textContent = p.title;
      const u = document.createElement("span");
      u.textContent = p.unit;
      h.append(u);
      const svg = el("svg", { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": `${p.title} over time` });
      svg.append(el("line", { class: "axis", x1: L, y1: H - B, x2: W - 6, y2: H - B }), el("line", { class: "axis", x1: L, y1: 6, x2: L, y2: H - B }));
      svg.append(el("text", { x: 2, y: 12 }, fmt(hi)), el("text", { x: 2, y: H - B }, fmt(lo)));
      svg.append(el("text", { x: L, y: H - 3 }, `${fmt(t0)}`), el("text", { x: W - 40, y: H - 3 }, `${fmt(t1)} ${state.doc.time.unit}`));
      for (const e of r.events) {
        svg.append(el("line", { class: "ev", x1: x(e.at), y1: 6, x2: x(e.at), y2: H - B }));
        svg.append(el("text", { x: x(e.at) + 3, y: 16 }, e.label));
      }
      p.series.forEach((n, k) => {
        const s = r.series[n];
        if (!s) return;
        const pts = s.map((v, i) => `${x(r.t[i]).toFixed(1)},${y(Math.max(lo, Math.min(hi, v))).toFixed(1)}`).join(" ");
        svg.append(el("polyline", { class: `line s${k}`, points: pts }));
      });
      const cur = el("line", { class: "cursor", x1: L, y1: 6, x2: L, y2: H - B });
      svg.append(cur);
      state.cursors.push({ cur, x });
      div.append(h, svg);
      if (p.series.length > 1) {
        const lg = document.createElement("p");
        lg.className = "legend";
        lg.innerHTML = p.series.map((n, k) => `<i style="background:${k ? "#C27C0E" : "var(--teal)"}"></i>${n}`).join("");
        div.append(lg);
      }
      box.append(div);
    }
  }

  // ---- KPIs, expected results, parity ----
  function drawResults() {
    const r = state.run;
    const tb = $(".kpis tbody");
    tb.replaceChildren();
    for (const k of r.kpis) {
      const tr = document.createElement("tr");
      tr.innerHTML = `<td></td><td></td><td></td>`;
      tr.children[0].textContent = k.id.replaceAll("_", " ");
      const small = document.createElement("small");
      small.textContent = k.summary;
      tr.children[0].append(small);
      tr.children[1].textContent = fmt(k.value);
      tr.children[2].textContent = k.unit;
      tb.append(tr);
    }
    const gl = $(".gates");
    gl.replaceChildren();
    for (const g of r.gates) {
      const li = document.createElement("li");
      li.className = g.pass ? "pass" : "fail";
      const range = g.min !== null && g.max !== null ? `${fmt(g.min)} to ${fmt(g.max)}` : g.min !== null ? `at least ${fmt(g.min)}` : `at most ${fmt(g.max)}`;
      li.innerHTML = `<span></span> <b></b><small></small>`;
      li.children[0].textContent = `${g.pass ? "Met" : "Missed"}: ${g.kpi.replaceAll("_", " ")} ${range}, got`;
      li.children[1].textContent = fmt(g.value);
      li.children[2].textContent = g.source;
      gl.append(li);
    }
    const custom = Object.keys(state.overrides).length > 0;
    const met = r.gates.filter((g) => g.pass).length;
    const vl = $(".verdict-line");
    vl.textContent = r.gates.length ? `${met === r.gates.length ? "Met" : "Missed"}: ${met} of ${r.gates.length} expected results${custom ? " with your settings" : ""}. Details below the plots.` : "";
    vl.className = `verdict-line ${met === r.gates.length ? "pass" : "fail"}`;
    const ref = state.reference[state.scenario.id] || {};
    const same = r.kpis.filter((k) => ref[k.id] !== undefined && (ref[k.id] === k.value || (Number.isNaN(ref[k.id]) && Number.isNaN(k.value)) || (ref[k.id] === null && Number.isNaN(k.value)))).length;
    $(".parity").textContent = custom
      ? "Your settings differ from the scenario; the command-line reference does not apply."
      : `This run in your browser and the command-line run agree on ${same} of ${r.kpis.length} KPIs.`;
  }

  // ---- controls ----
  function drawControls() {
    const box = $(".controls");
    box.replaceChildren();
    const linked = new Set((state.doc.links || []).map((l) => l.to));
    for (const m of state.doc.models) {
      for (const p of [...m.inputs, ...m.parameters]) {
        if (!p.control) continue;
        const name = q(m.model, p.name);
        if (linked.has(name)) continue;
        const start = state.scenario.set[name] ?? p.value;
        const label = document.createElement("label");
        const head = document.createElement("span");
        const txt = document.createElement("span");
        txt.textContent = p.summary || p.name;
        const out = document.createElement("output");
        out.textContent = fmt(start);
        head.append(txt, out);
        const input = document.createElement("input");
        input.type = "range";
        input.min = p.control[0];
        input.max = p.control[1];
        input.step = (p.control[1] - p.control[0]) / 100;
        input.value = start;
        input.setAttribute("aria-label", `${p.name} (${p.unit || "relative"})`);
        input.addEventListener("input", () => {
          out.textContent = fmt(Number(input.value));
          state.overrides[name] = Number(input.value);
          rerun();
        });
        label.append(head, input);
        box.append(label);
      }
    }
  }

  $(".reset").addEventListener("click", () => openScenario(state.scenario.id));

  function drawSources() {
    const ul = $(".sources ul");
    ul.replaceChildren();
    const all = { ...(state.doc.sources || {}) };
    for (const m of state.doc.models) Object.assign(all, m.sources || {});
    const li0 = document.createElement("li");
    li0.textContent = "Teaching models: parameters are literature-typical for one adult or normalised; values marked tuned were chosen so the model behaves. Not for clinical use.";
    ul.append(li0);
    for (const [k, v] of Object.entries(all)) {
      const li = document.createElement("li");
      li.textContent = `${k}: ${v}`;
      ul.append(li);
    }
  }

  // ---- time ----
  function setTime(t) {
    const r = state.run;
    state.t = t;
    const i = Math.max(0, Math.min(r.t.length - 1, Math.round((t - r.t[0]) / (r.t[1] - r.t[0]))));
    $(".scrub").value = r.t[i];
    $(".now").textContent = `${fmt(r.t[i])} ${state.doc.time.unit}`;
    for (const c of state.cursors) {
      const xx = c.x(r.t[i]);
      c.cur.setAttribute("x1", xx);
      c.cur.setAttribute("x2", xx);
    }
    paintDiagram(i);
  }
  $(".scrub").addEventListener("input", (e) => setTime(Number(e.target.value)));

  let last = 0;
  function frame(now) {
    if (!state.playing) return;
    const r = state.run;
    const span = r.t[r.t.length - 1] - r.t[0];
    const dt = last ? (now - last) / 1000 : 0;
    last = now;
    let t = state.t + (dt * span) / 24;
    if (t > r.t[r.t.length - 1]) t = r.t[0];
    setTime(t);
    requestAnimationFrame(frame);
  }
  function play(on) {
    state.playing = on;
    const b = $(".play");
    b.setAttribute("aria-pressed", String(on));
    b.textContent = on ? "Pause" : "Play";
    last = 0;
    if (on) requestAnimationFrame(frame);
    else setTime(state.t);
  }
  $(".play").addEventListener("click", () => play(!state.playing));

  const startDoc = DOCS.some((d) => d.id === params.get("doc")) ? params.get("doc") : DOCS[0].id;
  openDoc(startDoc, params.get("scenario") || undefined);
  $(".doc").hidden = false;
  if (params.has("t")) setTime(Number(params.get("t")));
  else if (!reduced) play(true);
})().catch((e) => {
  const doc = document.querySelector(".doc");
  doc.hidden = false;
  doc.querySelector(".doc-summary").textContent = `The engine did not load: ${e.message}`;
});
