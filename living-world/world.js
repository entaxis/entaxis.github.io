// Living world: the WebGL2 renderer, the walking and the page for living-world/World.
// The world runs in the Entaxis interpreter inside world-worker.js; this file only draws what
// its frames and events say. Every position, heading, kind, trait, energy, birth, death and
// tuning decision comes from a frame. The renderer adds the look: a body built from each
// genome, interpolation between ticks, walk cycles, light, the camera and the visitor's steps.
(() => {
  "use strict";

  const params = new URLSearchParams(location.search);
  const root = document.documentElement;
  const BACKGROUND = params.has("background");
  const REDUCED = matchMedia("(prefers-reduced-motion: reduce)").matches && params.get("motion") !== "1";
  if (BACKGROUND) root.classList.add("is-background");
  if (REDUCED) root.classList.add("is-reduced");
  root.classList.add("has-js");

  const TAU = Math.PI * 2;
  const UNIT = 60;
  const HALF = 60;
  const EYE = 1.7;
  const SIDE = 16;
  const UP = 64;
  const GROUND_EXT = 66;
  const GROUND_RES = 512;
  const TERRAIN_GRID = 255;
  const QUALITY = [
    { name: "high", pixels: 2.8e6, samples: 4, shadow: 2048, near: 34000, far: 26000 },
    { name: "medium", pixels: 1.9e6, samples: 4, shadow: 1536, near: 22000, far: 16000 },
    { name: "low", pixels: 1.1e6, samples: 2, shadow: 1024, near: 11000, far: 8000 },
  ];
  const MAX = { particles: 3000, sprites: 3400, splats: 420, ribbon: 6000 };
  const KINDS = ["building", "array", "colony", "machine", "animal", "android", "being"];
  const KIND_COLOR = { building: "#f2b84b", array: "#5cc3ff", colony: "#c890f2", machine: "#ff8a57", animal: "#86d672", android: "#e3e8ef", being: "#43efcf" };
  const KIND_NAME = { building: "Building", array: "Solar array", colony: "Colony", machine: "Machine", animal: "Animal", android: "Android", being: "Crystal being" };
  const GENE = ["speed", "turn", "boldness", "appetite"];
  const ORGANS = ["body", "panel", "jaw", "eye", "shell", "battery"];

  // ---------- numbers ----------
  const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
  const lerp = (a, b, k) => a + (b - a) * k;
  const smooth = (e0, e1, x) => { const t = clamp((x - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t); };
  const wrap = (a) => a - TAU * Math.floor((a + Math.PI) / TAU);
  const lerpAngle = (a, b, k) => a + wrap(b - a) * k;
  const easeOutBack = (t) => 1 + 2.70158 * Math.pow(t - 1, 3) + 1.70158 * Math.pow(t - 1, 2);
  const easeInOut = (t) => (t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t));
  let seed = 0x2f6b1d3;
  function random() {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  const hash = (n) => { const s = Math.sin(n * 12.9898 + 78.233) * 43758.5453; return s - Math.floor(s); };
  const toLin = (c) => Math.pow(c, 2.2);
  function hsl(h, s, l) {
    h = ((h % 1) + 1) % 1;
    const a = s * Math.min(l, 1 - l);
    const f = (n) => { const k = (n + h * 12) % 12; return l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)); };
    return [toLin(f(0)), toLin(f(8)), toLin(f(4))];
  }
  const mixc = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
  const mulc = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
  const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const scl = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const len = (a) => Math.hypot(a[0], a[1], a[2]);
  const norm = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const neg = (a) => [-a[0], -a[1], -a[2]];
  const perp = (a) => (Math.abs(a[1]) < 0.9 ? norm(cross(a, [0, 1, 0])) : norm(cross(a, [1, 0, 0])));
  const fmt = (v, d = 2) => (Number.isFinite(v) ? v.toFixed(d) : "–");
  // A step too small for two decimals keeps a third, so a trial never reads as +0.00.
  const signed = (v, d = 2) => (v >= 0 ? "+" : "−") + Math.abs(v).toFixed(Math.abs(v) > 0 && Math.abs(v) < 0.5 * Math.pow(10, -d) ? d + 1 : d);

  function perspective(o, fovy, aspect, near, far) {
    const f = 1 / Math.tan(fovy / 2), nf = 1 / (near - far);
    o.fill(0);
    o[0] = f / aspect; o[5] = f; o[10] = (far + near) * nf; o[11] = -1; o[14] = 2 * far * near * nf;
  }
  function ortho(o, l, r, b, t, n, f) {
    o.fill(0);
    o[0] = 2 / (r - l); o[5] = 2 / (t - b); o[10] = -2 / (f - n);
    o[12] = -(r + l) / (r - l); o[13] = -(t + b) / (t - b); o[14] = -(f + n) / (f - n); o[15] = 1;
  }
  function lookAt(o, e, t, u) {
    const z = norm(sub(e, t));
    const x = norm(cross(u, z));
    const y = cross(z, x);
    o[0] = x[0]; o[1] = y[0]; o[2] = z[0]; o[3] = 0;
    o[4] = x[1]; o[5] = y[1]; o[6] = z[1]; o[7] = 0;
    o[8] = x[2]; o[9] = y[2]; o[10] = z[2]; o[11] = 0;
    o[12] = -dot(x, e); o[13] = -dot(y, e); o[14] = -dot(z, e); o[15] = 1;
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
  const xf = (m, p) => [m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14]];

  // ---------- the ground, as the shaders shape it inside the world ----------
  const relief = (x, z) => 0.22 * Math.sin(x * 0.11 + 0.6) * Math.cos(z * 0.09 - 0.3) + 0.12 * Math.sin(x * 0.23 - z * 0.19 + 1.2) + 0.05 * Math.sin(0.6 * x + 0.5 * z);
  const groundY = (x, z) => relief(x, z);

  // The 16 x 16 energy cells, smoothed onto 64 x 64 texels (Catmull-Rom, clamped to 0..1).
  function catmull(p0, p1, p2, p3, t) {
    const t2 = t * t, t3 = t2 * t;
    return 0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3);
  }
  function upsample(src, dst) {
    const cell = (r, c) => src[clamp(r, 0, SIDE - 1) * SIDE + clamp(c, 0, SIDE - 1)];
    for (let j = 0; j < UP; j++) {
      const fz = ((j + 0.5) / UP) * SIDE - 0.5, rz = Math.floor(fz), tz = fz - rz;
      for (let i = 0; i < UP; i++) {
        const fx = ((i + 0.5) / UP) * SIDE - 0.5, cx = Math.floor(fx), tx = fx - cx;
        const row = (r) => catmull(cell(r, cx - 1), cell(r, cx), cell(r, cx + 1), cell(r, cx + 2), tx);
        dst[j * UP + i] = clamp(catmull(row(rz - 1), row(rz), row(rz + 1), row(rz + 2), tz), 0, 1.2);
      }
    }
  }

  // ---------- shaders ----------
  const header = (range, defs = "") => `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
precision highp sampler2DShadow;
#define RANGE ${range.toFixed(1)}
#define WORLD ${HALF.toFixed(1)}
#define GROUND_EXT ${GROUND_EXT.toFixed(1)}
${defs}
`;

  const FRAME = `
layout(std140) uniform Frame {
  mat4 uVP;
  mat4 uInvVP;
  mat4 uShadowVP;
  vec4 uEye;
  vec4 uSunDir;
  vec4 uSunCol;
  vec4 uMoonDir;
  vec4 uKeyDir;
  vec4 uKeyCol;
  vec4 uZenith;
  vec4 uHorizon;
  vec4 uDusk;
  vec4 uAmbSky;
  vec4 uAmbGround;
  vec4 uVeg;
  vec4 uVegTip;
  vec4 uWind;
  vec4 uRight;
  vec4 uUp;
};
#define TIME uEye.w
#define NIGHT uZenith.w
#define FOG uHorizon.w
#define FIELD_MIX uAmbSky.w
#define FROST uVegTip.w
#define DRY uVeg.w
`;

  const NOISE = `
float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}
float hash13(vec3 p3) {
  p3 = fract(p3 * 0.1031);
  p3 += dot(p3, p3.zyx + 31.32);
  return fract((p3.x + p3.y) * p3.z);
}
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash12(i), hash12(i + vec2(1.0, 0.0)), u.x), mix(hash12(i + vec2(0.0, 1.0)), hash12(i + vec2(1.0, 1.0)), u.x), u.y);
}
float fbm(vec2 p) {
  return vnoise(p) * 0.5 + vnoise(p * 2.03 + 7.1) * 0.3 + vnoise(p * 4.07 - 3.3) * 0.2;
}
float vnoise3(vec3 p) {
  vec3 i = floor(p), f = fract(p);
  vec3 u = f * f * (3.0 - 2.0 * f);
  float a = mix(mix(hash13(i), hash13(i + vec3(1.0, 0.0, 0.0)), u.x), mix(hash13(i + vec3(0.0, 1.0, 0.0)), hash13(i + vec3(1.0, 1.0, 0.0)), u.x), u.y);
  float b = mix(mix(hash13(i + vec3(0.0, 0.0, 1.0)), hash13(i + vec3(1.0, 0.0, 1.0)), u.x), mix(hash13(i + vec3(0.0, 1.0, 1.0)), hash13(i + vec3(1.0, 1.0, 1.0)), u.x), u.y);
  return mix(a, b, u.z);
}
`;

  const HEIGHT = `
float relief(vec2 p) {
  return 0.22 * sin(p.x * 0.11 + 0.6) * cos(p.y * 0.09 - 0.3) + 0.12 * sin(p.x * 0.23 - p.y * 0.19 + 1.2) + 0.05 * sin(0.6 * p.x + 0.5 * p.y);
}
float hills(vec2 p) {
  float r = max(abs(p.x), abs(p.y));
  float d = r - 64.0;
  if (d <= 0.0) return 0.0;
  float rr = length(p);
  float n = fbm(p * 0.009 + 11.0);
  float m = fbm(p * 0.0022 - 7.0);
  float near = (1.0 - exp(-d / 70.0)) * (2.5 + 15.0 * n * n * 1.6);
  float far = smoothstep(240.0, 1200.0, rr) * (50.0 + 260.0 * m * m);
  return (near + far) * smoothstep(0.0, 14.0, d);
}
float heightAt(vec2 p) { return relief(p) + hills(p); }
`;

  const FIELD = `
uniform sampler2D uField0;
uniform sampler2D uField1;
float fieldAt(vec2 xz) {
  vec2 uv = clamp(xz / (2.0 * WORLD) + 0.5, 0.0, 1.0);
  return mix(texture(uField0, uv).r, texture(uField1, uv).r, FIELD_MIX);
}
float wildAt(vec2 xz) { return 0.42 + 0.36 * fbm(xz * 0.025 + 3.0); }
float energyAt(vec2 xz) {
  vec2 w = vec2(vnoise(xz * 0.09), vnoise(xz * 0.09 + 5.2)) - 0.5;
  float inside = 1.0 - smoothstep(58.0, 68.0, max(abs(xz.x), abs(xz.y)));
  return mix(wildAt(xz), fieldAt(xz + w * 7.0), inside);
}
`;

  const GROUNDMAP = `
uniform sampler2D uGround;
vec4 groundMapAt(vec2 xz) {
  vec2 uv = xz / (2.0 * GROUND_EXT) + 0.5;
  if (uv.x < 0.0 || uv.y < 0.0 || uv.x > 1.0 || uv.y > 1.0) return vec4(0.0);
  vec4 g = texture(uGround, uv);
  return vec4(g.rgb * RANGE, min(g.a, 1.0));
}
`;

  const ATMOS = `
vec3 skyBase(vec3 d) {
  float h = d.y;
  vec3 c = mix(uHorizon.rgb, uZenith.rgb, smoothstep(-0.02, 0.55, h));
  vec2 sh = normalize(uSunDir.xz + vec2(1e-5));
  vec2 dh = normalize(d.xz + vec2(1e-5));
  float toward = max(dot(sh, dh), 0.0);
  c += uDusk.rgb * (0.18 + 0.82 * pow(toward, 3.0)) * exp(-max(h, 0.0) * 4.5);
  float sd = max(dot(d, uSunDir.xyz), 0.0);
  c += uSunCol.rgb * (pow(sd, 10.0) * 0.035 + pow(sd, 90.0) * 0.12) * uSunDir.w;
  return mix(c, uHorizon.rgb * 0.5 + uAmbGround.rgb * 0.35, smoothstep(0.0, -0.3, h));
}
vec3 fogged(vec3 col, vec3 p) {
  vec3 v = p - uEye.xyz;
  float d = length(v);
  float f = 1.0 - exp(-max(d - 6.0, 0.0) * FOG);
  f *= mix(0.6, 1.0, exp(-max(p.y, 0.0) * 0.006));
  return mix(col, skyBase(v / max(d, 1e-3)), clamp(f, 0.0, 1.0));
}
vec3 ambient(vec3 n) { return mix(uAmbGround.rgb, uAmbSky.rgb, n.y * 0.5 + 0.5); }
`;

  const SHADOW = `
uniform highp sampler2DShadow uShadow;
float shadowAt(vec3 p, vec3 n) {
  if (uKeyDir.w < 0.01) return 1.0;
  float ndl = dot(n, uKeyDir.xyz);
  vec3 q = p + n * (0.025 + 0.05 * (1.0 - abs(ndl))) + uKeyDir.xyz * 0.02;
  vec4 s = uShadowVP * vec4(q, 1.0);
  vec3 c = s.xyz / s.w * 0.5 + 0.5;
  if (c.x <= 0.001 || c.y <= 0.001 || c.x >= 0.999 || c.y >= 0.999 || c.z >= 1.0) return 1.0;
  vec2 tx = 1.4 / vec2(textureSize(uShadow, 0));
  float z = c.z - 0.00025;
  float sum = texture(uShadow, vec3(c.xy + vec2(-0.7, -0.35) * tx, z));
  sum += texture(uShadow, vec3(c.xy + vec2(0.45, -0.8) * tx, z));
  sum += texture(uShadow, vec3(c.xy + vec2(-0.35, 0.78) * tx, z));
  sum += texture(uShadow, vec3(c.xy + vec2(0.8, 0.42) * tx, z));
  return mix(1.0, sum * 0.25, uKeyDir.w);
}
`;

  const OUT = `
out vec4 o;
void outColor(vec3 c) { o = vec4(max(c, vec3(0.0)) / RANGE, 1.0); }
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
      fs: FRAME + NOISE + ATMOS + OUT + `
in vec3 vDir;
float stars(vec2 sp, float cell, float threshold, float salt) {
  vec2 g = sp / cell;
  vec2 id = floor(g);
  float h = hash12(id + salt);
  vec2 at = vec2(hash12(id + salt + 7.1), hash12(id + salt + 3.7)) * 0.6 + 0.2;
  float d = length(fract(g) - at);
  float twinkle = 0.65 + 0.35 * sin(TIME * (1.1 + 2.5 * h) + h * 97.0);
  return step(threshold, h) * smoothstep(0.18, 0.0, d) * twinkle * (0.5 + 2.0 * fract(h * 113.0));
}
void main() {
  vec3 d = normalize(vDir);
  vec3 c = skyBase(d);
  float above = smoothstep(-0.015, 0.02, d.y);
  float sd = dot(d, uSunDir.xyz);
  c += uSunCol.rgb * smoothstep(0.99965, 0.99982, sd) * 34.0 * above;
  float md = dot(d, uMoonDir.xyz);
  float disc = smoothstep(0.99950, 0.99963, md) * above;
  float mare = vnoise(d.xy * 900.0 + d.z * 400.0) * 0.6 + vnoise(d.zy * 2300.0) * 0.4;
  c += vec3(0.78, 0.84, 1.0) * disc * (1.7 - 0.8 * mare) * (0.25 + 0.75 * NIGHT);
  c += vec3(0.45, 0.55, 0.85) * pow(max(md, 0.0), 900.0) * 0.35 * NIGHT * above;
  if (NIGHT > 0.02 && d.y > 0.0) {
    float a = atan(d.z, d.x) + uWind.w * 0.0;
    vec2 sp = vec2(a + TIME * 0.004, asin(clamp(d.y, -1.0, 1.0)));
    float s = stars(sp, 0.012, 0.962, 0.0) + 0.6 * stars(sp, 0.006, 0.972, 41.0);
    float band = exp(-pow((d.x * 0.6 + d.y * 0.8 - 0.3) * 3.0, 2.0));
    s += band * 0.5 * stars(sp, 0.0035, 0.93, 71.0);
    c += vec3(0.8, 0.86, 1.0) * s * NIGHT * NIGHT * smoothstep(0.0, 0.08, d.y) * (1.0 - disc);
    c += vec3(0.05, 0.06, 0.1) * band * NIGHT * NIGHT * smoothstep(0.0, 0.2, d.y) * fbm(sp * 9.0) * 0.5;
  }
  if (d.y > 0.0) {
    float t = (1700.0 - uEye.y) / max(d.y, 0.02);
    vec2 cp = uEye.xz + d.xz * t;
    vec2 uv = cp * 0.00032 + uWind.xy * uWind.w * 0.0035;
    float den = fbm(uv) * 0.62 + fbm(uv * 3.3 + 4.0) * 0.38;
    float cov = smoothstep(0.56, 0.84, den);
    float fadeH = smoothstep(0.0, 0.12, d.y);
    float thick = smoothstep(0.58, 0.92, den);
    vec3 lightC = uSunCol.rgb * 0.075 * max(uSunDir.y + 0.12, 0.0) + uAmbSky.rgb * 1.05 + uDusk.rgb * 0.7 + vec3(0.012, 0.014, 0.022) * NIGHT;
    vec3 shadeC = uAmbSky.rgb * 0.5 + uHorizon.rgb * 0.18;
    vec3 cc = mix(lightC, shadeC, thick * 0.75);
    cc += uSunCol.rgb * pow(max(sd, 0.0), 6.0) * 0.06 * (1.0 - thick) * uSunDir.w;
    cc += vec3(0.6, 0.7, 1.0) * pow(max(md, 0.0), 40.0) * 0.08 * NIGHT * (1.0 - thick);
    c = mix(c, cc, cov * fadeH * 0.92);
  }
  outColor(c);
}`,
    },

    terrain: {
      vs: FRAME + NOISE + HEIGHT + `
layout(location = 0) in vec2 aG;
out vec3 vPos;
out vec3 vN;
vec2 warpGrid(vec2 g) {
  float r = max(abs(g.x), abs(g.y));
  float W = r <= 0.6 ? r / 0.6 * 78.0 : 78.0 * exp((r - 0.6) / 0.4 * log(3200.0 / 78.0));
  return r > 1e-6 ? g / r * W : vec2(0.0);
}
void main() {
  vec2 xz = warpGrid(aG);
  float h = heightAt(xz);
  float e = max(0.6, length(xz) * 0.012);
  vN = normalize(vec3(heightAt(xz - vec2(e, 0.0)) - heightAt(xz + vec2(e, 0.0)), 2.0 * e, heightAt(xz - vec2(0.0, e)) - heightAt(xz + vec2(0.0, e))));
  vPos = vec3(xz.x, h, xz.y);
  gl_Position = uVP * vec4(vPos, 1.0);
}`,
      fs: FRAME + NOISE + FIELD + GROUNDMAP + ATMOS + SHADOW + OUT + `
in vec3 vPos;
in vec3 vN;
void main() {
  vec2 xz = vPos.xz;
  float dist = length(xz - uEye.xz);
  float n1 = fbm(xz * 0.06);
  float n2 = vnoise(xz * 0.7);
  float n3 = vnoise(xz * 5.0) * 0.6 + vnoise(xz * 17.0) * 0.4;
  float e = energyAt(xz);
  float cover = smoothstep(0.14, 0.5, e + (n2 - 0.5) * 0.2);
  float lush = smoothstep(0.32, 0.7, e + (n2 - 0.5) * 0.15);
  vec3 dry = vec3(0.26, 0.19, 0.12) * (0.75 + 0.5 * n2);
  vec3 rich = vec3(0.085, 0.058, 0.036) * (0.8 + 0.4 * n1);
  vec3 soil = mix(dry, rich, smoothstep(0.04, 0.4, e)) * (0.8 + 0.35 * n3);
  float crack = smoothstep(0.035, 0.0, abs(vnoise(xz * 1.6) - 0.5)) * (1.0 - smoothstep(0.05, 0.2, e));
  soil *= 1.0 - 0.45 * crack;
  vec3 straw = vec3(0.22, 0.17, 0.07) * (0.8 + 0.4 * n1);
  vec3 turf = mix(straw, uVeg.rgb * (0.7 + 0.6 * n1), lush) * (0.82 + 0.35 * n3);
  turf = mix(turf, vec3(0.26, 0.2, 0.08), DRY * (1.0 - lush) * 0.5);
  vec3 albedo = mix(soil, turf, cover);
  float far = smoothstep(80.0, 220.0, length(xz));
  float slope = 1.0 - vN.y;
  float fn = fbm(xz * 0.035);
  vec3 forest = uVeg.rgb * vec3(0.42, 0.62, 0.55) * (0.4 + 0.7 * fn);
  forest = mix(forest, vec3(0.22, 0.14, 0.05), DRY * 0.45 * fn);
  vec3 rock = vec3(0.21, 0.2, 0.19) * (0.7 + 0.6 * n1);
  vec3 hill = mix(forest, rock, smoothstep(0.22, 0.5, slope + (n1 - 0.5) * 0.3));
  albedo = mix(albedo, hill, far);
  albedo = mix(albedo, vec3(0.7, 0.75, 0.82), FROST * smoothstep(0.35, 0.75, n1 * 0.7 + vN.y * 0.4 + n3 * 0.2) * 0.75);
  float detail = (1.0 - smoothstep(10.0, 45.0, dist)) * (1.0 - far);
  vec3 n = normalize(vN + vec3(vnoise(xz * 3.1) - 0.5, 0.0, vnoise(xz * 3.1 + 9.0) - 0.5) * 0.35 * detail);
  float sh = shadowAt(vPos, n);
  vec4 g = groundMapAt(xz);
  float ao = 1.0 - min(g.a, 0.82);
  float diff = max(dot(n, uKeyDir.xyz), 0.0) * sh;
  vec3 col = albedo * (uKeyCol.rgb * diff * mix(1.0, 0.75, cover) + ambient(n) * ao) + albedo * g.rgb * 2.2 + g.rgb * 0.06;
  outColor(fogged(col, vPos));
}`,
    },

    grass: {
      vs: FRAME + NOISE + HEIGHT + FIELD + GROUNDMAP + `
layout(location = 0) in vec2 aCorner;
layout(location = 1) in vec4 aBlade;
uniform vec4 uTile;
out vec3 vCol;
out vec3 vPos;
out vec3 vN;
out float vT;
out float vFlower;
void main() {
  float S = uTile.x;
  vec2 base = aBlade.xy * S;
  vec2 xz = base + S * floor((uEye.xz - base) / S + 0.5);
  float d = length(xz - uEye.xz);
  float R = S * 0.5;
  float fade = 1.0 - smoothstep(R * 0.55, R * 0.98, d);
  if (uTile.y > 0.0) fade *= smoothstep(uTile.y * 0.8, uTile.y, d);
  float e = energyAt(xz);
  float lush = smoothstep(0.2, 0.66, e + (aBlade.z - 0.5) * 0.2);
  vec4 g = groundMapAt(xz);
  float h = (0.025 + 0.26 * lush * lush + 0.07 * lush) * (0.55 + 0.9 * aBlade.w * aBlade.w) * fade * (1.0 - 0.75 * g.a);
  if (h < 0.025 || hills(xz) > 4.0) { gl_Position = vec4(0.0, 0.0, -2.0, 1.0); return; }
  float t = aCorner.y;
  float ang = aBlade.w * 37.0 + aBlade.z * 11.0;
  vec2 across = vec2(cos(ang), sin(ang));
  vec2 lean = vec2(-across.y, across.x) * (fract(aBlade.z * 7.3) - 0.5) * 0.8;
  float gust = 0.5 + 0.5 * sin(dot(xz, uWind.xy) * 0.35 - TIME * 1.7 + aBlade.z * 1.4);
  float flutter = sin(TIME * 3.1 + aBlade.w * 41.0) * 0.1;
  vec2 bend = (uWind.xy * uWind.z * (0.25 + 0.75 * gust) + lean + across * flutter) * t * t;
  float bl = length(bend);
  float width = 0.016 * uTile.z * (1.0 - t * 0.85) * (0.7 + 0.5 * lush);
  vec3 p = vec3(xz.x + across.x * aCorner.x * width + bend.x * h,
                heightAt(xz) + t * h * inversesqrt(1.0 + bl * bl),
                xz.y + across.y * aCorner.x * width + bend.y * h);
  vPos = p;
  vT = t;
  vN = normalize(vec3(-across.y, 0.0, across.x));
  float flower = step(0.965, fract(aBlade.z * 13.7 + aBlade.w * 3.1)) * smoothstep(0.55, 0.75, e) * (1.0 - FROST) * (1.0 - DRY * 0.7);
  vFlower = flower;
  float dry = clamp(0.85 * (1.0 - lush) + DRY * 0.5 * (0.5 + aBlade.z), 0.0, 0.95);
  vec3 tip = mix(uVegTip.rgb * (0.75 + 0.5 * aBlade.z), vec3(0.3, 0.23, 0.09), dry);
  tip = mix(tip, vec3(0.5, 0.54, 0.58), FROST * (0.4 + 0.6 * aBlade.z));
  vec3 root = mix(uVeg.rgb * 0.7, vec3(0.12, 0.09, 0.045), dry * 0.6);
  vCol = mix(root, tip, pow(t, 0.8)) * (0.8 + 0.4 * aBlade.w);
  gl_Position = uVP * vec4(p, 1.0);
}`,
      fs: FRAME + NOISE + GROUNDMAP + ATMOS + SHADOW + OUT + `
in vec3 vCol;
in vec3 vPos;
in vec3 vN;
in float vT;
in float vFlower;
void main() {
  vec3 v = normalize(uEye.xyz - vPos);
  vec3 n = vN;
  if (dot(n, v) < 0.0) n = -n;
  n = normalize(n + vec3(0.0, 1.1, 0.0));
  float sh = shadowAt(vPos, vec3(0.0, 1.0, 0.0));
  vec4 g = groundMapAt(vPos.xz);
  float ao = (1.0 - min(g.a, 0.75) * (1.0 - 0.5 * vT)) * mix(0.62, 1.0, vT);
  vec3 albedo = vCol;
  if (vFlower > 0.5 && vT > 0.86) albedo = mix(vec3(0.9, 0.75, 0.2), vec3(0.85, 0.35, 0.65), fract(vPos.x * 3.7 + vPos.z * 1.3)) * 0.9;
  float diff = max(dot(n, uKeyDir.xyz), 0.0) * sh;
  vec3 col = albedo * (uKeyCol.rgb * diff + ambient(n) * ao);
  float back = pow(max(dot(-v, uKeyDir.xyz), 0.0), 4.0) * vT;
  col += albedo * uKeyCol.rgb * back * 0.6 * sh;
  col += albedo * g.rgb * (1.6 + vT) + g.rgb * 0.02 * vT;
  outColor(fogged(col, vPos));
}`,
    },

    being: {
      vs: FRAME + `
