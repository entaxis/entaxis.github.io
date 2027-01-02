// Draw the local recorded frames sent by the playback worker.
(() => {
  "use strict";

  const TAU = Math.PI * 2;
  const MODE_COLOR = {
    roam: [1.0, 0.55, 0.32], stalk: [1.0, 0.74, 0.3], strike: [1.0, 0.32, 0.25], rest: [0.5, 0.46, 0.6],
  };
  const MODE_RING = { roam: 0.32, stalk: 0.9, strike: 1.0, rest: 0.1 };
  const BOID_COLOR = [0.96, 0.92, 0.84];
  const TRAIL = 32, TRAIL_EVERY = 0.05;

  // ---------- matrices, column-major ----------
  function perspective(fovy, aspect, near, far) {
    const f = 1 / Math.tan(fovy / 2), nf = 1 / (near - far);
    return new Float32Array([f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) * nf, -1, 0, 0, 2 * far * near * nf, 0]);
  }
  function lookAt(e, t, u) {
    let zx = e[0] - t[0], zy = e[1] - t[1], zz = e[2] - t[2];
    let l = Math.hypot(zx, zy, zz); zx /= l; zy /= l; zz /= l;
    let xx = u[1] * zz - u[2] * zy, xy = u[2] * zx - u[0] * zz, xz = u[0] * zy - u[1] * zx;
    l = Math.hypot(xx, xy, xz); xx /= l; xy /= l; xz /= l;
    const yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx;
    return new Float32Array([xx, yx, zx, 0, xy, yy, zy, 0, xz, yz, zz, 0,
      -(xx * e[0] + xy * e[1] + xz * e[2]), -(yx * e[0] + yy * e[1] + yz * e[2]), -(zx * e[0] + zy * e[1] + zz * e[2]), 1]);
  }
  function multiply(a, b) {
    const o = new Float32Array(16);
    for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) {
      let s = 0;
      for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k];
      o[c * 4 + r] = s;
    }
    return o;
  }

  // A dart pointing along +x, with a flat normal per face.
  function dart() {
    const N = [1, 0, 0], T = [-0.5, 0.3, 0], L = [-0.6, 0, 0.42], R = [-0.6, 0, -0.42], B = [-0.45, -0.12, 0];
    const faces = [[N, T, L], [N, R, T], [N, L, B], [N, B, R], [T, L, B], [T, B, R]];
    const out = [];
    for (const [a, b, c] of faces) {
      const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
      let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      const mid = [(a[0] + b[0] + c[0]) / 3 + 0.4, (a[1] + b[1] + c[1]) / 3, (a[2] + b[2] + c[2]) / 3];
      if (n[0] * mid[0] + n[1] * mid[1] + n[2] * mid[2] < 0) n = n.map((x) => -x);
      const l = Math.hypot(...n);
      for (const p of [a, b, c]) out.push(...p, n[0] / l, n[1] / l, n[2] / l);
    }
    return new Float32Array(out);
  }

  // The look of the ground at a point: the same height the ground shader draws.
  function grassAt(cells, side, x, z) {
    if (!cells || cells.length !== side * side) return 0;
    const fu = Math.min(Math.max(((x + 1) / 2) * side - 0.5, 0), side - 1);
    const fv = Math.min(Math.max(((z + 1) / 2) * side - 0.5, 0), side - 1);
    const c0 = Math.floor(fu), r0 = Math.floor(fv), c1 = Math.min(c0 + 1, side - 1), r1 = Math.min(r0 + 1, side - 1);
    const a = fu - c0, b = fv - r0;
    const top = cells[r0 * side + c0] * (1 - a) + cells[r0 * side + c1] * a;
    const bottom = cells[r1 * side + c0] * (1 - a) + cells[r1 * side + c1] * a;
    return top * (1 - b) + bottom * b;
  }
  function groundY(g, x, z) {
    const edge = Math.max(Math.abs(x), Math.abs(z));
    const fade = 1 - Math.min(Math.max((edge - 1) / 0.3, 0), 1) ** 2 * (3 - 2 * Math.min(Math.max((edge - 1) / 0.3, 0), 1));
    return (g * 0.16 + 0.015 * Math.sin(x * 5 + 1.3) * Math.cos(z * 4)) * fade;
  }
  const lerp = (a, b, k) => a + (b - a) * k;
  const lerpAngle = (a, b, k) => a + ((((b - a) % TAU) + TAU + Math.PI) % TAU - Math.PI) * k;
  const fract = (x) => x - Math.floor(x);

  function mount(canvas, options = {}) {
    const opts = Object.assign({
      worker: "hero-worker.js",
      dt: 0.1, batch: 30, speed: 1, shift: "auto", shiftY: "auto", status: null, legend: null,
    }, options);
    const params = new URLSearchParams(location.search);
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    let still = motion.matches && params.get("motion") !== "1";
    const surface = window.EntaxisSurface?.open(canvas, "field", { mesh: dart() });
    const say = (text) => { if (opts.status) opts.status.textContent = text; };
    if (!surface) { canvas.classList.add("hero-fallback"); say("3D is unavailable. Showing a recorded frame."); return; }

    const { maxLights: MAX_FLIES, maxWaves: MAX_WAVES } = surface;

    // ---------- the run ----------
    const frames = [];
    let clock = null, pending = false, failed = false, ticks = 0, lastMs = 0;
    let shownA = -1, shownB = -1, lastStrikes = null, trailClock = 0;
    const waves = [], trails = [];
    const worker = new Worker(opts.worker);
    const controls = playbackControls(canvas, motion, still, draw, paused => { still = paused; });
    worker.onerror = () => {
      controls.stop();
      canvas.classList.add("hero-fallback");
      say("The recording could not load.");
    };
    const ask = (kind) => { pending = true; worker.postMessage({ kind, dt: opts.dt, batch: opts.batch }); };
    worker.onmessage = ({ data }) => {
      if (data.kind === "ready") { say("Playing the recorded run"); return; }
      if (data.kind === "error") { controls.stop(); failed = true; pending = false; canvas.classList.add("hero-fallback"); say("The habitat stopped: " + data.message); return; }
      pending = false;
      lastMs = data.ms;
      for (const f of data.frames) frames.push(f);
      ticks += data.frames.length;
      if (clock === null && frames.length) {
        clock = still ? frames[Math.min(frames.length - 1, 24)].t : frames[0].t;
        controls.ready();
      }
    };
    ask("start");

    // ---------- camera and pointer ----------
    const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
    addEventListener("pointermove", (e) => {
      if (still) return;
      pointer.tx = (e.clientX / innerWidth) * 2 - 1;
      pointer.ty = (e.clientY / innerHeight) * 2 - 1;
    }, { passive: true });

    let width = 0, height = 0, dpr = 1;
    function resize() {
      dpr = Math.min(devicePixelRatio || 1, 2);
      const w = canvas.clientWidth, h = canvas.clientHeight;
      if (w * h * dpr * dpr > 3.2e6) dpr = Math.sqrt(3.2e6 / (w * h));
      width = Math.max(1, Math.round(w * dpr));
      height = Math.max(1, Math.round(h * dpr));
      if (canvas.width !== width || canvas.height !== height) { canvas.width = width; canvas.height = height; }
      controls.resize();
    }
    new ResizeObserver(resize).observe(canvas);
    resize();

    // ---------- legend ----------
    const legend = opts.legend;
    let legendAt = 0;
    function writeLegend(f, strikeFlash) {
      if (!legend) return;
      const set = (key, text) => { const n = legend.querySelector(`[data-read="${key}"]`); if (n) n.textContent = text; };
      set("tide", f.light <= 0 ? "night" : f.light >= 1 ? "full day" : Math.round(f.light * 100) + "% light");
      const grass = f.cells.reduce((s, c) => s + c, 0) / f.cells.length;
      set("meadow", Math.round(grass * 100) + "% grass");
      set("flock", f.boids.length + " agents, " + (f.calm > 0.8 ? "calm" : f.calm > 0.5 ? "settling" : "restless"));
      set("hunter", f.hunter.mode + ", " + f.hunter.strikes + (f.hunter.strikes === 1 ? " strike" : " strikes"));
      set("chorus", Math.round(f.order * 100) + "% in step");
      const row = legend.querySelector('[data-system="hunter"]');
      if (row) row.classList.toggle("struck", strikeFlash);
      set("run", "tick " + ticks + " · " + opts.batch + " ticks in " + Math.round(lastMs) + " ms");
    }

    // ---------- one picture ----------
    let last = performance.now(), wall = 0;
    function draw(now) {
      const real = Math.min((now - last) / 1000, 0.1);
      last = now;
      if (!still) wall += real;
      if (clock === null || frames.length < 2) return;
      if (!still) clock = Math.min(clock + real * opts.speed, frames[frames.length - 1].t);
      while (frames.length > 2 && frames[1].t <= clock - 1) frames.shift();
      if (!still && !pending && !failed && frames[frames.length - 1].t - clock < 2.5) ask("more");
      let i = 0;
      while (i < frames.length - 2 && frames[i + 1].t <= clock) i++;
      const A = frames[i], B = frames[i + 1];
      const k = Math.min(Math.max((clock - A.t) / Math.max(B.t - A.t, 1e-6), 0), 1);
      const side = Math.round(Math.sqrt(A.cells.length));
      if (shownA !== A.t) { surface.uploadField(0, A.cells, side); shownA = A.t; }
      if (shownB !== B.t) { surface.uploadField(1, B.cells, side); shownB = B.t; }

      // A strike is seen when its tick is reached.
      if (lastStrikes === null) lastStrikes = A.hunter.strikes;
      if (A.hunter.strikes > lastStrikes) {
        waves.push({ x: A.hunter.x, z: A.hunter.z, born: clock });
        if (waves.length > MAX_WAVES) waves.shift();
        lastStrikes = A.hunter.strikes;
      }

      const light = lerp(A.light, B.light, k);
      const phase = lerpAngle(A.phase, B.phase, k);
      const sun = [Math.cos(phase) * 0.8, Math.max(Math.sin(phase), 0.08) * 1.1, 0.45];
      const sl = Math.hypot(...sun);
      sun[0] /= sl; sun[1] /= sl; sun[2] /= sl;
      const cellsAt = (x, z) => lerp(grassAt(A.cells, side, x, z), grassAt(B.cells, side, x, z), k);

      // Camera: a slow orbit, nudged by the pointer, the habitat set to the right on wide screens.
      if (!still) pointer.x += (pointer.tx - pointer.x) * 0.03;
      if (!still) pointer.y += (pointer.ty - pointer.y) * 0.03;
      const aspect = width / height;
      const shift = opts.shift === "auto" ? (aspect > 1.3 ? Math.min(0.36, (aspect - 1.3) * 0.4 + 0.18) : 0) : opts.shift;
      const az = 0.7 + wall * 0.028 + pointer.x * 0.22;
      const el = 0.6 - pointer.y * 0.07;
      const radius = (shift > 0 ? 4.3 : 4.4) * Math.max(1, 1.2 / aspect);
      const lift = opts.shiftY === "auto" ? (aspect < 0.8 ? 0.5 : 0) : opts.shiftY;
      const eye = [radius * Math.cos(el) * Math.cos(az), radius * Math.sin(el), radius * Math.cos(el) * Math.sin(az)];
      const proj = perspective(0.62, aspect, 0.05, 20);
      const offset = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, shift, lift, 0, 1]);
      const vp = multiply(offset, multiply(proj, lookAt(eye, [0, 0.02, 0], [0, 1, 0])));

      // Fireflies: places and phases from the chorus; brightness is the flash of the phase.
      const n = Math.min(A.phases.length, B.phases.length, MAX_FLIES);
      const dark = 1 - light;
      const flies = new Float32Array(n * 4), glowPoints = new Float32Array(MAX_FLIES * 4);
      for (let f = 0; f < n; f++) {
        const p = lerpAngle(A.phases[f], B.phases[f], k);
        const flash = Math.pow(Math.max(Math.cos(p), 0), 12) * (0.2 + 0.8 * dark) + 0.18 * dark;
        const s = B.spots[f];
        const y = cellsAt(s.x, s.z) * 0.16 + 0.2 + 0.26 * fract(Math.sin(f * 91.7) * 43758.5) + 0.025 * Math.sin(wall * 1.3 + f * 2.1);
        flies.set([s.x, y, s.z, flash], f * 4);
        glowPoints.set([s.x, y, s.z, flash * dark], f * 4);
      }

      const h = { x: lerp(A.hunter.x, B.hunter.x, k), z: lerp(A.hunter.z, B.hunter.z, k) };
      const mode = B.hunter.mode;
      const hc = MODE_COLOR[mode] || MODE_COLOR.roam;
      for (const w of waves) w.age = clock - w.born;
      while (waves.length && waves[0].age > 1.4) waves.shift();
      const waveRings = new Float32Array(MAX_WAVES * 4);
      waves.forEach((w, j) => waveRings.set([w.x, w.z, 0.08 + w.age * 0.5, Math.max(0, 1 - w.age / 1.4)], j * 4));

      // The flock and the hunter as darts on the grass, heading where they move.
      const count = Math.min(A.boids.length, B.boids.length);
      const inst = new Float32Array((count + 1) * 9);
      const posNow = [];
      for (let b = 0; b < count; b++) {
        const p = A.boids[b], q = B.boids[b];
        const x = lerp(p.x, q.x, k), z = lerp(p.z, q.z, k);
        const y = groundY(cellsAt(x, z), x, z) + 0.05 + 0.008 * Math.sin(wall * 6 + b);
        posNow.push([x, y, z]);
        inst.set([x, y, z, Math.atan2(lerp(p.vz, q.vz, k), lerp(p.vx, q.vx, k)), 0.055, ...BOID_COLOR, 0.35 + 0.5 * dark], b * 9);
      }
      const pulse = mode === "stalk" ? 0.55 + 0.35 * Math.sin(wall * 9) : mode === "strike" ? 1.6 : mode === "rest" ? 0.1 : 0.4;
      const hy = groundY(cellsAt(h.x, h.z), h.x, h.z) + 0.08;
      inst.set([h.x, hy, h.z, Math.atan2(lerp(A.hunter.vz, B.hunter.vz, k), lerp(A.hunter.vx, B.hunter.vx, k)), 0.13, ...hc, pulse], count * 9);

      // Trails behind the agents, and the hunter's line to the agent it watches.
      if (trails.length !== count) { trails.length = 0; for (let b = 0; b < count; b++) trails.push([]); }
      if (clock - trailClock >= TRAIL_EVERY || clock < trailClock) {
        trailClock = clock;
        posNow.forEach((p, b) => { trails[b].push(p); if (trails[b].length > TRAIL) trails[b].shift(); });
      }
      const seg = [];
      const tint = [0.75 + 0.2 * light, 0.85, 1.0];
      for (const tr of trails) for (let s = 1; s < tr.length; s++) {
        const a0 = (s - 1) / TRAIL * 0.32, a1 = s / TRAIL * 0.32;
        seg.push(...tr[s - 1], ...tint, a0, ...tr[s], ...tint, a1);
      }
      if (mode === "stalk" || mode === "strike") {
        const aim = B.hunter.aim;
        if (Math.abs(aim.x) < 2) {
          const ay = groundY(cellsAt(aim.x, aim.z), aim.x, aim.z) + 0.05;
          seg.push(h.x, hy, h.z, ...hc, 0.7, aim.x, ay, aim.z, ...hc, 0.15);
        }
      }
      surface.render({
        width, height, dpr, vp, k, sun, light, wall, inst, seg, points: flies,
        lights: glowPoints, waves: waveRings, tint: hc,
        ring: [h.x, h.z, lerp(A.hunter.sight, B.hunter.sight, k), MODE_RING[mode] || 0.3],
      });

      if (now - legendAt > 250 || still) {
        legendAt = now;
        writeLegend(B, waves.some((w) => w.age < 0.6));
      }
    }
    return { frames: () => frames.length, ticks: () => ticks };
  }

  window.LivingHero = { mount };
})();

