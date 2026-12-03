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
// The figures. Places on each picture are in pixels of its 1024 x 1600 crop:
// eyes (centre x, y, half width, half height) and where each pupil is; the line under the
// moustache (centre x, y, half width); the neck the head turns on; the raised forearm (elbow, hand);
// the middle of the face; the skull (centre, radii), nose, brows, moustache and beard for the shape
// of the head; which part of the crop is shown. `face` is the head alone at the full size of the
// photograph (the start screen). ARTIFICIAL: all of it, set by eye.
const FRAME = [1024, 1600];
const FIGURES = {
  isaiah: {
    src: `${BASE}isaiah.jpg`, face: `${BASE}isaiah-face.jpg`, faceAt: [260, 150, 650, 650],
    eyes: [[395, 372, 19, 8.5], [472, 358, 21, 8]], pupils: [389, 370.5, 464, 357], mouth: [452, 476, 40],
    neck: [450, 640], elbow: [812, 975], hand: [800, 660], centre: [445, 420],
    skull: [447, 430, 172, 250, 135], nose: [431, 412, 17, 34], tip: [432, 432], brows: [432, 344, 75],
    beard: [450, 600, 95, 120], hold: [447, 425, 172, 245], beardHold: [452, 610, 115, 190],
    view: [70, 95, 900, 1045], screenView: [40, 60, 900, 1340], faceView: [290, 215, 620, 575], rest: 0.3,
  },
  ezekiel: {
    src: `${BASE}ezekiel.jpg`,
    eyes: [[382, 424, 17.5, 7], [465, 420, 19, 7.5]], pupils: [386, 424, 472, 422], mouth: [420, 528, 26],
    neck: [478, 690], elbow: [56, 813], hand: [44, 565], centre: [440, 450],
    skull: [483, 440, 140, 215, 120], nose: [404, 468, 15, 30], tip: [402, 482], brows: [425, 402, 60],
    beard: [440, 600, 95, 90], hold: [483, 435, 150, 228], beardHold: [440, 612, 115, 100],
    view: [10, 95, 840, 1045], screenView: [0, 60, 860, 1340], rest: -0.25,
  },
};
const still = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

