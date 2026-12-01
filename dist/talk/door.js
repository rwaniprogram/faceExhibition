// The one who reads: never seen, only its shadow on a paper door, thrown by a candle behind it.
// Same API as character.js and actor.js (el, desk, mood, pose, talk), so app.js need not know which.
// It breathes; the candle flickers; two pale eyes look out and blink; while it speaks the jaw drops
// with each syllable and the head nods; one hand writes with a brush, waves, or rests at the chin;
// when it looks hard (focus, peek) it leans toward the door and the shadow grows sharper and darker.
// Everything is our own drawing (no picture files).
// ARTIFICIAL: the shapes, the light and every movement.
const NS = "http://www.w3.org/2000/svg";
let count = 0;

const svg = (id) => `
<svg class="door-svg" viewBox="0 0 780 660" preserveAspectRatio="xMidYMid meet" xmlns="${NS}">
  <defs>
    <radialGradient id="${id}-glow" cx="50%" cy="44%" r="62%">
      <stop offset="0" stop-color="#d9c9a8"/><stop offset="0.45" stop-color="#8f8470"/><stop offset="1" stop-color="#262a31"/>
    </radialGradient>
    <filter id="${id}-fibre" x="0" y="0" width="100%" height="100%">
      <feTurbulence type="fractalNoise" baseFrequency="0.9 0.35" numOctaves="3" seed="7"/>
      <feColorMatrix values="0 0 0 0 0.1  0 0 0 0 0.09  0 0 0 0 0.08  0 0 0 0.55 0"/>
      <feComposite in2="SourceGraphic" operator="in"/>
    </filter>
    <filter id="${id}-soft" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur class="door-blur" stdDeviation="10"/></filter>
    <pattern id="${id}-lattice" width="130" height="130" patternUnits="userSpaceOnUse" x="40" y="30">
      <path d="M0 1.5H130M0 65H130M1.5 0V130M65 0V130" stroke="#0d0f13" stroke-width="5" fill="none"/>
    </pattern>
    <filter id="${id}-arm" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur class="door-arm-blur" stdDeviation="5"/></filter>
    <filter id="${id}-eye" x="-200%" y="-200%" width="500%" height="500%"><feGaussianBlur stdDeviation="2.2" result="b"/><feGaussianBlur in="SourceGraphic" stdDeviation="0.6" result="c"/><feMerge><feMergeNode in="b"/><feMergeNode in="b"/><feMergeNode in="c"/></feMerge></filter>
    <clipPath id="${id}-paper"><rect x="40" y="30" width="700" height="600"/></clipPath>
  </defs>
  <rect x="0" y="0" width="780" height="660" fill="#0b0c0f"/>
  <g clip-path="url(#${id}-paper)">
    <rect class="door-light" x="40" y="30" width="700" height="600" fill="url(#${id}-glow)"/>
    <g class="door-shade" filter="url(#${id}-soft)">
      <g class="door-body">
        <path d="M390 300c-58 0-92 30-112 70-44 18-96 52-122 120-14 40-20 90-22 160h512c-2-70-8-120-22-160-26-68-78-102-122-120-20-40-54-70-112-70z" fill="#0a0907"/>
        <g class="door-head">
          <path d="M390 128c-56 0-92 46-92 104 0 34 12 62 30 80 10 10 20 18 26 34l2 30h68l2-30c6-16 16-24 26-34 18-18 30-46 30-80 0-58-36-104-92-104z" fill="#0a0907"/>
          <ellipse cx="390" cy="240" rx="100" ry="120" fill="#0a0907"/>
          <path d="M296 200c-16 80-34 170-60 270 34-8 60-44 74-110 6-50 4-110-14-160zM484 200c16 80 34 170 60 270-34-8-60-44-74-110-6-50-4-110 14-160z" fill="#0a0907"/>
          <ellipse class="door-jaw" cx="390" cy="322" rx="54" ry="34" fill="#0a0907"/>
        </g>
      </g>
    </g>
    <g class="door-arm-shade" filter="url(#${id}-arm)"><g class="door-arm-body"><g class="door-arm">
          <path class="door-sleeve" d="" fill="none" stroke="#0a0907" stroke-width="40" stroke-linecap="round" stroke-linejoin="round"/>
          <circle class="door-hand" r="24" fill="#0a0907"/>
          <path class="door-brush" d="M0 0 L0 120" stroke="#0a0907" stroke-width="9" stroke-linecap="round"/>
          <path class="door-tip" d="M0 112 L0 140" stroke="#0a0907" stroke-width="17" stroke-linecap="round"/>
        </g></g></g>
    <g class="door-eyes-shade"><g class="door-eyes-body"><g class="door-eyes-head" filter="url(#${id}-eye)">
      <ellipse class="door-eye" cx="352" cy="238" rx="10" ry="5.5" fill="#e9eff1"/>
      <ellipse class="door-eye" cx="428" cy="238" rx="10" ry="5.5" fill="#e9eff1"/>
    </g></g></g>
    <rect x="40" y="30" width="700" height="600" filter="url(#${id}-fibre)" fill="#fff"/>
    <rect class="door-flick" x="40" y="30" width="700" height="600" fill="#000" opacity="0"/>
    <rect x="40" y="30" width="700" height="600" fill="url(#${id}-lattice)"/>
  </g>
  <rect x="20" y="10" width="740" height="640" fill="none" stroke="#14110e" stroke-width="40"/>
  <rect x="38" y="28" width="704" height="604" fill="none" stroke="#050506" stroke-width="5"/>
  <path d="M390 30V630" stroke="#14110e" stroke-width="12"/>
</svg>`;

