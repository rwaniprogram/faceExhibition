// The measuring screen: the still of the visitor's face, then the 478 measured points over it,
// the mesh rising off the photograph and turning in 3D, and the measured values coming up one by
// one beside it, each tied to the place on the face it was measured from.
// ARTIFICIAL: the timing, the look and the layout.
import { LANDMARK } from "./measure/features.js";
import { CALIBRATION, zScore } from "./measure/calibration.js";

const T = { dots: 1600, lift: 2600, labels: 3000, gap: 380 };
const ease = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));

/** What is shown beside the mesh: label, the text of the value, which point it points at. */
function rows(values, frames) {
  const f = (v, d = 1) => (Number.isFinite(v) ? v.toFixed(d) : "--");
  const sig = (key) => { const z = zScore(key, values[key]); return Number.isFinite(z) ? `${z >= 0 ? "+" : "−"}${Math.abs(z).toFixed(1)}σ` : ""; };
  return [
    { side: 0, label: "삼정 비율", value: `${f(values.upperThird)} : ${f(values.middleThird)} : ${f(values.lowerThird)}`, unit: "%", at: "glabella", z: sig("middleThird") },
    { side: 0, label: "미간 / 눈 길이", value: f(values.eyeGap, 2), unit: "×", at: "eyeRightInner", z: sig("eyeGap") },
    { side: 0, label: "눈꼬리 기울기", value: `${values.eyeTilt >= 0 ? "+" : ""}${f(values.eyeTilt)}`, unit: "°", at: "eyeRightOuter", z: sig("eyeTilt") },
    { side: 0, label: "얼굴 폭", value: Number.isFinite(values.faceWidthMm) ? f(values.faceWidthMm) : f(values.faceRatio), unit: Number.isFinite(values.faceWidthMm) ? "mm" : "%", at: "faceRight", z: sig("faceRatio") },
    { side: 0, label: "턱 / 광대", value: f(values.jawCheek), unit: "%", at: "jawRight", z: sig("jawCheek") },
    { side: 1, label: "콧방울 / 얼굴", value: f(values.noseWidth), unit: "%", at: "noseLeft", z: sig("noseWidth") },
    { side: 1, label: "코 높이 / 얼굴 폭", value: f(values.noseDepth), unit: "%", at: "noseTip", z: "" },
    { side: 1, label: "입 폭 / 얼굴", value: f(values.mouthFace), unit: "%", at: "mouthLeft", z: sig("mouthFace") },
    { side: 1, label: "입꼬리 높이", value: `${values.mouthLift >= 0 ? "+" : ""}${f(values.mouthLift)}`, unit: "%", at: "mouthRight", z: sig("mouthLift") },
    { side: 1, label: "좌우 균형", value: f(values.symmetry), unit: "/100", at: "chin", z: sig("symmetry") },
  ].concat([{ foot: `FACE MESH 478 PT · ${frames} FRAMES · IRIS SCALE ${Number.isFinite(values.faceWidthMm) ? "ON" : "OFF"}` }]);
}

/** Plays the measuring on `canvas`. `face`: { photo (mirrored canvas), marks, width, height,
 *  values, frames }. Returns { stop }. */
