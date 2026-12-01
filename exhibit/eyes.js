// The eyes in the dark (assets/eyes.jpg). They look at the visitor (where the camera sees the face,
// or about the room when there is none), with the quick jumps real eyes make, and they blink.
// WebGL bends the one photograph: inside each eye opening the picture is pushed towards where the
// eye looks (the iris moves, the white folds), and a blink pulls the skin above the eye down over it.
// Without WebGL the photograph only drifts.
// ARTIFICIAL: the eye openings below were read off this one photograph (pixels of 1440 x 480);
// every timing and distance by eye.
const W = 1440; const H = 480;
const EYES = [{ x: 330, y: 248, rx: 122, ry: 55 }, { x: 1095, y: 247, rx: 115, ry: 52 }];

const VERTEX = `attribute vec2 a; varying vec2 uv; void main() { uv = vec2(a.x * 0.5 + 0.5, 0.5 - a.y * 0.5); gl_Position = vec4(a, 0.0, 1.0); }`;
const FRAGMENT = `precision highp float;
varying vec2 uv;
uniform sampler2D img;
uniform vec4 eye[2];   // centre x, y, radius x, y (all in uv)
uniform vec2 gaze;     // where the irises go, in uv
uniform float lid;     // 0 open .. 1 shut
vec2 bend(vec2 p, vec4 e) {
  vec2 d = (p - e.xy) / e.zw;
  float s = sqrt(max(0.0, 1.0 - d.x * d.x));       // how tall the opening is in this column (0..1)
  float inside = 1.0 - smoothstep(0.55, 1.0, length(d));
  vec2 q = p - gaze * inside;                        // the iris and the white move together
  float top = e.y - e.w * s; float bottom = e.y + e.w * s;
  float above = top - e.w * 0.9;                     // the skin that comes down in a blink
  float l = mix(top, bottom, lid);
  float column = smoothstep(0.0, 0.12, s);
  if (p.y > above && p.y < l && lid > 0.001) {
    float y = above + (p.y - above) * (top - above) / max(l - above, 0.0001);
    q = mix(q, vec2(p.x, y), column);
  }
  return q;
}
void main() {
  vec2 p = uv;
  for (int i = 0; i < 2; i++) {
    vec4 e = eye[i];
    if (abs(p.x - e.x) < e.z * 1.3 && abs(p.y - e.y) < e.w * 2.2) p = bend(p, e);
  }
  vec3 col = texture2D(img, p).rgb;
  // the shadow along the edge of a closing lid
  for (int i = 0; i < 2; i++) {
    vec4 e = eye[i]; vec2 d = (uv - e.xy) / e.zw;
    float s = sqrt(max(0.0, 1.0 - d.x * d.x));
    float l = mix(e.y - e.w * s, e.y + e.w * s, lid);
    col *= 1.0 - 0.35 * lid * smoothstep(0.0, 0.1, s) * exp(-pow((uv.y - l) / (e.w * 0.25), 2.0));
  }
  gl_FragColor = vec4(col, 1.0);
}`;

export function createEyes(box) {
  const canvas = document.createElement("canvas");
  box.append(canvas);
  const image = new Image();
  image.src = new URL("./assets/eyes.jpg", import.meta.url).href;
  let gl = null; let u = null;
  let target = { x: 0, y: 0 }; // -1..1, where the visitor is (x: to the screen's left is -1)
  const look = { x: 0, y: 0 }; let jump = { x: 0, y: 0 }; let nextJump = 0;
  let lid = 0; let blinkAt = 2; let blinkStart = -1;
  let seen = 0; // when a face was last given
  image.onload = () => {
    canvas.width = W; canvas.height = H;
    gl = canvas.getContext("webgl");
    if (!gl || !(u = setup(gl, image))) { gl = null; box.replaceChildren(image); }
    requestAnimationFrame(frame);
  };
  let last = 0;
  function frame(ms) {
    const t = ms / 1000; const dt = Math.min(0.05, Math.max(0.001, t - last || 0.016)); last = t;
    // with nobody in sight they wander about the room
    if (t - seen > 1.5) target = { x: Math.sin(t * 0.21) * 0.6, y: Math.sin(t * 0.13) * 0.3 };
    // small quick jumps around the target, as real eyes do
    if (t > nextJump) { jump = { x: (Math.random() - 0.5) * 0.25, y: (Math.random() - 0.5) * 0.15 }; nextJump = t + 0.6 + Math.random() * 2.2; }
    const gx = Math.max(-1, Math.min(1, target.x + jump.x)); const gy = Math.max(-1, Math.min(1, target.y + jump.y));
    const k = Math.min(1, dt * 22); look.x += (gx - look.x) * k; look.y += (gy - look.y) * k;
    // a blink: down fast, up slower; now and then two in a row
    if (t > blinkAt && blinkStart < 0) blinkStart = t;
    if (blinkStart >= 0) {
      const b = t - blinkStart;
      lid = b < 0.07 ? b / 0.07 : b < 0.1 ? 1 : Math.max(0, 1 - (b - 0.1) / 0.16);
      if (b > 0.26) { blinkStart = -1; lid = 0; blinkAt = t + (Math.random() < 0.15 ? 0.25 : 2 + Math.random() * 5); }
    }
    if (gl) draw(gl, u, look, lid);
    box.style.transform = `translate(${look.x * -0.4 + Math.sin(t * 0.27) * 0.3}%, ${Math.sin(t * 0.37) * 0.5}%)`;
    requestAnimationFrame(frame);
  }
  return {
    /** Where the visitor's face is in the camera picture (0..1, not mirrored). */
    follow(x, y, now = performance.now() / 1000) { target = { x: -(x - 0.5) * 2.4, y: (y - 0.45) * 2 }; seen = now; },
    blink() { blinkAt = 0; },
  };
}

function setup(gl, image) {
  const shader = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : (console.warn(gl.getShaderInfoLog(s)), null); };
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
  gl.uniform4fv(gl.getUniformLocation(program, "eye"), EYES.flatMap((e) => [e.x / W, e.y / H, e.rx / W, e.ry / H]));
  gl.viewport(0, 0, W, H);
  return { gaze: gl.getUniformLocation(program, "gaze"), lid: gl.getUniformLocation(program, "lid") };
}
// ARTIFICIAL: how far the irises can go (uv), to the side and up or down
const REACH = { x: 0.022, y: 0.035 };
function draw(gl, u, look, lid) {
  gl.uniform2f(u.gaze, look.x * REACH.x, look.y * REACH.y);
  gl.uniform1f(u.lid, lid);
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
}
