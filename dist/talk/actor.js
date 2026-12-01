// The thing in the machine: a mouth floating in the dark that speaks, and a pair of eyes that watch
// while the face is being read. Same API as character.js (el, desk, mood, pose, talk), so app.js and
// m/app.js need not know which. The pictures are in talk/halmae/: mouth.jpg (lips slightly apart; the
// line between them is LIP below) and eyes.jpg. Which one shows is up to real.css (the scene).
// Without mouth.jpg the drawn character (character.js) is used, as before.
// ARTIFICIAL: every movement and effect here (how the jaw opens, the floating, the glitches).
import { createCharacter } from "./character.js";
import { createMouthRenderer } from "./mouth-gl.js";

const BASE = new URL("./halmae/", import.meta.url).href;
// the line between the lips in mouth.jpg, as fractions of its width and height (left corner to right)
const LIP = [[0.127, 0.5], [0.189, 0.484], [0.227, 0.463], [0.264, 0.46], [0.301, 0.444], [0.345, 0.434], [0.388, 0.43], [0.463, 0.438], [0.537, 0.444], [0.612, 0.425], [0.699, 0.438], [0.773, 0.444], [0.848, 0.463], [0.885, 0.488], [0.923, 0.512]];
const LEFT = LIP[0][0]; const RIGHT = LIP.at(-1)[0];
const lipAt = (x) => {
  if (x <= LEFT) return LIP[0][1];
  if (x >= RIGHT) return LIP.at(-1)[1];
  const i = LIP.findIndex(([px]) => px >= x);
  const [x0, y0] = LIP[i - 1]; const [x1, y1] = LIP[i];
  return y0 + ((x - x0) / (x1 - x0)) * (y1 - y0);
};
// how far each column opens: nothing at the corners, most in the middle
const opening = (x) => (x <= LEFT || x >= RIGHT ? 0 : Math.sin((Math.PI * (x - LEFT)) / (RIGHT - LEFT)) ** 1.3);