// The picture is drawn twice. First flat, with what moves on the body (the breath, the forearm).
// Then the head, as a mesh in 3D: each point of the head has a depth (a dome for the skull, the
// nose, the brows and the eye sockets, the beard standing out below), so the head can really turn
// on the neck, nod and roll; the far cheek folds away, the near side of the hair comes round, and
// the light on the face changes as it turns. The mesh fades into the flat picture at its edge, so
// no seam shows. Blinks, the look, the jaw and the glint in the eyes are done in the picture's own
// coordinates (paint()), so they turn with the head.
const COMMON = `precision highp float;
uniform sampler2D img;
uniform vec4 view;   // the part of FRAME on the screen: x, y, w, h
uniform vec4 pic;    // the part of FRAME the picture covers
uniform vec4 eyes[2];
uniform vec3 mouth; uniform vec2 neck; uniform vec2 elbow; uniform vec2 hand;
uniform float t; uniform float breath; uniform vec3 move; // tilt (radians), x, y
uniform vec2 gaze; uniform float lid; uniform float jaw; uniform float arm; uniform float brow;
uniform float light; uniform float hot;
uniform float zoom; // the view drawn in towards his face
uniform vec4 pupils; uniform vec2 centre;
vec2 turn(vec2 p, vec2 o, float a) { float c = cos(a), s = sin(a); p -= o; return o + vec2(c * p.x - s * p.y, s * p.x + c * p.y); }
vec3 at(vec2 p) { return texture2D(img, clamp((p - pic.xy) / pic.zw, 0.001, 0.999)).rgb; }
// the picture at s (picture coordinates), lit as it is seen at p (frame coordinates)
vec3 paint(vec2 s, vec2 p) {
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
    // a wet glint on each eye, moving with the look: what makes a painted eye seem alive
    vec2 pupil = (i == 0 ? pupils.xy : pupils.zw) + gaze * e.zw * vec2(0.34, 0.28) - vec2(-2.2, 1.8);
    float gl = exp(-dot(s - pupil, s - pupil) / 2.2) * (1.0 - smoothstep(0.1, 0.5, lid)) * inside;
    col += vec3(1.0, 0.95, 0.85) * gl * (0.55 + 0.15 * light);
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
  return col;
}
`;
const VERTEX = `attribute vec2 a; varying vec2 uv; void main() { uv = vec2(a.x * 0.5 + 0.5, 0.5 - a.y * 0.5); gl_Position = vec4(a, 0.0, 1.0); }`;
const FRAGMENT = `${COMMON}
varying vec2 uv;
void main() {
  vec2 p = view.xy + uv * view.zw;
  // while he speaks the view draws in towards his face, as if he came closer
  vec2 F = centre;
  p = F + (p - F) / (1.0 + zoom);
  vec2 s = p;
  // the breath: everything above the waist goes up, most at the shoulders, and the chest widens
  s.y += breath * 5.0 * smoothstep(1350.0, 600.0, s.y);
  s.x = 470.0 + (s.x - 470.0) / (1.0 + breath * 0.006 * smoothstep(1300.0, 700.0, s.y));
  // the forearm turns at the elbow
  float fa = exp(-pow(length((s - mix(elbow, hand, 0.55)) / vec2(95.0, 260.0)), 2.0) * 1.2);
  s = turn(s, elbow, -arm * fa);
  gl_FragColor = vec4(paint(s, p), 1.0);
}`;
const HEAD_VERTEX = `
attribute vec2 src; attribute float depth; attribute vec3 nrm; attribute float wgt; attribute float lit;
uniform vec4 view; uniform float zoom; uniform float breath; uniform vec3 move; uniform vec2 neck;
uniform float yaw; uniform float pitch; uniform float lean; uniform vec2 centre; uniform vec3 skull;
varying vec2 vs; varying vec2 vp; varying float shade;
void main() {
  vec2 C = skull.xy;
  // turn (yaw) round an upright axis through the middle of the skull
  float c = cos(yaw), s = sin(yaw);
  vec3 P = vec3(src, depth);
  vec3 R = vec3(C.x + (P.x - C.x) * c + P.z * s, P.y, -(P.x - C.x) * s + P.z * c);
  vec3 N = vec3(nrm.x * c + nrm.z * s, nrm.y, -nrm.x * s + nrm.z * c);
  // nod (pitch) round the neck
  float cp = cos(pitch), sp = sin(pitch); float dy = R.y - neck.y;
  R = vec3(R.x, neck.y + dy * cp - R.z * sp, dy * sp + R.z * cp);
  N = vec3(N.x, N.y * cp - N.z * sp, N.y * sp + N.z * cp);
  // a little perspective: what comes towards us grows
  vec2 Q = C + (R.xy - C) * (2400.0 / (2400.0 - (R.z - P.z)));
  // roll, move and lean in
  float cr = cos(move.x), sr = sin(move.x); vec2 d = Q - neck;
  Q = neck + vec2(cr * d.x - sr * d.y, sr * d.x + cr * d.y) + move.yz;
  Q = C + (Q - C) * (1.0 + lean * 0.075);
  vec2 o = mix(src, Q, wgt);
  o.y -= breath * 5.0 * smoothstep(1350.0, 600.0, src.y);
  vec2 F = centre;
  vec2 v = F + (o - F) * (1.0 + zoom);
  vec2 uv = (v - view.xy) / view.zw;
  // the light comes from high on our left, as in the painting: the face darkens as it turns away
  vec3 L = normalize(vec3(-0.45, -0.4, 1.0));
  float before = max(0.2, dot(nrm, L)); float after = max(0.2, dot(normalize(N), L));
  shade = clamp(mix(1.0, after / before, 0.5 * lit), 0.72, 1.15);
  vs = src; vp = o;
  gl_Position = vec4(uv.x * 2.0 - 1.0, 1.0 - uv.y * 2.0, -R.z * wgt / 1500.0, 1.0);
}`;
const HEAD_FRAGMENT = `${COMMON}
varying vec2 vs; varying vec2 vp; varying float shade;
void main() { gl_FragColor = vec4(paint(vs, vp) * shade, 1.0); }`;

