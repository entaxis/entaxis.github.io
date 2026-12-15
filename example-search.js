
import features from "./example-index.js";

const query = document.getElementById("example-query");
const clear = document.getElementById("example-clear");
const count = document.getElementById("example-count");
const results = document.getElementById("example-results");
const groups = document.getElementById("example-groups");
const phaseMenu = document.querySelector(".phase-menu");
const entries = new Map(features.map(f => [f.href, {...f, aliases: [f.title, f.showcase, f.detail]}]));
for (const group of groups.querySelectorAll("details")) {
  const section = group.querySelector("summary").firstChild.textContent.trim();
  for (const card of group.querySelectorAll(".showcase")) {
    const link = card.querySelector("a");
    const href = link.getAttribute("href");
    const entry = entries.get(href) || {href, aliases: [], phase: section};
    entry.aliases.push(section, link.textContent, card.querySelector("p").textContent, card.dataset.keywords || "");
    if (group.id !== "group-held") {
      entry.title = link.textContent;
      entry.detail = card.querySelector("p").textContent;
      entry.preview = card.querySelector(".example-preview");
    }
    entries.set(href, entry);
  }
}
const normalize = text => text.toLowerCase().replace(/[-_./]+/g, " ").trim();
const library = [...entries.values()].map(entry => ({
  ...entry,
  keywords: normalize([entry.title, entry.phase, entry.href, ...entry.aliases,
    entry.hold ? "on hold " + entry.hold : ""].join(" ")),
}));

function resultCard(entry) {
  const card = document.createElement("article");
  card.className = "showcase";
  const heading = document.createElement("h3");
  const link = document.createElement("a");
  link.href = entry.href;
  link.textContent = entry.title;
  heading.append(link);
  const detail = document.createElement("p");
  detail.textContent = entry.detail;
  if (entry.preview) card.append(entry.preview.cloneNode(true));
  card.append(heading, detail);
  if (entry.hold) {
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
  const matches = term ? library.filter(e =>
    (!wantsHeld || e.hold) && words.every(w => e.keywords.includes(w))) : [];
  matches.sort((a, b) => Number(normalize(b.title).includes(term)) - Number(normalize(a.title).includes(term)));
  groups.hidden = Boolean(text);
  results.hidden = !text;
  clear.hidden = !query.value;
  count.textContent = !text ? "" : matches.length
    ? matches.length + (matches.length === 1 ? " example" : " examples")
    : "No examples match “" + text + "”.";
  results.firstElementChild.replaceChildren(...matches.map(resultCard));
}
function update() {
  const url = new URL(location.href);
  if (query.value.trim()) url.searchParams.set("q", query.value.trim());
  else url.searchParams.delete("q");
  history.replaceState(history.state, "", url);
  filter();
}
function restore() {
  query.value = new URLSearchParams(location.search).get("q") || "";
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
query.parentElement.hidden = false;
