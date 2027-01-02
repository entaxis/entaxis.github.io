// Draw the local recorded frames sent by the playback worker.
(() => {
  "use strict";

  const TAU = Math.PI * 2;
  const SIDE = 20;
  const CELLS = SIDE * SIDE;
  const EXT = 1.3;
  const FOV = 0.74;
  const ELEVATION = 0.38;
  const LENS_SHIFT = 0.12;
  const MAX = { creatures: 64, particles: 2400, sprites: 2600, splats: 256, ribbon: 1536, ghosts: 16, strikes: 8, trail: 9 };
  const QUALITY = [
    { name: "high", pixels: 2.6e6, blades: 44000, samples: 4 },
    { name: "medium", pixels: 1.8e6, blades: 30000, samples: 4 },
    { name: "low", pixels: 1.1e6, blades: 18000, samples: 2 },
  ];
  const MODES = {
    rest: { color: [0.52, 0.48, 0.8], glow: 0.35 },
    patrol: { color: [0.3, 0.74, 1.0], glow: 1.0 },
    track: { color: [1.0, 0.6, 0.14], glow: 2.2 },
    chase: { color: [1.0, 0.13, 0.05], glow: 4.5 },
    feed: { color: [1.0, 0.42, 0.3], glow: 8.0 },
  };
  const COLOR = {
    grazed: [0.42, 1.0, 0.3],
    dropped: [1.0, 0.55, 0.15],
    yielded: [1.0, 0.2, 0.3],
    spark: [1.0, 0.5, 0.2],
    firefly: [0.86, 1.0, 0.45],
    network: [0.2, 0.95, 0.8],
    drew: [0.35, 0.9, 1.0],
    released: [1.0, 0.85, 0.42],
  };
  const QUANTUM = { grazed: 0.04, dropped: 0.03, yielded: 0.04 };
  const HEIGHT = { nutrient: 0.12, plant: 0.07, drop: 0.07 };
  const SIZE = { grazer: 0.076, hunter: 0.06 };
  const KIND = { toGrazer: 0, toHunter: 1, sink: 2, spark: 3 };

  // ---------- numbers ----------
  const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
  const lerp = (a, b, k) => a + (b - a) * k;
  const smooth = (e0, e1, x) => { const t = clamp((x - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t); };
  const wrap = (a) => a - TAU * Math.floor((a + Math.PI) / TAU);
  const lerpAngle = (a, b, k) => a + wrap(b - a) * k;
  const easeInOut = (t) => (t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t));
  const easeOutBack = (t) => 1 + 2.2 * Math.pow(t - 1, 3) + 1.2 * Math.pow(t - 1, 2);

  let seed = 0x9e3779b9;
  function random() {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  const hash = (n) => { const s = Math.sin(n * 12.9898 + 78.233) * 43758.5453; return s - Math.floor(s); };

  function perspective(o, fovy, aspect, near, far) {
    const f = 1 / Math.tan(fovy / 2), nf = 1 / (near - far);
    o.fill(0);
    o[0] = f / aspect; o[5] = f; o[10] = (far + near) * nf; o[11] = -1; o[14] = 2 * far * near * nf;
  }
  function lookAt(o, ex, ey, ez, tx, ty, tz) {
    let zx = ex - tx, zy = ey - ty, zz = ez - tz;
    let l = Math.hypot(zx, zy, zz);
    zx /= l; zy /= l; zz /= l;
    let xx = zz, xz = -zx;
    l = Math.hypot(xx, xz);
    xx /= l; xz /= l;
    const yx = zy * xz, yy = zz * xx - zx * xz, yz = -zy * xx;
    o[0] = xx; o[1] = yx; o[2] = zx; o[3] = 0;
    o[4] = 0; o[5] = yy; o[6] = zy; o[7] = 0;
    o[8] = xz; o[9] = yz; o[10] = zz; o[11] = 0;
    o[12] = -(xx * ex + xz * ez); o[13] = -(yx * ex + yy * ey + yz * ez); o[14] = -(zx * ex + zy * ey + zz * ez); o[15] = 1;
  }
  function multiply(o, a, b) {
    for (let c = 0; c < 16; c += 4) {
      const b0 = b[c], b1 = b[c + 1], b2 = b[c + 2], b3 = b[c + 3];
      o[c] = a[0] * b0 + a[4] * b1 + a[8] * b2 + a[12] * b3;
      o[c + 1] = a[1] * b0 + a[5] * b1 + a[9] * b2 + a[13] * b3;
      o[c + 2] = a[2] * b0 + a[6] * b1 + a[10] * b2 + a[14] * b3;
      o[c + 3] = a[3] * b0 + a[7] * b1 + a[11] * b2 + a[15] * b3;
    }
  }
  function invert(o, a) {
    const a00 = a[0], a01 = a[1], a02 = a[2], a03 = a[3], a10 = a[4], a11 = a[5], a12 = a[6], a13 = a[7];
    const a20 = a[8], a21 = a[9], a22 = a[10], a23 = a[11], a30 = a[12], a31 = a[13], a32 = a[14], a33 = a[15];
    const b00 = a00 * a11 - a01 * a10, b01 = a00 * a12 - a02 * a10, b02 = a00 * a13 - a03 * a10;
    const b03 = a01 * a12 - a02 * a11, b04 = a01 * a13 - a03 * a11, b05 = a02 * a13 - a03 * a12;
    const b06 = a20 * a31 - a21 * a30, b07 = a20 * a32 - a22 * a30, b08 = a20 * a33 - a23 * a30;
    const b09 = a21 * a32 - a22 * a31, b10 = a21 * a33 - a23 * a31, b11 = a22 * a33 - a23 * a32;
    const det = b00 * b11 - b01 * b10 + b02 * b09 + b03 * b08 - b04 * b07 + b05 * b06;
    if (!det) return;
    const d = 1 / det;
    o[0] = (a11 * b11 - a12 * b10 + a13 * b09) * d; o[1] = (a02 * b10 - a01 * b11 - a03 * b09) * d;
    o[2] = (a31 * b05 - a32 * b04 + a33 * b03) * d; o[3] = (a22 * b04 - a21 * b05 - a23 * b03) * d;
    o[4] = (a12 * b08 - a10 * b11 - a13 * b07) * d; o[5] = (a00 * b11 - a02 * b08 + a03 * b07) * d;
    o[6] = (a32 * b02 - a30 * b05 - a33 * b01) * d; o[7] = (a20 * b05 - a22 * b02 + a23 * b01) * d;
    o[8] = (a10 * b10 - a11 * b08 + a13 * b06) * d; o[9] = (a01 * b08 - a00 * b10 - a03 * b06) * d;
    o[10] = (a30 * b04 - a31 * b02 + a33 * b00) * d; o[11] = (a21 * b02 - a20 * b04 - a23 * b00) * d;
    o[12] = (a11 * b07 - a10 * b09 - a12 * b06) * d; o[13] = (a00 * b09 - a01 * b07 + a02 * b06) * d;
    o[14] = (a31 * b01 - a30 * b03 - a32 * b00) * d; o[15] = (a20 * b03 - a21 * b01 + a22 * b00) * d;
  }

  // ---------- the ground, as the shaders draw it ----------
  function sampleCells(cells, x, z) {
    const fu = clamp(((x + 1) / 2) * SIDE - 0.5, 0, SIDE - 1);
    const fv = clamp(((z + 1) / 2) * SIDE - 0.5, 0, SIDE - 1);
    const c0 = Math.floor(fu), r0 = Math.floor(fv);
    const c1 = Math.min(c0 + 1, SIDE - 1), r1 = Math.min(r0 + 1, SIDE - 1);
    const a = fu - c0, b = fv - r0;
    const top = cells[r0 * SIDE + c0] * (1 - a) + cells[r0 * SIDE + c1] * a;
    const bottom = cells[r1 * SIDE + c0] * (1 - a) + cells[r1 * SIDE + c1] * a;
    return top * (1 - b) + bottom * b;
  }
  function rimAt(x, z) {
    const r = Math.pow(Math.pow(Math.abs(x), 6) + Math.pow(Math.abs(z), 6), 1 / 6);
    return 1 - smooth(0.95, 1.2, r);
  }
  function reliefAt(x, z) {
    return 0.028 * Math.sin(x * 2.1 + 0.6) * Math.cos(z * 1.7 - 0.3)
      + 0.012 * Math.sin(x * 4.7 - z * 3.9 + 1.2) + 0.006 * Math.sin(x * 9.1 + z * 8.3);
  }
  const ground = {
    A: null, B: null, k: 0,
    nutrient(x, z) { return lerp(sampleCells(this.A.nutrient, x, z), sampleCells(this.B.nutrient, x, z), this.k); },
    plant(x, z) { return lerp(sampleCells(this.A.plant, x, z), sampleCells(this.B.plant, x, z), this.k); },
    height(x, z) {
      const rim = rimAt(x, z), edge = 1 - rim;
      return reliefAt(x, z) - HEIGHT.drop * edge * edge + rim * (HEIGHT.nutrient * this.nutrient(x, z) + HEIGHT.plant * this.plant(x, z));
    },
    blade(x, z) { return 0.012 + 0.036 * Math.sqrt(clamp(this.plant(x, z) / 0.38, 0, 1)); },
  };

  // ---------- meshes ----------
  function meshBuilder() {
    const out = [];
    let center = [0, 0, 0];
    function tri(a, b, c, anim) {
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
      const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
      let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      const l = Math.hypot(nx, ny, nz);
      if (l < 1e-9) return;
      nx /= l; ny /= l; nz /= l;
      const mx = (a[0] + b[0] + c[0]) / 3 - center[0], my = (a[1] + b[1] + c[1]) / 3 - center[1], mz = (a[2] + b[2] + c[2]) / 3 - center[2];
      if (nx * mx + ny * my + nz * mz < 0) { nx = -nx; ny = -ny; nz = -nz; }
      for (const p of [a, b, c]) out.push(p[0], p[1], p[2], nx, ny, nz, anim[0], anim[1], anim[2], anim[3]);
    }
    function ellipsoid(cx, cy, cz, rx, ry, rz, around, along, anim) {
      center = [cx, cy, cz];
      const pt = (i, j) => {
        const th = (Math.PI * j) / along, ph = (TAU * i) / around;
        return [cx + rx * Math.cos(th), cy + ry * Math.sin(th) * Math.cos(ph), cz + rz * Math.sin(th) * Math.sin(ph)];
      };
      for (let j = 0; j < along; j++) for (let i = 0; i < around; i++) {
        const a = pt(i, j), b = pt(i + 1, j), c = pt(i + 1, j + 1), d = pt(i, j + 1);
        if (j > 0) tri(a, b, c, anim);
        if (j < along - 1) tri(a, c, d, anim);
      }
    }
    function prism(a, b, ra, rb, sides, anim, turn = 0) {
      center = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
      let dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
      const dl = Math.hypot(dx, dy, dz);
      dx /= dl; dy /= dl; dz /= dl;
      let ux, uy, uz;
      if (Math.abs(dy) < 0.9) { ux = -dz; uy = 0; uz = dx; } else { ux = 0; uy = dz; uz = -dy; }
      const ul = Math.hypot(ux, uy, uz);
      ux /= ul; uy /= ul; uz /= ul;
      const vx = dy * uz - dz * uy, vy = dz * ux - dx * uz, vz = dx * uy - dy * ux;
      const ring = (p, r, i) => {
        const t = (TAU * i) / sides + turn, c = Math.cos(t) * r, s = Math.sin(t) * r;
        return [p[0] + ux * c + vx * s, p[1] + uy * c + vy * s, p[2] + uz * c + vz * s];
      };
      for (let i = 0; i < sides; i++) {
        const p0 = ring(a, ra, i), p1 = ring(a, ra, i + 1), q0 = ring(b, rb, i), q1 = ring(b, rb, i + 1);
        tri(p0, p1, q1, anim);
        tri(p0, q1, q0, anim);
        if (ra > 0) tri(a, p0, p1, anim);
        if (rb > 0) tri(b, q1, q0, anim);
      }
    }
    return { ellipsoid, prism, build: () => new Float32Array(out) };
  }

  function grazerMesh() {
    const m = meshBuilder();
    const BODY = [0, 0, 0, 0], HEAD = [1, 0.4, 0.74, 0];
    m.ellipsoid(0.02, 0.62, 0, 0.5, 0.27, 0.25, 6, 5, BODY);
    m.ellipsoid(-0.16, 0.68, 0, 0.3, 0.24, 0.26, 6, 4, BODY);
    m.prism([0.36, 0.72, 0], [0.56, 0.86, 0], 0.12, 0.09, 5, HEAD);
    m.ellipsoid(0.62, 0.86, 0, 0.19, 0.13, 0.115, 6, 4, HEAD);
    for (const s of [-1, 1]) m.prism([0.54, 0.94, 0.06 * s], [0.47, 1.03, 0.18 * s], 0.035, 0, 3, HEAD);
    const legs = [[0.28, 0.13, 0], [0.28, -0.13, Math.PI], [-0.3, 0.13, Math.PI], [-0.3, -0.13, 0]];
    legs.forEach(([x, z, ph], i) => m.prism([x, 0.56, z], [x, 0, z], 0.06, 0.032, 4, [2 + i, x, 0.56, ph], Math.PI / 4));
    m.prism([-0.46, 0.72, 0], [-0.62, 0.52, 0], 0.055, 0, 4, [6, -0.46, 0.72, 0]);
    return m.build();
  }

  function hunterMesh() {
    const m = meshBuilder();
    const BODY = [0, 0, 0, 0], HEAD = [1, 0.62, 0.66, 0], GLOW = [7, 0, 0, 0];
    m.ellipsoid(-0.05, 0.56, 0, 0.66, 0.19, 0.16, 6, 6, BODY);
    m.ellipsoid(0.3, 0.6, 0, 0.32, 0.25, 0.19, 6, 4, BODY);
    m.prism([0.56, 0.64, 0], [0.8, 0.72, 0], 0.13, 0.1, 5, HEAD);
    m.ellipsoid(0.86, 0.72, 0, 0.22, 0.12, 0.11, 6, 4, HEAD);
    m.prism([0.98, 0.71, 0], [1.26, 0.65, 0], 0.075, 0.012, 4, HEAD);
    for (const s of [-1, 1]) m.prism([0.8, 0.8, 0.06 * s], [0.74, 0.99, 0.085 * s], 0.045, 0, 3, HEAD);
    const legs = [[0.42, 0.1, 0], [0.42, -0.1, Math.PI], [-0.44, 0.1, Math.PI], [-0.44, -0.1, 0]];
    legs.forEach(([x, z, ph], i) => m.prism([x, 0.52, z], [x, 0, z], 0.05, 0.022, 4, [2 + i, x, 0.52, ph], Math.PI / 4));
    m.prism([-0.66, 0.6, 0], [-1.28, 0.44, 0], 0.055, 0.008, 4, [6, -0.66, 0.6, 0]);
    m.prism([-0.58, 0.735, 0], [0.5, 0.835, 0], 0.026, 0.026, 3, GLOW);
    for (const s of [-1, 1]) m.prism([1.0, 0.76, 0.07 * s], [1.02, 0.76, 0.1 * s], 0.022, 0.016, 4, GLOW);
    return m.build();
  }

  function bladeField(count) {
    const n = Math.ceil(Math.sqrt(count));
    const order = new Uint32Array(n * n);
    for (let i = 0; i < order.length; i++) order[i] = i;
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      const t = order[i]; order[i] = order[j]; order[j] = t;
    }
    const data = new Float32Array(count * 4);
    for (let i = 0; i < count; i++) {
      const cell = order[i], gx = cell % n, gz = Math.floor(cell / n);
      data[i * 4] = -0.99 + ((gx + random()) / n) * 1.98;
      data[i * 4 + 1] = -0.99 + ((gz + random()) / n) * 1.98;
      data[i * 4 + 2] = random();
      data[i * 4 + 3] = random();
    }
    return data;
  }

  // ---------- page glue ----------
  function mount(opts) {
    const { canvas, stage } = opts;
    const params = new URLSearchParams(location.search);
    const background = params.has("background");
    if (background) document.documentElement.classList.add("background");
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches && params.get("motion") !== "1";
    const speed = clamp(Number(params.get("speed")) || 1, 0.25, 4);
    const pinned = QUALITY.findIndex((q) => q.name === params.get("quality"));
    let level = pinned >= 0 ? pinned : 0;
    let paused = reduced;
    const say = (text) => { if (opts.status) opts.status.textContent = text; };
    const show = (key, text) => {
      const node = opts.readings && opts.readings[key];
      if (node && node.textContent !== text) node.textContent = text;
    };

    const albedo = {
      a: new Float32Array([0.78, 0.7, 0.56, 0.2, 0.15, 0.12, 0.17, 0.13, 0.11, 0.17, 0.13, 0.11, 0.17, 0.13, 0.11, 0.17, 0.13, 0.11, 0.7, 0.62, 0.5, 0, 0, 0]),
      b: new Float32Array([0.085, 0.085, 0.1, 0.07, 0.07, 0.085, 0.05, 0.05, 0.06, 0.05, 0.05, 0.06, 0.05, 0.05, 0.06, 0.05, 0.05, 0.06, 0.07, 0.07, 0.085, 0.05, 0.05, 0.05]),
    };
    const createRenderer = () => window.EntaxisSurface?.open(canvas, "terrain", {
      quality: QUALITY, side: SIDE, extent: EXT,
      limits: { ...MAX, groupA: MAX.creatures },
      heights: [HEIGHT.nutrient, HEIGHT.plant, HEIGHT.drop],
      blades: bladeField(QUALITY[0].blades), meshA: grazerMesh(), meshB: hunterMesh(),
      albedo, linkColor: COLOR.network,
    });
    let renderer;
    try {
      renderer = createRenderer();
      if (!renderer) {
        document.documentElement.classList.add("no-webgl");
        say("3D is unavailable. Showing a recorded frame.");
        return null;
      }
    } catch (error) {
      console.error(error);
      document.documentElement.classList.add("no-webgl");
      say("The habitat could not be drawn here: " + error.message);
      return null;
    }

    // ---------- the run ----------
    const frames = [];
    let clock = null, pending = false, failed = false, ticks = 0, lastMs = 0, delivered = -Infinity;
    const worker = new Worker(opts.worker || "cycle-worker.js");
    const ask = (kind) => { pending = true; worker.postMessage({ kind, dt: 0.1, batch: 30 }); };
    worker.onmessage = ({ data }) => {
      if (data.kind === "ready") {
        say("Playing the recorded run");
        if (opts.onFiles) opts.onFiles(data.files);
        return;
      }
      if (data.kind === "error") {
        failed = true; pending = false;
        say("The habitat stopped: " + data.message);
        return;
      }
      pending = false;
      lastMs = data.ms;
      for (const f of data.frames) frames.push(f);
      ticks += data.frames.length;
      if (clock === null && frames.length > 1) {
        const at = reduced ? Math.min(frames.length - 2, 24) : 0;
        clock = frames[at].t;
        delivered = frames[at].t;
        canvas.classList.add("is-live");
        wake(true);
      }
    };
    ask("start");

    // ---------- presentation state ----------
    const beings = new Map();
    const slots = new Map();
    let indexA = new Map(), indexB = new Map();
    const caughtIds = new Map();
    const pos = { x: new Float32Array(MAX.creatures), y: new Float32Array(MAX.creatures), z: new Float32Array(MAX.creatures), top: new Float32Array(MAX.creatures) };
    const hunterState = [0, 1, 2].map(() => ({ heading: 0, walk: 0, color: [0.4, 0.4, 0.6], glow: 0.3, chase: 0, trail: new Float32Array(MAX.trail * 4), trailCount: 0, trailAt: 0, x: 0, y: 0, z: 0, top: 0 }));
    const ghosts = [];
    const strikes = [];
    const particles = new Float32Array(MAX.particles * 16);
    let particleCount = 0;
    const acc = { grazed: new Float32Array(CELLS), droppedHerd: new Float32Array(CELLS), droppedPack: new Float32Array(CELLS) };
    const hubFlash = new Float32Array(16 * 2);
    const veinPhase = new Float32Array(32);
    let fieldA = 0, segA = null, segB = null;

    function spawn(kind, sx, sy, sz, ex, ey, ez, target, life, delay, size, color, intensity, arc) {
      if (particleCount >= MAX.particles) return;
      const p = particleCount++ * 16;
      particles[p] = sx; particles[p + 1] = sy; particles[p + 2] = sz;
      particles[p + 3] = ex; particles[p + 4] = ey; particles[p + 5] = ez;
      particles[p + 6] = -delay; particles[p + 7] = life;
      particles[p + 8] = color[0] * intensity; particles[p + 9] = color[1] * intensity; particles[p + 10] = color[2] * intensity;
      particles[p + 11] = size; particles[p + 12] = kind; particles[p + 13] = target; particles[p + 14] = arc; particles[p + 15] = random();
    }

    const cellX = (cell) => (((cell % SIDE) + 0.5) / SIDE) * 2 - 1;
    const cellZ = (cell) => ((Math.floor(cell / SIDE) + 0.5) / SIDE) * 2 - 1;

    // The transfers a tick announced, made visible: one mote per quantum of matter.
    function deliver(prev, frame) {
      for (const e of frame.events) {
        const d = e.data;
        if (e.event === "grazed") {
          for (let i = 0; i < d.cells.length && i < prev.herd.length; i++) {
            const g = prev.herd[i], cell = d.cells[i];
            const being = beings.get(g.id);
            if (being) being.bite = d.amounts[i];
            acc.grazed[cell] += d.amounts[i];
            while (acc.grazed[cell] >= QUANTUM.grazed) {
              acc.grazed[cell] -= QUANTUM.grazed;
              const x = cellX(cell) + (random() - 0.5) * 0.09, z = cellZ(cell) + (random() - 0.5) * 0.09;
              const y = ground.height(x, z) + ground.blade(x, z) * 0.6;
              spawn(KIND.toGrazer, x, y, z, g.x, y + 0.05, g.z, g.id, 0.7 + random() * 0.5, random() * 0.25, 0.0075, COLOR.grazed, 2.2, 0.035 + random() * 0.03);
            }
          }
        } else if (e.event === "dropped") {
          const fromPack = e.from === "pack";
          const sources = fromPack ? prev.hunters : prev.herd;
          const bank = fromPack ? acc.droppedPack : acc.droppedHerd;
          for (let i = 0; i < d.cells.length && i < sources.length; i++) {
            const s = sources[i], cell = d.cells[i];
            bank[cell] += d.amounts[i];
            const scale = (fromPack ? SIZE.hunter : SIZE.grazer) * Math.cbrt(Math.max(s.mass, 0.05));
            let burst = 0;
            while (bank[cell] >= QUANTUM.dropped) {
              bank[cell] -= QUANTUM.dropped;
              const ex = clamp(s.x + (cellX(cell) - s.x) * 0.3 + (random() - 0.5) * 0.08, -1.1, 1.1);
              const ez = clamp(s.z + (cellZ(cell) - s.z) * 0.3 + (random() - 0.5) * 0.08, -1.1, 1.1);
              const sy = ground.height(s.x, s.z) + scale * (0.45 + random() * 0.35);
              spawn(KIND.sink, s.x + (random() - 0.5) * scale, sy, s.z + (random() - 0.5) * scale, ex, ground.height(ex, ez), ez, 0, 0.9 + random() * 0.6, burst * 0.04 + random() * 0.2, 0.0075, COLOR.dropped, 2.0, 0.02);
              burst++;
            }
          }
        } else if (e.event === "caught") {
          caughtIds.set(d.id, d.hunter);
          if (strikes.length >= MAX.strikes) strikes.shift();
          strikes.push({ x: d.x, z: d.z, t0: prev.t });
          const y = ground.height(d.x, d.z) + 0.04;
          for (let k = 0; k < 36; k++) {
            const a = random() * TAU, sp = 0.25 + random() * 0.55, up = 0.4 + random() * 0.7;
            spawn(KIND.spark, d.x, y, d.z, Math.cos(a) * sp, up, Math.sin(a) * sp, 0, 0.45 + random() * 0.5, 0, 0.006 + random() * 0.005, COLOR.spark, 5.5, 0);
          }
        } else if (e.event === "yielded") {
          const n = Math.max(1, Math.round(d.mass / QUANTUM.yielded));
          const y = ground.height(d.x, d.z) + 0.035;
          for (let k = 0; k < n; k++) {
            spawn(KIND.toHunter, d.x + (random() - 0.5) * 0.05, y + random() * 0.03, d.z + (random() - 0.5) * 0.05, d.x, y, d.z, d.hunter, 0.55 + random() * 0.35, (k / n) * 0.7, 0.008, COLOR.yielded, 3.2, 0.06 + random() * 0.05);
          }
        } else if (e.event === "drew" || e.event === "released") {
          const off = e.event === "drew" ? 0 : 16;
          for (let i = 0; i < d.amounts.length && i < 16; i++) hubFlash[off + i] = Math.min(hubFlash[off + i] + d.amounts[i] / 0.0025, 2.5);
        }
      }
    }

    function indexHerd(map, herd) {
      map.clear();
      for (let i = 0; i < herd.length; i++) map.set(herd[i].id, i);
    }

    // A new pair of ticks: fields, identities, transfers, births and deaths.
    function enter(i) {
      const A = frames[i], B = frames[i + 1];
      if (A === segB) {
        fieldA = 1 - fieldA;
        renderer.uploadField(1 - fieldA, B.nutrient, B.plant);
        const spare = indexA;
        indexA = indexB;
        indexB = spare;
      } else {
        renderer.uploadField(fieldA, A.nutrient, A.plant);
        renderer.uploadField(1 - fieldA, B.nutrient, B.plant);
        indexHerd(indexA, A.herd);
      }
      indexHerd(indexB, B.herd);
      segA = A; segB = B;
      ground.A = A; ground.B = B;
      caughtIds.clear();
      for (let j = 1; j <= i + 1; j++) {
        if (frames[j].t > delivered) { deliver(frames[j - 1], frames[j]); delivered = frames[j].t; }
      }

      for (const g of A.herd) {
        if (indexB.has(g.id)) continue;
        const being = beings.get(g.id);
        const caught = caughtIds.has(g.id);
        let x = g.x, z = g.z;
        if (caught) for (const e of B.events) if (e.event === "yielded" && e.data.hunter === caughtIds.get(g.id)) { x = e.data.x; z = e.data.z; }
        if (ghosts.length >= MAX.ghosts) ghosts.shift();
        ghosts.push({ x, z, heading: Math.atan2(g.vz, g.vx), scale: SIZE.grazer * Math.cbrt(g.mass), tone: being ? being.tone : 1, walk: being ? being.walk : 0, t0: A.t, caught });
        beings.delete(g.id);
      }
      for (const g of B.herd) {
        if (beings.has(g.id)) continue;
        let px = g.x, pz = g.z, born = -Infinity;
        if (!indexA.has(g.id) && A.herd.length) {
          let best = Infinity;
          for (const p of A.herd) {
            const dd = (p.x - g.x) ** 2 + (p.z - g.z) ** 2;
            if (dd < best) { best = dd; px = p.x; pz = p.z; }
          }
          born = A.t;
        }
        beings.set(g.id, { walk: random() * TAU, heading: Math.atan2(g.vz, g.vx), tone: 0.86 + 0.28 * hash(g.id), bite: 0, eat: 0, born, px, pz });
      }
    }

    // ---------- camera ----------
    const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
    addEventListener("pointermove", (e) => {
      pointer.tx = (e.clientX / innerWidth) * 2 - 1;
      pointer.ty = (e.clientY / innerHeight) * 2 - 1;
    }, { passive: true });

    const box = { cx: 0, cy: 0, sx: 1, sy: 1, aspect: 1 };
    let cssW = 1, cssH = 1;
    function measure() {
      const cr = canvas.getBoundingClientRect();
      cssW = Math.max(1, cr.width); cssH = Math.max(1, cr.height);
      const sr = !background && stage && stage.offsetParent !== null ? stage.getBoundingClientRect() : cr;
      const w = Math.max(1, sr.width), h = Math.max(1, sr.height);
      box.cx = ((sr.left + w / 2 - cr.left) / cssW) * 2 - 1;
      box.cy = 1 - ((sr.top + h / 2 - cr.top) / cssH) * 2;
      box.sx = w / cssW; box.sy = h / cssH; box.aspect = w / h;
    }
    function resize() {
      let dpr = Math.min(devicePixelRatio || 1, 2);
      measure();
      if (cssW * cssH * dpr * dpr > 3.2e6) dpr = Math.sqrt(3.2e6 / (cssW * cssH));
      const w = Math.max(1, Math.round(cssW * dpr)), h = Math.max(1, Math.round(cssH * dpr));
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      renderer.resize(w, h, level);
      wake(true);
    }
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    if (stage) observer.observe(stage);
    if (document.fonts) document.fonts.ready.then(resize);

    // ---------- per-frame buffers ----------
    const proj = new Float32Array(16), view = new Float32Array(16), pv = new Float32Array(16), offset = new Float32Array(16), vp = new Float32Array(16);
    let lighting = renderer.frame;
    const counts = { splats: 0, groupA: 0, groupB: 0, arcs: 0, sprites: 0, ribbon: 0, dashed: 0 };
    const look = { counts, fieldA: 0, firstRim: new Float32Array(3), secondRim: new Float32Array(3), exposure: 1, time: 0, bloom: { threshold: 1.1, knee: 0.6, strength: 0.42 }, vignette: [0.5, 0.5, 1, 1] };
    let I = renderer.inst;
    const sun = [0, 1, 0], moon = [0, 1, 0], right = [1, 0, 0], up = [0, 1, 0], eye = [0, 0, 0];

    function splat(x, z, radius, shape, r, g, b, shadow) {
      if (counts.splats >= MAX.splats) return;
      const o = counts.splats++ * 8;
      const s = I.splats;
      s[o] = x; s[o + 1] = z; s[o + 2] = radius; s[o + 3] = shape; s[o + 4] = r; s[o + 5] = g; s[o + 6] = b; s[o + 7] = shadow;
    }
    function sprite(x, y, z, size, r, g, b, hard) {
      if (counts.sprites >= MAX.sprites) return;
      const o = counts.sprites++ * 8;
      const s = I.sprites;
      s[o] = x; s[o + 1] = y; s[o + 2] = z; s[o + 3] = size; s[o + 4] = r; s[o + 5] = g; s[o + 6] = b; s[o + 7] = hard;
    }
    function vertex(x, y, z, r, g, b, a, u, v) {
      if (counts.ribbon >= MAX.ribbon) return;
      const o = counts.ribbon++ * 9;
      const s = I.ribbon;
      s[o] = x; s[o + 1] = y; s[o + 2] = z; s[o + 3] = r; s[o + 4] = g; s[o + 5] = b; s[o + 6] = a; s[o + 7] = u; s[o + 8] = v;
    }
    function quadStrip(ax, ay, az, bx, by, bz, px, py, pz, wa, wb, col, aa, ab, ua, ub) {
      if (counts.ribbon + 6 > MAX.ribbon) return;
      const r = col[0], g = col[1], b = col[2];
      vertex(ax - px * wa, ay - py * wa, az - pz * wa, r, g, b, aa, ua, -1);
      vertex(ax + px * wa, ay + py * wa, az + pz * wa, r, g, b, aa, ua, 1);
      vertex(bx + px * wb, by + py * wb, bz + pz * wb, r, g, b, ab, ub, 1);
      vertex(ax - px * wa, ay - py * wa, az - pz * wa, r, g, b, aa, ua, -1);
      vertex(bx + px * wb, by + py * wb, bz + pz * wb, r, g, b, ab, ub, 1);
      vertex(bx - px * wb, by - py * wb, bz - pz * wb, r, g, b, ab, ub, -1);
    }
    function creature(arr, n, x, y, z, heading, scale, walk, gait, sink, er, eg, eb, rim, eat, squash, tone, glow) {
      const o = n * 16;
      arr[o] = x; arr[o + 1] = y; arr[o + 2] = z; arr[o + 3] = heading;
      arr[o + 4] = scale; arr[o + 5] = walk; arr[o + 6] = gait; arr[o + 7] = sink;
      arr[o + 8] = er; arr[o + 9] = eg; arr[o + 10] = eb; arr[o + 11] = rim;
      arr[o + 12] = eat; arr[o + 13] = squash; arr[o + 14] = tone; arr[o + 15] = glow;
    }

    // ---------- one picture ----------
    let last = performance.now(), wall = 0, frameNo = 0, slowFrames = 0, sampleFrames = 0, readAt = 0, scheduled = false, visible = true;
    function wake(once) {
      if (scheduled || clock === null) return;
      if (once || (!paused && visible)) { scheduled = true; requestAnimationFrame(draw); }
    }

    function draw(now) {
      scheduled = false;
      const real = Math.min((now - last) / 1000, 0.1);
      last = now;
      if (clock === null || frames.length < 2) return;
      const running = !paused && visible;
      if (running) wake();
      if (running && pinned < 0 && level < QUALITY.length - 1 && document.visibilityState === "visible") {
        sampleFrames++;
        if (real > 0.024) slowFrames++;
        if (sampleFrames >= 90) {
          if (slowFrames > 45) { level++; renderer.resize(canvas.width, canvas.height, level); }
          sampleFrames = slowFrames = 0;
        }
      }
      const step = running ? real * speed : 0;
      if (running) {
        wall += real;
        clock = Math.min(clock + step, frames[frames.length - 1].t);
      }
      while (frames.length > 3 && frames[1].t <= clock - 1.5 && frames[1].t <= delivered) frames.shift();
      if (running && !pending && !failed && frames[frames.length - 1].t - clock < 2.5) ask("more");
      let i = 0;
      while (i < frames.length - 2 && frames[i + 1].t <= clock) i++;
      if (frames[i + 1] !== segB || frames[i] !== segA) enter(i);
      const A = segA, B = segB;
      const k = clamp((clock - A.t) / Math.max(B.t - A.t, 1e-6), 0, 1);
      ground.k = k;
      frameNo++;

      counts.splats = counts.groupA = counts.groupB = counts.arcs = counts.sprites = counts.ribbon = counts.dashed = 0;

      // Climate and light.
      const light = lerp(A.light, B.light, k), warmth = lerp(A.warmth, B.warmth, k);
      const phase = lerp(A.phase, B.phase, k), season = lerp(A.season, B.season, k);
      const dark = lerp(A.darkness, B.darkness, k);
      const day = smooth(0, 0.55, light);
      const dusk = smooth(0.02, 0.3, light) * (1 - smooth(0.42, 0.82, light));
      const night = 1 - smooth(0, 0.32, light);
      const high = smooth(0.25, 0.85, light), sunI = 3.1 * day;
      const summer = Math.sin(season), spring = Math.cos(season);
      const autumn = Math.max(-spring, 0) * 0.6, winter = Math.max(-summer, 0);

      // Camera: a slow orbit nudged by the pointer, framed on the stage element with a lens
      // shift that leaves a band of sky above the habitat.
      if (running) { pointer.x += (pointer.tx - pointer.x) * 0.04; pointer.y += (pointer.ty - pointer.y) * 0.04; }
      const t = Math.tan(FOV / 2);
      const portrait = clamp((1.2 - cssW / cssH) / 0.6, 0, 1);
      const dist = background
        ? Math.max(1.3 / t, 1.5 / (t * box.aspect)) * 1.1
        : Math.max(0.95 / t, lerp(1.5, 1.38, portrait) / (t * box.aspect)) * 1.04;
      const orbit = 0.75 + wall * 0.022;
      const az = orbit + pointer.x * 0.16;
      const el = (background ? ELEVATION : lerp(ELEVATION, 0.6, portrait)) - pointer.y * 0.04;
      const lensShift = background ? 0.03 : lerp(LENS_SHIFT, 0.03, portrait);
      eye[0] = dist * Math.cos(el) * Math.cos(az); eye[1] = dist * Math.sin(el); eye[2] = dist * Math.cos(el) * Math.sin(az);
      perspective(proj, FOV, box.aspect, 0.05, 30);
      lookAt(view, eye[0], eye[1], eye[2], 0, -0.02, 0);
      multiply(pv, proj, view);
      offset.fill(0);
      offset[0] = box.sx; offset[5] = box.sy; offset[10] = 1; offset[12] = box.cx; offset[13] = box.cy - 2 * lensShift * box.sy; offset[15] = 1;
      multiply(vp, offset, pv);

      const inverse = lighting.inverse;
      invert(inverse, vp);

      // Sun and moon from the day's phase: the sun rises behind the viewer and sets beyond the
      // habitat, its height following the light; the moon hangs in the band of sky in view and
      // climbs as the dark deepens.
      const fx = -Math.cos(orbit), fz = -Math.sin(orbit), rx = -fz, rz = fx;
      const c = Math.cos(phase), elev = light * 1.1 - 0.1;
      sun[0] = -fx * c * 0.9 + rx * 0.15; sun[1] = elev; sun[2] = -fz * c * 0.9 + rz * 0.15;
      let l = Math.hypot(sun[0], sun[1], sun[2]); sun[0] /= l; sun[1] /= l; sun[2] /= l;
      const hx = eye[0] + fx * 20, hz = eye[2] + fz * 20;
      const horizonY = (vp[1] * hx + vp[5] * eye[1] + vp[9] * hz + vp[13]) / (vp[3] * hx + vp[7] * eye[1] + vp[11] * hz + vp[15]);
      const my = clamp(horizonY, -1, 0.9) + (1 - clamp(horizonY, -1, 0.9)) * lerp(0.18 + 0.22 * dark, 0.025 + 0.025 * dark, portrait);
      const mx = clamp(lerp(box.cx + box.sx * 0.26, 0.76, portrait) + 0.06 * Math.sin(phase * 0.5), -0.9, 0.9);
      const iw = inverse[3] * mx + inverse[7] * my + inverse[11] + inverse[15];
      moon[0] = (inverse[0] * mx + inverse[4] * my + inverse[8] + inverse[12]) / iw - eye[0];
      moon[1] = (inverse[1] * mx + inverse[5] * my + inverse[9] + inverse[13]) / iw - eye[1];
      moon[2] = (inverse[2] * mx + inverse[6] * my + inverse[10] + inverse[14]) / iw - eye[2];
      l = Math.hypot(moon[0], moon[1], moon[2]); moon[0] /= l; moon[1] /= l; moon[2] /= l;
      right[0] = view[0]; right[1] = view[4]; right[2] = view[8];
      up[0] = view[1]; up[1] = view[5]; up[2] = view[9];

      lighting.viewProjection.set(vp);
      lighting.eye.set([eye[0], eye[1], eye[2], 0]);
      lighting.clock.set([wall, k, light, dark]);
      lighting.sunDir.set([sun[0], sun[1], sun[2], 0]);
      lighting.sunColor.set([lerp(1.0, 1.0, high) * sunI, lerp(0.5, 0.94, high) * sunI, lerp(0.24, 0.86, high) * sunI, 0]);
      lighting.moonDir.set([moon[0], moon[1], moon[2], 0]);
      lighting.moonColor.set([0.12 * night, 0.16 * night, 0.3 * night, 0]);
      lighting.zenith.set([lerp(0.004, 0.035 + 0.01 * summer, day), lerp(0.007, 0.1, day), lerp(0.02, 0.3 - 0.03 * summer, day), 0]);
      lighting.horizon.set([lerp(0.02, 0.2 + 0.04 * summer, day), lerp(0.03, 0.36, day), lerp(0.065, 0.6 - 0.05 * summer, day), 0]);
      lighting.dusk.set([1.0 * dusk * 0.85, 0.4 * dusk * 0.85, 0.15 * dusk * 0.85, lerp(0.3, 0.2, day)]);
      lighting.ambientSky.set([lerp(0.04, 0.34, day), lerp(0.055, 0.42, day), lerp(0.11, 0.56, day), 0]);
      lighting.ambientGround.set([lerp(0.012, 0.2, day), lerp(0.014, 0.17, day), lerp(0.024, 0.12, day), 0]);
      lighting.foliage.set([0.1 + 0.09 * autumn + 0.02 * winter, 0.23 - 0.04 * autumn - 0.06 * winter, 0.05 + 0.01 * winter, warmth]);
      const windA = 0.6 + Math.sin(wall * 0.05) * 0.5;
      lighting.wind.set([Math.cos(windA), Math.sin(windA), 0.32 + 0.18 * Math.sin(wall * 0.31) + 0.1 * Math.sin(wall * 0.77), phase]);
      lighting.right.set([right[0], right[1], right[2], 0]);
      lighting.up.set([up[0], up[1], up[2], 0]);
      look.fieldA = fieldA;
      look.exposure = lerp(1.75, 1.0, day);
      look.time = wall;
      look.vignette[0] = box.cx * 0.5 + 0.5; look.vignette[1] = box.cy * 0.5 + 0.5;
      look.vignette[2] = cssW / Math.max(cssW, cssH) * 1.15; look.vignette[3] = cssH / Math.max(cssW, cssH) * 1.15;
      look.firstRim[0] = 0.03 + 0.07 * night; look.firstRim[1] = 0.04 + 0.09 * night; look.firstRim[2] = 0.06 + 0.16 * night;
      look.secondRim[0] = 0.02 + 0.05 * night; look.secondRim[1] = 0.025 + 0.06 * night; look.secondRim[2] = 0.04 + 0.12 * night;
      const shadowX = clamp(-sun[0] / Math.max(sun[1], 0.25), -2.5, 2.5), shadowZ = clamp(-sun[2] / Math.max(sun[1], 0.25), -2.5, 2.5);
      const shadowStrength = 0.75 * day + 0.3 * night;

      // Grazers.
      slots.clear();
      let n = 0;
      for (let j = 0; j < B.herd.length && n < MAX.creatures - MAX.ghosts; j++) {
        const q = B.herd[j];
        const being = beings.get(q.id);
        if (!being) continue;
        const ia = indexA.get(q.id);
        const p = ia === undefined ? null : A.herd[ia];
        const x = p ? lerp(p.x, q.x, k) : lerp(being.px, q.x, k);
        const z = p ? lerp(p.z, q.z, k) : lerp(being.pz, q.z, k);
        const vx = p ? lerp(p.vx, q.vx, k) : q.vx, vz = p ? lerp(p.vz, q.vz, k) : q.vz;
        const mass = p ? lerp(p.mass, q.mass, k) : q.mass;
        const speedNow = Math.hypot(vx, vz);
        let scale = SIZE.grazer * Math.cbrt(mass);
        const age = clock - being.born;
        if (age < 0.9) scale *= 0.3 + 0.7 * easeOutBack(clamp(age / 0.9, 0, 1));
        if (running) {
          being.heading = lerpAngle(being.heading, Math.atan2(vz, vx), 1 - Math.exp(-step * 10));
          being.walk += (speedNow * step / scale) * 2.4;
          being.eat += (clamp(being.bite / 0.03, 0, 1) * (1 - clamp(speedNow / 0.2, 0, 1)) - being.eat) * (1 - Math.exp(-step * 4));
        }
        const gait = clamp(speedNow / 0.22, 0, 1);
        const y = ground.height(x, z);
        creature(I.groupA, n, x, y, z, being.heading, scale, being.walk, gait, 0, 0, 0, 0, 0, being.eat, 1, being.tone, 0);
        slots.set(q.id, n);
        pos.x[n] = x; pos.y[n] = y; pos.z[n] = z; pos.top[n] = y + scale * 0.7;
        splat(x + shadowX * scale * 0.35, z + shadowZ * scale * 0.35, scale * 1.1, 2, 0, 0, 0, shadowStrength);
        n++;
      }
      for (let g = ghosts.length - 1; g >= 0; g--) {
        const h = ghosts[g], age = clock - h.t0, life = h.caught ? 0.5 : 2.2;
        if (age > life) { ghosts.splice(g, 1); continue; }
        if (n >= MAX.creatures) continue;
        const s = clamp(age / life, 0, 1), y = ground.height(h.x, h.z);
        if (h.caught) {
          const f = 1 - s;
          creature(I.groupA, n++, h.x, y, h.z, h.heading, h.scale * (0.6 + 0.4 * f), h.walk, 0, 0, 1, 0.25, 0.2, 6 * f, 0, f * f, h.tone, 0);
        } else {
          creature(I.groupA, n++, h.x, y, h.z, h.heading, h.scale * (1 - 0.3 * s), h.walk, 0, -h.scale * 0.9 * s * s, 0, 0, 0, 0, 0.6 * s, 1 - 0.5 * s, h.tone * (1 - 0.55 * s), 0);
          splat(h.x, h.z, h.scale * 0.95, 2, 0, 0, 0, shadowStrength * (1 - s));
        }
      }
      counts.groupA = n;

      // Hunters.
      for (let h = 0; h < Math.min(A.hunters.length, B.hunters.length, hunterState.length); h++) {
        const p = A.hunters[h], q = B.hunters[h], st = hunterState[h];
        const x = lerp(p.x, q.x, k), z = lerp(p.z, q.z, k);
        const vx = lerp(p.vx, q.vx, k), vz = lerp(p.vz, q.vz, k), sp = Math.hypot(vx, vz);
        const mode = MODES[q.mode] || MODES.patrol;
        const scale = SIZE.hunter * Math.cbrt(Math.max(lerp(p.mass, q.mass, k), 0.1));
        if (running) {
          const f = 1 - Math.exp(-step * 7);
          if (sp > 0.015) st.heading = lerpAngle(st.heading, Math.atan2(vz, vx), 1 - Math.exp(-step * 9));
          for (let c = 0; c < 3; c++) st.color[c] += (mode.color[c] - st.color[c]) * f;
          st.glow += (mode.glow - st.glow) * f;
          st.chase += ((q.mode === "chase" ? 1 : 0) - st.chase) * (1 - Math.exp(-step * 5));
          st.walk += (sp * step / scale) * 2.0;
        } else if (frameNo === 1) {
          st.color = mode.color.slice(); st.glow = mode.glow;
        }
        const y = ground.height(x, z);
        st.x = x; st.y = y; st.z = z; st.top = y + scale * 0.62;
        const gait = clamp(sp / 0.35, 0, 1);
        creature(I.groupB, counts.groupB++, x, y, z, st.heading, scale, st.walk, gait, 0, st.color[0], st.color[1], st.color[2], st.glow * 0.45, 0, 1, 1, st.glow);
        splat(x + shadowX * scale * 0.3, z + shadowZ * scale * 0.3, scale * 1.05, 2, 0, 0, 0, shadowStrength);
        splat(x, z, 0.13, 0, st.color[0] * st.glow * 0.06, st.color[1] * st.glow * 0.06, st.color[2] * st.glow * 0.06, 0);
        if (running && (clock - st.trailAt > 0.03 || clock < st.trailAt)) {
          st.trailAt = clock;
          st.trail.copyWithin(4, 0, (MAX.trail - 1) * 4);
          st.trail[0] = x; st.trail[1] = st.top - scale * 0.15; st.trail[2] = z; st.trail[3] = clock;
          st.trailCount = Math.min(st.trailCount + 1, MAX.trail);
        }
      }

      // Hunters' lines to the grazer they follow, laid on the ground.
      for (let h = 0; h < counts.groupB; h++) {
        const q = B.hunters[h], st = hunterState[h];
        if ((q.mode !== "track" && q.mode !== "chase") || q.target === null || q.target === undefined) continue;
        const slot = slots.get(q.target);
        if (slot === undefined) continue;
        const tx = pos.x[slot], tz = pos.z[slot];
        const dx = tx - st.x, dz = tz - st.z, len = Math.hypot(dx, dz);
        if (len < 0.02) continue;
        const px = -dz / len, pz = dx / len;
        const alpha = q.mode === "chase" ? 0.9 : 0.45, segs = 14;
        for (let s = 0; s < segs; s++) {
          const a0 = s / segs, a1 = (s + 1) / segs;
          const x0 = st.x + dx * a0, z0 = st.z + dz * a0, x1 = st.x + dx * a1, z1 = st.z + dz * a1;
          quadStrip(x0, ground.height(x0, z0) + 0.012, z0, x1, ground.height(x1, z1) + 0.012, z1, px, 0, pz, 0.006, 0.006,
            st.color, alpha * (0.4 + 0.6 * (1 - a0)), alpha * (0.4 + 0.6 * (1 - a1)), a0 * len, a1 * len);
        }
      }
      counts.dashed = counts.ribbon;

      // A short streak behind a chasing hunter.
      for (let h = 0; h < counts.groupB; h++) {
        const st = hunterState[h];
        const tr = st.trail;
        let points = 0;
        while (points < st.trailCount && clock - tr[points * 4 + 3] <= 0.3) points++;
        if (st.chase < 0.03 || points < 2) continue;
        for (let s = 0; s < points - 1; s++) {
          const a = s * 4, b = a + 4;
          const dx = tr[b] - tr[a], dy = tr[b + 1] - tr[a + 1], dz = tr[b + 2] - tr[a + 2];
          const vx = tr[a] - eye[0], vy = tr[a + 1] - eye[1], vz = tr[a + 2] - eye[2];
          let px = dy * vz - dz * vy, py = dz * vx - dx * vz, pz = dx * vy - dy * vx;
          const pl = Math.hypot(px, py, pz);
          if (pl < 1e-6) continue;
          px /= pl; py /= pl; pz /= pl;
          const f0 = 1 - s / (points - 1), f1 = 1 - (s + 1) / (points - 1);
          quadStrip(tr[a], tr[a + 1], tr[a + 2], tr[b], tr[b + 1], tr[b + 2], px, py, pz, 0.009 * f0, 0.009 * f1, MODES.chase.color, 1.7 * st.chase * f0, 1.7 * st.chase * f1, 0, 0);
        }
      }

      // The fungal network.
      const hubs = B.hubs, hubsA = A.hubs;
      for (let e = 0; e < Math.min(B.veins.length, 32); e++) {
        const vq = B.veins[e], vp0 = A.veins[e] || vq;
        const a = hubs[vq.a], b = hubs[vq.b];
        if (!a || !b) continue;
        const cond = lerp(vp0.conductance, vq.conductance, k);
        const flux = vq.flux, mag = Math.abs(flux);
        if (running) veinPhase[e] += Math.sign(flux) * Math.min(mag * 420, 1.4) * step;
        const core = 0.0024 + 0.0068 * Math.sqrt(cond);
        const o = counts.arcs++ * 12, s = I.arcs;
        s[o] = a.x; s[o + 1] = a.z; s[o + 2] = b.x; s[o + 3] = b.z;
        s[o + 4] = core * 3.4; s[o + 5] = veinPhase[e]; s[o + 6] = clamp(mag / 8e-4, 0, 1.6) * (0.9 + 1.3 * dark);
        s[o + 7] = (0.24 + 0.5 * dark) * (0.3 + 0.7 * clamp(cond / 1.2, 0, 1));
        s[o + 8] = e * 1.7 + 0.3; s[o + 9] = 0; s[o + 10] = 0; s[o + 11] = 0;
      }
      for (let h = 0; h < Math.min(hubs.length, 16); h++) {
        const hb = hubs[h], ha = hubsA[h] || hb;
        const stock = clamp(lerp(ha.stock, hb.stock, k) / 0.3, 0, 1.6);
        if (running) { hubFlash[h] *= Math.exp(-step * 3); hubFlash[16 + h] *= Math.exp(-step * 3); }
        const fd = Math.min(hubFlash[h], 2), fr = Math.min(hubFlash[16 + h], 2);
        const base = (0.25 + 0.75 * dark) * (0.3 + 0.9 * stock);
        const y = ground.height(hb.x, hb.z);
        const r = COLOR.network[0] * base + (COLOR.drew[0] * fd + COLOR.released[0] * fr) * 0.35;
        const g = COLOR.network[1] * base + (COLOR.drew[1] * fd + COLOR.released[1] * fr) * 0.35;
        const b = COLOR.network[2] * base + (COLOR.drew[2] * fd + COLOR.released[2] * fr) * 0.35;
        sprite(hb.x, y + 0.035, hb.z, 0.028 + 0.022 * stock, r * 2.2, g * 2.2, b * 2.2, 1);
        splat(hb.x, hb.z, 0.07 + 0.04 * stock, 0, r * 0.22, g * 0.22, b * 0.22, 0);
      }

      // The chorus: a flash when a firefly's phase passes zero, seen in the dark.
      for (let f = 0; f < Math.min(B.phases.length, A.phases.length); f++) {
        const ph = wrap(lerpAngle(A.phases[f], B.phases[f], k));
        const flash = (ph >= 0 ? Math.exp(-ph * 1.7) : Math.exp(-(ph * ph) / 0.03)) * dark;
        const ember = 0.1 * dark;
        if (flash + ember < 0.004) continue;
        const s = B.spots[f];
        const y = ground.height(s.x, s.z) + ground.blade(s.x, s.z) + 0.07 + 0.08 * hash(f + 3) + 0.012 * Math.sin(wall * 1.3 + f * 2.1);
        const c = COLOR.firefly, I1 = flash * 9 + ember * 3;
        sprite(s.x, y, s.z, 0.009 + 0.024 * flash, c[0] * I1, c[1] * I1, c[2] * I1, 1);
        splat(s.x, s.z, 0.2, 0, c[0] * flash * 0.42, c[1] * flash * 0.42, c[2] * flash * 0.42, 0);
      }

      // Catches: a burst and a ring at the place.
      for (let s = strikes.length - 1; s >= 0; s--) {
        const st = strikes[s], age = clock - st.t0;
        if (age > 1.6) { strikes.splice(s, 1); continue; }
        const f = 1 - age / 1.6;
        splat(st.x, st.z, 0.06 + age * 0.42, 1, 1.0 * f * f * 2.2, 0.32 * f * f * 2.2, 0.16 * f * f * 2.2, 0);
        if (age < 0.4) {
          const g = (1 - age / 0.4) ** 2;
          sprite(st.x, ground.height(st.x, st.z) + 0.05, st.z, 0.05 + age * 0.25, 9 * g, 3.2 * g, 1.6 * g, 0);
          splat(st.x, st.z, 0.22, 0, 1.4 * g, 0.5 * g, 0.25 * g, 0);
        }
      }

      // Motes in flight.
      let w = 0;
      for (let r = 0; r < particleCount; r++) {
        const p = r * 16;
        if (running) particles[p + 6] += step;
        const age = particles[p + 6], life = particles[p + 7];
        if (age >= life) continue;
        if (w !== r) particles.copyWithin(w * 16, p, p + 16);
        const q = w * 16;
        w++;
        if (age < 0) continue;
        const s = age / life, kind = particles[q + 12];
        let x, y, z, fade;
        if (kind === KIND.spark) {
          x = particles[q] + particles[q + 3] * age;
          y = particles[q + 1] + particles[q + 4] * age - 1.6 * age * age;
          z = particles[q + 2] + particles[q + 5] * age;
          fade = (1 - s) * (1 - s);
        } else {
          if (kind === KIND.toGrazer) {
            const slot = slots.get(particles[q + 13]);
            if (slot !== undefined) { particles[q + 3] = pos.x[slot]; particles[q + 4] = pos.top[slot]; particles[q + 5] = pos.z[slot]; }
          } else if (kind === KIND.toHunter) {
            const st = hunterState[particles[q + 13]];
            if (st) { particles[q + 3] = st.x; particles[q + 4] = st.top; particles[q + 5] = st.z; }
          }
          const e = kind === KIND.sink ? s * s : easeInOut(s);
          const arc = particles[q + 14] * Math.sin(Math.PI * s);
          x = lerp(particles[q], particles[q + 3], e);
          y = lerp(particles[q + 1], particles[q + 4], e) + arc;
          z = lerp(particles[q + 2], particles[q + 5], e);
          fade = smooth(0, 0.12, s) * (kind === KIND.sink ? 1 - smooth(0.82, 1, s) : 1 - smooth(0.8, 1, s) * 0.85);
        }
        const size = particles[q + 11] * (kind === KIND.spark ? 1 : 0.7 + 0.3 * Math.sin(Math.PI * s));
        sprite(x, y, z, size, particles[q + 8] * fade, particles[q + 9] * fade, particles[q + 10] * fade, 1);
      }
      particleCount = w;

      renderer.render(look);

      if (now - readAt > 250 || !running) {
        readAt = now;
        read(A, light, phase);
      }
    }

    // ---------- the readings ----------
    const sum = (list, key) => { let s = 0; for (const v of list) s += key ? v[key] : v; return s; };
    function read(F, light, phase) {
      const word = light < 0.22 ? "night" : light < 0.62 ? (Math.cos(phase) > 0 ? "dawn" : "dusk") : "day";
      show("climate", `${word}, ${Math.round(light * 100)}% light`);
      let green = 0;
      for (const p of F.plant) if (p > 0.05) green++;
      show("soil", `${Math.round((green / F.plant.length) * 100)}% of cells green`);
      show("herd", `${F.herd.length} grazers, ${F.counts.births} born`);
      show("pack", `${F.hunters.map((h) => h.mode).join(", ")} · ${F.counts.catches} caught`);
      let widest = 0;
      for (const v of F.veins) widest = Math.max(widest, v.conductance);
      show("network", `widest vein ${widest.toFixed(2)}`);
      show("chorus", `${Math.round(F.order * 100)}% in step`);
      const parts = { nutrient: sum(F.nutrient), plants: sum(F.plant), herd: sum(F.herd, "mass"), pack: sum(F.hunters, "mass"), network: sum(F.hubs, "stock") };
      const total = parts.nutrient + parts.plants + parts.herd + parts.pack + parts.network;
      for (const [key, value] of Object.entries(parts)) {
        show("m-" + key, value.toFixed(1));
        const seg = opts.segments && opts.segments[key];
        if (seg) seg.style.flexGrow = String(Math.max(value / total, 0.0001));
      }
      show("total", total.toFixed(3));
      show("reference", F.reference === null || F.reference === undefined ? "set at the first tick" : F.reference.toFixed(3));
      show("conserved", F.reference === null || F.reference === undefined ? "" : Math.abs(total - F.reference) < 1e-4 ? "conserved" : "off by " + Math.abs(total - F.reference).toExponential(1));
      show("tick", `tick ${Math.round(F.t * 10)}, 30 in ${Math.round(lastMs)} ms`);
    }

    // ---------- controls ----------
    function setPaused(value) {
      paused = value;
      if (opts.motion) {
        opts.motion.textContent = paused ? "Play" : "Pause";
        opts.motion.setAttribute("aria-label", paused ? "Play the habitat" : "Pause the habitat");
      }
      last = performance.now();
      if (!paused && reduced && !pending && !failed) ask("more");
      wake(true);
    }
    if (opts.motion) opts.motion.addEventListener("click", () => setPaused(!paused));
    setPaused(paused);
    if ("IntersectionObserver" in window) {
      new IntersectionObserver((entries) => {
        visible = entries[entries.length - 1].isIntersecting;
        last = performance.now();
        wake();
      }).observe(canvas);
    }
    document.addEventListener("visibilitychange", () => { last = performance.now(); });
    renderer.onContext(() => { paused = true; say("The graphics context was lost; the habitat will resume when it is restored."); }, () => {
      renderer = createRenderer();
      lighting = renderer.frame;
      I = renderer.inst;
      segA = segB = null;
      resize();
      setPaused(false);
    });
    return { frames: () => frames.length, ticks: () => ticks };
  }

  // ---------- the page ----------
  const canvas = document.getElementById("habitat");
  if (canvas) {
    const readings = {};
    for (const node of document.querySelectorAll("[data-read]")) readings[node.dataset.read] = node;
    const segments = {};
    for (const node of document.querySelectorAll("[data-segment]")) segments[node.dataset.segment] = node;
    const specs = document.getElementById("spec-files");
    window.LivingCycle = mount({
      canvas,
      stage: document.getElementById("stage"),
      status: document.getElementById("status"),
      motion: document.getElementById("motion"),
      readings,
      segments,
      onFiles(files) {
        if (!specs) return;
        specs.replaceChildren(...files.map((name) => {
          const li = document.createElement("li");
          const code = document.createElement("code");
          code.textContent = name;
          li.append(code);
          return li;
        }));
      },
    });
  }
})();
