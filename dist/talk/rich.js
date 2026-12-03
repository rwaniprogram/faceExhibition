// 예언자, the rich layer: everything that moves around the prophet, laid over app.js without
// changing it. It watches the page (the scene on #stage, the words, the choices, the card) and adds:
// - a canvas over the whole window: dust in the candlelight, slow shafts of light, smoke from the
//   candles, flakes of gold leaf that burst where something is pressed, a warm light that follows
//   the pointer, rings of ink where it presses;
// - two candles beside the painting, whose flames flicker by a noise (and light the wall with it);
// - a turning halo behind the prophet's head, the frame and the page tilting a little to the pointer;
// - on the start screen, the face floating in rays of light, a ring of old letters turning round it;
// - around the camera, a ring of the twelve earthly branches that turns, and a beam that scans.
// Nothing here is needed: without it the exhibit works as before. Off with prefers-reduced-motion.
// ARTIFICIAL: every number, colour and timing here.

const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
const stage = document.getElementById("stage");
const root = document.documentElement;
root.classList.add("rich");
if (still) root.classList.add("rich-still");

const make = (tag, cls, html = "") => { const n = document.createElement(tag); if (cls) n.className = cls; if (html) n.innerHTML = html; return n; };
const rand = (a, b) => a + Math.random() * (b - a);
// a smooth noise, for flames and light: a few sines that never line up
const noise = (t, s = 0) => (Math.sin(t * 1.7 + s) * 0.5 + Math.sin(t * 3.9 + s * 2.1) * 0.3 + Math.sin(t * 9.3 + s * 3.7) * 0.2);

// ---------- the canvas over everything ----------
const canvas = make("canvas", "rich-air");
canvas.setAttribute("aria-hidden", "true");
document.body.append(canvas);
const g = canvas.getContext("2d");
let W = 0; let H = 0; let dpr = 1;
function resize() {
  dpr = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight;
  canvas.width = W * dpr; canvas.height = H * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0);
}
addEventListener("resize", resize); resize();

const motes = Array.from({ length: 150 }, () => ({ x: Math.random(), y: Math.random(), z: rand(0.3, 1), vx: rand(-1, 1), vy: rand(-1, 1), ph: rand(0, 6.3) }));
const flakes = []; // gold leaf
const rings = []; // ink where the pointer pressed
const smoke = []; // from the candles
const pointer = { x: innerWidth * 0.3, y: innerHeight * 0.4, sx: innerWidth * 0.3, sy: innerHeight * 0.4, seen: false };
addEventListener("pointermove", (e) => { pointer.x = e.clientX; pointer.y = e.clientY; pointer.seen = true; });

/** A burst of gold leaf at (x, y) in the window. */
export function burst(x, y, n = 36, spread = 1) {
  if (still) return;
  for (let i = 0; i < n; i++) {
    const a = rand(0, Math.PI * 2); const v = rand(80, 420) * spread;
    flakes.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - rand(60, 220), r: rand(2.5, 7), rot: rand(0, 6.3), vr: rand(-9, 9), life: 0, max: rand(1.4, 2.8), hue: rand(38, 50), flat: rand(0, 6.3) });
  }
}
export function ring(x, y, color = "rgba(42, 31, 22, 0.55)") { rings.push({ x, y, life: 0, color }); }
window.rich = { burst, ring };

addEventListener("pointerdown", (e) => {
  ring(e.clientX, e.clientY);
  const hit = e.target.closest?.("button, .choice, .cta, a");
  if (hit) { const r = hit.getBoundingClientRect(); burst(e.clientX, e.clientY, 28, 0.6); ring(r.left + r.width / 2, r.top + r.height / 2, "rgba(201, 161, 69, 0.8)"); }
});

