
"use strict";
(() => {
  const root = document.querySelector(".world-browser");
  if (!root) return;
  const get = (id) => document.getElementById("world-" + id);
  const canvas = get("canvas"),
    plot = canvas.getContext("2d");
  const field = get("query"),
    matches = get("matches"),
    color = get("color");
  const tooltip = root.querySelector(".world-tip"),
    stage = root.querySelector(".world-viewport");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const stacked = matchMedia("(max-width: 780px)");
  const format = new Intl.NumberFormat("en");
  const fixed = (n) => Number(n).toFixed(2);
  const params = new URLSearchParams(location.search);
  const recorded = params.get("edition") === "2026-12-11";
  const filter = recorded ? "" : (params.get("q") || "").trim();
  function listView(query) {
    get("list").href = "catalog.html" + (query ? "?q=" + encodeURIComponent(query) : "");
  }
  // The SDK packages form several thin bands in the projection. Open the map
  // across those bands so the separate packages are easier to pick on touch.
  const opening = recorded
    ? { yaw: 0.7, pitch: 0.35, dist: 3.4 }
    : { yaw: 0.1, pitch: -1.2, dist: 3.4 };
  const camera = { ...opening };
  let data, positions, packages, bySystem, choices, packageMap;
  let activePackage = null,
    selected = null,
    drawn = [],
    hover = null,
    frame = 0,
    drag = null;
  let rotating = !reduced.matches,
    hasView = true,
    suggestions = [];
  const node = (tag, text, cls) => {
    const n = document.createElement(tag);
    if (text !== undefined) n.textContent = text;
    if (cls) n.className = cls;
    return n;
  };
  const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
  const short = (q) => q.slice(q.lastIndexOf("/") + 1);
  const modes = {
    layer: { kernel: "#8fa3b0", pillar: "#7ea6f7", domain: "#2dd4bf", world: "#a78bfa" },
    pillar_kind: { natural: "#4cbdf3", formal: "#a78bfa", institutional: "#f191bc" },
  };
  function colorOf(n) {
    const key = color.value,
      value = n[key];
    if (modes[key]) return modes[key][value] || "#879a91";
    if (!value) return "#879a91";
    let h = 2166136261;
    for (let i = 0; i < value.length; i++) h = Math.imul(h ^ value.charCodeAt(i), 16777619);
    return "hsl(" + ((h >>> 0) % 360) + " 58% 67%)";
  }
  function mode(values) {
    const counts = new Map();
    let best = null,
      max = 0;
    for (const v of values)
      if (v != null) {
        counts.set(v, (counts.get(v) || 0) + 1);
      }
    for (const [v, n] of counts)
      if (n > max) {
        best = v;
        max = n;
      }
    return best;
  }
  const dataFile = recorded ? "world-space.json" : "sdk-map.json";
  get("download").href = dataFile;
  if (recorded) {
    get("edition").href = "world.html";
    get("edition").textContent = "View the Entaxis v2 catalog";
    get("title").textContent = "3D catalog · 11 December 2026";
    // The historical data has no corresponding list of current SDK files.
    get("list").parentElement.hidden = true;
    root.querySelector(".world-stage-label").textContent = "Recorded catalog / 3D";
    get("introduction").textContent = "Explore the earlier catalog. Select a point to see its recorded facts.";
    field.placeholder = "Search by name…";
    root.querySelector(".world-method p").textContent =
      "Larger circles represent more systems. The earlier projection uses structural measures, contracts, domain, lineage, layer and summary words.";
    root.querySelectorAll(".world-method p")[1].textContent =
      "These systems share a contract, ancestor, domain or word. Choose a pair to compare their recorded positions.";
  }
  for (const option of [...color.options]) {
    if (recorded ? option.value === "folder" : !["package", "folder"].includes(option.value)) option.remove();
  }
  function prepare(p) {
    if (!recorded) {
      if (p.format !== "entaxis-website-map/1" || p.points.length !== p.n) throw Error("Incomplete SDK map");
      get("introduction").textContent =
        "Entaxis " + p.provenance.release + " · " + p.n + " systems. Choose a package or search for a system.";
    }
    if (p.format === "entaxis:public-projection/1") {
      if (p.dims !== 3 || !p.regions.length || p.regions.reduce((n, r) => n + r.count, 0) !== p.n)
        throw new Error("Incomplete region counts.");
      data = p;
      bySystem = new Map();
      packages = p.regions.map(r => ({
        ...r, package: r.layer + " · region " + r.number,
        at: r.c.map((n, i) => n / Math.max(1e-9, p.scale[i])),
      }));
      packageMap = new Map(packages.map(r => [r.package, r]));
      choices = packages.map(r => ({ kind: "region", id: r.package }));
      get("introduction").textContent = "Explore the measured shape of the catalog. Select a region to inspect its systems, operations and scenarios.";
      root.querySelector('label[for="world-query"]').textContent = "Find a region";
      field.placeholder = "Search by layer or region…";
      color.value = "layer";
      color.closest("label").remove();
      const method = root.querySelector(".world-method p");
      method.textContent = "Each circle is the mean position of a group of systems in the same layer. Larger circles contain more systems. Groups are formed by repeatedly splitting the widest axis at its median. Distances reflect three principal components of the measured catalog.";
      get("pairs").closest("details").hidden = true;
      return;
    }
    if (!Array.isArray(p.points) || !p.points.length || p.dims !== 3 || !Array.isArray(p.explained))
      throw new Error("The projection contains no three-dimensional system data.");
    data = p;
    bySystem = new Map();
    packageMap = new Map();
    const scale = [0, 1, 2].map((k) => {
      const magnitudes = p.points.map((x) => Math.abs(x.c[k])).sort((a, b) => a - b);
      return Math.max(1e-9, magnitudes[Math.floor(magnitudes.length * 0.95)]);
    });
    positions = p.points.map((pt, i) => {
      bySystem.set(pt.q, i);
      if (!packageMap.has(pt.package))
        packageMap.set(pt.package, {
          package: pt.package,
          members: [],
          layer: pt.layer,
          folder: pt.folder,
          at: [0, 0, 0],
        });
      packageMap.get(pt.package).members.push(i);
      return pt.c.map((n, k) => n / scale[k]);
    });
    packages = [...packageMap.values()];
    for (const pkg of packages) {
      pkg.pillar = mode(pkg.members.map((i) => p.points[i].pillar));
      pkg.pillar_kind = mode(pkg.members.map((i) => p.points[i].pillar_kind));
      pkg.at = [0, 1, 2].map(
        (k) => pkg.members.reduce((a, i) => a + positions[i][k], 0) / pkg.members.length,
      );
    }
    choices = [
      ...packages.map((x) => ({ kind: "package", id: x.package })),
      ...p.points.map((x) => ({ kind: "system", id: x.q })),
    ];
    choices.sort((a, b) => a.id.localeCompare(b.id));
  }
  const route = (kind, id) => (kind ? "#" + kind + "/" + encodeURIComponent(id) : "#world");
  function link(label, kind, id) {
    const a = node("a", label, "world-link");
    a.href = route(kind, id);
    return a;
  }
  function navigate(kind, id) {
    location.hash = route(kind, id);
    matches.hidden = true;
  }
  function showFacts() {
    get("object").focus({ preventScroll: true });
    get("inspector").scrollIntoView({ block: "start" });
  }
  get("open-facts").addEventListener("click", showFacts);
  get("return-map").addEventListener("click", () => {
    canvas.focus({ preventScroll: true });
    root.querySelector(".world-stage").scrollIntoView({ block: "start" });
  });
  function facts(rows) {
    const dl = node("dl");
    for (const [label, value] of rows) {
      if (value == null || value === "") continue;
      const row = node("div", undefined, "world-fact");
      row.append(node("dt", label), node("dd", String(value)));
      dl.append(row);
    }
    return dl;
  }
  function list(title, entries, limit) {
    const fragment = document.createDocumentFragment(),
      ul = node("ul");
    fragment.append(node("h3", title), ul);
    let at = 0;
    const more = node("button", undefined, "world-link world-more");
    more.type = "button";
    function append() {
      const end = Math.min(at + limit, entries.length);
      for (; at < end; at++) {
        const [label, kind, id, detail] = entries[at],
          li = node("li", undefined, "world-entry");
        li.append(link(label, kind, id));
        if (detail != null) li.append(node("small", detail));
        ul.append(li);
      }
      more.textContent = "Show " + Math.min(limit, entries.length - at) + " more";
      if (at >= entries.length) more.hidden = true;
    }
    more.addEventListener("click", append);
    append();
    fragment.append(more);
    return fragment;
  }
  function inspect() {
    const out = get("facts");
    out.replaceChildren();
    if (data.regions) {
      const region = packageMap.get(activePackage);
      get("kind").textContent = region ? "Selected region" : "Catalog";
      get("object").textContent = region ? region.package : "Catalog overview";
      get("context").textContent = region ? region.package : format.format(packages.length) + " regions";
      get("preview-fact").textContent = format.format(region ? region.count : data.n) + " systems";
      if (region) {
        out.append(link("← All regions"), facts([
          ["Layer", region.layer], ["Systems", region.count], ["Packages represented", region.packages],
          ["Operations", region.totals.operations], ["Parameters", region.totals.params],
          ["Scenarios", region.totals.scenarios], ["Properties", region.totals.properties],
          ["State fields", region.totals.state], ["PC coordinates", region.c.map(fixed).join(", ")],
        ]));
      } else {
        const ranked = [...packages].sort((a, b) => b.count - a.count);
        out.append(facts([
          ["Systems", format.format(data.n)], ["Packages with systems", data.plotted_packages],
          ["Catalog packages", data.catalog_packages], ["Regions", packages.length],
          ["Feature dimensions", format.format(data.d)], ["Catalog date", data.catalog_date],
        ]), list("Largest regions", ranked.map(r => [r.package, "region", r.package, r.count + " systems"]), 5));
      }
      get("status").textContent = region ? "Selected region " + region.package : "Catalog overview";
      return;
    }
    const system = selected == null ? null : data.points[selected];
    const pkg = activePackage && packageMap.get(activePackage);
    const title = system ? short(system.q) : pkg ? pkg.package : "Catalog overview";
    get("kind").textContent = system ? "Selected system" : pkg ? "Selected package" : "Catalog";
    get("object").textContent = title;
    get("context").textContent = system
      ? system.q
      : pkg
        ? pkg.package
        : format.format(packages.length) + " packages";
    const count = pkg ? pkg.members.length : data.n;
    get("preview-fact").textContent = system
      ? (recorded ? [system.layer && system.layer + " layer", data.facts?.[system.q]?.domain].filter(Boolean).join(" · ")
        : data.facts[system.q].operations + " operations")
      : format.format(count) + (count === 1 ? " system" : " systems");
    if (pkg) {
      const back = system
        ? link("← " + pkg.package, "package", pkg.package)
        : link("← All packages");
      back.classList.add("world-back");
      out.append(back);
    }
    if (system) {
      const fact = data.facts?.[system.q] || {};
      if (fact.summary) out.append(node("p", fact.summary));
      out.append(
        facts([
          ["Package", system.package],
          ["Catalog folder", system.folder],
          ["Layer", system.layer],
          ["Domain", fact.domain],
          ["Extends", fact.extends],
          ["Pillar", system.pillar],
          ["Pillar kind", system.pillar_kind],
          ["Parameters", fact.params],
          ["State fields", fact.state],
          ["Operations", fact.operations],
          ["Scenarios", fact.scenarios],
          [recorded ? "Properties" : "Invariants", fact.properties],
          ["Offered ports", fact.offers],
          ["Required ports", fact.requires],
          ["PC coordinates", system.c.map(fixed).join(", ")],
        ]),
      );
      if (!recorded) {
        const source = node("a", fact.file, "world-source");
        source.href = "catalog.html?q=" + encodeURIComponent(fact.file) + "#files";
        out.append(source);
        if (fact.actions.length) {
          const actions = node("ul");
          for (const action of fact.actions) {
            const row = node("li");
            row.append(node("code", action));
            actions.append(row);
          }
          out.append(node("h3", "Declared operations"), actions);
        }
        if (fact.rfcs.length) {
          const links = node("div", undefined, "world-rfcs");
          for (const rfc of fact.rfcs) {
            const link = node("a", "RFC " + rfc);
            link.href = "rfc.html?q=" + encodeURIComponent("rfc:" + rfc + " " + fact.target) + "#rfc-" + rfc;
            links.append(link);
          }
          out.append(node("h3", "Section citations"), links);
        }
      }
      const neighbors = system.nn.map(([i, d]) => [
        data.points[i].q,
        "system",
        data.points[i].q,
        fixed(d),
      ]);
      if (neighbors.length) out.append(list("Nearest systems by distance", neighbors, 5));
      if (data.provenance?.member_scope)
        out.append(node("p", data.provenance.member_scope, "world-how"));
    } else if (pkg) {
      const members = pkg.members.map((i) => data.points[i]).sort((a, b) => a.q.localeCompare(b.q));
      out.append(
        facts([
          ["Systems", format.format(members.length)],
          ["Layer", pkg.layer],
          ["Catalog folder", pkg.folder],
          ["Most frequent pillar", pkg.pillar],
          ["Most frequent pillar kind", pkg.pillar_kind],
        ]),
        list(
          "Systems in this package",
          members.map((p) => [short(p.q), "system", p.q]),
          8,
        ),
      );
    } else {
      out.append(
        node("p", "Choose a circle in the plot or search for a system to see its facts here."),
      );
      out.append(
        facts([
          ["Release", data.provenance?.release],
          ["Systems", format.format(data.n)],
          ["Operations", data.provenance?.operations],
          ["Packages with systems", format.format(packages.length)],
          ["Catalog packages", data.provenance?.catalog_packages],
          ["Feature dimensions", format.format(data.d)],
          ["Projection", "3 principal components"],
          ["Catalog date", data.provenance?.catalog_date],
        ]),
      );
      const ranked = [...packages].sort(
        (a, b) => b.members.length - a.members.length || a.package.localeCompare(b.package),
      );
      out.append(
        list(
          "Packages by system count",
          ranked.map((p) => [p.package, "package", p.package, format.format(p.members.length)]),
          5,
        ),
      );
    }
    get("status").textContent =
      (system ? "Selected system " : pkg ? "Selected package " : "") + title;
  }
  function sync() {
    if (!data) return;
    let [kind, ...bits] = location.hash.slice(1).split("/");
    let id = "";
    try {
      id = decodeURIComponent(bits.join("/"));
    } catch {
      /* Invalid bookmarks open the overview. */
    }
    if (pair && (kind !== "system" || data.points[pair[0]].q !== id)) pair = null;
    if (kind === "system" && bySystem.has(id)) {
      selected = bySystem.get(id);
      activePackage = data.points[selected].package;
    } else if (kind === (data.regions ? "region" : "package") && packageMap.has(id)) {
      selected = null;
      activePackage = id;
    } else {
      activePackage = null;
      selected = null;
    }
    if (!recorded) {
      field.value = selected != null ? short(data.points[selected].q) : activePackage || filter;
      listView(field.value);
    }
    hover = null;
    tooltip.hidden = true;
    matches.hidden = true;
    const followingFact = get("facts").contains(document.activeElement);
    inspect();
    if (followingFact) {
      if (stacked.matches) showFacts();
      else get("object").focus({ preventScroll: true });
    }
    draw();
  }
  function chooseMatch(match) {
    field.value = match.id;
    if (!recorded) listView(short(match.id));
    if (stacked.matches) {
      if (location.hash === route(match.kind, match.id)) showFacts();
      else window.addEventListener("hashchange", showFacts, { once: true });
    } else {
      field.focus();
    }
    navigate(match.kind, match.id);
  }
  function search() {
    const query = field.value.trim().toLowerCase();
    matches.replaceChildren();
    suggestions = [];
    if (!query || !choices) {
      matches.hidden = true;
      return;
    }
    const scored = choices
      .map((x) => {
        const q = x.id.toLowerCase(),
          name = short(q);
        const rank =
          q === query
            ? 0
            : name === query
              ? 1
              : q.startsWith(query)
                ? 2
                : name.startsWith(query)
                  ? 3
                  : q.includes(query)
                    ? 4
                    : 5;
        return { x, rank };
      })
      .filter((e) => e.rank < 5)
      .sort((a, b) => a.rank - b.rank || a.x.id.localeCompare(b.x.id));
    suggestions = scored.slice(0, 8).map((e) => e.x);
    if (!suggestions.length)
      matches.append(node("div", data.regions ? "No matching regions." : "No matching packages or systems.", "world-results-note"));
    for (const s of suggestions) {
      const btn = node("button", undefined, "world-match");
      btn.type = "button";
      btn.append(node("span", s.id), node("small", s.kind));
      btn.addEventListener("click", () => chooseMatch(s));
      matches.append(btn);
    }
    matches.hidden = false;
  }
  field.addEventListener("input", () => {
    search();
    if (!recorded) listView(field.value.trim());
  });
  field.addEventListener("focus", () => {
    if (field.value) search();
  });
  field.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown" && suggestions.length) {
      e.preventDefault();
      matches.querySelector("button")?.focus();
    }
    if (e.key === "Enter" && suggestions.length) {
      e.preventDefault();
      chooseMatch(suggestions[0]);
    }
    if (e.key === "Escape") matches.hidden = true;
  });
  matches.addEventListener("keydown", (e) => {
    const nodes = [...matches.querySelectorAll("button")],
      at = nodes.indexOf(document.activeElement);
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      nodes[clamp(at + (e.key === "ArrowDown" ? 1 : -1), 0, nodes.length - 1)]?.focus();
    }
    if (e.key === "Escape") {
      field.focus();
      matches.hidden = true;
    }
  });
  root.querySelector(".world-search").addEventListener("focusout", (e) => {
    if (!e.currentTarget.contains(e.relatedTarget)) matches.hidden = true;
  });
  // Match vtProjection's percentile-normalized PCA coordinates, package centroids,
  // perspective camera, depth cues, neighbor segments and screen-space picking.
  // Orbit the local group when a declaration is selected. Use one scale for
  // all three coordinates so a zoom never changes the measured positions.
  function frameGroup() {
    if (selected == null) return { center: [0, 0, 0], zoom: 1 };
    const nearby = [selected, ...data.points[selected].nn.map(([index]) => index), ...(pair || [])];
    const group = nearby.map(i => positions[i]);
    const center = [0, 1, 2].map(axis => {
      const values = group.map(p => p[axis]);
      return (Math.min(...values) + Math.max(...values)) / 2;
    });
    const radius = Math.max(...group.map(p => Math.hypot(...p.map((v, i) => v - center[i]))));
    return { center, zoom: Math.min(5, 1.36 / Math.max(.001, radius)) };
  }
  function draw() {
    if (!data || !plot || !hasView) return;
    const W = canvas.clientWidth,
      H = canvas.clientHeight,
      ratio = Math.min(devicePixelRatio || 1, 2);
    if (!W || !H) return;
    if (canvas.width !== Math.round(W * ratio) || canvas.height !== Math.round(H * ratio)) {
      canvas.width = Math.round(W * ratio);
      canvas.height = Math.round(H * ratio);
    }
    plot.setTransform(ratio, 0, 0, ratio, 0, 0);
    plot.clearRect(0, 0, W, H);
    const { center, zoom: magnification } = frameGroup();
    const cy = Math.cos(camera.yaw),
      sy = Math.sin(camera.yaw),
      cp = Math.cos(camera.pitch),
      sp = Math.sin(camera.pitch),
      overview = !recorded && !activePackage,
      f = overview ? Math.min(W * 1.17, H * 1.39) : Math.min(W, H) * 0.95 * magnification;
    function project([x, y, z]) {
      x -= center[0];
      y -= center[1];
      z -= center[2];
      const X = x * cy - z * sy,
        Z1 = x * sy + z * cy,
        Y = y * cp - Z1 * sp,
        Z = y * sp + Z1 * cp + camera.dist;
      return { x: W / 2 + (X * f) / Z, y: H / 2 - (Y * f) / Z, z: Z };
    }
    function segment(a, b, ink, width = 1) {
      if (!a || !b || a.z <= 0.01 || b.z <= 0.01) return;
      plot.strokeStyle = ink;
      plot.lineWidth = width;
      plot.beginPath();
      plot.moveTo(a.x, a.y);
      plot.lineTo(b.x, b.y);
      plot.stroke();
    }
    function circle(o, r, ink, outline = 0) {
      plot.beginPath();
      plot.arc(o.x, o.y, r, 0, 2 * Math.PI);
      if (outline) {
        plot.strokeStyle = ink;
        plot.lineWidth = outline;
        plot.stroke();
      } else {
        plot.fillStyle = ink;
        plot.fill();
      }
    }
    const compact = W < 500;
    const axisLabels = [];
    const mono = "12px ui-monospace, SFMono-Regular, Consolas, monospace";
    plot.font = mono;
    const cols = getComputedStyle(stage);
    const ink = cols.getPropertyValue("--panel-ink").trim(),
      muted = cols.getPropertyValue("--panel-muted").trim(),
      bg = cols.getPropertyValue("--panel").trim();
    for (let i = 0; i < 3; i++) {
      const a = [0, 0, 0],
        b = [0, 0, 0];
      a[i] = -1.1;
      b[i] = 1.1;
      const start = project(a),
        end = project(b);
      segment(start, end, "#80998b82");
      const name = "PC" + (i + 1) + " " + (data.explained[i] * 100).toFixed(1) + "%";
      axisLabels.push({name, end});
    }
    const neighbors = selected == null ? [] : data.points[selected].nn.map((n) => n[0]);
    const special = new Set(selected == null ? [] : [selected, ...neighbors, ...(pair || [])]);
    const expanded = new Set(special);
    if (activePackage && !data.regions) for (const j of packageMap.get(activePackage).members) expanded.add(j);
    const objects = [];
    for (const pkg of packages)
      if (data.regions || pkg.package !== activePackage) {
        objects.push({
          ...project(pkg.at),
          kind: data.regions ? "region" : "package",
          id: pkg.package,
          model: pkg,
          r: (overview ? 4.5 + 2 * Math.sqrt(pkg.members.length)
            : 3 + Math.sqrt(pkg.count ?? pkg.members.length) * 1.4) * 3.4 / camera.dist,
        });
      }
    for (const i of expanded) {
      objects.push({
        ...project(positions[i]),
        kind: "system",
        id: data.points[i].q,
        index: i,
        model: data.points[i],
        r: 0,
      });
    }
    drawn = objects
      .filter((o) => o.z > 0.01 && o.x > -70 && o.x < W + 70 && o.y > -70 && o.y < H + 70)
      .sort((a, b) => b.z - a.z);
    const systems = new Map(drawn.filter((o) => o.kind === "system").map((o) => [o.index, o]));
    if (selected != null) {
      for (const j of neighbors) segment(systems.get(selected), systems.get(j), "#90d9bd", 1.3);
      if (pair) segment(systems.get(pair[0]), systems.get(pair[1]), "#f3c788", 2);
    }
    for (const o of drawn) {
      const depth = clamp((camera.dist + 1.2 - o.z) / 2.4, 0, 1);
      const isPkg = o.kind !== "system";
      o.r = isPkg ? o.r : ((2 + 3 * depth) * 3.4) / camera.dist;
      plot.globalAlpha = isPkg
        ? activePackage?.length
          ? 0.22
          : 0.3 + 0.55 * depth
        : selected != null && !special.has(o.index)
          ? 0.45
          : 0.5 + 0.5 * depth;
      circle(o, o.r, colorOf(o.model));
    }
    plot.globalAlpha = 1;
    function ring(o, col, width) {
      if (o) circle(o, Math.max(8, o.r + 3), col, width);
    }
    for (const j of neighbors) ring(systems.get(j), "#90d9bd", 1.5);
    ring(systems.get(selected), ink, 2.4);
    if (data.regions) ring(drawn.find(o => o.id === activePackage), ink, 2.4);
    if (hover)
      ring(
        drawn.find((o) => o.kind === hover.kind && o.id === hover.id),
        ink,
        1.4,
      );
    function label(name, o) {
      plot.lineWidth = 3;
      plot.strokeStyle = bg;
      plot.strokeText(name, o.x + 10, o.y - 6);
      plot.fillStyle = ink;
      plot.fillText(name, o.x + 10, o.y - 6);
    }
    // Reserve room for the axes and visible points before placing region names.
    const occupied = [];
    const points = drawn.map(o => {
      const r = o.kind === "system" ? Math.max(8, o.r + 4) : o.r;
      return [o.x - r, o.y - r, o.x + r, o.y + r];
    });
    for (const {name, end} of axisLabels) {
      if (end.z <= .01 || end.x < 0 || end.x > W || end.y < 0 || end.y > H) continue;
      const w = plot.measureText(name).width;
      place: for (const offset of [0, -16, 16, -32, 32]) {
        const y = clamp(end.y + offset, 14, H - 6);
        for (const x of [end.x + 4, end.x - w - 4]) {
          const box = [x - 3, y - 13, x + w + 3, y + 5];
          if (box[0] < 0 || box[2] > W || occupied.some(b => intersects(box, b))
              || points.some(b => intersects(box, b))) continue;
          occupied.push(box);
          plot.lineWidth = 3;
          plot.strokeStyle = bg;
          plot.strokeText(name, x, y);
          plot.fillStyle = muted;
          plot.fillText(name, x, y);
          break place;
        }
      }
    }
    function intersects(a,b) {
      return a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];
    }
    if (!activePackage || data.regions) {
      plot.font = "14px ui-monospace, SFMono-Regular, Consolas, monospace";
      let remaining = compact ? 4 : 12;
      for (const o of [...drawn]
        .sort((a, b) => (b.model.count ?? b.model.members.length) - (a.model.count ?? a.model.members.length))) {
        if (!remaining) break;
        const name = o.model.package, w = plot.measureText(name).width;
        const y = o.y + 5;
        for (const x of [o.x+o.r+6, o.x-o.r-w-6]) {
          const box = [x-4, y-15, x+w+4, y+6];
          if (box[0]<0 || box[1]<0 || box[2]>W || box[3]>H ||
              occupied.some(b => intersects(box,b)) || points.some(b => intersects(box,b))) continue;
          occupied.push(box);
          label(name, {x:x-10, y:y+6});
          remaining--;
          break;
        }
      }
    } else {
      // Leave space for the actual markers even when several neighbors have
      // identical coordinates. Give the selected label the first choice.
      const markers = [...systems.values()].map(point => {
        const r = Math.max(8, point.r + 4);
        return [point.x - r, point.y - r, point.x + r, point.y + r];
      });
      for (const i of special) {
        const o = systems.get(i);
        if (!o) continue;
        const name = short(o.id);
        const width = plot.measureText(name).width;
        const side = o.x > W * .6 ? -1 : 1;
        locate: for (const dy of [0, -20, 20, -40, 40, -60, 60, -80, 80]) {
          for (const direction of [side, -side]) {
            const x = direction === 1 ? o.x + 14 : o.x - width - 14;
            const y = o.y + 4 + dy;
            const box = [x - 3, y - 13, x + width + 3, y + 5];
            if (box[0] < 0 || box[1] < 0 || box[2] > W || box[3] > H ||
                occupied.some(b => intersects(box, b)) || markers.some(b => intersects(box, b))) continue;
            if (dy) segment(o, { x: direction === 1 ? x : x + width, y: y - 4, z: o.z }, "#91b6a7");
            occupied.push(box);
            label(name, { x: x - 10, y: y + 6 });
            break locate;
          }
        }
      }
    }
  }
  function spin() {
    if (frame || !rotating || !hasView || document.hidden) return;
    const next = () => {
      frame = 0;
      if (!rotating || !hasView || document.hidden) return;
      if (!drag) camera.yaw += 0.004;
      draw();
      frame = requestAnimationFrame(next);
    };
    frame = requestAnimationFrame(next);
  }
  function setRotation(on) {
    rotating = on;
    get("spin").setAttribute("aria-pressed", String(on));
    if (!on && frame) {
      cancelAnimationFrame(frame);
      frame = 0;
    } else spin();
  }
  function zoom(multiplier) {
    camera.dist = clamp(camera.dist * multiplier, 1.6, 12);
    draw();
  }
  function reset() {
    Object.assign(camera, opening);
    draw();
  }
  function pick(x, y) {
    let best = null,
      nearest = Infinity;
    for (const o of drawn) {
      const d = (o.x - x) ** 2 + (o.y - y) ** 2,
        r = Math.max(9, o.r + 3);
      if (d < r * r && d < nearest) {
        nearest = d;
        best = o;
      }
    }
    return best;
  }
  const pointer = (e) => {
    const r = canvas.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  };
  function hideTip() {
    hover = null;
    tooltip.hidden = true;
    draw();
  }
  canvas.addEventListener("pointerdown", (e) => {
    if (!data || !e.isPrimary || e.button !== 0) return;
    const [x, y] = pointer(e);
    drag = { id: e.pointerId, x, y, yaw: camera.yaw, pitch: camera.pitch, moved: false };
    canvas.setPointerCapture(e.pointerId);
    tooltip.hidden = true;
  });
  canvas.addEventListener("pointermove", (e) => {
    if (!data) return;
    const [x, y] = pointer(e);
    if (drag && drag.id === e.pointerId) {
      const dx = x - drag.x,
        dy = y - drag.y;
      drag.moved ||= Math.abs(dx) + Math.abs(dy) > 3;
      camera.yaw = drag.yaw + dx * 0.008;
      camera.pitch = clamp(drag.pitch + dy * 0.008, -1.5, 1.5);
      draw();
      return;
    }
    hover = pick(x, y);
    tooltip.hidden = !hover;
    if (hover) {
      tooltip.textContent =
        hover.id +
        " · " +
        (hover.kind !== "system"
          ? format.format(hover.model.count ?? hover.model.members.length) + " systems"
          : hover.model.folder ?? hover.model.layer);
      tooltip.style.left =
        clamp(x + 12, 4, Math.max(4, canvas.clientWidth - tooltip.offsetWidth - 5)) + "px";
      tooltip.style.top =
        clamp(y + 10, 4, Math.max(4, canvas.clientHeight - tooltip.offsetHeight - 5)) + "px";
    }
    draw();
  });
  canvas.addEventListener("pointerup", (e) => {
    if (!drag || drag.id !== e.pointerId) return;
    const previous = drag;
    drag = null;
    if (previous.moved) return;
    const item = pick(...pointer(e));
    if (item?.kind === "system" && selected === item.index) navigate("package", item.model.package);
    else if (item) navigate(item.kind, item.id);
    else if (activePackage) navigate("package", activePackage);
  });
  canvas.addEventListener("pointercancel", () => {
    drag = null;
    hideTip();
  });
  canvas.addEventListener("pointerleave", hideTip);
  canvas.addEventListener(
    "wheel",
    (e) => {
      if (data) {
        e.preventDefault();
        zoom(Math.exp(e.deltaY * 0.001));
      }
    },
    { passive: false },
  );
  canvas.addEventListener("keydown", (e) => {
    if (!data) return;
    const key = e.key;
    if (key === "ArrowLeft") camera.yaw -= 0.12;
    else if (key === "ArrowRight") camera.yaw += 0.12;
    else if (key === "ArrowUp") camera.pitch = clamp(camera.pitch - 0.12, -1.5, 1.5);
    else if (key === "ArrowDown") camera.pitch = clamp(camera.pitch + 0.12, -1.5, 1.5);
    else if (key === "+" || key === "=") zoom(0.82);
    else if (key === "-") zoom(1.22);
    else if (key === "Home") reset();
    else if (key === "Escape")
      navigate(activePackage && selected != null ? "package" : null, activePackage);
    else return;
    e.preventDefault();
    draw();
  });
  get("zoom-in").addEventListener("click", () => zoom(0.82));
  get("zoom-out").addEventListener("click", () => zoom(1.22));
  get("reset").addEventListener("click", reset);
  get("spin").addEventListener("click", () => setRotation(!rotating));
  color.addEventListener("change", draw);
  reduced.addEventListener("change", (e) => {
    if (e.matches) setRotation(false);
  });
  new ResizeObserver(draw).observe(stage);
  new IntersectionObserver(([entry]) => {
    hasView = entry.isIntersecting;
    if (hasView) {
      draw();
      spin();
    }
  }).observe(canvas);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) {
      draw();
      spin();
    }
  });
  window.addEventListener("hashchange", sync);
  document.addEventListener("entaxis-theme", draw);
  let pair = null;
  function projectionFacts() {
    const total = data.explained.reduce((a, b) => a + b, 0);
    get("variance").append(
      facts(
        data.explained
          .map((v, i) => ["PC" + (i + 1) + " variance", (100 * v).toFixed(1) + "%"])
          .concat([["Combined variance", (100 * total).toFixed(1) + "%"]]),
      ),
    );
    const pairs = get("pairs");
    for (const entry of data.pairs || []) {
      const a = data.points[entry.a],
        b = data.points[entry.b];
      const li = node("li"),
        button = node("button", a.q + " ↔ " + b.q, "world-link");
      button.type = "button";
      button.addEventListener("click", () => {
        pair = [entry.a, entry.b];
        navigate("system", a.q);
        if (selected === entry.a) draw();
        canvas.focus({ preventScroll: true });
        stage.scrollIntoView({ block: "center", behavior: "instant" });
      });
      li.append(
        button,
        node("small", entry.shared.join(" · ") + " · distance " + fixed(entry.distance)),
      );
      pairs.append(li);
    }
  }
  fetch(dataFile)
    .then((response) => {
      if (!response.ok) throw new Error("HTTP " + response.status);
      return response.json();
    })
    .then((p) => {
      prepare(p);
      for (const el of root.querySelectorAll("button:disabled, input:disabled, select:disabled"))
        el.disabled = false;
      if (!p.pairs?.length) get("pairs").closest("details").hidden = true;
      projectionFacts();
      // Respect existing bookmarks. A unique exact name from the list can
      // open directly. Preserve broader filters for the return trip.
      if (filter && !location.hash) {
        const exact = choices.filter(x => short(x.id).toLowerCase() === filter.toLowerCase());
        if (exact.length === 1) history.replaceState(history.state, "", route(exact[0].kind, exact[0].id));
      }
      sync();
      get("load").hidden = true;
      setRotation(rotating);
    })
    .catch(() => {
      get("load").textContent = "The catalog could not be loaded. Reload to try again.";
      get("context").textContent = "Projection unavailable";
    });
})();
