// From the measured face and the birth date to the lines that are said. Which feature stands out
// is how many typical steps it is from the typical face (measure/calibration.js zScore).
import { zScore, CALIBRATION } from "./measure/calibration.js";
import { FEATURES, LIVE_EXTRA, TOPICS, SAY, EVEN, SAJU, allLines } from "./script.js";

const LINES = allLines();
export const line = (id) => ({ id, text: LINES[id] });
// ARTIFICIAL: from how many typical steps on a feature is worth saying
const SAY_FROM = 0.45;
// noseDepth has no centre from visitors yet: a guess near the sample face of app-v3.js (to be measured)
const EXTRA = { noseDepth: { center: 62, scale: 6 } };
const z = (key, value) => (CALIBRATION[key] ? zScore(key, value) : EXTRA[key] ? (value - EXTRA[key].center) / EXTRA[key].scale : NaN);

/** Every feature with its value and how far it stands out, the most striking first. */
export function standouts(values) {
  return [...FEATURES.map((f) => f.key), ...Object.keys(LIVE_EXTRA)]
    .map((key) => ({ key, value: values[key], z: z(key, values[key]) }))
    .filter((f) => Number.isFinite(f.z))
    .sort((a, b) => Math.abs(b.z) - Math.abs(a.z));
}
/** What is said live about one measure, or null when it is ordinary. */
export function liveLine(key, values) {
  const v = z(key, values[key]);
  if (!Number.isFinite(v) || Math.abs(v) < SAY_FROM) return null;
  return line(`live_${key}_${v > 0 ? "hi" : "lo"}`);
}
/** The lines for one question: the two most striking features this question reads, then the 사주. */
export function readingLines(topic, values, saju) {
  const picked = standouts(values).filter((f) => FEATURES.some((x) => x.key === f.key) && Math.abs(f.z) >= SAY_FROM).slice(0, 2);
  const out = picked.length ? picked.map((f) => line(`${topic}_${f.key}_${f.z > 0 ? "hi" : "lo"}`)) : [line(`${topic}_even`)];
  if (saju) {
    const i = { self: saju.dayStem, money: saju.dayStem, love: saju.dayStem, time: saju.yearRelation, bond: saju.pillars.year.branch }[topic];
    out.push(line(`saju_${topic}_${i}`));
  }
  return out;
}
/** Three words for the card, from the most striking features. */
export function cardWords(values) {
  return standouts(values).filter((f) => FEATURES.some((x) => x.key === f.key)).slice(0, 3)
    .map((f) => `${FEATURES.find((x) => x.key === f.key).name} ${f.z > 0 ? "▲" : "▼"}`);
}
/** The one sentence on the card: the 성격 line of the most striking feature. */
export function cardLine(values) {
  return readingLines("self", values, null)[0].text;
}
export { TOPICS, SAY, EVEN, CALIBRATION };