// The head as a mesh: its region of the picture, the depth of each point (pixels towards us) and
// how much it moves with the head (1 in the middle, 0 at the edge, where it meets the flat picture).
// ARTIFICIAL: the shape, made by eye on this one face.
const MESH = { x0: 220, x1: 700, y0: 100, y1: 880, nx: 84, ny: 152 };
function headDepth(f, x, y) {
  const g = (cx, cy, rx, ry) => Math.exp(-(((x - cx) / rx) ** 2) - (((y - cy) / ry) ** 2));
  const [sx, sy, rx, ry, depth] = f.skull;
  const qx = (x - sx) / rx; const qy = (y - sy) / ry;
  let z = depth * Math.sqrt(Math.max(0, 1 - qx * qx - qy * qy));
  z += 34 * g(...f.nose); // the nose
  z += 12 * g(f.tip[0], f.tip[1], 26, 10); // its tip and wings
  z += 9 * g(f.brows[0], f.brows[1], f.brows[2], 13); // the brows
  for (const [ex, ey] of f.eyes) z -= 13 * g(ex, ey, 23, 12); // the eye sockets
  z += 22 * g(f.mouth[0], f.mouth[1] - 6, f.mouth[2] * 1.7, 22); // the moustache
  z += 30 * g(...f.beard) * (y > f.mouth[1] ? 1 : 0.4); // the beard stands out from the chest
  return z;
}
function headWeight(f, x, y) {
  const ss = (e0, e1, v) => { const k = Math.min(1, Math.max(0, (v - e0) / (e1 - e0))); return k * k * (3 - 2 * k); };
  const [hx, hy, hrx, hry] = f.hold; const [bx, by, brx, bry] = f.beardHold;
  const head = 1 - ss(0.92, 1.22, Math.hypot((x - hx) / hrx, (y - hy) / hry)); // skull and hair
  const beard = 1 - ss(0.75, 1.15, Math.hypot((x - bx) / brx, (y - by) / bry)); // the beard
  const low = y > f.neck[1] + 20 ? 1 - 0.8 * ss(f.neck[1] + 20, f.neck[1] + 200, y) : 1; // the end of the beard rests on the chest
  return Math.max(head, beard) * low;
}
function buildMesh(f) {
  const { x0, x1, y0, y1, nx, ny } = MESH;
  const src = []; const depth = []; const nrm = []; const wgt = []; const lit = []; const index = [];
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
    const x = x0 + ((x1 - x0) * i) / nx; const y = y0 + ((y1 - y0) * j) / ny;
    const w = headWeight(f, x, y); const raw = headDepth(f, x, y); const z = raw * w;
    // the light is turned by the shape of the face alone, not by where the mesh fades out
    const e = 2;
    const dzx = (headDepth(f, x + e, y) - headDepth(f, x - e, y)) / (2 * e);
    const dzy = (headDepth(f, x, y + e) - headDepth(f, x, y - e)) / (2 * e);
    const n = Math.hypot(dzx, dzy, 1);
    src.push(x, y); depth.push(z); nrm.push(-dzx / n, -dzy / n, 1 / n); wgt.push(w);
    lit.push(w * Math.min(1, Math.max(0, raw / 40)));
  }
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const k = j * (nx + 1) + i;
    index.push(k, k + 1, k + nx + 1, k + 1, k + nx + 2, k + nx + 1);
  }
  return { src: new Float32Array(src), depth: new Float32Array(depth), nrm: new Float32Array(nrm), wgt: new Float32Array(wgt), lit: new Float32Array(lit), index: new Uint16Array(index) };
}

