"use strict";
(() => {
  const RM = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fmt = (v, d) => (Math.round(v * Math.pow(10, d)) / Math.pow(10, d)).toLocaleString("en", { minimumFractionDigits: d, maximumFractionDigits: d }).replace(/,/g, " ");
  const tick = (node) => {
    const to = Number(node.dataset.to);
    if (!isFinite(to) || node.dataset.done) return;
    node.dataset.done = "1";
    const txt = node.firstChild && node.firstChild.nodeType === 3 ? node.firstChild : null;
    if (!txt || RM) return;
    const d = (String(node.dataset.to).split(".")[1] || "").length;
    const t0 = performance.now(), dur = 900;
    const step = (now) => { const k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 3); txt.nodeValue = fmt(to * e, d); if (k < 1) requestAnimationFrame(step); };
    txt.nodeValue = fmt(0, d);
    requestAnimationFrame(step);
  };
  const seen = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return;
    const t = e.target;
    seen.unobserve(t);
    if (t.matches(".ground,.synth,.poly")) t.classList.add("go");
    t.querySelectorAll("[data-to]").forEach(tick);
    if (t.matches(".tile")) t.querySelectorAll("[data-to]").forEach(tick);
    if (t._wire) t._wire.start();
  }), { threshold: 0.25 });
  document.querySelectorAll(".ground,.synth,.poly").forEach((n) => { if (!RM) n.classList.add("armed"); });
  document.querySelectorAll(".ground,.synth,.poly,.tile").forEach((n) => seen.observe(n));
  if (RM) document.querySelectorAll(".ground,.synth,.poly").forEach((n) => n.classList.add("go"));
  const wire = (box, opts) => {
    const ms = Array.from(box.querySelectorAll("g.m"));
    const n = ms.length;
    if (!n) return null;
    const bar = document.createElement("div");
    bar.className = "wctl";
    const play = document.createElement("button");
    play.type = "button";
    play.className = "pp";
    const range = document.createElement("input");
    range.type = "range"; range.min = "0"; range.max = String(n); range.step = "1"; range.value = String(n);
    range.setAttribute("aria-label", "Message");
    const lab = document.createElement("span");
    lab.className = "wl";
    lab.setAttribute("aria-live", "off");
    bar.append(play, range, lab);
    box.insertBefore(bar, box.querySelector("figure"));
    let k = n, timer = null, playing = false, follow = false;
    const show = (v) => {
      k = v;
      ms.forEach((m, i) => { m.classList.toggle("off", i >= k); m.classList.toggle("cur", i === k - 1); });
      range.value = String(k);
      const t = k > 0 ? ms[k - 1].querySelector("title") : null;
      lab.textContent = k + " of " + n + (t ? ": " + t.textContent.split(" — ")[0] : "");
      if (k > 0 && opts && opts.onStep) opts.onStep(k - 1);
      const fig = box.querySelector("figure");
      if (k > 0 && fig && follow) { const svg = fig.querySelector("svg"), vb = svg.viewBox.baseVal, s = vb && vb.width ? svg.getBoundingClientRect().width / vb.width : 1, r = ms[k - 1].getBBox(), y0 = r.y * s, x0 = r.x * s, x1 = (r.x + r.width) * s; if (y0 + 40 > fig.scrollTop + fig.clientHeight || y0 < fig.scrollTop) fig.scrollTop = Math.max(0, y0 - fig.clientHeight / 2); if (x0 < fig.scrollLeft || x1 > fig.scrollLeft + fig.clientWidth) fig.scrollLeft = Math.max(0, (x0 + x1) / 2 - fig.clientWidth / 2); }
    };
    const stop = () => { playing = false; clearTimeout(timer); play.textContent = "Play"; play.setAttribute("aria-pressed", "false"); };
    const run = () => {
      if (!playing) return;
      if (k >= n) { if (opts && opts.once) { stop(); return; } timer = setTimeout(() => { show(0); timer = setTimeout(run, 300); }, 2200); return; }
      show(k + 1);
      timer = setTimeout(run, (opts && opts.ms) || 420);
    };
    const go = () => { if (RM) { show(n); return; } playing = true; follow = true; play.textContent = "Pause"; play.setAttribute("aria-pressed", "true"); if (k >= n) show(0); run(); };
    const fg = box.querySelector("figure"), hd = fg && fg.querySelector("g.heads");
    if (hd) fg.addEventListener("scroll", () => { const svg = fg.querySelector("svg"), vb = svg.viewBox.baseVal, s = vb && vb.width ? svg.getBoundingClientRect().width / vb.width : 1; hd.setAttribute("transform", "translate(0," + (fg.scrollTop / s) + ")"); }, { passive: true });
    play.addEventListener("click", () => (playing ? stop() : go()));
    range.addEventListener("input", () => { stop(); follow = true; show(Number(range.value)); });
    stop();
    show(RM ? n : 0);
    return { start: go, stop, show, n };
  };
  window.entaxisWire = wire;
  document.querySelectorAll(".wire[data-wire]").forEach((b) => { const w = wire(b, {}); if (w) { b._wire = w; if (RM) w.show(w.n); else seen.observe(b); } });
  /* the realization conversation: stages of a frame are the architect line, the agent typing, the answer */
  document.querySelectorAll(".talk[data-talk]").forEach((t) => {
    const F = Number(t.dataset.frames || 0);
    const els = Array.from(t.querySelectorAll("[data-at],[data-until],[data-red]"));
    const chat = t.querySelector(".chat"), typing = t.querySelector(".typing");
    const play = t.querySelector("[data-tplay]"), stepB = t.querySelector("[data-tstep]"), again = t.querySelector("[data-treplay]"), lab = t.querySelector(".tf");
    const arch = (f) => Array.from(t.querySelectorAll(".chat .architect")).some((e) => e.dataset.at === String(f));
    const stages = [0];
    for (let f = 1; f <= F; f++) { if (arch(f)) stages.push(f * 3, f * 3 + 1); stages.push(f * 3 + 2); }
    let k = stages.length - 1, timer = null, playing = false;
    t.classList.add("js");
    const show = (i) => {
      k = Math.max(0, Math.min(stages.length - 1, i));
      const s = stages[k];
      els.forEach((e) => {
        if (e.dataset.at) { const a = Number(e.dataset.at) * 3 + (e.classList.contains("architect") ? 0 : 2); e.classList.toggle("on", s >= a); }
        if (e.dataset.until) e.classList.toggle("gone", s >= Number(e.dataset.until) * 3 + 2);
        if (e.dataset.red) e.classList.toggle("red", s >= Number(e.dataset.red) * 3 + 2 && s < Number(e.dataset.ok) * 3 + 2);
      });
      typing.classList.toggle("on", s % 3 === 1);
      chat.scrollTop = chat.scrollHeight;
      const f = Math.floor(s / 3);
      lab.textContent = f === 0 ? "Ready" : "Step " + f + " of " + F;
    };
    const stop = () => { playing = false; clearTimeout(timer); play.textContent = "Play"; play.setAttribute("aria-pressed", "false"); };
    const dwell = () => { const s = stages[k]; if (s % 3 === 0) return 900; if (s % 3 === 1) return 1000; const b = Array.from(t.querySelectorAll(".chat .agent")).filter((e) => e.dataset.at === String(Math.floor(s / 3))).map((e) => e.querySelector("p"))[0]; return Math.min(7000, 1600 + (b ? b.textContent.length * 22 : 0)); };
    const run = () => { if (!playing) return; if (k >= stages.length - 1) { stop(); return; } show(k + 1); timer = setTimeout(run, dwell()); };
    const go = () => { if (RM) { show(stages.length - 1); return; } playing = true; play.textContent = "Pause"; play.setAttribute("aria-pressed", "true"); if (k >= stages.length - 1) show(0); timer = setTimeout(run, 400); };
    play.addEventListener("click", () => (playing ? stop() : go()));
    stepB.addEventListener("click", () => { stop(); show(k + 1); });
    again.addEventListener("click", () => { stop(); show(0); go(); });
    t.querySelectorAll("[data-trun]").forEach((b) => b.addEventListener("click", async () => {
      const o = b.nextElementSibling;
      b.disabled = true;
      o.textContent = "Running…";
      try {
        const t0 = performance.now();
        let mem = null, text = "";
        const bytes = await (await fetch(b.dataset.trun)).arrayBuffer();
        const { instance } = await WebAssembly.instantiate(bytes, { entaxis: {
          stdout: (p) => { const dv = new DataView(mem.buffer), n = dv.getUint32(p, true); text += new TextDecoder().decode(new Uint8Array(mem.buffer, p + 8, n)); return 0; },
          exit: (c) => { throw new Error("exit " + c); } } });
        mem = instance.exports.memory;
        instance.exports.main();
        const end = text.split(String.fromCharCode(10)).filter((l) => l.indexOf("end ") === 0).join(String.fromCharCode(10)) + String.fromCharCode(10);
        const same = end === b.dataset.trace;
        o.className = "tout " + (same ? "ok" : "bad");
        o.textContent = (same ? "✓ ran here in " : "✕ ran here in ") + Math.round(performance.now() - t0) + " ms: " + end.trim() + (same ? ", the line the command line recorded" : ", not the line recorded");
      } catch (err) { o.className = "tout bad"; o.textContent = "Could not run: " + err.message; }
      b.disabled = false;
    }));
    t._talk = { show, stop, go, n: stages.length };
    if (RM) { stop(); show(stages.length - 1); return; }
    stop(); show(0);
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { io.unobserve(t); go(); } }), { threshold: 0.3 });
    io.observe(t);
  });
})();