// smooth noise for the flame and the small movements: a few slow sines
const wave = (t, seed) => Math.sin(t * 1.7 + seed) * 0.5 + Math.sin(t * 3.1 + seed * 2.3) * 0.3 + Math.sin(t * 7.3 + seed * 0.7) * 0.2;
const LEAN = { focus: 1, peek: 0.8, push: 0.5, write: 0.15, listen: 0.25, think: -0.2, sky: -0.4, hello: 0, cheer: 0.1, left: 0.3, right: 0.3, smile: 0.2, clench: 0.4 };
const TILT = { think: -5, sky: 3, listen: 2.5, peek: -2, focus: 0, write: 1.5, push: 0, hello: 0, cheer: 1, left: -6, right: 6 };
// where the eyes look (x, y in the drawing) and how open they are
const GAZE = { think: [-7, -6, 0.75], sky: [4, -8, 0.9], write: [6, 8, 0.55], focus: [0, 0, 1.25], peek: [0, 0, 1.1], listen: [3, 0, 0.9], left: [-8, 0, 1], right: [8, 0, 1] };
// the arm on the right of the drawing: [elbow x, y, hand x, y, brush angle]; at rest it lies inside the body
const ARM = {
  rest: [560, 540, 470, 600, 200], write: [650, 470, 690, 560, 200], think: [620, 420, 540, 262, 150], sky: [660, 380, 650, 190, 175],
  hello: [660, 400, 664, 240, 170], push: [640, 470, 640, 400, 160], focus: [640, 470, 640, 400, 160], cheer: [662, 380, 670, 220, 175],
};

