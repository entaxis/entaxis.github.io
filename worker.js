"use strict";
let X = null, files = null;
const enc = new TextEncoder(), dec = new TextDecoder();
function call(req) {
  const b = enc.encode(JSON.stringify(req));
  const p = X.alloc(b.length);
  new Uint8Array(X.memory.buffer, p, b.length).set(b);
  const r = X.call(p, b.length);
  const n = new DataView(X.memory.buffer).getUint32(r, true);
  const s = dec.decode(new Uint8Array(X.memory.buffer, r + 4, n));
  X.free(p, b.length);
  X.free(r, 4 + n);
  return JSON.parse(s);
}
onmessage = async (e) => {
  const { id, kind, req } = e.data;
  const t0 = performance.now();
  try {
    if (kind === "load") {
      if (!X) {
        const [w, f] = await Promise.all([fetch(e.data.wasm || "sim.wasm"), fetch(e.data.files || "files.json")]);
        if (!w.ok || !f.ok) throw new Error("sim.wasm " + w.status + ", files.json " + f.status);
        X = (await WebAssembly.instantiate(await w.arrayBuffer(), {})).instance.exports;
        files = await f.json();
      }
      const check = call({ op: "check", files });
      postMessage({ id, res: { files: Object.keys(files).length, check }, ms: performance.now() - t0 });
    } else {
      postMessage({ id, res: call({ ...req, files }), ms: performance.now() - t0 });
    }
  } catch (err) {
    postMessage({ id, res: { error: String(err) }, ms: performance.now() - t0 });
  }
};
