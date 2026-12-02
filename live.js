"use strict";
(() => {
  const DEMOS = [{"anim":{"net":{"links":[{"declared":true,"from":"heater","label":"heat","max":3000,"to":"room","value":"parts.heater.power"},{"from":"room","label":"heat loss","max":25,"min":2,"to":"outside","value":"parts.room.temp"}],"nodes":[{"id":"heater","label":"Heater","max":3000,"part":true,"value":"parts.heater.power","x":110,"y":75},{"id":"room","label":"Room","max":25,"min":0,"part":true,"value":"parts.room.temp","x":320,"y":75},{"id":"outside","label":"Outside","max":1,"value":"","x":530,"y":75}],"view":[640,150]},"points":36,"series":[{"label":"Room temperature","path":"parts.room.temp","unit":"°C"},{"label":"Heater power","path":"parts.heater.power","unit":"W"},{"label":"Energy used","path":"parts.heater.energy","scale":2.77777777777778e-7,"unit":"kWh"}],"time":{"scale":0.000277777777777778,"unit":"h"}},"button":"Run the scenario","controls":[{"label":"Gain, W per K","max":2000,"min":100,"param":"gain","step":100,"value":1000},{"label":"Largest power, W","max":3000,"min":500,"param":"max_power","step":250,"value":2000}],"feature":"scenarios","id":"house","op":"simulate","says":"Set the gain and the largest power of the heater; the winter-day scenario runs with them and checks what must hold.","scen":{"dt":60,"expect":["measures.final_temp > 19","measures.energy_kwh < 48"],"name":"winter-day","summary":"One day from 15 C with 2 C outside.","until":86400},"scenario":"winter-day","system":"thermal/House","title":"Heat a house through a winter day"},{"anim":{"net":{"links":[{"from":"tca","label":"NADH supply","max":2,"to":"nadh","value":"params.substrate"},{"from":"nadh","gate":"c1","label":"electrons","max":1,"to":"c1","value":"nadh"},{"from":"c1","gate":"c3","label":"electrons","max":1,"to":"c3","value":"nadh"},{"from":"c3","gate":"c4","label":"electrons","max":1,"to":"c4","value":"nadh"},{"from":"c4","gate":"c4","label":"to oxygen","max":1,"to":"o2","value":"nadh"},{"from":"c3","gate":"c3","label":"protons pumped","max":1,"to":"dp","value":"nadh"},{"from":"dp","gate":"synthase_on","label":"protons back","max":200,"min":150,"to":"syn","value":"dp"},{"from":"syn","gate":"atp","label":"ATP made","max":1,"to":"atp","value":"synthase_on"},{"from":"atp","label":"ATP used","max":1,"to":"work","value":"atp"},{"from":"dp","label":"leak","max":1,"to":"leak","value":"uncoupler"}],"nodes":[{"id":"tca","label":"Citric acid cycle","max":2,"value":"params.substrate","x":70,"y":60},{"id":"nadh","label":"NADH","max":1,"value":"nadh","x":70,"y":170},{"id":"c1","label":"Complex I","max":1,"value":"c1","x":200,"y":60},{"id":"c3","label":"Complex III","max":1,"value":"c3","x":320,"y":60},{"id":"c4","label":"Complex IV","max":1,"value":"c4","x":440,"y":60},{"id":"o2","label":"Oxygen","max":1.5,"value":"params.o2","x":570,"y":60},{"id":"dp","label":"Proton-motive force","max":220,"value":"dp","x":320,"y":165},{"id":"syn","label":"ATP synthase","max":1,"value":"synthase_on","x":200,"y":255},{"id":"atp","label":"ATP","max":1,"value":"atp","x":330,"y":255},{"id":"work","label":"Cell work","max":12,"value":"demand","x":460,"y":255},{"id":"leak","label":"Proton leak","max":1,"value":"uncoupler","x":520,"y":165}],"view":[640,300]},"points":40,"series":[{"label":"Proton-motive force","path":"dp","unit":"mV"},{"label":"ATP share","path":"atp","unit":""},{"label":"NADH share","path":"nadh","unit":""}],"time":{"scale":1,"unit":"min"}},"button":"Run the stress test","controls":[{"label":"Oxygen delivered","max":1.5,"min":0.2,"param":"o2","step":0.1,"value":1},{"label":"Substrate","max":2,"min":0.2,"param":"substrate","step":0.1,"value":1}],"feature":"continuous_dynamics","id":"mito","op":"simulate","says":"Change the oxygen delivered and the substrate; the stress test integrates the model and reads its KPIs against their expected ranges.","scen":{"dt":0.01,"expect":["measures.resting_dp >= 180 && measures.resting_dp <= 220","measures.coupling_efficiency >= 0.7 && measures.coupling_efficiency <= 0.9","measures.spare_capacity >= 0.1","measures.residual_share <= 0.05","measures.resting_po >= 2.0 && measures.resting_po <= 2.7"],"name":"stress-test","sample":0.25,"steps":[{"at":20,"do":"oligomycin"},{"at":40,"do":"fccp"},{"at":60,"do":"rotenone-antimycin"}],"summary":"The plate-reader protocol: oligomycin at 20 min, an uncoupler at 40, rotenone with antimycin A at 60. Ranges: brand2011 (force, coupling, spare capacity, residual), hinkle2005 (P/O).","until":80,"warmup":60},"scenario":"stress-test","system":"bioenergetics/Mitochondrion","title":"Stress a mitochondrion"},{"button":"Optimize","feature":"optimization","id":"optimize","objective":"cheap-and-warm","op":"optimize","says":"Search every gain and heater size for the least energy over a day, while the room stays warm enough.","system":"thermal/House","title":"Find the cheapest warm house"},{"button":"Run its scenarios","feature":"verdicts","id":"verdicts","op":"test","says":"Every scenario of an authorizer of tenants runs here and comes back with its verdict, the commands it ran and the refusals it covered.","system":"access/TenantAuthorizer","title":"Judge an authorizer of tenants"},{"button":"Run the merge","controls":[{"choices":["join","max","sum"],"label":"Merge","param":"merge","value":"sum"}],"feature":"contracts","id":"counter","op":"simulate","says":"Choose how two replicas merge their counts. Two concurrent increments run, and the guarantees the counter offers through its contracts are checked after every step.","scenario":"concurrent-increments","system":"distributed/GCounter","title":"Break a replicated counter"},{"button":"Run the placement","feature":"browser","id":"placed","op":"placed","says":"A store placed in the browser: its scenarios run through its placement, here, as the browser cell of the matrix does.","system":"synthesis-proof/StoreInBrowser","title":"Run a placement in this page"},{"button":"Run the scenario","cc":[{"expect":["map(filter(parts.sip.sent, m => m.side == 'caller'), m => m.msg) == ['100', '180', '200 audio pcma 10.0.0.11:5004', '200 BYE']","map(filter(parts.sip.sent, m => m.side == 'agent'), m => m.msg) == ['INVITE sip:alice@10.0.0.11:5060', 'ACK', 'BYE']","parts.acd.idle == ['acme/alice']","measures.served == 1"],"name":"call-answered-by-agent","step_expects":["parts.acd.idle == ['acme/alice']","parts.acd.legs[0].phase == 'established'"],"step_list":[{"code":"","do":"registrar.register","expect":["parts.acd.idle == ['acme/alice']"]},{"code":"","do":"sip.invite","expect":[]},{"code":"180","do":"sip.agent-response","expect":[]},{"code":"200","do":"sip.agent-response","expect":["parts.acd.legs[0].phase == 'established'"]},{"code":"","do":"sip.caller-bye","expect":[]}],"steps":5,"summary":"Alice registers; a caller dials acme support: 100 and 180 to the caller, an INVITE with the caller's SDP to Alice's registered contact; Alice answers with her SDP: ACK to her, 200 with her SDP to the caller; the caller hangs up: BYE to Alice, who is idle again."},{"expect":["parts.acd.waiting == []","parts.sip.sent[2].msg == 'INVITE sip:bob@10.0.0.12'","parts.acd.legs[0].agent == 'acme/bob'"],"name":"caller-waits-until-agent-registers","step_expects":["len(parts.acd.waiting) == 1"],"step_list":[{"code":"","do":"sip.invite","expect":["len(parts.acd.waiting) == 1"]},{"code":"","do":"registrar.register","expect":[]}],"steps":2,"summary":"No agent is present: the caller hears 180 and waits; Bob registers and his phone rings at once."},{"expect":["len(filter(parts.sip.sent, m => m.side == 'agent')) == 1","parts.acd.legs[0].call == 'c2'","pluck(parts.acd.waiting, 'session') == ['c1']"],"name":"tenants-stay-apart","step_expects":[],"step_list":[{"code":"","do":"registrar.register","expect":[]},{"code":"","do":"sip.invite","expect":[]},{"code":"","do":"sip.invite","expect":[]}],"steps":3,"summary":"Globex's Gina is registered and idle; a call to acme support waits, and Gina's phone never rings for it; a call to globex reaches her."},{"expect":["map(parts.sip.sent, m => m.msg) == ['100', '404']"],"name":"unknown-number","step_expects":[],"step_list":[{"code":"","do":"sip.invite","expect":[]}],"steps":1,"summary":""},{"expect":["map(filter(parts.sip.sent, m => m.side == 'caller'), m => m.msg) == ['100', '180', '200 CANCEL', '487']","map(filter(parts.sip.sent, m => m.side == 'agent'), m => m.msg) == ['INVITE sip:alice@10.0.0.11', 'CANCEL']","parts.acd.idle == ['acme/alice']","measures.abandoned == 1"],"name":"caller-cancels-while-agent-rings","step_expects":[],"step_list":[{"code":"","do":"registrar.register","expect":[]},{"code":"","do":"sip.invite","expect":[]},{"code":"180","do":"sip.agent-response","expect":[]},{"code":"","do":"sip.caller-cancel-request","expect":[]},{"code":"487","do":"sip.agent-response","expect":[]}],"steps":5,"summary":"The caller cancels while Alice's phone rings: CANCEL to Alice, 487 to the caller; Alice's 487 frees her."},{"expect":["map(filter(parts.sip.sent, m => m.side == 'agent'), m => m.msg) == ['INVITE sip:alice@10.0.0.11', 'INVITE sip:bob@10.0.0.12', 'ACK']","map(filter(parts.sip.sent, m => m.side == 'caller'), m => m.msg) == ['100', '180', '200 audio bob']","measures.rona == 1"],"name":"busy-agent-redirected","step_expects":["parts.acd.away == ['acme/alice']"],"step_list":[{"code":"","do":"registrar.register","expect":[]},{"code":"","do":"registrar.register","expect":[]},{"code":"","do":"sip.invite","expect":[]},{"code":"486","do":"sip.agent-response","expect":["parts.acd.away == ['acme/alice']"]},{"code":"200","do":"sip.agent-response","expect":[]}],"steps":5,"summary":"Alice answers 486; she is set not ready and the call rings Bob, who answers."}],"feature":"call_centre","files":"cc/files.json","from":[{"lane":"caller","prefix":"sip.invite"},{"lane":"caller","prefix":"sip.caller"},{"lane":"phone","prefix":"sip.agent"},{"lane":"phone","prefix":"registrar."},{"lane":"scenario","prefix":"api."},{"lane":"scenario","prefix":"idp."}],"id":"cc","lanes":[{"id":"caller","label":"Caller"},{"id":"sip","label":"SIP server"},{"id":"acd","label":"Call distributor"},{"id":"phone","label":"Agent phone"},{"id":"registrar","label":"Registrar"},{"id":"cdr","label":"Call records"},{"id":"api","label":"API"},{"id":"idp","label":"Identity"},{"id":"scenario","label":"Scenario"}],"op":"cc","says":"Choose a scenario of the call centre; it runs here on the interpreter, its messages drawn as they go, its expects ticked off, its queues and agents shown at every step.","scenarios":["call-answered-by-agent","busy-agent-redirected","caller-cancels-while-agent-rings","caller-waits-until-agent-registers","tenants-stay-apart","unknown-number"],"sent":{"field":"sent","part":"sip","side":{"agent":"phone","caller":"caller"}},"system":"contact-center/ContactCenter","title":"Run the call centre","wasm":"cc/sim.wasm"},{"button":"Synthesize in the browser","feature":"infrastructure","id":"synth","model":{"composition":"synthesis-proof/Store","crossings":[{"binding":"synthesis/NotifyOverHttp","faults":["reorder","delay","break"],"frame":{"method":"POST","path":"/events"},"from_unit":"cart","kind":"event","link":{"from":"books.sales","to":"cart.shop"},"message":"notify","target":"books.record","to_unit":"books","transport":"bidi/HttpExchange","what":"cart.placed"},{"binding":"synthesis/NotifyOverHttp","faults":["reorder","delay","break"],"frame":{"method":"POST","path":"/events"},"from_unit":"books","kind":"event","link":{"from":"audit.books","to":"books.ledger"},"message":"notify","target":"audit.note","to_unit":"audit","transport":"bidi/HttpExchange","what":"books.recorded"}],"format":"entaxis:systems-placement/1","name":"synthesis-proof/StorePerPart","scenarios":["place-books-and-audits","an-empty-cart-books-nothing"],"summary":"One deployment per part; each delivery one HTTP exchange.","units":[{"accepts":0,"after":["books"],"capabilities":["fs","network","env","clock"],"effects":[],"endpoints":[],"host":"synthesis/ClusterPod","kind":"deployment","name":"cart","parts":[{"effects":[],"name":"cart","offers":["computer-science/addressable","computer-science/request-response"],"params":{},"summary":"Priced lines added while open; placing a cart with lines emits placed with its amount and line count.","system":"synthesis-proof/Cart"}],"peers":["books"],"replicas":2},{"accepts":1,"after":["audit"],"capabilities":["fs","network","env","clock"],"effects":[],"endpoints":[],"host":"synthesis/ClusterPod","kind":"deployment","name":"books","parts":[{"effects":[],"name":"books","offers":["computer-science/addressable","computer-science/live","computer-science/request-response"],"params":{},"summary":"Books every placed cart; a booked amount is emitted as recorded. It answers a liveness probe.","system":"synthesis-proof/Books"}],"peers":["audit"],"replicas":1},{"accepts":1,"after":[],"capabilities":["fs","network","env","clock"],"effects":[],"endpoints":[],"host":"synthesis/ClusterPod","kind":"deployment","name":"audit","parts":[{"effects":[],"name":"audit","offers":["computer-science/addressable","computer-science/request-response"],"params":{"threshold":{"type":"int","value":40}},"summary":"Notes every booked amount and flags those at or above its threshold.","system":"synthesis-proof/Audit"}],"peers":[],"replicas":1}]},"op":"synth","says":"The chart writer and the placement run in your browser: the chart tree is written from the placement model, and the scenarios run through the placement, each step timed.","system":"synthesis-proof/StorePerPart","title":"Synthesize the store again, here","writer":"synthesis/HelmTree"},{"button":"Read and write here","feature":"polyglot","files":"poly/files.json","id":"poly","input":"tickets.openapi.json","model":"tickets.model.json","op":"poly","package":"tickets-api","says":"Edit the API document and run it: the reader turns it into a package of the world here, and the writers write the recorded model of that package as documents of other languages, each compared with what the command line wrote.","sha":"1acfc0d","source":"tickets-oas","system":"openapi/OpenApi","title":"Read one language, write three","wasm":"poly/sim.wasm","writers":[{"lang":"openapi","name":"OpenAPI 3.0 and 3.1","ref":"tickets.openapi-3.1.json","system":"api/OpenApiDocument","title":"OpenAPI 3.1"},{"lang":"openapi","name":"OpenAPI 3.0 and 3.1","params":{"version":"3.0.3"},"ref":"tickets.openapi-3.0.3.json","system":"api/OpenApiDocument","title":"OpenAPI 3.0.3"},{"lang":"json-schema","name":"JSON Schema","ref":"tickets.schema.json","system":"api/JsonSchemaDocument","title":"JSON Schema"},{"lang":"asyncapi","name":"AsyncAPI 2.6 and 3.0","system":"api/AsyncApiDocument","title":"AsyncAPI"}]},{"button":"Check","feature":"checking","id":"check","op":"check","says":"Load the packages these demos use and check them: every declaration, every rule, every reference.","title":"Check the world in your browser"},{"button":"Switch light and dark","feature":"looks_as_data","id":"theme","op":"theme","says":"The colours of this site are params of its specification. Switch them here; every component keeps its markup.","title":"Swap the theme of this site"}];
  const panels = Array.from(document.querySelectorAll(".demo[data-demo]"));
  if (!panels.length) return;
  const RM = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const NS = "http://www.w3.org/2000/svg";
  const el = (tag, attrs, kids) => {
    const svg = tag.indexOf("svg:") === 0;
    const e = svg ? document.createElementNS(NS, tag.slice(4)) : document.createElement(tag);
    Object.keys(attrs || {}).forEach((k) => { if (k === "text") e.textContent = attrs[k]; else if (k === "html") e.innerHTML = attrs[k]; else e.setAttribute(k, attrs[k]); });
    (kids || []).forEach((c) => { if (c) e.appendChild(typeof c === "string" ? document.createTextNode(c) : c); });
    return e;
  };
  const num = (v) => typeof v === "number" ? (Math.round(v * 1000) / 1000).toLocaleString("en").replace(/,/g, " ") : String(v === undefined || v === null ? "" : (typeof v === "object" ? JSON.stringify(v) : v));
  const badge = (ok, yes, no) => el("span", { class: "b " + (ok ? "ok" : "bad"), text: ok ? "✓ " + (yes || "passed") : "✕ " + (no || "failed") });
  const decimals = (v) => { const s = String(Math.round(v * 1000) / 1000); return (s.split(".")[1] || "").length; };
  const tile = (label, v, unit) => {
    const vv = el("span", { class: "v" }, [typeof v === "number" ? (RM ? num(v) : "0") : num(v)]);
    if (unit) vv.appendChild(el("small", { text: unit }));
    const li = el("li", { class: "tile" }, [vv, el("span", { class: "l", text: label })]);
    if (typeof v === "number" && !RM) {
      const t0 = performance.now(), d = decimals(v), txt = vv.firstChild;
      const step = (now) => { const k = Math.min(1, (now - t0) / 900), e = 1 - Math.pow(1 - k, 3); txt.nodeValue = (Math.round(v * e * Math.pow(10, d)) / Math.pow(10, d)).toLocaleString("en", { minimumFractionDigits: d, maximumFractionDigits: d }).replace(/,/g, " "); if (k < 1) requestAnimationFrame(step); };
      requestAnimationFrame(step);
    }
    return li;
  };
  const tiles = (o) => el("ul", { class: "tiles" }, Object.keys(o).map((k) => tile(k.replace(/_/g, " "), o[k])));
  const list = (items, bad) => el("ol", { class: "trace" }, items.map((s, i) => el("li", bad && bad(i) ? { class: "bad" } : {}, [el("b", { text: String(i + 1) }), el("span", { html: s })])));
  const esc = (s) => String(s === undefined || s === null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const workers = {};
  const ask = (d, req) => {
    const key = (d.wasm || "sim.wasm") + "|" + (d.files || "files.json");
    let w = workers[key];
    if (!w) {
      w = workers[key] = { seq: 0, pending: new Map(), worker: new Worker("worker.js") };
      w.worker.onmessage = (e) => { const p = w.pending.get(e.data.id); if (p) { w.pending.delete(e.data.id); p(e.data); } };
      w.send = (msg) => new Promise((r) => { const id = ++w.seq; w.pending.set(id, r); w.worker.postMessage(Object.assign({}, msg, { id })); });
      w.loaded = w.send({ kind: "load", wasm: d.wasm || "sim.wasm", files: d.files || "files.json" });
    }
    return w.loaded.then((l) => { if (l.res.error) throw new Error(l.res.error); return w.send({ kind: "call", req }); }).then((m) => m.res);
  };
  const params = (panel) => {
    const out = {};
    panel.querySelectorAll("[data-param]").forEach((c) => { out[c.dataset.param] = c.tagName === "SELECT" ? c.value : Number(c.value); });
    return out;
  };
  const pick = (r, path, p) => {
    if (!path) return undefined;
    const ks = path.split(".");
    if (ks[0] === "parts") { const part = (r.parts || {})[ks[1]]; return part ? (part.state || {})[ks[2]] : undefined; }
    if (ks[0] === "params") { const v = ks.length === 3 ? ((r.params || {})[ks[1]] || {})[ks[2]] : (p && ks[1] in p ? p[ks[1]] : (r.params || {})[ks[1]]); return v; }
    return (r.state || {})[path];
  };
  const norm = (v, lo, hi) => (typeof v !== "number" ? 0 : Math.max(0, Math.min(1, (v - (lo || 0)) / ((hi || 1) - (lo || 0)))));

  /* ---- a scenario that moves: plots over time, a cursor, the topology pulsing ---- */
  const animated = async (panel, d, out, status, ctl) => {
    const p = params(panel);
    const a = d.anim, sc = d.scen || {};
    const full = await ask(d, { op: "simulate", system: d.system, scenario: d.scenario, params: p });
    if (full.error) throw new Error(full.error);
    out.textContent = "";
    const head = el("p", {}, [badge(full.ok, "every expectation holds", "an expectation fails")]);
    const until = sc.until || full.t || 1, scale = a.time.scale || 1;
    const stage = el("div", { class: "simstage" });
    const plots = el("div", { class: "plots" });
    const net = a.net ? drawNet(a.net) : null;
    stage.append(plots);
    if (net) stage.append(net.box);
    const bar = el("div", { class: "wctl" });
    const play = el("button", { type: "button", class: "pp", text: "Pause", "aria-pressed": "true" });
    const range = el("input", { type: "range", min: "0", max: String(a.points), step: "1", value: "0", "aria-label": "Time" });
    const lab = el("span", { class: "wl" });
    bar.append(play, range, lab);
    out.append(head, bar, stage, tiles(full.measures || {}));
    if ((full.failures || []).length) out.append(list(Array.from(new Set(full.failures.map((f) => esc(String(f).replace(/^t=[-0-9.]+: /, ""))))), () => true));
    const charts = a.series.map((s) => chart(plots, s, until * scale, a.time.unit, (sc.steps || []).filter((x) => typeof x.at === "number").map((x) => ({ t: x.at * scale, label: x.do }))));
    const pts = [];
    let cur = 0, playing = !RM, timer = null, gen = (panel._gen = (panel._gen || 0) + 1);
    const setAt = (i) => {
      cur = i;
      range.value = String(i);
      const q = pts[Math.max(0, Math.min(pts.length - 1, i - 1))];
      if (!q) return;
      charts.forEach((c) => c.cursor(q));
      if (net) net.set(q.r, p);
      lab.textContent = "t = " + num(q.t) + " " + a.time.unit;
    };
    const pause = () => { playing = false; clearTimeout(timer); panel.classList.add("paused"); play.textContent = "Play"; play.setAttribute("aria-pressed", "false"); };
    const resume = () => { if (RM) return; playing = true; panel.classList.remove("paused"); play.textContent = "Pause"; play.setAttribute("aria-pressed", "true"); loop(); };
    const loop = () => {
      clearTimeout(timer);
      if (!playing || gen !== panel._gen || pts.length < a.points) return;
      setAt(cur >= a.points ? 1 : cur + 1);
      timer = setTimeout(loop, cur >= a.points ? 1600 : 160);
    };
    play.onclick = () => (playing ? pause() : resume());
    range.oninput = () => { pause(); setAt(Number(range.value)); };
    ctl.stop = pause;
    if (RM) panel.classList.add("paused");
    for (let k = 1; k <= a.points; k++) {
      if (gen !== panel._gen) return;
      const T = until * k / a.points;
      const given = Object.assign({}, sc.given || {}, { params: Object.assign({}, (sc.given || {}).params || {}, p) });
      const r = await ask(d, { op: "simulate", system: d.system, scenario: { name: d.scenario + "-to-" + k, given, until: T, dt: sc.dt || 0.1, steps: (sc.steps || []).filter((x) => (typeof x.at === "number" ? x.at : 0) <= T) } });
      if (r.error) throw new Error(r.error);
      const q = { t: T * scale, r, v: a.series.map((s) => { const x = pick(r, s.path, p); return typeof x === "number" ? x * (s.scale || 1) : null; }) };
      pts.push(q);
      charts.forEach((c, i) => c.add(q.t, q.v[i]));
      status.textContent = "Running to t = " + num(q.t) + " " + a.time.unit + " (" + k + " of " + a.points + " runs)…";
      if (!RM || k === a.points) setAt(k);
    }
    status.className = "status ok";
    if (!RM && playing) { cur = 0; loop(); }
  };
  
  /* labels placed one by one at the candidate [x, y, anchor] that meets the fewest circles
     [x, y, r], segments [x1, y1, x2, y2] and labels placed before it, inside W x H */
  const labelBox = (c, text, px, bold) => {
    const w = text.length * px * (bold ? 0.6 : 0.54);
    const x0 = c[2] === "middle" ? c[0] - w / 2 : c[2] === "end" ? c[0] - w : c[0];
    return { x0: x0 - 2, y0: c[1] - px * 0.85 - 1, x1: x0 + w + 2, y1: c[1] + px * 0.25 + 1 };
  };
  const overlaps = (a, b) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;
  const placeLabels = (W, H, circles, segs, items, before) => {
    const boxes = (before || []).slice();
    const at = items.map((it) => {
      let best = it.cands[0], bb = null, bc = Infinity;
      it.cands.forEach((c, ci) => {
        const b = labelBox(c, it.text, it.px, it.bold);
        let cost = ci * 0.4;
        if (b.x0 < 0 || b.x1 > W || b.y0 < 0 || b.y1 > H) cost += 50;
        boxes.forEach((o) => { if (overlaps(b, o)) cost += 100; });
        circles.forEach((o) => { const qx = Math.max(b.x0, Math.min(o[0], b.x1)), qy = Math.max(b.y0, Math.min(o[1], b.y1)); if ((qx - o[0]) * (qx - o[0]) + (qy - o[1]) * (qy - o[1]) < (o[2] + 2) * (o[2] + 2)) cost += 60; });
        segs.forEach((s) => { for (let t = 0; t <= 1; t += 0.04) { const x = s[0] + (s[2] - s[0]) * t, y = s[1] + (s[3] - s[1]) * t; if (x > b.x0 && x < b.x1 && y > b.y0 && y < b.y1) cost += 6; } });
        if (cost < bc) { bc = cost; best = c; bb = b; }
      });
      if (it.text) boxes.push(bb);
      return best;
    });
    return { at, boxes };
  };

  const chart = (box, s, tmax, unit, marks) => {
    const W = 320, H = 150, L = 44, R = 10, T = 22, B = 24;
    const tick = (v) => num(Math.abs(v) >= 100 ? Math.round(v) : Number(v.toPrecision(3)));
    const svg = el("svg:svg", { viewBox: "0 0 " + W + " " + H, class: "plot", role: "img", "aria-label": s.label + " over time" });
    const title = el("svg:text", { x: "8", y: "13", class: "pt" }, [s.label + (s.unit ? " (" + s.unit + ")" : "")]);
    const axis = el("svg:line", { x1: String(L), x2: String(W - R), y1: String(H - B), y2: String(H - B), class: "ax" });
    const lo = el("svg:text", { x: String(L - 4), y: String(H - B), class: "tk", "text-anchor": "end" }, [""]);
    const hi = el("svg:text", { x: String(L - 4), y: String(T + 4), class: "tk", "text-anchor": "end" }, [""]);
    const t1 = el("svg:text", { x: String(W - R), y: String(H - 8), class: "tk", "text-anchor": "end" }, [num(tmax) + " " + unit]);
    const line = el("svg:polyline", { class: "ln", points: "" });
    const area = el("svg:polygon", { class: "ar", points: "" });
    const cur = el("svg:line", { class: "cur", y1: String(T), y2: String(H - B), x1: String(L), x2: String(L) });
    const dot = el("svg:circle", { class: "dt", r: "3.5", cx: "-10", cy: "-10" });
    const val = el("svg:text", { class: "cv", x: String(W - R), y: "13", "text-anchor": "end" }, [""]);
    svg.append(title, axis, lo, hi, t1);
    /* event names: the first row and side where none runs into another or out of the plot */
    const taken = [], names = [];
    marks.forEach((m) => {
      const x = L + (W - L - R) * m.t / (tmax || 1);
      let pick1 = null;
      for (let row = 0; row < 4 && !pick1; row++) {
        for (const side of ["start", "end"]) {
          const c = [side === "start" ? x + 3 : x - 3, T + 9 + row * 11, side];
          const b = labelBox(c, m.label, 9, false);
          if (b.x0 >= L && b.x1 <= W - R + 2 && !taken.some((o) => overlaps(b, o))) { pick1 = c; taken.push(b); break; }
        }
      }
      pick1 = pick1 || [x + 3, T + 9 + 4 * 11, "start"];
      svg.append(el("svg:line", { class: "mk", x1: String(x), x2: String(x), y1: String(T), y2: String(H - B) })); names.push(el("svg:text", { class: "mt", x: String(pick1[0]), y: String(pick1[1]), "text-anchor": pick1[2] }, [m.label]));
    });
    svg.append(area, line, ...names, cur, dot, val);
    box.append(el("figure", { class: "pl" }, [svg]));
    const xs = [], ys = [];
    let y0 = Infinity, y1 = -Infinity;
    const X = (t) => L + (W - L - R) * t / (tmax || 1);
    const Y = (v) => H - B - (H - B - T) * (y1 === y0 ? 0.5 : (v - y0) / (y1 - y0));
    const draw = () => {
      line.setAttribute("points", xs.map((x, i) => X(x).toFixed(1) + "," + Y(ys[i]).toFixed(1)).join(" "));
      area.setAttribute("points", xs.length ? X(xs[0]).toFixed(1) + "," + (H - B) + " " + xs.map((x, i) => X(x).toFixed(1) + "," + Y(ys[i]).toFixed(1)).join(" ") + " " + X(xs[xs.length - 1]).toFixed(1) + "," + (H - B) : "");
      lo.textContent = isFinite(y0) ? tick(y0) : ""; hi.textContent = isFinite(y1) ? tick(y1) : "";
    };
    return {
      add: (t, v) => { if (typeof v !== "number") return; xs.push(t); ys.push(v); y0 = Math.min(y0, v); y1 = Math.max(y1, v); if (y1 - y0 < 1e-9) { y1 = y0 + 1; } draw(); },
      cursor: (q) => {
        const i = xs.indexOf(q.t);
        const x = X(q.t);
        cur.setAttribute("x1", x.toFixed(1)); cur.setAttribute("x2", x.toFixed(1));
        if (i >= 0) { dot.setAttribute("cx", x.toFixed(1)); dot.setAttribute("cy", Y(ys[i]).toFixed(1)); val.textContent = num(ys[i]); }
      },
    };
  };
  const drawNet = (nm) => {
    const W = nm.view[0], H = nm.view[1];
    const svg = el("svg:svg", { viewBox: "0 0 " + W + " " + H, class: "net", role: "img", "aria-label": "The topology, pulsing with the values of the run" });
    const at = {};
    nm.nodes.forEach((n) => { at[n.id] = n; });
    const circles = nm.nodes.map((n) => [n.x, n.y, 15]);
    const segs = nm.links.map((l) => [at[l.from].x, at[l.from].y, at[l.to].x, at[l.to].y]);
    /* node names first, then link names, each where it meets the fewest circles, lines and names */
    const nodeAt = placeLabels(W, H, circles, segs, nm.nodes.map((n) => ({ text: n.label, px: 10.5, bold: true, cands: [[n.x, n.y + 30, "middle"], [n.x, n.y - 21, "middle"], [n.x + 20, n.y + 4, "start"], [n.x - 20, n.y + 4, "end"], [n.x + 12, n.y + 30, "start"], [n.x - 12, n.y + 30, "end"], [n.x, n.y + 42, "middle"], [n.x, n.y - 33, "middle"]] })), []);
    const linkAt = placeLabels(W, H, circles, segs, nm.links.map((l) => {
      const a = at[l.from], b = at[l.to], dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1, nx = -dy / len, ny = dx / len, up = ny > 0 ? -1 : 1;
      const cands = [];
      [0.5, 0.38, 0.62, 0.27, 0.73].forEach((t) => {
        const px = a.x + dx * t, py = a.y + dy * t;
        if (Math.abs(dx) < Math.abs(dy) * 0.6) { cands.push([px + 7, py + 3, "start"], [px - 7, py + 3, "end"]); }
        [8, 15].forEach((o) => { cands.push([px + nx * o * up, py + ny * o * up + 3, "middle"], [px - nx * o * up, py - ny * o * up + 3, "middle"]); });
      });
      return { text: l.label || "", px: 9.5, bold: false, cands };
    }), nodeAt.boxes);
    const links = nm.links.map((l, i) => {
      const a = at[l.from], b = at[l.to];
      const d = "M" + a.x + " " + a.y + " L" + b.x + " " + b.y;
      const base = el("svg:path", { class: "nl", d });
      const flow = el("svg:path", { class: "nf", d });
      svg.append(base, flow);
      return { l, flow, i };
    });
    links.forEach(({ l, i }) => { const c = linkAt.at[i]; if (l.label) svg.append(el("svg:text", { class: "nlb", x: c[0].toFixed(1), y: c[1].toFixed(1), "text-anchor": c[2] }, [l.label])); });
    const nodes = nm.nodes.map((n, i) => {
      const c = el("svg:circle", { class: "nn" + (n.env ? " env" : ""), cx: String(n.x), cy: String(n.y), r: "15" });
      const f = el("svg:circle", { class: "nv", cx: String(n.x), cy: String(n.y), r: "0" });
      const q = nodeAt.at[i];
      const t = el("svg:text", { class: "nt", x: q[0].toFixed(1), y: q[1].toFixed(1), "text-anchor": q[2] }, [n.label]);
      const v = el("svg:text", { class: "nvv", x: String(n.x), y: String(n.y + 4), "text-anchor": "middle" }, [""]);
      svg.append(c, f, t, v);
      return { n, f, v };
    });
    const box = el("figure", { class: "nw" }, [svg]);
    return {
      box,
      set: (r, p) => {
        links.forEach(({ l, flow }) => {
          const k = norm(pick(r, l.value, p), l.min, l.max) * (l.gate ? norm(pick(r, l.gate, p), 0, 1) : 1);
          flow.style.opacity = String(k < 0.02 ? 0 : 0.35 + 0.65 * k);
          flow.style.animationDuration = (k < 0.02 ? 0 : 2.4 - 1.8 * k).toFixed(2) + "s";
          flow.style.strokeWidth = String(1.5 + 3.5 * k);
        });
        nodes.forEach(({ n, f, v }) => {
          const x = n.value ? pick(r, n.value, p) : undefined;
          const k = norm(x, n.min, n.max);
          f.setAttribute("r", (n.value ? 3 + 11 * k : 0).toFixed(1));
          v.textContent = typeof x !== "number" ? "" : Math.abs(x) >= 1000 ? (x / 1000).toFixed(Math.abs(x) >= 10000 ? 0 : 1) + "k" : Math.abs(x) >= 100 ? String(Math.round(x)) : num(Math.round(x * 100) / 100);
        });
      },
    };
  };

  /* ---- the call centre ---- */
  const ccMessages = (d, r) => {
    const laneOf = (op) => { const m = (d.from || []).find((f) => op.indexOf(f.prefix) === 0); return m ? m.lane : "scenario"; };
    const part = (op) => op.split(".")[0];
    const out = [];
    const steps = r.steps || [];
    const trace = r.trace || [];
    let g = -1;
    const groups = [];
    steps.forEach((s) => { if (!s.delivered && !s.fired) { g++; groups.push([]); } if (g < 0) { g = 0; groups.push([]); } groups[g].push(s); });
    groups.forEach((gs, gi) => {
      const before = trace[gi] ? (((trace[gi].state || {}).parts || {})[d.sent.part] || {})[d.sent.field] || [] : [];
      const after = trace[gi + 1] ? (((trace[gi + 1].state || {}).parts || {})[d.sent.part] || {})[d.sent.field] || [] : [];
      const fresh = after.slice(before.length);
      const sipSteps = gs.map((s, i) => ({ s, i })).filter((x) => part(x.s.do) === d.sent.part);
      const used = new Set();
      const place = {};
      fresh.forEach((m) => {
        const side = m.side;
        const cand = sipSteps.find((x) => !used.has(x.i + ":" + side) && (side === "caller" ? (x.s.do.indexOf("caller") >= 0 || x.s.do.indexOf("invite") >= 0 || x.s.do.indexOf("cancel") >= 0) : x.s.do.indexOf("agent") >= 0));
        const at = cand ? cand.i : gs.length - 1;
        if (cand) used.add(cand.i + ":" + side);
        (place[at] = place[at] || []).push(m);
      });
      gs.forEach((s, i) => {
        const to = part(s.do), op = s.do.split(".").slice(1).join(".");
        if (s.delivered && s.delivered.indexOf(".") < 0) out.push({ g: gi, from: to, to, label: op + " on " + s.delivered, kind: "note", ok: s.accepted !== false });
        else if (s.delivered) out.push({ g: gi, from: part(s.delivered), to, label: op, kind: "delivery", ok: s.accepted !== false });
        else if (s.fired) out.push({ g: gi, from: to, to, label: op + " fires", kind: "note", ok: true });
        else out.push({ g: gi, from: laneOf(s.do), to, label: op, kind: "command", ok: s.accepted !== false });
        (place[i] || []).forEach((m) => out.push({ g: gi, from: d.sent.part, to: d.sent.side[m.side] || m.side, label: String(m.msg).split(" ").slice(0, 2).join(" "), kind: "sip", ok: true, detail: m.msg }));
      });
    });
    return out.map((m) => Object.assign(m, { from: m.from === "contact-center/ContactCenter" ? "cdr" : m.from }));
  };
  const ccLadder = (d, msgs) => {
    const used = new Set();
    msgs.forEach((m) => { used.add(m.from); used.add(m.to); });
    const lanes = d.lanes.filter((l) => used.has(l.id));
    Array.from(used).forEach((u) => { if (!lanes.find((l) => l.id === u)) lanes.push({ id: u, label: u }); });
    const X = (id) => 20 + lanes.findIndex((l) => l.id === id) * 112 + 56;
    const W = 40 + lanes.length * 112, H = 46 + msgs.length * 24 + 10;
    const svg = el("svg:svg", { width: String(W), height: String(H), viewBox: "0 0 " + W + " " + H, role: "img", "aria-label": "The messages of the scenario" });
    svg.append(el("svg:defs", {}, [el("svg:marker", { id: "ah-cc", viewBox: "0 0 10 10", refX: "9", refY: "5", markerUnits: "userSpaceOnUse", markerWidth: "9", markerHeight: "9", orient: "auto-start-reverse" }, [el("svg:path", { class: "ah", d: "M0,0L10,5L0,10z" })])]));
    lanes.forEach((l) => svg.append(el("svg:line", { class: "life", x1: String(X(l.id)), x2: String(X(l.id)), y1: "32", y2: String(H - 6) })));
    const heads = el("svg:g", { class: "heads" }, [el("svg:rect", { class: "band", x: "0", y: "0", width: String(W), height: "38" }), el("svg:line", { class: "bl", x1: "0", x2: String(W), y1: "38", y2: "38" })]);
    lanes.forEach((l, k) => heads.append(el("svg:rect", { class: "head", x: String(20 + k * 112 + 4), y: "6", width: "104", height: "26", rx: "6" }), el("svg:text", { class: "lane", x: String(20 + k * 112 + 56), y: "24", "text-anchor": "middle" }, [l.label])));
    msgs.forEach((m, i) => {
      const y = 46 + i * 24 + 10, xa = X(m.from), xb = X(m.to);
      const g = el("svg:g", { class: "m", "data-i": String(i) });
      const inner = el("svg:g", { class: m.kind + (m.ok ? "" : " bad") }, [el("svg:title", {}, [m.label + (m.detail ? " — " + m.detail : "")])]);
      if (xa === xb) inner.append(el("svg:circle", { cx: String(xa), cy: String(y), r: "4" }), el("svg:text", { class: "lbl", x: String(xa > W - 160 ? xa - 9 : xa + 9), y: String(y + 4), "text-anchor": xa > W - 160 ? "end" : "start" }, [m.label]));
      else inner.append(el("svg:line", { x1: String(xa), x2: String(xb), y1: String(y), y2: String(y), "marker-end": "url(#ah-cc)" }), el("svg:text", { class: "lbl", x: String((xa + xb) / 2), y: String(y - 5), "text-anchor": "middle" }, [m.label]));
      g.append(inner);
      svg.append(g);
    });
    svg.append(heads);
    return svg;
  };
  const ccState = (box, st) => {
    const acd = ((st || {}).parts || {}).acd || {};
    const ids = (xs) => (xs || []).map((x) => (typeof x === "object" ? x.id || x.agent || x.handler : x));
    const legs = acd.legs || [];
    const agents = (acd.handlers || []).map((h) => {
      const leg = legs.find((l) => l.agent === h.id);
      const st = leg ? leg.phase : ids(acd.not_ready).includes(h.id) ? "not ready" : ids(acd.away).includes(h.id) ? "away" : ids(acd.wrap).includes(h.id) ? "wrap-up" : ids(acd.idle).includes(h.id) ? "idle" : ids(acd.present).includes(h.id) ? "present" : "absent";
      return el("li", { class: "ag s-" + st.replace(/ /g, "-") }, [el("b", { text: h.id }), el("span", { text: st + (leg ? " · " + leg.call : "") })]);
    });
    const waiting = acd.waiting || [];
    const queues = (acd.queues || []).map((q) => {
      const n = waiting.filter((w) => (typeof w === "object" ? w.queue : "") === q.name).length;
      return el("li", { class: "qu" + (n ? " on" : "") }, [el("b", { text: q.name }), el("span", { class: "dots", text: n ? "●".repeat(Math.min(n, 8)) + " " + n + " waiting" : "empty" })]);
    });
    box.textContent = "";
    box.append(el("h4", { text: "Agents" }), el("ul", { class: "agents" }, agents), el("h4", { text: "Queues" }), el("ul", { class: "queues" }, queues),
      el("p", { class: "counts", text: "served " + (acd.served || 0) + " · abandoned " + (acd.abandoned || 0) + " · not answered " + (acd.rona || 0) }));
  };
  /* an expectation of the call centre as a sentence; the expression itself stays one click away */
  const Q = String.fromCharCode(39);
  const vals = (s) => { s = s.trim(); if (s[0] === "[") s = s.slice(1, -1); return s.split(",").map((v) => v.trim().split(Q).join("")).filter((v) => v.length); };
  const nth = (n) => ["first", "second", "third", "fourth", "fifth"][n] || "number " + (n + 1);
  const say = (x) => {
    const i = x.lastIndexOf(" == ");
    if (i < 0) return x;
    const l = x.slice(0, i).trim(), r = x.slice(i + 4).trim(), v = vals(r), list = v.length ? v.join(", ") : "nothing";
    const side = (l.match(/side == .(caller|agent)./) || [])[1];
    const at = (l.match(/[[]([0-9]+)/) || [])[1];
    const who = side === "caller" ? "the caller" : "the agent";
    if (l.indexOf("map(filter(parts.sip.sent") === 0 && side) return who[0].toUpperCase() + who.slice(1) + " is sent, in order: " + list;
    if (l.indexOf("map(parts.sip.sent") === 0) return "The caller is sent, in order: " + list;
    if (l.indexOf("len(filter(parts.sip.sent") === 0 && side) return who[0].toUpperCase() + who.slice(1) + " is sent " + r + " message" + (r === "1" ? "" : "s");
    if (l.indexOf("parts.sip.sent[") === 0 && at !== undefined) return "The " + nth(Number(at)) + " message sent is " + list;
    const lists = { idle: "Idle agents", away: "Away agents", present: "Present agents", not_ready: "Agents not ready", wrap: "Agents in wrap-up" };
    const f = l.split(".").pop();
    if (l.indexOf("parts.acd.") === 0 && lists[f] && l.split(".").length === 3) return lists[f] + ": " + list;
    if (l === "parts.acd.waiting") return v.length ? "Waiting: " + list : "No call is waiting";
    if (l === "len(parts.acd.waiting)") return r + " call" + (r === "1" ? " is" : "s are") + " waiting";
    if (l.indexOf("pluck(parts.acd.waiting") === 0) return "The calls waiting are " + list;
    if (l.indexOf("parts.acd.legs[") === 0 && at !== undefined) return "The " + nth(Number(at)) + " leg " + ({ phase: "is ", agent: "goes to ", call: "carries call " }[f] || f + " is ") + list;
    const ms = { served: ["call", "served"], abandoned: ["call", "abandoned"], rona: ["call", "not answered by the agent"] };
    if (l.indexOf("measures.") === 0) return ms[f] ? r + " " + ms[f][0] + (r === "1" ? " " : "s ") + ms[f][1] : r + " " + f.split("_").join(" ");
    return x;
  };
  const stepSay = (s) => s.do.split(".").slice(1).join(" ").split("-").join(" ") + (s.code ? " " + s.code : "");
  const ccRun = async (panel, d, out, status, ctl) => {
    const name = panel.querySelector("[data-scenario]").value;
    const sc = (d.cc || []).find((s) => s.name === name) || { expect: [], step_expects: [] };
    const r = await ask(d, { op: "simulate", system: d.system, scenario: name, trace: true });
    if (r.error) throw new Error(r.error);
    const msgs = ccMessages(d, r);
    out.textContent = "";
    const sum = el("p", { class: "note", text: sc.summary || "" });
    const wrap = el("div", { class: "wire live" }, [el("p", { class: "wt", html: "<b>" + esc(name) + "</b> · " + msgs.length + " messages" }), el("figure", { class: "ladder" }, [ccLadder(d, msgs)])]);
    const side = el("div", { class: "ccside" });
    const exp = el("ul", { class: "expects" });
    const list = (sc.step_list || []).map((s, k) => ({ k, s })).filter((x) => (x.s.expect || []).length);
    const all = list.reduce((a, x) => a.concat(x.s.expect.map((e) => ({ x: e, k: x.k, s: x.s }))), []).concat((sc.expect || []).map((e) => ({ x: e, k: -1 })));
    const fails = (r.failures || []).map(String);
    const items = all.map((a, j) => {
      const bad = fails.some((f) => f.indexOf(a.x) >= 0);
      const when = a.k >= 0 ? "after step " + (a.k + 1) + ", " + stepSay(a.s) : "at the end";
      const head = j === 0 || (all[j - 1].k !== a.k) ? el("li", { class: "when", text: when }) : null;
      if (head) exp.append(head);
      const li = el("li", { class: "pend", title: a.x }, [el("i", { "aria-hidden": "true", text: "…" }), el("details", {}, [el("summary", { text: say(a.x) }), el("code", { text: a.x })])]);
      li._bad = bad; li._k = a.k; exp.append(li); return li;
    });
    const state = el("div", { class: "ccstate" });
    side.append(el("h4", { text: "What must hold" }), exp, state);
    out.append(sum, el("div", { class: "cc" }, [wrap, side]));
    const tick = (li) => { li.className = li._bad ? "bad" : "ok"; li.firstChild.textContent = li._bad ? "✕" : "✓"; };
    const settle = () => {
      items.forEach(tick);
      if (!all.length) exp.append(el("li", { class: r.ok ? "ok" : "bad" }, [el("i", { text: r.ok ? "✓" : "✕" }), el("span", { text: r.ok ? "the scenario passed" : "the scenario failed" })]));
    };
    ccState(state, (r.trace[0] || {}).state);
    const w = window.entaxisWire(wrap, { ms: 520, once: true, onStep: (i) => { ccState(state, (r.trace[msgs[i].g + 1] || {}).state); items.forEach((li) => { if (li._k >= 0 && li._k < msgs[i].g) tick(li); }); if (i === msgs.length - 1) settle(); } });
    ctl.stop = () => w && w.stop();
    status.className = "status " + (r.ok ? "ok" : "bad");
    if (RM) { w.show(w.n); settle(); } else w.start();
    return r;
  };

  /* ---- the synthesis, again, here ---- */
  const synthRun = async (panel, d, out, status) => {
    out.textContent = "";
    const ol = el("ol", { class: "steps-s go" });
    out.append(ol);
    const add = (label, ms, files, ok) => {
      const li = el("li", { class: "st" + (ok ? "" : " no") }, [el("div", { class: "sh" }, [el("b", { text: label }), el("span", { class: "ms", text: String(Math.round(ms)) }), " ms"])]);
      const ul = el("ul", { class: "fl" });
      li.append(ul);
      ol.append(li);
      files.forEach((f, i) => setTimeout(() => ul.append(el("li", {}, [el("code", { text: f.path }), el("span", { text: f.size })])), RM ? 0 : i * 140));
    };
    let t0 = performance.now();
    const w = await ask(d, { op: "simulate", system: d.writer, scenario: "write", params: { model: d.model } });
    if (w.error) throw new Error(w.error);
    const files = Object.keys((w.state || {}).files || {}).map((k) => ({ path: k, size: (JSON.stringify(w.state.files[k]).length / 1024).toFixed(1) + " kB as data" }));
    add("Chart tree, written here", performance.now() - t0, files, w.ok);
    t0 = performance.now();
    const pl = await ask(d, { op: "placed", system: d.system });
    if (pl.error) throw new Error(pl.error);
    add("Scenarios through the placement", performance.now() - t0, (pl.scenarios || []).map((s) => ({ path: (s.ok ? "✓ " : "✕ ") + s.scenario, size: Object.keys(s.crossed || {}).map((k) => s.crossed[k] + " crossings").join(", ") })), pl.ok);
    status.className = "status " + (w.ok && pl.ok ? "ok" : "bad");
  };

  /* ---- polyglot: one reader and several writers on the interpreter ---- */
  const canon = (v) => Array.isArray(v) ? "[" + v.map(canon).join(",") + "]" : (v && typeof v === "object") ? "{" + Object.keys(v).sort().map((k) => JSON.stringify(k) + ":" + canon(v[k])).join(",") + "}" : JSON.stringify(v);
  const ref = (d, name) => fetch("poly/ref/" + name).then((r) => { if (!r.ok) throw new Error("missing " + name); return r.json(); });
  const NL = String.fromCharCode(10);
  const firstLines = (s, n) => { const ls = s.split(NL); return ls.slice(0, n).join(NL) + (ls.length > n ? NL + "… " + (ls.length - n) + " more lines" : ""); };
  const polyRun = async (panel, d, out, status) => {
    out.textContent = "";
    const ta = panel.querySelector("[data-doc]");
    let t0 = performance.now();
    const scen = { name: "read-here", steps: [{ do: "load", input: { path: d.input, source: d.source, found: true, content: ta.value } }, { do: "map", input: { package: d.package } }] };
    const r = await ask(d, { op: "simulate", system: d.system, scenario: scen });
    if (r.error) throw new Error(r.error);
    const pkg = (r.state || {}).out || {};
    const types = pkg.types || [], systems = pkg.systems || [];
    const read = r.ok && types.length > 0;
    const fails = Array.from(new Set((r.failures || []).map((f) => String(f).replace(/^t=[-0-9.]+: /, ""))));
    out.append(el("div", { class: "pmodel" }, [
      el("p", {}, [badge(read, "read into the world model in " + Math.round(performance.now() - t0) + " ms", "the reader refused it"), " " + types.length + " types, " + systems.length + " systems, " + systems.reduce((a, s) => a + (s.operations || []).length, 0) + " operations"]),
      el("p", {}, types.map((t) => el("code", { text: t.name })).concat(systems.map((s) => el("code", { text: s.name + " · " + (s.operations || []).length + " operations" }))))
    ].concat(fails.length ? [list(fails.map(esc), () => true)] : [])));
    const model = await ref(d, d.model);
    out.append(el("p", { class: "note", text: "The writers below take the model of package " + d.package + " as the command line built it on language build " + d.sha + "; building that model in the browser is still open." }));
    const grid = el("div", { class: "pside" });
    out.append(grid);
    let all = read;
    for (const w of d.writers) {
      t0 = performance.now();
      const wr = await ask(d, { op: "simulate", system: w.system, scenario: "render", params: Object.assign({ model }, w.params || {}) });
      const ms = Math.round(performance.now() - t0);
      const doc = (wr.state || {}).doc;
      const ok = !wr.error && wr.ok && doc !== undefined && doc !== null;
      const fig = el("figure", { class: "ptext" + (ok ? "" : " refused") }, [el("figcaption", {}, [el("b", { text: w.title }), el("span", { class: "lang", text: w.name }), el("span", { class: "sz", text: ok ? ms + " ms here" : "refused" })])]);
      if (ok) {
        const txt = JSON.stringify(doc, null, 2);
        fig.append(el("pre", { text: firstLines(txt, 40) }));
        if (w.ref) {
          const same = canon(await ref(d, w.ref)) === canon(doc);
          fig.append(el("div", { class: "eq " + (same ? "ok" : "no"), text: same ? "✓ the same document as the command line wrote on build " + d.sha : "✕ differs from what the command line wrote on build " + d.sha }));
          if (!same && ta.value === ta.dataset.orig) all = false;
        }
      } else {
        const why = wr.error || Array.from(new Set((wr.failures || []).map((f) => String(f).replace(/^t=[-0-9.]+: /, "").replace(/^step [0-9]+ [a-z_-]+: /, "")))).slice(0, 1).join("") || "no document";
        fig.append(el("p", { class: "why", text: why }));
      }
      fig.append(el("code", { class: "cmd", text: w.system + " · scenario render" + Object.keys(w.params || {}).map((k) => " · " + k + " " + w.params[k]).join("") }));
      grid.append(fig);
    }
    status.className = "status " + (all ? "ok" : "bad");
  };

  /* ---- the other demos ---- */
  const show = {
    simulate: (r) => [el("p", {}, [badge(r.ok, "every expectation holds", "an expectation fails")]), tiles(r.measures || {})].concat((r.failures || []).length ? [list(Array.from(new Set(r.failures.map((f) => esc(String(f).replace(/^t=[-0-9.]+: /, ""))))), () => true)] : []),
    optimize: (r) => [el("p", {}, [badge(!!r.best, "best candidate found", "no candidate meets the constraints"), " " + num(r.candidates || r.evaluated || "") + ((r.candidates || r.evaluated) ? " candidates" : "")])].concat(r.best ? [tiles(Object.assign({}, r.best.params || r.best.set || {}, r.best.value === undefined ? {} : { value: r.best.value }))] : []),
    test: (r) => [el("p", {}, [badge(r.ok, "every scenario passed", "a scenario failed")]), tiles({ scenarios: r.scenarios, failed: r.failed, commands: (r.results || []).reduce((a, s) => a + (s.steps || []).length, 0), refused: (r.results || []).reduce((a, s) => a + (s.steps || []).filter((x) => !x.accepted).length, 0) }),
      list((r.results || []).map((s) => (s.ok ? "✓ " : "✕ ") + esc(s.scenario) + " <small>" + (s.steps || []).length + " commands, covers " + esc(((s.covered || {}).refusals || []).join(", ") || "no refusal") + "</small>"), (i) => !(r.results[i] || {}).ok)],
    placed: (r) => [el("p", {}, [badge((r.scenarios || r.results || []).every((s) => s.ok), "every scenario passed through the placement", "a scenario failed")]), list((r.scenarios || r.results || []).map((s) => (s.ok ? "✓ " : "✕ ") + esc(s.scenario || s.name)))],
    check: (r) => [el("p", {}, [badge(r.ok, "the world is sound", "problems found")]), tiles({ packages: r.packages, declarations: r.declarations, problems: r.problems })],
  };
  const swatches = () => {
    const cs = getComputedStyle(document.documentElement);
    return el("ul", { class: "swatches" }, ["ink", "bg", "card", "teal", "teal-text", "muted", "line", "bad"].map((k) => el("li", {}, [el("i", { style: "background:var(--" + k + ")" }), k + " " + cs.getPropertyValue("--" + k).trim()])));
  };
  for (const panel of panels) {
    const d = DEMOS.find((x) => x.id === panel.dataset.demo);
    const out = panel.querySelector(".out");
    const status = panel.querySelector(".status");
    const btn = panel.querySelector("[data-run]");
    const ctl = {};
    panel.querySelectorAll("input[type=range][data-param]").forEach((c) => c.addEventListener("input", () => { const b = panel.querySelector("[data-show=" + JSON.stringify(c.dataset.param) + "]"); if (b) b.textContent = c.value; }));
    if (d.op === "theme") {
      out.append(swatches());
      document.addEventListener("entaxis-theme", () => { out.textContent = ""; out.append(swatches()); });
      btn.addEventListener("click", () => {
        const cur = document.documentElement.getAttribute("data-theme") || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
        const b = document.querySelector("[data-theme-set=" + JSON.stringify(cur === "dark" ? "light" : "dark") + "]");
        if (b) b.click();
      });
      status.textContent = "Runs in your browser: the page switches its own tokens.";
      continue;
    }
    if (d.op === "poly") {
      const ta = panel.querySelector("[data-doc]");
      fetch("poly/ref/" + d.input).then((r) => r.text()).then((t) => { ta.value = t; ta.dataset.orig = t; ta.placeholder = ""; }).catch(() => { ta.placeholder = "The document could not be loaded."; });
    }
    btn.addEventListener("click", async () => {
      if (ctl.stop) ctl.stop();
      btn.disabled = true;
      status.className = "status";
      status.textContent = "Loading the interpreter and the specifications…";
      const t0 = performance.now();
      try {
        const req = { op: d.op, system: d.system };
        if (d.anim) await animated(panel, d, out, status, ctl);
        else if (d.op === "cc") await ccRun(panel, d, out, status, ctl);
        else if (d.op === "synth") await synthRun(panel, d, out, status);
        else if (d.op === "poly") await polyRun(panel, d, out, status);
        else {
          const p = params(panel);
          if (d.op === "simulate") { req.scenario = d.scenario; req.params = p; }
          if (d.op === "optimize") req.objective = d.objective;
          const r = await ask(d, req);
          out.textContent = "";
          show[d.op](r).forEach((n) => out.append(n));
          status.className = "status " + (r.error ? "bad" : "ok");
          if (r.error) throw new Error(r.error);
        }
        status.textContent = "Done in " + Math.round(performance.now() - t0) + " ms, in your browser.";
      } catch (err) {
        status.className = "status bad";
        status.textContent = "Could not run: " + err.message;
      }
      btn.disabled = false;
    });
  }
})();
