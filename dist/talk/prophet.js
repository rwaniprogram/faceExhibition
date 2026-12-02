// The prophet (예언자): the same skeleton and poses as character.js (he blinks, moves his arms,
// speaks and writes), drawn like an old icon: a balding head with a dark beard, a gold halo, a red
// tunic under a grey-green mantle, sorrowful dark eyes that look straight at you, and a pen over an
// open book of prophecies. Our own drawing, after the look of medieval icons (no picture used).
// ARTIFICIAL: all the shapes, colours and timings (the motion is character.js's own).
const NS = "http://www.w3.org/2000/svg";
const el = (tag, attrs = {}, ...children) => {
  const n = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  n.append(...children);
  return n;
};
// 야밤 점집 (2026-11-30): the same skeleton and poses, drawn as the thing that reads faces in the dark:
// a pale mask of a face in long black hair, hollow sockets with embers for eyes, a black robe,
// bony hands, an old red book of fortunes. Woken (the spicy switch) a third eye opens on the brow
// and it raises a shaman's red fan. ARTIFICIAL: all of it.
const INK = "#2e1f14"; // the brown outline of a painted icon
const SKIN = "#c69a6c";
const HAIR = "#3a281b";
const COAT = "#5d7470"; // the mantle
const RED = "#a3392a"; // the tunic
const EMBER = "#1c130c"; // the dark eyes
const WHITE = "#e8dcc0";
const still = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
const line = { stroke: INK, "stroke-width": 8, "stroke-linejoin": "round", "stroke-linecap": "round" };
const thin = { fill: "none", stroke: INK, "stroke-width": 6, "stroke-linecap": "round", "stroke-linejoin": "round" };

// The signature pose: elbows apart on the desk, hands folded under the chin.
const FOLDED = { clasp: 1, lx: 362, ly: 568, lex: 205, ley: 738, rx: 438, ry: 568, rex: 595, rey: 738 };
// A forearm lying on the desk, for the hand that has nothing to do.
const REST_L = { lx: 330, ly: 730, lex: 175, ley: 715 };
const REST_R = { rx: 470, ry: 730, rex: 625, rey: 715 };
const REST = {
  dx: 0, dy: 0, tilt: 0, turn: 0, nod: 0, lean: 1, ex: 0, ey: 0, open: 1, happy: 0, wink: 0, brow: 9, lift: 0,
  smile: 6, wide: 24, gape: 0, gy: 0, pen: 0, ...FOLDED,
};
export const POSES = {
  idle: {},
  hello: { tilt: -6, brow: -4, lift: -10, smile: 18, wide: 34, gape: 12, clasp: 0, ...REST_L, rx: 668, ry: 420, rex: 660, rey: 640 },
  listen: { tilt: 6, brow: 2, smile: 10 },
  push: { clasp: 0, brow: 14, smile: 2, wide: 18, ...REST_L, rx: 590, ry: 392, rex: 668, rey: 622 },
  write: { clasp: 0, tilt: 5, nod: 0.8, dy: 10, ey: 8, brow: 6, smile: 4, wide: 18, pen: 1, lx: 270, ly: 736, lex: 145, ley: 690, rx: 540, ry: 724, rex: 692, rey: 682 },
  think: { clasp: 0, tilt: -9, ex: 9, ey: -8, brow: 16, lift: -4, smile: -2, wide: 16, lx: 340, ly: 535, lex: 250, ley: 738, rx: 430, ry: 735, rex: 610, rey: 715 },
  sky: { clasp: 0, tilt: 10, nod: -0.75, ex: 5, ey: -11, brow: -8, lift: -10, smile: 0, wide: 14, gape: 5, pen: 1, ...REST_L, rx: 560, ry: 535, rex: 660, rey: 710 },
  focus: { clasp: 0, lean: 1.12, dy: 14, open: 0.45, brow: 20, lift: 6, smile: -4, wide: 20, ...REST_L, rx: 540, ry: 488, rex: 690, rey: 650 },
  peek: { lean: 1.07, tilt: -5, wink: 1, brow: -2, lift: -6, smile: 16, wide: 30 },
  left: { clasp: 0, turn: -1, tilt: -8, dx: -30, ex: -7, brow: 0, smile: 10, lx: 112, ly: 470, lex: 165, ley: 665, ...REST_R },
  right: { clasp: 0, turn: 1, tilt: 8, dx: 30, ex: 7, brow: 0, smile: 10, ...REST_L, rx: 688, ry: 470, rex: 635, rey: 665 },
  clench: { clasp: 0, open: 0.12, brow: 24, lift: 8, smile: 0, wide: 36, dy: 6, lx: 205, ly: 500, lex: 150, ley: 690, rx: 595, ry: 500, rex: 650, rey: 690 },
  smile: { clasp: 0, happy: 1, brow: -10, lift: -12, smile: 22, wide: 44, gape: 24, tilt: -4, lx: 235, ly: 490, lex: 190, ley: 710, rx: 565, ry: 490, rex: 610, rey: 710 },
  menace: { clasp: 0, lean: 1.06, tilt: 3, dy: 6, brow: 8, lift: 2, smile: -8, wide: 34, gape: 0, lx: 322, ly: 646, lex: 172, ley: 712, rx: 640, ry: 490, rex: 682, rey: 660 },
  cheer: { clasp: 0, happy: 1, brow: -12, lift: -14, smile: 22, wide: 40, gape: 20, dy: -14, lx: 135, ly: 335, lex: 145, ley: 560, rx: 665, ry: 335, rex: 655, rey: 560 },
};

