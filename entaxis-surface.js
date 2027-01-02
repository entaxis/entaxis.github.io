// Entaxis v2 browser surface. The caller supplies geometry, fields and frame data.
// The device owns all programs, render targets, buffers and context events.
(() => {
  "use strict";

  const counts = new WeakMap();
  const frames = canvas => counts.get(canvas) ?? 0;
  const profiles = new Map([
    ["layers", layers],
    ["field", field],
    ["terrain", terrain],
    ["landscape", landscape],
  ]);

  function open(canvas, profile, options = {}) {
    const build = profiles.get(profile);
    if (!build) throw new RangeError("Unknown browser surface profile");
    const attributes = { alpha: false, antialias: profile === "field", premultipliedAlpha: false };
    if (profile === "layers") {
      attributes.powerPreference = options.lowPower ? "low-power" : "high-performance";
      attributes.preserveDrawingBuffer = !!options.retain;
    } else if (profile !== "field") {
      attributes.depth = false;
      attributes.powerPreference = profile === "landscape" ? "high-performance" : "default";
    }
    const gl = canvas.getContext("webgl2", attributes);
    if (!gl) return null;
    const device = build(gl, options);
    const submit = device.render;
    device.render = (...data) => {
      if (gl.isContextLost()) return;
      submit(...data);
      counts.set(canvas, frames(canvas) + 1);
    };
    device.onContext = (lost, restored) => {
      const suspend = event => { event.preventDefault(); lost(); };
      canvas.addEventListener("webglcontextlost", suspend);
      canvas.addEventListener("webglcontextrestored", restored);
      return () => {
        canvas.removeEventListener("webglcontextlost", suspend);
        canvas.removeEventListener("webglcontextrestored", restored);
      };
    };
    return Object.freeze(device);
  }

  function link(gl, vertex, fragment, name) {
    const program = gl.createProgram();
    const shaders = [];
    try {
      for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
        const shader = gl.createShader(type);
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        gl.attachShader(program, shader);
        shaders.push(shader);
      }
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        const log = shaders.map(s => gl.getShaderInfoLog(s)).filter(Boolean).join("\n");
        throw Error(name + " shader: " + (log || gl.getProgramInfoLog(program)));
      }
      return program;
    } catch (error) {
      gl.deleteProgram(program);
      throw error;
    } finally {
      for (const s of shaders) gl.deleteShader(s);
    }
  }

  function detectFormat(gl, range) {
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
    return { hdr: false, internal: gl.RGBA8, range };
  }

  // The view of a frame exposes named numeric arrays, never a shader or a binding.
  function frameData(shadows) {
    const vectors = shadows
      ? ["eye", "sunDir", "sunColor", "moonDir", "keyDir", "keyColor", "zenith", "horizon",
         "dusk", "ambientSky", "ambientGround", "foliage", "tips", "wind", "right", "up"]
      : ["eye", "clock", "sunDir", "sunColor", "moonDir", "moonColor", "zenith", "horizon",
         "dusk", "ambientSky", "ambientGround", "foliage", "wind", "right", "up"];
    const start = shadows ? 48 : 32;
    const data = new Float32Array(start + vectors.length * 4);
    const frame = { viewProjection: data.subarray(0, 16), inverse: data.subarray(16, 32) };
    if (shadows) frame.shadow = data.subarray(32, 48);
    vectors.forEach((key, index) => {
      const offset = start + index * 4;
      frame[key] = data.subarray(offset, offset + 4);
    });
    return { data, frame: Object.freeze(frame) };
  }

  function terrainPipeline(gl, header, shaders, shadows) {
    const { frame, data } = frameData(shadows);
    const fmt = detectFormat(gl, shadows ? 6 : 4);
    const units = shadows
      ? [["uField0", 0], ["uField1", 1], ["uGround", 2], ["uShadow", 3], ["uSrc", 4], ["uScene", 4], ["uBloom", 5]]
      : [["uFieldA", 0], ["uFieldB", 1], ["uGround", 2], ["uSrc", 3], ["uScene", 3], ["uBloom", 4]];
    const programs = {};
    for (const [name, src] of Object.entries(shaders)) {
      const shadow = name === "objectShadow";
      const head = header(fmt.range, shadow ? "#define SHADOW_PASS 1" : "");
      const vertex = shadow ? shaders.object.vs : src.vs || POST_VS;
      const prog = link(gl, head + vertex, head + src.fs, name);
      const block = gl.getUniformBlockIndex(prog, "Frame");
      if (block !== gl.INVALID_INDEX) gl.uniformBlockBinding(prog, block, 0);
      const cache = new Map();
      const u = (n) => { if (!cache.has(n)) cache.set(n, gl.getUniformLocation(prog, n)); return cache.get(n); };
      gl.useProgram(prog);
      for (const [sampler, unit] of units) {
        const loc = gl.getUniformLocation(prog, sampler);
        if (loc) gl.uniform1i(loc, unit);
      }
      programs[name] = { prog, u };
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
    gl.bufferData(gl.UNIFORM_BUFFER, data.byteLength, gl.DYNAMIC_DRAW);
    gl.bindBufferBase(gl.UNIFORM_BUFFER, 0, ubo);

    const fullscreen = vao(() => { buffer(new Float32Array([-1, -1, 3, -1, -1, 3])); attrib(0, 2, 8, 0); });

    return { fmt, programs, buffer, attrib, vao, ubo, fullscreen, frame, data };
  }

  const POST_VS = `
layout(location = 0) in vec2 aPos;
out vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}`;


  function layers(gl, { materials }) {
    const cv = gl.canvas;
    /* shaders, hand-written GLSL ES 3.00 */
    const GLSL_HEAD = `#version 300 es
    precision highp float;
    precision highp int;
    `;
    const NOISE = `
    float h13(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
    float vnoise(vec3 p) {
      vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
      return mix(mix(mix(h13(i), h13(i + vec3(1, 0, 0)), f.x), mix(h13(i + vec3(0, 1, 0)), h13(i + vec3(1, 1, 0)), f.x), f.y),
                 mix(mix(h13(i + vec3(0, 0, 1)), h13(i + vec3(1, 0, 1)), f.x), mix(h13(i + vec3(0, 1, 1)), h13(i + vec3(1, 1, 1)), f.x), f.y), f.z);
    }
    float fbm(vec3 p) { float a = 0.5, s = 0.0; for (int i = 0; i < 4; i++) { s += a * vnoise(p); p = p * 2.03 + 17.1; a *= 0.5; } return s; }
    `;
    const VS_MESH = GLSL_HEAD + `
    layout(location = 0) in vec3 a_pos;
    layout(location = 1) in vec3 a_nrm;
    layout(location = 2) in vec4 i0;
    layout(location = 3) in vec4 i1;
    layout(location = 4) in vec4 i2;
    layout(location = 5) in vec4 i3;
    layout(location = 6) in vec4 i4;
    layout(location = 7) in vec4 i5;
    layout(location = 8) in vec4 i6;
    uniform mat4 u_vp;
    uniform mat4 u_view;
    uniform vec3 u_origin;
    uniform float u_inv;
    uniform float u_simt;
    out vec3 v_wp;
    out vec3 v_n;
    out vec3 v_lp;
    out vec3 v_lm;
    out vec3 v_vn;
    out float v_vz;
    flat out vec4 v_i0;
    flat out vec4 v_i1;
    flat out vec4 v_i2;
    flat out vec4 v_i3;
    flat out vec4 v_i4;
    flat out vec4 v_i5;
    flat out vec4 v_i6;
    uniform float u_px;
    vec3 orient(vec3 p, float ax) { return ax < 0.5 ? p.zxy : ax < 1.5 ? p.yzx : p; }
    vec3 spinv(vec3 q, float ax, float a) {
      float c = cos(a), s = sin(a);
      if (ax < 0.5) return vec3(q.x, c * q.y - s * q.z, s * q.y + c * q.z);
      if (ax < 1.5) return vec3(c * q.x + s * q.z, q.y, -s * q.x + c * q.z);
      return vec3(c * q.x - s * q.y, s * q.x + c * q.y, q.z);
    }
    void main() {
      /* a part that appears on its arrival is not drawn before it, in any pass */
      if (i6.z > 0.5 && i3.w >= 0.0 && u_simt < i3.w) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
      float ax = i1.w;
      /* a part thinner than its minimum width in pixels is drawn that wide, so a fine feature stays a line */
      vec3 sz = i1.xyz;
      if (i6.x > 0.0 && u_px > 0.0) { float vz0 = max(-(u_view * vec4((i0.xyz - u_origin) * u_inv, 1.0)).z, 1e-6); sz = max(sz, vec3(i6.x * u_px * vz0 / u_inv)); }
      vec3 q = orient(a_pos, ax) * sz;
      vec3 n = normalize(orient(a_nrm, ax) / max(sz, vec3(1e-30)));
      if (i4.z != 0.0 || i4.w != 0.0) {
        float ang = i4.w + u_simt * i4.z * 6.2831853;
        q = spinv(q + orient(vec3(i4.y, 0.0, 0.0), ax), ax, ang);
        n = spinv(n, ax, ang);
      }
      vec3 lm = q + i0.xyz;
      vec3 wp = (lm - u_origin) * u_inv;
      v_wp = wp; v_n = n; v_lp = a_pos; v_lm = lm;
      vec4 vp = u_view * vec4(wp, 1.0);
      v_vz = -vp.z; v_vn = mat3(u_view) * n;
      v_i0 = i0; v_i1 = vec4(sz, i1.w); v_i2 = i2; v_i3 = i3; v_i4 = i4; v_i5 = i5; v_i6 = i6;
      gl_Position = u_vp * vec4(wp, 1.0);
    }`;
    const FS_DEPTH = GLSL_HEAD + `
    out vec4 o;
    void main() { o = vec4(1.0); }`;
    const FS_MESH = GLSL_HEAD + NOISE + `
    in vec3 v_wp;
    in vec3 v_n;
    in vec3 v_lp;
    in vec3 v_lm;
    in vec3 v_vn;
    in float v_vz;
    flat in vec4 v_i0;
    flat in vec4 v_i1;
    flat in vec4 v_i2;
    flat in vec4 v_i3;
    flat in vec4 v_i4;
    flat in vec4 v_i5;
    flat in vec4 v_i6;
    uniform vec4 u_mat[184];
    uniform highp sampler2DShadow u_shadow;
    uniform mat4 u_lvp;
    uniform vec3 u_eye;
    uniform vec3 u_ldir;
    uniform float u_simt;
    uniform float u_time;
    uniform float u_thermal;
    uniform float u_hover;
    uniform vec2 u_trange;
    uniform float u_alpha;
    uniform float u_d;
    uniform float u_fade;
    uniform float u_shadows;
    uniform float u_ghost;
    uniform float u_fadePart;
    uniform float u_fadeK;
    layout(location = 0) out vec4 o_col;
    layout(location = 1) out vec4 o_nd;
    const float PI = 3.14159265;
    vec3 env(vec3 r, float ro) {
      float w = 0.02 + ro * 0.55, k = 1.0 / (1.0 + ro * 6.0);
      vec3 c = mix(vec3(0.010, 0.012, 0.016), vec3(0.075, 0.085, 0.10), smoothstep(-0.35, 0.05, r.z));
      c = mix(c, vec3(0.16, 0.18, 0.21), smoothstep(0.05, 1.0, r.z));
      c += vec3(3.4, 3.3, 3.1) * k * smoothstep(0.93 - w, 0.96, dot(r, normalize(vec3(-0.45, -0.55, 0.70))));
      c += vec3(1.6, 2.4, 2.5) * k * smoothstep(0.90 - w, 0.95, dot(r, normalize(vec3(0.75, 0.55, 0.25))));
      c += vec3(1.3, 1.2, 1.1) * k * smoothstep(0.88 - w, 0.94, dot(r, normalize(vec3(0.2, -0.9, 0.15))));
      return c;
    }
    vec3 envBRDF(vec3 f0, float ro, float nv) {
      vec4 c0 = vec4(-1.0, -0.0275, -0.572, 0.022), c1 = vec4(1.0, 0.0425, 1.04, -0.04);
      vec4 r = ro * c0 + c1; float a004 = min(r.x * r.x, exp2(-9.28 * nv)) * r.x + r.y;
      vec2 ab = vec2(-1.04, 1.04) * a004 + r.zw; return f0 * ab.x + ab.y;
    }
    float ggx(float nh, float a) { float a2 = a * a; float d = nh * nh * (a2 - 1.0) + 1.0; return a2 / (PI * d * d + 1e-7); }
    float smithV(float nv, float nl, float a) { float k = a * 0.5; return 0.25 / ((nv * (1.0 - k) + k) * (nl * (1.0 - k) + k) + 1e-5); }
    vec3 airy(float cosI, float d, float nf, float ns) {
      float sinT2 = (1.0 - cosI * cosI) / (nf * nf); float cosT = sqrt(max(0.0, 1.0 - sinT2));
      float r01 = (1.0 - nf) / (1.0 + nf), r12 = (nf - ns) / (nf + ns);
      vec3 ph = 4.0 * PI * nf * d * cosT / vec3(650e-9, 532e-9, 450e-9);
      vec3 cp = cos(ph);
      return (r01 * r01 + r12 * r12 + 2.0 * r01 * r12 * cp) / (1.0 + r01 * r01 * r12 * r12 + 2.0 * r01 * r12 * cp);
    }
    vec3 spectral(float w) { float x = clamp((w - 400.0) / 300.0, 0.0, 1.0); vec3 y = vec3(4.0 * (x - 0.75), 4.0 * (x - 0.5), 4.0 * (x - 0.25)); return max(1.0 - y * y, 0.0); }
    vec3 grating(vec3 l, vec3 v, vec3 t, float pitch) {
      float u = abs(dot(l + v, t)) * pitch * 1e9; vec3 c = vec3(0.0);
      for (int m = 1; m <= 4; m++) { float w = u / float(m); c += spectral(w) * (w > 380.0 && w < 720.0 ? 1.0 / float(m) : 0.0); }
      return c;
    }
    vec3 inferno(float t) {
      t = clamp(t, 0.0, 1.0);
      vec3 c0 = vec3(0.0002, 0.0016, -0.0194), c1 = vec3(0.1065, 0.5639, 3.9327), c2 = vec3(11.6024, -3.9728, -15.9423);
      vec3 c3 = vec3(-41.7040, 17.4363, 44.3541), c4 = vec3(77.1629, -33.4023, -81.8073), c5 = vec3(-71.3194, 32.6260, 73.2095), c6 = vec3(25.1311, -12.2426, -23.0703);
      return max(c0 + t * (c1 + t * (c2 + t * (c3 + t * (c4 + t * (c5 + t * c6))))), 0.0);
    }
    float shadowAt(vec3 wp, vec3 n) {
      if (u_shadows < 0.5) return 1.0;
      vec4 lp = u_lvp * vec4(wp + n * 0.002, 1.0); vec3 p = lp.xyz / lp.w * 0.5 + 0.5;
      if (p.x < 0.0 || p.x > 1.0 || p.y < 0.0 || p.y > 1.0 || p.z > 1.0) return 1.0;
      float s = 0.0, r = 2.2 / 2048.0, a = h13(gl_FragCoord.xyx) * 6.2831853;
      mat2 R = mat2(cos(a), sin(a), -sin(a), cos(a));
      vec2 k[12] = vec2[](vec2(-0.326, -0.406), vec2(-0.840, -0.074), vec2(-0.696, 0.457), vec2(-0.203, 0.621), vec2(0.962, -0.195), vec2(0.473, -0.480),
        vec2(0.519, 0.767), vec2(0.185, -0.893), vec2(0.507, 0.064), vec2(0.896, 0.412), vec2(-0.322, -0.933), vec2(-0.792, -0.598));
      for (int i = 0; i < 12; i++) s += texture(u_shadow, vec3(p.xy + R * k[i] * r, p.z - 0.0015));
      return s / 12.0;
    }
    void main() {
      int m = int(v_i0.w + 0.5) * 4;
      vec4 M0 = u_mat[m], M1 = u_mat[m + 1], M2 = u_mat[m + 2], M3 = u_mat[m + 3];
      float type = M0.w;
      vec3 base = M0.rgb * v_i2.rgb;
      float metal = M1.x, ro = M1.y, f0d = M1.z, coat = M1.w;
      vec3 N = normalize(v_n), V = normalize(u_eye - v_wp), L = normalize(u_ldir);
      if (!gl_FrontFacing) N = -N;
      vec3 em = vec3(0.0);
      vec3 lm = v_lm, sz = v_i1.xyz, lp = v_lp;
      vec3 at = abs(N);
      vec2 fuv = at.z > 0.5 ? lm.xy : at.y > 0.5 ? lm.xz : lm.yz;
      float px = max(fwidth(fuv.x), fwidth(fuv.y)) + 1e-30;
      float alpha = v_i2.a;
      if (abs(v_i4.x - u_fadePart) < 0.5) alpha *= u_fadeK;
      vec3 extraSpec = vec3(0.0), filmF0 = vec3(0.0);
      float useFilm = 0.0;
      /* bevelled edges: the normal turns over the last radius of each face */
      float rad = (v_i4.z == 0.0 && v_i4.w == 0.0) ? v_i4.y : 0.0;
      if (rad > 0.0 && type != 4.0) {
        vec3 e = (0.5 - abs(lp)) * sz; vec3 bn = vec3(0.0);
        for (int i = 0; i < 3; i++) { if (at[i] < 0.5 && e[i] < rad) { vec3 d = vec3(0.0); d[i] = sign(lp[i]); bn += d * (1.0 - e[i] / rad); } }
        N = normalize(N + bn * 0.9);
      }
      if (type == 1.0) {
        /* brushed metal: fine streaks along x, faded out once a streak is under a pixel */
        float s = vnoise(vec3(fuv.x * 900.0, fuv.y * 52000.0, 0.0)), f = clamp(1.0 - px * 20000.0, 0.0, 1.0);
        base *= 0.93 + 0.12 * s * f + 0.04 * (1.0 - f); ro = clamp(ro + (s - 0.5) * 0.12 * f, 0.05, 1.0);
      } else if (type == 2.0) {
        /* Coated tile pattern with metal highlights and a matte edge. */
        if (at.z < 0.5) { base = vec3(0.42, 0.36, 0.17); ro = 0.7; coat = 0.0; }
        else {
          vec2 g = fuv / M2.x; vec2 c = floor(g); float hh = h13(vec3(c, 3.0));
          vec2 f = fract(g); float tw = 0.12, fa = clamp(1.0 - px / M2.x * 3.0, 0.0, 1.0);
          float tr = hh < 0.45 ? step(abs(f.y - 0.5), tw) : hh < 0.9 ? step(abs(f.x - 0.5), tw) : 0.0;
          float via = step(length(f - 0.5), 0.2) * step(0.93, h13(vec3(c, 7.0)));
          base = mix(base, base * vec3(1.9, 1.7, 1.25) + vec3(0.02, 0.03, 0.0), tr * 0.45 * fa);
          base = mix(base, vec3(0.9, 0.62, 0.25), via * fa); metal = mix(metal, 1.0, via * fa);
        }
      } else if (type == 3.0) {
        /* Thin-film interference over a diffractive tiled surface. */
        float d = v_i5.y > 0.0 ? v_i5.y : M2.y, pitch = v_i5.z > 0.0 ? v_i5.z : M2.z;
        float arr = step(pitch, 0.0000007), top = step(0.5, at.z);
        vec2 blk = floor(fuv / M2.x); float bh = h13(vec3(blk, 11.0));
        float drift = fbm(vec3(fuv / 0.0025, 3.0)), mott = fbm(vec3(fuv / 0.00008, 9.0));
        vec2 bank = fuv / vec2(0.00034, 0.00021), bf = fract(bank); float bid = h13(vec3(floor(bank), 5.0));
        float fBank = clamp(1.0 - px / 0.00006, 0.0, 1.0), fFine = clamp(1.0 - px / 0.000012, 0.0, 1.0);
        float gutter = 1.0 - step(0.06, bf.x) * step(bf.x, 0.94) * step(0.08, bf.y) * step(bf.y, 0.92);
        vec2 sub = fract(fuv / vec2(0.000085, 0.000052)); float subg = 1.0 - step(0.08, sub.x) * step(0.1, sub.y);
        float rows = step(0.5, fract(fuv.y / 0.000018 + h13(vec3(floor(fuv.x / 0.00004), floor(fuv.y / 0.000018), 2.0)) * 0.3));
        float strap = step(fract(fuv.x / 0.00012), 0.13) * fBank;
        vec3 T1 = abs(N.z) > 0.5 ? vec3(1, 0, 0) : vec3(0, 0, 1), T2 = cross(N, T1), Tg = bh < 0.5 ? T1 : T2, Bg = cross(N, Tg);
        float inPlane = exp(-pow(dot(L + V, Bg), 2.0) * 24.0);
        extraSpec = grating(L, V, Tg, pitch * (0.9 + 0.2 * bh)) * inPlane * mix(0.25, 1.0, arr) * (1.0 - gutter * arr * fBank);
        float dd = d * (0.9 + 0.2 * drift + 0.04 * (mott - 0.5) * (1.0 - arr));
        filmF0 = airy(max(dot(N, V), 0.0), dd, 1.46, 4.0); useFilm = 1.0;
        vec3 stripes = vec3(0.075, 0.07, 0.05) * (0.8 + 0.4 * bid) * (1.0 - 0.6 * subg * fFine);
        vec3 grain = vec3(0.03, 0.03, 0.035) + vec3(0.07, 0.06, 0.05) * (mott * 0.7 + rows * 0.3 * fFine);
        base = mix(grain, mix(stripes, vec3(0.015, 0.015, 0.02), gutter * fBank), arr);
        base = mix(base, vec3(0.2, 0.19, 0.18), strap * 0.35);
        filmF0 = mix(filmF0, filmF0 * 0.8 + vec3(0.06), arr * (1.0 - gutter * fBank) * 0.5 + strap * 0.3);
        base = mix(vec3(0.03, 0.032, 0.04), base, top); extraSpec *= top; filmF0 = mix(vec3(0.33), filmF0, top);
        metal = 0.0; ro = mix(0.16 + 0.1 * mott, 0.08, arr) - 0.04 * strap;
      } else if (type == 5.0) {
        /* Ridged noise with subsurface scattering. */
        vec3 q = lm / M2.x; float r1 = 1.0 - abs(fbm(q) * 2.0 - 1.0);
        float ves = smoothstep(0.92, 0.985, 1.0 - abs(fbm(q * 2.7 + 5.0) * 2.0 - 1.0));
        base = mix(base, base * 0.45, smoothstep(0.75, 0.98, r1) * 0.8);
        base = mix(base, vec3(0.35, 0.02, 0.03), ves * 0.75);
        N = normalize(N + 0.35 * vec3(dFdx(r1), dFdy(r1), 0.0) / (px / M2.x + 1e-6) * 0.02);
      } else if (type == 6.0) {
        /* Helical ridges with six strands. */
        float ang = atan(lp.y, lp.x), s = sin(ang * 6.0 + lp.z * sz.z / M2.x * 6.2831853);
        base *= 0.75 + 0.25 * s; ro = clamp(ro + 0.1 * s, 0.05, 1.0);
      } else if (type == 9.0) {
        /* Close-packed glossy spheres with thin-film highlights. */
        vec2 g = fuv / M2.x; vec2 f = fract(g + vec2(0.5 * floor(g.y), 0.0)) - 0.5;
        float hd = smoothstep(0.42, 0.25, length(f)) * clamp(1.0 - px / M2.x * 2.0, 0.0, 1.0);
        base = mix(base * 0.6, base * 1.25, hd); extraSpec = airy(max(dot(N, V), 0.0), M2.y, 1.45, 1.34) * 0.6;
      } else if (type == 10.0) {
        /* Fine speckle with bands of raised albedo on the top face. */
        base *= 0.85 + 0.3 * vnoise(vec3(fuv / 0.00004, 2.0));
        if (at.z > 0.5) { vec2 g = (lm.xy - v_i0.xy) / max(sz.x, sz.y); float row = step(abs(fract(g.y * 7.0) - 0.5), 0.12) * step(abs(g.y), 0.22) * step(abs(g.x), 0.3) * step(0.35, vnoise(vec3(g * 90.0, 3.0))); base += vec3(0.09) * row; }
      } else if (type == 11.0) {
        /* Diagonal bands on a gloss finish. */
        float s = 0.5 + 0.5 * sin(dot(lm, vec3(1.0)) / M2.x * 6.2831853); base *= 0.7 + 0.4 * s; ro = 0.25 + 0.2 * s;
      } else if (type == 12.0) {
        /* Emissive turbulence. */
        float fl = fbm(lm / M2.x + vec3(0.0, 0.0, u_time * 0.7));
        em += base * (1.5 + 2.5 * fl) * M3.w;
      }
      /* after its leave time a part is dark again and keeps no tint */
      float gone = v_i6.y >= 0.0 && u_simt >= v_i6.y ? 1.0 : 0.0, lit = (v_i6.w > 0.5 && v_i3.w >= 0.0 && u_simt < v_i3.w ? 0.0 : 1.0) * (1.0 - gone);
      float emit = v_i3.x * (M3.w > 0.0 ? M3.w : 1.0) * lit;
      if (v_i5.x > 0.0 && v_i3.w < 0.0) emit *= step(0.5, fract(u_simt * v_i5.x + v_i4.w / 6.2831853));
      em += base * emit;
      if (type == 7.0) em += base * M3.w * max(v_i3.x, 0.3) * lit;
      /* the wave of a simulation: a part lights up when it switches */
      if (v_i3.w >= 0.0 && gone < 0.5) {
        /* with a pulse rate the arrival repeats at that rate and leaves no tint */
        float per = v_i5.x > 0.0 ? 1.0 / v_i5.x : 0.0, ts = per > 0.0 ? mod(u_simt - v_i3.w, per) : u_simt - v_i3.w;
        float a = smoothstep(0.0, u_fade, ts), fl = a * exp(-max(ts, 0.0) / (u_fade * 5.0));
        em += vec3(0.05, 0.85, 0.70) * fl * 3.0; if (per == 0.0) base = mix(base, vec3(0.04, 0.45, 0.4), a * 0.35);
      }
      /* current: a flow of light along the part */
      if (v_i3.z > 0.0) { float fl = vnoise(vec3((lm - v_i0.xyz) / max(max(sz.x, sz.y), sz.z) * 6.0) - vec3(u_simt * v_i5.w, 0.0, 0.0)); em += vec3(0.25, 0.75, 1.0) * v_i3.z * (0.5 + fl) * 0.6; }
      float nv = max(dot(N, V), 1e-4), nl = max(dot(N, L), 0.0);
      vec3 H = normalize(L + V); float nh = max(dot(N, H), 0.0);
      float a = max(ro * ro, 0.002);
      vec3 f0 = useFilm > 0.5 ? filmF0 : mix(vec3(f0d), base, metal);
      vec3 F = f0 + (1.0 - f0) * pow(1.0 - max(dot(H, V), 0.0), 5.0);
      float sh = shadowAt(v_wp, N);
      vec3 kd = (1.0 - F) * (1.0 - metal);
      vec3 diffuse = base / PI;
      float wrap = type == 5.0 ? 0.45 : 0.0;
      float nlw = max((dot(N, L) + wrap) / (1.0 + wrap), 0.0);
      vec3 col = (kd * diffuse * nlw + F * ggx(nh, a) * smithV(nv, nl, a) * nl) * vec3(2.5, 2.4, 2.3) * sh;
      if (type == 5.0) col += M3.rgb * pow(max(0.0, dot(V, -L) * 0.5 + 0.5), 3.0) * 0.6 * sh;
      vec3 R = reflect(-V, N);
      vec3 spec = env(R, ro) * envBRDF(f0, ro, nv);
      vec3 irr = env(N, 1.0) * 1.1 + vec3(0.02);
      col += kd * base * irr + spec + extraSpec * env(R, ro) * 0.6 + extraSpec * nl * sh * 0.5;
      if (coat > 0.0) { float fc = 0.04 + 0.96 * pow(1.0 - nv, 5.0); col = col * (1.0 - fc * coat) + env(R, 0.05) * fc * coat + coat * ggx(nh, 0.02) * smithV(nv, nl, 0.02) * nl * 0.04 * vec3(3.0) * sh; }
      if (type == 4.0) { float fr = 0.04 + 0.96 * pow(1.0 - nv, 5.0); col = env(R, ro) * fr + base * 0.04; alpha *= clamp(0.10 + fr * 1.3, 0.0, 1.0); }
      if (u_ghost > 0.5 || v_i2.a < 0.99) { float rim = pow(1.0 - nv, 2.0); col = mix(col, vec3(0.2, 0.8, 0.75) * rim * 1.2 + col * 0.4, 0.5 * (1.0 - v_i2.a)); }
      col += em;
      if (u_thermal > 0.5) {
        float T = v_i3.y > 0.0 ? v_i3.y : u_trange.x;
        vec3 rel = (lm - v_i0.xyz) / max(sz, vec3(1e-30));
        float edge = 1.0 - 0.18 * dot(rel, rel) * 4.0;
        float tt = (u_trange.x + (T - u_trange.x) * edge - u_trange.x) / max(u_trange.y - u_trange.x, 1e-6);
        tt += 0.03 * (vnoise(lm / max(max(sz.x, sz.y), 1e-30) * 5.0 + vec3(0.0, 0.0, u_time * 0.6)) - 0.5);
        col = inferno(tt) * (0.55 + 0.45 * nlw) * 2.2 + col * 0.08;
      }
      if (abs(v_i4.x - u_hover) < 0.5) col += vec3(0.1, 0.9, 0.8) * (0.35 + 0.9 * pow(1.0 - nv, 2.0));
      o_col = vec4(col, alpha * u_alpha);
      o_nd = vec4(normalize(v_vn), v_vz);
    }`;
    const VS_QUAD = GLSL_HEAD + `
    out vec2 v_uv;
    void main() { vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2)); v_uv = p; gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0); }`;
    const FS_BG = GLSL_HEAD + NOISE + `
    in vec2 v_uv;
    uniform vec2 u_res;
    uniform float u_time;
    layout(location = 0) out vec4 o_col;
    layout(location = 1) out vec4 o_nd;
    void main() {
      vec2 p = (v_uv - vec2(0.42, 0.62)) * vec2(u_res.x / u_res.y, 1.0);
      vec3 c = mix(vec3(0.030, 0.050, 0.065), vec3(0.004, 0.006, 0.010), smoothstep(0.0, 1.25, length(p)));
      c += vec3(0.0, 0.012, 0.010) * vnoise(vec3(v_uv * 3.0, u_time * 0.03));
      o_col = vec4(c, 1.0); o_nd = vec4(0.0, 0.0, 1.0, 0.0);
    }`;
    const FS_SSAO = GLSL_HEAD + `
    in vec2 v_uv;
    uniform sampler2D u_nd;
    uniform vec2 u_tan;
    uniform float u_radius;
    uniform vec3 u_k[12];
    out vec4 o;
    float h(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    vec3 posAt(vec2 uv, float z) { return vec3((uv * 2.0 - 1.0) * u_tan * z, -z); }
    void main() {
      vec4 nd = texture(u_nd, v_uv);
      if (nd.w <= 0.0) { o = vec4(1.0); return; }
      vec3 p = posAt(v_uv, nd.w), n = normalize(nd.xyz);
      float a = h(gl_FragCoord.xy) * 6.2831853;
      vec3 r = normalize(vec3(cos(a), sin(a), 0.0)); vec3 t = normalize(r - n * dot(r, n)); vec3 b = cross(n, t);
      float occ = 0.0, rad = u_radius * nd.w;
      for (int i = 0; i < 12; i++) {
        vec3 s = p + mat3(t, b, n) * u_k[i] * rad;
        vec2 uv = (s.xy / (-s.z) / u_tan) * 0.5 + 0.5;
        float z = texture(u_nd, uv).w;
        if (z <= 0.0) continue;
        float dz = -s.z - z;
        occ += (dz > rad * 0.03 ? 1.0 : 0.0) * smoothstep(0.0, 1.0, rad / abs(nd.w - z));
      }
      o = vec4(vec3(1.0 - occ / 12.0), 1.0);
    }`;
    const FS_BLUR = GLSL_HEAD + `
    in vec2 v_uv;
    uniform sampler2D u_src;
    uniform vec2 u_px;
    out vec4 o;
    void main() { vec4 s = vec4(0.0); for (int x = -2; x <= 1; x++) for (int y = -2; y <= 1; y++) s += texture(u_src, v_uv + (vec2(x, y) + 0.5) * u_px); o = s / 16.0; }`;
    const FS_DOWN = GLSL_HEAD + `
    in vec2 v_uv;
    uniform sampler2D u_src;
    uniform vec2 u_px;
    uniform float u_first;
    uniform float u_thresh;
    out vec4 o;
    vec3 tap(vec2 o2) { return texture(u_src, v_uv + o2 * u_px).rgb; }
    void main() {
      vec3 c = tap(vec2(0.0)) * 0.125 + (tap(vec2(-1, -1)) + tap(vec2(1, -1)) + tap(vec2(-1, 1)) + tap(vec2(1, 1))) * 0.125
        + (tap(vec2(-2, 0)) + tap(vec2(2, 0)) + tap(vec2(0, -2)) + tap(vec2(0, 2))) * 0.0625
        + (tap(vec2(-2, -2)) + tap(vec2(2, -2)) + tap(vec2(-2, 2)) + tap(vec2(2, 2))) * 0.03125;
      if (u_first > 0.5) { float l = max(c.r, max(c.g, c.b)); float k = max(l - u_thresh, 0.0); k = k * k / (l * 4.0 * 0.5 + 1e-4) + max(l - u_thresh - 0.5, 0.0); c *= k / max(l, 1e-4); }
      o = vec4(min(c, vec3(60.0)), 1.0);
    }`;
    const FS_UP = GLSL_HEAD + `
    in vec2 v_uv;
    uniform sampler2D u_src;
    uniform vec2 u_px;
    out vec4 o;
    void main() {
      vec3 c = texture(u_src, v_uv).rgb * 4.0;
      c += (texture(u_src, v_uv + vec2(-1, 0) * u_px).rgb + texture(u_src, v_uv + vec2(1, 0) * u_px).rgb + texture(u_src, v_uv + vec2(0, -1) * u_px).rgb + texture(u_src, v_uv + vec2(0, 1) * u_px).rgb) * 2.0;
      c += texture(u_src, v_uv + vec2(-1, -1) * u_px).rgb + texture(u_src, v_uv + vec2(1, -1) * u_px).rgb + texture(u_src, v_uv + vec2(-1, 1) * u_px).rgb + texture(u_src, v_uv + vec2(1, 1) * u_px).rgb;
      o = vec4(c / 16.0, 1.0);
    }`;
    const FS_DOF = GLSL_HEAD + `
    in vec2 v_uv;
    uniform sampler2D u_src;
    uniform sampler2D u_nd;
    uniform vec2 u_px;
    uniform float u_focus;
    uniform float u_aperture;
    out vec4 o;
    float coc(float z) { return z <= 0.0 ? 1.0 : clamp(abs(z - u_focus) / z * u_aperture, 0.0, 1.0); }
    void main() {
      float c0 = coc(texture(u_nd, v_uv).w); vec3 s = texture(u_src, v_uv).rgb; float w = 1.0;
      for (int i = 0; i < 24; i++) {
        float a = float(i) * 2.39996, r = sqrt(float(i) + 0.5) / sqrt(24.0);
        vec2 uv = v_uv + vec2(cos(a), sin(a)) * r * 9.0 * u_px;
        float c = coc(texture(u_nd, uv).w);
        float k = smoothstep(r - 0.15, r, max(c, c0 * 0.5));
        s += texture(u_src, uv).rgb * k; w += k;
      }
      o = vec4(s / w, c0);
    }`;
    const FS_FINAL = GLSL_HEAD + `
    in vec2 v_uv;
    uniform sampler2D u_col;
    uniform sampler2D u_nd;
    uniform sampler2D u_ao;
    uniform sampler2D u_bloom;
    uniform sampler2D u_dof;
    uniform float u_useAo;
    uniform float u_useDof;
    uniform float u_bloomK;
    uniform float u_exposure;
    uniform float u_time;
    uniform float u_focus;
    uniform float u_aperture;
    out vec4 o;
    vec3 aces(vec3 x) { return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
    void main() {
      vec3 c = texture(u_col, v_uv).rgb;
      float z = texture(u_nd, v_uv).w;
      if (u_useDof > 0.5) { float k = z <= 0.0 ? 1.0 : clamp(abs(z - u_focus) / z * u_aperture, 0.0, 1.0); c = mix(c, texture(u_dof, v_uv).rgb, smoothstep(0.05, 0.5, k)); }
      if (u_useAo > 0.5 && z > 0.0) { float ao = texture(u_ao, v_uv).r; float l = dot(c, vec3(0.3, 0.6, 0.1)); c *= mix(ao, 1.0, clamp(l - 1.5, 0.0, 1.0)) * 0.85 + 0.15; }
      c += texture(u_bloom, v_uv).rgb * u_bloomK;
      c = aces(c * u_exposure);
      vec2 q = v_uv - 0.5; c *= 1.0 - 0.38 * dot(q, q) * 1.6;
      c += (fract(sin(dot(v_uv * 913.0 + u_time, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 255.0;
      o = vec4(pow(c, vec3(1.0 / 2.2)), 1.0);
    }`;
    const VS_PART = GLSL_HEAD + `
    layout(location = 0) in vec4 a_seed;
    uniform mat4 u_vp;
    uniform mat4 u_view;
    uniform vec3 u_origin;
    uniform float u_inv;
    uniform float u_simt;
    uniform vec3 u_c;
    uniform vec3 u_s;
    uniform int u_axis;
    uniform float u_speed;
    uniform float u_therm;
    uniform float u_jit;
    uniform float u_psize;
    uniform float u_scale;
    out float v_k;
    out vec3 v_col;
    uniform vec3 u_color;
    uniform vec3 u_color2;
    void main() {
      vec3 r = a_seed.xyz;
      float len = u_s[u_axis];
      float along = fract(r[u_axis] + u_simt * u_speed / len * (0.75 + 0.5 * a_seed.w));
      vec3 p = r; p[u_axis] = along;
      float w = u_therm / max(u_jit, 1e-30) * 0.05;
      vec3 j = vec3(sin(u_simt * w * (1.0 + r.y) + r.z * 40.0), sin(u_simt * w * (1.3 + r.z) + r.x * 30.0), sin(u_simt * w * (0.8 + r.x) + r.y * 50.0));
      vec3 lm = u_c + (p - 0.5) * u_s + j * u_jit;
      lm = clamp(lm, u_c - u_s * 0.5, u_c + u_s * 0.5);
      vec3 wp = (lm - u_origin) * u_inv;
      vec4 vp = u_view * vec4(wp, 1.0);
      gl_Position = u_vp * vec4(wp, 1.0);
      gl_PointSize = clamp(u_psize * u_inv * u_scale / max(-vp.z, 1e-6), 1.5, 48.0);
      v_k = smoothstep(0.0, 0.06, along) * smoothstep(1.0, 0.94, along);
      v_col = a_seed.w < 0.5 ? u_color : u_color2;
    }`;
    const FS_PART = GLSL_HEAD + `
    in float v_k;
    in vec3 v_col;
    uniform float u_alpha;
    uniform float u_glow;
    out vec4 o;
    void main() { vec2 d = gl_PointCoord - 0.5; float g = exp(-dot(d, d) * 18.0); o = vec4(v_col * g * u_glow * v_k * u_alpha, 1.0); }`;
    const VS_LINE = GLSL_HEAD + `
    layout(location = 0) in vec4 a_p;
    uniform mat4 u_vp;
    uniform vec3 u_origin;
    uniform float u_inv;
    out float v_s;
    void main() { v_s = a_p.w; gl_Position = u_vp * vec4((a_p.xyz - u_origin) * u_inv, 1.0); }`;
    const FS_LINE = GLSL_HEAD + `
    in float v_s;
    uniform float u_simt;
    uniform float u_freq;
    uniform vec3 u_color;
    uniform float u_alpha;
    out vec4 o;
    void main() { float d = 0.35 + 0.65 * pow(0.5 + 0.5 * sin((v_s * 14.0 - u_simt * u_freq) * 6.2831853), 6.0); o = vec4(u_color * d * u_alpha, 1.0); }`;
    const FS_VOL = GLSL_HEAD + NOISE + `
    in vec3 v_wp;
    flat in vec4 v_i0;
    flat in vec4 v_i1;
    flat in vec4 v_i3;
    flat in vec4 v_i5;
    uniform vec3 u_eye;
    uniform vec3 u_origin;
    uniform float u_inv;
    uniform float u_simt;
    uniform float u_alpha;
    out vec4 o;
    void main() {
      vec3 c = (v_i0.xyz - u_origin) * u_inv, h = v_i1.xyz * u_inv * 0.5;
      vec3 rd = normalize(v_wp - u_eye), ro = u_eye - c;
      vec3 inv = 1.0 / rd, t0 = (-h - ro) * inv, t1 = (h - ro) * inv;
      vec3 tn = min(t0, t1), tf = max(t0, t1);
      float a = max(max(max(tn.x, tn.y), tn.z), 0.0), b = min(min(tf.x, tf.y), tf.z);
      if (b <= a) discard;
      float acc = 0.0, dt = (b - a) / 8.0, sc = max(max(h.x, h.y), h.z);
      for (int i = 0; i < 8; i++) {
        vec3 p = (ro + rd * (a + dt * (float(i) + 0.5))) / (h * 2.0);
        acc += (0.45 + 0.55 * vnoise(p * 5.0 - vec3(u_simt * v_i5.w, 0.0, 0.0))) * dt / sc;
      }
      float k = v_i3.z * acc * 0.45;
      o = vec4(mix(vec3(0.1, 0.55, 1.0), vec3(0.8, 1.0, 1.0), clamp(k * 0.5, 0.0, 1.0)) * k * u_alpha, 1.0);
    }`;

    const V3 = {
      add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
      mul: (a, s) => [a[0] * s, a[1] * s, a[2] * s], dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
      cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
      len: a => Math.hypot(a[0], a[1], a[2]), norm: a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
    };
    const M4 = {
      persp(fy, asp, n, f) { const t = 1 / Math.tan(fy / 2), o = new Float32Array(16); o[0] = t / asp; o[5] = t; o[10] = (f + n) / (n - f); o[11] = -1; o[14] = 2 * f * n / (n - f); return o; },
      ortho(r, n, f) { const o = new Float32Array(16); o[0] = 1 / r; o[5] = 1 / r; o[10] = -2 / (f - n); o[14] = -(f + n) / (f - n); o[15] = 1; return o; },
      look(eye, at, up) {
        const z = V3.norm(V3.sub(eye, at)), x = V3.norm(V3.cross(up, z)), y = V3.cross(z, x), o = new Float32Array(16);
        o[0] = x[0]; o[4] = x[1]; o[8] = x[2]; o[1] = y[0]; o[5] = y[1]; o[9] = y[2]; o[2] = z[0]; o[6] = z[1]; o[10] = z[2];
        o[12] = -V3.dot(x, eye); o[13] = -V3.dot(y, eye); o[14] = -V3.dot(z, eye); o[15] = 1; return o;
      },
      mul(a, b) { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s; } return o; }
    };
    function program(vs, fs) {
      const p = link(gl, vs, fs, "layer");
      const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
      for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i), nm = a.name.replace("[0]", ""); u[nm] = gl.getUniformLocation(p, a.name); }
      return { p, u };
    }
    function use(pr, vals) {
      gl.useProgram(pr.p);
      for (const k in vals) {
        const l = pr.u[k]; if (!l) continue; const v = vals[k];
        if (typeof v === "number") gl.uniform1f(l, v);
        else if (v.t === "i") gl.uniform1i(l, v.v);
        else if (v.length === 16 && !v.arr) gl.uniformMatrix4fv(l, false, v);
        else if (v.length === 2) gl.uniform2fv(l, v); else if (v.length === 3) gl.uniform3fv(l, v); else if (v.length === 4) gl.uniform4fv(l, v);
        else if (v.v3) gl.uniform3fv(l, v); else gl.uniform4fv(l, v);
      }
    }
    const I = v => ({ t: "i", v });

    /* unit meshes: a box, a cylinder along z and a sphere, all inside [-0.5, 0.5] */
    function meshCube() {
      const P = [], N = [], X = [];
      const f = (n, u, v) => { const b = P.length / 3; for (const [a, c] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { for (let i = 0; i < 3; i++) { P.push((n[i] + u[i] * a + v[i] * c) * 0.5); N.push(n[i]); } } X.push(b, b + 1, b + 2, b, b + 2, b + 3); };
      f([1, 0, 0], [0, 1, 0], [0, 0, 1]); f([-1, 0, 0], [0, 0, 1], [0, 1, 0]); f([0, 1, 0], [0, 0, 1], [1, 0, 0]);
      f([0, -1, 0], [1, 0, 0], [0, 0, 1]); f([0, 0, 1], [1, 0, 0], [0, 1, 0]); f([0, 0, -1], [0, 1, 0], [1, 0, 0]);
      return { P, N, X };
    }
    function meshCyl(M) {
      const P = [], N = [], X = [];
      for (let i = 0; i <= M; i++) { const a = i / M * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a); P.push(c * 0.5, s * 0.5, -0.5, c * 0.5, s * 0.5, 0.5); N.push(c, s, 0, c, s, 0); }
      for (let i = 0; i < M; i++) { const b = i * 2; X.push(b, b + 2, b + 1, b + 1, b + 2, b + 3); }
      for (const z of [-0.5, 0.5]) {
        const c0 = P.length / 3; P.push(0, 0, z); N.push(0, 0, Math.sign(z));
        for (let i = 0; i <= M; i++) { const a = i / M * 2 * Math.PI; P.push(Math.cos(a) * 0.5, Math.sin(a) * 0.5, z); N.push(0, 0, Math.sign(z)); }
        for (let i = 0; i < M; i++) z > 0 ? X.push(c0, c0 + 1 + i, c0 + 2 + i) : X.push(c0, c0 + 2 + i, c0 + 1 + i);
      }
      return { P, N, X };
    }
    function meshSphere(A, B) {
      const P = [], N = [], X = [];
      for (let j = 0; j <= B; j++) for (let i = 0; i <= A; i++) {
        const t = j / B * Math.PI, p = i / A * 2 * Math.PI, n = [Math.sin(t) * Math.cos(p), Math.sin(t) * Math.sin(p), Math.cos(t)];
        P.push(n[0] * 0.5, n[1] * 0.5, n[2] * 0.5); N.push(...n);
      }
      for (let j = 0; j < B; j++) for (let i = 0; i < A; i++) { const a = j * (A + 1) + i, b = a + A + 1; X.push(a, b, a + 1, a + 1, b, b + 1); }
      return { P, N, X };
    }
    const FLOATS = 28;
    function meshBufs(m) {
      const pb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, pb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(m.P), gl.STATIC_DRAW);
      const nb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, nb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(m.N), gl.STATIC_DRAW);
      const ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
      const big = m.P.length / 3 > 65535; gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, big ? new Uint32Array(m.X) : new Uint16Array(m.X), gl.STATIC_DRAW);
      return { pb, nb, ib, count: m.X.length, type: big ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT };
    }
    function batchVao(mb, data) {
      const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, mb.pb); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, mb.nb); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, mb.ib);
      const inst = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, inst); gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW);
      for (let k = 0; k < 7; k++) { gl.enableVertexAttribArray(2 + k); gl.vertexAttribPointer(2 + k, 4, gl.FLOAT, false, FLOATS * 4, k * 16); gl.vertexAttribDivisor(2 + k, 1); }
      gl.bindVertexArray(null);
      return { vao, inst };
    }
    /* a render target: colour textures and an optional depth buffer */
    function target(w, h, fmts, depth) {
      const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
      const tex = fmts.map((f, i) => {
        const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
        gl.texStorage2D(gl.TEXTURE_2D, 1, f, w, h);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, t, 0);
        return t;
      });
      let db = null;
      if (depth === true) { db = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, db); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, db); }
      else if (depth) gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depth);
      if (fmts.length) gl.drawBuffers(fmts.map((_, i) => gl.COLOR_ATTACHMENT0 + i));
      return { fb, tex, db, w, h };
    }
    function free(t) { if (!t) return; gl.deleteFramebuffer(t.fb); t.tex.forEach(x => gl.deleteTexture(x)); if (t.db) gl.deleteRenderbuffer(t.db); }
    const MAT = new Float32Array(184 * 4);
    materials.forEach((m, i) => {
      const o = i * 16;
      MAT.set([m.base[0], m.base[1], m.base[2], m.type, m.metal, m.rough, m.f0, m.coat], o);
      MAT.set([m.p[0], m.p[1], m.p[2], m.p[3], m.sss[0], m.sss[1], m.sss[2], m.emit], o + 8);
    });
    function rand(i, k) { const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x); }
    /* the renderer: shadow map, scene with materials, see-through parts, particles, field lines, glow volumes, then ambient occlusion, depth of field, bloom and tone mapping */
    const hdr = !!gl.getExtension("EXT_color_buffer_float");
    gl.getExtension("OES_texture_float_linear");
    const CF = hdr ? gl.RGBA16F : gl.RGBA8;
    const PR = {
      mesh: program(VS_MESH, FS_MESH), depth: program(VS_MESH, FS_DEPTH), bg: program(VS_QUAD, FS_BG), ssao: program(VS_QUAD, FS_SSAO),
      blur: program(VS_QUAD, FS_BLUR), down: program(VS_QUAD, FS_DOWN), up: program(VS_QUAD, FS_UP), dof: program(VS_QUAD, FS_DOF),
      fin: program(VS_QUAD, FS_FINAL), part: program(VS_PART, FS_PART), line: program(VS_LINE, FS_LINE), vol: program(VS_MESH, FS_VOL)
    };
    const MB = { cube: meshBufs(meshCube()), cyl: meshBufs(meshCyl(40)), sphere: meshBufs(meshSphere(28, 16)) };
    const quadVao = gl.createVertexArray();
    const KER = new Float32Array(36);
    for (let i = 0; i < 12; i++) { const a = rand(i, 9) * 6.2831853, z = rand(i, 10), r = Math.sqrt(1 - z * z), s = 0.25 + 0.75 * Math.pow((i + 1) / 12, 2); KER.set([Math.cos(a) * r * s, Math.sin(a) * r * s, z * s], i * 3); }
    KER.v3 = true;
    MAT.arr = true;

    function points(data) {
      const vao = gl.createVertexArray();
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
      gl.bindVertexArray(null);
      return vao;
    }

    // Retain handles privately. A changed instance array only needs a new revision.
    const prepared = new WeakMap();
    function prepare(layer) {
      const input = layer.l;
      let l = prepared.get(input);
      if (!l) {
        const batches = input.batches.map(b => {
          const mb = typeof b.mesh === "string" ? MB[b.mesh] : meshBufs(b.mesh);
          if (!mb || b.data.length !== b.n * FLOATS) throw new RangeError("Invalid instance batch");
          return { mb, mesh: b.mesh, tr: b.tr, n: b.n, revision: b.revision, ...batchVao(mb, b.data) };
        });
        l = {
          batches, trange: input.trange, fade: input.fade,
          parts3: input.parts3.map(p => ({ ...p, vao: points(p.seeds) })),
          lines: input.lines.map(f => ({ ...f, vao: points(f.points) })),
          volumeCount: input.volData.length / FLOATS,
          volVao: input.volData.length ? batchVao(MB.cube, input.volData).vao : null,
        };
        prepared.set(input, l);
      } else {
        input.batches.forEach((b, i) => {
          const cache = l.batches[i];
          if (b.revision === cache.revision) return;
          gl.bindBuffer(gl.ARRAY_BUFFER, cache.inst);
          gl.bufferSubData(gl.ARRAY_BUFFER, 0, b.data);
          cache.revision = b.revision;
        });
      }
      return { ...layer, l };
    }
    let RT = null, SH = null;
    function targets(W, H) {
      if (RT && RT.W === W && RT.H === H) return RT;
      if (RT) { free(RT.main); free(RT.fwd); free(RT.ao); free(RT.ao2); free(RT.dof); RT.bl.forEach(free); }
      const main = target(W, H, [CF, gl.RGBA16F], true);
      const fwd = target(W, H, [], main.db); gl.bindFramebuffer(gl.FRAMEBUFFER, fwd.fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, main.tex[0], 0); gl.drawBuffers([gl.COLOR_ATTACHMENT0]);
      const h2 = [Math.max(1, W >> 1), Math.max(1, H >> 1)];
      const bl = []; let w = h2[0], h = h2[1]; for (let i = 0; i < 5; i++) { bl.push(target(w, h, [CF])); w = Math.max(1, w >> 1); h = Math.max(1, h >> 1); }
      RT = { W, H, main, fwd, ao: target(h2[0], h2[1], [gl.RGBA8]), ao2: target(h2[0], h2[1], [gl.RGBA8]), dof: target(h2[0], h2[1], [CF]), bl };
      return RT;
    }
    function shadowTarget() {
      if (SH) return SH;
      const fb = gl.createFramebuffer(), t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT32F, 2048, 2048);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, t, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE);
      SH = { fb, t }; return SH;
    }
    function tex(unit, t) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); return I(unit); }
    function quad(pr, vals, t) { gl.bindFramebuffer(gl.FRAMEBUFFER, t ? t.fb : null); gl.viewport(0, 0, t ? t.w : RT.W, t ? t.h : RT.H); use(pr, vals); gl.bindVertexArray(quadVao); gl.drawArrays(gl.TRIANGLES, 0, 3); }

    /* one frame: cam has eye (view units, target at the origin), view and projection; layers [{l, alpha, origin, fade}] */
    function render(cam, scene, opt) {
      const layers = scene.map(prepare);
      const W = cv.width, H = cv.height, rt = targets(W, H), q = opt.q;
      const common = { u_view: cam.view, u_vp: cam.vp, u_inv: 1 / cam.d, u_eye: cam.eye, u_time: opt.time, u_px: 2 * Math.tan(cam.fov / 2) / Math.max(1, cv.height) };
      /* shadows from the key light */
      const Ld = V3.norm([-0.45, -0.6, 0.85]);
      const lv = M4.look(V3.mul(Ld, cam.shadowR * 3), [0, 0, 0], Math.abs(Ld[2]) > 0.99 ? [0, 1, 0] : [0, 0, 1]);
      const lvp = M4.mul(M4.ortho(cam.shadowR, 0.01, cam.shadowR * 6), lv);
      if (q.shadows) {
        const sh = shadowTarget(); gl.bindFramebuffer(gl.FRAMEBUFFER, sh.fb); gl.viewport(0, 0, 2048, 2048);
        gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT); gl.disable(gl.BLEND); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 3);
        for (const ly of layers) { if (ly.alpha < 0.5) continue; use(PR.depth, Object.assign({}, common, { u_vp: lvp, u_origin: ly.origin, u_simt: ly.simt }));
          for (const b of ly.l.batches) if (!b.tr) { gl.bindVertexArray(b.vao); gl.drawElementsInstanced(gl.TRIANGLES, b.mb.count, b.mb.type, 0, b.n); } }
        gl.disable(gl.POLYGON_OFFSET_FILL);
      }
      /* the scene: background, then every opaque part */
      gl.bindFramebuffer(gl.FRAMEBUFFER, rt.main.fb); gl.viewport(0, 0, W, H);
      gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);
      gl.clearDepth(1); gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.disable(gl.DEPTH_TEST); gl.depthMask(false); quad(PR.bg, { u_res: [W, H], u_time: opt.time }, rt.main);
      gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.BLEND); gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK);
      const shadowU = tex(5, q.shadows ? shadowTarget().t : null);
      const meshU = ly => Object.assign({}, common, { u_origin: ly.origin, u_simt: ly.simt, u_mat: MAT, u_shadow: shadowU, u_lvp: lvp, u_ldir: Ld, u_thermal: opt.thermal ? 1 : 0,
        u_hover: ly.hover !== undefined ? ly.hover : -1, u_trange: ly.l.trange, u_alpha: ly.alpha, u_d: cam.d, u_fade: ly.l.fade || 0.02, u_shadows: q.shadows ? 1 : 0, u_ghost: 0,
        u_fadePart: ly.fadePart !== undefined ? ly.fadePart : -99, u_fadeK: ly.fadeK !== undefined ? ly.fadeK : 1 });
      for (const ly of layers) {
        if (ly.alpha < 0.995) continue;
        use(PR.mesh, meshU(ly));
        for (const b of ly.l.batches) if (!b.tr) { if (b.mesh !== "cube") gl.disable(gl.CULL_FACE); else gl.enable(gl.CULL_FACE); gl.bindVertexArray(b.vao); gl.drawElementsInstanced(gl.TRIANGLES, b.mb.count, b.mb.type, 0, b.n); }
      }
      /* see-through parts and levels fading in or out, then light: particles, field lines, glow volumes */
      gl.bindFramebuffer(gl.FRAMEBUFFER, rt.fwd.fb); gl.depthMask(false); gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE); gl.disable(gl.CULL_FACE);
      for (const ly of layers) {
        if (ly.alpha < 0.005) continue;
        use(PR.mesh, meshU(ly));
        for (const b of ly.l.batches) if (b.tr || ly.alpha < 0.995) { gl.bindVertexArray(b.vao); gl.drawElementsInstanced(gl.TRIANGLES, b.mb.count, b.mb.type, 0, b.n); }
      }
      gl.blendFunc(gl.ONE, gl.ONE);
      const asp = W / H;
      for (const ly of layers) {
        if (ly.alpha < 0.005) continue;
        for (const p of ly.l.parts3) {
          /* particles run only between their start and end times, when they have them */
          if ((p.from !== undefined && ly.simt < p.from) || (p.until !== undefined && ly.simt >= p.until)) continue;
          use(PR.part, Object.assign({}, common, { u_origin: ly.origin, u_simt: ly.simt, u_c: p.c, u_s: p.s, u_axis: I(p.axis), u_speed: p.speed, u_therm: p.therm, u_jit: p.jit,
            u_psize: p.psize, u_scale: H / 2 / Math.tan(cam.fov / 2), u_color: p.color, u_color2: p.color2, u_alpha: ly.alpha, u_glow: p.glow }));
          gl.bindVertexArray(p.vao); gl.drawArrays(gl.POINTS, 0, Math.round(p.cnt * (q.particles || 1)));
        }
        for (const f of ly.l.lines) { use(PR.line, Object.assign({}, common, { u_origin: ly.origin, u_simt: ly.simt, u_freq: f.freq, u_color: f.color, u_alpha: ly.alpha * 1.6 })); gl.bindVertexArray(f.vao); gl.drawArrays(gl.LINES, 0, f.n); }
        if (ly.l.volVao) {
          gl.enable(gl.CULL_FACE); gl.cullFace(gl.FRONT);
          use(PR.vol, Object.assign({}, common, { u_origin: ly.origin, u_simt: ly.simt, u_alpha: ly.alpha }));
          gl.bindVertexArray(ly.l.volVao); gl.drawElementsInstanced(gl.TRIANGLES, MB.cube.count, MB.cube.type, 0, ly.l.volumeCount);
          gl.cullFace(gl.BACK); gl.disable(gl.CULL_FACE);
        }
      }
      gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.depthMask(true);
      /* post: ambient occlusion, depth of field, bloom, tone mapping */
      const half = [1 / rt.ao.w, 1 / rt.ao.h];
      if (q.ssao) {
        quad(PR.ssao, { u_nd: tex(0, rt.main.tex[1]), u_tan: [Math.tan(cam.fov / 2) * asp, Math.tan(cam.fov / 2)], u_radius: 0.045, u_k: KER }, rt.ao);
        quad(PR.blur, { u_src: tex(0, rt.ao.tex[0]), u_px: half }, rt.ao2);
      }
      if (q.dof) quad(PR.dof, { u_src: tex(0, rt.main.tex[0]), u_nd: tex(1, rt.main.tex[1]), u_px: half, u_focus: cam.focus, u_aperture: cam.aperture }, rt.dof);
      if (q.bloom) {
        let src = rt.main.tex[0], px = [1 / W, 1 / H];
        rt.bl.forEach((t, i) => { quad(PR.down, { u_src: tex(0, src), u_px: px, u_first: i === 0 ? 1 : 0, u_thresh: 1.1 }, t); src = t.tex[0]; px = [1 / t.w, 1 / t.h]; });
        gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
        for (let i = rt.bl.length - 1; i > 0; i--) { const s = rt.bl[i], d = rt.bl[i - 1]; quad(PR.up, { u_src: tex(0, s.tex[0]), u_px: [1 / s.w, 1 / s.h] }, d); }
        gl.disable(gl.BLEND);
      }
      quad(PR.fin, { u_col: tex(0, rt.main.tex[0]), u_nd: tex(1, rt.main.tex[1]), u_ao: tex(2, rt.ao2.tex[0]), u_bloom: tex(3, rt.bl[0].tex[0]), u_dof: tex(4, rt.dof.tex[0]),
        u_useAo: q.ssao ? 1 : 0, u_useDof: q.dof ? 1 : 0, u_bloomK: q.bloom ? 0.32 : 0, u_exposure: 1.0, u_time: opt.time % 100, u_focus: cam.focus, u_aperture: cam.aperture }, null);
    }
    return { render, hdr, instanceSize: FLOATS, vectors: V3, matrices: M4 };
  }

  function field(gl, { mesh }) {
    const MAX_LIGHTS = 64, MAX_WAVES = 4;
    if (!(mesh instanceof Float32Array) || mesh.length % 18 !== 0) throw new RangeError("Invalid triangle mesh");

    const SKY_VS = `#version 300 es
  in vec2 aPos; out vec2 vUv;
  void main() { vUv = aPos * 0.5 + 0.5; gl_Position = vec4(aPos, 0.999, 1.0); }`;
    const SKY_FS = `#version 300 es
  precision highp float;
  in vec2 vUv; out vec4 o;
  uniform float uLight, uTime, uDpr;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  void main() {
    vec3 top = mix(vec3(0.010, 0.014, 0.032), vec3(0.045, 0.115, 0.20), uLight);
    vec3 low = mix(vec3(0.026, 0.040, 0.085), vec3(0.14, 0.27, 0.33), uLight);
    float dusk = smoothstep(0.0, 0.3, uLight) * (1.0 - smoothstep(0.35, 0.9, uLight));
    low += vec3(0.30, 0.13, 0.07) * dusk;
    vec3 c = mix(low, top, smoothstep(0.0, 1.0, vUv.y));
    vec2 cell = floor(gl_FragCoord.xy / (3.0 * uDpr));
    float h = hash(cell);
    float star = step(0.9966, h) * (0.55 + 0.45 * sin(uTime * 1.3 + h * 90.0));
    c += vec3(0.72, 0.8, 1.0) * star * (1.0 - uLight) * smoothstep(0.25, 0.85, vUv.y) * 0.75;
    o = vec4(c, 1.0);
  }`;

    const GROUND_VS = `#version 300 es
  in vec2 aXZ;
  uniform mat4 uVP; uniform sampler2D uA, uB; uniform float uMix;
  out vec3 vPos; out float vGrass;
  float grassAt(vec2 xz) {
    vec2 uv = clamp((xz + 1.0) * 0.5, 0.0, 1.0);
    return mix(texture(uA, uv).r, texture(uB, uv).r, uMix);
  }
  void main() {
    float g = grassAt(aXZ);
    float edge = max(abs(aXZ.x), abs(aXZ.y));
    float h = (g * 0.16 + 0.015 * sin(aXZ.x * 5.0 + 1.3) * cos(aXZ.y * 4.0)) * (1.0 - smoothstep(1.0, 1.3, edge));
    vPos = vec3(aXZ.x, h, aXZ.y);
    vGrass = g;
    gl_Position = uVP * vec4(vPos, 1.0);
  }`;
    const GROUND_FS = `#version 300 es
  precision highp float;
  in vec3 vPos; in float vGrass; out vec4 o;
  uniform vec3 uSun; uniform float uLight, uTime;
  uniform vec4 uLights[${MAX_LIGHTS}]; uniform int uLightCount;
  uniform vec4 uRing; uniform vec3 uRingColor;
  uniform vec4 uWaves[${MAX_WAVES}];
  void main() {
    vec3 n = normalize(cross(dFdx(vPos), dFdy(vPos)));
    if (n.y < 0.0) n = -n;
    float diff = max(dot(n, uSun), 0.0);
    vec3 soil = vec3(0.055, 0.065, 0.09);
    vec3 grass = vec3(0.06, 0.44, 0.36);
    float g = smoothstep(0.03, 0.9, vGrass);
    vec3 base = mix(soil, grass, g);
    vec3 amb = mix(vec3(0.16, 0.19, 0.34), vec3(0.3, 0.36, 0.42), uLight);
    vec3 col = base * (amb + diff * (uLight * vec3(0.85, 0.8, 0.7) + (1.0 - uLight) * vec3(0.1, 0.13, 0.22)));
    col += grass * g * 0.16 * (1.0 - uLight);
    float inside = 1.0 - step(1.0, max(abs(vPos.x), abs(vPos.z)));
    vec2 cell = (vPos.xz + 1.0) * 6.0;
    vec2 f = abs(fract(cell - 0.5) - 0.5) / fwidth(cell);
    float line = 1.0 - min(min(f.x, f.y), 1.0);
    col += vec3(0.4, 0.75, 1.0) * line * 0.09 * inside;
    for (int i = 0; i < ${MAX_LIGHTS}; i++) {
      if (i >= uLightCount) break;
      vec4 fl = uLights[i];
      vec2 d = vPos.xz - fl.xz;
      col += vec3(0.75, 0.95, 0.4) * fl.w * exp(-dot(d, d) / 0.018) * 0.55;
    }
    float dh = distance(vPos.xz, uRing.xy);
    col += uRingColor * smoothstep(0.014, 0.0, abs(dh - uRing.z)) * uRing.w * 0.6;
    col += uRingColor * exp(-dh * dh / 0.003) * 0.3;
    for (int i = 0; i < ${MAX_WAVES}; i++) {
      vec4 w = uWaves[i];
      float dw = distance(vPos.xz, w.xy);
      col += vec3(1.0, 0.42, 0.24) * smoothstep(0.035, 0.0, abs(dw - w.z)) * w.w;
    }
    float edge = max(abs(vPos.x), abs(vPos.z));
    o = vec4(col, 1.0 - smoothstep(0.92, 1.3, edge));
  }`;

    const MARKER_VS = `#version 300 es
  in vec3 aPos; in vec3 aNormal; in vec4 aInst; in vec4 aStyle; in float aGlow;
  uniform mat4 uVP;
  out vec3 vN; out vec3 vColor; out float vGlow;
  void main() {
    float c = cos(aInst.w), s = sin(aInst.w);
    vec3 p = aPos * aStyle.x;
    vN = vec3(c * aNormal.x - s * aNormal.z, aNormal.y, s * aNormal.x + c * aNormal.z);
    vColor = aStyle.yzw; vGlow = aGlow;
    gl_Position = uVP * vec4(vec3(c * p.x - s * p.z, p.y, s * p.x + c * p.z) + aInst.xyz, 1.0);
  }`;
    const MARKER_FS = `#version 300 es
  precision highp float;
  in vec3 vN; in vec3 vColor; in float vGlow; out vec4 o;
  uniform vec3 uSun; uniform float uLight;
  void main() {
    float d = max(dot(normalize(vN), uSun), 0.0);
    vec3 amb = mix(vec3(0.22, 0.24, 0.38), vec3(0.5, 0.55, 0.6), uLight);
    o = vec4(vColor * (amb + d * (0.25 + 0.75 * uLight)) + vColor * vGlow, 1.0);
  }`;

    const LINE_VS = `#version 300 es
  in vec3 aPos; in vec4 aColor; uniform mat4 uVP; out vec4 vC;
  void main() { vC = aColor; gl_Position = uVP * vec4(aPos, 1.0); }`;
    const LINE_FS = `#version 300 es
  precision highp float;
  in vec4 vC; out vec4 o;
  void main() { o = vC; }`;

    const POINT_VS = `#version 300 es
  in vec3 aPos; in float aI; uniform mat4 uVP; uniform float uPx; out float vI;
  void main() {
    vI = aI;
    gl_Position = uVP * vec4(aPos, 1.0);
    gl_PointSize = uPx * (0.45 + 1.7 * aI) / gl_Position.w;
  }`;
    const POINT_FS = `#version 300 es
  precision highp float;
  in float vI; out vec4 o;
  void main() {
    vec2 d = gl_PointCoord * 2.0 - 1.0;
    float r2 = dot(d, d);
    if (r2 > 1.0) discard;
    float a = exp(-r2 * 3.5);
    vec3 c = mix(vec3(0.45, 0.8, 0.3), vec3(1.0, 0.98, 0.62), vI);
    o = vec4(c * a * (0.14 + vI), 1.0);
  }`;

    function compile(gl, vs, fs) {
      const prog = link(gl, vs, fs, "field");
      const cache = {};
      return {
        prog,
        u: (name) => (name in cache ? cache[name] : (cache[name] = gl.getUniformLocation(prog, name))),
        a: (name) => gl.getAttribLocation(prog, name),
      };
    }

    const sky = compile(gl, SKY_VS, SKY_FS), ground = compile(gl, GROUND_VS, GROUND_FS);
    const marker = compile(gl, MARKER_VS, MARKER_FS), line = compile(gl, LINE_VS, LINE_FS), point = compile(gl, POINT_VS, POINT_FS);

    // Sky: one triangle over the screen.
    const skyVao = gl.createVertexArray();
    gl.bindVertexArray(skyVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(sky.a("aPos"));
    gl.vertexAttribPointer(sky.a("aPos"), 2, gl.FLOAT, false, 0, 0);

    // Ground: a grid wider than the field, faded at its rim.
    const GRID = 140, EXT = 1.32;
    const groundVerts = new Float32Array((GRID + 1) * (GRID + 1) * 2);
    for (let j = 0, k = 0; j <= GRID; j++) for (let i = 0; i <= GRID; i++) {
      groundVerts[k++] = -EXT + (2 * EXT * i) / GRID;
      groundVerts[k++] = -EXT + (2 * EXT * j) / GRID;
    }
    const groundIdx = new Uint16Array(GRID * GRID * 6);
    for (let j = 0, k = 0; j < GRID; j++) for (let i = 0; i < GRID; i++) {
      const a = j * (GRID + 1) + i, b = a + 1, c = a + GRID + 1, d = c + 1;
      groundIdx.set([a, c, b, b, c, d], k);
      k += 6;
    }
    const groundVao = gl.createVertexArray();
    gl.bindVertexArray(groundVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, groundVerts, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(ground.a("aXZ"));
    gl.vertexAttribPointer(ground.a("aXZ"), 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, groundIdx, gl.STATIC_DRAW);

    function grassTexture() {
      const t = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      return t;
    }
    const texA = grassTexture(), texB = grassTexture();
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    function upload(tex, cells, side) {
      const data = new Uint8Array(side * side);
      for (let i = 0; i < data.length; i++) data[i] = Math.round(Math.min(Math.max(cells[i], 0), 1) * 255);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, side, side, 0, gl.RED, gl.UNSIGNED_BYTE, data);
    }

    // One triangle mesh, instanced once per marker.
    const markerVao = gl.createVertexArray();
    gl.bindVertexArray(markerVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, mesh, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(marker.a("aPos"));
    gl.vertexAttribPointer(marker.a("aPos"), 3, gl.FLOAT, false, 24, 0);
    gl.enableVertexAttribArray(marker.a("aNormal"));
    gl.vertexAttribPointer(marker.a("aNormal"), 3, gl.FLOAT, false, 24, 12);
    const instBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, instBuf);
    for (const [name, size, offset] of [["aInst", 4, 0], ["aStyle", 4, 16], ["aGlow", 1, 32]]) {
      const loc = marker.a(name);
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 36, offset);
      gl.vertexAttribDivisor(loc, 1);
    }

    const lineVao = gl.createVertexArray(), lineBuf = gl.createBuffer();
    gl.bindVertexArray(lineVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, lineBuf);
    gl.enableVertexAttribArray(line.a("aPos"));
    gl.vertexAttribPointer(line.a("aPos"), 3, gl.FLOAT, false, 28, 0);
    gl.enableVertexAttribArray(line.a("aColor"));
    gl.vertexAttribPointer(line.a("aColor"), 4, gl.FLOAT, false, 28, 12);

    const pointVao = gl.createVertexArray(), pointBuf = gl.createBuffer();
    gl.bindVertexArray(pointVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, pointBuf);
    gl.enableVertexAttribArray(point.a("aPos"));
    gl.vertexAttribPointer(point.a("aPos"), 3, gl.FLOAT, false, 16, 0);
    gl.enableVertexAttribArray(point.a("aI"));
    gl.vertexAttribPointer(point.a("aI"), 1, gl.FLOAT, false, 16, 12);
    gl.bindVertexArray(null);

    function uploadField(slot, cells, side) {
      if ((slot !== 0 && slot !== 1) || cells.length !== side * side) throw new RangeError("Invalid height field");
      upload(slot === 0 ? texA : texB, cells, side);
    }
    function render({ width, height, dpr, vp, k, sun, light, wall, ring, tint, lights, waves, inst, seg, points }) {
      const n = points.length / 4;
      if (n > MAX_LIGHTS || lights.length !== MAX_LIGHTS * 4 || waves.length !== MAX_WAVES * 4 ||
          inst.length % 9 || seg.length % 14 || points.length % 4) throw new RangeError("Invalid field frame");
      gl.viewport(0, 0, width, height);
      gl.clearColor(0, 0, 0, 1);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

      gl.disable(gl.DEPTH_TEST);
      gl.disable(gl.BLEND);
      gl.useProgram(sky.prog);
      gl.uniform1f(sky.u("uLight"), light);
      gl.uniform1f(sky.u("uTime"), wall);
      gl.uniform1f(sky.u("uDpr"), dpr);
      gl.bindVertexArray(skyVao);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      gl.enable(gl.DEPTH_TEST);
      gl.depthMask(true);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.useProgram(ground.prog);
      gl.uniformMatrix4fv(ground.u("uVP"), false, vp);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, texA);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, texB);
      gl.uniform1i(ground.u("uA"), 0);
      gl.uniform1i(ground.u("uB"), 1);
      gl.uniform1f(ground.u("uMix"), k);
      gl.uniform3fv(ground.u("uSun"), sun);
      gl.uniform1f(ground.u("uLight"), light);
      gl.uniform1f(ground.u("uTime"), wall);
      gl.uniform4fv(ground.u("uLights"), lights);
      gl.uniform1i(ground.u("uLightCount"), n);
      gl.uniform4fv(ground.u("uRing"), ring);
      gl.uniform3fv(ground.u("uRingColor"), tint);
      gl.uniform4fv(ground.u("uWaves"), waves);
      gl.bindVertexArray(groundVao);
      gl.drawElements(gl.TRIANGLES, groundIdx.length, gl.UNSIGNED_SHORT, 0);

      gl.disable(gl.BLEND);
      gl.useProgram(marker.prog);
      gl.uniformMatrix4fv(marker.u("uVP"), false, vp);
      gl.uniform3fv(marker.u("uSun"), sun);
      gl.uniform1f(marker.u("uLight"), light);
      gl.bindVertexArray(markerVao);
      gl.bindBuffer(gl.ARRAY_BUFFER, instBuf);
      gl.bufferData(gl.ARRAY_BUFFER, inst, gl.DYNAMIC_DRAW);
      gl.drawArraysInstanced(gl.TRIANGLES, 0, mesh.length / 6, inst.length / 9);
      if (seg.length) {
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
        gl.depthMask(false);
        gl.useProgram(line.prog);
        gl.uniformMatrix4fv(line.u("uVP"), false, vp);
        gl.bindVertexArray(lineVao);
        gl.bindBuffer(gl.ARRAY_BUFFER, lineBuf);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(seg), gl.DYNAMIC_DRAW);
        gl.drawArrays(gl.LINES, 0, seg.length / 7);
      }

      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE);
      gl.depthMask(false);
      gl.useProgram(point.prog);
      gl.uniformMatrix4fv(point.u("uVP"), false, vp);
      gl.uniform1f(point.u("uPx"), height * 0.045);
      gl.bindVertexArray(pointVao);
      gl.bindBuffer(gl.ARRAY_BUFFER, pointBuf);
      gl.bufferData(gl.ARRAY_BUFFER, points, gl.DYNAMIC_DRAW);
      gl.drawArrays(gl.POINTS, 0, n);
      gl.depthMask(true);
      gl.bindVertexArray(null);

    }
    return { uploadField, render, maxLights: MAX_LIGHTS, maxWaves: MAX_WAVES };
  }

  function terrain(gl, options) {
    const { quality: QUALITY, limits: MAX, blades, meshA, meshB, albedo, linkColor, side: SIDE } = options;
    const GROUND_RES = 256, GRID = 192, LINK_SEGMENTS = 40, CELLS = SIDE * SIDE;
    const EXT = options.extent;
    const [scaleA, scaleB, drop] = options.heights;
    if (![EXT, scaleA, scaleB, drop].every(Number.isFinite)) throw new TypeError("Invalid terrain scale");
    if (blades.length < QUALITY[0].blades * 4 || meshA.length % 30 || meshB.length % 30) {
      throw new RangeError("Invalid terrain geometry");
    }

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
    return reliefAt(xz) - ${drop} * edge * edge + rim * (${scaleA} * f.x + ${scaleB} * f.y);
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

      arc: {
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

      model: {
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


    const { fmt, programs, buffer, attrib, vao, ubo, fullscreen, frame, data } =
      terrainPipeline(gl, header, SHADERS, false);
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

    const grass = vao(() => {
      buffer(new Float32Array([-1, 0, 1, 0, -1, 0.34, 1, 0.34, -1, 0.68, 1, 0.68, 0, 1]));
      attrib(0, 2, 8, 0);
      buffer(blades);
      attrib(1, 4, 16, 0, 1);
    });

    const arcStrip = new Float32Array((LINK_SEGMENTS + 1) * 4);
    for (let s = 0; s <= LINK_SEGMENTS; s++) arcStrip.set([s / LINK_SEGMENTS, -1, s / LINK_SEGMENTS, 1], s * 4);
    const inst = {
      arcs: new Float32Array(32 * 12),
      groupA: new Float32Array(MAX.groupA * 16),
      groupB: new Float32Array(4 * 16),
      sprites: new Float32Array(MAX.sprites * 8),
      splats: new Float32Array(MAX.splats * 8),
      ribbon: new Float32Array(MAX.ribbon * 9),
    };
    const arcBuf = buffer(inst.arcs.byteLength, gl.DYNAMIC_DRAW);
    const arcs = vao(() => {
      buffer(arcStrip);
      attrib(0, 2, 8, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, arcBuf);
      attrib(1, 4, 48, 0, 1); attrib(2, 4, 48, 16, 1); attrib(3, 4, 48, 32, 1);
    });

    const modelVao = (mesh, instBuf) => vao(() => {
      buffer(mesh);
      attrib(0, 3, 40, 0); attrib(1, 3, 40, 12); attrib(2, 4, 40, 24);
      gl.bindBuffer(gl.ARRAY_BUFFER, instBuf);
      for (let i = 0; i < 4; i++) attrib(3 + i, 4, 64, i * 16, 1);
    });
    const firstBuf = buffer(inst.groupA.byteLength, gl.DYNAMIC_DRAW);
    const secondBuf = buffer(inst.groupB.byteLength, gl.DYNAMIC_DRAW);
    const firstVao = modelVao(meshA, firstBuf), secondVao = modelVao(meshB, secondBuf);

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

    function uploadField(slot, n, p) {
      if ((slot !== 0 && slot !== 1) || n.length !== CELLS || p.length !== CELLS) {
        throw new RangeError("Invalid two-channel field");
      }
      for (let i = 0; i < CELLS; i++) { fieldData[i * 2] = n[i]; fieldData[i * 2 + 1] = p[i]; }
      gl.bindTexture(gl.TEXTURE_2D, fields[slot]);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, SIDE, SIDE, gl.RG, gl.FLOAT, fieldData);
    }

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
      gl.bufferSubData(gl.UNIFORM_BUFFER, 0, data);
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

      const model = programs.model;
      gl.useProgram(model.prog);
      if (v.counts.groupA) {
        gl.uniform3fv(model.u("uAlbedo"), albedo.a);
        gl.uniform3fv(model.u("uRim"), v.firstRim);
        gl.bindBuffer(gl.ARRAY_BUFFER, firstBuf);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, inst.groupA, 0, v.counts.groupA * 16);
        gl.bindVertexArray(firstVao);
        gl.drawArraysInstanced(gl.TRIANGLES, 0, meshA.length / 10, v.counts.groupA);
      }
      if (v.counts.groupB) {
        gl.uniform3fv(model.u("uAlbedo"), albedo.b);
        gl.uniform3fv(model.u("uRim"), v.secondRim);
        gl.bindBuffer(gl.ARRAY_BUFFER, secondBuf);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, inst.groupB, 0, v.counts.groupB * 16);
        gl.bindVertexArray(secondVao);
        gl.drawArraysInstanced(gl.TRIANGLES, 0, meshB.length / 10, v.counts.groupB);
      }

      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE);
      gl.depthMask(false);
      if (v.counts.arcs) {
        gl.useProgram(programs.arc.prog);
        gl.uniform3fv(programs.arc.u("uColor"), linkColor);
        gl.bindBuffer(gl.ARRAY_BUFFER, arcBuf);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, inst.arcs, 0, v.counts.arcs * 12);
        gl.bindVertexArray(arcs);
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, (LINK_SEGMENTS + 1) * 2, v.counts.arcs);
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

    return { hdr: fmt.hdr, frame, inst, resize, render, uploadField };
  }

  function landscape(gl, options) {
    const { quality: QUALITY, limits: MAX, side: UP, extent: HALF, groundExtent: GROUND_EXT } = options;
    const GROUND_RES = 512, TERRAIN_GRID = 255, VSTRIDE = 18;
    if (![HALF, GROUND_EXT].every(Number.isFinite)) throw new TypeError("Invalid landscape extent");
    const hash = (n) => { const s = Math.sin(n * 12.9898 + 78.233) * 43758.5453; return s - Math.floor(s); };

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

      object: {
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

      objectShadow: {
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


    const { fmt, programs, buffer, attrib, vao, ubo, fullscreen, frame, data } =
      terrainPipeline(gl, header, SHADERS, true);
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

    // Mesh descriptors retain CPU data for picking. Device handles stay private.
    const meshes = new Map(), handles = new WeakMap();
    function addMesh(key, body) {
      if (meshes.has(key)) throw new Error("Duplicate mesh key");
      if (body.data.length % VSTRIDE || body.index.length % 3) throw new RangeError("Invalid mesh");
      const descriptor = { key, body, refs: 0, idle: 0 };
      const m = { vbo: gl.createBuffer(), ibo: gl.createBuffer() };
      m.vao = vao(() => {
        gl.bindBuffer(gl.ARRAY_BUFFER, m.vbo);
        gl.bufferData(gl.ARRAY_BUFFER, body.data, gl.STATIC_DRAW);
        const s = VSTRIDE * 4;
        attrib(0, 3, s, 0); attrib(1, 3, s, 12); attrib(2, 4, s, 24); attrib(3, 4, s, 40); attrib(4, 4, s, 56);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.ibo);
        gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, body.index, gl.STATIC_DRAW);
      });
      handles.set(descriptor, m);
      meshes.set(key, descriptor);
      return descriptor;
    }
    function sweep(now) {
      for (const [key, mesh] of meshes) {
        if (mesh.refs > 0) { mesh.idle = now; continue; }
        if (now - mesh.idle > 8000) {
          const m = handles.get(mesh);
          gl.deleteVertexArray(m.vao);
          gl.deleteBuffer(m.vbo);
          gl.deleteBuffer(m.ibo);
          handles.delete(mesh);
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

    function uploadField(slotIndex, fieldTexels) {
      if ((slotIndex !== 0 && slotIndex !== 1) || fieldTexels.length !== UP * UP) {
        throw new RangeError("Invalid landscape field");
      }
      gl.bindTexture(gl.TEXTURE_2D, fields[slotIndex]);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, UP, UP, gl.RED, gl.FLOAT, fieldTexels);
    }

    function drawObjects(list, prog, shadowPass) {
      const u = prog.u;
      for (const d of list) {
        const m = handles.get(d.mesh);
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
        gl.drawElements(gl.TRIANGLES, d.mesh.body.index.length, gl.UNSIGNED_INT, 0);
      }
    }

    function render(v) {
      gl.bindBuffer(gl.UNIFORM_BUFFER, ubo);
      gl.bufferSubData(gl.UNIFORM_BUFFER, 0, data);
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
        gl.useProgram(programs.objectShadow.prog);
        drawObjects(v.objects, programs.objectShadow, true);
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

      gl.useProgram(programs.object.prog);
      drawObjects(v.objects, programs.object, false);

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

    return {
      hdr: fmt.hdr, frame, inst, resize, render, uploadField, addMesh, sweep,
      findMesh: key => meshes.get(key),
      get meshCount() { return meshes.size; },
    };
  }

  globalThis.EntaxisSurface = Object.freeze({ version: "entaxis-v2/browser-surface/1", open, frames });
})();