layout(location = 0) in vec3 aPos;
layout(location = 1) in vec3 aNormal;
layout(location = 2) in vec4 aColor;
layout(location = 3) in vec4 aPart;
layout(location = 4) in vec4 aGlow;
uniform vec4 uI0;
uniform vec4 uI1;
uniform vec4 uI3;
uniform vec4 uI4;
uniform vec4 uI5;
out vec3 vPos;
out vec3 vN;
out vec4 vColor;
out vec4 vGlow;
out vec3 vLocal;
out vec3 vLocalN;
vec3 rotZ(vec3 v, float a) { float c = cos(a), s = sin(a); return vec3(c * v.x - s * v.y, s * v.x + c * v.y, v.z); }
vec3 rotY(vec3 v, float a) { float c = cos(a), s = sin(a); return vec3(c * v.x - s * v.z, v.y, s * v.x + c * v.z); }
vec3 rotTo(vec3 v, vec3 a, vec3 b) {
  vec3 k = cross(a, b);
  float s = length(k);
  float c = dot(a, b);
  if (s < 1e-5) return v;
  k /= s;
  return v * c + cross(k, v) * s + k * dot(k, v) * (1.0 - c);
}
void main() {
  vec3 p = aPos;
  vec3 n = aNormal;
  int type = int(aPart.x + 0.5);
  vec3 piv = aPart.yzw;
  float walk = uI1.y, gait = uI1.z, ph = aGlow.w;
  if (type == 1 || type == 2) {
    if (type == 2) {
      float bend = max(0.0, cos(walk + ph)) * 0.95 * gait;
      vec3 kp = vec3(piv.x, aGlow.z, piv.z);
      p = rotZ(p - kp, -bend) + kp;
      n = rotZ(n, -bend);
    }
    float a = sin(walk + ph) * 0.5 * gait;
    p = rotZ(p - piv, a) + piv;
    n = rotZ(n, a);
  } else if (type == 3) {
    float a = sin(walk + ph) * 0.36 * gait;
    vec3 q = p - piv;
    float reach = length(q.xz);
    q = rotY(q, a);
    n = rotY(n, a);
    q.y += max(0.0, cos(walk + ph)) * 0.22 * gait * reach;
    p = q + piv;
  } else if (type == 4) {
    float a = -uI1.w / max(piv.y, 0.05);
    p = rotZ(p - piv, a) + piv;
    n = rotZ(n, a);
  } else if (type == 5) {
    vec3 t = normalize(uI5.xyz);
    p = rotTo(p - piv, vec3(0.0, 1.0, 0.0), t) + piv;
    n = rotTo(n, vec3(0.0, 1.0, 0.0), t);
  } else if (type == 6) {
    vec3 rest = vec3(cos(aGlow.z), 0.0, sin(aGlow.z));
    vec3 t = normalize(mix(rest, uI4.xyz, uI4.w) + vec3(0.0, 1e-4, 0.0));
    float c = dot(rest, t);
    if (c < 0.45) t = normalize(rest * 0.45 + normalize(t - rest * c) * 0.893);
    p = rotTo(p - piv, rest, t) + piv;
    n = rotTo(n, rest, t);
  } else if (type == 7) {
    float a = -uI3.z * 0.6;
    p = rotZ(p - piv, a) + piv;
    n = rotZ(n, a);
  } else if (type == 8) {
    float k = max(p.y - piv.y, 0.0);
    float a = sin(TIME * 0.9 + ph) * 0.025 * k + sin(TIME * 2.3 + ph * 1.7) * 0.008 * k;
    p.x += a;
    p.z += a * 0.7;
  }
  if (type == 0 || type >= 5) p.y += abs(sin(walk)) * uI5.w * gait;
  p.x += uI3.w * 0.3;
  float sc = uI1.x;
  vec3 q = p * sc;
  float c = cos(uI0.w), s = sin(uI0.w);
  vec3 w = vec3(c * q.x - s * q.z, q.y, s * q.x + c * q.z) + uI0.xyz;
  w.y -= uI3.y;
  vN = vec3(c * n.x - s * n.z, n.y, s * n.x + c * n.z);
  vPos = w;
  vColor = aColor;
  vGlow = aGlow;
  vLocal = aPos;
  vLocalN = aNormal;
#ifdef SHADOW_PASS
  gl_Position = uShadowVP * vec4(w, 1.0);
#else
  gl_Position = uVP * vec4(w, 1.0);
#endif
}`,
      fs: FRAME + NOISE + GROUNDMAP + ATMOS + SHADOW + OUT + `
in vec3 vPos;
in vec3 vN;
in vec4 vColor;
in vec4 vGlow;
in vec3 vLocal;
in vec3 vLocalN;
uniform vec4 uI0;
uniform vec4 uI2;
uniform vec4 uI3;
uniform vec4 uGlowCol;
uniform vec4 uTint;
uniform vec4 uFlow;
float lines(vec3 lp, vec3 ln, float fy, float fx) {
  vec3 a = abs(ln);
  float hc = a.x > a.z ? lp.z : lp.x;
  float y = abs(fract(lp.y * fy + 0.5) - 0.5) / fy;
  float x = abs(fract(hc * fx + 0.5) - 0.5) / fx;
  float d = a.y > 0.7 ? x : min(y, x);
  float w = 0.008 + fwidth(d) * 0.75;
  return 1.0 - smoothstep(w * 0.5, w * 1.6, d);
}
float blinn(vec3 n, vec3 h, float p) { return (p + 8.0) / 25.13 * pow(max(dot(n, h), 0.0), p); }
void main() {
  float mat = vColor.a;
  vec3 albedo = vColor.rgb;
  float edge = 0.0;
  if (uI3.x > 0.001) {
    float nz = vnoise3(vLocal * 2.6 + uGlowCol.w * 7.0) * 0.7 + vnoise3(vLocal * 8.0) * 0.3;
    float cut = uI3.x * 1.15 - 0.08;
    if (nz < cut) discard;
    edge = 1.0 - smoothstep(cut, cut + 0.07, nz);
  }
  vec3 n = normalize(vN);
  vec3 v = normalize(uEye.xyz - vPos);
  if (dot(n, v) < -0.25) n = -n;
  vec3 L = uKeyDir.xyz;
  float sh = shadowAt(vPos, n);
  float ndl = dot(n, L);
  vec3 h = normalize(L + v);
  float nv = max(dot(n, v), 0.0);
  float fres = pow(1.0 - nv, 5.0);
  vec4 g = groundMapAt(vPos.xz);
  float lowness = 1.0 - smoothstep(0.0, 1.6, vPos.y - uI0.y);
  float ao = 1.0 - min(g.a, 0.55) * lowness;
  vec3 amb = ambient(n) * ao;
  vec3 env = skyBase(reflect(-v, n));
  vec3 key = uKeyCol.rgb * sh;
  float energy = uI2.x;
  vec3 emit = vec3(0.0);
  vec3 col;
  if (mat < 0.5) {
    float seed = fract(uGlowCol.w * 7.31);
    float pat;
    if (seed < 0.34) pat = smoothstep(0.25, 0.85, sin(vLocal.y * 9.0 + vLocal.x * 2.0 + vnoise3(vLocal * 2.5) * 4.5) * 0.5 + 0.5) * 0.75;
    else if (seed < 0.67) pat = smoothstep(0.6, 0.68, vnoise3(vLocal * 5.0 + 3.0));
    else pat = smoothstep(0.45, 0.75, vnoise3(vLocal * 2.2) * 0.6 + vnoise3(vLocal * 9.0) * 0.4);
    albedo *= mix(1.0, 0.66, pat);
    albedo = mix(albedo, albedo * 1.45 + 0.02, smoothstep(0.1, -0.7, vLocalN.y) * 0.8);
    float wrapd = max((ndl + 0.45) / 1.45, 0.0);
    col = albedo * (key * wrapd + amb);
    col += key * blinn(n, h, 28.0) * 0.05;
    col += albedo * key * pow(max(dot(-v, L), 0.0), 4.0) * 0.35;
    col += env * fres * 0.18;
    float spots = smoothstep(0.75, 0.86, vnoise3(vLocal * 5.0 + 11.0));
    emit += uGlowCol.rgb * spots * NIGHT * (0.15 + 0.85 * energy) * 0.5;
  } else if (mat < 1.5 || (mat > 10.5 && mat < 11.5)) {
    bool paint = mat > 10.5;
    float rough = paint ? 64.0 : 42.0;
    vec3 F0 = paint ? vec3(0.05) : albedo;
    vec3 F = F0 + (1.0 - F0) * fres;
    vec3 diffuse = paint ? albedo : albedo * 0.12;
    col = diffuse * (key * max(ndl, 0.0) + amb);
    col += env * F * (paint ? 0.4 : 0.75) * mix(0.35, 1.0, ao);
    col += key * blinn(n, h, rough) * F * 0.9;
    float seam = lines(vLocal, vLocalN, 1.7, 1.15);
    col *= 1.0 - seam * 0.6;
    emit += uGlowCol.rgb * seam * (0.05 + 0.75 * energy) * (0.3 + 0.55 * NIGHT);
  } else if (mat < 2.5) {
    float facet = vnoise3(vLocal * 6.0 + uGlowCol.w * 3.0);
    vec3 inner = uGlowCol.rgb * (0.12 + 1.5 * energy) * (0.35 + 0.65 * (1.0 - fres)) * (0.6 + 0.8 * facet) * (0.45 + 0.75 * NIGHT);
    col = albedo * 0.38 * (key * max(ndl, 0.0) + amb) + env * (0.06 + 0.9 * fres);
    col += key * blinn(n, h, 120.0) * 0.6;
    emit += inner;
  } else if (mat < 3.5) {
    vec2 cell = vec2(vLocal.x, vLocal.z) * 5.5;
    vec2 f = abs(fract(cell) - 0.5);
    float grid = 1.0 - smoothstep(0.42, 0.47, max(f.x, f.y));
    vec3 a = mix(vec3(0.5, 0.52, 0.55), albedo, grid);
    col = a * (key * max(ndl, 0.0) + amb) * 0.8;
    col += env * (0.06 + 0.9 * fres) * grid;
    col += key * blinn(n, h, 220.0) * 0.8;
    emit += uGlowCol.rgb * (1.0 - grid) * 0.4 * energy * NIGHT;
  } else if (mat < 4.5) {
    col = albedo * (key * max(ndl, 0.0) + amb) + key * blinn(n, h, 10.0) * 0.03;
  } else if (mat < 5.5) {
    col = albedo * (key * max(ndl, 0.0) * 0.8 + amb) + key * blinn(n, h, 160.0) * 0.6 + env * (0.04 + 0.8 * fres);
  } else if (mat < 6.5) {
    float vein = smoothstep(0.03, 0.0, abs(vLocal.z - sin(vLocal.x * 3.0) * 0.02) - 0.002) * 0.4;
    vec3 a = albedo * (1.0 - vein);
    col = a * (key * max(ndl, 0.0) + amb) + a * key * max(-ndl, 0.0) * 0.8 + key * blinn(n, h, 30.0) * 0.06 + env * fres * 0.15;
  } else if (mat < 7.5) {
    vec3 an = abs(vLocalN);
    float hc = an.x > an.z ? vLocal.z : vLocal.x;
    vec2 wc = vec2(hc / 1.15, vLocal.y / 1.05);
    vec2 f = fract(wc);
    vec2 id = floor(wc);
    float win = step(0.16, f.x) * step(f.x, 0.84) * step(0.22, f.y) * step(f.y, 0.82) * step(an.y, 0.6);
    float lit = step(0.42, hash12(id + uGlowCol.w * 31.0 + floor(vLocalN.x * 2.0 + vLocalN.z * 4.0) * 17.0));
    vec3 wall = albedo * (key * max(ndl, 0.0) + amb) + key * blinn(n, h, 30.0) * 0.06;
    vec3 glass = vec3(0.02, 0.025, 0.03) * (key * max(ndl, 0.0) + amb) + env * (0.12 + 0.85 * fres) + min(key * blinn(n, h, 300.0) * 0.4, vec3(1.2));
    col = mix(wall, glass, win);
    emit += vec3(1.0, 0.72, 0.42) * win * lit * (NIGHT * 0.9 + 0.08) * (0.4 + 1.6 * energy) * 1.6;
    emit += uGlowCol.rgb * lines(vLocal, vLocalN, 0.95, 0.0001) * (1.0 - win) * (0.1 + 0.9 * energy) * (0.25 + 0.35 * NIGHT) * step(an.y, 0.6);
  } else if (mat < 8.5) {
    float level = vGlow.z;
    float fill = step(level, uI2.y);
    float men = smoothstep(0.035, 0.0, abs(level - uI2.y));
    col = vec3(0.02) * (key * max(ndl, 0.0) + amb) + env * (0.08 + 0.85 * fres) + key * blinn(n, h, 200.0) * 0.8;
    emit += albedo * (fill * (0.35 + 1.25 * uI2.y) + men * 2.0) * (0.6 + 0.4 * sin(TIME * 2.0 + level * 9.0)) * (0.65 + 0.35 * NIGHT);
  } else if (mat < 9.5) {
    float ch = vGlow.y;
    float k = ch > 1.5 ? (1.0 + 0.7 * NIGHT) : (0.25 + 1.6 * energy) * (0.5 + 0.6 * NIGHT);
    col = albedo * amb * 0.2;
    emit += albedo * vGlow.x * k;
  } else if (mat < 10.5) {
    col = albedo * (key * max(ndl, 0.0) + amb) + key * blinn(n, h, 60.0) * 0.25 + env * fres * 0.2;
  } else if (mat < 12.5) {
    float grain = 0.85 + 0.3 * vnoise3(vLocal * 9.0);
    col = albedo * grain * (key * max(ndl, 0.0) + amb) + key * blinn(n, h, 8.0) * 0.02;
  } else {
    float flow = uFlow.x;
    float f = fract(vGlow.z * 1.6 - TIME * (0.5 + 2.4 * flow));
    float pulse = smoothstep(0.0, 0.05, f) * (1.0 - smoothstep(0.07, 0.32, f));
    col = albedo * (key * max(ndl, 0.0) + amb) + key * blinn(n, h, 48.0) * 0.2 + env * (0.04 + 0.4 * fres);
    vec3 tone = mix(uGlowCol.rgb, vec3(1.0, 0.45, 0.25), clamp(-uFlow.y, 0.0, 1.0) * 0.6);
    emit += tone * (0.04 + 0.14 * energy + pulse * (0.35 + 3.0 * flow)) * (0.55 + 0.35 * NIGHT);
  }
  // Light pooled on the ground lifts the low parts of a body, bounded so a bright pool never
  // turns a whole body white.
  col += albedo * min(g.rgb, vec3(1.0)) * 1.4 * (0.2 + 0.8 * (1.0 - smoothstep(0.0, 2.2, vPos.y - uI0.y)));
  emit += vec3(1.0, 0.92, 0.75) * uI2.z * (0.25 + 2.2 * fres);
  emit += uTint.rgb * uI2.w * (0.03 + 1.4 * fres);
  emit += vec3(0.55, 0.8, 1.0) * uTint.w * fres * 1.4;
  emit += (uGlowCol.rgb * 3.0 + vec3(1.2, 0.6, 0.25)) * edge * 2.5;
  outColor(fogged(col + emit, vPos));
}`,
    },

    beingShadow: {
      vs: null,
      fs: NOISE + `
in vec3 vLocal;
uniform vec4 uI3;
uniform vec4 uGlowCol;
out vec4 o;
void main() {
  if (uI3.x > 0.001) {
    float nz = vnoise3(vLocal * 2.6 + uGlowCol.w * 7.0) * 0.7 + vnoise3(vLocal * 8.0) * 0.3;
    if (nz < uI3.x * 1.15 - 0.08) discard;
  }
  o = vec4(1.0);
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
  vFog = exp(-max(distance(aS0.xyz, uEye.xyz) - 6.0, 0.0) * FOG);
  gl_Position = uVP * vec4(p, 1.0);
}`,
      fs: FRAME + OUT + `
in vec2 vC;
in vec4 vCol;
in float vFog;
void main() {
  float r2 = dot(vC, vC);
  if (r2 >= 1.0) discard;
  float glow = exp(-r2 * 5.0) * (1.0 - r2);
  float core = exp(-r2 * 40.0);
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
  vFog = exp(-max(distance(aPos, uEye.xyz) - 6.0, 0.0) * FOG);
  gl_Position = uVP * vec4(aPos, 1.0);
}`,
      fs: FRAME + OUT + `