/** The outline of two circles joined by their tangents: the forearm of a sleeve. */
function sleeve(x1, y1, r1, x2, y2, r2) {
  const d = Math.hypot(x2 - x1, y2 - y1) || 1;
  const a = Math.atan2(y2 - y1, x2 - x1);
  const b = Math.acos(Math.max(-1, Math.min(1, (r1 - r2) / d)));
  const at = (x, y, r, angle) => `${(x + r * Math.cos(angle)).toFixed(1)} ${(y + r * Math.sin(angle)).toFixed(1)}`;
  const big = (angle) => (angle > Math.PI ? 1 : 0);
  return `M${at(x1, y1, r1, a + b)} A${r1} ${r1} 0 ${big(2 * Math.PI - 2 * b)} 1 ${at(x1, y1, r1, a - b)} L${at(x2, y2, r2, a - b)} A${r2} ${r2} 0 ${big(2 * b)} 1 ${at(x2, y2, r2, a + b)} Z`;
}

// The left half of the coat's outline (the same numbers as the coat path below; the right half
// mirrors it), so that a sleeve can start exactly on it.
const SHOULDER = [[400, 452], [312, 452], [242, 478], [238, 582]];
/** A point of that curve, moved half a line inwards, with the direction going down the shoulder. */
function onCoat(t) {
  const [a, b, c, d] = SHOULDER; const u = 1 - t;
  const at = (i) => u * u * u * a[i] + 3 * u * u * t * b[i] + 3 * u * t * t * c[i] + t * t * t * d[i];
  const slope = (i) => 3 * (u * u * (b[i] - a[i]) + 2 * u * t * (c[i] - b[i]) + t * t * (d[i] - c[i]));
  const long = Math.hypot(slope(0), slope(1));
  const dir = [slope(0) / long, slope(1) / long]; const inward = [dir[1], -dir[0]];
  return { p: [at(0) + inward[0] * 4, at(1) + inward[1] * 4], dir, inward, long };
}
const FROM = onCoat(0.6); const TO = onCoat(0.74); // on the shoulder, about y = 490 to 515: any higher and it shows over the chin

/**
 * The upper sleeve, drawn as part of the coat. Its outer line first runs exactly along the coat's
 * own outline (the same curve, half a line inside, because only the outer half of the sleeve's
 * wider line shows) and then turns to the elbow; its inner line ends at the armpit inside the coat,
 * and nothing is drawn between the two, so the sleeve grows out of the coat without a step, a white
 * patch or a broken line. `lid` closes the fill so that it covers the start of the line.
 */
