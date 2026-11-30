// Plays the loop over the ecosystem graph: one phase at a time, while the graph is in view.
// Reduced motion or `?static` shows the Observe state without motion; `?phase=<name>` freezes
// on that phase. The pause button stops every animation on the page.
(() => {
  const HOLD = 3600;
  const eco = document.querySelector(".eco");
  const list = document.querySelector(".eco-steps");
  const button = document.querySelector(".eco-pause");
  if (!eco || !list) return;
  const steps = [...list.querySelectorAll("li")];
  const phases = steps.map((li) => li.dataset.phase);
  const html = document.documentElement;

  function show(n) {
    eco.dataset.phase = phases[n];
    phases.forEach((p, k) => eco.classList.toggle(`p-${p}`, k <= n));
    steps.forEach((li, k) => li.classList.toggle("on", k === n));
  }

  const params = new URLSearchParams(location.search);
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const frozen = params.has("phase") ? phases.indexOf(params.get("phase"))
    : reduced || params.has("static") ? phases.indexOf("observe") : -1;
  if (frozen >= 0) {
    eco.classList.add("still");
    list.classList.add("still");
    show(frozen);
    if (button) button.hidden = true;
    return;
  }

  let at = -1, timer = null, visible = false;
  const paused = () => html.classList.contains("paused");
  function tick() {
    at = (at + 1) % phases.length;
    show(at);
    timer = setTimeout(tick, HOLD);
  }
  function update() {
    const run = visible && !paused();
    if (run && timer === null) tick();
    if (!run && timer !== null) {
      clearTimeout(timer);
      timer = null;
    }
  }

  new IntersectionObserver((entries) => {
    visible = entries.some((e) => e.isIntersecting);
    update();
  }, { threshold: 0.25 }).observe(eco);

  if (button) {
    button.addEventListener("click", () => {
      const on = !paused();
      html.classList.toggle("paused", on);
      button.setAttribute("aria-pressed", String(on));
      button.textContent = on ? "Play animation" : "Pause animation";
      update();
    });
  }
})();
