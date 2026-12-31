import features from "./example-index.js";

const query = document.getElementById("example-query");
const clear = document.getElementById("example-clear");
const count = document.getElementById("example-count");
const results = document.getElementById("example-results");
const groups = document.getElementById("example-groups");
const phaseMenu = document.querySelector(".phase-menu");
const live = document.querySelector(".live-filter");
const targets = document.getElementById("live-targets").content.children;
const runs = new Map([...targets].map((target, order) =>
  [target.dataset.href.replace(/#(?:try|dialog)$/, ""),
    { ...target.dataset, order, preview: target.querySelector(".example-preview") }]));
const entries = new Map(features.map(f => [f.href, {...f, aliases: [f.title, f.showcase, f.detail]}]));
function label(mode, runnable) {
  const tag = document.createElement("span");
  tag.className = runnable ? "example-mode runnable" : "example-mode";
  tag.textContent = mode;
  return tag;
}

function modeFor(href, group, run) {
  if (group === "group-held") return "Archive";
  if (group === "group-3d") return href.startsWith("living-") ? "3D replay" : "3D viewer";
  if (href === "example-fly_through.html") return "Viewer";
  if (run) {
    const replay = group === "group-optimize" || ["example-scenarios.html", "example-call_centre.html"].includes(href);
    return replay ? "Live model + replay" : "Live model";
  }
  if (["example-raft-spec.html", "example-raft.html", "example-systems.html",
    "example-continuous_dynamics.html", "example-refactor.html"].includes(href)) return "Replay";
  return "Guide";
}

for (const group of groups.querySelectorAll("details")) {
  const section = group.querySelector("summary").firstChild.textContent.trim();
  for (const card of group.querySelectorAll(".showcase")) {
    const link = card.querySelector("a");
    const href = link.getAttribute("href");
    const entry = entries.get(href) || {href, aliases: [], phase: section};
    entry.aliases.push(section, link.textContent, card.querySelector("p").textContent, card.dataset.keywords || "");
    const run = group.id !== "group-held" && runs.get(href);
    if (run?.preview) card.prepend(run.preview.cloneNode(true));
    const mode = modeFor(href, group.id, run);
    card.querySelector("h3").before(label(mode, run));
    if (group.id !== "group-held") {
      entry.mode = mode;
      entry.title = link.textContent;
      entry.detail = card.querySelector("p").textContent;
      entry.preview = card.querySelector(".example-preview");
    }
    entries.set(href, entry);
  }
}
const normalize = text => text.toLowerCase().replace(/[-_./]+/g, " ").trim();
const library = [...entries.values()].map(entry => {
  const run = runs.get(entry.href);
  const keywords = normalize([run?.title, run?.detail, entry.title, entry.phase, entry.href, ...entry.aliases,
    entry.hold ? "on hold " + entry.hold : ""].join(" "));
  // A page may also describe an older recording or a different system.
  const liveKeywords = run?.title ? normalize([run.title, run.detail, run.href].join(" ")) : keywords;
  return { ...entry, run, keywords, liveKeywords };
});

function resultCard(entry, liveOnly) {
  const run = liveOnly ? entry.run : null;
  const card = document.createElement("article");
  card.className = "showcase";
  const heading = document.createElement("h3");
  const link = document.createElement("a");
  link.href = run?.href ?? entry.href;
  link.textContent = run?.title ?? entry.title;
  heading.append(link);
  const detail = document.createElement("p");
  detail.textContent = run?.detail ?? entry.detail;
  const preview = entry.preview ?? entry.run?.preview;
  if (preview) card.append(preview.cloneNode(true));
  const mode = liveOnly ? "Live model" : entry.mode ?? (entry.run ? "Live model" : "Guide");
  card.append(label(mode, entry.run), heading, detail);
  if (entry.hold && !liveOnly) {
    const status = document.createElement("p");
    status.className = "core-hold";
    const label = document.createElement("strong");
    label.textContent = "On hold";
    status.append(label, " " + entry.hold);
    card.append(status);
  }
  return card;
}

function filter() {
  const text = query.value.trim();
  const term = normalize(text);
  const wantsHeld = /\bon\s+hold\b/.test(term);
  const words = term.replace(/\bon\s+hold\b/g, "").split(/\s+/).filter(Boolean);
  const liveOnly = live.getAttribute("aria-pressed") === "true";
  const active = Boolean(text) || liveOnly;
  const matches = active ? library.filter(entry => {
    if (liveOnly && (!entry.run || wantsHeld)) return false;
    if (wantsHeld && !entry.hold) return false;
    const keywords = liveOnly ? entry.liveKeywords : entry.keywords;
    return words.every(word => keywords.includes(word));
  }) : [];
  if (liveOnly) matches.sort((a, b) => a.run.order - b.run.order);
  else matches.sort((a, b) => Number(normalize(b.title).includes(term)) - Number(normalize(a.title).includes(term)));
  groups.hidden = active;
  results.hidden = !active;
  clear.hidden = !query.value;
  const noun = liveOnly ? "live model" : "example";
  count.textContent = !active ? "" : matches.length
    ? matches.length + " " + noun + (matches.length === 1 ? "" : "s")
      + (liveOnly ? " · Your browser runs JavaScript generated by Entaxis v2." : "")
    : "No " + noun + "s match “" + text + "”.";
  results.firstElementChild.replaceChildren(...matches.map(entry => resultCard(entry, liveOnly)));
}
function update() {
  const url = new URL(location.href);
  if (query.value.trim()) url.searchParams.set("q", query.value.trim());
  else url.searchParams.delete("q");
  if (live.getAttribute("aria-pressed") === "true") url.searchParams.set("live", "1");
  else url.searchParams.delete("live");
  history.replaceState(history.state, "", url);
  filter();
}
function restore() {
  const params = new URLSearchParams(location.search);
  query.value = params.get("q") || "";
  live.setAttribute("aria-pressed", String(params.get("live") === "1"));
  const collection = history.state?.collection ?? location.hash.slice(1);
  if (collection) {
    const target = document.getElementById(collection);
    if (target?.matches(".collection")) target.open = true;
  } else if (history.state?.collection === "") {
    groups.querySelector(".collection[open]")?.removeAttribute("open");
  }
  filter();
}
// One native details group can close and open two panels in the same click.
// Remember the resulting group, including an explicit "all closed" state.
groups.addEventListener("toggle", event => {
  const panel = event.target;
  if (!panel.matches(".collection")) return;
  const collection = groups.querySelector(".collection[open]")?.id || "";
  if (collection !== history.state?.collection) {
    history.replaceState({...history.state, collection}, "");
  }
  if (panel.open && !groups.hidden) {
    const summary = panel.querySelector("summary");
    const box = summary.getBoundingClientRect();
    if (box.top < 0 || box.bottom > innerHeight) summary.scrollIntoView({block:"start"});
  }
}, true);
query.addEventListener("input", update);
live.addEventListener("click", () => {
  live.setAttribute("aria-pressed", String(live.getAttribute("aria-pressed") !== "true"));
  update();
});
document.querySelector(".gallery-jump").addEventListener("click", event => {
  if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  const url = event.currentTarget.href;
  if (url !== location.href) {
    const collection = groups.querySelector(".collection[open]")?.id || "";
    history.replaceState({...history.state, collection}, "");
    history.pushState(null, "", url);
  }
  const gallery = groups.querySelector("#group-3d");
  gallery.open = true;
  live.setAttribute("aria-pressed", "false");
  query.value = "";
  filter();
  const summary = gallery.querySelector("summary");
  summary.focus({preventScroll:true});
  summary.scrollIntoView({block:"start"});
});
clear.addEventListener("click", () => { query.value = ""; update(); query.focus(); });
phaseMenu.addEventListener("keydown", event => {
  if (event.key === "Escape" && phaseMenu.open) {
    phaseMenu.open = false;
    phaseMenu.querySelector("summary").focus();
  }
});
phaseMenu.addEventListener("focusout", event => {
  if (event.relatedTarget && !phaseMenu.contains(event.relatedTarget)) phaseMenu.open = false;
});
document.addEventListener("click", event => {
  if (phaseMenu.open && !phaseMenu.contains(event.target)) phaseMenu.open = false;
});
window.addEventListener("pageshow", restore);
window.addEventListener("popstate", restore);
restore();
query.parentElement.hidden = live.hidden = false;