let flicker = 0.5;
let last = performance.now();
function air(now) {
  const t = now / 1000; const dt = Math.min(0.05, (now - last) / 1000); last = now;
  g.clearRect(0, 0, W, H);
  const rem = parseFloat(getComputedStyle(root).fontSize) || 5;
  const cover = document.querySelector(".cover");
  const covered = !!cover && !cover.hidden && cover.getBoundingClientRect().top > -10;
  flicker = 0.55 + 0.45 * noise(t * 1.3, 2);
  root.style.setProperty("--flicker", flicker.toFixed(3));

  // shafts of light from high on the left, swaying slowly (fainter in a dark room)
  const shafts = parseFloat(getComputedStyle(root).getPropertyValue("--shafts")) || 1;
  g.save(); g.globalCompositeOperation = "soft-light";
  for (let i = 0; i < 4; i++) {
    const sway = Math.sin(t * 0.12 + i * 1.7) * W * 0.04;
    const x0 = W * (0.05 + i * 0.13) + sway; const w = W * (0.05 + 0.03 * Math.sin(t * 0.2 + i));
    const grad = g.createLinearGradient(x0, 0, x0 + W * 0.25, H);
    const a = (0.16 + 0.08 * Math.sin(t * 0.33 + i * 2.1)) * shafts;
    grad.addColorStop(0, `rgba(255, 236, 190, ${a})`); grad.addColorStop(1, "rgba(255, 236, 190, 0)");
    g.fillStyle = grad; g.beginPath(); g.moveTo(x0, -10); g.lineTo(x0 + w, -10); g.lineTo(x0 + w + W * 0.3, H); g.lineTo(x0 + W * 0.3 - w * 0.5, H); g.closePath(); g.fill();
  }
  g.restore();

  // the warm light that follows the pointer (slowly, as a held candle would)
  pointer.sx += (pointer.x - pointer.sx) * Math.min(1, dt * 3); pointer.sy += (pointer.y - pointer.sy) * Math.min(1, dt * 3);
  if (pointer.seen) {
    g.save(); g.globalCompositeOperation = "soft-light";
    const r = rem * (38 + 6 * flicker);
    const lg = g.createRadialGradient(pointer.sx, pointer.sy, 0, pointer.sx, pointer.sy, r);
    lg.addColorStop(0, `rgba(255, 210, 140, ${0.5 + 0.2 * flicker})`); lg.addColorStop(1, "rgba(255, 210, 140, 0)");
    g.fillStyle = lg; g.fillRect(pointer.sx - r, pointer.sy - r, r * 2, r * 2); g.restore();
  }

  // dust, turning in the air, brighter in the light
  g.save(); g.globalCompositeOperation = "screen";
  for (const m of motes) {
    m.vx += rand(-1, 1) * dt * 0.6; m.vy += rand(-1, 1) * dt * 0.6 - dt * 0.05; m.vx *= 0.985; m.vy *= 0.985;
    m.x += m.vx * dt * 0.012 * m.z; m.y += m.vy * dt * 0.012 * m.z;
    if (m.x < -0.02) m.x = 1.02; if (m.x > 1.02) m.x = -0.02; if (m.y < -0.02) m.y = 1.02; if (m.y > 1.02) m.y = -0.02;
    const px = m.x * W; const py = m.y * H;
    const near = pointer.seen ? Math.max(0, 1 - Math.hypot(px - pointer.sx, py - pointer.sy) / (rem * 40)) : 0;
    const tw = 0.35 + 0.65 * Math.abs(Math.sin(t * 1.3 + m.ph));
    const a = (0.18 + 0.5 * near) * tw * m.z;
    const s = (0.6 + 1.6 * m.z) * (1 + near);
    g.fillStyle = `rgba(255, 228, 170, ${a})`; g.beginPath(); g.arc(px, py, s, 0, Math.PI * 2); g.fill();
  }
  g.restore();

  // smoke from the candles: thin grey threads that rise and curl
  if (!covered) {
    for (const c of document.querySelectorAll(".candle .wick")) {
      const r = c.getBoundingClientRect(); if (!r.width) continue;
      if (Math.random() < dt * 14) smoke.push({ x: r.left + r.width / 2, y: r.top - rem * 3.2, life: 0, max: rand(3, 5), s: rand(0, 6.3), w: rand(0.6, 1.4) });
    }
  }
  for (let i = smoke.length - 1; i >= 0; i--) {
    const p = smoke[i]; p.life += dt; if (p.life > p.max || covered) { smoke.splice(i, 1); continue; }
    const k = p.life / p.max; const y = p.y - k * rem * 28; const x = p.x + Math.sin(p.life * 1.6 + p.s) * rem * 2.2 * k + noise(p.life, p.s) * rem * 1.4 * k;
    const r = rem * (0.5 + 3.2 * k) * p.w; const a = 0.09 * (1 - k) * Math.min(1, p.life * 2);
    const sg = g.createRadialGradient(x, y, 0, x, y, r); sg.addColorStop(0, `rgba(110, 100, 90, ${a})`); sg.addColorStop(1, "rgba(110, 100, 90, 0)");
    g.fillStyle = sg; g.fillRect(x - r, y - r, r * 2, r * 2);
  }

  // gold leaf: tumbles, catches the light as it turns, falls slowly
  for (let i = flakes.length - 1; i >= 0; i--) {
    const f = flakes[i]; f.life += dt; if (f.life > f.max) { flakes.splice(i, 1); continue; }
    f.vy += 240 * dt; f.vx *= 0.96; f.vy *= 0.96; f.vy = Math.min(f.vy, 90); f.x += (f.vx + Math.sin(f.life * 4 + f.flat) * 30) * dt; f.y += f.vy * dt; f.rot += f.vr * dt;
    const turn = Math.cos(f.life * 6 + f.flat); const shine = 50 + 30 * Math.abs(turn);
    g.save(); g.translate(f.x, f.y); g.rotate(f.rot); g.scale(1, Math.max(0.15, Math.abs(turn)));
    g.globalAlpha = Math.min(1, (f.max - f.life) * 1.5);
    g.fillStyle = `hsl(${f.hue} 70% ${shine}%)`; g.fillRect(-f.r, -f.r * 0.7, f.r * 2, f.r * 1.4); g.restore();
  }
  // rings of ink
  for (let i = rings.length - 1; i >= 0; i--) {
    const r = rings[i]; r.life += dt; if (r.life > 0.9) { rings.splice(i, 1); continue; }
    const k = r.life / 0.9; g.strokeStyle = r.color.replace(/[\d.]+\)$/, `${(1 - k) * 0.7})`); g.lineWidth = rem * 0.4 * (1 - k) + 0.5;
    g.beginPath(); g.arc(r.x, r.y, rem * (1 + 9 * (1 - (1 - k) ** 3)), 0, Math.PI * 2); g.stroke();
  }
  candles(t);
  requestAnimationFrame(air);
}

