// The one who reads: never seen, only its shadow on a paper door, thrown by a candle behind it.
// Same API as character.js and actor.js (el, desk, mood, pose, talk), so app.js need not know which.
// It breathes; the candle flickers; while it speaks the head moves a little; when it looks hard
// (focus, peek) it leans toward the door and the shadow grows sharper and darker.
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
          <path d="M300 220c-14 70-30 150-58 250 30-10 52-40 66-96 6-40 6-90 2-140zM480 220c14 70 30 150 58 250-30-10-52-40-66-96-6-40-6-90-2-140z" fill="#0a0907"/>
        </g>
      </g>
    </g>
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
const LEAN = { focus: 1, peek: 0.8, push: 0.5, write: 0.15, listen: 0.25, think: -0.2, sky: -0.4, hello: 0, cheer: 0.1 };
const TILT = { think: -5, sky: 3, listen: 2.5, peek: -2, focus: 0, write: 1.5, push: 0, hello: 0, cheer: 1 };

export function createActor() {
  const id = `door${count += 1}`;
  const root = document.createElement("div");
  root.className = "door";
  root.setAttribute("aria-hidden", "true");
  root.innerHTML = svg(id);
  const blur = root.querySelector(".door-blur");
  const light = root.querySelector(".door-light");
  const flick = root.querySelector(".door-flick");
  const body = root.querySelector(".door-body");
  const head = root.querySelector(".door-head");
  const shade = root.querySelector(".door-shade");

  let talking = false; let pose = "hello";
  // followed with a soft spring, so that nothing ever jumps
  const now = { lean: 0, tilt: 0, nod: 0, talk: 0 };
  const goal = { lean: 0, tilt: 0 };
  let nodGoal = 0; let nextNod = 0; let last = 0;
  function frame(ms) {
    const t = ms / 1000; const dt = Math.min(0.05, Math.max(0.001, t - last || 0.016)); last = t;
    const ease = (k) => 1 - Math.exp(-dt * k);
    now.lean += (goal.lean - now.lean) * ease(2.2);
    now.tilt += (goal.tilt - now.tilt) * ease(2.6);
    now.talk += ((talking ? 1 : 0) - now.talk) * ease(5);
    // while speaking the head dips a little now and then, as with each phrase
    if (talking && t > nextNod) { nodGoal = 2 + Math.random() * 5; nextNod = t + 0.18 + Math.random() * 0.35; }
    if (!talking) nodGoal = 0;
    now.nod += (nodGoal - now.nod) * ease(9); nodGoal *= 0.92;
    const flame = wave(t, 1.3); // -1..1
    const breath = Math.sin(t * 1.15) * 3;
    // nearer the door: smaller, sharper, darker
    const scale = 1.04 - now.lean * 0.07 + flame * 0.006;
    const sway = wave(t * 0.35, 4.2) * 6 + now.talk * wave(t * 1.4, 9) * 3;
    blur.setAttribute("stdDeviation", (11 - now.lean * 6 + flame * 1.2).toFixed(2));
    shade.setAttribute("opacity", (0.84 + now.lean * 0.12).toFixed(3));
    shade.setAttribute("transform", `translate(${(390 + sway).toFixed(1)} 640) scale(${scale.toFixed(4)}) translate(-390 -640)`);
    body.setAttribute("transform", `translate(0 ${(-breath).toFixed(2)})`);
    head.setAttribute("transform", `rotate(${(now.tilt + now.talk * wave(t * 2, 2) * 1.5).toFixed(2)} 390 330) translate(0 ${now.nod.toFixed(2)})`);
    light.setAttribute("opacity", (0.93 + flame * 0.07).toFixed(3));
    flick.setAttribute("opacity", Math.max(0, -flame - 0.55).toFixed(3));
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  const setPose = (name) => { pose = name; goal.lean = LEAN[name] ?? 0; goal.tilt = TILT[name] ?? 0; root.dataset.pose = name; };
  setPose(pose);

  return {
    el: root,
    desk() {},
    mood(on) { root.classList.toggle("is-hot", on); },
    pose: setPose,
    talk(on) { talking = on; root.classList.toggle("is-talking", on); },
  };
}