in vec4 vCol;
in vec2 vUV;
in float vFog;
void main() {
  float a = 1.0 - vUV.y * vUV.y;
  a *= a;
  float f = fract(vUV.x - TIME * 0.9);
  float pulse = 0.7 + 0.6 * smoothstep(0.0, 0.1, f) * (1.0 - smoothstep(0.2, 0.45, f));
  outColor(vCol.rgb * vCol.a * a * mix(1.0, pulse, step(1e-4, vUV.x)) * vFog);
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
  gl_Position = vec4((aG0.xy + aCorner * aG0.z) / GROUND_EXT, 0.0, 1.0);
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
  if (vShape < 0.5) w = exp(-r * r * 4.5) * (1.0 - r * r);
  else if (vShape < 1.5) w = exp(-pow((r - 0.82) * 9.0, 2.0)) * (1.0 - smoothstep(0.92, 1.0, r));
  else w = 1.0 - smoothstep(0.15, 1.0, r);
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
  // A few very bright pixels (a glint, a spark) must not flood the bloom into a large white halo.
  vec3 b = c * w;
  b /= 1.0 + max(max(b.r, max(b.g, b.b)) - 3.0, 0.0) * 0.6;
  o = vec4(min(b, vec3(5.0)) / RANGE, 1.0);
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
uniform float uFade;
uniform vec2 uAspect;
uniform vec3 uGrade;
const mat3 ACES_IN = mat3(0.59719, 0.07600, 0.02840, 0.35458, 0.90834, 0.13383, 0.04823, 0.01566, 0.83777);
const mat3 ACES_OUT = mat3(1.60475, -0.10208, -0.00327, -0.53108, 1.10813, -0.07276, -0.07367, -0.00605, 1.07602);
vec3 aces(vec3 c) {
  c = ACES_IN * c;
  vec3 a = c * (c + 0.0245786) - 0.000090537;
  vec3 b = c * (0.983729 * c + 0.4329510) + 0.238081;
  return clamp(ACES_OUT * (a / b), 0.0, 1.0);
}
vec3 toSrgb(vec3 c) { return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
float noise(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main() {
  vec3 c = texture(uScene, vUv).rgb * RANGE + texture(uBloom, vUv).rgb * RANGE * uBloomStrength;
  c *= uGrade;
  float luma = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c = max(mix(vec3(luma), c, 1.12), 0.0);
  c = aces(c * uExposure);
  c = mix(c, c * c * (3.0 - 2.0 * c), 0.22);
  vec2 q = (vUv - 0.5) * uAspect;
  c *= mix(0.78, 1.0, smoothstep(1.3, 0.35, length(q)));
  c = toSrgb(c) * uFade;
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

  // ---------- bodies from genomes ----------
  // A mesh vertex: position, normal, albedo + material, animation part + pivot, glow weight,
  // glow channel, level (or knee height, or an eye's rest angle) and walk phase.
  const M = { skin: 0, metal: 1, crystal: 2, cells: 3, rubber: 4, sclera: 5, leaf: 6, facade: 7, glass: 8, glow: 9, bone: 10, paint: 11, stone: 12, conduit: 13 };
  const A = { rigid: 0, upper: 1, lower: 2, splay: 3, wheel: 4, panel: 5, eye: 6, jaw: 7, sway: 8 };
  const VSTRIDE = 18;

  function kit() {
    const verts = [], index = [];
    let count = 0;
    const st = { c: [1, 1, 1], m: 0, part: [0, 0, 0, 0], glow: [0, 0, 0, 0], level: null };
    function vert(p, n) {
      verts.push(p[0], p[1], p[2], n[0], n[1], n[2], st.c[0], st.c[1], st.c[2], st.m,
        st.part[0], st.part[1], st.part[2], st.part[3], st.glow[0], st.glow[1], st.level ? st.level(p) : st.glow[2], st.glow[3]);
      return count++;
    }
    function tri(a, b, c, n) { index.push(vert(a, n), vert(b, n), vert(c, n)); }
    function face(a, b, c, center) {
      let n = cross(sub(b, a), sub(c, a));
      const l = len(n);
      if (l < 1e-12) return;
      n = scl(n, 1 / l);
      if (center) {
        const m = [(a[0] + b[0] + c[0]) / 3 - center[0], (a[1] + b[1] + c[1]) / 3 - center[1], (a[2] + b[2] + c[2]) / 3 - center[2]];
        if (dot(n, m) < 0) n = neg(n);
      }
      tri(a, b, c, n);
    }
    function quad(a, b, c, d, n) { tri(a, b, c, n); tri(a, c, d, n); }
    // A parametric surface f(u, v) with smooth normals from central differences, turned away
    // from the given centre; or flat faces.
    function grid(f, nu, nv, center, flat = false) {
      const P = [];
      for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) P.push(f(i / nu, j / nv));
      const at = (i, j) => P[j * (nu + 1) + i];
      if (flat) {
        for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
          const a = at(i, j), b = at(i + 1, j), c = at(i + 1, j + 1), d = at(i, j + 1);
          face(a, b, c, center);
          face(a, c, d, center);
        }
        return;
      }
      const base = count, e = 1.5e-3;
      for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
        const u = i / nu, v = j / nv, p = at(i, j);
        let n = cross(sub(f(u + e, v), f(u - e, v)), sub(f(u, Math.min(v + e, 1)), f(u, Math.max(v - e, 0))));
        let l = len(n);
        if (l < 1e-10) { n = sub(p, center); l = len(n); }
        n = scl(n, 1 / (l || 1));
        if (dot(n, sub(p, center)) < 0) n = neg(n);
        vert(p, n);
      }
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
        const a = base + j * (nu + 1) + i, b = a + 1, c = a + nu + 2, d = a + nu + 1;
        index.push(a, b, c, a, c, d);
      }
    }
    return {
      st, vert, tri, face, quad, grid,
      count: () => count,
      push: (...ids) => index.push(...ids),
      mat(m, c) { st.m = m; st.c = c; },
      anim(type, pivot = [0, 0, 0], phase = 0, level = 0) { st.part = [type, pivot[0], pivot[1], pivot[2]]; st.glow[3] = phase; st.glow[2] = level; },
      rigid() { st.part = [0, 0, 0, 0]; st.glow = [0, 0, 0, 0]; st.level = null; },
      glow(w, ch = 0) { st.glow[0] = w; st.glow[1] = ch; },
      build: () => ({ data: new Float32Array(verts), index: new Uint32Array(index), vertices: count }),
    };
  }

  const frameAt = (o, X = [1, 0, 0], Y = [0, 1, 0]) => ({ o, X, Y, Z: cross(X, Y) });
  const pt = (fr, x, y, z) => [fr.o[0] + fr.X[0] * x + fr.Y[0] * y + fr.Z[0] * z, fr.o[1] + fr.X[1] * x + fr.Y[1] * y + fr.Z[1] * z, fr.o[2] + fr.X[2] * x + fr.Y[2] * y + fr.Z[2] * z];
  const along = (fr, x, y, z) => [fr.X[0] * x + fr.Y[0] * y + fr.Z[0] * z, fr.X[1] * x + fr.Y[1] * y + fr.Z[1] * z, fr.X[2] * x + fr.Y[2] * y + fr.Z[2] * z];
  const sp = (w, m) => Math.sign(w) * Math.pow(Math.abs(w), m);

  // A superquadric: an ellipsoid at e = 1, a rounded box toward e = 0.1.
  function blob(k, fr, rx, ry, rz, opt = {}) {
    const e = opt.e ?? 1, nu = opt.nu ?? 14, nv = opt.nv ?? 9, v0 = opt.v0 ?? 0, v1 = opt.v1 ?? 1, shape = opt.shape;
    const f = (u, v) => {
      const th = -Math.PI / 2 + Math.PI * (v0 + (v1 - v0) * clamp(v, 0, 1)), ph = TAU * u;
      const ct = Math.max(Math.cos(th), 0), sth = Math.sin(th);
      let x = rx * sp(ct, e) * sp(Math.cos(ph), e), y = ry * sp(sth, e), z = rz * sp(ct, e) * sp(Math.sin(ph), e);
      if (shape) [x, y, z] = shape(x, y, z, u, v);
      return pt(fr, x, y, z);
    };
    k.grid(f, nu, nv, opt.center || fr.o, !!opt.flat);
  }
  function tube(k, a, b, ra, rb, sides = 10, caps = true, flat = false) {
    const d = sub(b, a), L = len(d);
    if (L < 1e-6) return;
    const ax = scl(d, 1 / L), u = perp(ax), w = cross(ax, u);
    const ring = (c, r, i) => { const t = (TAU * i) / sides; return add(c, add(scl(u, Math.cos(t) * r), scl(w, Math.sin(t) * r))); };
    const center = scl(add(a, b), 0.5);
    if (flat) {
      for (let i = 0; i < sides; i++) {
        k.face(ring(a, ra, i), ring(a, ra, i + 1), ring(b, rb, i + 1), center);
        k.face(ring(a, ra, i), ring(b, rb, i + 1), ring(b, rb, i), center);
      }
    } else {
      const slope = (ra - rb) / L, base = k.count();
      for (let i = 0; i <= sides; i++) {
        const t = (TAU * i) / sides, rad = add(scl(u, Math.cos(t)), scl(w, Math.sin(t)));
        const n = norm(add(rad, scl(ax, slope)));
        k.vert(ring(a, ra, i), n);
        k.vert(ring(b, rb, i), n);
      }
      for (let i = 0; i < sides; i++) { const p = base + i * 2; k.push(p, p + 2, p + 3, p, p + 3, p + 1); }
    }
    if (caps) {
      if (ra > 1e-4) for (let i = 0; i < sides; i++) k.tri(a, ring(a, ra, i + 1), ring(a, ra, i), neg(ax));
      if (rb > 1e-4) for (let i = 0; i < sides; i++) k.tri(b, ring(b, rb, i), ring(b, rb, i + 1), ax);
    }
  }
  function box(k, fr, hx, hy, hz, faceStyle) {
    const c = (x, y, z) => pt(fr, x * hx, y * hy, z * hz);
    const faces = [
      [c(1, -1, -1), c(1, 1, -1), c(1, 1, 1), c(1, -1, 1), fr.X],
      [c(-1, -1, 1), c(-1, 1, 1), c(-1, 1, -1), c(-1, -1, -1), neg(fr.X)],
      [c(-1, 1, -1), c(-1, 1, 1), c(1, 1, 1), c(1, 1, -1), fr.Y],
      [c(-1, -1, 1), c(-1, -1, -1), c(1, -1, -1), c(1, -1, 1), neg(fr.Y)],
      [c(-1, -1, 1), c(1, -1, 1), c(1, 1, 1), c(-1, 1, 1), fr.Z],
      [c(1, -1, -1), c(-1, -1, -1), c(-1, 1, -1), c(1, 1, -1), neg(fr.Z)],
    ];
    const keep = [k.st.m, k.st.c];
    faces.forEach((f, i) => {
      if (faceStyle) { const s = faceStyle(i); if (s) k.mat(s[0], s[1]); else k.mat(keep[0], keep[1]); }
      k.quad(f[0], f[1], f[2], f[3], f[4]);
    });
    k.mat(keep[0], keep[1]);
  }
  function shard(k, fr, r, up, down, sides = 6, twist = 0) {
    const top = pt(fr, 0, up, 0), bot = pt(fr, 0, -down, 0);
    const ring = [];
    for (let i = 0; i <= sides; i++) { const t = (TAU * i) / sides + twist; ring.push(pt(fr, Math.cos(t) * r, 0, Math.sin(t) * r * 0.86)); }
    for (let i = 0; i < sides; i++) {
      k.face(top, ring[i], ring[i + 1], fr.o);
      if (down > 0) k.face(bot, ring[i + 1], ring[i], fr.o);
    }
  }
  function spire(k, fr, r, h, tip, sides = 6, twist = 0) {
    const ring = (y, rr) => { const out = []; for (let i = 0; i <= sides; i++) { const t = (TAU * i) / sides + twist; out.push(pt(fr, Math.cos(t) * rr, y, Math.sin(t) * rr)); } return out; };
    const a = ring(0, r), b = ring(h, r * 0.92), apex = pt(fr, 0, h + tip, 0), center = pt(fr, 0, h * 0.5, 0);
    for (let i = 0; i < sides; i++) {
      k.face(a[i], a[i + 1], b[i + 1], center);
      k.face(a[i], b[i + 1], b[i], center);
      k.face(b[i], b[i + 1], apex, center);
    }
  }
  function torus(k, fr, R, r, nu = 20, nv = 8) {
    const base = k.count();
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const u = (TAU * i) / nu, v = (TAU * j) / nv;
      const dir = add(scl(fr.X, Math.cos(u)), scl(fr.Y, Math.sin(u)));
      const p = add(fr.o, add(scl(dir, R + r * Math.cos(v)), scl(fr.Z, r * Math.sin(v))));
      k.vert(p, norm(add(scl(dir, Math.cos(v)), scl(fr.Z, Math.sin(v)))));
    }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
      const a = base + j * (nu + 1) + i, b = a + 1, c = a + nu + 2, d = a + nu + 1;
      k.push(a, b, c, a, c, d);
    }
  }

  function palette(g) {
    const h = g.hue;
    if (g.core === "organic") {
      return { main: hsl(h, 0.42, 0.42), light: hsl(h + 0.03, 0.32, 0.66), dark: hsl(h - 0.02, 0.45, 0.17), trim: hsl(h + 0.08, 0.5, 0.3),
        leaf: hsl(0.25 + (h - 0.5) * 0.12, 0.55, 0.3), glow: hsl(h + 0.42, 0.9, 0.6), eye: hsl(0.11 + h * 0.08, 1, 0.58), fluid: hsl(h + 0.38, 0.9, 0.55) };
    }
    if (g.core === "mechanic") {
      return { main: hsl(h, 0.55, 0.42), light: [0.58, 0.6, 0.64], dark: [0.055, 0.058, 0.066], trim: hsl(h, 0.15, 0.7),
        leaf: [0.03, 0.05, 0.12], glow: hsl(h + 0.5, 0.95, 0.58), eye: hsl(h + 0.5, 1, 0.6), fluid: hsl(0.33 + h * 0.15, 0.95, 0.55) };
    }
    return { main: hsl(h, 0.6, 0.6), light: hsl(h + 0.06, 0.5, 0.82), dark: hsl(h, 0.55, 0.22), trim: hsl(h + 0.1, 0.7, 0.7),
      leaf: hsl(h + 0.05, 0.6, 0.5), glow: hsl(h, 0.95, 0.62), eye: hsl(h + 0.08, 1, 0.7), fluid: hsl(h + 0.05, 1, 0.65) };
  }

  const slot = (s, fr, l, h, w, i) => ({ organ: s.organ, size: s.size, fr, l, h, w, i });
  const yawOf = (X) => Math.atan2(X[2], X[0]);
  const bez = (a, c, b, t) => add(add(scl(a, (1 - t) * (1 - t)), scl(c, 2 * t * (1 - t))), scl(b, t * t));
  const mid = (a, b) => scl(add(a, b), 0.5);

  // A tube swept along a polyline. Each vertex carries its distance along the line as its level,
  // so the pulses the shader draws travel from the first point to the last.
  function sweep(k, pts, r, sides, level0) {
    const n = pts.length;
    const T = pts.map((p, i) => norm(sub(pts[Math.min(i + 1, n - 1)], pts[Math.max(i - 1, 0)])));
    let u = perp(T[0]);
    const base = k.count();
    let s = level0;
    for (let i = 0; i < n; i++) {
      if (i > 0) { s += len(sub(pts[i], pts[i - 1])); u = norm(sub(u, scl(T[i], dot(u, T[i])))); }
      const w = cross(T[i], u);
      const rr = typeof r === "function" ? r(i / (n - 1)) : r;
      k.st.glow[2] = s;
      for (let j = 0; j <= sides; j++) {
        const a = (TAU * j) / sides;
        const nrm = add(scl(u, Math.cos(a)), scl(w, Math.sin(a)));
        k.vert(add(pts[i], scl(nrm, rr)), nrm);
      }
    }
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < sides; j++) {
      const a = base + i * (sides + 1) + j, b = a + 1, c = a + sides + 2, d = a + sides + 1;
      k.push(a, b, c, a, c, d);
    }
    k.st.glow[2] = 0;
  }

  // A conduit from one module to another, by core a vein, an insulated cable or a glass
  // filament, carrying pulses from a to b. Cables end in clamps, veins in bulbs, filaments in
  // glowing nodes: the joints of the system are visible.
  function conduit(ctx, a, b, r, bulge = [0, 0, 0], level0 = 0) {
    const { k, pal, core } = ctx;
    const c = add(mid(a, b), bulge);
    const n = 10, pts = [];
    for (let i = 0; i <= n; i++) pts.push(bez(a, c, b, i / n));
    k.glow(1, 3);
    if (core === "organic") { k.mat(M.conduit, mixc(pal.dark, pal.glow, 0.22)); sweep(k, pts, (t) => r * (1 + 0.3 * Math.sin(t * Math.PI)), 8, level0); }
    else if (core === "mechanic") { k.mat(M.conduit, [0.03, 0.032, 0.036]); sweep(k, pts, r, 8, level0); }
    else { k.mat(M.conduit, pal.light); sweep(k, pts, r * 0.7, 6, level0); }
    k.glow(0, 0);
    if (core === "mechanic") {
      k.mat(M.metal, pal.light);
      for (const [p, q] of [[a, pts[1]], [b, pts[n - 1]]]) { const d = norm(sub(q, p)); tube(k, sub(p, scl(d, r * 0.6)), add(p, scl(d, r * 2.4)), r * 1.5, r * 1.5, 8); }
    } else if (core === "crystal") {
      k.mat(M.glow, pal.glow); k.glow(0.9, 0);
      for (const p of [a, b]) blob(k, frameAt(p), r * 1.5, r * 1.5, r * 1.5, { nu: 6, nv: 4, flat: true });
      k.glow(0, 0);
    } else {
      k.mat(M.skin, pal.trim);
      for (const p of [a, b]) blob(k, frameAt(p), r * 1.7, r * 1.7, r * 1.7, { nu: 8, nv: 6 });
    }
  }

  // A structural member: a strut, a stalk or a crystal rod by core.
  function strut(ctx, a, b, r) {
    const { k, pal, core } = ctx;
    if (core === "mechanic") { k.mat(M.metal, pal.dark); tube(k, a, b, r, r, 10); }
    else if (core === "organic") { k.mat(M.skin, pal.main); tube(k, a, b, r * 1.1, r * 0.85, 10); }
    else { k.mat(M.crystal, pal.dark); tube(k, a, b, r * 0.8, r * 0.6, 6, true, true); }
  }

  // The housing of a module in the being's core material.
  function volume(ctx, s, shrink = 1, tone = "main") {
    const { k, pal, core } = ctx;
    const rx = (s.l / 2) * shrink, ry = (s.h / 2) * shrink, rz = (s.w / 2) * shrink;
    if (core === "organic") {
      k.mat(M.skin, pal[tone]);
      const ribs = ctx.big ? (x, y, z, u) => { const f = 1 + 0.04 * Math.sin(u * TAU * 9); return [x * f, y, z * f]; } : null;
      blob(k, s.fr, rx, ry, rz, { nu: ctx.big ? 22 : 16, nv: ctx.big ? 12 : 10, shape: ribs });
    } else if (core === "mechanic") {
      const facade = ctx.building && s.organ === "body" && shrink > 0.9;
      k.mat(facade ? M.facade : M.paint, ctx.building ? mixc(pal.main, [0.5, 0.52, 0.56], 0.55) : pal[tone]);
      blob(k, s.fr, rx, ry, rz, { e: ctx.building ? 0.12 : 0.28, nu: 24, nv: 14 });
    } else {
      k.mat(M.crystal, pal[tone]);
      const tall = ry >= Math.max(rx, rz);
      if (tall) shard(k, s.fr, Math.max(rx, rz), ry * 1.05, ry * 0.95, 6, s.size * 3);
      else shard(k, frameAt(s.fr.o, s.fr.Y, s.fr.X), ry * 1.2, rx * 1.05, rx * 0.95, 6, s.size * 3);
      const n = ctx.big ? 3 : 2;
      for (let i = 0; i < n; i++) {
        const a = hash(s.size * 31 + i * 7.7) * TAU;
        const o = pt(s.fr, Math.cos(a) * rx * 0.5, ry * 0.2, Math.sin(a) * rz * 0.5);
        const dir = norm([Math.cos(a) * 0.6, 1, Math.sin(a) * 0.6]);
        shard(k, frameAt(o, perp(dir), dir), Math.min(rx, rz) * 0.3, ry * 0.7, ry * 0.2, 5, i);
      }
    }
  }

  function bodyOrgan(ctx, s) {
    volume(ctx, s);
    const { k, pal, core } = ctx;
    ctx.anchors.push({ organ: "body", p: s.fr.o });
    if (core === "mechanic" && !ctx.building) {
      k.mat(M.metal, pal.light);
      box(k, frameAt(pt(s.fr, 0, s.h * 0.5 - 0.01, 0), s.fr.X, s.fr.Y), s.l * 0.22, 0.02 + s.h * 0.02, s.w * 0.28);
      k.mat(M.glow, pal.glow); k.glow(0.8, 0);
      for (const side of [-1, 1]) box(k, frameAt(pt(s.fr, 0, s.h * 0.05, side * s.w * 0.49), s.fr.X, s.fr.Y), s.l * 0.3, 0.012, 0.006);
      k.glow(0, 0);
    }
    if (core === "organic" && ctx.big) {
      k.mat(M.skin, pal.light);
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * TAU + s.size * 5;
        blob(k, frameAt(pt(s.fr, Math.cos(a) * s.l * 0.42, s.h * 0.15, Math.sin(a) * s.w * 0.42)), s.l * 0.12, s.h * 0.14, s.w * 0.12, { nu: 10, nv: 7 });
      }
    }
  }

  function panelOrgan(ctx, s) {
    const { k, pal, core } = ctx;
    const big = ctx.big;
    volume(ctx, s, ctx.layout === "stack" ? 0.6 : 0.45, "dark");
    const pivot = pt(s.fr, 0, s.h * (ctx.layout === "stack" ? 0.46 : 0.42), 0);
    const pw = s.w * (big ? 1.55 : 1.45), pl = s.l * (big ? 1.6 : 1.5), th = big ? 0.09 : 0.035;
    k.mat(core === "organic" ? M.skin : M.metal, core === "organic" ? pal.trim : pal.light);
    tube(k, s.fr.o, pivot, big ? 0.16 : 0.045, big ? 0.12 : 0.035, 8);
    ctx.anchors.push({ organ: "panel", p: add(pivot, [0, th * 2, 0]) });
    k.anim(A.panel, pivot);
    const pf = frameAt(pivot, s.fr.X, [0, 1, 0]);
    if (core === "mechanic") {
      k.mat(M.metal, pal.light);
      box(k, pf, pl / 2, th, pw / 2, (i) => (i === 2 ? [M.cells, [0.012, 0.03, 0.09]] : null));
    } else if (core === "organic") {
      k.mat(M.leaf, pal.leaf);
      blob(k, pf, pl / 2, th * 1.3, pw / 2, { nu: 16, nv: 6, shape: (x, y, z) => [x, y + 0.12 * (x * x + z * z) / Math.max(pl, pw), z] });
      k.mat(M.skin, pal.trim);
      tube(k, pt(pf, -pl * 0.5, th, 0), pt(pf, pl * 0.5, th, 0), th * 0.8, th * 0.3, 5);
    } else {
      k.mat(M.crystal, pal.leaf);
      shard(k, frameAt(pivot, s.fr.X, [0, 1, 0]), Math.max(pl, pw) * 0.55, th * 1.5, th * 1.5, 6, 0.3);
    }
    k.rigid();
  }

  function jawOrgan(ctx, s) {
    const { k, pal, core } = ctx;
    volume(ctx, { ...s, fr: frameAt(pt(s.fr, -s.l * 0.1, 0, 0), s.fr.X, s.fr.Y) }, 0.78);
    const L = s.l * 0.52 + (ctx.big ? 0.4 : 0.08) * s.size, W = s.w * 0.62, H = s.h * 0.24;
    const hinge = pt(s.fr, s.l * 0.2, -s.h * 0.02, 0);
    const hf = frameAt(hinge, s.fr.X, s.fr.Y);
    ctx.anchors.push({ organ: "jaw", p: pt(hf, L * 0.55, 0, 0) });
    const wedge = (sgn) => {
      const p = (x, y, z) => pt(hf, x, y * sgn, z);
      const b0 = p(0, 0, -W / 2), b1 = p(0, 0, W / 2), b2 = p(0, H, W / 2), b3 = p(0, H, -W / 2);
      const t0 = p(L, 0, -W * 0.18), t1 = p(L, 0, W * 0.18), t2 = p(L * 0.8, H * 0.3, W * 0.14), t3 = p(L * 0.8, H * 0.3, -W * 0.14);
      const c = p(L * 0.4, H * 0.4, 0);
      for (const [a, b, cc] of [[b0, b1, b2], [b0, b2, b3], [t0, t3, t2], [t0, t2, t1], [b1, t1, t2], [b1, t2, b2], [b0, b3, t3], [b0, t3, t0], [b3, b2, t2], [b3, t2, t3], [b0, t0, t1], [b0, t1, b1]]) k.face(a, b, cc, c);
      const teeth = 3 + Math.round(s.size * 3);
      k.mat(core === "mechanic" ? M.metal : core === "crystal" ? M.crystal : M.bone, core === "mechanic" ? [0.75, 0.76, 0.8] : core === "crystal" ? pal.light : [0.78, 0.72, 0.6]);
      for (const side of [-1, 1]) {
        for (let i = 0; i < teeth; i++) {
          const f = (i + 0.5) / teeth;
          const zz = side * lerp(W * 0.42, W * 0.16, f), xx = lerp(L * 0.08, L * 0.92, f);
          const r = W * 0.07 * (1.1 - f * 0.4);
          tube(k, p(xx, 0.004, zz), p(xx, -H * 0.55, zz), r, 0, 4, false, true);
        }
      }
    };
    const jawMat = () => k.mat(core === "organic" ? M.skin : core === "mechanic" ? M.metal : M.crystal, core === "organic" ? pal.dark : core === "mechanic" ? [0.42, 0.43, 0.46] : pal.main);
    jawMat();
    wedge(1);
    k.anim(A.jaw, hinge);
    jawMat();
    wedge(-1);
    k.rigid();
  }

  function eyeOrgan(ctx, s) {
    const { k, pal, core } = ctx;
    const r = Math.min(s.l, s.h, s.w) * (0.3 + 0.14 * s.size) * (ctx.big ? 0.9 : 1);
    volume(ctx, s, ctx.big ? 0.62 : 0.56);
    const c = pt(s.fr, Math.max(s.l * 0.5 * (ctx.big ? 0.62 : 0.56) + r * 0.15, 0), s.h * 0.06, 0);
    const rest = yawOf(s.fr.X);
    ctx.anchors.push({ organ: "eye", p: c });
    if (core === "organic") {
      k.mat(M.skin, pal.main);
      blob(k, frameAt(sub(c, scl(s.fr.X, r * 0.55)), s.fr.X, s.fr.Y), r * 0.9, r * 1.18, r * 1.18, { nu: 12, nv: 8 });
    } else if (core === "mechanic") {
      k.mat(M.metal, pal.dark);
      tube(k, sub(c, scl(s.fr.X, r * 1.3)), sub(c, scl(s.fr.X, r * 0.15)), r * 1.22, r * 1.18, 14);
      k.mat(M.metal, pal.light);
      torus(k, frameAt(sub(c, scl(s.fr.X, r * 0.2)), s.fr.Z, s.fr.Y), r * 1.12, r * 0.1, 18, 5);
    } else {
      k.mat(M.crystal, pal.dark);
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * TAU + 0.4;
        const o = add(sub(c, scl(s.fr.X, r * 0.5)), add(scl(s.fr.Y, Math.cos(a) * r * 1.05), scl(s.fr.Z, Math.sin(a) * r * 1.05)));
        shard(k, frameAt(o, s.fr.Y, s.fr.X), r * 0.25, r * 0.55, r * 0.2, 4, 0);
      }
    }
    k.anim(A.eye, c, 0, rest);
    const ef = frameAt(c, s.fr.X, s.fr.Y);
    k.mat(M.sclera, core === "organic" ? [0.82, 0.78, 0.66] : core === "mechanic" ? [0.03, 0.035, 0.04] : pal.light);
    blob(k, ef, r, r, r, { nu: 14, nv: 9 });
    k.mat(M.glow, pal.eye);
    k.glow(1, 2);
    blob(k, frameAt(pt(ef, r * 0.88, 0, 0), [0, 1, 0], neg(s.fr.X)), r * 0.58, r * 0.16, r * 0.58, { nu: 14, nv: 5 });
    k.glow(0, 0);
    k.mat(M.rubber, [0.005, 0.005, 0.006]);
    blob(k, frameAt(pt(ef, r * 1.0, 0, 0), [0, 1, 0], neg(s.fr.X)), r * 0.26, r * 0.1, r * 0.26, { nu: 10, nv: 4 });
    k.rigid();
  }

  function shellOrgan(ctx, s) {
    const { k, pal, core } = ctx;
    volume(ctx, s, 0.8, core === "organic" ? "main" : "dark");
    ctx.anchors.push({ organ: "shell", p: s.fr.o });
    const plates = 3 + Math.round(s.size * 2);
    if (core === "crystal") {
      k.mat(M.crystal, pal.trim);
      const n = 5 + Math.round(s.size * 5);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + 0.3, b = 0.25 + 0.6 * hash(i * 3.1 + s.size);
        const dir = norm(add(scl(s.fr.Y, Math.cos(b * 1.4)), add(scl(s.fr.X, Math.sin(b * 1.4) * Math.cos(a)), scl(s.fr.Z, Math.sin(b * 1.4) * Math.sin(a)))));
        const o = add(s.fr.o, [dir[0] * s.l * 0.34, dir[1] * s.h * 0.34, dir[2] * s.w * 0.34]);
        shard(k, frameAt(o, perp(dir), dir), Math.min(s.l, s.w) * 0.09, Math.min(s.l, s.h, s.w) * (0.35 + 0.3 * s.size), 0.02, 4, a);
      }
      return;
    }
    for (let i = 0; i < plates; i++) {
      const f = (i + 0.5) / plates;
      const x = lerp(-s.l * 0.4, s.l * 0.4, f);
      const fr = frameAt(pt(s.fr, x, s.h * 0.02, 0), s.fr.X, s.fr.Y);
      if (core === "organic") {
        k.mat(M.skin, mixc(pal.dark, pal.trim, (i % 2) * 0.35));
        blob(k, fr, (s.l / plates) * 0.72, s.h * 0.56, s.w * 0.58, { v0: 0.42, v1: 1, nu: 14, nv: 5 });
      } else {
        k.mat(M.metal, i % 2 ? pal.trim : mixc(pal.main, pal.dark, 0.35));
        const hx = (s.l / plates) * 0.46, sw = s.w * 0.55, sh = s.h * 0.5;
        box(k, frameAt(pt(fr, 0, sh, 0), s.fr.X, s.fr.Y), hx, 0.025 + s.size * 0.015, sw * 0.55);
        for (const side of [-1, 1]) {
          const up = norm(add(scl(s.fr.Y, 0.6), scl(s.fr.Z, side * 0.8)));
          box(k, frameAt(pt(fr, 0, sh * 0.62, side * sw * 0.78), s.fr.X, up), hx, 0.025 + s.size * 0.015, sw * 0.38);
        }
      }
    }
  }

  function batteryOrgan(ctx, s) {
    const { k, pal, core } = ctx;
    const r = Math.min(s.l, s.w) * (ctx.big ? 0.36 : 0.33), H = s.h * 0.92;
    const b0 = pt(s.fr, 0, -H / 2, 0), b1 = pt(s.fr, 0, H / 2, 0);
    const Y = s.fr.Y;
    ctx.anchors.push({ organ: "battery", p: s.fr.o });
    const levelOf = (y0, y1) => (p) => clamp((dot(sub(p, b0), Y) - y0) / (y1 - y0), 0, 1);
    if (core === "mechanic") {
      k.mat(M.metal, pal.dark);
      tube(k, b0, add(b0, scl(Y, H * 0.12)), r * 1.06, r * 1.06, 16);
      k.mat(M.glass, pal.fluid);
      k.st.level = levelOf(H * 0.12, H * 0.88);
      tube(k, add(b0, scl(Y, H * 0.12)), add(b0, scl(Y, H * 0.88)), r, r, 16, false);
      k.st.level = null;
      k.mat(M.metal, pal.dark);
      tube(k, add(b0, scl(Y, H * 0.88)), b1, r * 1.06, r * 0.95, 16);
      k.mat(M.metal, pal.light);
      for (let i = 0; i < 3; i++) torus(k, frameAt(add(b0, scl(Y, H * (0.3 + i * 0.2))), s.fr.X, s.fr.Z), r * 1.02, r * 0.035, 18, 4);
      for (const side of [-1, 1]) {
        k.mat(side > 0 ? M.glow : M.metal, side > 0 ? [1, 0.25, 0.1] : pal.light);
        k.glow(side > 0 ? 0.5 : 0, 0);
        tube(k, add(b1, scl(s.fr.Z, side * r * 0.45)), add(add(b1, scl(s.fr.Z, side * r * 0.45)), scl(Y, r * 0.28)), r * 0.13, r * 0.13, 8);
        k.glow(0, 0);
      }
    } else if (core === "organic") {
      k.mat(M.glass, pal.fluid);
      k.st.level = levelOf(0, H);
      blob(k, s.fr, r * 1.15, H / 2, r * 1.15, { nu: 16, nv: 10 });
      k.st.level = null;
      k.mat(M.skin, pal.trim);
      torus(k, frameAt(s.fr.o, s.fr.X, s.fr.Z), r * 1.12, r * 0.06, 18, 5);
      tube(k, add(b1, scl(Y, -r * 0.1)), add(b1, scl(Y, r * 0.25)), r * 0.35, r * 0.2, 8);
    } else {
      k.mat(M.glass, pal.fluid);
      k.st.level = levelOf(0, H);
      spire(k, frameAt(b0, s.fr.X, Y), r, H * 0.82, H * 0.18, 6, 0.3);
      k.st.level = null;
    }
  }

  function organ(ctx, s) {
    switch (s.organ) {
      case "panel": return panelOrgan(ctx, s);
      case "jaw": return jawOrgan(ctx, s);
      case "eye": return eyeOrgan(ctx, s);
      case "shell": return shellOrgan(ctx, s);
      case "battery": return batteryOrgan(ctx, s);
      default: return bodyOrgan(ctx, s);
    }
  }

  // Organs in a chain go front to back, jaws first: a jaw sits at the front.
  const jawsFirst = (segs) => segs.filter((s) => s.organ === "jaw").concat(segs.filter((s) => s.organ !== "jaw"));
  // Where the energy gathers: the first battery, else the biggest body, else the biggest organ.
  function hubOf(slots) {
    const b = slots.findIndex((s) => s.organ === "battery");
    if (b >= 0) return b;
    let best = 0, score = -1;
    slots.forEach((s, i) => { const v = s.size * (s.organ === "body" ? 2 : 1); if (v > score) { score = v; best = i; } });
    return best;
  }
  // Modules in a line joined at their facing ends; pulses run toward the hub.
  function chainConduits(ctx, slots, along, r) {
    const hub = hubOf(slots);
    const vertical = Math.abs(along[1]) > 0.5;
    const side = vertical ? [0, 0, 1] : norm(cross(along, [0, 1, 0]));
    const lift = vertical ? [1, 0, 0] : [0, 1, 0];
    const routes = ctx.core === "mechanic" ? [[-0.2, 0.06, 1], [0.2, -0.06, 0.75]] : ctx.core === "organic" ? [[0, 0.05, 1.3], [0.2, -0.12, 0.65]] : [[-0.16, 0, 0.8], [0.16, 0.06, 0.8]];
    for (let i = 0; i < slots.length - 1; i++) {
      const A = slots[i], B = slots[i + 1];
      const ea = (vertical ? A.h : A.l) * 0.36, eb = (vertical ? B.h : B.l) * 0.36;
      const width = Math.min(A.w, B.w, A.h, B.h);
      routes.forEach(([dz, dy, rk], j) => {
        const off = add(scl(side, dz * width), scl(lift, dy * width));
        const a = add(add(A.fr.o, scl(along, ea)), off), b = add(sub(B.fr.o, scl(along, eb)), off);
        const bulge = scl(lift, 0.12 * width * (j ? -1 : 1));
        if (i < hub) conduit(ctx, a, b, r * rk, bulge, i * 0.37 + j * 0.21);
        else conduit(ctx, b, a, r * rk, bulge, i * 0.37 + j * 0.21);
      });
    }
    return hub;
  }

  function rootPlan(ctx, segs) {
    const { k, pal, core, g } = ctx;
    const slots = [];
    const foot = (x, z, r, top) => {
      if (core === "mechanic") {
        k.mat(M.stone, [0.32, 0.31, 0.3]);
        box(k, frameAt([x, top / 2 - 0.5, z]), r, top / 2 + 0.5, r);
      } else if (core === "organic") {
        k.mat(M.skin, pal.dark);
        tube(k, [x, -0.8, z], [x, top, z], r * 0.9, r * 0.55, 12);
        for (let i = 0; i < 5; i++) {
          const a = (i / 5) * TAU + x;
          tube(k, [x + Math.cos(a) * r * 0.4, top * 0.5, z + Math.sin(a) * r * 0.4], [x + Math.cos(a) * r * 1.9, -0.35, z + Math.sin(a) * r * 1.9], r * 0.22, r * 0.05, 6);
        }
      } else {
        k.mat(M.crystal, pal.dark);
        for (let i = 0; i < 5; i++) {
          const a = (i / 5) * TAU + 0.5, d = norm([Math.cos(a) * 0.5, 1, Math.sin(a) * 0.5]);
          shard(k, frameAt([x + Math.cos(a) * r * 0.6, -0.2, z + Math.sin(a) * r * 0.6], perp(d), d), r * 0.35, top + 0.5 + r * 0.4, 0.4, 5, a);
        }
      }
    };
    const pipeR = 0.11;
    if (g.layout === "stack") {
      const gap = 0.6;
      let y = 0.35;
      const w0 = 2.2 + 2.8 * segs[0].size;
      foot(0, 0, w0 * 0.58, 0.35);
      segs.forEach((s, i) => {
        const h = 1.5 + 3.0 * s.size, w = 2.2 + 2.8 * s.size;
        slots.push(slot(s, frameAt([0, y + h / 2, 0]), w * 0.92, h, w, i));
        y += h + gap;
      });
      const top = y - gap;
      const maxW = Math.max(...slots.map((s) => s.w));
      strut(ctx, [0, 0.2, 0], [0, top + 0.2, 0], core === "organic" ? 0.42 : 0.3);
      const hub = hubOf(slots);
      // Conduits across each gap between storeys, around the core.
      for (let i = 0; i < slots.length - 1; i++) {
        const A = slots[i], B = slots[i + 1];
        const up = i < hub ? false : true;
        for (let j = 0; j < 3; j++) {
          const a = (j / 3) * TAU + 0.5 + i * 0.4;
          const rr = Math.min(A.w, B.w) * 0.3;
          const p = [Math.cos(a) * rr, A.fr.o[1] + A.h * 0.45, Math.sin(a) * rr], q = [Math.cos(a) * rr, B.fr.o[1] - B.h * 0.45, Math.sin(a) * rr];
          const bulge = [Math.cos(a) * 0.25, 0, Math.sin(a) * 0.25];
          if (up) conduit(ctx, q, p, pipeR, bulge, j * 0.3); else conduit(ctx, p, q, pipeR, bulge, j * 0.3);
        }
      }
      // Risers outside the facade, with a branch into every storey: the building's own grid.
      if (core !== "crystal") {
        const hubY = slots[hub].fr.o[1];
        for (const a of [0.75, 0.75 + Math.PI]) {
          const R = maxW / 2 + 0.45;
          const X = Math.cos(a) * R, Z = Math.sin(a) * R;
          if (hubY > 1) conduit(ctx, [X, 0.2, Z], [X, hubY, Z], pipeR * 1.4, [0, 0, 0], 0);
          if (top > hubY + 0.5) conduit(ctx, [X, top, Z], [X, hubY, Z], pipeR * 1.4, [0, 0, 0], 0.5);
          for (const s of slots) {
            const r = (s.w / 2) * 0.86;
            const p = [X, s.fr.o[1], Z], q = [Math.cos(a) * r, s.fr.o[1], Math.sin(a) * r];
            if (s.i === hub) conduit(ctx, p, q, pipeR, [0, 0.2, 0], 0);
            else conduit(ctx, q, p, pipeR, [0, 0.2, 0], 0);
          }
        }
      }
      if (core === "mechanic") {
        k.mat(M.metal, pal.light);
        tube(k, [0, top - 0.1, 0], [0, top + 2.2, 0], 0.06, 0.03, 6);
        k.mat(M.glow, [1, 0.2, 0.12]); k.glow(1, 0);
        blob(k, frameAt([0, top + 2.25, 0]), 0.1, 0.1, 0.1, { nu: 8, nv: 6 });
        k.glow(0, 0);
      } else if (core === "organic") {
        k.anim(A.sway, [0, top - 0.3, 0], 1.3);
        k.mat(M.skin, pal.light);
        tube(k, [0, top - 0.3, 0], [0, top + 1.1, 0], 0.22, 0.08, 8);
        k.mat(M.glow, pal.glow); k.glow(0.7, 0);
        blob(k, frameAt([0, top + 1.2, 0]), 0.28, 0.32, 0.28, { nu: 10, nv: 7 });
        k.rigid();
      } else {
        k.mat(M.crystal, pal.light);
        shard(k, frameAt([0, top - 0.2, 0]), 0.6, 2.6, 0.3, 6, 0.4);
      }
      ctx.hub = slots[hub].fr.o;
    } else if (g.layout === "ring") {
      const n = segs.length, maxS = Math.max(...segs.map((s) => s.size));
      const R = 1.8 + 0.6 * n + 1.0 * maxS;
      const mast = 1.4 + 0.7 * n;
      foot(0, 0, 0.9, 0.25);
      if (core === "mechanic") { k.mat(M.metal, pal.light); tube(k, [0, 0, 0], [0, mast, 0], 0.24, 0.16, 10); k.mat(M.paint, pal.main); blob(k, frameAt([0, mast, 0]), 0.5, 0.35, 0.5, { e: 0.4, nu: 16, nv: 8 }); }
      else if (core === "organic") { k.mat(M.skin, pal.main); tube(k, [0, 0, 0], [0, mast, 0], 0.45, 0.22, 12); blob(k, frameAt([0, mast, 0]), 0.55, 0.42, 0.55, { nu: 14, nv: 8 }); }
      else { k.mat(M.crystal, pal.main); spire(k, frameAt([0, 0, 0]), 0.45, mast, 0.9, 6, 0.2); }
      const centre = [0, mast, 0];
      segs.forEach((s, i) => {
        const a = (TAU * i) / n;
        const X = [Math.cos(a), 0, Math.sin(a)];
        const l = 1.1 + 1.6 * s.size, h = 0.9 + 1.4 * s.size, ph = 0.6 + 0.7 * s.size;
        const o = [X[0] * R, ph + h / 2, X[2] * R];
        foot(o[0], o[2], 0.24 + 0.1 * s.size, ph);
        strut(ctx, [o[0], ph - 0.05, o[2]], o, 0.12 + 0.05 * s.size);
        slots.push(slot(s, frameAt(o, X), l, h, l, i));
      });
      // Spokes carry what each module gathers in to the mast; a bus runs round the ring.
      for (const s of slots) {
        const inner = sub(s.fr.o, scl(s.fr.X, s.l * 0.38));
        conduit(ctx, inner, add(centre, scl(s.fr.X, 0.4)), pipeR * 1.2, [0, 0.6, 0], s.i * 0.4);
      }
      if (slots.length > 2) {
        for (let i = 0; i < slots.length; i++) {
          const A = slots[i], B = slots[(i + 1) % slots.length];
          const a = add(A.fr.o, scl(A.fr.Z, A.w * 0.4)), b = sub(B.fr.o, scl(B.fr.Z, B.w * 0.4));
          const m = mid(a, b), out = norm([m[0], 0, m[2]]);
          conduit(ctx, a, b, pipeR * 0.8, add(scl(out, 0.6), [0, -0.2, 0]), i * 0.5);
        }
      }
      ctx.hub = centre;
    } else {
      const order = jawsFirst(segs);
      const lens = order.map((s) => 1.0 + 1.9 * s.size);
      const gap = 0.7;
      const total = lens.reduce((a, b) => a + b, 0) + gap * (order.length - 1);
      let x = total / 2;
      order.forEach((s, i) => {
        const l = lens[i], w = 0.9 + 1.5 * s.size, h = 0.9 + 1.7 * s.size, st = 0.3 + 0.7 * s.size;
        foot(x - l / 2, 0, 0.18 + 0.12 * s.size, st);
        strut(ctx, [x - l / 2, st - 0.05, 0], [x - l / 2, st + h / 2, 0], 0.12 + 0.05 * s.size);
        slots.push(slot(s, frameAt([x - l / 2, st + h / 2, 0]), l, h, w, i));
        x -= l + gap;
      });
      strut(ctx, [total / 2, 0.08, 0], [-total / 2, 0.08, 0], 0.16);
      const hub = chainConduits(ctx, slots, [-1, 0, 0], pipeR);
      ctx.hub = slots[hub].fr.o;
    }
    if (core === "organic" && g.layout !== "stack") k.anim(A.sway, [0, 0, 0], 0.7);
    for (const s of slots) { if (core === "organic" && g.layout !== "stack") k.anim(A.sway, [s.fr.o[0], 0, s.fr.o[2]], s.fr.o[0] * 1.7); organ(ctx, s); }
    k.rigid();
    return { bob: 0, stride: 1 };
  }

  function wheelPlan(ctx, segs) {
    const { k, pal, core, g } = ctx;
    const rw = 0.25 + 0.35 * ctx.reach;
    const tw = rw * 0.5;
    const deck = rw * 1.15 + 0.1, ct = 0.16 + 0.1 * rw;
    const slots = [];
    const n = clamp(ctx.limbs, 1, 8);
    const pipeR = 0.035;
    let CL, CW, round = false;
    if (g.layout === "chain") {
      const order = jawsFirst(segs);
      const lens = order.map((s) => 0.45 + 0.7 * s.size);
      const gap = 0.2;
      const total = lens.reduce((a, b) => a + b, 0) + gap * (order.length - 1);
      CL = Math.max(total + 0.2, 1.1); CW = Math.max(0.9, Math.max(...order.map((s) => 0.5 + 0.55 * s.size)) + 0.2);
      let x = total / 2;
      order.forEach((s, i) => {
        const l = lens[i], w = 0.5 + 0.55 * s.size, h = 0.32 + 0.55 * s.size;
        slots.push(slot(s, frameAt([x - l / 2, deck + ct / 2 + h / 2 + 0.02, 0]), l, h, w, i));
        x -= l + gap;
      });
      ctx.hub = slots[chainConduits(ctx, slots, [-1, 0, 0], pipeR)].fr.o;
    } else if (g.layout === "stack") {
      const maxS = Math.max(...segs.map((s) => s.size));
      CL = 1.1 + 0.5 * maxS; CW = 0.95 + 0.4 * maxS;
      let y = deck + ct / 2 + 0.02;
      segs.forEach((s, i) => {
        const h = 0.3 + 0.5 * s.size, w = 0.45 + 0.5 * s.size;
        slots.push(slot(s, frameAt([0, y + h / 2, 0]), w * 0.9, h, w, i));
        y += h + 0.14;
      });
      strut(ctx, [0, deck, 0], [0, y - 0.14, 0], 0.05);
      ctx.hub = slots[chainConduits(ctx, slots, [0, 1, 0], pipeR)].fr.o;
    } else {
      round = true;
      const nn = segs.length, maxS = Math.max(...segs.map((s) => s.size));
      const Rc = 0.7 + 0.12 * nn + 0.28 * maxS;
      CL = CW = Rc * 2;
      const hubP = [0, deck + ct / 2 + 0.18, 0];
      if (core === "mechanic") { k.mat(M.metal, pal.light); blob(k, frameAt(hubP), 0.2, 0.16, 0.2, { e: 0.6, nu: 14, nv: 8 }); }
      else if (core === "organic") { k.mat(M.skin, pal.trim); blob(k, frameAt(hubP), 0.22, 0.18, 0.22, { nu: 14, nv: 8 }); }
      else { k.mat(M.glow, pal.glow); k.glow(1, 0); blob(k, frameAt(hubP), 0.16, 0.2, 0.16, { nu: 6, nv: 4, flat: true }); k.glow(0, 0); }
      segs.forEach((s, i) => {
        const a = (TAU * i) / nn;
        const X = [Math.cos(a), 0, Math.sin(a)];
        const l = 0.3 + 0.45 * s.size, h = 0.3 + 0.5 * s.size;
        slots.push(slot(s, frameAt([X[0] * Rc * 0.64, deck + ct / 2 + h / 2 + 0.02, X[2] * Rc * 0.64], X), l, h, l, i));
      });
      for (const s of slots) conduit(ctx, sub(s.fr.o, scl(s.fr.X, s.l * 0.36)), add(hubP, scl(s.fr.X, 0.16)), pipeR * 1.2, [0, 0.12, 0], s.i * 0.4);
      ctx.hub = hubP;
    }
    // The chassis.
    const cf = frameAt([0, deck, 0]);
    if (core === "mechanic") {
      k.mat(M.paint, pal.main);
      if (round) blob(k, cf, CL / 2, ct / 2, CW / 2, { e: 0.6, nu: 24, nv: 8 });
      else blob(k, cf, CL / 2, ct / 2, CW / 2, { e: 0.25, nu: 22, nv: 10 });
      k.mat(M.metal, pal.dark);
      box(k, frameAt([0, deck - ct * 0.55, 0]), CL * 0.42, ct * 0.18, CW * 0.36);
      k.mat(M.glow, pal.glow); k.glow(1, 0);
      box(k, frameAt([CL / 2 - 0.02, deck, 0]), 0.012, ct * 0.12, CW * 0.32);
      k.mat(M.glow, [1, 0.12, 0.08]); k.glow(0.6, 0);
      box(k, frameAt([-CL / 2 + 0.02, deck, 0]), 0.012, ct * 0.1, CW * 0.36);
      k.glow(0, 0);
    } else if (core === "organic") {
      k.mat(M.skin, pal.main);
      blob(k, cf, CL / 2, ct * 0.9, CW / 2, { nu: 20, nv: 10 });
    } else {
      k.mat(M.crystal, pal.dark);
      blob(k, cf, CL / 2, ct / 2, CW / 2, { nu: 7, nv: 4, flat: true });
    }
    // The wheels.
    const pairs = Math.floor(n / 2), odd = n % 2;
    const wheelsAt = [];
    for (let p = 0; p < pairs; p++) {
      const x = pairs === 1 ? 0 : lerp(CL / 2 - rw * 0.9, -CL / 2 + rw * 0.9, p / (pairs - 1));
      for (const side of [-1, 1]) wheelsAt.push([x, rw, side * (CW / 2 + tw / 2 + 0.04)]);
    }
    if (odd) wheelsAt.push([CL / 2 + rw * 0.45, rw, 0]);
    for (const c of wheelsAt) {
      k.mat(M.metal, pal.dark);
      tube(k, [c[0], deck, c[2] * 0.6], [c[0], c[1], c[2]], 0.035 + rw * 0.06, 0.035 + rw * 0.06, 6);
      k.anim(A.wheel, c);
      const wf = frameAt(c, [1, 0, 0], [0, 1, 0]);
      if (core === "mechanic") {
        k.mat(M.rubber, [0.025, 0.025, 0.028]);
        torus(k, wf, rw * 0.72, rw * 0.28, 22, 8);
        k.mat(M.metal, pal.light);
        tube(k, add(c, [0, 0, -tw * 0.35]), add(c, [0, 0, tw * 0.35]), rw * 0.5, rw * 0.5, 14);
        for (let i = 0; i < 5; i++) {
          const a = (i / 5) * TAU;
          box(k, frameAt(add(c, [Math.cos(a) * rw * 0.25, Math.sin(a) * rw * 0.25, 0]), [Math.cos(a), Math.sin(a), 0], [-Math.sin(a), Math.cos(a), 0]), rw * 0.24, rw * 0.05, tw * 0.42);
        }
        k.mat(M.glow, pal.glow); k.glow(1, 0);
        torus(k, frameAt(add(c, [0, 0, (c[2] >= 0 ? 1 : -1) * tw * 0.37]), [1, 0, 0], [0, 1, 0]), rw * 0.52, rw * 0.035, 22, 4);
        k.glow(0, 0);
      } else if (core === "organic") {
        k.mat(M.skin, pal.dark);
        blob(k, wf, rw, rw, tw * 0.65, { nu: 18, nv: 9 });
        k.mat(M.skin, pal.trim);
        for (let i = 0; i < 7; i++) {
          const a = (i / 7) * TAU;
          blob(k, frameAt(add(c, [Math.cos(a) * rw * 0.92, Math.sin(a) * rw * 0.92, 0])), rw * 0.14, rw * 0.14, tw * 0.5, { nu: 8, nv: 5 });
        }
      } else {
        k.mat(M.crystal, pal.main);
        tube(k, add(c, [0, 0, -tw * 0.5]), add(c, [0, 0, tw * 0.5]), rw, rw, 8, true, true);
        k.mat(M.glow, pal.glow); k.glow(1, 0);
        tube(k, add(c, [0, 0, -tw * 0.62]), add(c, [0, 0, tw * 0.62]), rw * 0.22, rw * 0.22, 6);
        k.glow(0, 0);
      }
      k.rigid();
    }
    // Each module stands on the deck on a short socket.
    for (const s of slots) if (Math.abs(s.fr.o[1] - s.h / 2 - deck - ct / 2) < 0.1) strut(ctx, [s.fr.o[0], deck, s.fr.o[2]], [s.fr.o[0], s.fr.o[1] - s.h * 0.3, s.fr.o[2]], Math.min(s.l, s.w) * 0.22);
    for (const s of slots) organ(ctx, s);
    return { bob: 0.01, stride: rw * TAU };
  }

  function legPlan(ctx, segs) {
    const { k, pal, core, g } = ctx;
    const L = 0.5 + 0.75 * ctx.reach;
    const n = clamp(ctx.limbs, 1, 8);
    const splay = n >= 5 || g.layout === "ring";
    const hipY = splay ? L * 0.6 : L * 0.93;
    const slots = [], legs = [];
    const pipeR = 0.03;
    if (g.layout === "chain") {
      const order = jawsFirst(segs);
      const lens = order.map((s) => 0.4 + 0.7 * s.size);
      const gap = 0.18;
      const total = lens.reduce((a, b) => a + b, 0) + gap * (order.length - 1);
      let x = total / 2;
      order.forEach((s, i) => {
        const l = lens[i], h = 0.34 + 0.46 * s.size, w = 0.34 + 0.42 * s.size;
        slots.push(slot(s, frameAt([x - l / 2, hipY + h * 0.3, 0]), l, h, w, i));
        x -= l + gap;
      });
      // A spine under the modules carries the legs; conduits join the modules above it.
      if (slots.length > 1) strut(ctx, [slots[0].fr.o[0], hipY, 0], [slots[slots.length - 1].fr.o[0], hipY, 0], core === "organic" ? 0.07 : 0.045);
      ctx.hub = slots[chainConduits(ctx, slots, [-1, 0, 0], pipeR)].fr.o;
      const pairs = Math.floor(n / 2), odd = n % 2;
      const inset = Math.min(0.25, total * 0.2);
      const widthAt = (px) => { let best = slots[0], d = Infinity; for (const s of slots) { const dd = Math.abs(s.fr.o[0] - px); if (dd < d) { d = dd; best = s; } } return best.w; };
      for (let p = 0; p < pairs; p++) {
        const lx = pairs === 1 ? 0 : lerp(total / 2 - inset, -total / 2 + inset, p / (pairs - 1));
        const hw = widthAt(lx) * 0.4;
        for (const side of [-1, 1]) {
          const out = splay ? norm([lerp(0.5, -0.5, pairs === 1 ? 0.5 : p / (pairs - 1)), 0, side]) : null;
          legs.push({ hip: [lx, hipY, side * hw], out, phase: (p % 2) * Math.PI + (side > 0 ? Math.PI : 0) + (splay ? p * 0.6 : 0) });
        }
      }
      if (odd) legs.push({ hip: [-total / 2 + inset * 0.5, hipY, 0], out: splay ? [-1, 0, 0] : null, phase: Math.PI / 2 });
    } else if (g.layout === "stack") {
      let y = hipY + 0.06;
      segs.forEach((s, i) => {
        const h = 0.22 + 0.3 * s.size, w = 0.3 + 0.3 * s.size;
        slots.push(slot(s, frameAt([0, y + h / 2, 0]), w * 0.85, h, w, i));
        y += h + 0.1;
      });
      strut(ctx, [0, hipY, 0], [0, y - 0.1, 0], core === "organic" ? 0.06 : 0.04);
      ctx.hub = slots[chainConduits(ctx, slots, [0, 1, 0], pipeR)].fr.o;
      const w0 = Math.max(slots[0].w, 0.32);
      if (!splay) {
        const at = n === 1 ? [[0, 0]] : n === 2 ? [[0, -0.32], [0, 0.32]] : n === 3 ? [[0.14, -0.34], [0.14, 0.34], [-0.38, 0]] : [[0.17, -0.32], [0.17, 0.32], [-0.17, -0.32], [-0.17, 0.32]];
        at.forEach(([fx, fz], i) => legs.push({ hip: [fx * w0, hipY, fz * w0], out: null, phase: n <= 2 ? i * Math.PI : (i === 0 || i === 3 ? 0 : Math.PI) }));
      } else {
        for (let j = 0; j < n; j++) {
          const a = (TAU * (j + 0.5)) / n;
          const out = [Math.cos(a), 0, Math.sin(a)];
          legs.push({ hip: [out[0] * w0 * 0.42, hipY, out[2] * w0 * 0.42], out, phase: (j % 2) * Math.PI });
        }
      }
    } else {
      const nn = segs.length, maxS = Math.max(...segs.map((s) => s.size));
      const R = 0.34 + 0.09 * nn + 0.25 * maxS;
      const hubP = [0, hipY + 0.06, 0];
      const hub = frameAt(hubP);
      if (core === "organic") { k.mat(M.skin, pal.main); blob(k, hub, R * 0.5, R * 0.34, R * 0.5, { nu: 16, nv: 9 }); }
      else if (core === "mechanic") { k.mat(M.paint, pal.main); blob(k, hub, R * 0.45, R * 0.25, R * 0.45, { e: 0.5, nu: 20, nv: 8 }); }
      else { k.mat(M.crystal, pal.main); blob(k, hub, R * 0.45, R * 0.32, R * 0.45, { nu: 6, nv: 4, flat: true }); }
      segs.forEach((s, i) => {
        const a = (TAU * i) / nn;
        const X = [Math.cos(a), 0, Math.sin(a)];
        const l = 0.26 + 0.4 * s.size, h = 0.26 + 0.4 * s.size;
        slots.push(slot(s, frameAt([X[0] * R, hipY + h * 0.45, X[2] * R], X), l, h, l, i));
      });
      for (const s of slots) conduit(ctx, sub(s.fr.o, scl(s.fr.X, s.l * 0.36)), add(hubP, scl(s.fr.X, R * 0.3)), pipeR * 1.3, [0, 0.08, 0], s.i * 0.4);
      ctx.hub = hubP;
      for (let j = 0; j < n; j++) {
        const a = (TAU * (j + 0.5)) / nn * (nn / n);
        const out = [Math.cos(a), 0, Math.sin(a)];
        legs.push({ hip: [out[0] * R * 0.4, hipY, out[2] * R * 0.4], out, phase: (j % 2) * Math.PI });
      }
    }
    // A pelvis carries upright legs.
    if (!splay && legs.length) {
      const xs = legs.map((l) => l.hip[0]), zs = legs.map((l) => l.hip[2]);
      const cx = (Math.min(...xs) + Math.max(...xs)) / 2, hx = (Math.max(...xs) - Math.min(...xs)) / 2 + 0.1, hz = (Math.max(...zs) - Math.min(...zs)) / 2 + 0.08;
      const pf = frameAt([cx, hipY + 0.02, 0]);
      if (core === "organic") { k.mat(M.skin, pal.main); blob(k, pf, hx, 0.12 + L * 0.05, hz, { nu: 14, nv: 8 }); }
      else if (core === "mechanic") { k.mat(M.metal, pal.dark); blob(k, pf, hx, 0.08 + L * 0.03, hz, { e: 0.35, nu: 16, nv: 8 }); }
      else { k.mat(M.crystal, pal.dark); blob(k, pf, hx, 0.1, hz, { nu: 6, nv: 4, flat: true }); }
    }
    for (const l of legs) leg(ctx, L, l.hip, l.out, l.phase);
    for (const s of slots) organ(ctx, s);
    return { bob: L * 0.04, stride: L * 0.85 };
  }

  function leg(ctx, L, hip, out, phase) {
    const { k, pal, core } = ctx;
    let knee, foot;
    if (!out) {
      knee = [hip[0], hip[1] - L * 0.5, hip[2]];
      foot = [hip[0] + 0.03, 0.03, hip[2]];
    } else {
      knee = add(hip, add(scl(out, L * 0.42), [0, L * 0.32, 0]));
      foot = add(hip, scl(out, L * 0.88));
      foot[1] = 0.025;
    }
    const upper = out ? A.splay : A.upper, lower = out ? A.splay : A.lower;
    const r = (core === "organic" ? 0.06 : 0.045) + 0.03 * L;
    k.anim(upper, hip, phase, knee[1]);
    if (core === "organic") {
      k.mat(M.skin, pal.main);
      tube(k, hip, knee, r * 1.35, r * 0.9, 10);
      blob(k, frameAt(knee), r * 0.95, r * 0.95, r * 0.95, { nu: 8, nv: 6 });
    } else if (core === "mechanic") {
      k.mat(M.metal, pal.light);
      tube(k, hip, knee, r, r * 0.85, 8);
      k.mat(M.metal, pal.dark);
      blob(k, frameAt(hip), r * 1.4, r * 1.4, r * 1.4, { nu: 10, nv: 7 });
    } else {
      k.mat(M.crystal, pal.main);
      const d = sub(knee, hip), m = mid(hip, knee);
      shard(k, frameAt(m, perp(norm(d)), norm(d)), r * 1.1, len(d) * 0.55, len(d) * 0.55, 5, phase);
    }
    k.anim(lower, hip, phase, knee[1]);
    if (core === "organic") {
      k.mat(M.skin, pal.main);
      tube(k, knee, foot, r * 0.85, r * 0.55, 10);
      k.mat(M.skin, pal.dark);
      blob(k, frameAt(add(foot, [0.03, 0.02, 0])), r * 1.35, r * 0.6, r * 1.0, { nu: 10, nv: 6 });
    } else if (core === "mechanic") {
      k.mat(M.metal, pal.dark);
      tube(k, knee, foot, r * 0.7, r * 0.55, 8);
      k.mat(M.glow, pal.glow); k.glow(1, 0);
      torus(k, frameAt(knee, [0, 1, 0], [1, 0, 0]), r * 0.95, r * 0.22, 12, 4);
      k.glow(0, 0);
      k.mat(M.metal, pal.light);
      box(k, frameAt(add(foot, [0.04, 0.015, 0])), r * 1.6, 0.025, r * 1.1);
    } else {
      k.mat(M.crystal, pal.light);
      const d = sub(foot, knee), m = mid(knee, foot);
      shard(k, frameAt(m, perp(norm(d)), norm(d)), r * 0.8, len(d) * 0.55, len(d) * 0.5, 5, phase + 1);
      k.mat(M.glow, pal.glow); k.glow(1, 0);
      blob(k, frameAt(knee), r * 0.6, r * 0.6, r * 0.6, { nu: 8, nv: 5 });
      k.glow(0, 0);
    }
    k.rigid();
  }

  function buildBody(g) {
    const k = kit();
    const segs = (g.segments && g.segments.length ? g.segments : [{ organ: "body", size: 0.5 }]).map((s) => ({ organ: ORGANS.includes(s.organ) ? s.organ : "body", size: clamp(Number(s.size) || 0.5, 0.2, 1) }));
    const ctx = { k, g, pal: palette(g), core: g.core, layout: g.layout, big: g.base === "root", building: g.base === "root" && g.layout === "stack", reach: clamp(Number(g.reach) || 0.5, 0.3, 1), limbs: g.limbs | 0, anchors: [], hub: [0, 1, 0] };
    const plan = g.base === "root" ? rootPlan(ctx, segs) : g.base === "wheels" ? wheelPlan(ctx, segs) : legPlan(ctx, segs);
    const mesh = k.build();
    let r = 0.3, rAll = 0.3, h = 0.5;
    const d = mesh.data;
    for (let i = 0; i < mesh.vertices; i++) {
      const o = i * VSTRIDE, x = d[o], y = d[o + 1], z = d[o + 2], rr = Math.hypot(x, z);
      if (y > h) h = y;
      if (rr > rAll) rAll = rr;
      if (d[o + 10] < 0.5 && y > 0.25 && rr > r && d[o + 9] < 12.5) r = rr;
    }
    const panels = ctx.anchors.map((a, i) => (a.organ === "panel" ? i : -1)).filter((i) => i >= 0);
    return { ...mesh, r: Math.min(r, rAll), rAll, h, bob: plan.bob, stride: plan.stride, anchors: ctx.anchors, hub: ctx.hub, panels };
  }
  const genomeKey = (g) => [g.base, g.core, g.layout, g.limbs, (+g.reach).toFixed(3), (+g.hue).toFixed(3), ...g.segments.map((s) => s.organ[0] + (+s.size).toFixed(3))].join("|");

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
    return { hdr: false, internal: gl.RGBA8, range: 6 };
  }

  function createRenderer(gl) {
    const fmt = detectFormat(gl);
    const range = fmt.range;
    const programs = {};
    const build = (name, vs, fs, defs = "") => {
      const prog = gl.createProgram();
      const shaders = [[gl.VERTEX_SHADER, header(range, defs) + vs], [gl.FRAGMENT_SHADER, header(range, defs) + fs]].map(([type, src]) => {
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
      const u = (n) => { if (!cache.has(n)) cache.set(n, gl.getUniformLocation(prog, n)); return cache.get(n); };
      gl.useProgram(prog);
      for (const [sampler, unit] of [["uField0", 0], ["uField1", 1], ["uGround", 2], ["uShadow", 3], ["uSrc", 4], ["uScene", 4], ["uBloom", 5]]) {
        const loc = gl.getUniformLocation(prog, sampler);
        if (loc) gl.uniform1i(loc, unit);
      }
      programs[name] = { prog, u };
    };
    for (const [name, src] of Object.entries(SHADERS)) {
      if (name === "beingShadow") build(name, SHADERS.being.vs, src.fs, "#define SHADOW_PASS 1");
      else build(name, src.vs || POST_VS, src.fs);
    }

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
    gl.bufferData(gl.UNIFORM_BUFFER, 112 * 4, gl.DYNAMIC_DRAW);
    gl.bindBufferBase(gl.UNIFORM_BUFFER, 0, ubo);

    const fullscreen = vao(() => { buffer(new Float32Array([-1, -1, 3, -1, -1, 3])); attrib(0, 2, 8, 0); });

    const N = TERRAIN_GRID + 1;
    const gridVerts = new Float32Array(N * N * 2);
    for (let j = 0, q = 0; j < N; j++) for (let i = 0; i < N; i++) { gridVerts[q++] = -1 + (2 * i) / TERRAIN_GRID; gridVerts[q++] = -1 + (2 * j) / TERRAIN_GRID; }
    const gridIdx = new Uint16Array(TERRAIN_GRID * TERRAIN_GRID * 6);
    for (let j = 0, q = 0; j < TERRAIN_GRID; j++) for (let i = 0; i < TERRAIN_GRID; i++) {
      const a = j * N + i, b = a + 1, c = a + N, d = c + 1;
      gridIdx[q++] = a; gridIdx[q++] = c; gridIdx[q++] = b; gridIdx[q++] = b; gridIdx[q++] = c; gridIdx[q++] = d;
    }
    const terrain = vao(() => { buffer(gridVerts); attrib(0, 2, 8, 0); buffer(gridIdx, gl.STATIC_DRAW, gl.ELEMENT_ARRAY_BUFFER); });

    const bladeCorners = new Float32Array([-1, 0, 1, 0, -1, 0.36, 1, 0.36, -1, 0.7, 1, 0.7, 0, 1]);
    const blades = (count, salt) => {
      const data = new Float32Array(count * 4);
      const side = Math.ceil(Math.sqrt(count));
      for (let i = 0; i < count; i++) {
        const gx = i % side, gz = Math.floor(i / side);
        data[i * 4] = (gx + hash(i * 1.37 + salt)) / side;
        data[i * 4 + 1] = (gz + hash(i * 2.71 + salt + 3)) / side;
        data[i * 4 + 2] = hash(i * 0.913 + salt + 7);
        data[i * 4 + 3] = hash(i * 1.913 + salt + 11);
      }
      for (let i = count - 1; i > 0; i--) {
        const j = Math.floor(hash(i * 3.3 + salt) * (i + 1));
        for (let c = 0; c < 4; c++) { const t = data[i * 4 + c]; data[i * 4 + c] = data[j * 4 + c]; data[j * 4 + c] = t; }
      }
      return data;
    };
    const grassNear = vao(() => { buffer(bladeCorners); attrib(0, 2, 8, 0); buffer(blades(QUALITY[0].near, 1)); attrib(1, 4, 16, 0, 1); });
    const grassFar = vao(() => { buffer(bladeCorners); attrib(0, 2, 8, 0); buffer(blades(QUALITY[0].far, 2)); attrib(1, 4, 16, 0, 1); });

    const inst = {
      sprites: new Float32Array(MAX.sprites * 8),
      splats: new Float32Array(MAX.splats * 8),
      ribbon: new Float32Array(MAX.ribbon * 9),
    };
    const quadCorners = new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]);
    const spriteBuf = buffer(inst.sprites.byteLength, gl.DYNAMIC_DRAW);
    const sprites = vao(() => { buffer(quadCorners); attrib(0, 2, 8, 0); gl.bindBuffer(gl.ARRAY_BUFFER, spriteBuf); attrib(1, 4, 32, 0, 1); attrib(2, 4, 32, 16, 1); });
    const splatBuf = buffer(inst.splats.byteLength, gl.DYNAMIC_DRAW);
    const splats = vao(() => { buffer(quadCorners); attrib(0, 2, 8, 0); gl.bindBuffer(gl.ARRAY_BUFFER, splatBuf); attrib(1, 4, 32, 0, 1); attrib(2, 4, 32, 16, 1); });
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
    const fields = [texture(UP, UP, gl.R16F), texture(UP, UP, gl.R16F)];
    const groundTarget = target(GROUND_RES, GROUND_RES);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);

    // Meshes of bodies, one per genome, shared by identical plans.
    const meshes = new Map();
    function meshFor(g) {
      const key = genomeKey(g);
      let m = meshes.get(key);
      if (!m) {
        const body = buildBody(g);
        m = { key, body, refs: 0, idle: 0, vao: null, vbo: null, ibo: null };
        meshes.set(key, m);
      }
      if (!m.vao) {
        m.vbo = gl.createBuffer();
        m.ibo = gl.createBuffer();
        m.vao = vao(() => {
          gl.bindBuffer(gl.ARRAY_BUFFER, m.vbo);
          gl.bufferData(gl.ARRAY_BUFFER, m.body.data, gl.STATIC_DRAW);
          const s = VSTRIDE * 4;
          attrib(0, 3, s, 0); attrib(1, 3, s, 12); attrib(2, 4, s, 24); attrib(3, 4, s, 40); attrib(4, 4, s, 56);
          gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.ibo);
          gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, m.body.index, gl.STATIC_DRAW);
        });
      }
      return m;
    }
    function sweep(now) {
      for (const [key, m] of meshes) {
        if (m.refs > 0) { m.idle = now; continue; }
        if (now - m.idle > 8000) {
          if (m.vao) { gl.deleteVertexArray(m.vao); gl.deleteBuffer(m.vbo); gl.deleteBuffer(m.ibo); }
          meshes.delete(key);
        }
      }
    }

    let size = null;
    let shadow = null;
    const owned = { textures: [], framebuffers: [], renderbuffers: [] };
    function release() {
      owned.textures.forEach((t) => gl.deleteTexture(t));
      owned.framebuffers.forEach((f) => gl.deleteFramebuffer(f));
      owned.renderbuffers.forEach((r) => gl.deleteRenderbuffer(r));
      owned.textures.length = owned.framebuffers.length = owned.renderbuffers.length = 0;
    }
    function makeShadow(res) {
      if (shadow && shadow.res === res) return;
      if (shadow) { gl.deleteTexture(shadow.tex); gl.deleteFramebuffer(shadow.fb); }
      const tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, res, res);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
      const fb = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, tex, 0);
      gl.drawBuffers([gl.NONE]);
      gl.readBuffer(gl.NONE);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      shadow = { tex, fb, res };
    }
    let sampleCounts = null;
    function resize(cw, ch, level) {
      const q = QUALITY[level];
      makeShadow(q.shadow);
      const scale = Math.min(1, Math.sqrt(q.pixels / (cw * ch)));
      const rw = Math.max(1, Math.round(cw * scale)), rh = Math.max(1, Math.round(ch * scale));
      // A synchronous query: asked once, not on every resize.
      if (!sampleCounts) sampleCounts = Array.from(gl.getInternalformatParameter(gl.RENDERBUFFER, fmt.internal, gl.SAMPLES) || []);
      const samples = sampleCounts.find((s) => s <= q.samples) || 0;
      if (size && size.rw === rw && size.rh === rh && size.samples === samples) { size.cw = cw; size.ch = ch; size.q = q; return; }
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
      size = { cw, ch, rw, rh, samples, scene, draw, bloom, q };
    }

    const fieldTexels = new Float32Array(UP * UP);
    function uploadField(slotIndex, ground) {
      upsample(ground, fieldTexels);
      gl.bindTexture(gl.TEXTURE_2D, fields[slotIndex]);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, UP, UP, gl.RED, gl.FLOAT, fieldTexels);
    }

    function drawBeings(list, prog, shadowPass) {
      const u = prog.u;
      for (const d of list) {
        const m = d.mesh;
        if (!m || !m.vao) continue;
        gl.uniform4fv(u("uI0"), d.i0);
        gl.uniform4fv(u("uI1"), d.i1);
        gl.uniform4fv(u("uI3"), d.i3);
        gl.uniform4fv(u("uI4"), d.i4);
        gl.uniform4fv(u("uI5"), d.i5);
        gl.uniform4fv(u("uGlowCol"), d.glow);
        if (!shadowPass) {
          gl.uniform4fv(u("uI2"), d.i2);
          gl.uniform4fv(u("uTint"), d.tint);
          gl.uniform4fv(u("uFlow"), d.flow);
        }
        gl.bindVertexArray(m.vao);
        gl.drawElements(gl.TRIANGLES, m.body.index.length, gl.UNSIGNED_INT, 0);
      }
    }

    function render(v) {
      gl.bindBuffer(gl.UNIFORM_BUFFER, ubo);
      gl.bufferSubData(gl.UNIFORM_BUFFER, 0, v.block);
      for (let t = 0; t < 6; t++) { gl.activeTexture(gl.TEXTURE0 + t); gl.bindTexture(gl.TEXTURE_2D, null); }

      // The shadow map from the key light.
      gl.bindFramebuffer(gl.FRAMEBUFFER, shadow.fb);
      gl.viewport(0, 0, shadow.res, shadow.res);
      gl.depthMask(true);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      if (v.shadows) {
        gl.enable(gl.DEPTH_TEST);
        gl.depthFunc(gl.LEQUAL);
        gl.enable(gl.POLYGON_OFFSET_FILL);
        gl.polygonOffset(1.6, 3.0);
        gl.useProgram(programs.beingShadow.prog);
        drawBeings(v.beings, programs.beingShadow, true);
        gl.disable(gl.POLYGON_OFFSET_FILL);
      }

      // The ground map: light and contact shade laid on the ground.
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

      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, fields[v.fieldA]);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, fields[1 - v.fieldA]);
      gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, groundTarget.tex);
      gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, shadow.tex);

      gl.bindFramebuffer(gl.FRAMEBUFFER, size.draw);
      gl.viewport(0, 0, size.rw, size.rh);
      gl.clearColor(0, 0, 0, 1);
      gl.depthMask(true);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.disable(gl.BLEND);
      gl.disable(gl.CULL_FACE);
      gl.useProgram(programs.sky.prog);
      gl.bindVertexArray(fullscreen);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      gl.enable(gl.DEPTH_TEST);
      gl.depthFunc(gl.LEQUAL);
      gl.useProgram(programs.terrain.prog);
      gl.bindVertexArray(terrain);
      gl.drawElements(gl.TRIANGLES, gridIdx.length, gl.UNSIGNED_SHORT, 0);

      gl.useProgram(programs.being.prog);
      drawBeings(v.beings, programs.being, false);

      const grass = programs.grass;
      gl.useProgram(grass.prog);
      gl.uniform4f(grass.u("uTile"), 22, 0, 1, 0);
      gl.bindVertexArray(grassNear);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 7, size.q.near);
      gl.uniform4f(grass.u("uTile"), 84, 9.5, 1.7, 0);
      gl.bindVertexArray(grassFar);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 7, size.q.far);

      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE);
      gl.depthMask(false);
      if (v.counts.ribbon) {
        gl.useProgram(programs.ribbon.prog);
        gl.bindBuffer(gl.ARRAY_BUFFER, ribbonBuf);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, inst.ribbon, 0, v.counts.ribbon * 9);
        gl.bindVertexArray(ribbons);
        gl.drawArrays(gl.TRIANGLES, 0, v.counts.ribbon);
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
        gl.activeTexture(gl.TEXTURE4);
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
      gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, size.scene.tex);
      gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, bloom.length ? bloom[0].tex : size.scene.tex);
      gl.uniform1f(comp.u("uBloomStrength"), bloom.length ? v.bloom.strength : 0);
      gl.uniform1f(comp.u("uExposure"), v.exposure);
      gl.uniform1f(comp.u("uTime"), v.time);
      gl.uniform1f(comp.u("uFade"), v.fade);
      gl.uniform2f(comp.u("uAspect"), v.aspect[0], v.aspect[1]);
      gl.uniform3f(comp.u("uGrade"), v.grade[0], v.grade[1], v.grade[2]);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.bindVertexArray(null);
    }

    function forget() { for (const m of meshes.values()) { m.vao = m.vbo = m.ibo = null; } }

    return { hdr: fmt.hdr, inst, resize, render, uploadField, meshFor, sweep, forget, meshes, get size() { return size; } };
  }

  // ---------- the page ----------
  function mount() {
    const $ = (id) => document.getElementById(id);
    const canvas = $("world");
    if (!canvas) return null;
    const ui = {
      status: $("status"), enter: $("enter"), leave: $("leave"), plant: $("plant"), pause: $("pause"),
      hud: $("hud"), minimap: $("minimap"), inspector: $("inspector"), toast: $("toast"), stick: $("stick"), knob: $("stick-knob"),
      organs: $("i-organs"), live: $("live"), files: $("spec-files"),
    };
    const reads = {};
    for (const node of document.querySelectorAll("[data-read]")) reads[node.dataset.read] = node;
    const fields = {};
    for (const node of document.querySelectorAll("[data-i]")) fields[node.dataset.i] = node;
    const drives = {};
    for (const node of document.querySelectorAll("[data-drive]")) drives[node.dataset.drive] = node;
    const kindCounts = {};
    for (const node of document.querySelectorAll("[data-count]")) kindCounts[node.dataset.count] = node;
    const show = (node, text) => { if (node && node.textContent !== text) node.textContent = text; };
    const say = (text) => show(ui.status, text);

    const speed = clamp(Number(params.get("speed")) || 1, 0.25, 8);
    const pinnedQuality = QUALITY.findIndex((q) => q.name === params.get("quality"));
    let level = pinnedQuality >= 0 ? pinnedQuality : 0;

    const gl = canvas.getContext("webgl2", { antialias: false, alpha: false, depth: false, stencil: false, premultipliedAlpha: false, powerPreference: "high-performance" });
    if (!gl) { root.classList.add("no-webgl"); say("This browser has no WebGL2, so the world is not drawn. The page below still explains it."); return null; }
    let renderer;
    try { renderer = createRenderer(gl); } catch (error) {
      console.error(error);
      root.classList.add("no-webgl");
      say("The world could not be drawn here: " + error.message);
      return null;
    }

    // ---------- the camera and the visitor ----------
    const cam = { x: 0, y: 4, z: 0, yaw: 0, pitch: -0.08, fov: 0.9, bob: 0, walkPhase: 0, vx: 0, vz: 0 };
    const amb = { x: 0, z: 0, vx: 0, vz: 0, h: 3.6, yaw: 0, pitch: -0.1, look: 0 };
    let mode = "ambient";
    let lowerT = 0, entryPitch = null;
    const pathAt = (t) => [36 * Math.sin(t * 0.021 + 0.4) + 10 * Math.sin(t * 0.057 + 2.0), 33 * Math.sin(t * 0.029 + 1.3) + 9 * Math.cos(t * 0.047)];
    {
      const p = pathAt(0), q = pathAt(1.5);
      amb.x = cam.x = p[0]; amb.z = cam.z = p[1];
      amb.yaw = cam.yaw = Math.atan2(q[1] - p[1], q[0] - p[0]);
      cam.y = groundY(cam.x, cam.z) + amb.h;
    }
    const visitorModel = () => ({ x: clamp(cam.x / UNIT, -1, 1), z: clamp(cam.z / UNIT, -1, 1), heading: wrap(cam.yaw) });
    let pinnedView = params.has("view") ? params.get("view").split(",").map(Number) : null;
    const tour = { subject: null, since: 0, span: 14, orbit: 0, turn: 1, snapped: false };
    // How the tour frames its subject beside the copy: to the right on wide screens, in the upper
    // part above the copy on narrow ones, centred with no copy at all.
    const framing = () => (BACKGROUND ? { side: 0, lift: 0.02, far: 1 } : cssW > 720 ? { side: 0.16, lift: 0.03, far: 1 } : { side: 0, lift: -0.26, far: 1.5 });
    // The next subject of the tour: the next kind alive, the nearest of it, bigger ones first.
    function chooseSubject(prev) {
      const all = [...live.values()].filter((P) => P.born === -Infinity || P.born < (clock || 0) - 2);
      if (!all.length) return null;
      const present = KINDS.filter((kk) => all.some((P) => P.data.traits.kind === kk));
      const at = prev ? present.indexOf(prev.data.traits.kind) : -1;
      const kind = present[(at + 1) % present.length];
      let pool = all.filter((P) => P.data.traits.kind === kind && P !== prev);
      if (!pool.length) pool = all.filter((P) => P !== prev);
      let best = null, score = -Infinity;
      for (const P of pool) {
        const d = Math.hypot(P.x - amb.x, P.z - amb.z);
        const s = -d * (tour.snapped ? 1 : 0.2) + P.mesh.body.h * P.scale * 3 + P.mesh.body.rAll * P.scale;
        if (s > score) { score = s; best = P; }
      }
      if (best && !tour.snapped) {
        tour.snapped = true;
        const h = best.mesh.body.h * best.scale, r = best.mesh.body.rAll * best.scale;
        const dist = clamp(3.5 + r * 1.5 + h * 0.85, 5, 30) * framing().far;
        const toward = Math.atan2(world.lightDir[2], world.lightDir[0]) + 0.75;
        amb.x = clamp(best.x + Math.cos(toward) * dist, -56, 56); amb.z = clamp(best.z + Math.sin(toward) * dist, -56, 56);
        amb.h = clamp(1.5 + h * 0.42, 2.0, 7.5);
        amb.yaw = Math.atan2(best.z - amb.z, best.x - amb.x) - framing().side;
        amb.pitch = Math.atan2(h * 0.42 - amb.h, dist) + framing().lift;
        cam.x = amb.x; cam.z = amb.z; cam.yaw = amb.yaw; cam.pitch = amb.pitch; cam.y = groundY(cam.x, cam.z) + amb.h;
      }
      return best;
    }
    const planted = [];
    const plantMarks = [];

    // ---------- the run ----------
    const frames = [];
    let clock = null, pending = false, failed = false, lastMs = 0, delivered = -Infinity, requests = 0, sentVisitor = null;
    const worker = new Worker("world-worker.js");
    function ask(kind) {
      pending = true;
      requests++;
      const visitor = visitorModel();
      sentVisitor = visitor;
      const message = { kind, visitor, planted: planted.splice(0) };
      if (kind === "start") Object.assign(message, { wasm: "entaxis_systems.wasm.gz", world: "world.json", dt: 0.1, batch: 10 });
      worker.postMessage(message);
    }
    worker.onmessage = ({ data }) => {
      if (data.kind === "ready") {
        say(`${data.files.length} spec files running in the Entaxis interpreter`);
        if (ui.files) ui.files.replaceChildren(...data.files.map((name) => { const li = document.createElement("li"); const code = document.createElement("code"); code.textContent = name.replace(/^.*\//, ""); li.append(code); return li; }));
        return;
      }
      if (data.kind === "error") {
        failed = true; pending = false;
        say("The world stopped: " + data.message);
        return;
      }
      pending = false;
      lastMs = data.ms;
      for (const f of data.frames) frames.push(f);
      if (clock === null && frames.length > 1 && frames[frames.length - 1].t >= (REDUCED ? 0.9 : 1.9)) {
        const at = REDUCED ? frames.length - 2 : 0;
        clock = frames[at].t;
        delivered = frames[at].t;
        root.classList.add("is-live");
        wake(true);
      } else if (clock === null && !failed) ask("more");
      if (clock !== null && REDUCED && paused) wake(true);
    };
    ask("start");

    // ---------- presentation state ----------
    const live = new Map();
    const ghosts = [];
    const births = [];
    const arrivals = [];
    const pulses = [];
    const stains = [];
    const bursts = [];
    let indexA = new Map(), indexB = new Map();
    let fieldA = 0, segA = null, segB = null;
    const particles = new Float32Array(MAX.particles * 16);
    let particleCount = 0;
    const KIND = { toBeing: 0, sink: 1, spark: 2, rise: 3, drain: 4, toAnchor: 5 };
    const COLOR = { grazed: [0.45, 1.0, 0.32], dropped: [1.0, 0.58, 0.2], spark: [1.0, 0.45, 0.2], drain: [1.0, 0.22, 0.28], birth: [1.0, 0.86, 0.55], newcomer: [0.55, 0.85, 1.0], kept: [0.35, 1.0, 0.7], undone: [1.0, 0.62, 0.2], first: [0.7, 0.8, 1.0], planted: [0.6, 1.0, 0.85], sun: [1.0, 0.82, 0.42], upkeep: [1.0, 0.5, 0.3] };
    const ORGAN_COLOR = { body: [0.85, 0.75, 0.6], panel: [0.35, 0.6, 1.0], jaw: [1.0, 0.35, 0.35], eye: [1.0, 0.85, 0.3], shell: [0.62, 0.66, 0.72], battery: [0.35, 1.0, 0.55] };
    const GENE_COLOR = [[0.35, 0.85, 1.0], [0.75, 0.55, 1.0], [1.0, 0.6, 0.3], [0.5, 1.0, 0.45]];
    const grazeBank = new Map();
    const feeds = new Map();
    const splices = [];
    let fedSeen = false;
    // How busy each delivery between the world's systems is, for the live diagram.
    const activity = { light: 0, grazed: 0, dropped: 0, born: 0, retuned: 0, planted: 0, seen: 0, fed: 0 };
    const bump = (name, amount) => { activity[name] = Math.min(1.6, activity[name] + amount); };
    const world = { seenBy: 0, light: 1, lightDir: [1, 1, 0] };
    const sysLinks = [...document.querySelectorAll("#systems [data-link]")];
    const sysValues = {};
    for (const node of document.querySelectorAll("#systems [data-sys]")) sysValues[node.dataset.sys] = node;

    function spawn(kind, sx, sy, sz, ex, ey, ez, target, life, delay, size, color, intensity, arc, extra = 0) {
      if (particleCount >= MAX.particles) return;
      const p = particleCount++ * 16;
      particles[p] = sx; particles[p + 1] = sy; particles[p + 2] = sz;
      particles[p + 3] = ex; particles[p + 4] = ey; particles[p + 5] = ez;
      particles[p + 6] = -delay; particles[p + 7] = life;
      particles[p + 8] = color[0] * intensity; particles[p + 9] = color[1] * intensity; particles[p + 10] = color[2] * intensity;
      particles[p + 11] = size; particles[p + 12] = kind; particles[p + 13] = target; particles[p + 14] = arc; particles[p + 15] = extra;
    }
    // A point of a body's mesh in the world, with the body's heading and scale.
    function toWorld(P, p) {
      const c = Math.cos(P.heading), s = Math.sin(P.heading), k = P.scale;
      return [P.x + (c * p[0] - s * p[2]) * k, P.y + p[1] * k, P.z + (s * p[0] + c * p[2]) * k];
    }
    function anchorOf(P, organs) {
      const list = P.mesh.body.anchors;
      for (const o of organs) { const i = list.findIndex((a) => a.organ === o); if (i >= 0) return i; }
      return -1;
    }
    const anchorPoint = (P, i) => toWorld(P, i >= 0 && P.mesh.body.anchors[i] ? P.mesh.body.anchors[i].p : P.mesh.body.hub);
    const cellX = (cell) => ((((cell % SIDE) + 0.5) / SIDE) * 2 - 1) * UNIT;
    const cellZ = (cell) => (((Math.floor(cell / SIDE) + 0.5) / SIDE) * 2 - 1) * UNIT;
    const hunts = (a, b) => a.id !== b.id && a.genome.base !== "root" && a.traits.bite > b.traits.armor + 0.2;
    const touching = (a, b) => Math.hypot(a.x - b.x, a.z - b.z) < 0.035;

    function presence(b, born, kind) {
      const mesh = renderer.meshFor(b.genome);
      mesh.refs++;
      const P = {
        id: b.id, mesh, data: b, born, kind, walk: random() * TAU, odo: 0, heading: b.heading, x: b.x * UNIT, z: b.z * UNIT, y: 0,
        look: [1, 0, 0], lookAmt: 0, pulse: 0, pulseCol: COLOR.first, lunge: 0, jaw: 0, gait: 0, speed: 0, bite: 0,
        grazeRate: 0, solarAt: 0, upkeepAt: 0, feeding: -1e9, flow: new Float32Array(4),
        outcome: null, glow: new Float32Array(4), tint: new Float32Array(4), i0: new Float32Array(4), i1: new Float32Array(4), i2: new Float32Array(4), i3: new Float32Array(4), i4: new Float32Array(4), i5: new Float32Array(4),
        scale: 1, top: 1, mid: 0.5, highlight: 0, prey: null,
      };
      const pal = palette(b.genome);
      const gc = pal.glow;
      P.glow[0] = gc[0] * 1.4; P.glow[1] = gc[1] * 1.4; P.glow[2] = gc[2] * 1.4; P.glow[3] = hash(b.id * 0.37 + b.genome.hue);
      live.set(b.id, P);
      return P;
    }

    // The events a tick announced, made visible.
    function deliver(prev, f) {
      const ids = new Set(f.beings.map((b) => b.id));
      const prevById = new Map(prev.beings.map((b) => [b.id, b]));
      const dead = prev.beings.filter((b) => !ids.has(b.id));
      for (const e of f.events) {
        const d = e.data || {};
        if (e.event === "grazed") {
          // Amounts come in the order of the beings at the start of the tick.
          if (!d.cells || d.cells.length !== prev.beings.length) continue;
          let total = 0;
          for (let i = 0; i < d.cells.length; i++) {
            const b = prev.beings[i], amount = d.amounts[i];
            const P = live.get(b.id);
            if (P) P.grazeRate = lerp(P.grazeRate, Math.max(amount, 0) * 10, 0.25);
            if (!(amount > 0)) continue;
            total += amount;
            if (P) P.bite = Math.max(P.bite, amount);
            let q = (grazeBank.get(b.id) || 0) + amount;
            const anchor = P ? anchorOf(P, ["jaw", "body", "shell"]) : -1;
            while (q >= 0.008) {
              q -= 0.008;
              const r = (P ? P.mesh.body.rAll * P.scale : 1) * 0.7 + 0.5;
              const a = random() * TAU, rr = r * (0.3 + random() * 0.7);
              const x = b.x * UNIT + Math.cos(a) * rr, z = b.z * UNIT + Math.sin(a) * rr;
              spawn(KIND.toAnchor, x, groundY(x, z) + 0.05, z, b.x * UNIT, 1, b.z * UNIT, b.id, 0.8 + random() * 0.5, random() * 0.6, 0.06, COLOR.grazed, 2.6, 0.2 + random() * 0.4, anchor);
            }
            grazeBank.set(b.id, q);
          }
          bump("grazed", total * 6);
        } else if (e.event === "dropped") {
          // The bodies of the dead, in the order they had among the living.
          if (!d.cells || d.cells.length !== dead.length) continue;
          if (dead.length) bump("dropped", 1);
          for (let i = 0; i < dead.length; i++) {
            const b = dead[i], cell = d.cells[i], amount = d.amounts[i];
            const P = live.get(b.id);
            const h = P ? P.mesh.body.h * P.scale : 1;
            const r = P ? P.mesh.body.r * P.scale : 0.6;
            const n = clamp(Math.round(amount / 0.04), 6, 46);
            const cx = cellX(cell), cz = cellZ(cell);
            for (let j = 0; j < n; j++) {
              const sx = b.x * UNIT + (random() - 0.5) * r * 1.6, sz = b.z * UNIT + (random() - 0.5) * r * 1.6;
              const ex = lerp(b.x * UNIT, cx, 0.35) + (random() - 0.5) * 3, ez = lerp(b.z * UNIT, cz, 0.35) + (random() - 0.5) * 3;
              spawn(KIND.sink, sx, groundY(sx, sz) + h * (0.2 + random() * 0.6), sz, ex, groundY(ex, ez) - 0.1, ez, 0, 1.6 + random() * 1.2, 0.4 + (j / n) * 1.2, 0.08, COLOR.dropped, 2.4, 0.3);
            }
            stains.push({ x: lerp(b.x * UNIT, cx, 0.35), z: lerp(b.z * UNIT, cz, 0.35), r: 2 + Math.sqrt(amount) * 3, t0: f.t, amount });
          }
        } else if (e.event === "born") {
          bump("born", 1);
          for (const c of d.children || []) {
            const P = live.get(c.id) || presence(c, f.t, c.parents && c.parents.length ? "child" : "newcomer");
            P.born = prev.t;
            P.kind = c.parents && c.parents.length ? "child" : "newcomer";
            const x = c.x * UNIT, z = c.z * UNIT;
            if (P.kind === "child") {
              births.push({ id: c.id, parents: c.parents.slice(0, 2), x, z, t0: prev.t });
              const pa = prevById.get(c.parents[0]), pb = prevById.get(c.parents[1]);
              if (pa && pb) splices.push(splicing(c, pa, pb, prev.t));
              for (let j = 0; j < 30; j++) {
                const a = random() * TAU, s = 0.6 + random() * 1.4;
                spawn(KIND.spark, x, groundY(x, z) + 0.6, z, Math.cos(a) * s, 1.5 + random() * 2, Math.sin(a) * s, 0, 0.9 + random() * 0.8, random() * 0.2, 0.05, COLOR.birth, 3.2, 0);
              }
            } else {
              const mine = plantMarks.findIndex((m) => Math.hypot(m.x - c.x, m.z - c.z) < 0.003);
              if (mine >= 0) { plantMarks.splice(mine, 1); toast(`Your newcomer arrived: ${article(c.traits.kind)} ${c.traits.kind} of an entirely random plan.`); }
              arrivals.push({ id: c.id, x, z, t0: prev.t, mine: mine >= 0 });
              for (let j = 0; j < 40; j++) {
                const a = random() * TAU, rr = random() * 1.5;
                spawn(KIND.rise, x + Math.cos(a) * rr, groundY(x, z) + 14 + random() * 10, z + Math.sin(a) * rr, x + Math.cos(a) * rr * 0.4, groundY(x, z) + 0.3, z + Math.sin(a) * rr * 0.4, 0, 1.0 + random() * 0.7, random() * 0.6, 0.06, COLOR.newcomer, 3.0, 0);
              }
            }
          }
        } else if (e.event === "retuned") {
          const list = d.ids || [];
          bump("retuned", 0.4 + list.length * 0.08);
          for (let i = 0; i < list.length; i++) {
            const id = list[i], trial = (d.trials || [])[i], before = prevById.get(id);
            const P = live.get(id);
            if (!P || !trial) continue;
            // The tuner kept the change when the gain it judged beat the trial's baseline; the
            // next trial's baseline is that gain.
            let result = "first";
            if (before && before.trial) {
              const kept = trial.baseline > before.trial.baseline;
              result = kept ? "kept" : "undone";
              P.outcome = { gene: before.trial.gene, delta: before.trial.delta, kept, from: before.trial.baseline, to: trial.baseline, t: f.t };
            }
            P.pulse = 1;
            P.pulseCol = COLOR[result];
            pulses.push({ id, t0: prev.t, color: COLOR[result] });
          }
        } else if (e.event === "fed") {
          // Hunters and the prey they drained in this tick, with the amounts.
          fedSeen = true;
          const hs = d.hunters || [], ps = d.prey || [], am = d.amounts || [];
          for (let i = 0; i < hs.length; i++) {
            const H = live.get(hs[i]);
            if (H) { H.feeding = f.t; H.prey = ps[i]; }
            feeds.set(hs[i] + ":" + ps[i], { hunter: hs[i], prey: ps[i], amount: am[i] || 0, t: f.t });
            bump("fed", 0.6);
          }
        } else if (e.event === "planted") {
          bump("planted", 1);
          toast("Planted. A newcomer is taking root where you stood.");
        }
      }
      for (const b of dead) {
        const P = live.get(b.id);
        let killer = null;
        for (const [, fd] of feeds) if (fd.prey === b.id && f.t - fd.t < 0.25) { killer = fd; break; }
        if (!killer && !fedSeen) for (const o of prev.beings) if (o.id !== b.id && hunts(o, b) && touching(o, b)) { killer = o; break; }
        if (P) {
          ghosts.push({ P, t0: prev.t, killed: !!killer, x: P.x, z: P.z, heading: P.heading });
          live.delete(b.id);
          if (killer) {
            bursts.push({ x: b.x * UNIT, z: b.z * UNIT, t0: prev.t });
            for (let j = 0; j < 40; j++) {
              const a = random() * TAU, s = 1 + random() * 2.5;
              spawn(KIND.spark, b.x * UNIT, groundY(b.x * UNIT, b.z * UNIT) + 0.7, b.z * UNIT, Math.cos(a) * s, 1 + random() * 2.5, Math.sin(a) * s, 0, 0.6 + random() * 0.6, 0, 0.05, COLOR.drain, 4.5, 0);
            }
          }
        }
        grazeBank.delete(b.id);
      }
      // Until the world reports who fed on whom, a hunter whose bite beats a body's shell and
      // that touches it is draining it, as the spec's drain says.
      if (!fedSeen) {
        for (const a of f.beings) {
          const P = live.get(a.id);
          if (!P || a.genome.base === "root" || !(a.traits.bite > 0.2)) continue;
          for (const b of f.beings) {
            if (hunts(a, b) && touching(a, b)) {
              P.feeding = f.t; P.prey = b.id;
              feeds.set(a.id + ":" + b.id, { hunter: a.id, prey: b.id, amount: 0.05 * a.traits.bite, t: f.t });
              bump("fed", 0.4);
              break;
            }
          }
        }
      }
      for (const [key, fd] of feeds) {
        if (f.t - fd.t > 0.35) { feeds.delete(key); continue; }
        if (fd.t !== f.t) continue;
        const H = live.get(fd.hunter), Q = live.get(fd.prey);
        if (!H || !Q) continue;
        const from = anchorPoint(Q, anchorOf(Q, ["body", "battery", "shell"]));
        spawn(KIND.toAnchor, from[0], from[1], from[2], H.x, H.mid, H.z, fd.hunter, 0.5 + random() * 0.3, random() * 0.1, 0.08, COLOR.drain, 2.2, 0.4, anchorOf(H, ["jaw", "body"]));
      }
    }

    // What a birth spliced: the front organs of one parent and the back of the other, as far as
    // the child's plan shows them (sizes drift and organs can change, so mutated ones are marked).
    function splicing(c, pa, pb, t0) {
      const A = pa.genome.segments, B = pb.genome.segments, C = c.genome.segments;
      let ca = 0;
      while (ca < C.length && ca < A.length && C[ca].organ === A[ca].organ) ca++;
      ca = clamp(ca, 1, Math.min(A.length, C.length));
      const rest = C.length - ca;
      const cb = clamp(B.length - rest, 0, B.length);
      const from = C.map((s, i) => {
        if (i < ca) return { row: 0, i, organ: A[i] ? A[i].organ : null };
        const j = Math.min(cb + (i - ca), B.length - 1);
        return { row: 1, i: j, organ: B[j] ? B[j].organ : null };
      });
      return { id: c.id, a: pa.id, b: pb.id, A, B, C, from, t0, mutated: from.map((s, i) => s.organ !== C[i].organ) };
    }
    // A new pair of ticks: fields, identities, births and deaths.
    function enter(i) {
      const A = frames[i], B = frames[i + 1];
      if (A === segB) {
        fieldA = 1 - fieldA;
        renderer.uploadField(1 - fieldA, B.ground);
        const spare = indexA; indexA = indexB; indexB = spare;
      } else {
        renderer.uploadField(fieldA, A.ground);
        renderer.uploadField(1 - fieldA, B.ground);
        indexA.clear();
        A.beings.forEach((b, j) => indexA.set(b.id, j));
        for (const b of A.beings) if (!live.has(b.id)) presence(b, -Infinity, "founder");
      }
      indexB.clear();
      B.beings.forEach((b, j) => indexB.set(b.id, j));
      segA = A; segB = B;
      for (let j = 1; j <= i + 1; j++) {
        if (frames[j].t > delivered) { deliver(frames[j - 1], frames[j]); delivered = frames[j].t; }
      }
      for (const b of B.beings) {
        let P = live.get(b.id);
        if (!P) P = presence(b, A.t, b.parents && b.parents.length ? "child" : "newcomer");
        P.data = b;
      }
    }

    // ---------- input ----------
    const keys = new Set();
    const isCoarse = matchMedia("(pointer: coarse)").matches;
    let locked = false, dragging = null, stick = null, lookTouch = null, pinned = null, pinnedUntil = 0;
    const SENS = 0.0022;
    const MOVE_KEYS = new Set(["KeyW", "KeyA", "KeyS", "KeyD", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "ShiftLeft", "ShiftRight", "Space"]);

    function enterWorld() {
      if (mode === "walk") return;
      mode = "walk";
      lowerT = 0;
      // The tour may look down at its subject; the walk starts with the eyes near level.
      entryPitch = { from: cam.pitch, to: clamp(cam.pitch, -0.1, 0.15) };
      root.classList.add("is-walking");
      if (ui.hud) ui.hud.hidden = false;
      paused = false;
      setPausedLabel();
      if (!isCoarse && canvas.requestPointerLock) {
        try {
          const r = canvas.requestPointerLock();
          if (r && r.catch) r.catch(() => {});
        } catch (error) { /* drag to look instead */ }
      }
      canvas.focus({ preventScroll: true });
      window.scrollTo(0, 0);
      wake(true);
    }
    function leaveWorld() {
      if (mode !== "walk") return;
      mode = "ambient";
      root.classList.remove("is-walking");
      if (ui.hud) ui.hud.hidden = true;
      if (document.pointerLockElement === canvas) document.exitPointerLock();
      amb.x = cam.x; amb.z = cam.z; amb.yaw = cam.yaw; amb.vx = cam.vx; amb.vz = cam.vz;
      keys.clear();
      stick = null;
      setInspector(null);
      if (ui.enter) { ui.enter.textContent = "Walk on"; ui.enter.focus({ preventScroll: true }); }
    }
    function plant() {
      if (mode !== "walk") return;
      // Where the visitor stands, a stride ahead so the newcomer lands in view.
      const spot = { x: clamp(cam.x / UNIT + Math.cos(cam.yaw) * 0.04, -0.95, 0.95), z: clamp(cam.z / UNIT + Math.sin(cam.yaw) * 0.04, -0.95, 0.95) };
      planted.push(spot);
      plantMarks.push({ ...spot, t0: clock || 0 });
      toast("Planting a newcomer just ahead of you…");
    }
    if (ui.enter) ui.enter.addEventListener("click", enterWorld);
    if (ui.leave) ui.leave.addEventListener("click", leaveWorld);
    if (ui.plant) ui.plant.addEventListener("click", () => { plant(); canvas.focus({ preventScroll: true }); });
    document.addEventListener("pointerlockchange", () => {
      const now = document.pointerLockElement === canvas;
      if (locked && !now && mode === "walk") leaveWorld();
      locked = now;
      root.classList.toggle("is-locked", locked);
    });
    addEventListener("keydown", (e) => {
      if (mode !== "walk") return;
      if (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
      if (e.code === "Escape") { leaveWorld(); return; }
      if (e.code === "KeyP" && !e.repeat) { plant(); e.preventDefault(); return; }
      if (MOVE_KEYS.has(e.code)) {
        if (e.target === document.body || e.target === canvas || locked) e.preventDefault();
        keys.add(e.code);
      }
    });
    addEventListener("keyup", (e) => keys.delete(e.code));
    addEventListener("blur", () => keys.clear());
    addEventListener("mousemove", (e) => {
      if (mode !== "walk") return;
      if (locked) { entryPitch = null; cam.yaw += e.movementX * SENS; cam.pitch = clamp(cam.pitch - e.movementY * SENS, -1.35, 1.35); }
    });
    canvas.addEventListener("pointerdown", (e) => {
      if (mode !== "walk") return;
      if (e.pointerType === "mouse") {
        if (!locked && !isCoarse && canvas.requestPointerLock) {
          try { const r = canvas.requestPointerLock(); if (r && r.catch) r.catch(() => {}); } catch (error) { /* drag instead */ }
        }
        dragging = { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, t: performance.now() };
        canvas.setPointerCapture(e.pointerId);
        return;
      }
      const rect = canvas.getBoundingClientRect();
      if (e.clientX - rect.left < rect.width * 0.42 && e.clientY - rect.top > rect.height * 0.35 && !stick) {
        stick = { id: e.pointerId, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, t: performance.now(), dx: 0, dy: 0 };
        placeStick(e.clientX - rect.left, e.clientY - rect.top);
      } else if (!lookTouch) {
        lookTouch = { id: e.pointerId, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, t: performance.now() };
      }
      canvas.setPointerCapture(e.pointerId);
      e.preventDefault();
    });
    canvas.addEventListener("pointermove", (e) => {
      if (mode !== "walk") return;
      if (dragging && e.pointerType === "mouse" && !locked) {
        cam.yaw += (e.clientX - dragging.x) * SENS * 1.4;
        entryPitch = null;
        cam.pitch = clamp(cam.pitch - (e.clientY - dragging.y) * SENS * 1.4, -1.35, 1.35);
        dragging.x = e.clientX; dragging.y = e.clientY;
      } else if (stick && e.pointerId === stick.id) {
        const dx = e.clientX - stick.x, dy = e.clientY - stick.y, l = Math.hypot(dx, dy), m = 52;
        stick.dx = (dx / Math.max(l, m)) * Math.min(l, m) / m;
        stick.dy = (dy / Math.max(l, m)) * Math.min(l, m) / m;
        if (ui.knob) ui.knob.style.transform = `translate(${stick.dx * m}px, ${stick.dy * m}px)`;
      } else if (lookTouch && e.pointerId === lookTouch.id) {
        cam.yaw += (e.clientX - lookTouch.x) * SENS * 2.2;
        entryPitch = null;
        cam.pitch = clamp(cam.pitch - (e.clientY - lookTouch.y) * SENS * 2.2, -1.3, 1.3);
        lookTouch.x = e.clientX; lookTouch.y = e.clientY;
      }
    });
    const endPointer = (e) => {
      const tapAt = (s) => Math.hypot(e.clientX - s.sx, e.clientY - s.sy) < 8 && performance.now() - s.t < 320;
      if (dragging && e.pointerType === "mouse") {
        if (!locked && tapAt(dragging)) pickAt(e.clientX, e.clientY);
        dragging = null;
      }
      if (stick && e.pointerId === stick.id) { if (tapAt(stick)) pickAt(e.clientX, e.clientY); stick = null; if (ui.stick) ui.stick.classList.remove("is-active"); if (ui.knob) ui.knob.style.transform = ""; }
      if (lookTouch && e.pointerId === lookTouch.id) { if (tapAt(lookTouch)) pickAt(e.clientX, e.clientY); lookTouch = null; }
    };
    canvas.addEventListener("pointerup", endPointer);
    canvas.addEventListener("pointercancel", endPointer);
    function placeStick(x, y) {
      if (!ui.stick) return;
      ui.stick.style.left = `${x}px`;
      ui.stick.style.top = `${y}px`;
      ui.stick.classList.add("is-active");
    }

    // ---------- the view ----------
    let cssW = 1, cssH = 1;
    function resize() {
      const r = canvas.getBoundingClientRect();
      cssW = Math.max(1, r.width); cssH = Math.max(1, r.height);
      let dpr = Math.min(devicePixelRatio || 1, 2);
      if (cssW * cssH * dpr * dpr > 3.6e6) dpr = Math.sqrt(3.6e6 / (cssW * cssH));
      const w = Math.max(1, Math.round(cssW * dpr)), h = Math.max(1, Math.round(cssH * dpr));
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      renderer.resize(w, h, level);
      wake(true);
    }
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);

    const proj = new Float32Array(16), view = new Float32Array(16), vp = new Float32Array(16);
    const lightView = new Float32Array(16), lightProj = new Float32Array(16);
    const block = new Float32Array(112);
    const counts = { splats: 0, sprites: 0, ribbon: 0 };
    const drawList = [];
    const look = { block, counts, beings: drawList, fieldA: 0, exposure: 1, time: 0, fade: 0, aspect: [1, 1], grade: [1, 1, 1], bloom: { threshold: 1.2, knee: 0.7, strength: 0.5 }, shadows: true };
    const I = renderer.inst;
    const set4 = (o, a, b, c, d) => { block[o] = a; block[o + 1] = b; block[o + 2] = c; block[o + 3] = d; };
    const set3 = (o, c, w) => set4(o, c[0], c[1], c[2], w);

    function splat(x, z, radius, shape, r, g, b, shade) {
      if (counts.splats >= MAX.splats) return;
      const o = counts.splats++ * 8, s = I.splats;
      s[o] = x; s[o + 1] = z; s[o + 2] = radius; s[o + 3] = shape; s[o + 4] = r; s[o + 5] = g; s[o + 6] = b; s[o + 7] = shade;
    }
    function sprite(x, y, z, size, r, g, b, hard) {
      if (counts.sprites >= MAX.sprites) return;
      const o = counts.sprites++ * 8, s = I.sprites;
      s[o] = x; s[o + 1] = y; s[o + 2] = z; s[o + 3] = size; s[o + 4] = r; s[o + 5] = g; s[o + 6] = b; s[o + 7] = hard;
    }
    function vertex(p, c, a, u, v) {
      if (counts.ribbon >= MAX.ribbon) return;
      const o = counts.ribbon++ * 9, s = I.ribbon;
      s[o] = p[0]; s[o + 1] = p[1]; s[o + 2] = p[2]; s[o + 3] = c[0]; s[o + 4] = c[1]; s[o + 5] = c[2]; s[o + 6] = a; s[o + 7] = u; s[o + 8] = v;
    }
    // A camera-facing strip through points, with a width and an alpha per point.
    function strip(points, widths, alphas, color, flow) {
      if (counts.ribbon + (points.length - 1) * 6 > MAX.ribbon) return;
      const eye = [cam.x, cam.y, cam.z];
      for (let i = 0; i < points.length - 1; i++) {
        const a = points[i], b = points[i + 1];
        const d = sub(b, a), side = cross(d, sub(a, eye));
        const l = len(side);
        if (l < 1e-6) continue;
        const s = scl(side, 1 / l);
        const ua = flow ? i / (points.length - 1) * flow : 0, ub = flow ? (i + 1) / (points.length - 1) * flow : 0;
        const a0 = sub(a, scl(s, widths[i])), a1 = add(a, scl(s, widths[i])), b0 = sub(b, scl(s, widths[i + 1])), b1 = add(b, scl(s, widths[i + 1]));
        vertex(a0, color, alphas[i], ua, -1); vertex(a1, color, alphas[i], ua, 1); vertex(b1, color, alphas[i + 1], ub, 1);
        vertex(a0, color, alphas[i], ua, -1); vertex(b1, color, alphas[i + 1], ub, 1); vertex(b0, color, alphas[i + 1], ub, -1);
      }
    }
    // A flat ring laid at a height around a point.
    function ring(x, y, z, r, width, color, alpha, segs = 36) {
      if (counts.ribbon + segs * 6 > MAX.ribbon) return;
      for (let i = 0; i < segs; i++) {
        const a0 = (i / segs) * TAU, a1 = ((i + 1) / segs) * TAU;
        const p = (a, rr) => [x + Math.cos(a) * rr, y, z + Math.sin(a) * rr];
        vertex(p(a0, r - width), color, alpha, 0, -1); vertex(p(a0, r + width), color, alpha, 0, 1); vertex(p(a1, r + width), color, alpha, 0, 1);
        vertex(p(a0, r - width), color, alpha, 0, -1); vertex(p(a1, r + width), color, alpha, 0, 1); vertex(p(a1, r - width), color, alpha, 0, -1);
      }
    }

    // ---------- one picture ----------
    let last = performance.now(), wall = 0, frameNo = 0, slowFrames = 0, sampleFrames = 0, readAt = 0, scheduled = false, visible = true, paused = REDUCED, fade = 0, target = null, targetSince = 0;
    function wake(once) {
      if (scheduled || clock === null) return;
      if (once || (!paused && visible)) { scheduled = true; requestAnimationFrame(draw); }
    }

    function sky(phase, season, light) {
      const sunY = 0.62 * Math.sin(phase) + 0.18 * Math.sin(season) + 0.2;
      const sun = norm([Math.cos(phase), sunY, 0.45 + 0.25 * Math.sin(phase)]);
      const mp = phase + Math.PI + 0.35;
      const moon = norm([Math.cos(mp) * 0.9, 0.62 * Math.sin(mp) + 0.22, -0.3 + 0.2 * Math.sin(mp)]);
      const h = sun[1];
      const day = smooth(-0.06, 0.32, h);
      const golden = smooth(-0.12, 0.04, h) * (1 - smooth(0.06, 0.34, h));
      const night = 1 - smooth(-0.2, 0.0, h);
      const sunI = 3.0 * smooth(-0.035, 0.1, h) * (0.55 + 0.45 * light);
      const sunCol = mixc([1.0, 0.42, 0.16], [1.0, 0.93, 0.84], smooth(0.02, 0.45, h));
      const moonI = 0.42 * night * smooth(0.0, 0.2, moon[1]);
      return { sun, moon, day, golden, night, sunI, sunCol, moonI, h };
    }

    const SEASONS = [
      { name: "spring", veg: [0.062, 0.13, 0.026], tip: [0.17, 0.28, 0.06], dry: 0, frost: 0, sky: [0.98, 1.02, 1.0] },
      { name: "summer", veg: [0.045, 0.1, 0.022], tip: [0.13, 0.22, 0.05], dry: 0.1, frost: 0, sky: [1.0, 1.0, 1.0] },
      { name: "autumn", veg: [0.12, 0.09, 0.025], tip: [0.36, 0.23, 0.06], dry: 0.85, frost: 0, sky: [1.08, 0.98, 0.86] },
      { name: "winter", veg: [0.07, 0.075, 0.06], tip: [0.26, 0.27, 0.23], dry: 0.4, frost: 0.75, sky: [0.9, 0.97, 1.1] },
    ];
    function seasonOf(s) {
      const a = (((s % TAU) + TAU) % TAU) / (Math.PI / 2);
      const i = Math.floor(a) % 4, j = (i + 1) % 4, k = smooth(0.25, 0.95, a - Math.floor(a));
      const A = SEASONS[i], B = SEASONS[j];
      return { name: k < 0.5 ? A.name : B.name, veg: mixc(A.veg, B.veg, k), tip: mixc(A.tip, B.tip, k), dry: lerp(A.dry, B.dry, k), frost: lerp(A.frost, B.frost, k), sky: mixc(A.sky, B.sky, k) };
    }
    const tinted = (c, t) => [c[0] * t[0], c[1] * t[1], c[2] * t[2]];

    function updateCamera(step, real) {
      if (mode === "walk") {
        lowerT = Math.min(lowerT + real / 1.1, 1);
        if (entryPitch) { cam.pitch = lerp(entryPitch.from, entryPitch.to, smooth(0, 1, lowerT)); if (lowerT >= 1) entryPitch = null; }
        let fx = 0, fz = 0;
        if (keys.has("KeyW") || keys.has("ArrowUp")) fz += 1;
        if (keys.has("KeyS") || keys.has("ArrowDown")) fz -= 1;
        if (keys.has("KeyD")) fx += 1;
        if (keys.has("KeyA")) fx -= 1;
        if (keys.has("ArrowLeft")) cam.yaw -= real * 1.9;
        if (keys.has("ArrowRight")) cam.yaw += real * 1.9;
        if (stick) { fx += stick.dx; fz -= stick.dy; }
        const run = keys.has("ShiftLeft") || keys.has("ShiftRight");
        const sp = (run ? 7.5 : 4.0);
        const l = Math.hypot(fx, fz);
        if (l > 1) { fx /= l; fz /= l; }
        const c = Math.cos(cam.yaw), s = Math.sin(cam.yaw);
        const tvx = (c * fz - s * fx) * sp, tvz = (s * fz + c * fx) * sp;
        const k = 1 - Math.exp(-real * 10);
        cam.vx += (tvx - cam.vx) * k; cam.vz += (tvz - cam.vz) * k;
        cam.x += cam.vx * real; cam.z += cam.vz * real;
        const moving = Math.hypot(cam.vx, cam.vz);
        cam.walkPhase += moving * real * 1.9;
        cam.bob = Math.sin(cam.walkPhase) * 0.035 * clamp(moving / 4, 0, 1);
        collide();
        const gy = groundY(cam.x, cam.z) + EYE + cam.bob;
        cam.y = lerp(cam.y, gy, lowerT < 1 ? 1 - Math.exp(-real * 4) : 1);
        cam.fov = lerp(cam.fov, isCoarse ? 1.15 : 1.2, 1 - Math.exp(-real * 3));
      } else if (pinnedView) {
        cam.x = pinnedView[0]; cam.z = pinnedView[1]; cam.yaw = pinnedView[2]; cam.pitch = pinnedView[3];
        cam.y = groundY(cam.x, cam.z) + pinnedView[4];
        cam.fov = pinnedView[5] || 0.92;
        return;
      } else {
        // The cinematic glide: a slow tour from one body to the next, kind after kind. The
        // camera drifts to a vantage that circles the subject, eases around tall bodies and
        // keeps the subject framed beside the copy.
        const dt = REDUCED && paused ? 0 : real;
        amb.t = (amb.t || 0) + dt;
        let S = tour.subject && live.has(tour.subject.id) ? tour.subject : null;
        if (!S || amb.t - tour.since > tour.span) {
          S = chooseSubject(S);
          tour.subject = S; tour.since = amb.t; tour.span = 13 + 5 * random();
          if (S) {
            // Stand on the side the light comes from, so the subject is lit, a little off-axis.
            tour.turn = random() < 0.5 ? -1 : 1;
            const lit = Math.atan2(world.lightDir[2], world.lightDir[0]) + 0.75 * tour.turn;
            const here = Math.atan2(amb.z - S.z, amb.x - S.x);
            tour.orbit = here + wrap(lit - here) * 0.85;
          }
        }
        if (S && dt > 0) {
          const h = S.mesh.body.h * S.scale, r = S.mesh.body.rAll * S.scale;
          tour.orbit += dt * 0.05 * tour.turn;
          const dist = clamp(3.5 + r * 1.5 + h * 0.85, 5, 30) * framing().far;
          const vx = clamp(S.x + Math.cos(tour.orbit) * dist, -56, 56), vz = clamp(S.z + Math.sin(tour.orbit) * dist, -56, 56);
          let ax = (vx - amb.x) * 0.35 - amb.vx * 1.1, az = (vz - amb.z) * 0.35 - amb.vz * 1.1;
          for (const P of live.values()) {
            if (P === S) continue;
            const dx = amb.x - P.x, dz = amb.z - P.z, d = Math.hypot(dx, dz);
            const rr = P.mesh.body.rAll * P.scale + 2.2;
            if (d < rr && d > 1e-3) { const f = ((rr - d) / rr) * 4; ax += (dx / d) * f; az += (dz / d) * f; }
          }
          {
            const dx = amb.x - S.x, dz = amb.z - S.z, d = Math.hypot(dx, dz), rr = r + 2.5;
            if (d < rr && d > 1e-3) { const f = ((rr - d) / rr) * 6; ax += (dx / d) * f; az += (dz / d) * f; }
          }
          amb.vx += ax * dt; amb.vz += az * dt;
          const v = Math.hypot(amb.vx, amb.vz), vmax = 3.2;
          if (v > vmax) { amb.vx *= vmax / v; amb.vz *= vmax / v; }
          amb.x = clamp(amb.x + amb.vx * dt, -57, 57); amb.z = clamp(amb.z + amb.vz * dt, -57, 57);
          const d = Math.hypot(S.x - amb.x, S.z - amb.z);
          const side = framing().side;
          const want = Math.atan2(S.z - amb.z, S.x - amb.x) - side;
          amb.yaw = lerpAngle(amb.yaw, want, 1 - Math.exp(-dt * 0.9));
          amb.h = lerp(amb.h, clamp(1.5 + h * 0.42, 2.0, 7.5), 1 - Math.exp(-dt * 0.5));
          const lift = framing().lift;
          const pitchWant = Math.atan2(S.y + h * 0.42 - (groundY(amb.x, amb.z) + amb.h), Math.max(d, 1)) + lift;
          amb.pitch = lerp(amb.pitch, clamp(pitchWant, -0.45, 0.35), 1 - Math.exp(-dt * 0.9));
        }
        const k = REDUCED && paused && frameNo <= 2 ? 1 : 1 - Math.exp(-real * 1.5);
        cam.x = lerp(cam.x, amb.x, k); cam.z = lerp(cam.z, amb.z, k);
        cam.yaw = lerpAngle(cam.yaw, amb.yaw, k); cam.pitch = lerp(cam.pitch, amb.pitch, k);
        cam.y = lerp(cam.y, groundY(cam.x, cam.z) + amb.h, k);
        cam.fov = lerp(cam.fov, 0.92, k);
        cam.vx = amb.vx; cam.vz = amb.vz;
      }
    }

    // The visitor's own steps bump softly off bodies and stay inside the world.
    function collide() {
      for (const P of live.values()) {
        const r = P.mesh.body.r * P.scale + 0.38;
        const dx = cam.x - P.x, dz = cam.z - P.z, d = Math.hypot(dx, dz);
        if (d < r && d > 1e-4) { const push = (r - d) * 0.6; cam.x += (dx / d) * push; cam.z += (dz / d) * push; }
      }
      const lim = 57.5;
      if (Math.abs(cam.x) > lim) cam.x = Math.sign(cam.x) * lerp(Math.abs(cam.x), lim, 0.35);
      if (Math.abs(cam.z) > lim) cam.z = Math.sign(cam.z) * lerp(Math.abs(cam.z), lim, 0.35);
      cam.x = clamp(cam.x, -59, 59); cam.z = clamp(cam.z, -59, 59);
    }

    // The being under a ray, approximated by an upright cylinder per body.
    function pickRay(ox, oy, oz, dx, dy, dz, maxD = 70) {
      let best = null, bestT = maxD;
      for (const P of live.values()) {
        const r = Math.max(P.mesh.body.r, 0.35) * P.scale * 1.05, h = P.mesh.body.h * P.scale;
        const px = ox - P.x, pz = oz - P.z;
        const a = dx * dx + dz * dz, b = 2 * (px * dx + pz * dz), c = px * px + pz * pz - r * r;
        if (a < 1e-9) continue;
        const disc = b * b - 4 * a * c;
        if (disc < 0) continue;
        const sq = Math.sqrt(disc);
        for (const t of [(-b - sq) / (2 * a), (-b + sq) / (2 * a)]) {
          if (t < 0.2 || t > bestT) continue;
          const y = oy + dy * t - P.y;
          if (y >= -0.2 && y <= h + 0.2) { bestT = t; best = P; break; }
        }
      }
      return best;
    }
    function viewRay(sx, sy) {
      const c = Math.cos(cam.pitch);
      const f = [Math.cos(cam.yaw) * c, Math.sin(cam.pitch), Math.sin(cam.yaw) * c];
      const right = norm(cross(f, [0, 1, 0])), up = cross(right, f);
      const t = Math.tan((cam.vfov || cam.fov) / 2), aspect = cssW / cssH;
      return norm(add(f, add(scl(right, sx * t * aspect), scl(up, sy * t))));
    }
    function pickAt(clientX, clientY) {
      const r = canvas.getBoundingClientRect();
      const sx = ((clientX - r.left) / r.width) * 2 - 1, sy = 1 - ((clientY - r.top) / r.height) * 2;
      const d = viewRay(sx, sy);
      const P = pickRay(cam.x, cam.y, cam.z, d[0], d[1], d[2]);
      if (P) { pinned = P.id; pinnedUntil = performance.now() + 8000; }
    }

    let drawMs = 0;
    function draw(now) {
      const t0 = performance.now();
      drawInner(now);
      drawMs = performance.now() - t0;
    }
    function drawInner(now) {
      scheduled = false;
      const raw = Math.min((now - last) / 1000, 0.6);
      const real = Math.min(raw, 0.25);
      last = now;
      if (clock === null || frames.length < 2) return;
      const running = !paused && visible;
      if (running || mode === "walk") wake();
      if (running && pinnedQuality < 0 && level < QUALITY.length - 1 && document.visibilityState === "visible") {
        sampleFrames++;
        if (real > 0.026) slowFrames++;
        if (sampleFrames >= 90) {
          if (slowFrames > 50) { level++; renderer.resize(canvas.width, canvas.height, level); }
          sampleFrames = slowFrames = 0;
        }
      }
      const step = running ? Math.min(real * speed, 0.5) : 0;
      if (running) { wall += real; clock = Math.min(clock + step, frames[frames.length - 1].t); }
      while (frames.length > 3 && frames[1].t <= clock - 1.5 && frames[1].t <= delivered) frames.shift();
      if (running && !pending && !failed && frames[frames.length - 1].t - clock < 1.6) ask("more");
      let i = 0;
      while (i < frames.length - 2 && frames[i + 1].t <= clock) i++;
      if (frames[i + 1] !== segB || frames[i] !== segA) enter(i);
      const A = segA, B = segB;
      const k = clamp((clock - A.t) / Math.max(B.t - A.t, 1e-6), 0, 1);
      frameNo++;
      fade = REDUCED && paused ? 1 : Math.min(fade + real * 0.8, 1);
      counts.splats = counts.sprites = counts.ribbon = 0;
      drawList.length = 0;

      // Sky and season.
      const light = lerp(A.light, B.light, k);
      const phase = lerp(A.phase, B.phase, k), season = lerp(A.season, B.season, k);
      const S = sky(phase, season, light);
      const SE = seasonOf(season);
      world.lightDir = S.h > -0.035 ? S.sun : S.moon;

      // The visitor's own steps keep their pace on a slow device; the world's time does not jump.
      updateCamera(step, mode === "walk" ? raw : running ? real : 0);

      // Camera.
      const aspect = cssW / cssH;
      cam.vfov = aspect >= 1 ? cam.fov : Math.min(2 * Math.atan((Math.tan(cam.fov / 2) / aspect) * 0.72), 1.8);
      perspective(proj, cam.vfov, aspect, 0.08, 3400);
      const cp = Math.cos(cam.pitch);
      const eye = [cam.x, cam.y, cam.z];
      const fwd = [Math.cos(cam.yaw) * cp, Math.sin(cam.pitch), Math.sin(cam.yaw) * cp];
      lookAt(view, eye, add(eye, fwd), [0, 1, 0]);
      multiply(vp, proj, view);
      block.set(vp, 0);
      invert(block.subarray(16, 32), vp);

      // The key light and its shadow map.
      let key = S.sun, keyI = S.sunI, keyCol = S.sunCol;
      if (S.h < -0.035) { key = S.moon; keyI = S.moonI; keyCol = [0.55, 0.68, 1.0]; }
      const kd = norm([key[0], Math.max(key[1], 0.12), key[2]]);
      lookAt(lightView, scl(kd, 260), [0, 0, 0], Math.abs(kd[1]) > 0.98 ? [1, 0, 0] : [0, 1, 0]);
      let lx0 = Infinity, lx1 = -Infinity, ly0 = Infinity, ly1 = -Infinity, lz0 = Infinity, lz1 = -Infinity;
      for (const cx of [-63, 63]) for (const cy of [-2, 34]) for (const cz of [-63, 63]) {
        const p = xf(lightView, [cx, cy, cz]);
        lx0 = Math.min(lx0, p[0]); lx1 = Math.max(lx1, p[0]); ly0 = Math.min(ly0, p[1]); ly1 = Math.max(ly1, p[1]); lz0 = Math.min(lz0, p[2]); lz1 = Math.max(lz1, p[2]);
      }
      ortho(lightProj, lx0, lx1, ly0, ly1, -lz1 - 1, -lz0 + 1);
      multiply(block.subarray(32, 48), lightProj, lightView);
      look.shadows = keyI > 0.02;

      set4(48, cam.x, cam.y, cam.z, wall);
      set3(52, S.sun, S.day);
      set3(56, mulc(S.sunCol, S.sunI), 0);
      set3(60, S.moon, S.night);
      set3(64, kd, look.shadows ? 0.92 : 0);
      set3(68, mulc(keyCol, keyI), 0);
      const summer = Math.sin(season);
      set3(72, tinted(mixc([0.0025, 0.004, 0.011], [0.032 - 0.008 * summer, 0.11, 0.4], S.day), SE.sky), S.night);
      const horizon = add(tinted(mixc([0.012, 0.018, 0.035], [0.46, 0.58, 0.72], S.day), SE.sky), mulc([0.75, 0.32, 0.12], S.golden * 0.75));
      set3(76, horizon, lerp(0.0024, 0.00105, S.day) + S.golden * 0.0006 + SE.frost * 0.0005);
      set3(80, mulc([1.0, 0.42, 0.16], S.golden * 0.85), season);
      set3(84, add(mixc([0.016, 0.022, 0.042], [0.24, 0.32, 0.46], S.day), mulc([0.3, 0.16, 0.1], S.golden * 0.4)), k);
      set3(88, mixc([0.008, 0.009, 0.012], [0.11, 0.1, 0.075], S.day), light);
      set3(92, SE.veg, SE.dry);
      set3(96, SE.tip, SE.frost);
      const windA = 0.6 + Math.sin(wall * 0.05) * 0.5;
      set4(100, Math.cos(windA), Math.sin(windA), 0.3 + 0.16 * Math.sin(wall * 0.31) + 0.08 * Math.sin(wall * 0.77), wall);
      set4(104, view[0], view[4], view[8], 0);
      set4(108, view[1], view[5], view[9], 0);

      look.fieldA = fieldA;
      look.exposure = lerp(2.4, 1.12, S.day) * (0.9 + 0.1 * smooth(0, 0.3, light));
      look.time = wall;
      look.fade = easeInOut(fade);
      look.aspect[0] = aspect > 1 ? 1.1 : aspect * 1.1; look.aspect[1] = aspect > 1 ? 1.1 / aspect : 1.1;
      look.grade = add(mixc([0.86, 0.94, 1.12], [1.0, 1.0, 1.0], S.day), mulc([0.05, 0.0, -0.06], S.golden));
      look.bloom.threshold = lerp(0.9, 1.4, S.day);
      look.bloom.strength = lerp(0.75, 0.42, S.day);

      // Bodies.
      const sunLocal = (heading) => {
        const c = Math.cos(-heading), s = Math.sin(-heading);
        const d = S.h > 0.02 ? S.sun : [0, 1, 0];
        const t = norm([c * d[0] - s * d[2], Math.max(d[1], 0.0) + 0.35, s * d[0] + c * d[2]]);
        return t;
      };
      const vis = visitorModel();
      const shadowStrength = 0.55 * S.day + 0.35 * S.night;
      for (const b of B.beings) {
        const P = live.get(b.id);
        if (!P) continue;
        const ia = indexA.get(b.id);
        const a = ia === undefined ? null : A.beings[ia];
        const bx = b.x * UNIT, bz = b.z * UNIT;
        const x = a ? lerp(a.x * UNIT, bx, k) : bx, z = a ? lerp(a.z * UNIT, bz, k) : bz;
        const heading = a ? lerpAngle(a.heading, b.heading, k) : b.heading;
        const energy = a ? lerp(a.energy, b.energy, k) : b.energy;
        const age = a ? lerp(a.age, b.age, k) : b.age;
        const moved = Math.hypot(x - P.x, z - P.z);
        if (running && step > 0) {
          const sp = moved / Math.max(step, 1e-4);
          P.speed = lerp(P.speed, Math.min(sp, 12), 1 - Math.exp(-real * 6));
          P.walk += (moved / Math.max(P.mesh.body.stride * P.scale, 0.2)) * Math.PI;
          P.odo += moved;
          P.pulse *= Math.exp(-real * 2.6);
          P.bite *= Math.exp(-real * 2);
          const feedingNow = clock - P.feeding < 0.35;
          P.lunge = lerp(P.lunge, feedingNow ? 0.6 + 0.4 * Math.sin(wall * 9 + P.id) : 0, 1 - Math.exp(-real * 8));
          P.jaw = lerp(P.jaw, feedingNow ? 0.6 + 0.4 * Math.sin(wall * 11) : clamp(P.bite / 0.006, 0, 1) * (0.5 + 0.5 * Math.sin(wall * 7 + P.id)) * 0.6, 1 - Math.exp(-real * 10));
        }
        P.x = x; P.z = z;
        P.heading = Number.isFinite(P.heading) ? lerpAngle(P.heading, heading, 1 - Math.exp(-real * 12)) : heading;
        P.gait = clamp(P.speed / 1.6, 0, 1);
        P.y = groundY(x, z);
        const grow = 0.74 + 0.26 * smooth(0, 12, age);
        const sinceBorn = clock - P.born;
        const pop = sinceBorn < 1.4 ? 0.2 + 0.8 * easeOutBack(clamp(sinceBorn / 1.4, 0, 1)) : 1;
        P.scale = grow * pop;
        const cap = Math.max(b.traits.capacity, 1e-3);
        const charge = clamp(energy / cap, 0, 1);
        // Eyes see the visitor within one and a half times their sight, as the spec says.
        const sees = b.traits.sense > 0.1 && Math.hypot(b.x - vis.x, b.z - vis.z) < b.traits.sense * 1.5;
        const to = [cam.x - x, cam.y - (P.y + P.mesh.body.h * P.scale * 0.6), cam.z - z];
        const c = Math.cos(-P.heading), s = Math.sin(-P.heading);
        const tl = norm([c * to[0] - s * to[2], to[1], s * to[0] + c * to[2]]);
        P.lookAmt = lerp(P.lookAmt, sees ? 1 : 0, 1 - Math.exp(-real * 3));
        if (sees) P.look = tl;
        P.seen = sees;
        const highlight = target === P ? 1 : 0;
        P.highlight = lerp(P.highlight, highlight, 1 - Math.exp(-real * 8));
        P.i0[0] = x; P.i0[1] = P.y; P.i0[2] = z; P.i0[3] = P.heading;
        P.i1[0] = P.scale; P.i1[1] = P.walk; P.i1[2] = P.gait; P.i1[3] = P.odo / Math.max(P.scale, 0.2);
        P.i2[0] = clamp(charge, 0, 1); P.i2[1] = charge; P.i2[2] = sinceBorn < 2.5 ? Math.pow(1 - sinceBorn / 2.5, 2) * 1.2 : 0; P.i2[3] = P.pulse;
        P.i3[0] = 0; P.i3[1] = 0; P.i3[2] = P.jaw; P.i3[3] = P.lunge;
        P.i4[0] = P.look[0]; P.i4[1] = P.look[1]; P.i4[2] = P.look[2]; P.i4[3] = P.lookAmt;
        const sl = sunLocal(P.heading);
        P.i5[0] = sl[0]; P.i5[1] = sl[1]; P.i5[2] = sl[2]; P.i5[3] = P.mesh.body.bob;
        P.tint[0] = P.pulseCol[0] * 1.5; P.tint[1] = P.pulseCol[1] * 1.5; P.tint[2] = P.pulseCol[2] * 1.5; P.tint[3] = P.highlight;
        P.top = P.y + P.mesh.body.h * P.scale;
        P.mid = P.y + P.mesh.body.h * P.scale * 0.5;
        // Energy in and out: light on its panels and the ground it grazes flow in along its
        // conduits; its upkeep leaves it as a faint warm haze.
        const solarRate = S.h > 0 ? b.traits.solar * light * 0.05 : 0;
        const intake = P.grazeRate + solarRate;
        P.flow[0] = clamp(Math.sqrt(intake / 0.09), 0, 1);
        P.flow[1] = clamp(b.gain / 0.03, -1, 1);
        if (running && step > 0) {
          const panels = P.mesh.body.panels;
          if (panels.length && solarRate > 0.002 && S.h > 0.04) {
            P.solarAt += solarRate * step * 70;
            while (P.solarAt >= 1) {
              P.solarAt -= 1;
              const ai = panels[Math.floor(random() * panels.length)];
              const p = anchorPoint(P, ai), dd = 7 + random() * 6;
              spawn(KIND.toAnchor, p[0] + S.sun[0] * dd + (random() - 0.5) * 1.2, p[1] + S.sun[1] * dd, p[2] + S.sun[2] * dd + (random() - 0.5) * 1.2, p[0], p[1], p[2], b.id, 1.0 + random() * 0.4, 0, 0.06, COLOR.sun, 2.4, 0, ai);
            }
          }
          P.upkeepAt += b.traits.upkeep * step * 22;
          while (P.upkeepAt >= 1) {
            P.upkeepAt -= 1;
            const p = toWorld(P, P.mesh.body.hub), a = random() * TAU;
            const col = b.genome.core === "crystal" ? P.glow : COLOR.upkeep;
            spawn(KIND.rise, p[0] + Math.cos(a) * 0.2, p[1], p[2] + Math.sin(a) * 0.2, p[0] + Math.cos(a) * 0.6, p[1] + 1.2 + random() * 0.8, p[2] + Math.sin(a) * 0.6, 0, 1.4 + random() * 0.6, 0, 0.045, col, 0.9, 0);
          }
        }
        drawList.push(P);
        const r = P.mesh.body.r * P.scale;
        splat(x, z, r * 1.35 + 0.4, 2, 0, 0, 0, 0.55 * (0.4 + 0.6 * shadowStrength));
        if (b.genome.core === "crystal" || b.genome.core === "mechanic") {
          const gk = (b.genome.core === "crystal" ? 0.16 : 0.06) * (0.25 + 0.75 * charge) * (0.2 + S.night);
          splat(x, z, r * 2.4 + 2, 0, P.glow[0] * gk, P.glow[1] * gk, P.glow[2] * gk, 0);
        }
        if (sinceBorn < 3) { const f = Math.pow(1 - sinceBorn / 3, 2); splat(x, z, 3 + r * 2, 0, 0.5 * f, 0.4 * f, 0.25 * f, 0); }
      }
      for (let g = ghosts.length - 1; g >= 0; g--) {
        const h = ghosts[g], age = clock - h.t0, life = h.killed ? 1.8 : 3.2;
        if (age > life) { h.P.mesh.refs--; ghosts.splice(g, 1); continue; }
        const s = clamp(age / life, 0, 1), P = h.P;
        P.i3[0] = s; P.i3[1] = P.mesh.body.h * P.scale * 0.35 * s * s; P.i3[2] = h.killed ? 1 : 0.2; P.i3[3] = 0;
        P.i1[2] = 0; P.i2[0] = (1 - s) * 0.4; P.i2[1] = 0; P.i2[2] = 0; P.i2[3] = 0; P.i4[3] = 0; P.tint[3] = 0;
        drawList.push(P);
        splat(h.x, h.z, P.mesh.body.r * P.scale * 1.3 + 0.4, 2, 0, 0, 0, 0.5 * (1 - s));
        if (running && random() < 0.5) {
          const a = random() * TAU, rr = P.mesh.body.r * P.scale * random();
          spawn(KIND.rise, h.x + Math.cos(a) * rr, P.y + P.mesh.body.h * P.scale * random() * (1 - s), h.z + Math.sin(a) * rr, h.x + Math.cos(a) * rr * 1.5, P.y + 1.5 + random() * 2, h.z + Math.sin(a) * rr * 1.5, 0, 1.2, 0, 0.04, P.glow, 1.2 * (1 - s), 0);
        }
      }

      if (running) for (const key in activity) activity[key] *= Math.exp(-real * 1.4);
      activity.light = Math.max(activity.light, light);
      let seenBy = 0;
      for (const P of live.values()) if (P.seen) seenBy++;
      activity.seen = Math.max(activity.seen, Math.min(1, seenBy * 0.35));
      world.seenBy = seenBy;
      world.light = light;

      // The target of the inspector: what the visitor looks at, or what they tapped.
      if (mode === "walk") {
        let T = null;
        if (pinned !== null && performance.now() < pinnedUntil) T = live.get(pinned) || null;
        if (!T) {
          pinned = null;
          const d = viewRay(0, 0);
          const hit = pickRay(cam.x, cam.y, cam.z, d[0], d[1], d[2]);
          if (hit) { target = hit; targetSince = now; }
          else if (target && (now - targetSince > 1200 || !live.has(target.id))) target = null;
        } else target = T;
      } else target = null;

      // Births: a glow and a fading line to each parent.
      for (let n = births.length - 1; n >= 0; n--) {
        const e = births[n], age = clock - e.t0;
        if (age > 6) { births.splice(n, 1); continue; }
        const C = live.get(e.id);
        if (!C) continue;
        const f = age < 0.4 ? age / 0.4 : Math.pow(1 - (age - 0.4) / 5.6, 1.5);
        for (const pid of e.parents) {
          const Pp = live.get(pid);
          if (!Pp) continue;
          const a = [C.x, C.mid, C.z], b = [Pp.x, Pp.mid, Pp.z];
          const dist = Math.hypot(b[0] - a[0], b[2] - a[2]);
          const pts = [], ws = [], as = [];
          for (let q = 0; q <= 16; q++) {
            const t = q / 16;
            pts.push([lerp(a[0], b[0], t), lerp(a[1], b[1], t) + Math.sin(Math.PI * t) * (0.8 + dist * 0.25), lerp(a[2], b[2], t)]);
            ws.push(0.05 + 0.03 * Math.sin(Math.PI * t)); as.push(f * 1.6);
          }
          strip(pts, ws, as, COLOR.birth, 3);
        }
        if (age < 1.2) { const g = 1 - age / 1.2; sprite(C.x, C.mid, C.z, 1.2 + age * 3, 3 * g, 2.6 * g, 1.6 * g, 0); }
        ring(C.x, C.y + 0.06, C.z, 0.6 + age * 2.2, 0.06, COLOR.birth, f * 1.2);
      }
      // Newcomers: a column of light from the sky and a ring where they land.
      for (let n = arrivals.length - 1; n >= 0; n--) {
        const e = arrivals[n], age = clock - e.t0;
        if (age > 4) { arrivals.splice(n, 1); continue; }
        const f = age < 0.3 ? age / 0.3 : Math.pow(1 - (age - 0.3) / 3.7, 2);
        const y0 = groundY(e.x, e.z);
        // A column seen from close by would fill the view: thinner and dimmer up close.
        const near = smooth(1.5, 12, Math.hypot(e.x - cam.x, e.z - cam.z));
        const fc = f * (0.22 + 0.78 * near), wc = 0.2 + 0.3 * near;
        strip([[e.x, y0, e.z], [e.x, y0 + 12, e.z], [e.x, y0 + 40, e.z]], [wc, wc * 0.7, 0.05], [fc * 1.4, fc * 0.6, 0], e.mine ? COLOR.planted : COLOR.newcomer, 0);
        ring(e.x, y0 + 0.06, e.z, 1 + age * 2.5, 0.08, e.mine ? COLOR.planted : COLOR.newcomer, f * 1.5);
        splat(e.x, e.z, 5, 0, 0.6 * f, 0.9 * f, 1.2 * f, 0);
      }
      // Requested plantings still on their way.
      for (const m of plantMarks) {
        const x = m.x * UNIT, z = m.z * UNIT, y0 = groundY(x, z);
        const p = 0.5 + 0.5 * Math.sin(wall * 5);
        ring(x, y0 + 0.05, z, 0.7 + 0.15 * p, 0.05, COLOR.planted, 1.2);
        splat(x, z, 2, 1, 0.3 * p, 0.6 * p, 0.45 * p, 0);
      }
      // Tuning: a ring that rises off the body, green when the last change was kept, amber when undone.
      for (let n = pulses.length - 1; n >= 0; n--) {
        const e = pulses[n], age = clock - e.t0;
        if (age > 1.4) { pulses.splice(n, 1); continue; }
        const P = live.get(e.id);
        if (!P) continue;
        const f = 1 - age / 1.4;
        ring(P.x, P.top + 0.2 + age * 0.7, P.z, P.mesh.body.r * P.scale * 0.6 + 0.2 + age * 0.5, 0.03 + 0.02 * f, e.color, f * f * 1.6, 28);
      }
      // Who feeds on whom: a beam from the prey to the hunter's jaw while it drains it.
      for (const [, fd] of feeds) {
        const age = clock - fd.t;
        if (age > 0.45 || age < -0.25) continue;
        const H = live.get(fd.hunter), Q = live.get(fd.prey);
        if (!H || !Q) continue;
        const a = anchorPoint(Q, anchorOf(Q, ["body", "battery", "shell"])), b = anchorPoint(H, anchorOf(H, ["jaw", "body"]));
        const f = 1 - clamp(age / 0.45, 0, 1);
        const pts = [], ws = [], as = [];
        for (let q = 0; q <= 12; q++) {
          const t = q / 12;
          pts.push([lerp(a[0], b[0], t), lerp(a[1], b[1], t) + Math.sin(Math.PI * t) * 0.35, lerp(a[2], b[2], t)]);
          ws.push(0.05 + 0.04 * Math.sin(Math.PI * t)); as.push(f * (0.7 + Math.min(fd.amount * 15, 0.8)));
        }
        strip(pts, ws, as, COLOR.drain, 4);
        sprite(a[0], a[1], a[2], 0.3, 0.7 * f, 0.14 * f, 0.17 * f, 0);
      }

      // Billboards that face the camera: the splice of a birth and the dial of a trial.
      const camR = [view[0], view[4], view[8]], camU = [view[1], view[5], view[9]];
      const bb = (c, x, y) => [c[0] + camR[0] * x + camU[0] * y, c[1] + camR[1] * x + camU[1] * y, c[2] + camR[2] * x + camU[2] * y];
      const arcBB = (c, r, a0, a1, w, col, alpha) => {
        const n = Math.max(2, Math.ceil(48 * Math.abs(a1 - a0) / TAU));
        const pts = [], ws = [], as = [];
        for (let i = 0; i <= n; i++) { const a = lerp(a0, a1, i / n); pts.push(bb(c, Math.cos(a) * r, Math.sin(a) * r)); ws.push(w); as.push(alpha); }
        strip(pts, ws, as, col, 0);
      };
      const dot3 = (p, color, size, k2) => sprite(p[0], p[1], p[2], size, color[0] * k2, color[1] * k2, color[2] * k2, 1);
      // A birth: the parents' organ rows meet over the child, front organs of one and back organs
      // of the other spliced into the child's row; mutated organs get a halo.
      for (let n = splices.length - 1; n >= 0; n--) {
        const e = splices[n], age = clock - e.t0;
        if (age > 6.5) { splices.splice(n, 1); continue; }
        const C = live.get(e.id);
        if (!C) continue;
        const f = smooth(0, 0.5, age) * (1 - smooth(5, 6.5, age));
        const sz = clamp(Math.hypot(C.x - cam.x, C.z - cam.z) * 0.085, 0.8, 3.2);
        const centre = [C.x, C.top + 0.45 * sz + 0.3, C.z];
        const spacing = 0.32 * sz;
        const nA = e.A.length, nB = e.B.length, nC = e.C.length;
        const dx = Math.max(nA, nB) * spacing * 0.5 + 0.3 * sz;
        const at = (row, i) => (row === 0 ? bb(centre, -dx + (i - (nA - 1) / 2) * spacing, 1.05 * sz) : row === 1 ? bb(centre, dx + (i - (nB - 1) / 2) * spacing, 1.05 * sz) : bb(centre, (i - (nC - 1) / 2) * spacing, 0));
        const organDot = (s, p, k2) => dot3(p, ORGAN_COLOR[s.organ] || [1, 1, 1], 0.17 * sz * (0.6 + 0.8 * s.size), 3.2 * k2);
        e.A.forEach((s, i) => organDot(s, at(0, i), f * (e.from.some((m) => m.row === 0 && m.i === i) ? 1 : 0.3)));
        e.B.forEach((s, i) => organDot(s, at(1, i), f * (e.from.some((m) => m.row === 1 && m.i === i) ? 1 : 0.3)));
        const grow = smooth(0.5, 1.8, age);
        e.C.forEach((s, i) => {
          const pc = at(2, i), src = e.from[i], ps = at(src.row, src.i);
          const tip = [lerp(ps[0], pc[0], grow), lerp(ps[1], pc[1], grow), lerp(ps[2], pc[2], grow)];
          strip([ps, tip], [0.02 * sz, 0.02 * sz], [f * 1.6, f * 1.6], src.row === 0 ? [1.0, 0.8, 0.5] : [0.5, 0.8, 1.0], 0);
          if (grow > 0.85) {
            organDot(s, pc, f);
            if (e.mutated[i]) dot3(pc, [1.0, 0.35, 0.95], 0.3 * sz, f * 1.3 * (0.7 + 0.3 * Math.sin(wall * 6)));
          }
        });
      }
      // The trial of the being in view: a dial over it. The ring fills through the trial's five
      // seconds; the drive it is trying lights up with an arrow for more or less; the bar in the
      // middle is its gain now against the gain before the trial.
      const dialP = mode === "walk" ? target : !BACKGROUND && tour.subject && live.has(tour.subject.id) ? tour.subject : null;
      if (dialP && live.has(dialP.id) && dialP.data.trial) {
        const tr = dialP.data.trial, bd = dialP.data;
        const sz = clamp(Math.hypot(dialP.x - cam.x, dialP.z - cam.z) * 0.045, 0.45, 2.2);
        const c = [dialP.x, dialP.top + 0.6 * sz + 0.25, dialP.z];
        const R = 0.42 * sz;
        const prog = clamp((B.t - tr.started) / 5, 0, 1);
        arcBB(c, R, 0, TAU, 0.014 * sz, [0.55, 0.65, 0.8], 0.6);
        arcBB(c, R, Math.PI / 2, Math.PI / 2 - prog * TAU, 0.032 * sz, [0.45, 1.0, 0.8], 1.8);
        for (let gi = 0; gi < 4; gi++) {
          const a = Math.PI / 2 - Math.PI / 4 - gi * (Math.PI / 2);
          const p = bb(c, Math.cos(a) * R * 1.32, Math.sin(a) * R * 1.32);
          const active = gi === tr.gene;
          dot3(p, GENE_COLOR[gi], active ? 0.16 * sz : 0.07 * sz, active ? 3.2 : 0.9);
          if (active) {
            const sgn = tr.delta >= 0 ? 1 : -1, ox = Math.cos(a) * R * 1.32, oy = Math.sin(a) * R * 1.32 + 0.16 * sz * sgn;
            strip([bb(c, ox - 0.07 * sz, oy - 0.05 * sz * sgn), bb(c, ox, oy + 0.03 * sz * sgn), bb(c, ox + 0.07 * sz, oy - 0.05 * sz * sgn)], [0.014 * sz, 0.014 * sz, 0.014 * sz], [2, 2, 2], GENE_COLOR[gi], 0);
          }
        }
        const diff = bd.gain - tr.baseline;
        const xN = clamp(diff / 0.02, -1, 1) * R * 0.72;
        strip([bb(c, -R * 0.72, 0), bb(c, R * 0.72, 0)], [0.007 * sz, 0.007 * sz], [0.5, 0.5], [0.6, 0.7, 0.85], 0);
        strip([bb(c, 0, -0.09 * sz), bb(c, 0, 0.09 * sz)], [0.01 * sz, 0.01 * sz], [1.2, 1.2], [0.9, 0.95, 1.0], 0);
        if (Math.abs(xN) > 1e-3) strip([bb(c, 0, 0), bb(c, xN, 0)], [0.03 * sz, 0.03 * sz], [1.6, 1.6], diff > 0 ? COLOR.kept : COLOR.undone, 0);
        const np = bb(c, xN, 0);
        dot3(np, diff > 0 ? COLOR.kept : COLOR.undone, 0.12 * sz, 2.6);
      }

      // Dropped matter: a warm stain that sinks into the soil.
      for (let n = stains.length - 1; n >= 0; n--) {
        const e = stains[n], age = clock - e.t0;
        if (age > 9) { stains.splice(n, 1); continue; }
        const f = Math.sin(Math.PI * clamp(age / 9, 0, 1)) * (1 - age / 9);
        splat(e.x, e.z, e.r, 0, 0.5 * f, 0.22 * f, 0.06 * f, 0.15 * f);
      }
      for (let n = bursts.length - 1; n >= 0; n--) {
        const e = bursts[n], age = clock - e.t0;
        if (age > 1.5) { bursts.splice(n, 1); continue; }
        const f = 1 - age / 1.5;
        splat(e.x, e.z, 1 + age * 5, 1, 1.4 * f * f, 0.3 * f * f, 0.25 * f * f, 0);
      }
      // Eyes glow on the ground at night; the visitor's own glow.
      if (S.night > 0.1 && mode === "walk") splat(cam.x, cam.z, 3.2, 0, 0.05 * S.night, 0.06 * S.night, 0.08 * S.night, 0);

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
        let x, y, z, fadeP;
        if (kind === KIND.spark) {
          x = particles[q] + particles[q + 3] * age;
          y = particles[q + 1] + particles[q + 4] * age - 4.5 * age * age;
          z = particles[q + 2] + particles[q + 5] * age;
          fadeP = (1 - s) * (1 - s);
        } else {
          if (kind === KIND.toBeing || kind === KIND.drain) {
            const T = live.get(particles[q + 13]);
            if (T) { particles[q + 3] = T.x; particles[q + 4] = T.mid; particles[q + 5] = T.z; }
          } else if (kind === KIND.toAnchor) {
            const T = live.get(particles[q + 13]);
            if (T) { const p = anchorPoint(T, particles[q + 15]); particles[q + 3] = p[0]; particles[q + 4] = p[1]; particles[q + 5] = p[2]; }
          }
          const e = kind === KIND.sink ? s * s : kind === KIND.rise ? 1 - Math.pow(1 - s, 2) : easeInOut(s);
          const arc = particles[q + 14] * Math.sin(Math.PI * s);
          x = lerp(particles[q], particles[q + 3], e);
          y = lerp(particles[q + 1], particles[q + 4], e) + arc;
          z = lerp(particles[q + 2], particles[q + 5], e);
          fadeP = smooth(0, 0.12, s) * (1 - smooth(0.75, 1, s));
        }
        const size = particles[q + 11] * (kind === KIND.spark ? 1 : 0.7 + 0.5 * Math.sin(Math.PI * s));
        sprite(x, y, z, size, particles[q + 8] * fadeP, particles[q + 9] * fadeP, particles[q + 10] * fadeP, 1);
      }
      particleCount = w;

      // Fireflies of the meadow at night, and pollen by day, near the visitor: only for the look.
      const motes = Math.round(60 * (S.night * 0.9 + 0.1));
      for (let m = 0; m < motes; m++) {
        const hx = hash(m * 3.1), hz = hash(m * 7.7), hy = hash(m * 1.9);
        const R = 26;
        let x = (hx - 0.5) * 2 * R, z = (hz - 0.5) * 2 * R;
        x += R * 2 * Math.round((cam.x - x) / (2 * R)); z += R * 2 * Math.round((cam.z - z) / (2 * R));
        x += Math.sin(wall * 0.3 + m) * 0.8; z += Math.cos(wall * 0.27 + m * 1.3) * 0.8;
        if (Math.abs(x) > 64 || Math.abs(z) > 64) continue;
        const y = groundY(x, z) + 0.3 + hy * 1.6 + Math.sin(wall * 0.8 + m * 2.1) * 0.2;
        const blink = S.night > 0.3 ? Math.max(0, Math.sin(wall * (0.6 + hy) + m * 5.1)) ** 6 : 0.25;
        const c = S.night > 0.3 ? [0.75, 1.0, 0.4] : [1.0, 0.95, 0.75];
        const iI = S.night > 0.3 ? 4 * blink : 0.25 * S.day;
        if (iI > 0.01) sprite(x, y, z, 0.035 + 0.03 * blink, c[0] * iI, c[1] * iI, c[2] * iI, 1);
      }

      renderer.render(look);
      if (now - readAt > 250 || !running) { readAt = now; read(B, phase, season, S); }
      if (frameNo % 120 === 0) renderer.sweep(now);
    }

    // ---------- readings ----------
    const article = (word) => (/^[aeiou]/.test(word) ? "an" : "a");
    let toastTimer = 0;
    function toast(text) {
      if (!ui.toast) return;
      ui.toast.textContent = text;
      ui.toast.classList.add("is-shown");
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => ui.toast.classList.remove("is-shown"), 4200);
    }
    function clockText(phase, season) {
      const day = Math.floor(phase / TAU) + 1;
      const hours = (6 + ((((phase % TAU) + TAU) % TAU) / TAU) * 24) % 24;
      const hh = Math.floor(hours), mm = Math.floor((hours - hh) * 60);
      return `Day ${day} · ${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")} · ${seasonOf(season).name}`;
    }
    const mini = ui.minimap ? ui.minimap.getContext("2d") : null;
    const miniCells = mini ? document.createElement("canvas") : null;
    if (miniCells) { miniCells.width = SIDE; miniCells.height = SIDE; }
    function drawMinimap(F) {
      if (!mini || ui.hud.hidden) return;
      const c = ui.minimap, dpr = Math.min(devicePixelRatio || 1, 2);
      const size = c.clientWidth || 160;
      if (c.width !== Math.round(size * dpr)) { c.width = c.height = Math.round(size * dpr); }
      const W = c.width;
      const cx = miniCells.getContext("2d");
      const img = cx.createImageData(SIDE, SIDE);
      for (let i = 0; i < SIDE * SIDE; i++) {
        const e = clamp(F.ground[i], 0, 1);
        img.data[i * 4] = 30 + 30 * e; img.data[i * 4 + 1] = 32 + 120 * e; img.data[i * 4 + 2] = 24 + 30 * e; img.data[i * 4 + 3] = 255;
      }
      cx.putImageData(img, 0, 0);
      mini.imageSmoothingEnabled = true;
      mini.clearRect(0, 0, W, W);
      mini.drawImage(miniCells, 0, 0, W, W);
      const toPx = (m) => ((m / UNIT + 1) / 2) * W;
      // Links between beings: who feeds on whom, and the newborn's threads to its parents.
      mini.lineWidth = 1.5 * dpr;
      for (const [, fd] of feeds) {
        const H = live.get(fd.hunter), Q = live.get(fd.prey);
        if (!H || !Q) continue;
        mini.strokeStyle = "rgba(255,90,100,0.95)";
        mini.beginPath(); mini.moveTo(toPx(Q.x), toPx(Q.z)); mini.lineTo(toPx(H.x), toPx(H.z)); mini.stroke();
      }
      for (const e of births) {
        const C = live.get(e.id);
        if (!C) continue;
        mini.strokeStyle = "rgba(255,220,150,0.85)";
        for (const pid of e.parents) {
          const Pp = live.get(pid);
          if (!Pp) continue;
          mini.beginPath(); mini.moveTo(toPx(C.x), toPx(C.z)); mini.lineTo(toPx(Pp.x), toPx(Pp.z)); mini.stroke();
        }
      }
      for (const b of F.beings) {
        const P = live.get(b.id);
        const x = P ? toPx(P.x) : toPx(b.x * UNIT), z = P ? toPx(P.z) : toPx(b.z * UNIT);
        mini.beginPath();
        mini.arc(x, z, (2 + Math.min(b.traits.mass, 4) * 0.8) * dpr, 0, TAU);
        mini.fillStyle = KIND_COLOR[b.traits.kind] || "#fff";
        mini.fill();
        if (P && P.seen) { mini.lineWidth = 1.2 * dpr; mini.strokeStyle = "rgba(255,255,255,0.85)"; mini.stroke(); }
      }
      const vx = toPx(cam.x), vz = toPx(cam.z);
      mini.beginPath();
      mini.moveTo(vx, vz);
      mini.arc(vx, vz, 26 * dpr, cam.yaw - 0.5, cam.yaw + 0.5);
      mini.closePath();
      mini.fillStyle = "rgba(255,255,255,0.18)";
      mini.fill();
      mini.save();
      mini.translate(vx, vz);
      mini.rotate(cam.yaw);
      mini.beginPath();
      mini.moveTo(7 * dpr, 0); mini.lineTo(-4.5 * dpr, 4.5 * dpr); mini.lineTo(-2 * dpr, 0); mini.lineTo(-4.5 * dpr, -4.5 * dpr);
      mini.closePath();
      mini.fillStyle = "#ffffff";
      mini.fill();
      mini.restore();
    }

    let shownTarget = null;
    function setInspector(P) {
      if (!ui.inspector) return;
      if (!P) { ui.inspector.hidden = true; shownTarget = null; return; }
      ui.inspector.hidden = false;
      const b = P.data;
      const g = b.genome, t = b.traits;
      ui.inspector.dataset.kind = t.kind;
      show(fields.kind, KIND_NAME[t.kind] || t.kind);
      show(fields.id, `#${b.id}`);
      show(fields.generation, b.generation === 0 ? "generation 0" : `generation ${b.generation}`);
      show(fields.parents, b.parents && b.parents.length ? b.parents.map((p) => `#${p}`).join(" and ") : b.id < 1000 ? "none: a founder" : "none: a newcomer");
      show(fields.age, `${Math.round(b.age)} s of ${Math.round(t.lifespan)} s`);
      show(fields.energy, `${fmt(b.energy)} of ${fmt(t.capacity)}`);
      if (fields.energyBar) fields.energyBar.style.setProperty("--v", clamp(b.energy / t.capacity, 0, 1).toFixed(3));
      if (fields.ageBar) fields.ageBar.style.setProperty("--v", clamp(b.age / t.lifespan, 0, 1).toFixed(3));
      const baseName = g.base === "root" ? "rooted" : `on ${g.limbs} ${g.base === "wheels" ? (g.limbs === 1 ? "wheel" : "wheels") : g.limbs === 1 ? "leg" : "legs"}`;
      const layoutName = { stack: "stacked", chain: "chained", ring: "in a ring" }[g.layout] || g.layout;
      show(fields.plan, `${baseName} · ${g.core} · ${layoutName} · reach ${fmt(g.reach)}`);
      show(fields.traits, `bite ${fmt(t.bite)} · armour ${fmt(t.armor)} · sight ${fmt(t.sense * UNIT, 0)} m · top ${fmt(t.top * UNIT, 1)} m/s`);
      if (ui.organs && shownTarget !== P) {
        ui.organs.replaceChildren(...g.segments.map((s) => {
          const li = document.createElement("li");
          li.className = `chip chip-${s.organ}`;
          li.style.setProperty("--s", clamp(s.size, 0.2, 1).toFixed(2));
          const name = document.createElement("span");
          name.textContent = s.organ;
          const val = document.createElement("span");
          val.className = "chip-size";
          val.textContent = fmt(s.size);
          li.append(name, val);
          return li;
        }));
      }
      for (const gname of GENE) {
        const node = drives[gname];
        if (!node) continue;
        node.style.setProperty("--v", clamp(b.drive[gname], 0, 1).toFixed(3));
        const tr = b.trial && GENE[b.trial.gene] === gname;
        node.classList.toggle("is-trial", !!tr);
        const val = node.querySelector(".drive-value");
        if (val) show(val, fmt(b.drive[gname]));
      }
      if (b.trial) {
        const name = GENE[b.trial.gene] || "drive";
        // The world clamps a drive to 0..1, so a step at the limit changes nothing (delta 0).
        const step = Math.abs(b.trial.delta) < 1e-9 ? `${name} past its limit, no change` : `${b.trial.delta >= 0 ? "more" : "less"} ${name}, ${signed(b.trial.delta)}`;
        show(fields.trial, `Trying ${step}; gain ${fmt(b.gain, 3)} vs ${fmt(b.trial.baseline, 3)} before`);
        show(fields.trialAge, `running ${Math.max(0, (segB ? segB.t : 0) - b.trial.started).toFixed(1)} s of 5 s`);
      } else {
        show(fields.trial, "No trial yet: tuning starts a few seconds into its life.");
        show(fields.trialAge, "");
      }
      if (P.outcome) {
        const o = P.outcome;
        show(fields.outcome, `${o.delta >= 0 ? "More" : "Less"} ${GENE[o.gene]} ${o.kept ? "kept" : "undone"}: gain ${fmt(o.to, 3)} against ${fmt(o.from, 3)}`);
        if (fields.outcome) fields.outcome.dataset.result = o.kept ? "kept" : "undone";
      } else {
        show(fields.outcome, "No trial judged yet since you arrived.");
        if (fields.outcome) fields.outcome.dataset.result = "";
      }
      show(fields.sees, P.seen ? "It sees you." : t.sense > 0.1 ? "It has eyes but does not see you." : "It has no eyes to see you.");
      shownTarget = P;
    }

    function read(F, phase, season, S) {
      const byKind = {};
      for (const kk of KINDS) byKind[kk] = 0;
      for (const b of F.beings) byKind[b.traits.kind] = (byKind[b.traits.kind] || 0) + 1;
      for (const kk of KINDS) show(kindCounts[kk], String(byKind[kk]));
      const c = F.counts;
      const maxGen = F.beings.reduce((m, b) => Math.max(m, b.generation), 0);
      show(reads.alive, String(F.beings.length));
      show(reads.generation, `${c.generation}`);
      show(reads.genAlive, `${maxGen}`);
      show(reads.births, String(c.births));
      show(reads.deaths, String(c.deaths));
      show(reads.kills, String(c.kills));
      show(reads.newcomers, String(c.newcomers));
      show(reads.kept, c.judged > 0 ? `${Math.round((1 - c.undone / c.judged) * 100)}% of ${c.judged}` : "–");
      show(reads.ms, `${Math.round(lastMs)} ms`);
      show(reads.clock, clockText(phase, season));
      show(reads.time, `${Math.round(F.t)} s`);
      show(ui.live, `${F.beings.length} alive · generation ${c.generation} · ${c.births} born · ${c.deaths + c.kills} died · ${Math.round(lastMs)} ms per model second`);
      for (const el of sysLinks) {
        const a = clamp(activity[el.dataset.link] || 0, 0, 1);
        el.style.setProperty("--a", a.toFixed(2));
        el.classList.toggle("is-on", a > 0.12 && !REDUCED);
      }
      let ground = 0;
      for (const v of F.ground) ground += v;
      show(sysValues.sky, `${Math.round(world.light * 100)}% light`);
      show(sysValues.terrain, `${Math.round((ground / F.ground.length) * 100)}% energy`);
      show(sysValues.population, `${F.beings.length} alive`);
      show(sysValues.genetics, `generation ${c.generation}`);
      show(sysValues.tuner, c.judged > 0 ? `${Math.round((1 - c.undone / c.judged) * 100)}% kept` : "warming up");
      show(sysValues.visitor, world.seenBy ? `seen by ${world.seenBy}` : "unseen");
      if (mode === "walk") {
        drawMinimap(F);
        setInspector(target);
      }
    }

    // ---------- controls ----------
    function setPausedLabel() {
      if (!ui.pause) return;
      ui.pause.textContent = paused ? "Play" : "Pause";
      ui.pause.setAttribute("aria-pressed", paused ? "true" : "false");
    }
    function setPaused(value) {
      paused = value;
      setPausedLabel();
      last = performance.now();
      if (!paused && !pending && !failed && clock !== null) ask("more");
      wake(true);
    }
    if (ui.pause) ui.pause.addEventListener("click", () => setPaused(!paused));
    setPausedLabel();
    if ("IntersectionObserver" in window) {
      new IntersectionObserver((entries) => {
        visible = entries[entries.length - 1].isIntersecting || mode === "walk";
        last = performance.now();
        wake();
      }).observe(canvas);
    }
    document.addEventListener("visibilitychange", () => { last = performance.now(); if (document.visibilityState === "visible") wake(); });
    canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); paused = true; say("The graphics context was lost; the world resumes when it is restored."); });
    canvas.addEventListener("webglcontextrestored", () => {
      const old = renderer;
      renderer = createRenderer(gl);
      for (const P of live.values()) { const m = renderer.meshFor(P.data.genome); m.refs++; P.mesh = m; }
      for (const h of ghosts) { const m = renderer.meshFor(h.P.data.genome); m.refs++; h.P.mesh = m; }
      old.forget();
      segA = segB = null;
      resize();
      setPaused(false);
    });

    // A read-only window for checks: what the visitor and the world look like now.
    window.LivingWorld = {
      state() {
        return {
          mode, clock, frames: frames.length, requests, ms: lastMs, failed, paused, locked, drawn: frameNo,
          camera: { x: cam.x, y: cam.y, z: cam.z, yaw: cam.yaw, pitch: cam.pitch, fov: cam.fov },
          sent: sentVisitor, visitor: segB ? segB.visitor : null, received: frames.length ? frames[frames.length - 1].visitor : null,
          counts: segB ? segB.counts : null, alive: segB ? segB.beings.length : 0,
          planting: plantMarks.length, queued: planted.length,
          target: target ? { id: target.id, kind: target.data.traits.kind } : null,
          inspector: ui.inspector ? !ui.inspector.hidden : false,
          beings: segB ? segB.beings.map((b) => { const P = live.get(b.id); return { id: b.id, kind: b.traits.kind, x: P ? P.x : b.x * UNIT, z: P ? P.z : b.z * UNIT, h: P ? P.mesh.body.h * P.scale : 1, r: P ? P.mesh.body.r * P.scale : 0.5, sense: b.traits.sense, boldness: b.drive.boldness, seen: P ? !!P.seen : false, look: P ? P.lookAmt : 0, generation: b.generation, parents: b.parents }; }) : [],
          meshes: renderer.meshes.size, gpu: { ...counts, beings: drawList.length, w: canvas.width, h: canvas.height, fov: cam.fov, js: drawMs }, hdr: renderer.hdr, quality: QUALITY[level].name, sensitivity: SENS,
          light: world.light, seenBy: world.seenBy, fedSeen, feeding: feeds.size, splicing: splices.length,
          subject: tour.subject ? { id: tour.subject.id, kind: tour.subject.data.traits.kind } : null,
          births: births.map((e) => { const C = live.get(e.id); return { id: e.id, parents: e.parents, x: C ? C.x : e.x, z: C ? C.z : e.z, h: C ? C.mesh.body.h * C.scale : 1, age: clock - e.t0 }; }),
          dying: ghosts.map((g) => ({ id: g.P.id, kind: g.P.data.traits.kind, x: g.x, z: g.z, h: g.P.mesh.body.h * g.P.scale, age: clock - g.t0, killed: g.killed })),
        };
      },
      // Pins the ambient camera for stills: [x, z, yaw, pitch, height, fov], or null to tour again.
      view(v) { pinnedView = v; wake(true); },
      // Where a point a height above the ground at x, z appears on the page, in CSS pixels.
      project(x, y, z) {
        const p = [x, groundY(x, z) + y, z];
        const cx = vp[0] * p[0] + vp[4] * p[1] + vp[8] * p[2] + vp[12], cy = vp[1] * p[0] + vp[5] * p[1] + vp[9] * p[2] + vp[13], cw = vp[3] * p[0] + vp[7] * p[1] + vp[11] * p[2] + vp[15];
        if (cw <= 0) return null;
        const r = canvas.getBoundingClientRect();
        return [r.left + (cx / cw * 0.5 + 0.5) * r.width, r.top + (0.5 - cy / cw * 0.5) * r.height];
      },
    };
    return window.LivingWorld;
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mount, { once: true });
  else mount();
})();
