// The start screen's eye: drawn as an engraving, line by line (iris rays, hatched lids, lashes, a
// brow of short strokes), after the look of old copperplate prints. It blinks now and then and its
// pupil follows the pointer, slowly. Our own drawing, made in code.
// ARTIFICIAL: every line and timing.
const NS = "http://www.w3.org/2000/svg";
const f = (n) => n.toFixed(1);
// a cubic curve as a path, and a point on it
const curve = (p) => `M${f(p[0])} ${f(p[1])} C${f(p[2])} ${f(p[3])} ${f(p[4])} ${f(p[5])} ${f(p[6])} ${f(p[7])}`;
const at = (p, t) => { const u = 1 - t; return [u * u * u * p[0] + 3 * u * u * t * p[2] + 3 * u * t * t * p[4] + t * t * t * p[6], u * u * u * p[1] + 3 * u * u * t * p[3] + 3 * u * t * t * p[5] + t * t * t * p[7]]; };
// seeded randomness, so that the engraving is the same every time
let seed = 11; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

const L = [140, 300]; const R = [880, 286];
const upper = (k = 0, open = 1) => [L[0] - k * 0.25, L[1] - k * 0.35, 380, 300 - (210 + k * 0.9) * open, 650, 286 - (206 + k * 0.9) * open, R[0] + k * 0.25, R[1] - k * 0.35];
const lower = (k = 0) => [L[0] - k * 0.2, L[1] + k * 0.2, 360, 432 + k * 0.9, 640, 424 + k * 0.9, R[0] + k * 0.2, R[1] + k * 0.2];
const C = [505, 282];

function lines() {
  const out = { iris: [], sclera: [], lid: [], lashes: [], under: [], brow: [] };
  // the iris: rays from the pupil, of uneven length, and two rings
  for (let i = 0; i < 220; i += 1) {
    const a = (i / 220) * Math.PI * 2 + rnd() * 0.01; const r0 = 66 + rnd() * 6; const r1 = 112 + rnd() * 40;
    out.iris.push(`M${f(C[0] + Math.cos(a) * r0)} ${f(C[1] + Math.sin(a) * r0)} L${f(C[0] + Math.cos(a) * r1)} ${f(C[1] + Math.sin(a) * r1)}`);
  }
  // the white: shaded under the upper lid and at the corners with lines that follow the lid
  for (let k = 1; k <= 14; k += 1) out.sclera.push({ d: curve(upper(-k * 5)), w: 2.6 - k * 0.15 });
  for (let k = 1; k <= 6; k += 1) out.sclera.push({ d: curve(lower(-k * 5)), w: 1.6 - k * 0.15 });
  // the lid above: many lines parallel to it, the crease darker
  for (let k = 10; k <= 190; k += 7) out.lid.push({ d: curve(upper(k)), w: k > 50 && k < 75 ? 5 : Math.max(0.8, 2.8 - k * 0.012) });
  // lashes along the upper lid, longer toward the outer corner
  const up = upper();
  for (let i = 0; i < 46; i += 1) {
    const t = 0.06 + (i / 46) * 0.9; const [x, y] = at(up, t); const len = 26 + t * 40 + rnd() * 10; const lean = -0.9 + t * 1.6;
    out.lashes.push(`M${f(x)} ${f(y)} q${f(lean * len * 0.4)} ${f(-len * 0.7)} ${f(lean * len)} ${f(-len)}`);
  }
  for (let k = 12; k <= 80; k += 9) out.under.push({ d: curve(lower(k)), w: Math.max(0.7, 2.2 - k * 0.02) });
  // the brow: short slanted strokes in a band
  for (let i = 0; i < 260; i += 1) {
    const t = rnd(); const x = 170 + t * 720; const y = 10 - Math.sin(t * Math.PI) * 80 + rnd() * 40 - t * 10;
    const len = 22 + rnd() * 20;
    out.brow.push(`M${f(x)} ${f(y)} l${f(len * 0.9)} ${f(-len * 0.35)}`);
  }
  return out;
}