export function createActor() {
  const root = document.createElement("div");
  root.className = "spirit";
  root.setAttribute("aria-hidden", "true");
  const mouthBox = document.createElement("div"); mouthBox.className = "spirit-mouth";
  const canvas = document.createElement("canvas");
  mouthBox.append(canvas);
  const eyesBox = document.createElement("div"); eyesBox.className = "spirit-eyes";
  const eyes = new Image(); eyes.alt = ""; eyes.decoding = "async"; eyes.src = `${BASE}eyes.jpg`;
  const lids = document.createElement("i"); lids.className = "spirit-lids";
  eyesBox.append(eyes, lids);
  root.append(mouthBox, eyesBox);

  let inner = null; let deskY = null; let talking = false; let hot = false; let name = "hello";
  const mouth = new Image(); mouth.decoding = "async";
  mouth.onerror = () => {
    if (inner) return;
    inner = createCharacter();
    inner.pose(name); inner.mood(hot, true); inner.talk(talking); if (deskY !== null) inner.desk(deskY);
    root.classList.add("is-drawn");
    root.replaceChildren(inner.el);
  };
  mouth.onload = () => { root.classList.add("is-ready"); document.documentElement.classList.add("has-spirit"); start(); };
  mouth.src = `${BASE}mouth.jpg`;

  // The jaw, as speech: one syllable after another, each with its own vowel shape (how far the jaw
  // drops, and whether the lips spread or round), a closed lip now and then (ㅁ, ㅂ, ㅍ), and a short rest
  // between words. The shape is followed with a spring, so the jaw overshoots a little and settles,
  // as a real one does. Not talking: the lips stay a little apart and move with the breath.
  // ARTIFICIAL: the shapes, the timing and the spring.
  const SHAPES = [[0.95, -0.15, 5], [0.62, 0.55, 3], [0.38, 0.95, 3], [0.66, -0.75, 3], [0.42, -1, 2], [0.5, 0.15, 3], [0, 0, 2]];
  const pickShape = () => { let n = Math.random() * SHAPES.reduce((s, x) => s + x[2], 0); for (const sh of SHAPES) if ((n -= sh[2]) < 0) return sh; return SHAPES[0]; };
  let gl = null; let ctx = null;
  const state = { open: 0, wide: 0, vOpen: 0, vWide: 0, goalOpen: 0, goalWide: 0 };
  let nextAt = 0; let last = 0; let syllables = 0;
  function speak(t) {
    if (t < nextAt) return;
    syllables += 1;
    if (syllables > 2 + Math.random() * 4 && Math.random() < 0.35) { // the end of a word
      syllables = 0; state.goalOpen = 0.08; state.goalWide = 0; nextAt = t + 0.12 + Math.random() * 0.16; return;
    }
    const [o, w] = pickShape();
    const loud = hot ? 1.15 : 0.9;
    state.goalOpen = Math.min(1, o * loud * (0.75 + Math.random() * 0.4)); state.goalWide = w * (0.7 + Math.random() * 0.3);
    nextAt = t + (o === 0 ? 0.08 : 0.13 + Math.random() * 0.09);
  }
  // for checking the shapes by eye: ?mouth=<open>,<wide> holds one
  const held = new URLSearchParams(location.search).get("mouth")?.split(",").map(Number);
  function step(dt, t) {
    if (held) { state.goalOpen = held[0]; state.goalWide = held[1] ?? 0; }
    else if (talking) speak(t);
    if (!held && !talking) { state.goalOpen = 0.04 + 0.03 * Math.sin(t * 1.3); state.goalWide = 0; }
    // a spring a little under critical damping: quick, with a small overshoot
    const k = 620; const damp = 40;
    for (const [x, v, g] of [["open", "vOpen", "goalOpen"], ["wide", "vWide", "goalWide"]]) {
      state[v] += (k * (state[g] - state[x]) - damp * state[v]) * dt;
      state[x] += state[v] * dt;
    }
    state.open = Math.max(-0.02, Math.min(1.1, state.open));
  }
  function draw2d() { // without WebGL: the old way, strips of the picture moved down
    const W = canvas.width; const H = canvas.height; const STRIP = 12; const open = Math.max(0, state.open);
    ctx.clearRect(0, 0, W, H);
    const down = open * 0.17 * H; const up = open * 0.035 * H;
    ctx.beginPath();
    for (let x = LEFT * W; x <= RIGHT * W; x += STRIP) { const f = x / W; ctx.lineTo(x, lipAt(f) * H - up * opening(f) - 2); }
    for (let x = RIGHT * W; x >= LEFT * W; x -= STRIP) { const f = x / W; ctx.lineTo(x, lipAt(f) * H + down * opening(f) + 3); }
    ctx.closePath(); ctx.fillStyle = hot ? "#2a0503" : "#0b0403"; ctx.fill();
    const sx = mouth.naturalWidth / W; const sy = mouth.naturalHeight / H;
    for (let x = 0; x < W; x += STRIP) {
      const f = (x + STRIP / 2) / W; const line = lipAt(f) * H; const o = opening(f);
      ctx.drawImage(mouth, x * sx, 0, STRIP * sx, line * sy, x, -up * o, STRIP + 0.5, line);
      ctx.drawImage(mouth, x * sx, line * sy, STRIP * sx, (H - line) * sy, x, line + down * o, STRIP + 0.5, H - line);
    }
  }
  function frame(ms) {
    if (inner) return;
    const t = ms / 1000;
    const dt = Math.min(0.05, Math.max(0, t - last || 0.016)); last = t;
    // the spring is stepped in small pieces so that it stays steady on a slow frame
    for (let left = dt; left > 0; left -= 0.008) step(Math.min(0.008, left), t);
    if (gl) gl.draw({ open: Math.max(0, state.open), wide: state.wide, hot, time: t });
    else draw2d();
    requestAnimationFrame(frame);
  }
  function start() {
    canvas.width = mouth.naturalWidth; canvas.height = mouth.naturalHeight;
    try { gl = createMouthRenderer(canvas, mouth, LIP); } catch (error) { console.warn(error); gl = null; }
    if (!gl) ctx = canvas.getContext("2d");
    requestAnimationFrame(frame);
  }

  // the eyes close now and then, and now and then the screen loses everything for a moment
  const blink = () => {
    if (!inner) { root.classList.add("is-blink"); setTimeout(() => root.classList.remove("is-blink"), 150); }
    setTimeout(blink, 2500 + Math.random() * 5000);
  };
  setTimeout(blink, 2000);
  const glitch = () => {
    if (!inner && !document.hidden) {
      root.classList.add("is-glitch");
      setTimeout(() => root.classList.remove("is-glitch"), 90 + Math.random() * (hot ? 320 : 160));
    }
    setTimeout(glitch, (hot ? 2500 : 6000) + Math.random() * (hot ? 4000 : 9000));
  };
  setTimeout(glitch, 4500);

  return {
    el: root,
    desk(y) { deskY = y; inner?.desk(y); },
    mood(on, instant = false) { hot = on; root.classList.toggle("is-hot", on); root.classList.toggle("is-instant", instant); inner?.mood(on, instant); },
    pose(next) { name = next; inner?.pose(next); root.dataset.pose = next; },
    talk(on) { talking = on; inner?.talk(on); },
  };
}
