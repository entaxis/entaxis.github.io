"use strict";
(() => {
  const roots = Array.from(document.querySelectorAll(".fly[data-fly]"));
  if (!roots.length) return;
  const RM = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const NS = "http://www.w3.org/2000/svg";
  const el = (tag, attrs, kids) => {
    const svg = tag.indexOf("svg:") === 0;
    const e = svg ? document.createElementNS(NS, tag.slice(4)) : document.createElement(tag);
    Object.keys(attrs || {}).forEach((k) => { if (attrs[k] !== undefined && attrs[k] !== null) e.setAttribute(k, attrs[k]); });
    (kids || []).forEach((c) => { if (c !== null && c !== undefined) e.appendChild(typeof c === "string" ? document.createTextNode(c) : c); });
    return e;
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

  const AXES = ["generalization", "composition", "realization", "contracts", "instantiation", "relations", "foundation"];
  const SHORT = { generalization: "gen", composition: "cmp", realization: "rlz", contracts: "ctr", instantiation: "ins", relations: "rel", foundation: "fnd", similar: "sim" };
  const ANG = {};
  AXES.forEach((x, i) => { ANG[x] = -Math.PI / 2 + i * 2 * Math.PI / AXES.length; });
  const ease = (t) => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const lerp = (a, b, t) => a + (b - a) * t;
  const clip = (s, n) => s.length > n ? s.slice(0, n - 1) + "…" : s;
  const tail = (id) => id.split("/").pop();
  roots.forEach(async (root) => {
    const fig = root.querySelector(".fmap");
    const side = root.querySelector(".fside");
    const crumbs = root.querySelector(".fcrumbs");
    const search = root.querySelector("input[data-fsearch]");
    const list = root.querySelector("datalist");
    const bBack = root.querySelector("[data-fback]"), bFwd = root.querySelector("[data-ffwd]");
    const bIn = root.querySelector("[data-fin]"), bOut = root.querySelector("[data-fout]"), bOpen = root.querySelector("[data-fopen]");
    const vsel = root.querySelector("select[data-fvendor]");
    const status = root.querySelector(".fstatus");
    let D;
    try { D = await (await fetch(root.getAttribute("data-fly"))).json(); } catch (err) { status.textContent = "Could not load the map: " + err.message; return; }
    const X = D.export, W8 = X.weights, WS = AXES.reduce((a, x) => a + W8[x], 0);
    const N = {}, A = {}, B = {};
    X.nodes.forEach((n) => { N[n.id] = n; A[n.id] = []; });
    X.edges.forEach((e) => { if (!N[e.a] || !N[e.b] || e.a === e.b) return; A[e.a].push({ o: e.b, x: e.x, h: e.h, out: true }); A[e.b].push({ o: e.a, x: e.x, h: e.h, out: false }); });
    (D.boxes || []).forEach((b) => { B[b.id] = b; });
    const label = (id) => { const n = N[id]; return n ? (n.kind === "domain" && n.name === n.package ? n.name : n.name || tail(id)) : tail(id); };
    X.nodes.slice().sort((a, b) => a.id < b.id ? -1 : 1).forEach((n) => list.append(el("option", { value: n.id })));
    const narrow = () => matchMedia("(max-width: 820px)").matches;
    let VW = 960, VH = 600, R1 = 190, R2 = 265, CAP = 9;
    const sizeView = () => { if (narrow()) { VW = 420; VH = 400; R1 = 125; R2 = 178; CAP = 5; } else { VW = 960; VH = 600; R1 = 190; R2 = 265; CAP = 9; } };
    sizeView();
    const svg = el("svg:svg", { class: "fsvg", role: "img", "aria-label": "A map of the world of systems around one concept", preserveAspectRatio: "xMidYMid meet" });
    const gE = el("svg:g", { class: "fe" }), gN = el("svg:g", { class: "fnodes" }), gL = el("svg:g", { class: "flabels" }), gB = el("svg:g", { class: "fbox" });
    svg.append(gE, gN, gL, gB);
    fig.textContent = "";
    fig.append(svg);
    const cam = { x: 0, y: 0, s: 1 };
    const setCam = () => { const w = VW / cam.s, h = VH / cam.s; svg.setAttribute("viewBox", (cam.x - w / 2).toFixed(1) + " " + (cam.y - h / 2).toFixed(1) + " " + w.toFixed(1) + " " + h.toFixed(1)); };
    const pos = {};
    const shown = {};
    let focus = X.start, sel = null, hist = [X.start], hi = 0, open = false, vendorMode = "counts", anim = 0, more = [], fitS = 1;
    /* the neighbours of a node, each once, on the strongest axis it shares with it */
    const related = (id) => {
      const by = {};
      AXES.forEach((x) => { by[x] = []; });
      const seen = {};
      AXES.forEach((x) => (A[id] || []).filter((r) => r.x === x).sort((p, q) => label(p.o) < label(q.o) ? -1 : 1).forEach((r) => { if (!seen[r.o] && r.o !== id) { seen[r.o] = 1; by[x].push(r); } }));
      return by;
    };
    const layout = (id, P) => {
      const by = related(id), T = {}, edges = [];
      more = [];
      T[id] = { x: P.x, y: P.y, x0: null };
      const sector = 2 * Math.PI / AXES.length;
      AXES.forEach((x) => {
        const rs = by[x], m = Math.min(rs.length, CAP);
        const step = Math.min(sector * 0.86 / Math.max(m, 1), 0.34);
        rs.slice(0, m).forEach((r, i) => {
          const a = ANG[x] + (i - (m - 1) / 2) * step, rad = m > 3 && i % 2 ? R2 : R1;
          T[r.o] = { x: P.x + rad * Math.cos(a), y: P.y + rad * Math.sin(a), axis: x };
          edges.push({ a: id, b: r.o, x, h: r.h, out: r.out });
        });
        if (rs.length > m) { const a = ANG[x] + ((m - 1) / 2 + 0.9) * step; more.push({ x: P.x + (R2 + 34) * Math.cos(a), y: P.y + (R2 + 34) * Math.sin(a), n: rs.length - m, axis: x }); }
      });
      /* the similar, dashed, where the related leave room: on the map too while it is not crowded */
      const nrel = Object.keys(T).length - 1;
      if (nrel <= 24) {
        const used = Object.keys(T).filter((k) => k !== id).map((k) => Math.atan2(T[k].y - P.y, T[k].x - P.x));
        const R3 = nrel > 8 ? R2 + 60 : R2;
        ((N[id] && N[id].similar) || []).filter((s) => !T[s.id] && N[s.id]).forEach((s) => {
          let best = 0, bd = -1;
          for (let i = 0; i < 48; i++) { const a = i * Math.PI / 24, d = used.reduce((m, u) => Math.min(m, Math.abs(Math.atan2(Math.sin(a - u), Math.cos(a - u)))), 9); if (d > bd) { bd = d; best = a; } }
          used.push(best);
          T[s.id] = { x: P.x + R3 * Math.cos(best), y: P.y + R3 * Math.sin(best), axis: "similar", sim: s.score };
          edges.push({ a: id, b: s.id, x: "similar", h: "similar " + s.score.toFixed(3), out: true });
        });
      }
      return { T, edges };
    };
    const nodeEl = (id) => {
      const n = N[id] || { kind: "concept" };
      const g = el("svg:g", { class: "fn k-" + n.kind, tabindex: "-1", "data-id": id });
      const shape = n.kind === "package" ? el("svg:rect", { x: "-12", y: "-12", width: "24", height: "24", rx: "5" })
        : n.kind === "system" ? el("svg:rect", { x: "-11", y: "-9", width: "22", height: "18", rx: "3" })
        : n.kind === "contract" ? el("svg:rect", { x: "-8", y: "-8", width: "16", height: "16", transform: "rotate(45)" })
        : el("svg:circle", { r: "12" });
      shape.setAttribute("class", "fs");
      const badge = el("svg:text", { class: "fvb", x: "14", y: "-11" }, [""]);
      const t = el("svg:title", {}, [id + " · " + n.kind + (n.summary ? " · " + clip(n.summary, 160) : "")]);
      g.append(t, shape, badge);
      g.addEventListener("click", (ev) => { ev.stopPropagation(); go(id, true); });
      return { g, badge, text: el("svg:text", { class: "fnl" }, [clip(label(id), 26)]) };
    };
    const vendorBadges = () => Object.keys(shown).forEach((id) => { const n = N[id], v = n && n.vendor || 0; shown[id].badge.textContent = vendorMode === "counts" && v ? "+" + v : ""; });
    let cur = { T: {}, edges: [] };
    /* the camera scale that shows the concept, its related and its similar with their names */
    const fitOf = (L, P) => {
      let hx = 60, hy = 40;
      Object.keys(L.T).forEach((k) => { hx = Math.max(hx, Math.abs(L.T[k].x - P.x)); hy = Math.max(hy, Math.abs(L.T[k].y - P.y)); });
      const s = Math.min(Math.max(Math.min(VW / 2 / (hx + (narrow() ? 120 : 110)), VH / 2 / (hy + 46)), 0.5), 1.7);
      OPEN = Math.max(2.2, s * 1.7);
      return s;
    };
    const draw = (id, push) => {
      const prev = pos[focus] || { x: 0, y: 0 };
      let P = pos[id];
      if (!P) { const k = (id.length * 37) % 360 * Math.PI / 180; P = { x: prev.x + 520 * Math.cos(k), y: prev.y + 520 * Math.sin(k) }; }
      const L = layout(id, P);
      const from = {};
      Object.keys(L.T).forEach((k) => { from[k] = pos[k] ? { x: pos[k].x, y: pos[k].y } : { x: P.x, y: P.y }; });
      Object.keys(shown).forEach((k) => { if (!L.T[k]) { shown[k].leaving = true; } });
      Object.keys(L.T).forEach((k) => {
        if (!shown[k]) { const ne = nodeEl(k); shown[k] = ne; gN.append(ne.g); gL.append(ne.text); }
        shown[k].leaving = false;
        shown[k].g.classList.toggle("focus", k === id);
        shown[k].g.setAttribute("data-axis", L.T[k].axis || "");
        shown[k].g.classList.toggle("simn", L.T[k].sim !== undefined);
      });
      vendorBadges();
      gE.textContent = "";
      const lines = L.edges.map((e) => { const l = el("svg:line", { class: "fw ax-" + SHORT[e.x] }); gE.append(l); return { e, l }; });
      const lab0 = gL.querySelectorAll(".fel, .fmore");
      lab0.forEach((x) => x.remove());
      gL.classList.add("hide");
      const c0 = { x: cam.x, y: cam.y, s: cam.s }, s1 = fitOf(L, P);
      fitS = s1;
      svg.style.setProperty("--fz", ((narrow() ? 0.8 : 1) / s1).toFixed(3));
      const dist = Math.hypot(P.x - c0.x, P.y - c0.y);
      const dur = RM ? 0 : Math.min(1100, 520 + dist * 0.6);
      const t0 = performance.now(), my = ++anim;
      const frame = (now) => {
        if (my !== anim) return;
        const t = dur ? Math.min(1, (now - t0) / dur) : 1, k = ease(t);
        cam.x = lerp(c0.x, P.x, k); cam.y = lerp(c0.y, P.y, k);
        cam.s = lerp(c0.s, s1, k) * (1 - (dist > 40 ? 0.32 : 0) * Math.sin(Math.PI * k));
        setCam();
        Object.keys(L.T).forEach((n) => { const a = from[n], b = L.T[n]; pos[n] = { x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k) }; shown[n].g.setAttribute("transform", "translate(" + pos[n].x.toFixed(1) + " " + pos[n].y.toFixed(1) + ")"); shown[n].g.style.opacity = "1"; });
        Object.keys(shown).forEach((n) => { if (shown[n].leaving) { shown[n].g.style.opacity = String(1 - k); shown[n].text.style.opacity = String(1 - k); } });
        lines.forEach(({ e, l }) => { const a = pos[e.a], b = pos[e.b]; l.setAttribute("x1", a.x.toFixed(1)); l.setAttribute("y1", a.y.toFixed(1)); l.setAttribute("x2", b.x.toFixed(1)); l.setAttribute("y2", b.y.toFixed(1)); });
        if (t < 1) { requestAnimationFrame(frame); return; }
        Object.keys(shown).forEach((n) => { if (shown[n].leaving) { shown[n].g.remove(); shown[n].text.remove(); delete shown[n]; } });
        labels(id, L);
        gL.classList.remove("hide");
        if (open) openBox(true, cam.s);
      };
      requestAnimationFrame(frame);
      cur = L;
      focus = id;
    };
    /* node names, then edge names, through the same placer as the topology: none over a node, a wire or another name */
    const labels = (id, L) => {
      const ids = Object.keys(L.T), fz = (narrow() ? 0.8 : 1) / fitS, LW = VW / fitS, LH = VH / fitS, ox = pos[id].x - LW / 2, oy = pos[id].y - LH / 2;
      const circles = ids.map((k) => [pos[k].x - ox, pos[k].y - oy, (k === id ? 22 : 14) * Math.max(fz, 0.8)]);
      const segs = L.edges.map((e) => [pos[e.a].x - ox, pos[e.a].y - oy, pos[e.b].x - ox, pos[e.b].y - oy]);
      const nl = placeLabels(LW, LH, circles, segs, ids.map((k) => {
        const x = pos[k].x - ox, y = pos[k].y - oy, t = clip(label(k), 26), d = (k === id ? 22 : 15) * Math.max(fz, 0.8) + (k === id ? 19 : 15.5) * fz * 0.6;
        return { text: t, px: (k === id ? 19 : 15.5) * fz, bold: k === id, cands: [[x, y + d + 4, "middle"], [x, y - d + 6, "middle"], [x + 20 * fz, y + 5 * fz, "start"], [x - 20 * fz, y + 5 * fz, "end"], [x + 14 * fz, y + d + 4, "start"], [x - 14 * fz, y + d + 4, "end"], [x, y + d + 16 * fz, "middle"], [x, y - d - 6 * fz, "middle"]] };
      }), []);
      ids.forEach((k, i) => { const c = nl.at[i], t = shown[k].text; t.setAttribute("x", (c[0] + ox).toFixed(1)); t.setAttribute("y", (c[1] + oy).toFixed(1)); t.setAttribute("text-anchor", c[2]); t.setAttribute("class", "fnl" + (k === id ? " focus" : "")); t.style.opacity = "1"; });
      const LE = L.edges.filter((e) => !(narrow() && e.x === "similar"));
      if (LE.length <= (narrow() ? 9 : 20)) {
        const el2 = placeLabels(LW, LH, circles, segs, LE.map((e) => {
          const a = pos[e.a], b = pos[e.b], cands = [];
          [0.55, 0.45, 0.65, 0.35].forEach((t) => { const x = lerp(a.x, b.x, t) - ox, y = lerp(a.y, b.y, t) - oy; cands.push([x, y - 6 * fz, "middle"], [x, y + 14 * fz, "middle"], [x + 7 * fz, y + 4 * fz, "start"], [x - 7 * fz, y + 4 * fz, "end"]); });
          return { text: clip(e.h, 22), px: 12 * fz, bold: false, cands };
        }), nl.boxes);
        LE.forEach((e, i) => { const c = el2.at[i]; gL.append(el("svg:text", { class: "fel ax-" + SHORT[e.x], x: (c[0] + ox).toFixed(1), y: (c[1] + oy).toFixed(1), "text-anchor": c[2] }, [clip(e.h, 22)])); });
      }
      more.forEach((m) => gL.append(el("svg:text", { class: "fmore ax-" + SHORT[m.axis], x: m.x.toFixed(1), y: m.y.toFixed(1), "text-anchor": "middle" }, ["+" + m.n + " more"])));
      markSel();
    };
    const markSel = () => Object.keys(shown).forEach((k) => shown[k].g.classList.toggle("sel", k === sel && k !== focus));
    /* the side: what the concept is, its related by axis, its similar ranked with each axis of the score */
    const sideFor = (id) => {
      const n = N[id] || {}, by = related(id);
      side.textContent = "";
      side.append(el("h3", {}, [label(id)]), el("p", { class: "fmeta" }, [[n.kind, n.layer ? "layer " + n.layer : "", n.package && n.package !== id ? "package " + n.package : ""].filter((x) => x).join(" · ")]));
      if (n.summary) side.append(el("p", { class: "fsum" }, [clip(n.summary, 300)]));
      if (vendorMode === "counts" && n.vendor) side.append(el("p", { class: "fmeta" }, [n.vendor + " vendor packages touch it; the vendor layer is counted, not named."]));
      const sims = n.similar || [];
      side.append(el("h4", {}, ["Similar, ranked"]));
      if (!sims.length) side.append(el("p", { class: "fmeta" }, [n.similar === null || n.similar === undefined ? "Not computed for this concept: it is on the edge of the export." : "Nothing shares a neighbour with it."]));
      else {
        const ol = el("ol", { class: "fsim" });
        sims.forEach((s) => {
          const bar = el("span", { class: "fbar", "aria-hidden": "true" }, AXES.map((x) => { const w = 100 * W8[x] * (s.axes[x] || 0) / WS; return w > 0 ? el("i", { class: "ax-" + SHORT[x], style: "width:" + w.toFixed(1) + "%" }) : null; }));
          const bd = el("span", { class: "fbd", role: "tooltip" }, AXES.filter((x) => s.axes[x] > 0).map((x) => el("span", {}, [el("i", { class: "ax-" + SHORT[x] }), x + " " + s.axes[x] + " × " + W8[x]])));
          const b = el("button", { type: "button", "data-go": s.id, title: s.id }, [clip(label(s.id), 30)]);
          ol.append(el("li", {}, [b, el("span", { class: "fsc" }, [s.score.toFixed(3)]), bar, bd]));
        });
        side.append(ol);
      }
      side.append(el("h4", {}, ["Related, by axis"]));
      const dl = el("dl", { class: "frel" });
      AXES.forEach((x) => { if (!by[x].length) return; dl.append(el("dt", { class: "ax-" + SHORT[x] }, [x + " · " + by[x].length])); dl.append(el("dd", {}, by[x].slice(0, 12).map((r) => el("button", { type: "button", "data-go": r.o, title: r.h + " " + r.o }, [clip(label(r.o), 24)])).concat(by[x].length > 12 ? [el("span", { class: "fmeta" }, ["+" + (by[x].length - 12)])] : []))); });
      side.append(dl);
    };
    const crumb = () => {
      crumbs.textContent = "";
      hist.forEach((id, i) => { const b = el("button", { type: "button", "data-hi": String(i), "aria-current": i === hi ? "step" : null }, [clip(label(id), 22)]); crumbs.append(el("li", {}, [b])); });
      bBack.disabled = hi === 0; bFwd.disabled = hi >= hist.length - 1;
    };
    const go = (id, push) => {
      if (!N[id]) return;
      if (push && id !== focus) { hist = hist.slice(0, hi + 1).concat([id]); hi = hist.length - 1; }
      sel = null;
      if (open && id !== focus) closeBox(true);
      draw(id);
      sideFor(id);
      crumb();
      bOpen.disabled = !hasBox(id);
      status.textContent = label(id) + ": " + (N[id].kind) + (hasBox(id) ? "; zoom in to open its diagram." : ".");
    };
    side.addEventListener("click", (ev) => { const b = ev.target.closest("[data-go]"); if (b) go(b.getAttribute("data-go"), true); });
    crumbs.addEventListener("click", (ev) => { const b = ev.target.closest("[data-hi]"); if (b) { hi = Number(b.getAttribute("data-hi")); go(hist[hi], false); } });
    bBack.addEventListener("click", () => { if (hi > 0) { hi--; go(hist[hi], false); } });
    bFwd.addEventListener("click", () => { if (hi < hist.length - 1) { hi++; go(hist[hi], false); } });
    const find = (q) => { q = q.trim().toLowerCase(); if (!q) return null; return X.nodes.find((n) => n.id.toLowerCase() === q) || X.nodes.find((n) => (n.name || "").toLowerCase() === q) || X.nodes.find((n) => n.id.toLowerCase().indexOf(q) >= 0); };
    const doSearch = () => { const n = find(search.value); if (n) { go(n.id, true); search.value = ""; } else status.textContent = "No concept on this map matches " + search.value + "."; };
    search.addEventListener("change", doSearch);
    search.addEventListener("keydown", (ev) => { if (ev.key === "Enter") { ev.preventDefault(); doSearch(); } });
    vsel.addEventListener("change", () => { vendorMode = vsel.value; root.classList.toggle("novendor", vendorMode !== "counts"); vendorBadges(); sideFor(focus); });
    /* zoom: buttons, keys, and the wheel while the map has the focus; past the threshold the centred concept opens */
    let OPEN = 2.4;
    const zoomTo = (s) => {
      const s0 = cam.s, s1 = Math.max(0.5, Math.min(6, s)), t0 = performance.now(), my = ++anim, dur = RM ? 0 : 380;
      const P = pos[focus];
      const c0 = { x: cam.x, y: cam.y };
      const frame = (now) => {
        if (my !== anim) return;
        const t = dur ? Math.min(1, (now - t0) / dur) : 1, k = ease(t);
        cam.s = lerp(s0, s1, k);
        if (s1 >= OPEN) { cam.x = lerp(c0.x, P.x, k); cam.y = lerp(c0.y, P.y, k); }
        setCam();
        if (t < 1) requestAnimationFrame(frame);
      };
      requestAnimationFrame(frame);
      if (s1 >= OPEN && !open && hasBox(focus)) openBox(false, s1);
      if (s1 < OPEN * 0.8 && open) closeBox(false);
    };
    bIn.addEventListener("click", () => zoomTo(cam.s * 1.5));
    bOut.addEventListener("click", () => zoomTo(cam.s / 1.5));
    bOpen.addEventListener("click", () => zoomTo(open ? fitS : OPEN * 1.15));
    fig.addEventListener("wheel", (ev) => { if (document.activeElement !== fig && !ev.ctrlKey) return; ev.preventDefault(); zoomTo(cam.s * (ev.deltaY < 0 ? 1.25 : 0.8)); }, { passive: false });
    let drag = null;
    fig.addEventListener("pointerdown", (ev) => { if (ev.target.closest(".fn")) return; drag = { x: ev.clientX, y: ev.clientY, cx: cam.x, cy: cam.y }; fig.setPointerCapture(ev.pointerId); });
    fig.addEventListener("pointermove", (ev) => { if (!drag) return; const r = svg.getBoundingClientRect(), k = (VW / cam.s) / r.width; cam.x = drag.cx - (ev.clientX - drag.x) * Math.max(k, (VH / cam.s) / r.height); cam.y = drag.cy - (ev.clientY - drag.y) * Math.max(k, (VH / cam.s) / r.height); setCam(); });
    fig.addEventListener("pointerup", () => { drag = null; });
    fig.addEventListener("keydown", (ev) => {
      const k = ev.key;
      if (k === "+" || k === "=") { ev.preventDefault(); zoomTo(cam.s * 1.5); return; }
      if (k === "-") { ev.preventDefault(); zoomTo(cam.s / 1.5); return; }
      if (k === "Backspace") { ev.preventDefault(); if (open) { zoomTo(fitS); return; } if (hi > 0) { hi--; go(hist[hi], false); } return; }
      if (k === "Escape" && open) { ev.preventDefault(); zoomTo(fitS); return; }
      if (k === "Enter") { ev.preventDefault(); if (sel && sel !== focus) go(sel, true); else if (hasBox(focus)) zoomTo(open ? fitS : OPEN * 1.15); return; }
      const dir = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[k];
      if (!dir || open) return;
      ev.preventDefault();
      const o = pos[sel || focus];
      let best = null, bc = Infinity;
      Object.keys(cur.T).forEach((id) => { if (id === (sel || focus)) return; const p = pos[id], dx = p.x - o.x, dy = p.y - o.y, d = Math.hypot(dx, dy) || 1, cos = (dx * dir[0] + dy * dir[1]) / d; if (cos < 0.35) return; const c = d * (2 - cos); if (c < bc) { bc = c; best = id; } });
      if (best) { sel = best; markSel(); status.textContent = "Selected " + label(best) + " (" + (cur.T[best].axis || "") + "); Enter flies there."; }
    });
    /* the diagram of a concept, from its declaration */
    const hasBox = (id) => { const n = N[id]; return !!n && (!!B[id] || n.kind === "package" || n.kind === "domain" || n.kind === "contract"); };
    const W0 = () => (narrow() ? 520 : 960);
    const boxSvg = (id) => {
      const n = N[id], g = el("svg:g", { class: "fdg" });
      const obst = [], wires = [], wl = [];
      const T = (x, y, cls, s, anchor) => el("svg:text", { x: x.toFixed(1), y: y.toFixed(1), class: cls, "text-anchor": anchor || "start" }, [s]);
      const out = (A[id] || []).filter((r) => r.out && r.h.indexOf("adapter ") === 0);
      let w = W0(), h;
      if (B[id]) {
        const b = B[id], parts = b.parts || [], nar = narrow();
        const left = b.ports.filter((p) => p.requires), right = b.ports.filter((p) => p.offers);
        const M = nar ? 18 : 120, top = 88;
        if (parts.length) {
          const cols = nar ? 2 : parts.length <= 3 ? parts.length : parts.length === 4 ? 2 : parts.length <= 9 ? 3 : 4, rows = Math.ceil(parts.length / cols);
          const pw = nar ? 190 : 180, ph = 60, gx = nar ? 50 : 56, gy = 64;
          const iw = cols * pw + (cols - 1) * gx;
          w = Math.max(iw + 2 * M + 80, nar ? 520 : 700);
          h = top + rows * ph + (rows - 1) * gy + 60 + (out.length ? 70 : 0);
          const x0 = (w - iw) / 2, bx = M, bw = w - 2 * M, bh = h - (out.length ? 70 : 0);
          g.append(el("svg:rect", { class: "fbx", x: String(bx), y: "8", width: String(bw), height: String(bh - 8), rx: "10" }));
          g.append(T(bx + 14, 32, "fbt", label(id)), T(bx + 14, 48, "fbk", "system · " + (n.package || "") + " · " + parts.length + " parts, " + b.links.length + " links"));
          const gw = el("svg:g", { class: "fwires" });
          g.append(gw);
          const at = {};
          parts.forEach((p, i) => {
            const c = i % cols, r = Math.floor(i / cols), x = x0 + c * (pw + gx), y = top + 10 + r * (ph + gy);
            at[p.name] = { x, y, w: pw, h: ph };
            g.append(el("svg:rect", { class: "fpt", x: String(x), y: String(y), width: String(pw), height: String(ph), rx: "7" }));
            g.append(T(x + pw / 2, y + 23, "fpn", clip(p.name, 22), "middle"), T(x + pw / 2, y + 41, "fpk", clip(tail(p.system), 26), "middle"));
            obst.push({ x0: x, y0: y, x1: x + pw, y1: y + ph });
          });
          const portAt = {};
          const ports = (ps, side) => ps.forEach((p, i) => { const y = 8 + (bh - 8) * (i + 1) / (ps.length + 1), x = side < 0 ? bx : bx + bw; portAt[p.name] = { x, y, side }; g.append(el("svg:rect", { class: "fpo", x: String(x - 5), y: String(y - 5), width: "10", height: "10" })); if (!nar) { g.append(T(x + (side < 0 ? -10 : 10), y - 2, "fpl", p.name, side < 0 ? "end" : "start"), T(x + (side < 0 ? -10 : 10), y + 11, "fpc", clip(tail(p.requires || p.offers), 22), side < 0 ? "end" : "start")); } });
          ports(left, -1); ports(right, 1);
          const anchor = (s, toward) => { const part = s.split(".")[0], q = at[part]; if (q) { const cx = q.x + q.w / 2, cy = q.y + q.h / 2, dx = toward.x - cx, dy = toward.y - cy; return Math.abs(dx) * q.h > Math.abs(dy) * q.w ? { x: cx + Math.sign(dx) * q.w / 2, y: cy } : { x: cx, y: cy + Math.sign(dy) * q.h / 2 }; } const p = portAt[s] || portAt[s.split(".").pop()]; return p ? { x: p.x, y: p.y } : null; };
          const ctr = (s) => { const q = at[s.split(".")[0]]; if (q) return { x: q.x + q.w / 2, y: q.y + q.h / 2 }; const p = portAt[s] || portAt[s.split(".").pop()]; return p || { x: w / 2, y: h / 2 }; };
          const ends = [];
          b.links.forEach((l) => {
            let a = anchor(l.from, ctr(l.to)), z = anchor(l.to, ctr(l.from));
            if (!a || !z) return;
            const qa = at[l.from.split(".")[0]], qz = at[l.to.split(".")[0]];
            let c = { x: (a.x + z.x) / 2, y: (a.y + z.y) / 2 };
            if (qa && qz && qa !== qz && Math.abs(qa.y - qz.y) < 4) {
              /* two parts in one row: the wire arcs over the gap above them, where its name fits */
              const dir = qz.x > qa.x ? 1 : -1;
              a = { x: qa.x + qa.w / 2 + dir * qa.w / 4, y: qa.y };
              z = { x: qz.x + qz.w / 2 - dir * qz.w / 4, y: qz.y };
              c = { x: (a.x + z.x) / 2, y: qa.y - 58 };
            }
            gw.append(el("svg:path", { class: "fwire", d: "M" + a.x.toFixed(1) + " " + a.y.toFixed(1) + " Q" + c.x.toFixed(1) + " " + c.y.toFixed(1) + " " + z.x.toFixed(1) + " " + z.y.toFixed(1) }));
            ends.push(el("svg:circle", { class: "fend", cx: z.x.toFixed(1), cy: z.y.toFixed(1), r: "3.5" }));
            wires.push([a.x, a.y, c.x, c.y], [c.x, c.y, z.x, z.y]);
            wl.push({ a, z, c, text: l.from.split(".").pop() + " → " + l.to.split(".").pop() });
          });
          ends.forEach((e) => g.append(e));
        } else {
          const st = b.state || [], ops = b.ops || [], rows = Math.max(Math.min(st.length, 8), Math.min(ops.length, 8), 1);
          w = nar ? 520 : 760; h = 70 + rows * 18 + 30 + (out.length ? 70 : 0);
          const bx = M, bw = w - 2 * M, bh = h - (out.length ? 70 : 0);
          g.append(el("svg:rect", { class: "fbx", x: String(bx), y: "8", width: String(bw), height: String(bh - 8), rx: "10" }));
          g.append(T(bx + 14, 32, "fbt", label(id)), T(bx + 14, 48, "fbk", "system · " + (n.package || "") + " · no parts"));
          const col = (title, xs, x) => { g.append(T(x, 72, "fbh", title)); xs.slice(0, 8).forEach((s, i) => g.append(T(x, 90 + i * 18, "fbi", clip(s, 24)))); if (xs.length > 8) g.append(T(x, 90 + 8 * 18, "fbk", "+" + (xs.length - 8))); };
          col("state", st, bx + 24); col("operations", ops, bx + bw / 2 + 8);
          const ports = (ps, side) => ps.forEach((p, i) => { const y = 8 + (bh - 8) * (i + 1) / (ps.length + 1), x = side < 0 ? bx : bx + bw; g.append(el("svg:rect", { class: "fpo", x: String(x - 5), y: String(y - 5), width: "10", height: "10" })); if (!nar) g.append(T(x + (side < 0 ? -10 : 10), y - 2, "fpl", p.name, side < 0 ? "end" : "start"), T(x + (side < 0 ? -10 : 10), y + 11, "fpc", clip(tail(p.requires || p.offers), 22), side < 0 ? "end" : "start")); });
          ports(b.ports.filter((p) => p.requires), -1); ports(b.ports.filter((p) => p.offers), 1);
        }
      } else {
        /* a package or a domain: the systems its package declares as boxes, the parts and kinds between them as wires, its contracts and domains named */
        const pkg = n.kind === "package" ? id : n.package;
        const mem = (A[pkg] || []).filter((r) => r.out && r.h === "declares").map((r) => r.o).filter((m, i, a) => a.indexOf(m) === i);
        const isC = n.kind === "contract", kind = (m) => (N[m] || {}).kind || "";
        const sys = mem.filter((m) => kind(m) === "system"), ctrs = mem.filter((m) => kind(m) === "contract"), doms = mem.filter((m) => kind(m) === "domain");
        const items = isC ? [] : sys.length ? sys : mem;
        items.forEach((m) => (A[m] || []).filter((r) => r.out && r.h.indexOf("adapter ") === 0 && items.indexOf(r.o) < 0).forEach((r) => out.push({ o: r.o, h: r.h, from: m })));
        const nar = narrow();
        const cols = nar ? Math.min(3, Math.max(1, items.length)) : Math.min(5, Math.max(1, Math.ceil(Math.sqrt(items.length * 0.8)))), rows = Math.max(1, Math.ceil(items.length / cols));
        const pw = nar ? 140 : 170, ph = 44, gx = nar ? 20 : 36, gy = nar ? 30 : 40, M = 30, top = 70;
        const iw = cols * pw + (cols - 1) * gx;
        w = Math.max(iw + 2 * M, nar ? 460 : 760);
        const named = isC ? [] : [["contracts", ctrs], ["domains", doms]].filter((p) => p[1].length && items !== mem);
        h = isC ? 170 : top + rows * ph + (rows - 1) * gy + 26 + named.length * 18;
        const ux = (A[isC ? id : pkg] || []).filter((r) => r.out && r.h === "uses").map((r) => r.o);
        const extra = isC ? (A[id] || []).filter((r) => !r.out && r.x === "contracts") : [];
        const bh = h, cw = Math.floor((w - M - 28) / 6.2);
        h += out.length ? 70 : 0;
        g.append(el("svg:rect", { class: "fbx" + (isC ? " ctr" : ""), x: String(M / 2), y: "8", width: String(w - M), height: String(bh - 8), rx: isC ? "40" : "10" }));
        g.append(T(M / 2 + 14, 32, "fbt", isC ? label(id) : "package " + pkg));
        g.append(T(M / 2 + 14, 50, "fbk", clip(isC ? "contract · " + (n.package || "") : (n.kind === "domain" ? "declares the domain " + label(id) + " · " : "") + sys.length + " systems, " + ctrs.length + " contracts, " + doms.length + " domains on this map" + (ux.length ? " · uses " + ux.join(", ") : ""), cw)));
        if (isC) {
          const off = extra.filter((r) => r.h.indexOf("offers") === 0).length, need = extra.filter((r) => r.h.indexOf("needs") === 0).length;
          g.append(T(w / 2, 96, "fpn", "offered by " + off + " and needed by " + need + " systems on this map", "middle"));
          if (n.summary) g.append(T(w / 2, 122, "fpk", clip(n.summary, nar ? 60 : 110), "middle"));
        }
        named.forEach((p, i) => g.append(T(M / 2 + 14, bh - 14 - (named.length - 1 - i) * 18, "fbk", clip(p[0] + ": " + p[1].map(label).join(", "), cw))));
        const at = {}, x0 = (w - iw) / 2, gw = el("svg:g", { class: "fwires" }), ends = [];
        g.append(gw);
        items.forEach((m, i) => {
          const c = i % cols, r = Math.floor(i / cols), x = x0 + c * (pw + gx), y = top + r * (ph + gy), k = kind(m);
          at[m] = { x, y, w: pw, h: ph };
          g.append(el("svg:rect", { class: "fpt k-" + k + (m === id ? " me" : ""), x: String(x), y: String(y), width: String(pw), height: String(ph), rx: k === "contract" ? "20" : k === "domain" ? "14" : "6" }));
          g.append(T(x + pw / 2, y + 19, "fpn", clip(label(m), nar ? 17 : 20), "middle"), T(x + pw / 2, y + 34, "fpk", (B[m] && B[m].parts.length ? B[m].parts.length + " parts" : k), "middle"));
          obst.push({ x0: x, y0: y, x1: x + pw, y1: y + ph });
        });
        const edge = (q, r) => { const cx = q.x + q.w / 2, cy = q.y + q.h / 2, dx = r.x + r.w / 2 - cx, dy = r.y + r.h / 2 - cy; return Math.abs(dx) * q.h > Math.abs(dy) * q.w ? { x: cx + Math.sign(dx) * q.w / 2, y: cy + dy * 0.1 } : { x: cx + dx * 0.1, y: cy + Math.sign(dy) * q.h / 2 }; };
        const done = {};
        items.forEach((m) => (A[m] || []).filter((r) => r.out && at[r.o] && r.o !== m && r.x !== "foundation" && r.x !== "contracts").forEach((r) => {
          const key = m + ">" + r.o;
          if (done[key]) { done[key].n++; done[key].lab.text = done[key].base + " ×" + done[key].n; return; }
          const a = edge(at[m], at[r.o]), z = edge(at[r.o], at[m]);
          const mx = (a.x + z.x) / 2, my = (a.y + z.y) / 2, bend = Math.abs(a.y - z.y) < 4 ? -22 : Math.abs(a.x - z.x) < 4 ? 22 : 0, c = { x: mx + (Math.abs(a.x - z.x) < 4 ? bend : 0), y: my + (Math.abs(a.y - z.y) < 4 ? bend : 0) };
          gw.append(el("svg:path", { class: "fwire ax-" + SHORT[r.x], d: "M" + a.x.toFixed(1) + " " + a.y.toFixed(1) + " Q" + c.x.toFixed(1) + " " + c.y.toFixed(1) + " " + z.x.toFixed(1) + " " + z.y.toFixed(1) }));
          ends.push(el("svg:circle", { class: "fend ax-" + SHORT[r.x], cx: z.x.toFixed(1), cy: z.y.toFixed(1), r: "3.5" }));
          wires.push([a.x, a.y, c.x, c.y], [c.x, c.y, z.x, z.y]);
          const base = r.x === "composition" ? "part" : r.h.indexOf("adapter ") === 0 ? "adapter " + tail(r.h) : r.h;
          const lab = { a, z, c, text: base, ax: r.x };
          done[key] = { n: 1, lab, base };
          wl.push(lab);
        }));
        ends.forEach((e) => g.append(e));
      }
      /* adapters: crossings out of the box, each to the type it realizes */
      const bot = h - (out.length ? 70 : 0);
      out.slice(0, 4).forEach((r, i) => {
        const x = w * (i + 1) / (Math.min(out.length, 4) + 1);
        g.append(el("svg:path", { class: "fxing", d: "M" + x + " " + (bot - 22) + " L" + x + " " + (bot + 34) }));
        g.append(el("svg:rect", { class: "fxd", x: String(x - 7), y: String(bot - 7), width: "14", height: "14", transform: "rotate(45 " + x + " " + bot + ")" }));
        g.append(T(x, bot + 50, "fxt", clip("→ " + label(r.o), narrow() ? 18 : 30), "middle"), T(x, bot + 64, "fbk", clip((r.h.indexOf("adapter ") === 0 ? "adapter " + tail(r.h) : r.h) + (r.from ? " · " + tail(r.from) : ""), narrow() ? 26 : 44), "middle"));
      });
      /* a wire name at the point of its curve where it meets the fewest boxes, wires and names */
      const lp = placeLabels(w, h, [], wires, wl.map((q) => { const c = [], k = q.c || { x: (q.a.x + q.z.x) / 2, y: (q.a.y + q.z.y) / 2 }; [0.5, 0.4, 0.6, 0.3, 0.7, 0.2, 0.8].forEach((t) => { const u = 1 - t, x = u * u * q.a.x + 2 * u * t * k.x + t * t * q.z.x, y = u * u * q.a.y + 2 * u * t * k.y + t * t * q.z.y; c.push([x, y - 6, "middle"], [x, y + 15, "middle"], [x + 8, y + 4, "start"], [x - 8, y + 4, "end"]); }); return { text: q.text, px: 12.5, bold: false, cands: c }; }), obst);
      /* a name that would sit on a box is left out: the colour of its wire still says its axis */
      wl.forEach((q, i) => { const c = lp.at[i], lb = labelBox(c, q.text, 12.5, false); if (obst.some((o) => overlaps(lb, o))) return; g.append(T(c[0], c[1], "fwl" + (q.ax ? " ax-" + SHORT[q.ax] : ""), q.text, c[2])); });
      return { g, w, h };
    };
    let boxAt = null;
    const openBox = (quick, s) => {
      if (!hasBox(focus)) return;
      const d = boxSvg(focus), P = pos[focus];
      const k = Math.min((VW / s) * 0.94 / d.w, (VH / s) * 0.9 / d.h);
      gB.textContent = "";
      gB.append(d.g);
      boxAt = { P, k, d };
      const tr = (s) => "translate(" + (P.x - d.w * k * s / 2).toFixed(2) + " " + (P.y - d.h * k * s / 2).toFixed(2) + ") scale(" + (k * s).toFixed(4) + ")";
      open = true;
      root.classList.add("isopen");
      fig.setAttribute("aria-label", "The diagram of " + label(focus) + " from its declaration");
      if (RM || quick) { d.g.setAttribute("transform", tr(1)); d.g.style.opacity = "1"; return; }
      const t0 = performance.now();
      const frame = (now) => { const t = Math.min(1, (now - t0) / 420), e = ease(t); d.g.setAttribute("transform", tr(0.15 + 0.85 * e)); d.g.style.opacity = String(e); if (t < 1 && open) requestAnimationFrame(frame); };
      requestAnimationFrame(frame);
      status.textContent = "Opened " + label(focus) + ": its diagram from its declaration. Zoom out to fold it back.";
    };
    const closeBox = (quick) => {
      open = false;
      root.classList.remove("isopen");
      fig.setAttribute("aria-label", "A map of the world of systems around one concept");
      const g = gB.firstChild;
      if (!g || RM || quick || !boxAt) { gB.textContent = ""; return; }
      const { P, k, d } = boxAt, t0 = performance.now();
      const frame = (now) => { const t = Math.min(1, (now - t0) / 360), e = ease(t), s = 1 - 0.85 * e; g.setAttribute("transform", "translate(" + (P.x - d.w * k * s / 2).toFixed(2) + " " + (P.y - d.h * k * s / 2).toFixed(2) + ") scale(" + (k * s).toFixed(4) + ")"); g.style.opacity = String(1 - e); if (t < 1 && !open) requestAnimationFrame(frame); else if (!open) g.remove(); };
      requestAnimationFrame(frame);
    };
    fig.addEventListener("click", (ev) => { if (!ev.target.closest(".fn")) fig.focus(); });
    let rs = 0;
    addEventListener("resize", () => { clearTimeout(rs); rs = setTimeout(() => { const w = VW; sizeView(); if (w !== VW) { Object.keys(pos).forEach((k) => delete pos[k]); gN.textContent = ""; gL.textContent = ""; Object.keys(shown).forEach((k) => delete shown[k]); cam.x = 0; cam.y = 0; cam.s = 1; draw(focus); } }, 200); });
    pos[X.start] = { x: 0, y: 0 };
    setCam();
    root._fly = { go: (id) => go(id, true), back: () => { if (hi > 0) { hi--; go(hist[hi], false); } }, zoom: (s) => zoomTo(s), open: () => zoomTo(OPEN * 1.15), close: () => zoomTo(fitS), state: () => ({ focus, open, hist: hist.slice(), hi, s: cam.s }) };
    go(X.start, false);
    root.classList.add("ready");
  });
})();