function upperSleeve(side, ex, ey, r = 43) {
  const x = (n) => (side < 0 ? n : 800 - n);
  const sx = x(TO.p[0]); const sy = TO.p[1];
  const ax = 400 + side * 118; const ay = 606; // the armpit
  const dx = ex - sx; const dy = ey - sy; const d = Math.hypot(dx, dy) || 1;
  let nx = -dy / d; let ny = dx / d;
  if (nx * side - ny * 0.6 < 0) { nx = -nx; ny = -ny; } // the normal that points up and away from the body
  const outer = [ex + nx * r, ey + ny * r]; const inner = [ex - nx * r, ey - ny * r];
  // the cap goes round the far side of the elbow
  const sweep = nx * dy - ny * dx > 0 ? 1 : 0;
  const f = (n) => n.toFixed(1);
  const bend = [(sx + outer[0]) / 2 + nx * 8, (sy + outer[1]) / 2 + ny * 8];
  const step = ((0.74 - 0.6) / 3);
  const along = `M${f(x(FROM.p[0]))} ${f(FROM.p[1])} C${f(x(FROM.p[0] + FROM.dir[0] * FROM.long * step))} ${f(FROM.p[1] + FROM.dir[1] * FROM.long * step)} ${f(x(TO.p[0] - TO.dir[0] * TO.long * step))} ${f(TO.p[1] - TO.dir[1] * TO.long * step)} ${f(sx)} ${f(sy)}`;
  const lid = `L${f(x(FROM.p[0] - FROM.dir[0] * 4 + FROM.inward[0] * 22))} ${f(FROM.p[1] - FROM.dir[1] * 4 + FROM.inward[1] * 22)} L${f(x(FROM.p[0] - FROM.dir[0] * 4))} ${f(FROM.p[1] - FROM.dir[1] * 4)} Z`;
  const edge = `${along} C${f(x(TO.p[0] + TO.dir[0] * 24))} ${f(TO.p[1] + TO.dir[1] * 24)} ${f(bend[0])} ${f(bend[1])} ${f(outer[0])} ${f(outer[1])} A${r} ${r} 0 0 ${sweep} ${f(inner[0])} ${f(inner[1])} Q${f((inner[0] + ax) / 2)} ${f((inner[1] + ay) / 2 + 6)} ${ax} ${ay}`;
  return { edge, fill: `${edge} ${lid}` };
}

/** `side`: -1 for the arm on the left of the screen, 1 for the right. */
function makeArm(side) {
  const edge = [el("path", { fill: INK, ...line, "stroke-width": 16 }), el("path", { fill: INK, ...line, "stroke-width": 16 })];
  const fill = [el("path", { fill: COAT }), el("path", { fill: COAT })];
  edge[0].setAttribute("stroke-linecap", "butt"); // no knob where it leaves the coat's line
  const crease = el("path", { ...thin, "stroke-width": 5 });
  const cuff = el("path", { fill: RED, ...line, "stroke-width": 6 });
  const strap = el("path", { fill: "#7a1410", ...line, "stroke-width": 4 }); // a red string across the sleeve, turning with the arm
  const watch = el("g", {}, strap, el("circle", { r: 13, fill: "#6b1c14", ...line, "stroke-width": 5 }));
  // drawn pointing up from the wrist, the thumb on the inner side
  const hand = el("g", {},
    el("ellipse", { cx: -side * 27, cy: -20, rx: 15, ry: 23, fill: SKIN, ...line, "stroke-width": 7, transform: `rotate(${-side * 32} ${-side * 27} -20)` }),
    el("path", { d: "M-31 2 C-38 -42 -24 -66 0 -66 C24 -66 38 -42 31 2 Z", fill: SKIN, ...line, "stroke-width": 7 }),
    el("path", { d: "M-11 -62 L-10 -42 M11 -62 L10 -42", ...thin, "stroke-width": 5 }));
  const group = el("g", {}, ...edge, ...fill, crease, hand, cuff);
  function set(ex, ey, wx, wy, folded) {
    const upper = upperSleeve(side, ex, ey);
    const fore = sleeve(ex, ey, 43, wx, wy, 30);
    edge[0].setAttribute("d", upper.edge);
    fill[0].setAttribute("d", upper.fill);
    edge[1].setAttribute("d", fore); fill[1].setAttribute("d", fore);
    const a = Math.atan2(wy - ey, wx - ex);
    const ux = Math.cos(a); const uy = Math.sin(a);
    const p = (along, across) => `${(wx + ux * along - uy * across).toFixed(1)} ${(wy + uy * along + ux * across).toFixed(1)}`;
    cuff.setAttribute("d", `M${p(-18, -31)} L${p(8, -27)} L${p(8, 27)} L${p(-18, 31)} Z`);
    crease.setAttribute("d", `M${(ex - ux * 4 + uy * side * 20).toFixed(1)} ${(ey - uy * 4 - ux * side * 20).toFixed(1)} q${(ux * 16).toFixed(1)} ${(uy * 16).toFixed(1)} ${(ux * 34 - uy * side * 8).toFixed(1)} ${(uy * 34 + ux * side * 8).toFixed(1)}`);
    hand.setAttribute("transform", `translate(${wx + ux * 6} ${wy + uy * 6}) rotate(${(a * 180) / Math.PI + 90})`);
    hand.setAttribute("opacity", folded ? 0 : 1);
    watch.setAttribute("transform", `translate(${wx - ux * 36} ${wy - uy * 36})`);
    const half = 30 + 13 * Math.min(1, 36 / (Math.hypot(wx - ex, wy - ey) || 1)); // the sleeve's half width there
    const q = (along, across) => `${(ux * along - uy * across).toFixed(1)} ${(uy * along + ux * across).toFixed(1)}`;
    strap.setAttribute("d", `M${q(-9, -half)} L${q(9, -half)} L${q(9, half)} L${q(-9, half)} Z`);
    return { x: wx + ux * 36, y: wy + uy * 36 };
  }
  return { group, set };
}