export function createActor() {
  const id = `door${count += 1}`;
  const root = document.createElement("div");
  root.className = "door";
  root.setAttribute("aria-hidden", "true");
  root.innerHTML = svg(id);
  const q = (s) => root.querySelector(s);
  const blur = q(".door-blur"); const light = q(".door-light"); const flick = q(".door-flick");
  const body = q(".door-body"); const head = q(".door-head"); const shade = q(".door-shade"); const jaw = q(".door-jaw");
  const sleeve = q(".door-sleeve"); const hand = q(".door-hand"); const brush = q(".door-brush"); const tip = q(".door-tip");
  const aShade = q(".door-arm-shade"); const aBody = q(".door-arm-body"); const aBlur = q(".door-arm-blur");
  const eShade = q(".door-eyes-shade"); const eBody = q(".door-eyes-body"); const eHead = q(".door-eyes-head");
  const eyes = [...root.querySelectorAll(".door-eye")];

  let talking = false; let pose = "hello";
  // everything follows its goal smoothly, so that nothing ever jumps
  const now = { lean: 0, tilt: 0, nod: 0, talk: 0, jaw: 0, gx: 0, gy: 0, open: 1, ex: 560, ey: 540, hx: 470, hy: 600, ba: 200 };
  const goal = { lean: 0, tilt: 0, gx: 0, gy: 0, open: 1, ex: 560, ey: 540, hx: 470, hy: 600, ba: 200 };
  let nodGoal = 0; let nextNod = 0; let jawGoal = 0; let nextSyl = 0; let syl = 0; let last = 0;
  let blinkAt = 2 + Math.random() * 2; let blinkEnd = 0;
  function frame(ms) {
    const t = ms / 1000; const dt = Math.min(0.05, Math.max(0.001, t - last || 0.016)); last = t;
    const ease = (k) => 1 - Math.exp(-dt * k);
    for (const k of ["lean", "tilt"]) now[k] += (goal[k] - now[k]) * ease(2.4);
    for (const k of ["gx", "gy", "open"]) now[k] += (goal[k] - now[k]) * ease(6);
    for (const k of ["ex", "ey", "hx", "hy", "ba"]) now[k] += (goal[k] - now[k]) * ease(4.2);
    now.talk += ((talking ? 1 : 0) - now.talk) * ease(5);
    // speech: the head dips now and then, the jaw drops with each syllable, rests between words
    if (talking && t > nextNod) { nodGoal = 2 + Math.random() * 5; nextNod = t + 0.25 + Math.random() * 0.4; }
    if (talking && t > nextSyl) {
      syl += 1;
      if (syl > 2 + Math.random() * 4 && Math.random() < 0.35) { syl = 0; jawGoal = 0; nextSyl = t + 0.14 + Math.random() * 0.16; }
      else { jawGoal = 0.35 + Math.random() * 0.65; nextSyl = t + 0.11 + Math.random() * 0.09; }
    }
    if (!talking) { nodGoal = 0; jawGoal = 0; }
    now.nod += (nodGoal - now.nod) * ease(9); nodGoal *= 0.92;
    now.jaw += (jawGoal - now.jaw) * ease(22);
    // the eyes close now and then (twice, sometimes)
    if (t > blinkAt) { blinkEnd = t + 0.13; blinkAt = t + (Math.random() < 0.2 ? 0.35 : 2.4 + Math.random() * 4); }
    const shut = t < blinkEnd ? 0.08 : 1;
    const flame = wave(t, 1.3); // -1..1
    const breath = Math.sin(t * 1.15) * 3;
    const scale = 1.04 - now.lean * 0.07 + flame * 0.006;
    const sway = wave(t * 0.35, 4.2) * 6 + now.talk * wave(t * 1.4, 9) * 3;
    blur.setAttribute("stdDeviation", (10 - now.lean * 5 + flame * 1.2).toFixed(2));
    shade.setAttribute("opacity", (0.84 + now.lean * 0.12).toFixed(3));
    const tShade = `translate(${(390 + sway).toFixed(1)} 640) scale(${scale.toFixed(4)}) translate(-390 -640)`;
    const tBody = `translate(0 ${(-breath).toFixed(2)})`;
    const tHead = `rotate(${(now.tilt + now.talk * wave(t * 2, 2) * 1.5).toFixed(2)} 390 330) translate(0 ${now.nod.toFixed(2)})`;
    shade.setAttribute("transform", tShade); eShade.setAttribute("transform", tShade); aShade.setAttribute("transform", tShade);
    body.setAttribute("transform", tBody); eBody.setAttribute("transform", tBody); aBody.setAttribute("transform", tBody);
    aBlur.setAttribute("stdDeviation", (6 - now.lean * 2.5 + flame * 0.6).toFixed(2));
    aShade.setAttribute("opacity", (0.84 + now.lean * 0.12).toFixed(3));
    head.setAttribute("transform", tHead); eHead.setAttribute("transform", tHead);
    jaw.setAttribute("transform", `translate(0 ${(now.jaw * 13).toFixed(2)}) scale(1 ${(1 + now.jaw * 0.12).toFixed(3)})`);
    jaw.setAttribute("transform-origin", "390 300");
    // the eyes: two pale points that look, narrow and blink; brighter when it leans in
    eyes.forEach((e, i) => {
      e.setAttribute("cx", ([352, 428][i] + now.gx).toFixed(1)); e.setAttribute("cy", (238 + now.gy).toFixed(1));
      e.setAttribute("ry", (5.5 * Math.max(0.05, Math.min(now.open, shut))).toFixed(2));
      e.setAttribute("opacity", (0.55 + now.lean * 0.35 + flame * 0.05).toFixed(3));
    });
    // the arm: shoulder, elbow, hand; the hand writes, waves, or rests a finger at the chin
    let { hx, hy } = now;
    if (pose === "write") { hx += Math.sin(t * 15) * 9 + Math.sin(t * 2.3) * 12; hy += Math.sin(t * 23) * 4; }
    if (pose === "hello" || pose === "cheer") { hx += Math.sin(t * 7) * 16; }
    if (pose === "think") hy += Math.sin(t * 3) * 3;
    const sx = 510; const sy = 400 - breath;
    sleeve.setAttribute("d", `M${sx} ${sy.toFixed(1)} Q${(now.ex + 10).toFixed(1)} ${(now.ey - 10).toFixed(1)} ${now.ex.toFixed(1)} ${now.ey.toFixed(1)} L${hx.toFixed(1)} ${hy.toFixed(1)}`);
    hand.setAttribute("cx", hx.toFixed(1)); hand.setAttribute("cy", hy.toFixed(1));
    const brushOn = pose === "write" || pose === "sky" ? 1 : 0;
    const bt = `translate(${hx.toFixed(1)} ${hy.toFixed(1)}) rotate(${now.ba.toFixed(1)})`;
    brush.setAttribute("transform", bt); tip.setAttribute("transform", bt);
    brush.setAttribute("opacity", brushOn); tip.setAttribute("opacity", brushOn);
    light.setAttribute("opacity", (0.93 + flame * 0.07).toFixed(3));
    flick.setAttribute("opacity", Math.max(0, -flame - 0.55).toFixed(3));
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  const setPose = (name) => {
    pose = name; goal.lean = LEAN[name] ?? 0; goal.tilt = TILT[name] ?? 0; root.dataset.pose = name;
    const [gx, gy, open] = GAZE[name] ?? [0, 0, 1]; Object.assign(goal, { gx, gy, open });
    const [ex, ey, hx, hy, ba] = ARM[name] ?? ARM.rest; Object.assign(goal, { ex, ey, hx, hy, ba });
  };
  setPose(pose);

  return {
    el: root,
    desk() {},
    mood(on) { root.classList.toggle("is-hot", on); },
    pose: setPose,
    talk(on) { talking = on; root.classList.toggle("is-talking", on); },
  };
}