// ---------- the candles ----------
const CANDLE = '<div class="candle-glow"></div><div class="flame"><i></i></div><div class="wick"></div><div class="wax"><i></i><i></i><i></i></div><div class="dish"></div>';
function placeCandles() {
  const scene = stage.querySelector(".scene"); if (!scene || scene.querySelector(".candle")) return;
  for (const side of ["left", "right"]) scene.append(make("div", `candle candle-${side}`, CANDLE));
  // a turning halo behind the prophet's head, and a sheen that runs round the frame
  for (const actor of scene.querySelectorAll(".actor")) {
    if (!actor.querySelector(".halo-rays")) { (actor.querySelector(".icon") || actor).append(make("div", "halo-rays")); actor.append(make("div", "frame-sheen")); }
  }
}
function candles(t) {
  document.querySelectorAll(".candle").forEach((c, i) => {
    const f = noise(t * 2.2, i * 5);
    c.style.setProperty("--sway", `${(f * 6).toFixed(2)}deg`);
    c.style.setProperty("--tall", (1 + 0.12 * noise(t * 3.1, i * 7 + 1)).toFixed(3));
    c.style.setProperty("--glow", (0.75 + 0.25 * noise(t * 1.9, i * 3 + 2)).toFixed(3));
  });
}

// ---------- the start screen ----------
function dressCover() {
  const cover = document.querySelector(".cover"); if (!cover || cover.dataset.rich) return;
  cover.dataset.rich = "1";
  const eye = cover.querySelector(".eye");
  if (eye) {
    // rays of light behind the face, and a ring of old letters that turns round it
    const letters = "天地玄黃宇宙洪荒日月盈昃辰宿列張寒來暑往秋收冬藏閏餘成歲律呂調陽";
    const ringText = make("div", "letter-ring", [...letters].map((ch, i, all) => `<span style="--a:${(i / all.length) * 360}deg">${ch}</span>`).join(""));
    eye.before(make("div", "cover-rays"));
    eye.append(ringText);
  }
  // the title, letter by letter, with a glint passing over each
  const h1 = cover.querySelector("h1 span");
  if (h1 && !h1.dataset.split) {
    h1.dataset.split = "1";
    const text = h1.textContent; h1.textContent = "";
    [...text].forEach((ch, i) => { const s = make("span", ch === " " ? "gap" : "ch"); s.textContent = ch; s.style.setProperty("--i", i); h1.append(s); });
  }
  cover.querySelectorAll(".ghost span").forEach((s, i) => {
    const text = s.textContent; s.textContent = "";
    [...text].forEach((ch, j) => { const c = make("span", "gch"); c.textContent = ch; c.style.setProperty("--j", j); c.style.setProperty("--k", i); s.append(c); });
  });
  // a few flakes of gold now and then from the face
  setInterval(() => {
    if (!cover.isConnected || cover.hidden || cover.getBoundingClientRect().top < -10 || document.hidden) return;
    const r = eye?.getBoundingClientRect(); if (r) burst(r.left + r.width * rand(0.2, 0.8), r.top + r.height * 0.1, 5, 0.35);
  }, 1600);
}