export function playScan(canvas, face, edges) {
  const g = canvas.getContext("2d");
  const list = rows(face.values, face.frames);
  const foot = list.pop().foot;
  const W = (canvas.width = canvas.clientWidth * devicePixelRatio);
  const H = (canvas.height = canvas.clientHeight * devicePixelRatio);
  const u = H / 1000; // one unit of the layout
  // the face points in the photo's pixels, mirrored as the photo is (so MediaPipe's "Left" points are on the right)
  const pts = face.marks.map((m) => ({ x: (1 - m.x) * face.width, y: m.y * face.height, z: m.z * face.width }));
  const cx = pts.reduce((s, p) => s + p.x, 0) / pts.length; const cy = pts.reduce((s, p) => s + p.y, 0) / pts.length;
  const cz = pts.reduce((s, p) => s + p.z, 0) / pts.length;
  const top = Math.min(...pts.map((p) => p.y)); const bottom = Math.max(...pts.map((p) => p.y));
  // the photo is drawn so that the face fills 70% of the height, in the middle
  const scale = (H * 0.7) / (bottom - top);
  const ox = W / 2 - cx * scale; const oy = H / 2 - cy * scale;
  const project = (p, yaw, lift) => {
    const x = p.x - cx; const z = p.z - cz;
    const rx = x * Math.cos(yaw) + z * Math.sin(yaw); const rz = -x * Math.sin(yaw) + z * Math.cos(yaw);
    const persp = 1 / (1 + (rz * scale) / (H * 4) * lift);
    return { x: W / 2 + rx * scale * persp, y: H / 2 + (p.y - cy) * scale * persp, z: rz };
  };
  const begin = performance.now(); let raf = 0;
  const style = getComputedStyle(canvas);
  const ink = style.getPropertyValue("--scan-ink").trim() || "#e8dccb";
  const mark = style.getPropertyValue("--scan-mark").trim() || "#c9362b";
  function frame(now) {
    const t = now - begin;
    g.clearRect(0, 0, W, H);
    const lift = ease((t - T.dots) / (T.lift - T.dots));
    const yaw = lift * Math.sin((t - T.dots) / 2600) * 0.55;
    // the photograph, darkening as the mesh rises from it
    g.globalAlpha = 0.85 * (1 - lift * 0.88);
    g.filter = "grayscale(0.7) contrast(1.1) brightness(0.7)";
    g.drawImage(face.photo, ox, oy, face.photo.width * scale, face.photo.height * scale);
    g.filter = "none"; g.globalAlpha = 1;
    // the scanning line and the points it leaves behind
    const sweep = top + (bottom - top) * ease(t / T.dots);
    const P = pts.map((p) => project(p, yaw, lift));
    if (t < T.dots + 300) {
      const y = oy + sweep * scale;
      const grad = g.createLinearGradient(0, y - 40 * u, 0, y);
      grad.addColorStop(0, "rgba(201,54,43,0)"); grad.addColorStop(1, "rgba(201,54,43,0.35)");
      g.fillStyle = grad; g.fillRect(0, y - 40 * u, W, 40 * u);
      g.fillStyle = mark; g.fillRect(0, y, W, Math.max(1, u));
    }
    // the mesh
    if (lift > 0 && edges) {
      g.strokeStyle = ink; g.lineWidth = Math.max(0.5, 0.6 * u); g.globalAlpha = 0.16 + 0.22 * lift;
      g.beginPath();
      for (const { start, end } of edges) { const a = P[start]; const b = P[end]; g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); }
      g.stroke(); g.globalAlpha = 1;
    }
    g.fillStyle = ink;
    pts.forEach((p, i) => {
      if (p.y > sweep) return;
      const q = P[i]; const r = (1.1 + (q.z < 0 ? 0.6 : 0)) * u;
      g.globalAlpha = 0.55 + 0.45 * (1 - lift * 0.4);
      g.fillRect(q.x - r / 2, q.y - r / 2, r, r);
    });
    g.globalAlpha = 1;
    // the values, one after another, each with a line to its point
    g.textBaseline = "middle";
    const shown = list.filter((_, i) => t > T.labels + i * T.gap);
    const perSide = [0, 0];
    for (const [i, row] of list.entries()) {
      const k = ease((t - T.labels - i * T.gap) / 500);
      if (k <= 0) continue;
      const n = perSide[row.side]++;
      const lx = row.side ? W * 0.74 : W * 0.26; const ly = H * 0.2 + n * 120 * u;
      const anchor = P[LANDMARK[row.at]];
      g.strokeStyle = mark; g.globalAlpha = 0.75 * k; g.lineWidth = Math.max(1, u);
      g.beginPath(); g.moveTo(anchor.x, anchor.y);
      const elbow = row.side ? lx - 26 * u : lx + 26 * u;
      g.lineTo(anchor.x + (elbow - anchor.x) * k, anchor.y + (ly - anchor.y) * k); if (k >= 1) g.lineTo(lx, ly);
      g.stroke();
      g.fillStyle = mark; g.beginPath(); g.arc(anchor.x, anchor.y, 3.2 * u, 0, Math.PI * 2); g.fill();
      g.globalAlpha = k; g.textAlign = row.side ? "left" : "right";
      const x = row.side ? lx + 8 * u : lx - 8 * u;
      g.fillStyle = "rgba(232,220,203,0.55)"; g.font = `${19 * u}px "Gowun Batang", serif`;
      g.fillText(row.label, x, ly - 24 * u);
      g.fillStyle = ink; g.font = `${34 * u}px "Plex Mono", monospace`;
      g.fillText(`${roll(row.value, k)} ${row.unit}`.trim(), x, ly + 12 * u);
      if (row.z) { g.fillStyle = "rgba(201,54,43,0.9)"; g.font = `${17 * u}px "Plex Mono", monospace`; g.fillText(row.z, x, ly + 44 * u); }
    }
    g.globalAlpha = Math.min(1, shown.length / list.length) * 0.6;
    g.fillStyle = ink; g.textAlign = "center"; g.font = `${15 * u}px "Plex Mono", monospace`;
    g.fillText(foot, W / 2, H * 0.95);
    g.globalAlpha = 1;
    raf = requestAnimationFrame(frame);
  }
  raf = requestAnimationFrame(frame);
  return { stop: () => cancelAnimationFrame(raf), length: T.labels + list.length * T.gap + 600 };
}
// the digits run up to their value as it appears
function roll(text, k) {
  if (k >= 1) return text;
  return text.replace(/\d/g, (d) => String((Number(d) + Math.floor((1 - k) * 37)) % 10));
}
export { CALIBRATION };
