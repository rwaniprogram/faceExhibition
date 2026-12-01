// Plays the spoken lines (voice/<id>.mp3, made by tools/voice/make.py) and tells the mouth how loud
// the voice is now and which vowel is being said, and the subtitles which words have been said.
// A line without a sound file is still "said": its words are shown over the time it would take.
const BASE = new URL("./voice/", import.meta.url).href;
let index = {};
let audio = null; let analyser = null; let gain = null;
const buffers = new Map();
let current = null; // { started, words, syllables, stop }

export async function loadVoice() {
  try { index = await (await fetch(`${BASE}index.json`)).json(); } catch { index = {}; }
}
/** Browsers start sound only after a press: the first press on the page calls this. */
export function unlockVoice() {
  if (!audio) {
    audio = new AudioContext();
    analyser = audio.createAnalyser(); analyser.fftSize = 1024; analyser.smoothingTimeConstant = 0.2;
    gain = audio.createGain(); gain.gain.value = 1;
    gain.connect(analyser); analyser.connect(audio.destination);
    // everything is fetched and decoded once, in the background
    for (const id of Object.keys(index)) buffer(id).catch(() => {});
  }
  if (audio.state === "suspended") audio.resume();
}
async function buffer(id) {
  if (!index[id]) return null;
  if (!buffers.has(id)) buffers.set(id, fetch(`${BASE}${id}.mp3`).then((r) => r.arrayBuffer()).then((b) => audio.decodeAudioData(b)));
  return buffers.get(id);
}

// ---- the shape of the mouth for each Hangul syllable ----
// The vowel (중성) gives how far the jaw drops and whether the lips spread (+) or round (-).
// ARTIFICIAL: the numbers, by eye.
const VOWELS = [
  [1.0, 0.1], [0.75, 0.5], [0.85, 0.2], [0.7, 0.5], [0.75, -0.2], [0.6, 0.55], [0.7, -0.1], [0.55, 0.5],
  [0.55, -0.9], [0.9, -0.5], [0.7, 0.0], [0.6, 0.1], [0.5, -0.85], [0.45, -1.0], [0.65, -0.6], [0.5, -0.2],
  [0.4, 0.2], [0.45, -0.95], [0.3, 0.7], [0.35, 0.6], [0.35, 0.9],
];
const CLOSED = new Set([6, 7, 8, 17]); // ㅁ ㅂ ㅃ ㅍ: the lips meet first
function syllablesOf(words) {
  const out = [];
  for (const [start, end, text] of words) {
    const letters = [...text].filter((c) => c >= "가" && c <= "힣");
    if (!letters.length) continue;
    const step = (end - start) / letters.length;
    letters.forEach((c, i) => {
      const code = c.charCodeAt(0) - 0xac00;
      const [open, wide] = VOWELS[Math.floor((code % 588) / 28)];
      out.push({ at: start + i * step, end: start + (i + 1) * step, open, wide, closed: CLOSED.has(Math.floor(code / 588)) });
    });
  }
  return out;
}
/** A guess at the word timing for a line that has no sound (reading speed of the voice). */
function guessWords(text) {
  let t = 120; const words = [];
  for (const w of text.split(/\s+/)) {
    const n = [...w].filter((c) => c >= "가" && c <= "힣").length;
    words.push([t, t + n * 190, w]); t += n * 190 + (/[.,?!]$/.test(w) ? 500 : 60);
  }
  return { words, ms: t + 300 };
}

/** Says one line. Resolves when it has been said (or stopped). `onWords(n)`: n words are out. */
export function say(id, text, { onWords } = {}) {
  stop();
  const info = index[id];
  const { words, ms } = info && info.text === text ? info : guessWords(text);
  const me = { started: performance.now(), words, syllables: syllablesOf(words), source: null, done: null, ended: false };
  current = me;
  me.done = new Promise(async (resolve) => {
    me.resolve = resolve;
    let buf = null;
    try { if (info && audio && info.text === text) buf = await buffer(id); } catch { buf = null; }
    if (current !== me) return resolve(false);
    me.started = performance.now();
    if (buf) {
      const source = audio.createBufferSource(); source.buffer = buf; source.connect(gain);
      source.onended = () => { if (current === me) finish(me, true); };
      me.source = source; source.start();
      me.audioStart = audio.currentTime;
    } else {
      me.timer = setTimeout(() => finish(me, true), ms);
    }
    const tick = () => {
      if (current !== me || me.ended) return;
      const t = elapsed(me);
      onWords?.(words.filter((w) => w[0] <= t).length);
      requestAnimationFrame(tick);
    };
    tick();
  });
  return me.done;
}
function elapsed(me) { return me.source ? (audio.currentTime - me.audioStart) * 1000 : performance.now() - me.started; }
function finish(me, ok) {
  if (me.ended) return;
  me.ended = true;
  clearTimeout(me.timer);
  try { me.source?.stop(); } catch { /* already stopped */ }
  if (current === me) current = null;
  me.resolve?.(ok);
}
export function stop() { if (current) finish(current, false); }
export const speaking = () => Boolean(current);

/** What the mouth should do now: { open 0..1, wide -1..1 }. Loudness from the sound itself, the
 *  shape from the syllable being said. Without sound the syllables alone move it. */
const samples = new Float32Array(1024);
let loud = 0;
export function mouthNow() {
  const me = current;
  if (!me) { loud *= 0.85; return { open: 0, wide: 0, talking: false }; }
  const t = elapsed(me);
  const s = me.syllables.find((x) => t >= x.at && t < x.end);
  let level = 0.8;
  if (me.source && analyser) {
    analyser.getFloatTimeDomainData(samples);
    let sum = 0; for (const v of samples) sum += v * v;
    const rms = Math.sqrt(sum / samples.length);
    level = Math.min(1, Math.max(0, (rms - 0.01) * 7));
  }
  loud += (level - loud) * 0.5;
  if (!s) return { open: loud * 0.25, wide: 0, talking: true };
  const k = (t - s.at) / (s.end - s.at); // 0..1 through the syllable
  const closing = s.closed && k < 0.25 ? k / 0.25 : 1; // the lips part after ㅁ ㅂ ㅍ
  const shaped = s.open * Math.sin(Math.PI * Math.min(1, 0.15 + k * 0.85)) ** 0.6;
  return { open: Math.min(1, shaped * (0.35 + 0.85 * loud) * closing), wide: s.wide, talking: true };
}
