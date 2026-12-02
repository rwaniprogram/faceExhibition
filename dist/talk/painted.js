// The prophet, as a real painting that lives: Duccio's Isaiah (the Nativity with the Prophets Isaiah
// and Ezekiel, 1308-11, National Gallery of Art, Washington; public domain, photograph from Wikimedia
// Commons) in talk/icon/. Nothing is drawn over it: a WebGL shader bends the picture itself, so the
// cracks of the gold and the brush strokes move with him.
// - he breathes: the upper body rises and settles;
// - his head turns and nods a little on the neck, the long beard with it;
// - his eyes blink (the skin above each eye is drawn down over it) and look about;
// - when he speaks, the jaw drops under the moustache and the beard follows;
// - the raised hand of the painting moves as he talks;
// - the candle that lights him flickers, and the light slides on the gold.
// Same API as character.js (el, desk, mood, pose, talk). Without WebGL the painting is shown still.
// ARTIFICIAL: every place, distance, timing and colour below, set by eye on this one picture.

const BASE = new URL("./icon/", import.meta.url).href;
// Places on the picture, in pixels of icon/isaiah.jpg (1024 x 1600).
const FRAME = [1024, 1600];
const EYES = [[395, 372, 19, 8.5], [472, 358, 21, 8]]; // centre x, y, half width, half height
const MOUTH = [452, 476, 40]; // the line under the moustache: centre x, y, half width
const HEAD = [450, 430, 175, 330]; // what moves with the head: centre and radii (hair and beard)
const NECK = [450, 640]; // the head turns around this
const ELBOW = [812, 975]; const HAND = [800, 660]; // the raised forearm and its hand
// The two pictures: the whole half figure, and the head alone at the full size of the photograph
// (for the start screen). `at` is the part of FRAME each picture covers.
const PICTURES = {
  body: { src: `${BASE}isaiah.jpg`, at: [0, 0, 1024, 1600] },
  face: { src: `${BASE}isaiah-face.jpg`, at: [260, 150, 650, 650] },
};
const still = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

