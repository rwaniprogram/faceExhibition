// The thing in the machine: a mouth floating in the dark that speaks, and a pair of eyes that watch
// while the face is being read. Same API as character.js (el, desk, mood, pose, talk), so app.js and
// m/app.js need not know which. The pictures are in talk/halmae/: mouth.jpg (lips slightly apart; the
// line between them is LIP below) and eyes.jpg. Which one shows is up to real.css (the scene).
// Without mouth.jpg the drawn character (character.js) is used, as before.
// ARTIFICIAL: every movement and effect here (how the jaw opens, the floating, the glitches).
import { createCharacter } from "./character.js";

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
  const canvas = document.createElement("canvas"); canvas.width = 1200; canvas.height = 800;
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
  mouth.onload = () => { root.classList.add("is-ready"); document.documentElement.classList.add("has-spirit"); requestAnimationFrame(frame); };
  mouth.src = `${BASE}mouth.jpg`;

  // the jaw: `open` follows `goal`, which jumps about while words come out
  const ctx = canvas.getContext("2d");
  const W = canvas.width; const H = canvas.height; const STRIP = 12;
  let open = 0; let goal = 0; let nextAt = 0; let last = 0;
  function draw() {
    ctx.clearRect(0, 0, W, H);
    const down = open * 0.17 * H; const up = open * 0.035 * H;
    // the dark inside, between where the lips now are
    ctx.beginPath();
    for (let x = LEFT * W; x <= RIGHT * W; x += STRIP) { const f = x / W; ctx.lineTo(x, lipAt(f) * H - up * opening(f) - 2); }
    for (let x = RIGHT * W; x >= LEFT * W; x -= STRIP) { const f = x / W; ctx.lineTo(x, lipAt(f) * H + down * opening(f) + 3); }
    ctx.closePath();
    const cave = ctx.createRadialGradient(W / 2, 0.45 * H, 0, W / 2, 0.45 * H, 0.38 * W);
    cave.addColorStop(0, hot ? "#1a0000" : "#060202"); cave.addColorStop(1, hot ? "#4a0806" : "#2a0d0b");
    ctx.fillStyle = cave; ctx.fill();
    // the lower lip and the chin come down, the upper lip lifts a little; one narrow strip at a time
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
    if (talking && t > nextAt) { goal = Math.random() < 0.18 ? 0.05 : 0.25 + Math.random() * (hot ? 0.95 : 0.7); nextAt = t + 0.07 + Math.random() * 0.13; }
    if (!talking) goal = 0;
    const k = 1 - Math.exp(-(t - last) * (goal > open ? 22 : 14)); last = t;
    const before = open; open += (goal - open) * (Number.isFinite(k) ? k : 1);
    if (Math.abs(open - before) > 0.002 || open > 0.002 || !draw.done) { draw(); draw.done = true; }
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
    mood(on, instant = false) { hot = on; root.classList.toggle("is-hot", on); root.classList.toggle("is-instant", instant); inner?.mood(on, instant); draw.done = false; },
    pose(next) { name = next; inner?.pose(next); root.dataset.pose = next; },
    talk(on) { talking = on; inner?.talk(on); },
  };
}