// The recording supplies frames asynchronously. Render a paused frame only
// when it becomes visible, arrives or needs repainting after a resize.
function playbackControls(canvas, motion, paused, draw, onPause) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'button playback-control';
  canvas.parentElement.querySelector('.hero-copy').append(button);
  let frame = null, ready = false, visible = false, dirty = true;

  function schedule() {
    if (!ready || !visible || document.hidden || frame !== null || (paused && !dirty)) return;
    frame = requestAnimationFrame(now => {
      frame = null;
      draw(now);
      dirty = false;
      if (!paused) schedule();
    });
  }
  function cancel() {
    cancelAnimationFrame(frame);
    frame = null;
  }
  function sync() {
    cancel();
    if (visible && !document.hidden) schedule();
  }
  function change(value) {
    paused = value;
    onPause(paused);
    button.textContent = paused ? 'Play' : 'Pause';
    button.setAttribute('aria-label', button.textContent + ' recording');
    sync();
  }
  button.addEventListener('click', () => change(!paused));
  const reduce = () => { if (motion.matches) change(true); };
  motion.addEventListener('change', reduce);
  document.addEventListener('visibilitychange', sync);
  const observer = new IntersectionObserver(entries => {
    visible = entries.at(-1).isIntersecting;
    sync();
  });
  observer.observe(canvas);
  change(paused);

  return {
    ready() { ready = true; schedule(); },
    resize() { dirty = true; schedule(); },
    stop() {
      ready = false;
      cancel();
      observer.disconnect();
      motion.removeEventListener('change', reduce);
      document.removeEventListener('visibilitychange', sync);
      button.remove();
    },
  };
}