const VERTEX = `attribute vec2 a; varying vec2 uv; void main() { uv = vec2(a.x * 0.5 + 0.5, 0.5 - a.y * 0.5); gl_Position = vec4(a, 0.0, 1.0); }`;
const FRAGMENT = `precision highp float;
varying vec2 uv;
uniform sampler2D img;
uniform vec4 view;   // the part of FRAME on the screen: x, y, w, h
uniform vec4 pic;    // the part of FRAME the picture covers
uniform vec4 eyes[2];
uniform vec3 mouth; uniform vec4 head; uniform vec2 neck; uniform vec2 elbow; uniform vec2 hand;
uniform float t; uniform float breath; uniform vec3 move; // tilt (radians), x, y
uniform vec2 gaze; uniform float lid; uniform float jaw; uniform float arm; uniform float brow;
uniform float light; uniform float hot;
vec2 turn(vec2 p, vec2 o, float a) { float c = cos(a), s = sin(a); p -= o; return o + vec2(c * p.x - s * p.y, s * p.x + c * p.y); }
vec3 at(vec2 p) { return texture2D(img, clamp((p - pic.xy) / pic.zw, 0.001, 0.999)).rgb; }
void main() {
  vec2 p = view.xy + uv * view.zw;
  vec2 s = p;
  // the breath: everything above the waist goes up a little, most at the shoulders
  s.y += breath * 3.0 * smoothstep(1350.0, 650.0, s.y);
  // the forearm turns at the elbow
  float fa = exp(-pow(length((s - mix(elbow, hand, 0.55)) / vec2(95.0, 260.0)), 2.0) * 1.2);
  s = turn(s, elbow, -arm * fa);
  // the head: turned around the neck and moved, fading out over the shoulders
  vec2 hq = (s - head.xy) / head.zw;
  float wh = 1.0 - smoothstep(0.62, 1.08, length(hq));
  s = turn(s - move.yz * wh, neck, -move.x * wh);
  vec3 col;
  // the jaw: under the moustache line the beard is pulled down, less and less towards its end;
  // the line droops at the corners, as the moustache does
  float mx = (s.x - mouth.x) / mouth.z;
  float hx = exp(-mx * mx * 1.6);
  float line = mouth.y + 7.0 * mx * mx;
  float drop = jaw * 11.0 * hx;
  float below = s.y - line;
  float gap = 0.0;
  if (below > 0.0) {
    float kk = clamp(below / max(drop * 0.9, 0.001), 0.0, 1.0);
    gap = pow(sin(3.14159 * kk), 0.7);
    gap *= smoothstep(1.15, 0.55, abs(mx)) * smoothstep(0.5, 2.0, drop);
    s.y -= drop * (1.0 - smoothstep(0.0, 300.0, below));
  } else {
    s.y += jaw * 1.6 * hx * exp(below / 14.0); // the moustache lifts a little
  }
  // the brows: the skin above the eyes moves up (surprise) or down (a hard look)
  for (int i = 0; i < 2; i++) {
    vec2 bq = (s - eyes[i].xy - vec2(0.0, -eyes[i].w * 2.6)) / vec2(eyes[i].z * 1.6, eyes[i].w * 2.2);
    s.y += brow * 3.0 * exp(-dot(bq, bq) * 1.5);
  }
  col = at(s);
  // the eyes: the iris moves inside the opening, then the lid comes down over it
  for (int i = 0; i < 2; i++) {
    vec4 e = eyes[i];
    vec2 q = (s - e.xy) / e.zw;
    float inside = 1.0 - smoothstep(0.8, 1.05, length(q));
    if (inside > 0.0) {
      vec2 g = s - gaze * e.zw * vec2(0.34, 0.28) * inside * (1.0 - 0.5 * q.x * q.x);
      col = mix(col, at(g), inside);
    }
    // the upper lid comes down over the opening: the skin above the eye slides down with it, so
    // that the paint of the lid is the paint that was above (the brush strokes stay whole)
    float w = sqrt(max(0.0, 1.0 - q.x * q.x));
    float top = -w * 1.05; float low = w * 0.85;
    float edge = mix(top, low, lid);
    float span = 1.0 - smoothstep(0.92, 1.12, abs(q.x));
    if (lid > 0.01 && q.y < edge && q.y > top - 0.6 && span > 0.0) {
      vec2 skin = s - vec2(0.0, (edge - top) * e.w);
      float k = smoothstep(top - 0.6, top, q.y);
      vec3 c = at(skin) * (0.97 - 0.12 * smoothstep(-0.35, 0.0, q.y - edge));
      col = mix(col, c, span * k);
    }
    // the lashes: a dark line on the lid's edge
    float lash = exp(-pow((q.y - edge) * 4.0, 2.0)) * span * smoothstep(0.08, 0.35, lid) * step(top, q.y + 0.2);
    col *= 1.0 - 0.4 * lash;
  }
  // between the lips: dark, a little warm
  col = mix(col, vec3(0.1, 0.045, 0.035), gap * 0.72);
  // the candle: it flickers and warms the middle; the light slides on the gold
  float gold = smoothstep(0.08, 0.25, col.r - col.b) * smoothstep(0.45, 0.7, col.r);
  float sheen = exp(-pow((p.x + p.y * 0.35 - (600.0 + 380.0 * sin(t * 0.21))) / 220.0, 2.0));
  col += gold * sheen * vec3(0.12, 0.09, 0.03) * (0.6 + 0.4 * light);
  float d = length((p - vec2(470.0, 520.0)) / vec2(800.0, 1000.0));
  col *= mix(1.0, 0.55, smoothstep(0.35, 1.0, d) * (0.6 + 0.4 * hot));
  col *= (0.95 + 0.06 * light) * mix(vec3(1.0), vec3(1.04, 0.95, 0.86), hot);
  gl_FragColor = vec4(col, 1.0);
}`;

