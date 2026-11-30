// Hero claim: each claim unfolds out of the system dot between the brackets, holds,
// then folds back into the dot, which pulses once (the specification runs). Loops.
// Reduced motion or `?static` shows the first claim without animation.
(() => {
  const CLAIMS = [
    "Making systems executable.",
    "Specify the system.",
    "Respect its boundaries.",
    "Validate its behavior.",
    "Execute its semantics.",
    "Evolve it deliberately.",
  ];
  const HOLD = 2600, OPEN = 800, CLOSE = 750, REST = 900;

  const claim = document.querySelector(".claim");
  if (!claim) return;
  const stage = claim.querySelector(".stage");
  const text = claim.querySelector(".text");

  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const params = new URLSearchParams(location.search);
  if (params.has("static")) document.documentElement.classList.add("static");
  if (reduced || params.has("static") || params.has("claim")) {
    const n = Number(params.get("claim"));
    if (Number.isInteger(n) && CLAIMS[n]) text.textContent = CLAIMS[n];
    claim.classList.add(params.get("claim") === "dot" ? "rest" : "static");
    return;
  }

  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const measure = () => text.getBoundingClientRect().width;

  async function show(s) {
    text.textContent = s;
    const w = measure();
    claim.classList.add("open");
    stage.style.width = `${w}px`;
    await wait(OPEN + HOLD);
    claim.classList.remove("open");
    stage.style.width = "0px";
    await wait(CLOSE);
    claim.classList.remove("run");
    void claim.offsetWidth;
    claim.classList.add("run");
    await wait(REST);
  }

  async function loop() {
    await wait(700);
    for (let i = 0; ; i = (i + 1) % CLAIMS.length) {
      while (document.documentElement.classList.contains("paused")) await wait(250);
      await show(CLAIMS[i]);
    }
  }

  window.addEventListener("resize", () => {
    if (claim.classList.contains("open")) stage.style.width = `${measure()}px`;
  });
  loop();
})();