function renderer(canvas, image, fig, picAt, view) {
  const gl = canvas.getContext("webgl", { premultipliedAlpha: false, antialias: true, depth: true });
  if (!gl) return null;
  const shader = (type, source) => {
    const sh = gl.createShader(type); gl.shaderSource(sh, source); gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) { console.warn(gl.getShaderInfoLog(sh)); return null; }
    return sh;
  };
  const program = (vsrc, fsrc) => {
    const vs = shader(gl.VERTEX_SHADER, vsrc); const fs = shader(gl.FRAGMENT_SHADER, fsrc);
    if (!vs || !fs) return null;
    const pr = gl.createProgram(); gl.attachShader(pr, vs); gl.attachShader(pr, fs); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { console.warn(gl.getProgramInfoLog(pr)); return null; }
    return pr;
  };
  const flat = program(VERTEX, FRAGMENT); const headP = program(HEAD_VERTEX, HEAD_FRAGMENT);
  if (!flat || !headP) return null;
  const buffer = (data, target = gl.ARRAY_BUFFER) => { const b = gl.createBuffer(); gl.bindBuffer(target, b); gl.bufferData(target, data, gl.STATIC_DRAW); return b; };
  const quad = buffer(new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]));
  const mesh = buildMesh(fig);
  const mb = { src: buffer(mesh.src), depth: buffer(mesh.depth), nrm: buffer(mesh.nrm), wgt: buffer(mesh.wgt), lit: buffer(mesh.lit) };
  const ib = buffer(mesh.index, gl.ELEMENT_ARRAY_BUFFER);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, image);
  const [px, py, px2, py2] = picAt;
  const names = ["t", "breath", "move", "gaze", "lid", "jaw", "arm", "brow", "light", "hot", "yaw", "lean", "zoom", "pitch", "view", "pic", "eyes", "mouth", "neck", "elbow", "hand", "pupils", "centre", "skull"];
  const locs = (pr) => Object.fromEntries(names.map((n) => [n, gl.getUniformLocation(pr, n)]));
  const L = { flat: locs(flat), head: locs(headP) };
  for (const [pr, loc] of [[flat, L.flat], [headP, L.head]]) {
    gl.useProgram(pr);
    gl.uniform4f(loc.view, view[0], view[1], view[2] - view[0], view[3] - view[1]);
    gl.uniform4f(loc.pic, px, py, px2 - px, py2 - py);
    gl.uniform4fv(loc.eyes, fig.eyes.flat());
    gl.uniform3f(loc.mouth, ...fig.mouth); gl.uniform2f(loc.neck, ...fig.neck);
    gl.uniform2f(loc.elbow, ...fig.elbow); gl.uniform2f(loc.hand, ...fig.hand);
    gl.uniform4f(loc.pupils, ...fig.pupils); gl.uniform2f(loc.centre, ...fig.centre); gl.uniform3f(loc.skull, ...fig.skull.slice(0, 3));
  }
  const attr = (pr, name, buf, size) => { const a = gl.getAttribLocation(pr, name); if (a < 0) return; gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, size, gl.FLOAT, false, 0, 0); };
  const off = (pr, ...names) => names.forEach((n) => { const a = gl.getAttribLocation(pr, n); if (a >= 0) gl.disableVertexAttribArray(a); });
  const set = (loc, v) => {
    gl.uniform1f(loc.t, v.t); gl.uniform1f(loc.breath, v.breath); gl.uniform3f(loc.move, v.tilt, v.dx, v.dy);
    gl.uniform2f(loc.gaze, v.gx, v.gy); gl.uniform1f(loc.lid, v.lid); gl.uniform1f(loc.jaw, v.jaw);
    gl.uniform1f(loc.arm, v.arm); gl.uniform1f(loc.brow, v.brow); gl.uniform1f(loc.light, v.light); gl.uniform1f(loc.hot, v.hot);
    gl.uniform1f(loc.yaw, v.yaw * 0.48); gl.uniform1f(loc.lean, v.lean); gl.uniform1f(loc.zoom, v.zoom); gl.uniform1f(loc.pitch, v.pitch);
  };
  return {
    size(w, h) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); },
    draw(v) {
      gl.clearColor(0, 0, 0, 1); gl.clearDepth(1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.disable(gl.DEPTH_TEST);
      gl.useProgram(flat); off(headP, "src", "depth", "nrm", "wgt", "lit"); attr(flat, "a", quad, 2); set(L.flat, v);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      off(flat, "a");
      gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
      gl.useProgram(headP); attr(headP, "src", mb.src, 2); attr(headP, "depth", mb.depth, 1); attr(headP, "nrm", mb.nrm, 3); attr(headP, "wgt", mb.wgt, 1); attr(headP, "lit", mb.lit, 1); set(L.head, v);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
      gl.drawElements(gl.TRIANGLES, mesh.index.length, gl.UNSIGNED_SHORT, 0);
    },
  };
}

