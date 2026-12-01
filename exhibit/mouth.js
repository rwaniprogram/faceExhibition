// The mouth floating in the dark (assets/mouth.jpg, bent by mouth-gl.js). It follows the voice
// (voice.js mouthNow): the jaw drops with the loudness and the vowel, the lips spread or round.
// The shape is followed with a spring so that it moves like flesh, not like a switch.
// ARTIFICIAL: the spring, the breathing and the drift.
import { createMouthRenderer } from "./mouth-gl.js";
import { mouthNow } from "./voice.js";

// the line between the lips in mouth.jpg, as fractions of its width and height (left corner to right)
const LIP = [[0.127, 0.5], [0.189, 0.484], [0.227, 0.463], [0.264, 0.46], [0.301, 0.444], [0.345, 0.434], [0.388, 0.43], [0.463, 0.438], [0.537, 0.444], [0.612, 0.425], [0.699, 0.438], [0.773, 0.444], [0.848, 0.463], [0.885, 0.488], [0.923, 0.512]];

export function createMouth(box) {
  const canvas = document.createElement("canvas");
  box.append(canvas);
  const image = new Image();
  image.src = new URL("./assets/mouth.jpg", import.meta.url).href;
  const state = { open: 0, wide: 0, vOpen: 0, vWide: 0 };
  let gl = null; let last = 0; let near = 0;
  const held = new URLSearchParams(location.search).get("mouth")?.split(",").map(Number); // ?mouth=<open>,<wide> to check a shape
  image.onload = () => {
    canvas.width = image.naturalWidth; canvas.height = image.naturalHeight;
    try { gl = createMouthRenderer(canvas, image, LIP); } catch (error) { console.warn(error); }
    if (!gl) { box.replaceChildren(image); return; }
    requestAnimationFrame(frame);
  };
  function frame(ms) {
    const t = ms / 1000;
    const dt = Math.min(0.05, Math.max(0.001, t - last || 0.016)); last = t;
    const now = mouthNow();
    let goalOpen = now.talking ? now.open : 0.03 + 0.025 * Math.sin(t * 1.4); // a slow breath when silent
    let goalWide = now.talking ? now.wide * 0.8 : 0;
    if (held) { goalOpen = held[0]; goalWide = held[1] ?? 0; }
    for (let left = dt; left > 0; left -= 0.008) {
      const h = Math.min(0.008, left);
      state.vOpen += (520 * (goalOpen - state.open) - 38 * state.vOpen) * h; state.open += state.vOpen * h;
      state.vWide += (300 * (goalWide - state.wide) - 30 * state.vWide) * h; state.wide += state.vWide * h;
    }
    gl.draw({ open: Math.max(0, Math.min(1.05, state.open)), wide: state.wide, hot: false, time: t });
    near += ((now.talking ? 1 : 0) - near) * Math.min(1, dt * 1.5);
    // it hangs in the air: a slow drift, a little closer when it speaks
    box.style.transform = `translate(${Math.sin(t * 0.31) * 0.6}%, ${Math.sin(t * 0.47) * 0.8}%) scale(${1 + 0.012 * Math.sin(t * 0.23) + 0.02 * near})`;
    requestAnimationFrame(frame);
  }
}
