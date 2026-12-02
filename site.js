"use strict";
(() => {
  const root = document.documentElement;
  const KEY = "entaxis-theme";
  const apply = (t) => {
    if (t === "light" || t === "dark") root.setAttribute("data-theme", t); else root.removeAttribute("data-theme");
    document.querySelectorAll("[data-theme-set]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.themeSet === (t || "auto"))));
    document.dispatchEvent(new CustomEvent("entaxis-theme"));
  };
  let saved = null;
  try { saved = localStorage.getItem(KEY); } catch (e) { saved = null; }
  apply(saved);
  document.querySelectorAll("[data-theme-set]").forEach((b) => b.addEventListener("click", () => {
    const t = b.dataset.themeSet;
    try { localStorage.setItem(KEY, t); } catch (e) { /* private mode */ }
    apply(t);
  }));
})();