let made = 0; // each drawing on a page needs its own name for the desk's clip

export function createActor() {
  const desk = made++ ? `behind-desk-${made}` : "behind-desk";
  // ---- body: coat, shirt, tie ----
  const coat = el("path", { d: "M400 452 C312 452 242 478 238 582 C236 650 242 780 244 884 L556 884 C558 780 564 650 562 582 C558 478 488 452 400 452 Z", fill: COAT, ...line });
  const body = el("g", {}, coat,
    // the red tunic shows between the edges of the mantle
    el("path", { d: "M338 462 Q400 520 462 462 L520 884 L300 884 Z", fill: RED, ...line, "stroke-width": 6 }),
    el("path", { d: "M352 470 Q400 506 448 470", fill: "none", stroke: "#d9b45a", "stroke-width": 7 }),
    // the mantle falls across, in folds with light edges
    el("path", { d: "M244 560 C300 600 380 640 470 884 L244 884 Z", fill: COAT, ...line, "stroke-width": 6 }),
    el("path", { d: "M276 620 C320 660 360 720 392 884 M262 700 C300 740 330 800 346 884 M300 580 C350 610 400 660 440 760", ...thin, stroke: "#a9bdb6", "stroke-width": 5, opacity: 0.8 }),
    el("path", { d: "M556 600 C530 680 520 780 524 884 M540 520 C520 560 506 600 500 660", ...thin, stroke: "#a9bdb6", "stroke-width": 5, opacity: 0.8 }));
  // ---- head ----
  const lock = (side) => {
    const x = (n) => 400 + side * n;
    return el("path", { d: `M${x(40)} 70 C${x(200)} 60 ${x(250)} 180 ${x(246)} 330 C${x(244)} 470 ${x(262)} 560 ${x(250)} 640 L${x(236)} 610 L${x(222)} 650 L${x(206)} 600 L${x(186)} 640 L${x(176)} 560 C${x(170)} 450 ${x(180)} 330 ${x(150)} 250 Z`, fill: HAIR, ...line });
  };
  // a little dark hair over the ears only, and the halo behind it all
  const tuft = (side) => { const x = (n) => 400 + side * n; return el("path", { d: `M${x(150)} 200 C${x(214)} 214 ${x(232)} 280 ${x(222)} 360 C${x(214)} 400 ${x(196)} 420 ${x(180)} 430 C${x(196)} 380 ${x(188)} 300 ${x(150)} 250 Z`, fill: HAIR, ...line, "stroke-width": 6 }); };
  const halo = el("g", {},
    el("circle", { cx: 400, cy: 290, r: 286, fill: "url(#halo-gold)", stroke: "#7a5a22", "stroke-width": 6 }),
    el("circle", { cx: 400, cy: 290, r: 262, fill: "none", stroke: "#f3dc94", "stroke-width": 3, opacity: 0.7 }),
    el("circle", { cx: 400, cy: 290, r: 286, fill: "none", stroke: "#3a2a12", "stroke-width": 3, opacity: 0.5, "stroke-dasharray": "1 13" }));
  const sides = el("g", {}, tuft(-1), tuft(1));
  const skull = el("path", { d: "M400 104 C516 104 588 194 584 308 C581 420 508 498 400 498 C292 498 219 420 216 308 C212 194 284 104 400 104 Z", fill: SKIN, ...line });
  // the shading of an icon face: darker at the edges, a light on the forehead and the nose
  const shade = el("g", {}, el("path", { d: "M232 300 C236 400 300 480 400 492 C300 470 262 400 258 300 Z M568 300 C564 400 500 480 400 492 C500 470 538 400 542 300 Z", fill: "#8f6646", opacity: 0.5 }), el("path", { d: "M330 150 C370 132 430 132 470 150 C440 170 360 170 330 150 Z", fill: "#e9c89a", opacity: 0.6 }));
  // the hair falls over the top of the head, parted in the middle
  // the bald crown: a few lines on the brow
  const shine = el("path", { d: "M330 214 Q400 196 470 214 M350 236 Q400 222 450 236", fill: "none", stroke: "#8a6141", "stroke-width": 5, "stroke-linecap": "round" });
  // no blush: black streaks run down from the sockets
  const blush = [el("path", { d: "M252 322 l-26 -10 M254 336 l-28 4 M330 372 q-20 34 -50 46", fill: "none", stroke: "#7a5236", "stroke-width": 5, "stroke-linecap": "round", opacity: 0.18 }), el("path", { d: "M548 322 l26 -10 M546 336 l28 4 M470 372 q20 34 50 46", fill: "none", stroke: "#7a5236", "stroke-width": 5, "stroke-linecap": "round", opacity: 0.18 })];
  const socket = (x, k) => el("path", { d: `M${x - 40} ${324 + k} C${x - 26} 300 ${x + 26} 298 ${x + 40} ${320 - k} C${x + 26} 342 ${x - 26} 344 ${x - 40} ${324 + k} Z`, fill: "#efe4cc", stroke: INK, "stroke-width": 5 });
  const sockets = [socket(325, 4), socket(475, -4)];
  const eye = (x) => ({ x, dot: el("ellipse", { cx: x, cy: 322, rx: 13, ry: 14, fill: EMBER }), arc: el("path", { d: `M${x - 26} 318 q26 26 52 0`, ...thin, stroke: EMBER, "stroke-width": 8, opacity: 0 }) });
  const eyes = [eye(325), eye(475)];
  const brows = [-1, 1].map((side) => el("path", { d: `M${400 + side * 128} 290 Q${400 + side * 84} 244 ${400 + side * 30} 270`, fill: "none", stroke: HAIR, "stroke-width": 8, "stroke-linecap": "round" }));
  const rim = (x) => el("rect", { x: x - 64, y: 272, width: 128, height: 100, rx: 34, fill: "rgba(205,232,255,0.22)", stroke: INK, "stroke-width": 12 });
  const glint = (x) => el("path", { d: `M${x - 44} 316 q6 -24 30 -30`, fill: "none", stroke: "#fff", "stroke-width": 9, "stroke-linecap": "round", opacity: 0 });
  const glints = [glint(325), glint(475)];
  const glasses = el("g", {}, rim(325), rim(475), el("path", { d: "M389 308 q11 -12 22 0 M261 306 L208 326 M539 306 L592 326", ...thin, "stroke-width": 10 }), ...glints);
  const glare = el("path", { d: "M270 280 L366 312 M530 280 L434 312", fill: "none", stroke: "#a3170f", "stroke-width": 9, "stroke-linecap": "round", opacity: 0 });
  // woken: a third eye opens on the brow (it keeps the old name of the anger mark)
  const vein = el("g", { opacity: 0 }, el("path", { d: "M0 -36 Q20 0 0 36 Q-20 0 0 -36 Z", fill: "#120808", stroke: "#a3170f", "stroke-width": 6 }), el("ellipse", { rx: 7, ry: 12, fill: "#ff3b20", filter: `url(#ember-glow-${made})` }));
  const nose = el("path", { d: "M392 290 C390 330 384 360 376 386 Q400 398 424 386 M408 300 C410 330 414 356 420 378", ...thin, "stroke-width": 5, stroke: "#6b4529" });
  const crack = el("g", {});
  const mouth = el("path", { ...line, stroke: "#4a1a12", "stroke-width": 6, fill: "none" });
  // a long white beard from the cheeks, and a moustache that droops over the mouth
  // a dark beard in wavy locks, from the ears down over the chest
  const beard = el("path", { d: "M222 340 C220 430 252 500 300 560 C318 600 330 640 352 680 C366 650 376 700 400 730 C424 700 434 650 448 680 C470 640 482 600 500 560 C548 500 580 430 578 340 C556 420 520 470 470 474 C440 476 420 458 400 458 C380 458 360 476 330 474 C280 470 244 420 222 340 Z", fill: HAIR, ...line, "stroke-width": 6 });
  const beardLines = el("path", { d: "M280 470 C300 520 320 560 340 620 M330 500 C344 560 360 610 372 660 M400 480 L400 700 M470 500 C456 560 440 610 428 660 M520 470 C500 520 480 560 460 620", fill: "none", stroke: "#6b4a33", "stroke-width": 4, "stroke-linecap": "round" });
  const tache = el("path", { d: "M400 414 C372 404 336 414 314 452 C344 442 370 436 400 434 C430 436 456 442 486 452 C464 414 428 404 400 414 Z", fill: HAIR, ...line, "stroke-width": 5 });
  const face = el("g", {}, shade, ...blush, ...sockets, ...eyes.flatMap((e) => [e.dot, e.arc]), glare, ...brows, beard, beardLines, mouth, tache, nose);
  const head = el("g", {}, halo, sides, skull, crack, shine, face, vein);
  // ---- arms and what the hands hold ----
  const left = makeArm(-1); const right = makeArm(1);
  const knuckle = (x, y, turn) => el("ellipse", { cx: x, cy: y, rx: 17, ry: 30, fill: SKIN, ...line, "stroke-width": 6, transform: `rotate(${turn} ${x} ${y})` });
  const folded = el("g", { opacity: 0 },
    el("path", { d: "M-78 14 C-84 -30 -44 -50 0 -42 C44 -50 84 -30 78 14 C70 46 34 50 0 40 C-34 50 -70 46 -78 14 Z", fill: SKIN, ...line }),
    knuckle(-39, -22, 52), knuckle(39, -22, -52), knuckle(-19, -8, 58), knuckle(19, -8, -58), knuckle(-3, 8, 62));
  // a brush, its tip wet with red
  const pen = el("g", {}, el("path", { d: "M-6 14 L54 -72", stroke: "#b08a4a", "stroke-width": 10, "stroke-linecap": "round" }), el("path", { d: "M-6 14 l-10 20", stroke: "#2e1f14", "stroke-width": 7, "stroke-linecap": "round" }));
  const fan = el("g", { opacity: 0 },
    el("path", { d: "M-34 -13 L178 -22 Q190 0 178 22 L-34 13 Z", fill: "#9c1c1c", ...line, "stroke-width": 7 }),
    el("path", { d: "M-20 -4 L172 -9 M-20 5 L172 9", ...thin, stroke: "#d9a65a", "stroke-width": 4 }),
    el("path", { d: "M-34 -13 L2 -15 L2 15 L-34 13 Z", fill: "#3b2416", ...line, "stroke-width": 6 }));
  const burst = el("path", { d: "M-34 -30 L-66 -56 M-44 6 L-86 6 M-30 40 L-60 68 M0 -44 L-4 -82", fill: "none", stroke: "#ff5a3a", "stroke-width": 9, "stroke-linecap": "round", opacity: 0 });
  // The open book on the desk, between the elbows: where the pen writes.
  const rows = [736, 752, 768].flatMap((y, i) => [`M${262 - i * 7} ${y} Q${322 - i * 3} ${y - 9} 382 ${y + 2}`, `M418 ${y + 2} Q${478 + i * 3} ${y - 9} ${538 + i * 7} ${y}`]).join(" ");
  const book = el("g", { class: "desk-book" },
    el("path", { d: "M244 718 Q322 696 400 722 Q478 696 556 718 L592 800 Q496 780 400 806 Q304 780 208 800 Z", fill: "#6e2a1e", ...line }),
    el("path", { d: "M256 712 Q330 692 400 718 L400 790 Q316 766 228 784 Z", fill: "#eadfc4", ...line, "stroke-width": 6 }),
    el("path", { d: "M544 712 Q470 692 400 718 L400 790 Q484 766 572 784 Z", fill: "#eadfc4", ...line, "stroke-width": 6 }),
    el("path", { d: rows, fill: "none", stroke: "#a3392a", "stroke-width": 4, "stroke-linecap": "round" }));
  const torso = el("g", {}, body, head);
  const cut = el("rect", { x: -600, y: -600, width: 2000, height: 1500 });
  const behind = el("g", { "clip-path": `url(#${desk})` }, torso);
  const arms = el("g", {}, fan, left.group, right.group, folded, pen, burst);
  const glow = el("filter", { id: `ember-glow-${made}`, x: "-150%", y: "-150%", width: "400%", height: "400%" }, el("feGaussianBlur", { stdDeviation: 3, result: "b" }), el("feMerge", {}, el("feMergeNode", { in: "b" }), el("feMergeNode", { in: "SourceGraphic" })));
  const root = el("svg", { viewBox: "0 0 800 900", class: "master", "aria-hidden": "true" }, el("defs", {}, glow, el("radialGradient", { id: "halo-gold", cx: "45%", cy: "40%", r: "65%" }, el("stop", { offset: 0, "stop-color": "#f0d68a" }), el("stop", { offset: 0.6, "stop-color": "#cfa548" }), el("stop", { offset: 1, "stop-color": "#9c7429" }))), el("clipPath", { id: desk }, cut), behind, book, arms);

  const now = { ...REST };
  let goal = { ...REST };
  let name = "idle";
  let since = 0;
  let talking = false;
  let blinkAt = 2;
  let hot = false;
  let switchedAt = -9;
  const goalOf = (pose) => ({ ...REST, ...(hot && pose === "hello" ? POSES.menace : POSES[pose]) });
  const ease = (x) => { const c = Math.max(0, Math.min(1, x)); return c * c * (3 - 2 * c); };
  function draw(t) {
    const wave = Math.sin;
    const k = still ? 1 : 0.13;
    for (const key of Object.keys(REST)) now[key] += (goal[key] - now[key]) * k;
    const v = { ...now };
    const age = t - since;
    // what moves on its own inside a pose
    const breath = wave(t * 2.1) * 4;
    v.dy += breath;
    if (goal.clasp) { v.ly += breath * 0.8; v.ry += breath * 0.8; }
    if (name === "hello") { v.rx += wave(t * 11) * 30; v.ry += Math.abs(wave(t * 11)) * 10; }
    if (name === "write") { v.rx += wave(t * 15) * 16 + wave(t * 2.3) * 22; v.ry += wave(t * 23) * 6; }
    if (name === "sky") { v.rx += wave(t * 9) * 7; v.ry += Math.abs(wave(t * 9)) * 14; }
    if (name === "think") { v.ly += wave(t * 3.2) * 4; v.tilt += wave(t * 1.4) * 2; v.rx += Math.max(0, wave(t * 8)) * 6; }
    if (name === "listen") v.nod += Math.max(0, wave(t * 5)) * 0.35 * Math.max(0, 1 - age / 2.4);
    if (name === "focus") { v.rx += wave(t * 1.8) * 34; v.dx += wave(t * 1.8) * 10; v.brow += wave(t * 3.6) * 3; }
    if (name === "left") { v.dx += wave(t * 4) * 10; v.lx += wave(t * 4) * 18; }
    if (name === "right") { v.dx += wave(t * 4) * 10; v.rx += wave(t * 4) * 18; }
    if (name === "clench") { v.dx += wave(t * 40) * 2.5; }
    if (name === "cheer" || name === "smile") v.dy -= Math.abs(wave(t * 6)) * 10;
    // push the glasses: they slip down while the hand comes, then go back up
    if (name === "push") { v.gy = age < 0.55 ? 28 : 28 * Math.max(0, 1 - (age - 0.55) * 5); v.ry += v.gy; }
    const talk = talking ? Math.abs(wave(t * 13)) * (0.6 + 0.4 * wave(t * 5.3)) : 0;
    if (talking) { v.dy += wave(t * 7) * 2.5; v.lift -= talk * 3; }
    // the change of mood takes a little over a second: the hand takes the glasses (or brings them back)
    const u = still ? 1 : Math.max(0, Math.min(1, (t - switchedAt) / 1.15));
    const fierce = hot ? ease((u - 0.45) / 0.3) : 1 - ease((u - 0.15) / 0.3);
    const off = hot ? ease((u - 0.3) / 0.4) : 1 - ease((u - 0.35) / 0.35);
    if (u < 1) {
      const w = ease(u / 0.22) * (1 - ease((u - 0.8) / 0.2));
      const mix = (a, b) => a + (b - a) * w;
      v.clasp *= 1 - w;
      v.rx = mix(v.rx, 590 + 130 * off); v.ry = mix(v.ry, 392 + 250 * off); v.rex = mix(v.rex, 690); v.rey = mix(v.rey, 640);
    }
    // glare: brows down and in, a hard mouth, narrow eyes
    v.wink *= 1 - fierce; v.brow += 17 * fierce; v.lift += 15 * fierce; v.open *= 1 - 0.28 * fierce;
    if (v.happy < 0.5) v.smile += (Math.min(v.smile, -13) - v.smile) * fierce;
    // the fan: raised slowly, brought down hard on the other palm
    const armed = name === "hello" && hot && u >= 1;
    let angle = -118; let hit = 0;
    if (armed) {
      const p = t % 1.5;
      const high = p < 1.0 ? ease(p / 0.75) : p < 1.12 ? 1 - ease((p - 1.0) / 0.1) : 0;
      v.rx = 462 + 214 * high; v.ry = 604 - 132 * high;
      angle = 177 + 113 * Math.min(1, high * 2.4); // as it rises it turns up and away from the face
      hit = p >= 1.1 && p < 1.34 ? 1 - (p - 1.1) / 0.24 : 0;
      v.dy += hit * 7; v.lift += hit * 4;
    }
    let blink = 1;
    if (t > blinkAt) { blink = 0.1; if (t > blinkAt + 0.13) blinkAt = t + 2.2 + Math.random() * 2.5; }

    const scale = `translate(400 884) scale(${v.lean}) translate(-400 -884)`;
    torso.setAttribute("transform", scale);
    arms.setAttribute("transform", scale);
    head.setAttribute("transform", `translate(${v.dx} ${v.dy}) rotate(${v.tilt} 400 480)`);
    face.setAttribute("transform", `translate(${v.turn * 54} ${v.nod * 40})`);
    sides.setAttribute("transform", `translate(${-v.turn * 24} 0)`);
    shine.setAttribute("transform", `translate(${v.turn * 26} ${v.nod * 12})`);
    eyes.forEach((e, i) => {
      const closed = Math.max(v.happy, i === 1 ? v.wink : 0);
      e.dot.setAttribute("rx", 9 - 3 * fierce);
      e.dot.setAttribute("cx", e.x + v.ex); e.dot.setAttribute("cy", 322 + v.ey);
      e.dot.setAttribute("ry", 11 * Math.max(0.12, Math.min(v.open, blink)));
      e.dot.setAttribute("opacity", 1 - closed);
      e.arc.setAttribute("opacity", closed);
    });
    brows.forEach((b, i) => {
      const side = i ? 1 : -1;
      // a positive `brow` pulls the inner ends down: the serious look
      b.setAttribute("transform", `translate(0 ${v.lift}) rotate(${-side * v.brow} ${400 + side * 76} 240)`);
    });
    glasses.setAttribute("transform", `translate(${170 * off} ${v.gy + 270 * off}) rotate(${34 * off} 400 322)`);
    glasses.setAttribute("opacity", 1 - ease((off - 0.7) / 0.3));
    glare.setAttribute("opacity", fierce);
    brows.forEach((b) => b.setAttribute("stroke-width", 18 + 7 * fierce));
    blush.forEach((b) => b.setAttribute("opacity", 0.16 + 0.2 * fierce));
    
    vein.setAttribute("opacity", fierce);
    vein.setAttribute("transform", `translate(400 214) scale(${0.3 + 0.7 * fierce}, ${fierce * (blink < 1 ? 0.15 : 1) * (1 + 0.06 * wave(t * 3))})`);
    const flash = name === "focus" ? 0.55 + 0.45 * wave(t * 5) : name === "push" && age > 0.6 && age < 1.3 ? 1 : 0.35;
    glints.forEach((g) => g.setAttribute("opacity", flash));
    // the mouth under the moustache: small, it opens as he speaks
    const gape = v.gape * 0.7 + talk * 20; const w = 22 + v.wide * 0.9; const y = 462; const up = Math.max(0, v.smile) * 0.6 + 4;
    mouth.setAttribute("d", gape > 2 ? `M${400 - w} ${y - up} Q400 ${y + v.smile * 0.9} ${400 + w} ${y - up} Q400 ${y + v.smile * 0.9 + gape * 1.8} ${400 - w} ${y - up} Z` : `M${400 - w - 10} ${y - up - 12} Q${400 - w} ${y - up} ${400 - w + 20} ${y - up + 4} Q400 ${y + v.smile * 1.6} ${400 + w - 20} ${y - up + 4} Q${400 + w} ${y - up} ${400 + w + 10} ${y - up - 12}`);
    mouth.setAttribute("fill", gape > 2 ? "#1a0404" : "none");
    const together = v.clasp > 0.8;
    left.set(v.lex, v.ley, v.lx, v.ly, together);
    const hold = right.set(v.rex, v.rey, v.rx, v.ry, together);
    folded.setAttribute("transform", `translate(${(v.lx + v.rx) / 2} ${(v.ly + v.ry) / 2 - 22}) scale(1.16)`);
    folded.setAttribute("opacity", together ? 1 : 0);
    pen.setAttribute("transform", `translate(${hold.x} ${hold.y})`); pen.setAttribute("opacity", Math.max(0, v.pen * 2 - 1));
    fan.setAttribute("transform", `translate(${hold.x} ${hold.y}) rotate(${angle})`);
    fan.setAttribute("opacity", armed ? 1 : 0);
    burst.setAttribute("opacity", hit);
    burst.setAttribute("transform", `translate(292 604) scale(${1.25 - 0.35 * hit})`);
  }
  let shown = false;
  const frame = (ms) => {
    if (root.isConnected) shown = true; else if (shown) return; // replaced by another screen
    draw(ms / 1000);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
  return {
    el: root,
    desk(y) { cut.setAttribute("height", y + 600); },
    mood(on, instant = false) { if (on === hot) return; hot = on; goal = goalOf(name); const t = performance.now() / 1000; switchedAt = instant ? -9 : t; since = t; },
    pose(next) { if (!POSES[next]) return; name = next; goal = goalOf(next); since = performance.now() / 1000; root.dataset.pose = next; },
    talk(on) { talking = on; },
  };
}