// The poses app.js asks for, as what a still old man would do: where he looks (gx, gy: -1 to 1, his
// painted eyes look to our left, so 0.3 is at us), how far the lids are down, the head (tilt in
// radians, dx, dy in pixels of the picture), the brows (up +), the raised hand (radians, + forward).
const REST = { gx: 0.3, gy: 0.05, lid: 0, tilt: 0, dx: 0, dy: 0, brow: 0, arm: 0, yaw: 0, lean: 0, pitch: 0 };
// In these he watches the visitor (the pointer, or where they pressed); in the others he looks
// where the pose says.
const WATCH = new Set(["idle", "hello", "listen", "push", "focus", "peek", "clench", "smile", "menace", "cheer"]);
export const POSES = {
  idle: {},
  hello: { tilt: -0.03, brow: 0.9, arm: 0.07, lean: 0.4 },
  listen: { tilt: 0.035, gx: 0.35, brow: 0.4, yaw: 0.15 },
  push: { arm: 0.09, brow: -0.6, dy: -3, lean: 0.8 },
  write: { gx: 0.6, gy: 0.45, lid: 0.25, tilt: 0.03, dy: 3, yaw: 1.1, pitch: 0.16 }, // reads the scroll at our right
  think: { gx: -0.7, gy: -0.6, tilt: -0.06, brow: 0.8, yaw: -0.8, pitch: -0.12, arm: 0.04 },
  sky: { gx: 0.1, gy: -0.9, tilt: 0.04, dy: -4, brow: 1, arm: 0.1, pitch: -0.25, yaw: 0.2 },
  focus: { lid: 0.34, brow: -1, dy: 4, gx: 0.32, lean: 1 },
  peek: { gx: 0.55, lid: 0.2, tilt: -0.035, brow: -0.4, yaw: 0.35, lean: 0.5 },
  left: { gx: -0.9, tilt: -0.05, dx: -6, yaw: -1.25 },
  right: { gx: 1, tilt: 0.05, dx: 6, yaw: 1.25 },
  clench: { lid: 0.45, brow: -1.1, dy: 3, lean: 0.9 },
  smile: { lid: 0.3, brow: 0.5, tilt: -0.03 },
  menace: { lid: 0.32, brow: -1.1, dy: 5, arm: 0.08, lean: 1 },
  cheer: { brow: 1, arm: 0.12, dy: -5, lean: 0.3 },
};

// Where the visitor is: the pointer, or the last place pressed (it draws his eyes for a moment).
const visitor = { x: -1, y: -1, at: -99, press: -99 };
if (typeof addEventListener === "function") {
  addEventListener("pointermove", (e) => { visitor.x = e.clientX; visitor.y = e.clientY; visitor.at = performance.now() / 1000; });
  addEventListener("pointerdown", (e) => { visitor.x = e.clientX; visitor.y = e.clientY; visitor.at = visitor.press = performance.now() / 1000; });
}
const clamp = (x, a = -1, b = 1) => Math.max(a, Math.min(b, x));

