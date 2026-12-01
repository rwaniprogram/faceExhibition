// The camera and the face model (MediaPipe Face Landmarker, served from vendor/mediapipe). One loop
// reads every frame and hands out what it sees; the measuring uses the team's ratio code
// (measure/features.js, pose.js), unchanged.
// Nothing leaves this browser: the frames are read and forgotten, only numbers are kept for the
// visitor on screen, until the start screen comes back.
import { getPoints, computeFrontFeatures } from "./measure/features.js";
import { estimatePose, frontalizePoints } from "./measure/pose.js";

const VENDOR = new URL("./vendor/mediapipe/", import.meta.url).href;
let landmarker = null; let video = null; let stream = null; let running = false;
const listeners = new Set();
/** The lines between the mesh points (MediaPipe's face tessellation), once the model is loaded. */
export let EDGES = null;

export async function startCamera(el) {
  video = el;
  if (!stream) {
    stream = await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: "user" }, audio: false });
    video.srcObject = stream; video.muted = true; video.playsInline = true;
    await video.play();
  }
  if (!landmarker) {
    const { FilesetResolver, FaceLandmarker } = await import(`${VENDOR}vision_bundle.mjs`);
    EDGES = FaceLandmarker.FACE_LANDMARKS_TESSELATION;
    const files = await FilesetResolver.forVisionTasks(`${VENDOR}wasm`);
    const make = (delegate) => FaceLandmarker.createFromOptions(files, {
      baseOptions: { modelAssetPath: `${VENDOR}face_landmarker.task`, delegate },
      runningMode: "VIDEO", numFaces: 1, outputFaceBlendshapes: true,
    });
    landmarker = await make("GPU").catch(() => make("CPU"));
  }
  if (!running) { running = true; requestAnimationFrame(loop); }
}
let lastTime = -1;
function loop() {
  if (!running) return;
  if (video.readyState >= 2 && video.currentTime !== lastTime) {
    lastTime = video.currentTime;
    const result = landmarker.detectForVideo(video, performance.now());
    const seen = read(result);
    for (const f of listeners) f(seen);
  }
  requestAnimationFrame(loop);
}
/** Calls `f(seen)` for every frame; returns the way to stop. `seen` is null without a face. */
export function watch(f) { listeners.add(f); return () => listeners.delete(f); }

const BLEND = (result, name) => result.faceBlendshapes?.[0]?.categories.find((c) => c.categoryName === name)?.score ?? 0;
function read(result) {
  const marks = result.faceLandmarks?.[0];
  const w = video.videoWidth; const h = video.videoHeight;
  if (!marks) return { face: false, light: brightness() };
  const p = getPoints(marks, w, h);
  const pose = estimatePose(p);
  const xs = marks.map((m) => m.x); const ys = marks.map((m) => m.y);
  const box = { x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) };
  return {
    face: true, marks, points: p, pose, box, width: w, height: h,
    centre: { x: box.x + box.w / 2, y: box.y + box.h / 2 },
    smile: (BLEND(result, "mouthSmileLeft") + BLEND(result, "mouthSmileRight")) / 2,
    blink: (BLEND(result, "eyeBlinkLeft") + BLEND(result, "eyeBlinkRight")) / 2,
    jaw: BLEND(result, "jawOpen"),
  };
}
/** The face as the ratio code wants it: turned to straight-on first. */
export function measureFrame(seen) {
  const front = frontalizePoints(seen.points, seen.pose);
  return computeFrontFeatures(front);
}
// mean brightness of a small copy of the frame, to tell "too dark" from "nobody there"
const probe = document.createElement("canvas"); probe.width = 32; probe.height = 18;
function brightness() {
  const c = probe.getContext("2d", { willReadFrequently: true });
  c.drawImage(video, 0, 0, 32, 18);
  const d = c.getImageData(0, 0, 32, 18).data; let sum = 0;
  for (let i = 0; i < d.length; i += 4) sum += d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11;
  return sum / (d.length / 4);
}
/** A still of the current frame (mirrored, as the visitor sees it), for the measuring screen. */
export function still() {
  const c = document.createElement("canvas"); c.width = video.videoWidth; c.height = video.videoHeight;
  const g = c.getContext("2d"); g.translate(c.width, 0); g.scale(-1, 1); g.drawImage(video, 0, 0);
  return c;
}
export function cameraReady() { return Boolean(landmarker && stream); }
