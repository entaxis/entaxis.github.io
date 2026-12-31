"use strict";
(() => {
  const messages = ["Specify the system once.","Check it before it runs.","Build it for supported targets.","Hold it to its scenarios.","Evolve it by its gaps."];
  const mark = document.querySelector(".claim");
  if (!mark || !messages.length) return;
  const stage = mark.querySelector(".stage");
  const text = mark.querySelector(".text");
  const control = document.querySelector("[data-logo-toggle]");
  const preference = matchMedia("(prefers-reduced-motion: reduce)");
  const params = new URLSearchParams(location.search);
  const fixed = params.has("static") || params.has("claim");
  let index = 0;
  let timer;
  let paused = false, visible = true;
  function fit() {
    if (mark.classList.contains("open")) stage.style.width = text.getBoundingClientRect().width + "px";
  }
  function open() {
    text.textContent = messages[index];
    mark.classList.remove("run");
    mark.classList.add("open");
    fit();
    timer = setTimeout(close, 3400);
  }
  function close() {
    mark.classList.remove("open");
    stage.style.width = "0px";
    timer = setTimeout(() => {
      mark.classList.add("run");
      index = (index + 1) % messages.length;
      timer = setTimeout(open, 950);
    }, 750);
  }
  function sync() {
    clearTimeout(timer);
    const still = fixed || preference.matches || paused;
    mark.classList.remove("open", "run", "static", "rest");
    stage.style.removeProperty("width");
    if (control) {
      control.hidden = fixed || preference.matches;
      const label = paused ? "Play animation" : "Pause animation";
      control.setAttribute("aria-label", label);
      control.title = label;
      control.setAttribute("aria-pressed", String(paused));
      control.textContent = paused ? "Play" : "Pause";
    }
    if (fixed && params.get("claim") === "dot") {
      mark.classList.add("rest");
    } else if (still) {
      const chosen = Number(params.get("claim"));
      text.textContent = messages[fixed && Number.isInteger(chosen) && messages[chosen] ? chosen : index];
      mark.classList.add("static");
    } else if (visible && !document.hidden) {
      mark.classList.add("run");
      timer = setTimeout(open, 700);
    }
  }
  control?.addEventListener("click", () => { paused = !paused; sync(); });
  new IntersectionObserver(([entry]) => {
    if (visible === entry.isIntersecting) return;
    visible = entry.isIntersecting;
    sync();
  }).observe(mark);
  preference.addEventListener("change", sync);
  document.addEventListener("visibilitychange", sync);
  window.addEventListener("resize", fit);
  document.fonts?.ready.then(fit);
  if (params.has("static")) document.documentElement.classList.add("static");
  sync();
})();
