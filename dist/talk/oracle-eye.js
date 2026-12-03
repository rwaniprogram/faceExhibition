// The eye that sees through you: one photograph of a real eye (talk/icon/eye.jpg, from "Human eye
// iris 1" by Kamil Saitov, CC BY 4.0, Wikimedia Commons; cropped and recoloured here), bent by a
// WebGL shader so that it lives:
// - it follows the visitor (the pointer), in quick jumps as eyes do, with a fine tremor between;
// - it blinks: the skin above slides down and stretches, the lashes come down with it;
// - the pupil opens and narrows; when it speaks or stares hard, it narrows to a point;
// - the iris is turned to gold and its fibres glow, slowly, as if lit from inside;
// - the skin round it sinks into the dark, so that only the eye is there.
// ARTIFICIAL: every place, size, colour and timing here, set by eye on this one photograph.

const SRC = new URL("./icon/eye.jpg", import.meta.url).href;
const SIZE = [2048, 1024];
// the lid lines, from the inner corner to the outer one, in pixels of eye.jpg
const UPPER = [[390, 524], [520, 410], [700, 356], [900, 330], [1100, 320], [1300, 336], [1520, 400], [1720, 524], [1870, 750]];
const LOWER = [[390, 524], [540, 660], [700, 740], [940, 790], [1200, 786], [1500, 764], [1740, 750], [1820, 750], [1870, 750]];
const IRIS = [1030, 464, 340]; // centre x, y, radius
const PUPIL = [1030, 464, 68];
const still = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

const VERTEX = `attribute vec2 a; varying vec2 uv; void main() { uv = vec2(a.x * 0.5 + 0.5, 0.5 - a.y * 0.5); gl_Position = vec4(a, 0.0, 1.0); }`;
const FRAGMENT = `precision highp float;
varying vec2 uv;
uniform sampler2D img; uniform vec2 size; uniform vec4 view;
uniform float ux[9]; uniform float uy[9]; uniform float lx[9]; uniform float ly[9];
uniform vec3 iris; uniform vec3 pupil;
uniform vec2 gaze; uniform float lid; uniform float open; uniform float glow; uniform float t; uniform float hot; uniform float light;
float upper(float x) { float y = uy[0]; for (int i = 1; i < 9; i++) { if (x > ux[i - 1]) y = mix(uy[i - 1], uy[i], clamp((x - ux[i - 1]) / (ux[i] - ux[i - 1]), 0.0, 1.0)); } return y; }
float lower(float x) { float y = ly[0]; for (int i = 1; i < 9; i++) { if (x > lx[i - 1]) y = mix(ly[i - 1], ly[i], clamp((x - lx[i - 1]) / (lx[i] - lx[i - 1]), 0.0, 1.0)); } return y; }
vec3 at(vec2 p) { return texture2D(img, clamp(p / size, 0.001, 0.999)).rgb; }
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
void main() {
  vec2 p = view.xy + uv * view.zw;
  float U = upper(p.x); float L = lower(p.x);
  float inner = ux[0]; float outer = ux[8];
  float across = clamp((p.x - inner) / (outer - inner), 0.0, 1.0);
  float lidLine = mix(U, L - 4.0, lid);                 // where the upper lid's edge is now
  float lowNow = L - lid * 14.0 * sin(3.14159 * across); // the lower lid rises a little as it closes
  // the skin: the upper lid, its skin from 280 px above stretched down to the new edge; the lower
  // lid rising
  vec2 sk = p; float shade = 1.0;
  if (p.y < lidLine + 12.0) {
    float top = U - 280.0;
    if (p.y > top) { float k = (p.y - top) / max(lidLine - top, 1.0); sk.y = top + min(k, 1.0) * (U - top) + max(0.0, p.y - lidLine); }
    shade = 1.0 - 0.18 * lid * smoothstep(top, lidLine, p.y);
  } else {
    sk.y = p.y + (L - lowNow) * (1.0 - smoothstep(L, L + 200.0, p.y));
  }
  vec3 skin = at(sk);
  float sl = dot(skin, vec3(0.3, 0.55, 0.15));
  skin = mix(skin, vec3(sl) * vec3(1.05, 0.9, 0.75), 0.45) * 0.62 * shade;
  // the ball: what is near the iris moves with the look, the white stretches round it
  vec2 c = iris.xy + gaze;
  float f = 1.0 - smoothstep(iris.z * 1.05, iris.z * 2.6, length(p - c));
  vec2 s = p - gaze * f;
  vec2 pc = pupil.xy; vec2 d = s - pc; float rr = length(d);
  float pr = pupil.z; float pn = pr * open; float ir = iris.z;
  if (rr < ir) { float rs = rr < pn ? rr * pr / pn : pr + (rr - pn) * (ir - pr) / (ir - pn); s = pc + d / max(rr, 0.0001) * rs; }
  s.y = max(s.y, upper(s.x) + 6.0); // what is hidden under the upper lid stays hidden
  vec3 col = at(s);
  float lum = dot(col, vec3(0.3, 0.55, 0.15));
  float r = length(p - c);
  float ring = 1.0 - smoothstep(iris.z * 0.94, iris.z * 1.02, r);
  float inPupil = 1.0 - smoothstep(pn * 0.92, pn * 1.08, r);
  // the iris in amber gold; its fibres glow, a slow wave going outwards
  float a = atan(p.y - c.y, p.x - c.x);
  float fibre = 0.5 + 0.5 * sin(a * 90.0 + hash(vec2(floor(a * 30.0), 1.0)) * 6.0);
  float wave = 0.5 + 0.5 * sin(r * 0.045 - t * 1.6);
  vec3 gold = vec3(1.45, 1.0, 0.45) * (0.22 + 1.15 * lum);
  gold += vec3(0.45, 0.27, 0.06) * glow * wave * fibre * smoothstep(pn, iris.z * 0.9, r);
  gold = mix(gold, gold * vec3(1.25, 0.6, 0.4), hot);
  col = mix(col, gold, ring * (1.0 - inPupil) * 0.82);
  col = mix(col, vec3(0.01, 0.005, 0.004) + vec3(0.25, 0.03, 0.0) * hot * (0.6 + 0.4 * sin(t * 3.0)), inPupil);
  // the white: in the shadow of the upper lid, and a little cooler; a moist glint of the candle
  col *= 1.0 - 0.6 * exp(-max(p.y - lidLine, 0.0) / 50.0);
  col = mix(col, col * vec3(0.92, 0.95, 1.0), 1.0 - ring);
  vec2 g = c + vec2(-iris.z * 0.42, -iris.z * 0.42);
  col += vec3(1.0, 0.85, 0.6) * exp(-dot(p - g, p - g) / 380.0) * (0.55 + 0.35 * light);
  // the edges of the opening: soft, the lashes' shadow on the ball
  float ball = smoothstep(lidLine - 2.0, lidLine + 7.0, p.y) * smoothstep(lowNow + 3.0, lowNow - 6.0, p.y) * step(inner, p.x) * step(p.x, outer);
  col = mix(skin, col, ball);
  // round it all, darkness
  vec2 q = (p - vec2(1030.0, 540.0)) / vec2(1050.0, 560.0);
  col *= 1.0 - smoothstep(0.45, 1.0, length(q));
  col *= 0.95 + 0.08 * light;
  gl_FragColor = vec4(col, 1.0);
}`;

