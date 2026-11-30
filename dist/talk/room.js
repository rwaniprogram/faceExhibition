// What stands around the thing that reads faces, in a dark fortune-teller's room: paper charms hanging
// from the ceiling, faded five-colour cloth, a scroll, and on the red table candles, an incense bowl and
// old coins. The flames, the light, the smoke and the charms move with CSS (occult.css: .flame .halo .smoke .charm).
// ARTIFICIAL: every shape, colour, place and size here.
// Coordinates are the stage's own: 1920 x 1080, ten to a rem. The table's top edge is at y 933.
const INK = "#0b0607", PAPER = "#d9c595", PAPER_D = "#b9a26f", RED = "#a3170f", WAX = "#e7dcc6", WAX_D = "#b9aa8f", BRASS = "#8a6a34";
const S = `stroke="${INK}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"`;
const at = (x, y, body, k = 1) => `<g transform="translate(${x} ${y}) scale(${k})">${body}</g>`;
const text = (x, y, size, fill, word) => `<text x="${x}" y="${y}" text-anchor="middle" font-family="'Song Myung', serif" font-size="${size}" fill="${fill}">${word}</text>`;

/** A paper charm on a string, hanging from y = 0; its strokes are made up, not real writing. */
const charm = (x, long, word, tilt = 0) => `<g class="charm" transform="rotate(${tilt} ${x} 0)">`
  + `<path d="M${x} 0 V${long - 230}" stroke="#3a2a22" stroke-width="3"/>`
  + `<rect x="${x - 46}" y="${long - 230}" width="92" height="230" rx="3" fill="${PAPER}" opacity=".82"/>`
  + `<rect x="${x - 38}" y="${long - 220}" width="76" height="210" fill="none" stroke="${RED}" stroke-width="3" opacity=".7"/>`
  + text(x, long - 150, 62, RED, word)
  + `<path d="M${x - 24} ${long - 104} h48 M${x - 18} ${long - 88} l36 14 l-36 14 l36 14 M${x} ${long - 104} v84" stroke="${RED}" stroke-width="4" fill="none" opacity=".75"/></g>`;
/** Torn cloth strips in the five colours, faded almost to black. */
const cloth = (x) => ["#1d3a52", "#5a1414", "#6b5a24", "#4c4640", "#141010"].map((c, i) =>
  `<path class="charm" d="M${x + i * 38} -10 h34 v${300 + (i % 2) * 70} l-9 22 l-8 -14 l-9 20 l-8 -18 z" fill="${c}" opacity=".55"/>`).join("");
/** A hanging scroll with two characters. */
const scroll = (word) => `<path d="M30 22 80 -30 130 22" fill="none" stroke="#3a2a22" stroke-width="4"/>`
  + `<rect x="12" y="20" width="136" height="420" rx="6" fill="#2a1612" ${S}/><rect x="30" y="58" width="100" height="344" rx="3" fill="#4a3324" opacity=".9"/>`
  + [...word].map((c, i, all) => text(80, 256 - (all.length - 1) * 48 + i * 96, 76, "#b8433a", c)).join("")
  + `<rect x="0" y="4" width="160" height="26" rx="13" fill="#1a0d0a"/><rect x="0" y="432" width="160" height="28" rx="14" fill="#1a0d0a"/>`;
/** A candle standing on y = 0, with its flame and its light. */
const candle = (tall, w = 34) => `<circle class="halo" cx="${w / 2}" cy="${-tall - 30}" r="150" fill="url(#candle-light)"/>`
  + `<path d="M0 0 V${-tall} q${w / 2} -8 ${w} 0 V0 z" fill="${WAX}" ${S}/><path d="M${w * 0.62} ${-tall} v40 q6 10 0 18" stroke="${WAX_D}" stroke-width="6" fill="none"/>`
  + `<path d="M${w / 2} ${-tall} v-12" stroke="${INK}" stroke-width="4"/>`
  + `<path class="flame" d="M${w / 2} ${-tall - 66} C${w / 2 + 18} ${-tall - 40} ${w / 2 + 16} ${-tall - 14} ${w / 2} ${-tall - 10} C${w / 2 - 16} ${-tall - 14} ${w / 2 - 18} ${-tall - 40} ${w / 2} ${-tall - 66} Z" fill="url(#flame)"/>`;
/** The incense bowl on y = 0 with three sticks and their smoke. */
const incense = () => [-14, 0, 16].map((dx, i) => `<path d="M${70 + dx} -54 L${70 + dx * 1.6} ${-170 - i * 14}" stroke="#5a2a1a" stroke-width="4"/><circle cx="${70 + dx * 1.6}" cy="${-170 - i * 14}" r="4" fill="#ff7a3a"/>`).join("")
  + [0, 1, 2].map((i) => `<circle class="smoke" cx="${66 + i * 6}" cy="${-190 - i * 10}" r="26" fill="#d8cfc6" opacity=".25" filter="url(#haze)"/>`).join("")
  + `<path d="M0 -60 h140 q-6 60 -70 60 q-64 0 -70 -60 z" fill="${BRASS}" ${S}/><path d="M-6 -66 h152 v10 h-152 z" fill="#6b5226" ${S}/>`;
const coins = () => [0, 52, 26].map((x, i) => `<g transform="translate(${x} ${-8 - i * 6})"><ellipse rx="26" ry="10" fill="${BRASS}" ${S}/><rect x="-6" y="-3" width="12" height="6" fill="${INK}"/></g>`).join("");

const TABLE = 933;
export const ROOM = `<svg viewBox="0 0 1920 1080" width="100%" height="100%" overflow="visible">`
  + `<defs><radialGradient id="candle-light"><stop offset="0" stop-color="#ffb35c" stop-opacity=".5"/><stop offset=".45" stop-color="#ff7a3a" stop-opacity=".14"/><stop offset="1" stop-color="#ff7a3a" stop-opacity="0"/></radialGradient>`
  + `<radialGradient id="flame" cx="50%" cy="72%" r="60%"><stop offset="0" stop-color="#fff6d8"/><stop offset=".4" stop-color="#ffc46a"/><stop offset="1" stop-color="#ff5a1f" stop-opacity=".2"/></radialGradient>`
  + `<filter id="haze" x="-200%" y="-200%" width="500%" height="500%"><feGaussianBlur stdDeviation="14"/></filter></defs>`
  + cloth(180) + charm(70, 380, "勅", -2) + charm(860, 330, "鬼", 2) + charm(960, 440, "符", -1)
  + at(760, 300, scroll("觀相"), 1.05)
  + at(60, TABLE, candle(150)) + at(130, TABLE, candle(96, 30)) + at(880, TABLE, candle(124))
  + at(706, TABLE, coins()) + at(770, TABLE, incense(), 0.9) + `</svg>`;