function renderer(canvas, image, picture, view) {
  const gl = canvas.getContext("webgl", { premultipliedAlpha: false, antialias: false });
  if (!gl) return null;
  const shader = (type, source) => {
    const sh = gl.createShader(type); gl.shaderSource(sh, source); gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) { console.warn(gl.getShaderInfoLog(sh)); return null; }
    return sh;
  };
  const vs = shader(gl.VERTEX_SHADER, VERTEX); const fs = shader(gl.FRAGMENT_SHADER, FRAGMENT);
  if (!vs || !fs) return null;
  const program = gl.createProgram(); gl.attachShader(program, vs); gl.attachShader(program, fs); gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const a = gl.getAttribLocation(program, "a"); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, image);
  const u = (n) => gl.getUniformLocation(program, n);
  const [px, py, px2, py2] = picture.at;
  gl.uniform4f(u("view"), view[0], view[1], view[2] - view[0], view[3] - view[1]);
  gl.uniform4f(u("pic"), px, py, px2 - px, py2 - py);
  gl.uniform4fv(u("eyes"), EYES.flat());
  gl.uniform3f(u("mouth"), ...MOUTH); gl.uniform4f(u("head"), ...HEAD); gl.uniform2f(u("neck"), ...NECK);
  gl.uniform2f(u("elbow"), ...ELBOW); gl.uniform2f(u("hand"), ...HAND);
  const names = ["t", "breath", "move", "gaze", "lid", "jaw", "arm", "brow", "light", "hot"];
  const loc = Object.fromEntries(names.map((n) => [n, u(n)]));
  return {
    size(w, h) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); },
    draw(v) {
      gl.uniform1f(loc.t, v.t); gl.uniform1f(loc.breath, v.breath); gl.uniform3f(loc.move, v.tilt, v.dx, v.dy);
      gl.uniform2f(loc.gaze, v.gx, v.gy); gl.uniform1f(loc.lid, v.lid); gl.uniform1f(loc.jaw, v.jaw);
      gl.uniform1f(loc.arm, v.arm); gl.uniform1f(loc.brow, v.brow); gl.uniform1f(loc.light, v.light); gl.uniform1f(loc.hot, v.hot);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    },
  };
}

// The poses app.js asks for, as what a still old man would do: where he looks (gx, gy: -1 to 1, his
// painted eyes look to our left, so 0.3 is at us), how far the lids are down, the head (tilt in
// radians, dx, dy in pixels of the picture), the brows (up +), the raised hand (radians, + forward).
const REST = { gx: 0.3, gy: 0.05, lid: 0, tilt: 0, dx: 0, dy: 0, brow: 0, arm: 0 };
export const POSES = {
  idle: {},
  hello: { tilt: -0.012, brow: 0.6, arm: 0.03 },
  listen: { tilt: 0.018, gx: 0.35, brow: 0.3 },
  push: { arm: 0.05, brow: -0.4, dy: -2 },
  write: { gx: 0.95, gy: 0.35, lid: 0.25, tilt: 0.012, dy: 3 }, // reads the scroll at our right
  think: { gx: -0.6, gy: -0.55, tilt: -0.02, brow: 0.5 },
  sky: { gx: 0.1, gy: -0.85, tilt: 0.015, dy: -3, brow: 0.8 },
  focus: { lid: 0.32, brow: -0.9, dy: 3, gx: 0.32 },
  peek: { gx: 0.55, lid: 0.18, tilt: -0.015, brow: -0.3 },
  left: { gx: -0.8, tilt: -0.02, dx: -4 },
  right: { gx: 0.95, tilt: 0.02, dx: 4 },
  clench: { lid: 0.42, brow: -1, dy: 2 },
  smile: { lid: 0.28, brow: 0.4, tilt: -0.012 },
  menace: { lid: 0.3, brow: -1, dy: 4, arm: 0.04 },
  cheer: { brow: 0.9, arm: 0.06, dy: -3 },
};

