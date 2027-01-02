'use strict';
// Geometry and timing live here. The v2 kernels sample the cabin, doors, river and gain.
(async () => {
  const mount = document.querySelector('.masthead');
  const $ = (s) => mount.querySelector(s),
    canvas = $('#hero-world'),
    ctx = canvas.getContext('2d');
  if (!ctx) return;
  const {
    kernel$hero_ramp: ramp,
    kernel$hero_doors: doorPosition,
    kernel$hero_scale: scale,
  } = await import('./models.mjs');
  function sample(kernel, ...args) {
    const output = kernel(...args.map((value) => BigInt(Math.round(value))));
    if (output.status !== 'returned') throw Error('Invalid illustration sample');
    return Number(output.value);
  }
  const q = matchMedia('(prefers-reduced-motion: reduce)'),
    pi = Math.PI,
    { sin, cos, abs, min, max } = Math;
  const rand = (i) => {
    const x = sin(i * 73.631 + 82.12) * 5189.41;
    return x - Math.floor(x);
  };
  const params = new URLSearchParams(location.search);
  const fixed = params.has('static') || params.has('claim');
  let t = 0,
    last = 0,
    scene = '',
    paused = fixed || q.matches,
    raf,
    flipped = false,
    transition = -3,
    visible = false;
  // The sky shares the illustration's clock and visibility. Bound the number
  // of translucent strips even on high-density and ultra-wide screens.
  function aurora(canvas) {
    const ctx = canvas.getContext('2d');
    if (!ctx) return () => {};
    const random = (i) => {
      const x = sin(i * 89.18 + 197.76) * 51121;
      return x - Math.floor(x);
    };
    let width,
      height,
      time = 0,
      next = 0;
    function glint(x, y, r, color, glow = 6) {
      const fill = ctx.createRadialGradient(x, y, 0, x, y, glow * r);
      fill.addColorStop(0, color + '99');
      fill.addColorStop(0.32, color + '45');
      fill.addColorStop(1, color + '00');
      ctx.fillStyle = fill;
      ctx.fillRect(x - glow * r, y - glow * r, r * glow * 2, r * glow * 2);
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, pi * 2);
      ctx.fill();
    }
    function cloud(x, y, r, c) {
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, c);
      g.addColorStop(1, c.slice(0, 7) + '00');
      ctx.fillStyle = g;
      ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
    }
    function paint() {
      ctx.clearRect(0, 0, width, height);
      const t = time * 0.19;
      cloud(width * 0.33, height * 0.05, width * 0.46, '#5961e663');
      cloud(width * 0.92, height * 0.83, width * 0.44, '#4b85c658');
      ctx.globalCompositeOperation = 'lighter';
      for (let row = 0; row < 3; row++) {
        const tone = ['#4ce6ba', '#3aa4d5', '#947ade'][row];
        for (let i = -50; i < width + 50; i += 3) {
          const u = i / width;
          const edge =
            0.54 +
            0.29 * sin(u * 6.6 + t + 0.29 * row) +
            0.095 * cos(u * 13 - t * 1.6) +
            0.08 * sin(u * 9 + t * 2 + row * 0.2);
          const y = height * (edge + row * 0.13),
            len = height * (0.35 + 0.19 * sin(14 * u + 0.6 + t) + 0.075 * sin(32 * u - t));
          const g = ctx.createLinearGradient(i, y - len, i, y + height * 0.09);
          g.addColorStop(0, tone + '00');
          g.addColorStop(0.6, tone + '15');
          g.addColorStop(0.79, tone + '56');
          g.addColorStop(0.85, tone + '41');
          g.addColorStop(1, tone + '00');
          ctx.fillStyle = g;
          ctx.globalAlpha = 0.6 + 0.19 * sin(i * 0.36 + t) + 0.21 * random(9 + i);
          ctx.fillRect(i, y - len, 3, len + height * 0.09);
        }
      }
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1;
      for (let i = 1; i <= 180; i++) {
        const x = random(i) * width,
          y = random(i + 715) * height;
        ctx.globalAlpha = 0.52 + 0.28 * sin(i + time * 0.55);
        if (i % 11 === 0) glint(x, y, 0.8 + random(i + 84) * 0.5, '#c1e6ff', 6);
        else {
          ctx.fillStyle = '#d5ecff';
          ctx.fillRect(x, y, 1 + random(i + 42), 1 + random(i + 42));
        }
      }
      ctx.globalAlpha = 1;
    }

    function resize() {
      const scale = min(1, 1600 / canvas.clientWidth, 900 / canvas.clientHeight);
      width = canvas.width = Math.round(canvas.clientWidth * scale);
      height = canvas.height = Math.round(canvas.clientHeight * scale);
      if (width && height) paint();
    }
    resize();
    new ResizeObserver(resize).observe(canvas);
    return (now, dt) => {
      time += dt;
      if (now >= next && width && height) {
        paint();
        next = now + 48;
      }
    };
  }
  const drawSky = aurora($('#aurora'));

  function path(points, fill, line, w = 1) {
    ctx.beginPath();
    for (const [x, y] of points) ctx.lineTo(x, y);
    if (fill) {
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (line) {
      ctx.lineWidth = w;
      ctx.strokeStyle = line;
      ctx.stroke();
    }
  }
  function line(a, b, c, w = 1) {
    path([a, b], null, c, w);
  }
  function orb(x, y, r, c) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, 2 * pi);
    ctx.fillStyle = c;
    ctx.fill();
  }
  function glow(x, y, r, c) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, c);
    g.addColorStop(1, c.slice(0, 7) + '00');
    orb(x, y, r, g);
  }
  function fade(x, y, u, v, a, b) {
    const g = ctx.createLinearGradient(x, y, u, v);
    g.addColorStop(0, a);
    g.addColorStop(1, b);
    return g;
  }
  function word(s, x, y, c = '#b6ece3', size = 14, align = 'center') {
    ctx.fillStyle = c;
    ctx.textAlign = align;
    ctx.font = '600 ' + size + 'px monospace';
    ctx.fillText(s, x, y);
  }
  function dots(n, dy = 0) {
    for (let i = 1; i <= n; i++) {
      const x = 55 + rand(i + 8) * 795,
        y = 55 + ((rand(i) * 600 + dy) % 600);
      orb(x, y, rand(201 + i) + 0.5, 'rgba(169,230,226,' + (0.18 + 0.14 * sin(t + 11 * i)) + ')');
    }
  }
  function iso(x, y, a, b, h, top, l, r, edge = '#aef7ef33') {
    const u = [x - a, y - a * 0.43],
      v = [x + b - a, y - (b + a) * 0.43],
      w = [x + b, y - b * 0.43],
      z = [x, y];
    const down = ([x, y]) => [x, y + h];
    path([u, z, down(z), down(u)], l, edge);
    path([z, w, down(w), down(z)], r, edge);
    path([u, v, w, z], top, edge);
  }
  let trip = { from: 1, to: 5, start: -1.6 };
  function car() {
    const dt = t - trip.start,
      duration = 1 + abs(trip.to - trip.from) * 0.51;
    const position = sample(ramp, trip.from * 1000, trip.to * 1000, ((dt - 0.5) * 1000) / duration);
    const lift = position / 1000;
    const doors =
      sample(
        doorPosition,
        position,
        trip.to * 1000,
        (trip.open ?? 1) * 1000,
        dt * 1000,
        (duration + 0.6) * 1000,
      ) / 1000;
    return { lift, doors, done: dt - duration > 2.25 };
  }
  function move(to) {
    const c = car();
    trip = { from: c.lift, open: c.doors, to, start: paused ? t - 5 : t };
  }
  function night() {
    let { lift, doors, done } = car();
    if (done && !paused) move(trip.to === 5 ? 1 : 5);
    glow(457, 302, 415, '#249f9b45');
    dots(160);
    for (let i = 0; i < 36; i++) {
      const x = 75 + i * 21.5,
        w = 18 + rand(i + 8) * 35,
        y = 510 - rand(i * 3) * 275;
      ctx.fillStyle = fade(0, y, 0, 585, '#23636b42', '#071b1c00');
      ctx.fillRect(x, y, w, 585 - y);
      for (let a = 1; a < w / 7 - 1; a++)
        for (let b = 1; b < (520 - y) / 12; b++)
          if (rand(i * 301 + a * 47 + b) > 0.72) {
            ctx.fillStyle = rand(i * 53 + b) > 0.67 ? '#ffc18a40' : '#b8ffef22';
            ctx.fillRect(x + 6 * a, y + 12 * b, 3, 5);
          }
    }
    for (let i = -6; i <= 6; i++) {
      const x = 450 + i * 40,
        y = 533 + i * 17.2;
      line([x - 128, y + 55], [x + 128, y - 55], '#7ffae11a');
      line([x - 128, 1066 - y - 55], [x + 128, 1066 - y + 55], '#7ffae11a');
    }
    glow(446, 533, 200, '#17ffc533');
    iso(460, 658, 305, 278, 17, '#143a3d', '#142a30', '#092125');
    iso(460, 647, 278, 251, 9, '#285355', '#153237', '#051716');
    for (let i = 0; i < 5; i++) {
      const x = 237 + i * 55;
      line([x, 557 + i * 23.65], [x + 25, 568 + i * 23.65], '#b4eece', 2);
    }
    for (let i = 0; i < 12; i++) {
      const u = (t * 50 + i * 50) % 600;
      const x = 156 + u,
        y = 529 + 0.43 * min(u, 610 - u);
      if (u > 571) continue;
      line([x, y], [x + 8, y + (u < 303 ? 3.44 : -3.44)], i % 2 ? '#ffc998' : '#cefff7', 2);
      glow(x, y, 10, '#7affe788');
    }
    for (let floor = 1; floor <= 6; floor++) {
      const y = 585 - (floor - 1) * 69;
      iso(474, y, 216, 146, 11, '#406865', '#2f494b', '#163639');
      iso(474, y - 6, 205, 135, 6, '#396061', '#375655', '#133437');
      for (const side of [-1, 1]) {
        const n = side === 1 ? 5 : 8;
        for (let j = 0; j < n; j++) {
          const u = j * 25 + 3,
            x = 474 + side * u,
            v = y - 6 - u * 0.43;
          const k = rand(17 * floor + j * 5 + side * 2),
            active = k > 0.68;
          const c = active ? '#ffcd87' : side < 0 ? '#377471' : '#174952';
          path(
            [
              [x, v],
              [x + side * 24, v - 10.32],
              [x + side * 24, v - 72],
              [x, v - 62],
            ],
            fade(x, v - 62, x, v, c, active ? '#795038' : '#0a282d'),
            '#6ba49944',
          );
          line([x + side * 3, v - 60], [x + side * 21, v - 68], active ? '#fff5b4' : '#80d3bf99', 2);
          if (k > 0.25) line([x, v - 21], [x + side * 22, v - 30.5], active ? '#6c4a31' : '#163237', 6);
          if (active) glow(x, v - 37, 43, '#ffb56022');
        }
      }
      if (floor === 6) {
        iso(474, y - 70, 224, 153, 9, '#72a49a', '#2e6965', '#124447');
        iso(461, y - 82, 185, 123, 8, '#305957', '#4b807a', '#21555a');
        for (let j = 0; j < 3; j++)
          iso(400 + j * 28, y - 134 + j * 12, 20, 48, 18, '#8eaca1', '#406469', '#1f5153');
        line([523, 75], [523, 139], '#9cd3c1', 2);
        orb(523, 75, 3, '#ffb785');
        glow(523, 75, 20, '#ff894e99');
      }
    }
    for (const x of [348, 430]) {
      line([x, 125 + (x - 348) * 0.43], [x, 557 + (x - 348) * 0.43], '#97e4d6', 4);
      line([x + 4, 130 + (x - 348) * 0.43], [x + 4, 557 + (x - 348) * 0.43], '#286f6a', 3);
    }
    path(
      [
        [348, 126],
        [430, 161],
        [430, 593],
        [348, 558],
      ],
      '#061d27cf',
      '#91f2d5',
      1.8,
    );
    for (let i = 0; i < 7; i++) {
      const y = 559 - i * 69;
      line([348, y], [430, y + 35], '#98edda66', 1.3);
      if (i < 6) {
        const here = abs(lift - i - 1) < 0.12,
          c = here ? '#fffebb' : '#aae6d5';
        line([254, y - 65], [345, y - 33], c, here ? 2 : 1);
        word('0' + (i + 1), 234, y - 59, c, 16);
        if (here) glow(234, y - 65, 36, '#ffce7540');
      }
    }
    const floor = 555 - (lift - 1) * 69;
    for (const x of [372, 380, 397, 405])
      line([x, 128 + (x - 348) * 0.43], [x, floor - 62 + (x - 348) * 0.43], '#b5dfcd80');
    glow(390, floor - 14, 115, '#ffa34070');
    iso(422, floor - 32, 68, 31, 57, '#ffda82', '#ffdfa4', '#b57a3e', '#ffffc4');
    for (const s of [-1, 1]) {
      const a = 388 + s * doors * 27,
        b = 388 + s * 33;
      const point = (x, dy) => [x, floor - 47 + (x - 388) * 0.43 + dy];
      path(
        [point(a, 0), point(b, 0), point(b, 54), point(a, 54)],
        s < 0 ? '#efaa5c' : '#b96b35',
        '#fff2c2',
        1.4,
      );
    }
    line([354, floor - 61], [422, floor - 32], '#ffffda', 5);
    line([422, floor + 26], [652, floor + 26], '#ffc28088');
    orb(653, floor + 26, 4, '#ffe1a3');
    word(
      doors > 0.94 ? 'OPEN' : doors > 0.01 ? 'DOORS' : trip.to >= lift ? 'UP' : 'DOWN',
      669,
      floor + 32,
      '#ffdc9b',
      16,
      'left',
    );
  }
  function signal() {
    const stop = flipped;
    const peak = stop ? 0 : sample(scale, 32767) / 32767;
    glow(451, 363, 413, stop ? '#a56b1833' : '#1996cb40');
    dots(150, t * 2);
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.ellipse(450, 377, 163 + 29 * i, 163 + 29 * i, 0, 0, pi * 2);
      ctx.strokeStyle = '#c6f4fe15';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    function circuit(ps, c, delay, on = true) {
      path(ps, null, c + '66', 1.8);
      let u = ((t * 0.36 + delay) % 1) * (ps.length - 1);
      const a = ps[Math.floor(u)],
        b = ps[Math.floor(u) + 1];
      u %= 1;
      const x = a[0] + u * (b[0] - a[0]),
        y = a[1] + u * (b[1] - a[1]);
      if (on) {
        glow(x, y, 21, c + '77');
        orb(x, y, 3, '#ecffff');
      }
    }
    for (let d = -1; d <= 1; d += 2) {
      for (let i = 0; i < 7; i++) {
        const x = 450 + d * (128 + i * 18),
          y = 375 + d * (38 + 9 * i);
        circuit(
          [
            [450 + d * 92, y],
            [x, y],
            [x + d * 92, y + d * 92],
            [x + d * 128, y + d * 92],
          ],
          '#67e9ed',
          0.21 * i,
          !stop || d < 0,
        );
      }
      for (let j = 0; j < 20; j++) {
        const x = 450 + d * (99 + (j % 2) * 4),
          y = 289 + j * 9;
        line([x, y], [x + d * 13, y], '#b3f4fd99', 3);
      }
      ctx.save();
      ctx.translate(450, 375);
      ctx.scale(d, 1);
      for (let j = 0; j < 24; j++) {
        const pts = [];
        for (let x = 112; x <= 392; x += 2) {
          const u = (x - 112) / 280,
            amp = Math.pow(sin(pi * u), 1.25) * (d === 1 ? peak * 108 : 108);
          const y =
            amp *
            (sin(x * 0.049 - t * d * 3 + j * 0.09) + 0.2 * cos(x * 0.12 - t * d * 5)) *
            cos(u * 2.7 + j * 0.09);
          pts.push([x, y + j * 0.85 - 10]);
        }
        path(pts, null, d === 1 ? (stop ? '#97664b44' : '#7efde88c') : '#90c7ff77', j === 0 ? 2.3 : 1.2);
      }
      ctx.restore();
    }
    for (let i = 0; i < 3; i++) {
      const h = 184 + i * 8,
        c = stop ? '#fcbd74' : '#81f1ff';
      ctx.beginPath();
      ctx.roundRect(450 - h / 2, 375 - h / 2, h, h, 17);
      ctx.fillStyle = fade(350, 270, 500, 480, '#193b50', '#03131b');
      if (!i) ctx.fill();
      ctx.strokeStyle = c + (i ? '66' : 'ee');
      ctx.lineWidth = i ? 1 : 2;
      ctx.stroke();
    }
    const c = stop ? '#ffbf71' : '#91f7df';
    const socket = stop ? 162 : 269;
    circuit(
      [
        [450, 145],
        [450, socket],
      ],
      c,
      0,
      !stop,
    );
    if (stop) line([450, 209], [450, 269], c + '66', 2);
    if (stop) line([450, 162], [493, 209], c, 4);
    for (const y of [162, 209, 269]) {
      orb(450, y, 6, c);
      glow(450, y, 24, c + '77');
    }
    word('GAIN', 450, 97, c, 17);
    word(stop ? 'REMOVED' : '× 0.60', 450, 126, c, 21);
    word('Q15', 450, 345, c, 17);
    word(stop ? 'WAIT' : 'SCALE', 450, 389, c, 34);
    word(stop ? 'missing gain' : '2 bytes out', 450, 423, c, 15);
    word('PCM / IN', 143, 525, '#acd5ff', 17);
    word(stop ? 'NO OUTPUT' : 'PCM / OUT', 793, 510, c, 17);
    for (let j = 0; j < 43; j++) {
      const x = 252 + j * 9,
        v = stop ? 1.5 : 5 + 26 * rand(j) * (0.65 + 0.35 * sin(t * 4 + j * 0.44));
      line([x, 592 - v], [x, 592 + v], c, 3);
    }
    word(stop ? 'route incomplete' : 'low + high  →  scale  →  split', 450, 656, c, 16);
  }
  let previousWater = 1000;
  function water() {
    return sample(ramp, previousWater, flipped ? 0 : 1000, (t - transition) * 500);
  }
  function rain() {
    const wet = water() / 1000;
    glow(450, 344, 403, '#4fc69338');
    dots(100, t * 2);
    const n = 28,
      dx = 13.3,
      dy = 7;
    const river = (j) => 14 + sin(j * 0.335) * 3.2;
    const depth = (i, j) => min(1, abs(i - river(j)) * 0.32);
    const point = (i, j, h) => [450 + dx * (i - j), 165 + dy * (i + j) - h];
    function land(i, j) {
      const d = abs(i - river(j));
      const shore = max(0, d - 1.6);
      return (
        min(1, shore * 0.9) *
        (16 +
          18 * depth(i, j) +
          rand(345 * i + j) * 7 +
          109 * Math.exp(-((i - 6) ** 2 + (j - 7) ** 2) * 0.028) +
          65 * Math.exp(-((i - 22) ** 2 + (j - 5) ** 2) * 0.03) +
          26 * (sin(i * 0.28) + 1))
      );
    }
    const lo = 2 + wet * 17;
    const pos = (i, j) => point(i, j, max(land(i, j), lo));
    for (let k = 0; k < n; k++) {
      for (const s of [-1, 1]) {
        const [i, j] = s === 1 ? [n, k] : [k, n],
          a = s === 1 ? 0 : 1,
          b = 1 - a;
        const p = pos(i, j),
          q = pos(i + a, j + b),
          u = point(i, j, -74),
          v = point(i + a, j + b, -74);
        path(
          [p, q, v, u],
          fade(p[0], p[1], u[0], u[1], s > 0 ? '#364843' : '#556751', '#0d3335'),
          '#223d38',
          1,
        );
        if (land(i, j) <= lo && land(i + a, j + b) <= lo) {
          path([p, q, v, u], fade(450, p[1], 450, v[1], '#76e0e0', '#196282'));
          for (let r = 0; r < 4; r++) {
            const x = p[0] + (q[0] - p[0]) * rand(k + r * 13),
              y = p[1] + ((t * 83 + rand(k * r) * 61) % 70);
            line([x, y], [x, y + 13], '#b4fffacc', 1.8);
            glow(x, u[1] + rand(r * 3) * 6, 19, '#86eeea77');
          }
        }
      }
    }
    for (let z = 0; z < n * 2 - 1; z++)
      for (let i = max(0, z - n + 1); i <= min(n - 1, z); i++) {
        const j = z - i,
          seed = 23 * i + 361 * j;
        const [a, b, c, d] = [pos(i, j), pos(i + 1, j), pos(i + 1, j + 1), pos(i, j + 1)];
        const height = land(i, j),
          water = height <= lo && land(i + 1, j + 1) <= lo;
        const hue = water ? 181 + 9 * sin(i * 0.7 + t) + wet * 5 : 82 + wet * 35 + rand(seed) * 9;
        const light = water
          ? 43 + 7 * sin(j * 0.95 - t * 3) + (i % 3)
          : 34 + rand(seed + 1) * 11 + (height > 110 ? 13 : 0);
        const color = (l) => 'hsl(' + hue + ', ' + (water ? 58 : 32 + wet * 7) + '%, ' + l + '%)';
        path([a, b, d], color(light), color(light), 1.25);
        path([b, c, d], color(light + 4), color(light + 4), 1.25);
        const x = (a[0] + c[0]) / 2,
          y = (a[1] + c[1]) / 2;
        if (water) {
          const f = (t * 1.6 + rand(seed)) % 1;
          if (rand(seed + 6) < 0.52)
            line([x + 6 - 12 * f, y - 4 + 7 * f], [x + 2 - 12 * f, y - 1 + 7 * f], '#dafffeb0', 1.5);
        } else if (height > 32 && rand(seed + 7) < 0.19) {
          const h = (18 + 31 * rand(seed + 19)) * (0.8 + 0.2 * wet);
          line([x, y + 1], [x, y - h * 0.52], '#543c32', 2.8);
          for (let v = 0; v <= 2; v++) {
            const r = h * (0.26 - v * 0.05),
              u = y - h * (0.18 + v * 0.18),
              m = x + sin(t + i) * 0.9;
            path(
              [
                [x - r, u],
                [m, u - 0.54 * h],
                [x, u + 3],
              ],
              v === 2 ? '#66ac6a' : '#2f885e',
            );
            path(
              [
                [x + r, u],
                [m, u - 0.54 * h],
                [x, u + 3],
              ],
              v === 2 ? '#397f54' : '#175448',
            );
          }
        }
      }
    if (wet > 0.01) {
      ctx.globalAlpha = wet;
      for (let i = 1; i <= 227; i++) {
        const x = 150 + rand(i) * 640,
          y = 65 + ((rand(i + 9) * 500 + t * (180 + rand(i + 18) * 76)) % 490);
        if (abs(x - 450) + abs(y - 300) * 0.85 < 365) line([x, y], [x - 3, y + 11], '#b4eaf966', 1.35);
      }
      ctx.globalAlpha = 1;
    }
    for (let i = 0; i < 8; i++) {
      const x = 455 + sin(t * 0.26 - 0.07 * i) * 191 + i * 17,
        y = 106 + cos(t * 0.42 + i * 0.18) * 22 + (i % 3) * 13;
      const k = sin(i + t * 5) * 5;
      path(
        [
          [x - 8, y - k],
          [x, y + 2],
          [x + 8, y - k],
        ],
        null,
        '#f3fcdf',
        2,
      );
    }
  }

  const renderers = { night, signal, rain };
  const picks = [...mount.querySelectorAll('[data-pick]')];
  const pause = $('#hero-motion');
  const action = $('#hero-act');
  const info = $('#hero-state');
  function render() {
    ctx.clearRect(0, 0, 900, 740);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    renderers[scene]();
    let label, note;
    if (scene === 'night') {
      const c = car();
      label = 'Call floor ' + (trip.to === 5 ? 1 : 5);
      note =
        'Floor ' +
        Math.round(c.lift) +
        ' / ' +
        (c.doors > 0.93
          ? 'Doors open'
          : c.doors > 0.01
            ? 'Doors moving'
            : c.lift === trip.to
              ? 'Stopped'
              : 'To floor ' + trip.to);
    } else if (scene === 'signal') {
      label = flipped ? 'Restore gain' : 'Remove gain';
      note = flipped ? 'Missing gain' : '2 bytes in · 2 out';
    } else {
      label = flipped ? 'Start rain' : 'Stop rain';
      note = (flipped ? 'Dry' : 'Rain') + ' / Water ' + Math.round(water() / 10) + '%';
    }
    if (action.textContent !== label) action.textContent = label;
    if (info.textContent !== note) info.textContent = note;
  }
  function frame(now) {
    if (!last || now - last >= 1000 / 30) {
      const dt = last ? min(0.08, (now - last) / 1000) : 0;
      t += dt;
      drawSky(now, dt);
      last = now;
      render();
    }
    raf = requestAnimationFrame(frame);
  }
  function sync() {
    cancelAnimationFrame(raf);
    last = 0;
    const run = visible && !paused && !document.hidden;
    canvas.toggleAttribute('data-moving', run);
    pause.textContent = paused ? 'Play' : 'Pause';
    pause.setAttribute('aria-label', pause.textContent + ' illustration');
    if (run) raf = requestAnimationFrame(frame);
  }
  function choose(button) {
    if (scene === button.dataset.pick) return;
    scene = button.dataset.pick;
    mount.dataset.hero = scene;
    t = 0;
    transition = -3;
    flipped = false;
    previousWater = 1000;
    trip = { from: 1, to: 5, start: paused ? -5 : -1.6 };
    for (const item of picks) item.setAttribute('aria-pressed', String(item === button));
    const link = $('#hero-open');
    link.textContent = button.dataset.link + ' →';
    link.href = button.dataset.page;
    render();
  }
  function resize() {
    const s = min(2, max(1, (canvas.clientWidth * devicePixelRatio) / 900));
    canvas.width = 900 * s;
    canvas.height = 740 * s;
    ctx.setTransform(s, 0, 0, s, 0, 0);
    render();
  }
  for (const button of picks) button.addEventListener('click', () => choose(button));
  action.addEventListener('click', () => {
    if (scene === 'night') move(trip.to === 5 ? 1 : 5);
    if (scene === 'rain') previousWater = water();
    flipped = !flipped;
    transition = paused ? t - 3 : t;
    render();
  });
  pause.addEventListener('click', () => {
    paused = !paused;
    sync();
  });
  q.addEventListener('change', () => {
    if (q.matches) {
      paused = true;
      sync();
    }
  });
  document.addEventListener('visibilitychange', sync);
  choose(picks.find((button) => button.dataset.pick === params.get('hero')) ?? picks[0]);
  $('.hero-frame img').hidden = true;
  $('.hero-picks').hidden = false;
  $('.hero-controls').hidden = false;
  canvas.hidden = false;
  resize();
  sync();
  new ResizeObserver(resize).observe(canvas);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  }).observe(canvas);
})().catch((err) => console.warn('Showing the elevator poster.', err));
