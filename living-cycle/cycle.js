// Living cycle: the WebGL2 renderer and page glue for living-cycle/Habitat.
// The habitat runs in the Entaxis interpreter inside cycle-worker.js; this file
// only draws the states and events it answers. Every position, mode, mass,
// amount and phase comes from a frame. The renderer adds the look:
// interpolation between ticks, heights, colours, light, and the motion of the
// particles that show a transfer a frame reported.
(() => {
  "use strict";

  const TAU = Math.PI * 2;
  const SIDE = 20;
  const CELLS = SIDE * SIDE;
  const EXT = 1.3;
  const GROUND_RES = 256;
  const GRID = 192;
  const VEIN_SEGMENTS = 40;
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

  // ---------- shaders ----------
  const header = (range) => `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
#define RANGE ${range.toFixed(1)}
#define EXT ${EXT.toFixed(3)}
`;

  const FRAME = `
layout(std140) uniform Frame {
  mat4 uVP;
  mat4 uInvVP;
  vec4 uEye;
  vec4 uClock;
  vec4 uSunDir;
  vec4 uSunCol;
  vec4 uMoonDir;
  vec4 uMoonCol;
  vec4 uZenith;
  vec4 uHorizon;
  vec4 uDuskCol;
  vec4 uAmbSky;
  vec4 uAmbGround;
  vec4 uVeg;
  vec4 uWind;
  vec4 uRight;
  vec4 uUp;
};
#define TIME uClock.x
#define FIELD_MIX uClock.y
#define LIGHT uClock.z
#define DARK uClock.w
#define FOG uDuskCol.w
#define WARMTH uVeg.w
#define PHASE uWind.w
`;

  const FIELD = `
uniform sampler2D uFieldA;
uniform sampler2D uFieldB;
vec2 fieldAt(vec2 xz) {
  vec2 uv = clamp(xz * 0.5 + 0.5, 0.0, 1.0);
  return mix(texture(uFieldA, uv).rg, texture(uFieldB, uv).rg, FIELD_MIX);
}
float rimAt(vec2 xz) {
  vec2 a = abs(xz);
  float r = pow(pow(a.x, 6.0) + pow(a.y, 6.0), 1.0 / 6.0);
  return 1.0 - smoothstep(0.95, 1.2, r);
}
float reliefAt(vec2 p) {
  return 0.028 * sin(p.x * 2.1 + 0.6) * cos(p.y * 1.7 - 0.3)
    + 0.012 * sin(p.x * 4.7 - p.y * 3.9 + 1.2) + 0.006 * sin(p.x * 9.1 + p.y * 8.3);
}
float heightAt(vec2 xz) {
  vec2 f = fieldAt(xz);
  float rim = rimAt(xz);
  float edge = 1.0 - rim;
  return reliefAt(xz) - ${HEIGHT.drop} * edge * edge + rim * (${HEIGHT.nutrient} * f.x + ${HEIGHT.plant} * f.y);
}
`;

  const GROUNDMAP = `
uniform sampler2D uGround;
vec4 groundMapAt(vec2 xz) {
  vec4 g = texture(uGround, xz / (2.0 * EXT) + 0.5);
  return vec4(g.rgb * RANGE, min(g.a, 1.0));
}
`;

  const ATMOS = `
vec3 skyAt(vec3 d) {
  float h = d.y;
  vec3 c = mix(uHorizon.rgb, uZenith.rgb, smoothstep(-0.04, 0.62, h));
  vec2 sh = normalize(uSunDir.xz + vec2(1e-5));
  vec2 dh = normalize(d.xz + vec2(1e-5));
  float toward = max(dot(sh, dh), 0.0);
  c += uDuskCol.rgb * (0.12 + 0.88 * pow(toward, 4.0)) * (h > 0.0 ? exp(-h * 6.0) : exp(h * 14.0));
  return mix(c, uHorizon.rgb * vec3(0.3, 0.38, 0.5), smoothstep(0.0, -0.45, h));
}
float transmittance(vec3 p) {
  return exp(-max(distance(p, uEye.xyz) - 2.6, 0.0) * FOG);
}
vec3 fogged(vec3 c, vec3 p) {
  vec3 v = p - uEye.xyz;
  float d = length(v);
  return mix(skyAt(v / d), c, exp(-max(d - 2.6, 0.0) * FOG));
}
vec3 lit(vec3 albedo, vec3 n, float shade) {
  float sun = max(dot(n, uSunDir.xyz), 0.0) * shade;
  float moon = max(dot(n, normalize(uMoonDir.xyz + vec3(0.0, 1.3, 0.0))), 0.0) * mix(1.0, shade, 0.6);
  vec3 amb = mix(uAmbGround.rgb, uAmbSky.rgb, n.y * 0.5 + 0.5) * mix(1.0, shade, 0.4);
  return albedo * (uSunCol.rgb * sun + uMoonCol.rgb * moon + amb);
}
`;

  const NOISE = `
float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash12(i), hash12(i + vec2(1.0, 0.0)), u.x), mix(hash12(i + vec2(0.0, 1.0)), hash12(i + vec2(1.0, 1.0)), u.x), u.y);
}
float fbm(vec2 p) {
  return vnoise(p) * 0.55 + vnoise(p * 2.03 + 7.1) * 0.3 + vnoise(p * 4.07 - 3.3) * 0.15;
}
`;

  const OUT = `
out vec4 o;
void outColor(vec3 c) { o = vec4(c / RANGE, 1.0); }
`;

  const SHADERS = {
    sky: {
      vs: FRAME + `
layout(location = 0) in vec2 aPos;
out vec3 vDir;
void main() {
  vec4 far = uInvVP * vec4(aPos, 1.0, 1.0);
  vDir = far.xyz / far.w - uEye.xyz;
  gl_Position = vec4(aPos, 1.0, 1.0);
}`,
      fs: FRAME + ATMOS + NOISE + OUT + `
in vec3 vDir;
float stars(vec2 sp, float cell, float threshold, float salt) {
  vec2 g = sp / cell;
  vec2 id = floor(g);
  float h = hash12(id + salt);
  vec2 at = vec2(hash12(id + salt + 7.1), hash12(id + salt + 3.7)) * 0.6 + 0.2;
  float d = length(fract(g) - at);
  float twinkle = 0.6 + 0.4 * sin(TIME * (1.1 + 2.5 * h) + h * 97.0);
  return step(threshold, h) * smoothstep(0.16, 0.0, d) * twinkle * (0.5 + 2.0 * fract(h * 113.0));
}
void main() {
  vec3 d = normalize(vDir);
  vec3 c = skyAt(d);
  float above = smoothstep(-0.02, 0.03, d.y);
  float sd = max(dot(d, uSunDir.xyz), 0.0);
  c += uSunCol.rgb * (smoothstep(0.99962, 0.99984, sd) * 26.0 * above + pow(sd, 380.0) * 1.6 + pow(sd, 9.0) * 0.06);
  float md = max(dot(d, uMoonDir.xyz), 0.0);
  float disc = smoothstep(0.99948, 0.99962, md);
  float limb = 0.86 + 0.14 * smoothstep(0.99948, 0.99985, md);
  c += vec3(0.8, 0.85, 1.0) * DARK * above * (disc * 0.95 * limb + pow(md, 2500.0) * 0.3 + pow(md, 90.0) * 0.03);
  if (DARK > 0.02 && d.y > 0.0) {
    float a = atan(d.z, d.x) + PHASE * 0.05;
    vec2 sp = vec2(a, asin(clamp(d.y, -1.0, 1.0)));
    float s = stars(sp, 0.013, 0.965, 0.0) + 0.55 * stars(sp, 0.0065, 0.975, 41.0);
    c += vec3(0.82, 0.88, 1.0) * s * DARK * DARK * smoothstep(0.0, 0.06, d.y) * (1.0 - disc);
  }
  outColor(c);
}`,
    },

    terrain: {
      vs: FRAME + FIELD + `
layout(location = 0) in vec2 aXZ;
out vec3 vPos;
out vec3 vN;
void main() {
  float h = heightAt(aXZ);
  const float e = 0.012;
  float hx = heightAt(aXZ + vec2(e, 0.0)) - heightAt(aXZ - vec2(e, 0.0));
  float hz = heightAt(aXZ + vec2(0.0, e)) - heightAt(aXZ - vec2(0.0, e));
  vN = normalize(vec3(-hx, 2.0 * e, -hz));
  vPos = vec3(aXZ.x, h, aXZ.y);
  gl_Position = uVP * vec4(vPos, 1.0);
}`,
      fs: FRAME + FIELD + GROUNDMAP + ATMOS + NOISE + OUT + `
in vec3 vPos;
in vec3 vN;
void main() {
  vec2 xz = vPos.xz;
  vec2 f = fieldAt(xz);
  float rim = rimAt(xz);
  float rich = smoothstep(0.015, 0.3, f.x);
  float n1 = fbm(xz * 13.0);
  float n2 = vnoise(xz * 70.0);
  vec3 dust = vec3(0.5, 0.41, 0.29);
  vec3 loam = vec3(0.06, 0.04, 0.026);
  vec3 soil = mix(dust, loam, rich) * (0.76 + 0.38 * n1) * (0.88 + 0.24 * n2);
  float cover = smoothstep(0.004, 0.3, f.y) * rim;
  vec3 moss = uVeg.rgb * mix(1.0, 0.62, rich) * (0.75 + 0.5 * n1);
  vec3 albedo = mix(soil, moss, cover * 0.9);
  albedo = mix(vec3(0.05, 0.042, 0.034) * (0.8 + 0.4 * n1), albedo, smoothstep(0.6, 0.985, rim));
  vec4 g = groundMapAt(xz);
  float shade = 1.0 - min(g.a, 0.72);
  vec3 col = lit(albedo, normalize(vN), shade) + albedo * g.rgb * 1.8 + g.rgb * 0.06;
  col = fogged(col, vPos);
  vec3 v = normalize(vPos - uEye.xyz);
  outColor(mix(skyAt(v), col, smoothstep(0.0, 0.55, rim)));
}`,
    },

    grass: {
      vs: FRAME + FIELD + `
layout(location = 0) in vec2 aCorner;
layout(location = 1) in vec4 aBlade;
out vec3 vCol;
out vec3 vPos;
out vec3 vN;
out float vT;
void main() {
  vec2 xz = aBlade.xy;
  vec2 f = fieldAt(xz);
  float cover = clamp(f.y / 0.38, 0.0, 1.0);
  float grow = smoothstep(aBlade.z * 0.9, aBlade.z * 0.9 + 0.1, cover);
  float h = (0.012 + 0.036 * sqrt(cover)) * (0.55 + 0.9 * aBlade.w) * grow;
  if (h < 0.0012) { gl_Position = vec4(0.0, 0.0, -2.0, 1.0); return; }
  float t = aCorner.y;
  float ang = aBlade.w * 37.0 + aBlade.z * 11.0;
  vec2 across = vec2(cos(ang), sin(ang));
  vec2 lean = vec2(-across.y, across.x) * (fract(aBlade.z * 7.3) - 0.5) * 0.7;
  float gust = 0.5 + 0.5 * sin(dot(xz, uWind.xy) * 6.5 - TIME * 1.8 + aBlade.z * 1.2);
  float flutter = sin(TIME * 3.3 + aBlade.w * 41.0) * 0.1;
  vec2 bend = (uWind.xy * uWind.z * (0.25 + 0.75 * gust) + lean + across * flutter) * t * t;
  float bl = length(bend);
  float width = 0.0062 * (1.0 - t * 0.9) * (0.75 + 0.25 * grow);
  vec3 p = vec3(xz.x + across.x * aCorner.x * width + bend.x * h,
                heightAt(xz) + t * h * inversesqrt(1.0 + bl * bl),
                xz.y + across.y * aCorner.x * width + bend.y * h);
  vPos = p;
  vT = t;
  vN = normalize(vec3(-across.y, 0.0, across.x));
  float dry = clamp(0.5 * (1.0 - cover) + 0.55 * (0.62 - WARMTH) + 0.25 * (0.08 - f.x) * 4.0, 0.0, 0.85);
  vec3 tip = mix(uVeg.rgb * vec3(2.2, 2.0, 1.6), vec3(0.42, 0.36, 0.17), dry);
  vec3 base = uVeg.rgb * 0.35;
  vCol = mix(base, tip, t) * (0.82 + 0.36 * aBlade.w);
  gl_Position = uVP * vec4(p, 1.0);
}`,
      fs: FRAME + GROUNDMAP + ATMOS + OUT + `
in vec3 vCol;
in vec3 vPos;
in vec3 vN;
in float vT;
void main() {
  vec3 v = normalize(uEye.xyz - vPos);
  vec3 n = vN;
  if (dot(n, v) < 0.0) n = -n;
  n = normalize(n + vec3(0.0, 0.9, 0.0));
  vec4 g = groundMapAt(vPos.xz);
  float shade = 1.0 - min(g.a, 0.72) * (1.0 - 0.4 * vT);
  vec3 col = lit(vCol, n, shade);
  float back = pow(max(dot(-v, uSunDir.xyz), 0.0), 3.0) * vT;
  col += vCol * uSunCol.rgb * back * 0.5 * shade;
  col *= mix(0.4, 1.0, vT);
  col += vCol * g.rgb * (1.4 + vT) + g.rgb * 0.02 * vT;
  outColor(fogged(col, vPos));
}`,
    },

    vein: {
      vs: FRAME + FIELD + `
layout(location = 0) in vec2 aUV;
layout(location = 1) in vec4 aEnds;
layout(location = 2) in vec4 aLook;
layout(location = 3) in vec4 aMore;
out vec2 vUV;
out vec4 vLook;
out float vLen;
out float vFog;
void main() {
  vec2 a = aEnds.xy, b = aEnds.zw;
  vec2 d = b - a;
  float len = length(d);
  vec2 dir = d / max(len, 1e-4);
  vec2 perp = vec2(-dir.y, dir.x);
  float u = aUV.x;
  float wig = sin(u * 3.14159) * (0.5 * sin(u * 8.0 + aMore.x) + 0.22 * sin(u * 19.0 + aMore.x * 2.3)) * 0.06 * len;
  vec2 xz = a + d * u + perp * (wig + aUV.y * aLook.x);
  vec3 p = vec3(xz.x, heightAt(xz) + 0.006, xz.y);
  vUV = aUV;
  vLook = aLook;
  vLen = len;
  vFog = exp(-max(distance(p, uEye.xyz) - 2.6, 0.0) * FOG);
  gl_Position = uVP * vec4(p, 1.0);
}`,
      fs: FRAME + OUT + `
in vec2 vUV;
in vec4 vLook;
in float vLen;
in float vFog;
uniform vec3 uColor;
void main() {
  float v = vUV.y;
  float core = exp(-v * v * 14.0);
  float halo = exp(-v * v * 2.5) * 0.3;
  float s = fract(vUV.x * vLen * 7.0 - vLook.y * 7.0);
  float pulse = exp(-pow((s - 0.5) * 6.0, 2.0)) * vLook.z;
  float ends = smoothstep(0.0, 0.05, vUV.x) * smoothstep(1.0, 0.95, vUV.x);
  vec3 c = uColor * (core * (vLook.w + pulse) + halo * (vLook.w * 0.6 + pulse * 0.5)) * ends;
  outColor(c * vFog);
}`,
    },

    creature: {
      vs: FRAME + GROUNDMAP + `
layout(location = 0) in vec3 aPos;
layout(location = 1) in vec3 aNormal;
layout(location = 2) in vec4 aAnim;
layout(location = 3) in vec4 aI0;
layout(location = 4) in vec4 aI1;
layout(location = 5) in vec4 aI2;
layout(location = 6) in vec4 aI3;
out vec3 vPos;
out vec3 vN;
flat out vec4 vEmit;
flat out vec4 vLook;
flat out vec3 vLocal;
vec2 rot(vec2 v, float a) { float c = cos(a), s = sin(a); return vec2(c * v.x - s * v.y, s * v.x + c * v.y); }
void main() {
  vec3 p = aPos;
  vec3 n = aNormal;
  float part = aAnim.x;
  float walk = aI1.y, gait = aI1.z;
  if (part > 1.5 && part < 5.5) {
    float a = sin(walk + aAnim.w) * 0.62 * gait;
    p.xy = rot(p.xy - aAnim.yz, a) + aAnim.yz;
    n.xy = rot(n.xy, a);
  } else if (part > 0.5 && part < 1.5) {
    float a = -aI3.x * 0.95 + sin(walk * 2.0) * 0.05 * gait;
    p.xy = rot(p.xy - aAnim.yz, a) + aAnim.yz;
    n.xy = rot(n.xy, a);
  } else if (part > 5.5 && part < 6.5) {
    float a = sin(walk * 0.5 + TIME * 2.1) * 0.35;
    p.xz = rot(p.xz - vec2(aAnim.y, 0.0), a) + vec2(aAnim.y, 0.0);
    n.xz = rot(n.xz, a);
  }
  if (part < 1.5 || part > 5.5) p.y += abs(sin(walk)) * 0.05 * gait;
  p.y *= aI3.y;
  float c = cos(aI0.w), s = sin(aI0.w);
  vec3 w = vec3(c * p.x - s * p.z, p.y, s * p.x + c * p.z) * aI1.x + aI0.xyz + vec3(0.0, aI1.w, 0.0);
  vN = vec3(c * n.x - s * n.z, n.y, s * n.x + c * n.z);
  vPos = w;
  vEmit = aI2;
  vLook = vec4(part, aI3.z, aI3.w, 0.0);
  vLocal = groundMapAt(aI0.xz).rgb;
  gl_Position = uVP * vec4(w, 1.0);
}`,
      fs: FRAME + ATMOS + OUT + `
in vec3 vPos;
in vec3 vN;
flat in vec4 vEmit;
flat in vec4 vLook;
flat in vec3 vLocal;
uniform vec3 uAlbedo[8];
uniform vec3 uRim;
void main() {
  int part = int(vLook.x + 0.5);
  vec3 albedo = uAlbedo[part] * vLook.y;
  vec3 n = normalize(vN);
  vec3 v = normalize(uEye.xyz - vPos);
  vec3 col = lit(albedo, n, 1.0) + albedo * vLocal * 1.3;
  float fres = pow(1.0 - max(dot(n, v), 0.0), 3.0);
  col += uRim * fres + vEmit.rgb * vEmit.a * fres;
  if (part == 7) col += vEmit.rgb * vLook.z;
  outColor(fogged(col, vPos));
}`,
    },

    sprite: {
      vs: FRAME + `
layout(location = 0) in vec2 aCorner;
layout(location = 1) in vec4 aS0;
layout(location = 2) in vec4 aS1;
out vec2 vC;
out vec4 vCol;
out float vFog;
void main() {
  vec3 p = aS0.xyz + (uRight.xyz * aCorner.x + uUp.xyz * aCorner.y) * aS0.w;
  vC = aCorner;
  vCol = aS1;
  vFog = exp(-max(distance(aS0.xyz, uEye.xyz) - 2.6, 0.0) * FOG);
  gl_Position = uVP * vec4(p, 1.0);
}`,
      fs: FRAME + OUT + `
in vec2 vC;
in vec4 vCol;
in float vFog;
void main() {
  float r2 = dot(vC, vC);
  if (r2 >= 1.0) discard;
  float glow = exp(-r2 * 6.0) * (1.0 - r2);
  float core = exp(-r2 * 42.0);
  outColor(vCol.rgb * mix(glow, glow * 0.4 + core * 1.6, vCol.a) * vFog);
}`,
    },

    ribbon: {
      vs: FRAME + `
layout(location = 0) in vec3 aPos;
layout(location = 1) in vec4 aCol;
layout(location = 2) in vec2 aUV;
out vec4 vCol;
out vec2 vUV;
out float vFog;
void main() {
  vCol = aCol;
  vUV = aUV;
  vFog = exp(-max(distance(aPos, uEye.xyz) - 2.6, 0.0) * FOG);
  gl_Position = uVP * vec4(aPos, 1.0);
}`,
      fs: FRAME + OUT + `
in vec4 vCol;
in vec2 vUV;
in float vFog;
uniform float uDash;
void main() {
  float a = 1.0 - vUV.y * vUV.y;
  a *= a;
  if (uDash > 0.0) {
    float f = fract(vUV.x * uDash - TIME * 1.4);
    a *= smoothstep(0.0, 0.12, f) * (1.0 - smoothstep(0.42, 0.56, f));
  }
  outColor(vCol.rgb * vCol.a * a * vFog);
}`,
    },

    splat: {
      vs: `
layout(location = 0) in vec2 aCorner;
layout(location = 1) in vec4 aG0;
layout(location = 2) in vec4 aG1;
out vec2 vC;
out vec4 vCol;
out float vShape;
void main() {
  vC = aCorner;
  vCol = aG1;
  vShape = aG0.w;
  gl_Position = vec4((aG0.xy + aCorner * aG0.z) / EXT, 0.0, 1.0);
}`,
      fs: `
in vec2 vC;
in vec4 vCol;
in float vShape;
out vec4 o;
void main() {
  float r = length(vC);
  if (r >= 1.0) discard;
  float w;
  if (vShape < 0.5) w = exp(-r * r * 5.0) * (1.0 - r * r);
  else if (vShape < 1.5) w = exp(-pow((r - 0.8) * 7.0, 2.0)) * (1.0 - smoothstep(0.9, 1.0, r));
  else w = 1.0 - smoothstep(0.2, 1.0, r);
  o = vec4(vCol.rgb * w / RANGE, vCol.a * w);
}`,
    },

    prefilter: {
      fs: `
in vec2 vUv;
out vec4 o;
uniform sampler2D uSrc;
uniform vec2 uTexel;
uniform vec2 uThreshold;
vec3 tap(vec2 d) { return texture(uSrc, vUv + uTexel * d).rgb; }
void main() {
  vec3 c = tap(vec2(0.0)) * 0.125
    + (tap(vec2(-2.0, 2.0)) + tap(vec2(2.0, 2.0)) + tap(vec2(-2.0, -2.0)) + tap(vec2(2.0, -2.0))) * 0.03125
    + (tap(vec2(0.0, 2.0)) + tap(vec2(-2.0, 0.0)) + tap(vec2(2.0, 0.0)) + tap(vec2(0.0, -2.0))) * 0.0625
    + (tap(vec2(-1.0, 1.0)) + tap(vec2(1.0, 1.0)) + tap(vec2(-1.0, -1.0)) + tap(vec2(1.0, -1.0))) * 0.125;
  c *= RANGE;
  float br = max(c.r, max(c.g, c.b));
  float knee = uThreshold.y;
  float soft = clamp(br - uThreshold.x + knee, 0.0, 2.0 * knee);
  soft = soft * soft / (4.0 * knee + 1e-4);
  float w = max(soft, br - uThreshold.x) / max(br, 1e-4);
  o = vec4(min(c * w, vec3(60.0)) / RANGE, 1.0);
}`,
    },

    down: {
      fs: `
in vec2 vUv;
out vec4 o;
uniform sampler2D uSrc;
uniform vec2 uTexel;
vec3 tap(vec2 d) { return texture(uSrc, vUv + uTexel * d).rgb; }
void main() {
  vec3 c = tap(vec2(0.0)) * 0.125
    + (tap(vec2(-2.0, 2.0)) + tap(vec2(2.0, 2.0)) + tap(vec2(-2.0, -2.0)) + tap(vec2(2.0, -2.0))) * 0.03125
    + (tap(vec2(0.0, 2.0)) + tap(vec2(-2.0, 0.0)) + tap(vec2(2.0, 0.0)) + tap(vec2(0.0, -2.0))) * 0.0625
    + (tap(vec2(-1.0, 1.0)) + tap(vec2(1.0, 1.0)) + tap(vec2(-1.0, -1.0)) + tap(vec2(1.0, -1.0))) * 0.125;
  o = vec4(c, 1.0);
}`,
    },

    up: {
      fs: `
in vec2 vUv;
out vec4 o;
uniform sampler2D uSrc;
uniform vec2 uTexel;
vec3 tap(vec2 d) { return texture(uSrc, vUv + uTexel * d).rgb; }
void main() {
  vec3 c = tap(vec2(0.0)) * 4.0
    + (tap(vec2(-1.0, 0.0)) + tap(vec2(1.0, 0.0)) + tap(vec2(0.0, 1.0)) + tap(vec2(0.0, -1.0))) * 2.0
    + tap(vec2(-1.0, -1.0)) + tap(vec2(1.0, -1.0)) + tap(vec2(-1.0, 1.0)) + tap(vec2(1.0, 1.0));
  o = vec4(c / 16.0, 1.0);
}`,
    },

    composite: {
      fs: `
in vec2 vUv;
out vec4 o;
uniform sampler2D uScene;
uniform sampler2D uBloom;
uniform float uBloomStrength;
uniform float uExposure;
uniform float uTime;
uniform vec2 uCenter;
uniform vec2 uAspect;
const mat3 ACES_IN = mat3(0.59719, 0.07600, 0.02840, 0.35458, 0.90834, 0.13383, 0.04823, 0.01566, 0.83777);
const mat3 ACES_OUT = mat3(1.60475, -0.10208, -0.00327, -0.53108, 1.10813, -0.07276, -0.07367, -0.00605, 1.07602);
vec3 aces(vec3 c) {
  c = ACES_IN * c;
  vec3 a = c * (c + 0.0245786) - 0.000090537;
  vec3 b = c * (0.983729 * c + 0.4329510) + 0.238081;
  return clamp(ACES_OUT * (a / b), 0.0, 1.0);
}
vec3 toSrgb(vec3 c) {
  return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
}
float noise(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main() {
  vec3 c = texture(uScene, vUv).rgb * RANGE + texture(uBloom, vUv).rgb * RANGE * uBloomStrength;
  c = aces(c * uExposure);
  vec2 q = (vUv - uCenter) * uAspect;
  c *= mix(0.62, 1.0, smoothstep(1.35, 0.3, length(q)));
  c = toSrgb(c);
  c += (noise(gl_FragCoord.xy + fract(uTime) * 61.0) - 0.5) / 255.0;
  o = vec4(c, 1.0);
}`,
    },
  };

  const POST_VS = `
layout(location = 0) in vec2 aPos;
out vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}`;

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

  // ---------- GL ----------
  function detectFormat(gl) {
    const test = (internal, format, type) => {
      const tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, internal, 4, 4, 0, format, type, null);
      const fb = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
      const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.deleteFramebuffer(fb);
      gl.deleteTexture(tex);
      return ok;
    };
    const float = gl.getExtension("EXT_color_buffer_float") || gl.getExtension("EXT_color_buffer_half_float");
    if (float && test(gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT)) return { hdr: true, internal: gl.RGBA16F, range: 1 };
    return { hdr: false, internal: gl.RGBA8, range: 4 };
  }

  function createRenderer(gl) {
    const fmt = detectFormat(gl);
    const range = fmt.range;
    const programs = {};
    const build = (name, vs, fs) => {
      const prog = gl.createProgram();
      const shaders = [[gl.VERTEX_SHADER, header(range) + vs], [gl.FRAGMENT_SHADER, header(range) + fs]].map(([type, src]) => {
        const s = gl.createShader(type);
        gl.shaderSource(s, src);
        gl.compileShader(s);
        gl.attachShader(prog, s);
        return s;
      });
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
        const log = shaders.map((s) => gl.getShaderInfoLog(s)).filter(Boolean).join("\n") || gl.getProgramInfoLog(prog);
        throw Error("shader " + name + ": " + log);
      }
      for (const s of shaders) { gl.detachShader(prog, s); gl.deleteShader(s); }
      const block = gl.getUniformBlockIndex(prog, "Frame");
      if (block !== gl.INVALID_INDEX) gl.uniformBlockBinding(prog, block, 0);
      const cache = new Map();
      const u = (n) => {
        if (!cache.has(n)) cache.set(n, gl.getUniformLocation(prog, n));
        return cache.get(n);
      };
      gl.useProgram(prog);
      for (const [sampler, unit] of [["uFieldA", 0], ["uFieldB", 1], ["uGround", 2], ["uSrc", 3], ["uScene", 3], ["uBloom", 4]]) {
        const loc = gl.getUniformLocation(prog, sampler);
        if (loc) gl.uniform1i(loc, unit);
      }
      programs[name] = { prog, u };
    };
    for (const [name, src] of Object.entries(SHADERS)) build(name, src.vs || POST_VS, src.fs);

    const buffer = (data, usage = gl.STATIC_DRAW, target = gl.ARRAY_BUFFER) => {
      const b = gl.createBuffer();
      gl.bindBuffer(target, b);
      gl.bufferData(target, data, usage);
      return b;
    };
    const attrib = (loc, size, stride, offset, divisor = 0) => {
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, size, gl.FLOAT, false, stride, offset);
      gl.vertexAttribDivisor(loc, divisor);
    };
    const vao = (setup) => { const v = gl.createVertexArray(); gl.bindVertexArray(v); setup(); gl.bindVertexArray(null); return v; };

    const ubo = gl.createBuffer();
    gl.bindBuffer(gl.UNIFORM_BUFFER, ubo);
    gl.bufferData(gl.UNIFORM_BUFFER, 92 * 4, gl.DYNAMIC_DRAW);
    gl.bindBufferBase(gl.UNIFORM_BUFFER, 0, ubo);

    const fullscreen = vao(() => { buffer(new Float32Array([-1, -1, 3, -1, -1, 3])); attrib(0, 2, 8, 0); });

    const gridVerts = new Float32Array((GRID + 1) * (GRID + 1) * 2);
    for (let j = 0, k = 0; j <= GRID; j++) for (let i = 0; i <= GRID; i++) {
      gridVerts[k++] = -EXT + (2 * EXT * i) / GRID;
      gridVerts[k++] = -EXT + (2 * EXT * j) / GRID;
    }
    const gridIdx = new Uint16Array(GRID * GRID * 6);
    for (let j = 0, k = 0; j < GRID; j++) for (let i = 0; i < GRID; i++) {
      const a = j * (GRID + 1) + i, b = a + 1, c = a + GRID + 1, d = c + 1;
      gridIdx[k++] = a; gridIdx[k++] = c; gridIdx[k++] = b; gridIdx[k++] = b; gridIdx[k++] = c; gridIdx[k++] = d;
    }
    const terrain = vao(() => { buffer(gridVerts); attrib(0, 2, 8, 0); buffer(gridIdx, gl.STATIC_DRAW, gl.ELEMENT_ARRAY_BUFFER); });

    const blades = bladeField(QUALITY[0].blades);
    const grass = vao(() => {
      buffer(new Float32Array([-1, 0, 1, 0, -1, 0.34, 1, 0.34, -1, 0.68, 1, 0.68, 0, 1]));
      attrib(0, 2, 8, 0);
      buffer(blades);
      attrib(1, 4, 16, 0, 1);
    });

    const veinStrip = new Float32Array((VEIN_SEGMENTS + 1) * 4);
    for (let s = 0; s <= VEIN_SEGMENTS; s++) veinStrip.set([s / VEIN_SEGMENTS, -1, s / VEIN_SEGMENTS, 1], s * 4);
    const inst = {
      veins: new Float32Array(32 * 12),
      creatures: new Float32Array(MAX.creatures * 16),
      hunters: new Float32Array(4 * 16),
      sprites: new Float32Array(MAX.sprites * 8),
      splats: new Float32Array(MAX.splats * 8),
      ribbon: new Float32Array(MAX.ribbon * 9),
    };
    const veinBuf = buffer(inst.veins.byteLength, gl.DYNAMIC_DRAW);
    const veins = vao(() => {
      buffer(veinStrip);
      attrib(0, 2, 8, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, veinBuf);
      attrib(1, 4, 48, 0, 1); attrib(2, 4, 48, 16, 1); attrib(3, 4, 48, 32, 1);
    });

    const creatureVao = (mesh, instBuf) => vao(() => {
      buffer(mesh);
      attrib(0, 3, 40, 0); attrib(1, 3, 40, 12); attrib(2, 4, 40, 24);
      gl.bindBuffer(gl.ARRAY_BUFFER, instBuf);
      for (let i = 0; i < 4; i++) attrib(3 + i, 4, 64, i * 16, 1);
    });
    const grazerMeshData = grazerMesh(), hunterMeshData = hunterMesh();
    const grazerBuf = buffer(inst.creatures.byteLength, gl.DYNAMIC_DRAW);
    const hunterBuf = buffer(inst.hunters.byteLength, gl.DYNAMIC_DRAW);
    const grazers = creatureVao(grazerMeshData, grazerBuf), hunters = creatureVao(hunterMeshData, hunterBuf);

    const quad = new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]);
    const spriteBuf = buffer(inst.sprites.byteLength, gl.DYNAMIC_DRAW);
    const sprites = vao(() => { buffer(quad); attrib(0, 2, 8, 0); gl.bindBuffer(gl.ARRAY_BUFFER, spriteBuf); attrib(1, 4, 32, 0, 1); attrib(2, 4, 32, 16, 1); });
    const splatBuf = buffer(inst.splats.byteLength, gl.DYNAMIC_DRAW);
    const splats = vao(() => { buffer(quad); attrib(0, 2, 8, 0); gl.bindBuffer(gl.ARRAY_BUFFER, splatBuf); attrib(1, 4, 32, 0, 1); attrib(2, 4, 32, 16, 1); });
    const ribbonBuf = buffer(inst.ribbon.byteLength, gl.DYNAMIC_DRAW);
    const ribbons = vao(() => { gl.bindBuffer(gl.ARRAY_BUFFER, ribbonBuf); attrib(0, 3, 36, 0); attrib(1, 4, 36, 12); attrib(2, 2, 36, 28); });

    const texture = (w, h, internal, filter = gl.LINEAR) => {
      const t = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texStorage2D(gl.TEXTURE_2D, 1, internal, w, h);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      return t;
    };
    const target = (w, h) => {
      const tex = texture(w, h, fmt.internal);
      const fb = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
      return { tex, fb, w, h };
    };

    const fields = [texture(SIDE, SIDE, gl.RG16F), texture(SIDE, SIDE, gl.RG16F)];
    const fieldData = new Float32Array(CELLS * 2);
    const groundTarget = target(GROUND_RES, GROUND_RES);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);

    let size = null;
    const owned = { textures: [], framebuffers: [], renderbuffers: [] };
    function release() {
      owned.textures.forEach((t) => gl.deleteTexture(t));
      owned.framebuffers.forEach((f) => gl.deleteFramebuffer(f));
      owned.renderbuffers.forEach((r) => gl.deleteRenderbuffer(r));
      owned.textures.length = owned.framebuffers.length = owned.renderbuffers.length = 0;
    }
    function resize(cw, ch, level) {
      const q = QUALITY[level];
      const scale = Math.min(1, Math.sqrt(q.pixels / (cw * ch)));
      const rw = Math.max(1, Math.round(cw * scale)), rh = Math.max(1, Math.round(ch * scale));
      const supported = gl.getInternalformatParameter(gl.RENDERBUFFER, fmt.internal, gl.SAMPLES) || [];
      const samples = Array.from(supported).find((s) => s <= q.samples) || 0;
      if (size && size.rw === rw && size.rh === rh && size.samples === samples) { size.cw = cw; size.ch = ch; size.blades = q.blades; return; }
      release();
      const scene = target(rw, rh);
      owned.textures.push(scene.tex); owned.framebuffers.push(scene.fb);
      const depth = gl.createRenderbuffer();
      gl.bindRenderbuffer(gl.RENDERBUFFER, depth);
      let draw = scene.fb;
      if (samples > 1) {
        const color = gl.createRenderbuffer();
        gl.bindRenderbuffer(gl.RENDERBUFFER, color);
        gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, fmt.internal, rw, rh);
        gl.bindRenderbuffer(gl.RENDERBUFFER, depth);
        gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, gl.DEPTH_COMPONENT24, rw, rh);
        draw = gl.createFramebuffer();
        gl.bindFramebuffer(gl.FRAMEBUFFER, draw);
        gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, color);
        gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depth);
        owned.renderbuffers.push(color);
        owned.framebuffers.push(draw);
      } else {
        gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, rw, rh);
        gl.bindFramebuffer(gl.FRAMEBUFFER, scene.fb);
        gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depth);
      }
      owned.renderbuffers.push(depth);
      const bloom = [];
      let bw = Math.max(1, rw >> 1), bh = Math.max(1, rh >> 1);
      while (bloom.length < 6 && Math.min(bw, bh) >= 6) {
        const t = target(bw, bh);
        owned.textures.push(t.tex); owned.framebuffers.push(t.fb);
        bloom.push(t);
        bw = Math.max(1, bw >> 1); bh = Math.max(1, bh >> 1);
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      size = { cw, ch, rw, rh, samples, scene, draw, bloom, blades: q.blades };
    }

    function uploadField(slot, frame) {
      const n = frame.nutrient, p = frame.plant;
      for (let i = 0; i < CELLS; i++) { fieldData[i * 2] = n[i]; fieldData[i * 2 + 1] = p[i]; }
      gl.bindTexture(gl.TEXTURE_2D, fields[slot]);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, SIDE, SIDE, gl.RG, gl.FLOAT, fieldData);
    }

    const ALBEDO = {
      grazer: new Float32Array([0.78, 0.7, 0.56, 0.2, 0.15, 0.12, 0.17, 0.13, 0.11, 0.17, 0.13, 0.11, 0.17, 0.13, 0.11, 0.17, 0.13, 0.11, 0.7, 0.62, 0.5, 0, 0, 0]),
      hunter: new Float32Array([0.085, 0.085, 0.1, 0.07, 0.07, 0.085, 0.05, 0.05, 0.06, 0.05, 0.05, 0.06, 0.05, 0.05, 0.06, 0.05, 0.05, 0.06, 0.07, 0.07, 0.085, 0.05, 0.05, 0.05]),
    };

    function render(v) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, groundTarget.fb);
      gl.viewport(0, 0, GROUND_RES, GROUND_RES);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.disable(gl.DEPTH_TEST);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE);
      if (v.counts.splats) {
        gl.useProgram(programs.splat.prog);
        gl.bindBuffer(gl.ARRAY_BUFFER, splatBuf);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, inst.splats, 0, v.counts.splats * 8);
        gl.bindVertexArray(splats);
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, v.counts.splats);
      }

      gl.bindBuffer(gl.UNIFORM_BUFFER, ubo);
      gl.bufferSubData(gl.UNIFORM_BUFFER, 0, v.block);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, fields[v.fieldA]);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, fields[1 - v.fieldA]);
      gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, groundTarget.tex);

      gl.bindFramebuffer(gl.FRAMEBUFFER, size.draw);
      gl.viewport(0, 0, size.rw, size.rh);
      gl.clearColor(0, 0, 0, 1);
      gl.depthMask(true);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.disable(gl.BLEND);
      gl.useProgram(programs.sky.prog);
      gl.bindVertexArray(fullscreen);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      gl.enable(gl.DEPTH_TEST);
      gl.depthFunc(gl.LEQUAL);
      gl.useProgram(programs.terrain.prog);
      gl.bindVertexArray(terrain);
      gl.drawElements(gl.TRIANGLES, gridIdx.length, gl.UNSIGNED_SHORT, 0);

      gl.useProgram(programs.grass.prog);
      gl.bindVertexArray(grass);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 7, Math.min(size.blades, QUALITY[0].blades));

      const creature = programs.creature;
      gl.useProgram(creature.prog);
      if (v.counts.creatures) {
        gl.uniform3fv(creature.u("uAlbedo"), ALBEDO.grazer);
        gl.uniform3fv(creature.u("uRim"), v.grazerRim);
        gl.bindBuffer(gl.ARRAY_BUFFER, grazerBuf);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, inst.creatures, 0, v.counts.creatures * 16);
        gl.bindVertexArray(grazers);
        gl.drawArraysInstanced(gl.TRIANGLES, 0, grazerMeshData.length / 10, v.counts.creatures);
      }
      if (v.counts.hunters) {
        gl.uniform3fv(creature.u("uAlbedo"), ALBEDO.hunter);
        gl.uniform3fv(creature.u("uRim"), v.hunterRim);
        gl.bindBuffer(gl.ARRAY_BUFFER, hunterBuf);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, inst.hunters, 0, v.counts.hunters * 16);
        gl.bindVertexArray(hunters);
        gl.drawArraysInstanced(gl.TRIANGLES, 0, hunterMeshData.length / 10, v.counts.hunters);
      }

      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE);
      gl.depthMask(false);
      if (v.counts.veins) {
        gl.useProgram(programs.vein.prog);
        gl.uniform3fv(programs.vein.u("uColor"), COLOR.network);
        gl.bindBuffer(gl.ARRAY_BUFFER, veinBuf);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, inst.veins, 0, v.counts.veins * 12);
        gl.bindVertexArray(veins);
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, (VEIN_SEGMENTS + 1) * 2, v.counts.veins);
      }
      if (v.counts.ribbon) {
        gl.useProgram(programs.ribbon.prog);
        gl.bindBuffer(gl.ARRAY_BUFFER, ribbonBuf);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, inst.ribbon, 0, v.counts.ribbon * 9);
        gl.bindVertexArray(ribbons);
        if (v.counts.dashed) {
          gl.uniform1f(programs.ribbon.u("uDash"), 16);
          gl.drawArrays(gl.TRIANGLES, 0, v.counts.dashed);
        }
        if (v.counts.ribbon > v.counts.dashed) {
          gl.uniform1f(programs.ribbon.u("uDash"), 0);
          gl.drawArrays(gl.TRIANGLES, v.counts.dashed, v.counts.ribbon - v.counts.dashed);
        }
      }
      if (v.counts.sprites) {
        gl.useProgram(programs.sprite.prog);
        gl.bindBuffer(gl.ARRAY_BUFFER, spriteBuf);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, inst.sprites, 0, v.counts.sprites * 8);
        gl.bindVertexArray(sprites);
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, v.counts.sprites);
      }
      gl.depthMask(true);
      gl.disable(gl.DEPTH_TEST);
      gl.disable(gl.BLEND);

      if (size.draw !== size.scene.fb) {
        gl.bindFramebuffer(gl.READ_FRAMEBUFFER, size.draw);
        gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, size.scene.fb);
        gl.blitFramebuffer(0, 0, size.rw, size.rh, 0, 0, size.rw, size.rh, gl.COLOR_BUFFER_BIT, gl.NEAREST);
        gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null);
      }

      gl.bindVertexArray(fullscreen);
      const bloom = size.bloom;
      const pass = (prog, dst, src, sw, sh) => {
        gl.bindFramebuffer(gl.FRAMEBUFFER, dst.fb);
        gl.viewport(0, 0, dst.w, dst.h);
        gl.useProgram(prog.prog);
        gl.activeTexture(gl.TEXTURE3);
        gl.bindTexture(gl.TEXTURE_2D, src);
        gl.uniform2f(prog.u("uTexel"), 1 / sw, 1 / sh);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      };
      if (bloom.length) {
        gl.useProgram(programs.prefilter.prog);
        gl.uniform2f(programs.prefilter.u("uThreshold"), v.bloom.threshold, v.bloom.knee);
        pass(programs.prefilter, bloom[0], size.scene.tex, size.rw, size.rh);
        for (let i = 1; i < bloom.length; i++) pass(programs.down, bloom[i], bloom[i - 1].tex, bloom[i - 1].w, bloom[i - 1].h);
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.ONE, gl.ONE);
        for (let i = bloom.length - 2; i >= 0; i--) pass(programs.up, bloom[i], bloom[i + 1].tex, bloom[i + 1].w, bloom[i + 1].h);
        gl.disable(gl.BLEND);
      }

      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, size.cw, size.ch);
      const comp = programs.composite;
      gl.useProgram(comp.prog);
      gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, size.scene.tex);
      gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, bloom.length ? bloom[0].tex : size.scene.tex);
      gl.uniform1f(comp.u("uBloomStrength"), bloom.length ? v.bloom.strength : 0);
      gl.uniform1f(comp.u("uExposure"), v.exposure);
      gl.uniform1f(comp.u("uTime"), v.time);
      gl.uniform2f(comp.u("uCenter"), v.vignette[0], v.vignette[1]);
      gl.uniform2f(comp.u("uAspect"), v.vignette[2], v.vignette[3]);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.bindVertexArray(null);
    }

    return { hdr: fmt.hdr, inst, resize, render, uploadField, get size() { return size; } };
  }

  // ---------- page glue ----------
  function mount(opts) {
    const { canvas, stage } = opts;
    const params = new URLSearchParams(location.search);
    const background = params.has("background");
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

    const gl = canvas.getContext("webgl2", { antialias: false, alpha: false, depth: false, stencil: false, premultipliedAlpha: false, powerPreference: "default" });
    if (!gl) { document.documentElement.classList.add("no-webgl"); say("This browser has no WebGL2, so the habitat is not drawn. The page still explains it below."); return null; }
    let renderer;
    try { renderer = createRenderer(gl); } catch (error) {
      console.error(error);
      document.documentElement.classList.add("no-webgl");
      say("The habitat could not be drawn here: " + error.message);
      return null;
    }

    // ---------- the run ----------
    const frames = [];
    let clock = null, pending = false, failed = false, ticks = 0, lastMs = 0, delivered = -Infinity;
    const worker = new Worker(opts.worker || "cycle-worker.js");
    const ask = (kind) => { pending = true; worker.postMessage({ kind, wasm: opts.wasm || "entaxis_systems.wasm.gz", world: opts.world || "world.json", dt: 0.1, batch: 30 }); };
    worker.onmessage = ({ data }) => {
      if (data.kind === "ready") {
        say(`${data.files.length} spec files running in the Entaxis interpreter ·`);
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
        renderer.uploadField(1 - fieldA, B);
        const spare = indexA;
        indexA = indexB;
        indexB = spare;
      } else {
        renderer.uploadField(fieldA, A);
        renderer.uploadField(1 - fieldA, B);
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
    const block = new Float32Array(92);
    const inverse = block.subarray(16, 32);
    const counts = { splats: 0, creatures: 0, hunters: 0, veins: 0, sprites: 0, ribbon: 0, dashed: 0 };
    const look = { block, counts, fieldA: 0, grazerRim: new Float32Array(3), hunterRim: new Float32Array(3), exposure: 1, time: 0, bloom: { threshold: 1.1, knee: 0.6, strength: 0.42 }, vignette: [0.5, 0.5, 1, 1] };
    const I = renderer.inst;
    const sun = [0, 1, 0], moon = [0, 1, 0], right = [1, 0, 0], up = [0, 1, 0], eye = [0, 0, 0];
    const set4 = (o, a, b, c, d) => { block[o] = a; block[o + 1] = b; block[o + 2] = c; block[o + 3] = d; };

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

      counts.splats = counts.creatures = counts.hunters = counts.veins = counts.sprites = counts.ribbon = counts.dashed = 0;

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

      block.set(vp, 0);
      set4(32, eye[0], eye[1], eye[2], 0);
      set4(36, wall, k, light, dark);
      set4(40, sun[0], sun[1], sun[2], 0);
      set4(44, lerp(1.0, 1.0, high) * sunI, lerp(0.5, 0.94, high) * sunI, lerp(0.24, 0.86, high) * sunI, 0);
      set4(48, moon[0], moon[1], moon[2], 0);
      set4(52, 0.12 * night, 0.16 * night, 0.3 * night, 0);
      set4(56, lerp(0.004, 0.035 + 0.01 * summer, day), lerp(0.007, 0.1, day), lerp(0.02, 0.3 - 0.03 * summer, day), 0);
      set4(60, lerp(0.02, 0.2 + 0.04 * summer, day), lerp(0.03, 0.36, day), lerp(0.065, 0.6 - 0.05 * summer, day), 0);
      set4(64, 1.0 * dusk * 0.85, 0.4 * dusk * 0.85, 0.15 * dusk * 0.85, lerp(0.3, 0.2, day));
      set4(68, lerp(0.04, 0.34, day), lerp(0.055, 0.42, day), lerp(0.11, 0.56, day), 0);
      set4(72, lerp(0.012, 0.2, day), lerp(0.014, 0.17, day), lerp(0.024, 0.12, day), 0);
      set4(76, 0.1 + 0.09 * autumn + 0.02 * winter, 0.23 - 0.04 * autumn - 0.06 * winter, 0.05 + 0.01 * winter, warmth);
      const windA = 0.6 + Math.sin(wall * 0.05) * 0.5;
      set4(80, Math.cos(windA), Math.sin(windA), 0.32 + 0.18 * Math.sin(wall * 0.31) + 0.1 * Math.sin(wall * 0.77), phase);
      set4(84, right[0], right[1], right[2], 0);
      set4(88, up[0], up[1], up[2], 0);
      look.fieldA = fieldA;
      look.exposure = lerp(1.75, 1.0, day);
      look.time = wall;
      look.vignette[0] = box.cx * 0.5 + 0.5; look.vignette[1] = box.cy * 0.5 + 0.5;
      look.vignette[2] = cssW / Math.max(cssW, cssH) * 1.15; look.vignette[3] = cssH / Math.max(cssW, cssH) * 1.15;
      look.grazerRim[0] = 0.03 + 0.07 * night; look.grazerRim[1] = 0.04 + 0.09 * night; look.grazerRim[2] = 0.06 + 0.16 * night;
      look.hunterRim[0] = 0.02 + 0.05 * night; look.hunterRim[1] = 0.025 + 0.06 * night; look.hunterRim[2] = 0.04 + 0.12 * night;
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
        creature(I.creatures, n, x, y, z, being.heading, scale, being.walk, gait, 0, 0, 0, 0, 0, being.eat, 1, being.tone, 0);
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
          creature(I.creatures, n++, h.x, y, h.z, h.heading, h.scale * (0.6 + 0.4 * f), h.walk, 0, 0, 1, 0.25, 0.2, 6 * f, 0, f * f, h.tone, 0);
        } else {
          creature(I.creatures, n++, h.x, y, h.z, h.heading, h.scale * (1 - 0.3 * s), h.walk, 0, -h.scale * 0.9 * s * s, 0, 0, 0, 0, 0.6 * s, 1 - 0.5 * s, h.tone * (1 - 0.55 * s), 0);
          splat(h.x, h.z, h.scale * 0.95, 2, 0, 0, 0, shadowStrength * (1 - s));
        }
      }
      counts.creatures = n;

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
        creature(I.hunters, counts.hunters++, x, y, z, st.heading, scale, st.walk, gait, 0, st.color[0], st.color[1], st.color[2], st.glow * 0.45, 0, 1, 1, st.glow);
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
      for (let h = 0; h < counts.hunters; h++) {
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
      for (let h = 0; h < counts.hunters; h++) {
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
        const o = counts.veins++ * 12, s = I.veins;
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
    canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); paused = true; say("The graphics context was lost; the habitat will resume when it is restored."); });
    canvas.addEventListener("webglcontextrestored", () => {
      renderer = createRenderer(gl);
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