export function createEye() {
  const l = lines();
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("viewBox", "0 -110 1000 670"); svg.setAttribute("class", "etched-eye"); svg.setAttribute("aria-hidden", "true");
  svg.innerHTML = `
  <defs><clipPath id="eye-open"><path class="eye-hole"/></clipPath></defs>
  <g class="eye-brow" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" fill="none" opacity="0.85"><path d="${l.brow.join(" ")}"/></g>
  <g class="eye-lid" fill="none" stroke="currentColor" stroke-linecap="round">${l.lid.map((x) => `<path d="${x.d}" stroke-width="${f(x.w)}"/>`).join("")}</g>
  <g class="eye-under" fill="none" stroke="currentColor" stroke-linecap="round">${l.under.map((x) => `<path d="${x.d}" stroke-width="${f(x.w)}"/>`).join("")}</g>
  <g clip-path="url(#eye-open)">
    <rect x="0" y="0" width="1000" height="560" fill="var(--eye-paper, #f3efe6)"/>
    <g class="eye-ball">
      <circle cx="${C[0]}" cy="${C[1]}" r="152" fill="var(--eye-paper, #f3efe6)" stroke="currentColor" stroke-width="7"/>
      <circle cx="${C[0]}" cy="${C[1]}" r="138" fill="none" stroke="currentColor" stroke-width="1.4"/>
      <path d="${l.iris.join(" ")}" stroke="currentColor" stroke-width="1.5" fill="none"/>
      <circle cx="${C[0]}" cy="${C[1]}" r="66" fill="currentColor"/>
      <ellipse cx="${C[0] + 40}" cy="${C[1] - 44}" rx="20" ry="14" fill="var(--eye-paper, #f3efe6)" transform="rotate(-30 ${C[0] + 40} ${C[1] - 44})"/>
    </g>
    <g fill="none" stroke="currentColor" stroke-linecap="round">${l.sclera.map((x) => `<path class="eye-shadow" d="${x.d}" stroke-width="${f(Math.max(0.6, x.w))}"/>`).join("")}</g>
  </g>
  <path class="eye-rim" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round"/>
  <path class="eye-rim-low" d="${curve(lower())}" fill="none" stroke="currentColor" stroke-width="3"/>
  <g class="eye-lashes" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="${l.lashes.join(" ")}"/></g>`;
  const hole = svg.querySelector(".eye-hole"); const rim = svg.querySelector(".eye-rim");
  const ball = svg.querySelector(".eye-ball"); const lid = svg.querySelector(".eye-lid"); const lashes = svg.querySelector(".eye-lashes");
  let look = [0, 0]; const now = [0, 0]; let open = 1; let blinkAt = performance.now() + 2500; let last = 0;
  addEventListener("pointermove", (e) => { look = [(e.clientX / innerWidth - 0.5) * 2, (e.clientY / innerHeight - 0.5) * 2]; }, { passive: true });
  function frame(ms) {
    const dt = Math.min(0.05, (ms - last) / 1000 || 0.016); last = ms;
    // a blink: down quickly, up a little slower
    let shut = 0;
    const b = ms - blinkAt;
    if (b > 0) { shut = b < 90 ? b / 90 : b < 260 ? 1 - (b - 90) / 170 : 0; if (b >= 260) blinkAt = ms + 2600 + Math.random() * 4200; }
    open = 1 - shut * 0.97;
    // it drifts on its own as well, as an eye does
    const drift = [Math.sin(ms / 2300) * 0.25, Math.sin(ms / 3100) * 0.18];
    for (const i of [0, 1]) now[i] += (look[i] * 0.75 + drift[i] - now[i]) * (1 - Math.exp(-dt * 2.2));
    const up = upper(0, open);
    const lo = lower();
    hole.setAttribute("d", `${curve(up)} C${f(lo[4])} ${f(lo[5])} ${f(lo[2])} ${f(lo[3])} ${f(lo[0])} ${f(lo[1])} Z`);
    rim.setAttribute("d", curve(up));
    ball.setAttribute("transform", `translate(${f(now[0] * 70)} ${f(now[1] * 28)})`);
    const drop = (1 - open) * 196;
    lid.setAttribute("transform", `translate(0 ${f(drop * 0.75)})`);
    lashes.setAttribute("transform", `translate(0 ${f(drop)})`);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  return svg;
}