export function createEye() {
  const root = document.createElement("div");
  root.className = "oracle";
  root.setAttribute("aria-hidden", "true");
  const canvas = document.createElement("canvas");
  root.append(canvas);
  const view = [260, 120, 1800, 890];
  root.style.setProperty("--ratio", `${(view[2] - view[0]) / (view[3] - view[1])}`);
  let gl = null; let loc = null;
  const state = { gx: 0, gy: 0, tx: 0, ty: 0, open: 1, openGoal: 1, glow: 0.5, lid: 0, hot: 0 };
  let staring = false; let hot = false;
  let nextJump = 0; let blinkAt = 2; let blinkFrom = -9; let lazyAt = 4;
  const pointer = { x: 0, y: 0, at: -99 };
  addEventListener("pointermove", (e) => { pointer.x = e.clientX; pointer.y = e.clientY; pointer.at = performance.now() / 1000; });
  addEventListener("pointerdown", (e) => { pointer.x = e.clientX; pointer.y = e.clientY; pointer.at = performance.now() / 1000; nextJump = 0; });

  function init(image) {
    const g = canvas.getContext("webgl", { antialias: false, premultipliedAlpha: false });
    if (!g) return null;
    const sh = (type, src) => { const s = g.createShader(type); g.shaderSource(s, src); g.compileShader(s); if (!g.getShaderParameter(s, g.COMPILE_STATUS)) { console.warn(g.getShaderInfoLog(s)); return null; } return s; };
    const vs = sh(g.VERTEX_SHADER, VERTEX); const fs = sh(g.FRAGMENT_SHADER, FRAGMENT); if (!vs || !fs) return null;
    const pr = g.createProgram(); g.attachShader(pr, vs); g.attachShader(pr, fs); g.linkProgram(pr);
    if (!g.getProgramParameter(pr, g.LINK_STATUS)) return null;
    g.useProgram(pr);
    g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), g.STATIC_DRAW);
    const a = g.getAttribLocation(pr, "a"); g.enableVertexAttribArray(a); g.vertexAttribPointer(a, 2, g.FLOAT, false, 0, 0);
    g.bindTexture(g.TEXTURE_2D, g.createTexture());
    for (const [k, v] of [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]]) g.texParameteri(g.TEXTURE_2D, k, v);
    g.texImage2D(g.TEXTURE_2D, 0, g.RGB, g.RGB, g.UNSIGNED_BYTE, image);
    const u = (n) => g.getUniformLocation(pr, n);
    g.uniform2f(u("size"), ...SIZE); g.uniform4f(u("view"), view[0], view[1], view[2] - view[0], view[3] - view[1]);
    g.uniform1fv(u("ux"), UPPER.map((p) => p[0])); g.uniform1fv(u("uy"), UPPER.map((p) => p[1]));
    g.uniform1fv(u("lx"), LOWER.map((p) => p[0])); g.uniform1fv(u("ly"), LOWER.map((p) => p[1]));
    g.uniform3f(u("iris"), ...IRIS); g.uniform3f(u("pupil"), ...PUPIL);
    loc = Object.fromEntries(["gaze", "lid", "open", "glow", "t", "hot", "light"].map((n) => [n, u(n)]));
    return g;
  }
  function fit() {
    if (!gl) return;
    const r = canvas.getBoundingClientRect(); const dpr = Math.min(2, devicePixelRatio || 1);
    const w = Math.round((r.width || 800) * dpr); const h = Math.round((r.height || 400) * dpr);
    if (w !== canvas.width || h !== canvas.height) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); }
  }
  let last = 0; let held = null;
  function frame(ms) {
    const t = ms / 1000; const dt = Math.min(0.05, Math.max(0, t - last || 0.016)); last = t;
    // where it looks: the visitor if they move; otherwise slow looks about, always coming back to you
    if (t > nextJump) {
      const r = canvas.getBoundingClientRect();
      if (t - pointer.at < 5 && r.width) {
        const cx = r.left + r.width * ((IRIS[0] - view[0]) / (view[2] - view[0])); const cy = r.top + r.height * ((IRIS[1] - view[1]) / (view[3] - view[1]));
        state.tx = Math.max(-1, Math.min(1, (pointer.x - cx) / (innerWidth * 0.45))); state.ty = Math.max(-1, Math.min(1, (pointer.y - cy) / (innerHeight * 0.5)));
        nextJump = t + 0.12 + Math.random() * 0.35;
      } else {
        const back = Math.random() < 0.55; // mostly, straight at you
        state.tx = back ? 0 : (Math.random() - 0.5) * 1.6; state.ty = back ? 0 : (Math.random() - 0.5) * 0.8;
        nextJump = t + (back ? 2.5 : 0.9) + Math.random() * 2.5;
      }
    }
    // a saccade: fast, then it holds; a faint tremor while it holds
    const k = 1 - Math.exp(-dt * 26);
    state.gx += (state.tx - state.gx) * k; state.gy += (state.ty - state.gy) * k;
    const tremor = still ? 0 : 0.012;
    const gx = state.gx * 150 + Math.sin(t * 37) * tremor * 150; const gy = state.gy * 46 + Math.cos(t * 41) * tremor * 60;
    // the pupil: it breathes, and narrows hard when it stares or speaks
    if (t > lazyAt) { state.openGoal = 0.85 + Math.random() * 0.5; lazyAt = t + 2 + Math.random() * 3; }
    const goalOpen = staring ? 0.45 : state.openGoal;
    state.open += (goalOpen - state.open) * (1 - Math.exp(-dt * (staring ? 6 : 1.6)));
    state.glow += ((staring ? 1.6 : 0.6) - state.glow) * (1 - Math.exp(-dt * 2));
    state.hot += ((hot ? 1 : 0) - state.hot) * (1 - Math.exp(-dt * 2));
    // blinks: quick down, slower up; sometimes two
    if (t > blinkAt) { blinkFrom = t; blinkAt = t + (Math.random() < 0.2 ? 0.4 : 2.8 + Math.random() * 4.5); }
    const b = t - blinkFrom;
    const shut = b < 0.08 ? b / 0.08 : b < 0.13 ? 1 : b < 0.36 ? 1 - (b - 0.13) / 0.23 : 0;
    const lid = Math.max(staring ? 0.18 : 0.04 + 0.03 * Math.sin(t * 0.7), shut * shut * (3 - 2 * shut));
    const light = 0.6 + 0.4 * Math.sin(t * 7.1) * Math.sin(t * 2.3 + 1);
    if (gl) {
      const v = { gx, gy, lid, open: state.open, glow: state.glow, hot: state.hot, light, ...(held || {}) };
      gl.uniform2f(loc.gaze, v.gx, v.gy); gl.uniform1f(loc.lid, v.lid); gl.uniform1f(loc.open, v.open); gl.uniform1f(loc.glow, v.glow);
      gl.uniform1f(loc.t, t); gl.uniform1f(loc.hot, v.hot); gl.uniform1f(loc.light, v.light);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    requestAnimationFrame(frame);
  }
  const image = new Image(); image.decoding = "async";
  image.onload = () => {
    try { gl = init(image); } catch (error) { console.warn(error); }
    if (!gl) { const img = document.createElement("img"); img.src = SRC; img.alt = ""; root.replaceChildren(img); return; }
    root.classList.add("is-ready"); fit(); new ResizeObserver(fit).observe(canvas); requestAnimationFrame(frame);
  };
  image.src = SRC;
  return {
    el: root,
    stare(on) { staring = on; root.classList.toggle("is-staring", on); },
    mood(on) { hot = on; },
    hold(v) { held = v; },
  };
}
