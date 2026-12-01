// The speaking mouth, drawn with WebGL: one photograph (talk/halmae/mouth.jpg) bent like a face.
// For every pixel on the screen the shader finds where in the photograph it came from:
// - the jaw drops: the lower lip goes down the most, the chin with it, and the skin below the chin
//   stretches back to where it was; the drop fades out towards the corners of the mouth;
// - the upper lip lifts a little, the skin above it less and less;
// - the mouth narrows (o, u) or widens (i, e) around the lips only;
// - between the lips: the dark inside, the edge of the upper teeth, and the inner lips in shadow.
// Returns null where WebGL is not there (actor.js then uses its simpler drawing).
// ARTIFICIAL: every distance and colour below, tuned by eye on this one picture.

const VERTEX = `attribute vec2 a; varying vec2 uv; void main() { uv = vec2(a.x * 0.5 + 0.5, 0.5 - a.y * 0.5); gl_Position = vec4(a, 0.0, 1.0); }`;
const FRAGMENT = `precision highp float;
varying vec2 uv;
uniform sampler2D img;
uniform float lx[15]; uniform float ly[15];
uniform float A; uniform float Wd; uniform float hot; uniform float t;
float lipY(float x) {
  float y = ly[0];
  for (int i = 1; i < 15; i++) { if (x > lx[i - 1]) y = mix(ly[i - 1], ly[i], clamp((x - lx[i - 1]) / (lx[i] - lx[i - 1]), 0.0, 1.0)); }
  return y;
}
float bump(float x, float l, float r, float e) { float k = clamp((x - l) / (r - l), 0.0, 1.0); return pow(sin(3.14159 * k), e); }
vec3 inside(float sx, float k, float lip, float L, float R) {
  // the dark of the mouth; the tongue lies low and far back, only just lit
  float u = clamp((sx - 0.525) / max((R - L) * 0.5, 0.01), -1.0, 1.0);
  vec3 dark = vec3(0.03, 0.01, 0.008);
  float ty = (k - 1.0) / 0.6;
  float tongue = 1.0 - smoothstep(0.25, 1.0, u * u * 1.6 + ty * ty);
  vec3 flesh = vec3(0.12, 0.045, 0.04) * (0.55 + 0.45 * smoothstep(0.4, 0.95, k));
  dark = mix(dark, flesh, tongue * smoothstep(0.25, 0.7, A));
  dark = mix(dark, dark * vec3(1.9, 0.6, 0.55), hot);
  // old upper teeth: uneven, yellowed, in the shadow of the lip; narrower towards the corners
  // because the row curves away; rounded tips, a missing one here and there
  float n = asin(u * 0.95) * 4.2 + 0.5; float cell = fract(n) - 0.5; float id = floor(n);
  float len = 0.14 + 0.09 * fract(sin(id * 12.9898) * 43758.5);
  float tip = len * (1.0 - 1.6 * cell * cell);
  float tooth = (1.0 - smoothstep(0.34, 0.5, abs(cell))) * (1.0 - smoothstep(tip - 0.05, tip + 0.01, k));
  tooth *= step(0.2, fract(sin(id * 78.233) * 12345.6));
  float lit = smoothstep(0.0, 0.6, k / max(len, 0.01)) * (1.0 - 0.6 * abs(u)) * (0.75 + 0.25 * cos(cell * 4.0));
  vec3 enamel = vec3(0.3, 0.25, 0.18) * (0.35 + 0.65 * lit);
  dark = mix(dark, enamel, tooth * smoothstep(0.3, 0.7, A) * 0.75);
  // darker towards the corners
  return dark * (0.3 + 0.7 * lip);
}
void main() {
  vec2 p = uv;
  float L = lx[0]; float R = lx[14]; float c = 0.525;
  // narrower or wider, only near the lips; a rounded mouth (o, u) has rounder corners
  float ly0 = lipY(p.x);
  float band = exp(-pow((p.y - ly0) / 0.13, 2.0)) * exp(-pow((p.x - c) / 0.45, 2.0));
  float sx = c + (p.x - c) / (1.0 + 0.13 * Wd * band);
  float line = lipY(sx);
  float lip = bump(sx, L + 0.01, R - 0.01, 1.25 + 0.55 * Wd);
  float jaw = bump(sx, L - 0.14, R + 0.14, 1.2);
  float drop = A * 0.27; float lift = A * 0.06;
  float upB = line - lift * lip; float loB = line + drop * lip;
  float gap = max(loB - upB, 0.0001);
  float k = clamp((p.y - upB) / gap, 0.0, 1.0);
  float apart = smoothstep(0.0005, 0.006, gap);
  vec3 cave = inside(sx, k, lip, L, R);
  vec3 col;
  if (p.y < line) {
    float sy = min(p.y + lift * lip * exp(-max(upB - p.y, 0.0) / 0.1), line);
    col = texture2D(img, vec2(sx, sy)).rgb;
    float edge = upB - p.y; // >0 on the lip
    col *= 1.0 - 0.5 * A * lip * (1.0 - smoothstep(0.0, 0.03, edge));
    col = mix(col, cave, (1.0 - smoothstep(-0.002, 0.004, edge)) * apart);
  } else {
    float depth = p.y - loB;
    float d = drop * mix(lip, jaw * 0.85, smoothstep(0.0, 0.22, max(depth, 0.0))) * (1.0 - smoothstep(0.62, 1.0, p.y));
    float sy = max(p.y - d, line);
    col = texture2D(img, vec2(sx, sy)).rgb;
    // the wet inside edge of the lower lip catches a little light, then the shadow of the upper lip
    col += vec3(0.07, 0.03, 0.028) * A * lip * (1.0 - smoothstep(0.004, 0.02, depth)) * smoothstep(-0.002, 0.004, depth);
    col *= 1.0 - 0.45 * A * lip * (1.0 - smoothstep(0.0, 0.04, depth));
    col *= 1.0 + 0.06 * A * jaw * smoothstep(0.12, 0.35, depth) * (1.0 - smoothstep(0.35, 0.6, depth));
    col = mix(col, cave, (1.0 - smoothstep(-0.003, 0.004, depth)) * apart);
  }
  gl_FragColor = vec4(col, 1.0);
}`;

export function createMouthRenderer(canvas, image, lip) {
  const gl = canvas.getContext("webgl", { premultipliedAlpha: false, preserveDrawingBuffer: false });
  if (!gl) return null;
  const shader = (type, source) => {
    const s = gl.createShader(type); gl.shaderSource(s, source); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.warn(gl.getShaderInfoLog(s)); return null; }
    return s;
  };
  const vs = shader(gl.VERTEX_SHADER, VERTEX); const fs = shader(gl.FRAGMENT_SHADER, FRAGMENT);
  if (!vs || !fs) return null;
  const program = gl.createProgram(); gl.attachShader(program, vs); gl.attachShader(program, fs); gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  const buffer = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const a = gl.getAttribLocation(program, "a"); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
  const texture = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, image);
  const at = (name) => gl.getUniformLocation(program, name);
  gl.uniform1fv(at("lx"), lip.map(([x]) => x)); gl.uniform1fv(at("ly"), lip.map(([, y]) => y));
  const uA = at("A"); const uW = at("Wd"); const uHot = at("hot"); const uT = at("t");
  gl.viewport(0, 0, canvas.width, canvas.height);
  return {
    draw({ open, wide, hot, time }) {
      gl.uniform1f(uA, open); gl.uniform1f(uW, wide); gl.uniform1f(uHot, hot ? 1 : 0); gl.uniform1f(uT, time);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    },
  };
}
