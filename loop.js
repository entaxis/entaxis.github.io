"use strict";
(() => {
  const wrap = document.querySelector(".cycle-wrap");
  if (!wrap) return;
  const name = new URLSearchParams(location.search).get("phase");
  const item = name && [...wrap.querySelectorAll(".sp-phases > li")].find((li) => li.dataset.phase === name);
  if (item) {
    wrap.style.setProperty("--t0", item.dataset.t + "s");
    wrap.classList.add("frozen");
    return;
  }
  wrap.classList.add("away");
  new IntersectionObserver((entries) => {
    wrap.classList.toggle("away", !entries.some((e) => e.isIntersecting));
  }, { threshold: 0.3 }).observe(wrap);
})();