/** The living painting. `part`: "body" (the half figure) or "face" (the head, for the start screen). */
export function createActor({ part = "body" } = {}) {
  const picture = PICTURES[part];
  const view = part === "face" ? [290, 215, 620, 575] : [70, 95, 900, 1045];
  const root = document.createElement("div");
  root.className = `icon icon-${part}`;
  root.setAttribute("aria-hidden", "true");
  root.style.setProperty("--ratio", `${(view[2] - view[0]) / (view[3] - view[1])}`);
  const canvas = document.createElement("canvas");
  root.append(canvas);
  const image = new Image(); image.decoding = "async";
  let gl = null; let name = "idle"; let goal = { ...REST }; let since = 0; let talking = false; let hot = false;
  const now = { ...REST };
  // the jaw as speech, as in actor.js: syllables of different openings, a rest between words, a spring
  const speech = { open: 0, v: 0, goal: 0, next: 0, count: 0 };
  let blinkAt = 1.5; let blinkFrom = -1; let glanceAt = 3; let glance = [0, 0];
  let last = 0;
  let held = {}; // for checking by eye: hold({ lid: 1 }) keeps a value
  function step(dt, t) {
    if (talking && t >= speech.next) {
      speech.count += 1;
      if (speech.count > 2 + Math.random() * 4 && Math.random() < 0.35) { speech.count = 0; speech.goal = 0.05; speech.next = t + 0.14 + Math.random() * 0.16; }
      else { const o = [0.95, 0.6, 0.4, 0.7, 0.45, 0][Math.floor(Math.random() * 6)]; speech.goal = o * (0.75 + Math.random() * 0.35) * (hot ? 1.15 : 1); speech.next = t + (o ? 0.13 + Math.random() * 0.1 : 0.08); }
    }
    if (!talking) speech.goal = 0;
    speech.v += (520 * (speech.goal - speech.open) - 38 * speech.v) * dt;
    speech.open = Math.max(0, Math.min(1.1, speech.open + speech.v * dt));
  }
  function draw(ms) {
    const t = ms / 1000;
    const dt = Math.min(0.05, Math.max(0, t - last || 0.016)); last = t;
    for (let left = dt; left > 0; left -= 0.008) step(Math.min(0.008, left), t);
    // slow, as a heavy old body moves: about two thirds of a second to settle
    const k = still ? 1 : 1 - Math.exp(-dt * 4.2);
    for (const key of Object.keys(REST)) now[key] += (goal[key] - now[key]) * k;
    const v = { ...now, t };
    // he blinks every few seconds, now and then twice; a blink is quick down, slower up
    if (t > blinkAt) { blinkFrom = t; blinkAt = t + (Math.random() < 0.2 ? 0.35 : 2.4 + Math.random() * 3.5); }
    const b = t - blinkFrom;
    const shut = b < 0.07 ? b / 0.07 : b < 0.11 ? 1 : b < 0.3 ? 1 - (b - 0.11) / 0.19 : 0;
    v.lid = Math.min(1, v.lid + (1 - v.lid) * shut * shut * (3 - 2 * shut));
    // small looks away and back, while nothing else is asked of the eyes
    if (t > glanceAt) { glanceAt = t + 2 + Math.random() * 4; glance = Math.random() < 0.55 ? [0, 0] : [(Math.random() - 0.5) * 0.5, (Math.random() - 0.5) * 0.3]; }
    v.gx += glance[0]; v.gy += glance[1];
    v.breath = still ? 0 : Math.sin(t * 1.35) * 0.9 + Math.sin(t * 0.37) * 0.25;
    v.tilt += still ? 0 : Math.sin(t * 0.43) * 0.004;
    v.dx += still ? 0 : Math.sin(t * 0.31 + 1) * 1.2;
    const age = t - since;
    if (name === "listen") v.dy += Math.max(0, Math.sin(t * 4)) * 2.5 * Math.max(0, 1 - age / 2.5); // nods
    if (name === "write") v.gy += Math.sin(t * 0.9) * 0.12; // reads down the scroll
    if (name === "hello" || name === "cheer") v.arm += Math.sin(t * 2.2) * 0.012;
    v.jaw = speech.open;
    if (talking) { v.arm += Math.sin(t * 1.7) * 0.014 + Math.sin(t * 3.1) * 0.006; v.dy += Math.sin(t * 5.3) * 0.6; v.brow += speech.open * 0.25; }
    v.light = still ? 0.5 : 0.55 + 0.3 * Math.sin(t * 7.3) * Math.sin(t * 2.9 + 1) + 0.15 * Math.sin(t * 17.1);
    v.hot = hot ? 1 : 0;
    Object.assign(v, held);
    gl?.draw(v);
    requestAnimationFrame(draw);
  }
  function fit() {
    if (!gl) return;
    const r = canvas.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.round((r.width || 600) * dpr); const h = Math.round((r.height || 800) * dpr);
    if (w && h && (w !== canvas.width || h !== canvas.height)) gl.size(w, h);
  }
  image.onload = () => {
    try { gl = renderer(canvas, image, picture, view); } catch (error) { console.warn(error); gl = null; }
    if (!gl) { // no WebGL: the painting, still
      const img = document.createElement("img"); img.src = image.src; img.alt = ""; root.replaceChildren(img); return;
    }
    root.classList.add("is-ready");
    fit();
    new ResizeObserver(fit).observe(canvas);
    requestAnimationFrame(draw);
  };
  image.src = picture.src;
  return {
    el: root,
    desk() {},
    mood(on) { hot = on; root.classList.toggle("is-hot", on); goal = { ...REST, ...POSES[name] }; },
    pose(next) { if (!POSES[next]) return; name = next; goal = { ...REST, ...POSES[next] }; since = performance.now() / 1000; root.dataset.pose = next; },
    talk(on) { talking = on; },
    hold(values = {}) { held = values; },
  };
}
