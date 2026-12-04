// 눈 (filmed): the eye and the two elders are real footage, not pictures bent to look alive.
// Each clip is a forward-then-backward loop (made with ffmpeg, so it never jumps) graded gold.
// Nothing in a frame is warped: the eye only drifts a little as a whole toward the visitor, and the
// one who speaks comes forward into the light. Footage: Mixkit (free licence). ARTIFICIAL: every number.
const BASE = new URL("./film/", import.meta.url);

function clip(name) {
  const v = document.createElement("video");
  Object.assign(v, { muted: true, loop: true, playsInline: true, autoplay: true, preload: "auto", poster: new URL(`${name}.jpg`, BASE).href });
  v.setAttribute("muted", ""); v.setAttribute("playsinline", "");
  const webm = v.canPlayType('video/webm; codecs="vp9"') === "probably";
  v.src = new URL(`${name}.${webm ? "webm" : "mp4"}`, BASE).href;
  const play = () => v.play().catch(() => {});
  v.addEventListener("canplay", play, { once: true });
  play();
  return v;
}

// the eye in the middle: { el, stare(on), mood(on), hold() }
export function createEye() {
  const el = document.createElement("div");
  el.className = "oracle film-eye";
  el.style.setProperty("--ratio", "2");
  const v = clip("eye");
  el.append(v);
  v.addEventListener("playing", () => el.classList.add("is-ready"), { once: true });
  // it leans toward wherever the visitor is: the whole frame, slowly (no part of it bends)
  let tx = 0, ty = 0, x = 0, y = 0, raf = 0;
  const step = () => {
    x += (tx - x) * 0.04; y += (ty - y) * 0.04;
    el.style.setProperty("--dx", x.toFixed(4)); el.style.setProperty("--dy", y.toFixed(4));
    raf = Math.abs(tx - x) + Math.abs(ty - y) > 0.0005 ? requestAnimationFrame(step) : 0;
  };
  addEventListener("pointermove", (e) => {
    tx = (e.clientX / innerWidth - 0.5) * 2; ty = (e.clientY / innerHeight - 0.5) * 2;
    if (!raf) raf = requestAnimationFrame(step);
  }, { passive: true });
  return {
    el,
    stare(on) { el.classList.toggle("is-staring", !!on); },
    mood(on) { el.classList.toggle("is-hot", !!on); },
    hold() {},
  };
}

// one of the two elders on the side screens: the same calls as painted.js, most of them quiet
export function createElder({ name }) {
  const el = document.createElement("div");
  el.className = `icon icon-screen film-elder film-${name}`;
  el.style.setProperty("--ratio", "2 / 3");
  const v = clip(name);
  el.append(v, Object.assign(document.createElement("i"), { className: "film-halo" }));
  v.addEventListener("playing", () => el.classList.add("is-ready"), { once: true });
  return {
    el,
    talk(on) { el.classList.toggle("is-speaking", !!on); },
    mood(on) { el.classList.toggle("is-hot", !!on); },
    pose() {}, desk() {}, hold() {},
  };
}

// the room itself: a row of real tea lights along the floor and incense smoke drifting across,
// both laid over the dark by light (screen), so the visitor stands in a place, not before a page
export function createRoom() {
  const el = document.createElement("div");
  el.className = "film-room";
  const floor = clip("floor"); floor.className = "film-floor";
  const smoke = clip("smoke"); smoke.className = "film-smoke";
  el.append(smoke, floor);
  return el;
}