// ---------- the camera: the twelve branches turn round it ----------
function dressMirror() {
  const glass = stage.querySelector(".glass"); if (!glass || glass.querySelector(".branch-ring")) return;
  const twelve = "子丑寅卯辰巳午未申酉戌亥";
  const fade = make("div", "branch-fade"); glass.append(fade);
  fade.append(make("div", "branch-ring", [...twelve].map((ch, i) => `<span style="--a:${i * 30}deg">${ch}</span>`).join("")));
  glass.append(make("div", "scan"));
}

// ---------- the pointer tilts the painting and the page a little ----------
function tilt() {
  const actors = stage.querySelectorAll(".actor"); const room = stage.querySelector(".room");
  if (!actors.length) return;
  const x = pointer.sx / W - 0.5; const y = pointer.sy / H - 0.5;
  actors.forEach((actor) => { actor.style.setProperty("--rx", `${(-y * 4).toFixed(2)}deg`); actor.style.setProperty("--ry", `${(x * 5).toFixed(2)}deg`); });
  room?.style.setProperty("--rx", `${(-y * 2).toFixed(2)}deg`); room?.style.setProperty("--ry", `${(x * 2.5).toFixed(2)}deg`);
  const scene = stage.querySelector(".scene"); scene?.style.setProperty("--px", `${(x * -1.2).toFixed(2)}rem`); scene?.style.setProperty("--py", `${(y * -0.8).toFixed(2)}rem`);
}
setInterval(tilt, 33);

// ---------- each new scene comes in ----------
let scene = "";
function onScene() {
  const now = stage.dataset.scene || "";
  if (now === scene) return;
  scene = now;
  stage.classList.remove("is-entering"); void stage.offsetWidth; stage.classList.add("is-entering");
  placeCandles(); dressMirror();
  const actor = (stage.querySelector(".oracle-wrap") || stage.querySelector(".actor"));
  if (actor && now !== "attract") { const r = actor.getBoundingClientRect(); burst(r.left + r.width / 2, r.top + r.height * 0.22, 26, 0.7); }
  if (now === "card") setTimeout(() => { const c = stage.querySelector(".card")?.getBoundingClientRect(); if (c) { burst(c.left + c.width / 2, c.top + c.height * 0.3, 90, 1.4); } }, 500);
}

// the words: as each one lands, now and then a fleck of gold leaves the key words
let wordAt = 0;
function onWords(nodes) {
  const t = performance.now();
  for (const n of nodes) {
    if (!(n instanceof Element) || !n.classList.contains("w") || !n.classList.contains("on")) continue;
    if (n.closest("em") && t - wordAt > 90) { wordAt = t; const r = n.getBoundingClientRect(); burst(r.left + r.width / 2, r.top, 4, 0.25); }
  }
}

// the prophet speaks: the frame glows while the words of the bubble come out
function speaking() {
  const bubble = stage.querySelector(".bubble");
  const on = !!bubble && bubble.classList.contains("is-on") && !bubble.classList.contains("is-waiting");
  stage.classList.toggle("is-speaking", on);
}

new MutationObserver((list) => {
  onScene(); dressCover(); speaking();
  const changed = [];
  for (const m of list) if (m.type === "attributes" && m.attributeName === "class") changed.push(m.target);
  if (changed.length) onWords(changed);
}).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ["class", "data-scene"] });
onScene(); dressCover();
if (!still) requestAnimationFrame(air);