/** The living painting. `part`: "body" (the half figure) or "face" (the head, for the start screen). */
export function createActor({ figure = "isaiah", part = "body", mirror = false } = {}) {
  const fig = FIGURES[figure];
  const face = part === "face" && fig.face;
  const picture = face ? { src: fig.face, at: fig.faceAt } : { src: fig.src, at: [0, 0, ...FRAME] };
  const view = face ? fig.faceView : part === "screen" ? fig.screenView : fig.view;
  // on the other side of the room the poses turn the other way (towards the middle)
  const side = (pose) => (mirror ? { ...pose, ...("yaw" in pose ? { yaw: -pose.yaw } : {}), ...("gx" in pose ? { gx: REST.gx - (pose.gx - REST.gx) } : {}), ...("tilt" in pose ? { tilt: -pose.tilt } : {}), ...("dx" in pose ? { dx: -pose.dx } : {}) } : pose);
  const root = document.createElement("div");
  root.className = `icon icon-${part} icon-${figure}`;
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
  // where he looks when nobody moves: somewhere about the room, changing every few seconds
  let wanderAt = 0; let wander = [0, 0];
  // now and then, by himself: a sigh, or he leans in and narrows his eyes at you
  let actAt = 8; let act = null; let actFrom = 0;
  const look = { x: 0, y: 0 }; // where he looks, -1 to 1 around his face, followed smoothly
  let last = 0;
  let talkW = 0;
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
    // whom he looks at: the visitor, where the pointer is; when nobody moves, about the room
    let tx = 0; let ty = 0;
    const r = canvas.getBoundingClientRect();
    const fresh = t - visitor.at < 4;
    if (fresh && r.width) {
      const fx = r.left + ((fig.centre[0] - view[0]) / (view[2] - view[0])) * r.width; const fy = r.top + ((fig.centre[1] - 20 - view[1]) / (view[3] - view[1])) * r.height;
      tx = clamp((visitor.x - fx) / (r.width * 0.9)); ty = clamp((visitor.y - fy) / (r.height * 0.9));
    } else {
      if (t > wanderAt) { wanderAt = t + 1.8 + Math.random() * 3.2; wander = Math.random() < 0.35 ? [0, 0] : [(Math.random() - 0.5) * 1.6, (Math.random() - 0.5) * 0.9]; }
      [tx, ty] = wander;
    }
    // the eyes go first and fast; the head follows, slower
    const quick = t - visitor.press < 1.2 ? 14 : 7;
    look.x += (tx - look.x) * Math.min(1, dt * quick); look.y += (ty - look.y) * Math.min(1, dt * quick);
    if (WATCH.has(name)) {
      v.gx += look.x * 0.75; v.gy += look.y * 0.7;
      v.yaw += look.x * 1.15; v.pitch += look.y * 0.22; v.tilt += look.x * 0.03;
    } else {
      if (t > glanceAt) { glanceAt = t + 2 + Math.random() * 4; glance = Math.random() < 0.55 ? [0, 0] : [(Math.random() - 0.5) * 0.5, (Math.random() - 0.5) * 0.3]; }
      v.gx += glance[0]; v.gy += glance[1];
    }
    v.breath = still ? 0 : Math.sin(t * 1.35) * 0.9 + Math.sin(t * 0.37) * 0.25;
    v.tilt += still ? 0 : Math.sin(t * 0.43) * 0.008;
    v.dx += still ? 0 : Math.sin(t * 0.31 + 1) * 2;
    v.zoom = 0;
    // by himself, now and then
    if (!talking && !still && t > actAt) { act = Math.random() < 0.5 ? "sigh" : "squint"; actFrom = t; actAt = t + 9 + Math.random() * 8; }
    const ap = t - actFrom;
    if (act && ap < 2.6) {
      const w = Math.sin(Math.PI * Math.min(1, ap / 2.6));
      if (act === "sigh") { v.breath += w * 2.2; v.pitch += w * 0.15; v.lid = Math.max(v.lid, w * 0.55); v.tilt += w * 0.02; }
      else { v.lean += w * 0.9; v.lid = Math.max(v.lid, w * 0.38); v.brow -= w * 0.9; v.zoom += w * 0.025; }
    } else act = null;
    const age = t - since;
    if (name === "listen") v.pitch += Math.max(0, Math.sin(t * 4)) * 0.13 * Math.max(0, 1 - age / 2.5); // nods
    if (name === "write") { v.gy += Math.sin(t * 0.9) * 0.15; v.dy += Math.sin(t * 0.9) * 2; } // reads down the scroll
    if (name === "hello" || name === "cheer") v.arm += Math.sin(t * 2.2) * 0.03;
    v.jaw = speech.open;
    // speaking: he leans towards you, the head moves with the words, the hand beats with them
    talkW += ((talking ? 1 : 0) - talkW) * Math.min(1, dt * 2.5);
    v.lean += talkW * (0.45 + 0.25 * Math.sin(t * 0.8));
    v.zoom += talkW * 0.035;
    v.arm += talkW * (Math.sin(t * 1.9) * 0.035 + Math.sin(t * 3.3) * 0.015 + speech.open * 0.02);
    v.pitch += talkW * (speech.open * 0.045 + Math.sin(t * 2.6) * 0.025); v.yaw += talkW * Math.sin(t * 0.55) * 0.25;
    v.tilt += talkW * Math.sin(t * 0.7) * 0.015;
    v.brow += talkW * speech.open * 0.35;
    v.light = still ? 0.5 : 0.55 + 0.3 * Math.sin(t * 7.3) * Math.sin(t * 2.9 + 1) + 0.15 * Math.sin(t * 17.1);
    v.hot = hot ? 1 : 0;
    v.gx += fig.rest - REST.gx; // the poses are written for Isaiah's eyes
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
    try { gl = renderer(canvas, image, fig, picture.at, view); } catch (error) { console.warn(error); gl = null; }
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
    mood(on) { hot = on; root.classList.toggle("is-hot", on); goal = { ...REST, ...side(POSES[name]) }; },
    pose(next) { if (!POSES[next]) return; name = next; goal = { ...REST, ...side(POSES[next]) }; since = performance.now() / 1000; root.dataset.pose = next; },
    talk(on) { talking = on; },
    hold(values = {}) { held = values; },
  };
}
