// The one who reads the faces: 삼신할매, a photograph that lives in the machine.
// Same API as character.js (el, desk, mood, pose, talk), so app.js and m/app.js need not know which.
// The pictures are in talk/halmae/: face.jpg (mouth closed) and, if there is one, face-open.jpg (the same
// picture with the mouth a little open), both 3:4 and of the same framing. spirit.json may say where the
// eyes are, as fractions of the picture: {"eyes": [[0.39, 0.42], [0.61, 0.42]]}.
// Without face.jpg the drawn character (character.js) is used, as before.
// ARTIFICIAL: every movement and effect here (breathing, the leaning for each pose, the glow, the glitches).
import { createCharacter } from "./character.js";

const BASE = new URL("./halmae/", import.meta.url).href;
// how the head sits for each pose of character.js: [x, y] in % of the frame, scale, tilt in degrees
const LEAN = {
  hello: [0, 0, 1, 0], listen: [0, 0.6, 1.01, -0.6], write: [0, 2.2, 1.0, 1.2], think: [-0.8, 0.4, 1.0, -1.8],
  sky: [0, -1.6, 0.99, 0.8], focus: [0, 1.2, 1.06, 0], peek: [0.6, 1.4, 1.08, 1.4], push: [0, 0.4, 1.03, 0],
  cheer: [0, -0.4, 1.02, -0.8], fan: [0, -0.2, 1.03, 1], fist: [0, 0.8, 1.05, 0],
};

let made = 0;
export function createActor() {
  const root = document.createElement("div");
  root.className = "spirit";
  root.setAttribute("aria-hidden", "true");
  const frame = document.createElement("div"); frame.className = "spirit-frame";
  const closed = new Image(); closed.className = "spirit-face"; closed.alt = ""; closed.decoding = "async";
  const open = new Image(); open.className = "spirit-face spirit-open"; open.alt = ""; open.decoding = "async";
  // the glitch copies: the same picture in red and in cyan, shown for a moment now and then
  const red = new Image(); red.className = "spirit-face spirit-ghost r"; red.alt = "";
  const cyan = new Image(); cyan.className = "spirit-face spirit-ghost c"; cyan.alt = "";
  const eyes = [0, 1].map(() => { const e = document.createElement("i"); e.className = "spirit-eye"; return e; });
  frame.append(closed, open, red, cyan, ...eyes);
  root.append(frame);

  let inner = null; // the drawn character, when there is no photograph
  let hasOpen = false; let talking = false; let hot = false; let name = "hello"; let deskY = null;
  closed.onerror = () => {
    if (inner) return;
    inner = createCharacter();
    inner.pose(name); inner.mood(hot, true); inner.talk(talking); if (deskY !== null) inner.desk(deskY);
    root.classList.add("is-drawn");
    root.replaceChildren(inner.el);
  };
  open.onload = () => { hasOpen = true; };
  closed.onload = () => { root.classList.add("is-ready"); document.documentElement.classList.add("has-spirit"); };
  closed.src = red.src = cyan.src = `${BASE}face.jpg`;
  open.src = `${BASE}face-open.jpg`;
  fetch(`${BASE}spirit.json`).then((r) => (r.ok ? r.json() : null)).then((spec) => {
    (spec?.eyes ?? [[0.39, 0.43], [0.61, 0.43]]).forEach(([x, y], i) => { eyes[i].style.left = `${x * 100}%`; eyes[i].style.top = `${y * 100}%`; });
  }).catch(() => {});

  // the mouth: while words come out, the open picture comes and goes
  const mouth = () => {
    if (inner) return;
    const on = talking && hasOpen && Math.random() < 0.62;
    open.style.opacity = on ? "1" : "0";
    setTimeout(mouth, talking ? 90 + Math.random() * 120 : 260);
  };
  mouth();
  // now and then the machine loses her for a moment
  const glitch = () => {
    if (!inner && !document.hidden) {
      root.classList.add("is-glitch");
      setTimeout(() => root.classList.remove("is-glitch"), 120 + Math.random() * (hot ? 380 : 180));
    }
    setTimeout(glitch, (hot ? 2500 : 6000) + Math.random() * (hot ? 4000 : 9000));
  };
  setTimeout(glitch, 4000 + (made++ % 3) * 900);

  const api = {
    el: root,
    desk(y) { deskY = y; inner?.desk(y); },
    mood(on, instant = false) { hot = on; root.classList.toggle("is-hot", on); root.classList.toggle("is-instant", instant); inner?.mood(on, instant); },
    pose(next) {
      name = next; inner?.pose(next);
      const [x, y, s, r] = LEAN[next] ?? LEAN.hello;
      frame.style.setProperty("--x", `${x}%`); frame.style.setProperty("--y", `${y}%`);
      frame.style.setProperty("--s", s); frame.style.setProperty("--r", `${r}deg`);
      root.dataset.pose = next;
    },
    talk(on) { talking = on; inner?.talk(on); if (!on) open.style.opacity = "0"; },
  };
  return api;
}
