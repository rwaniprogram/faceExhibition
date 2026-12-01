// The whole exhibit, one scene after another:
//   start (the eyes watch, "당신의 미래를 보여드립니다") -> questions (birth date, hour, name)
//   -> capture (the eyes watch, the face is read aloud as it is measured) -> measuring (the mesh and
//   the numbers) -> readings (choose a question, the mouth answers) -> last words and the card.
// Each scene is one async function. A scene that is left (Esc, the idle timer, the next scene)
// stops at its next `await` because its ticket is no longer the current one.
// Keys: Esc = start over, Space / Enter = skip the line being said, digits = choose.
// For checking: ?stage=<ms> shortens how long each capture step waits (normally 22 s).
import { SERVER, IDLE } from "./config.js";
import { loadVoice, unlockVoice, say as speak, stop as hush } from "./voice.js";
import { createMouth } from "./mouth.js";
import { createEyes } from "./eyes.js";
import { startCamera, watch, measureFrame, still, EDGES, cameraReady } from "./camera.js";
import { playScan } from "./scan.js";
import { line, liveLine, readingLines, standouts, cardWords, cardLine, TOPICS } from "./reading.js";
import { sajuOf, HOURS, hanja } from "./saju.js";

const $ = (s) => document.querySelector(s);
const el = (tag, cls = "", ...kids) => { const n = document.createElement(tag); if (cls) n.className = cls; n.append(...kids); return n; };
const params = new URLSearchParams(location.search);
const server = /^https:\/\/[a-z0-9.-]+$/i.test(params.get("server") ?? "") ? params.get("server") : SERVER;

const ui = { words: $(".words"), answer: $(".answer"), video: $(".camera video"), live: $(".camera canvas"), scan: $(".scan"), card: $(".card"), cue: $(".cue") };
const eyes = createEyes($(".eyes"));
createMouth($(".mouth"));

// ---------- scenes and their tickets ----------
let ticket = 0;
let visitor = null;
const fresh = () => ({ birth: null, saju: null, name: "", gender: null, values: null, face: null, heard: [], couple: null });
function enter(scene) {
  ticket += 1; const mine = ticket;
  document.body.dataset.scene = scene;
  hush(); ui.answer.replaceChildren(); showWords("");
  const alive = () => mine === ticket;
  const wait = (ms) => new Promise((r) => setTimeout(() => r(alive()), ms));
  return { alive, wait };
}
class Left extends Error {}
/** Says a line with its subtitle; throws Left when the scene is over meanwhile. */
async function say(ctx, { id, text }, { keep = false } = {}) {
  if (!ctx.alive()) throw new Left();
  const spans = showWords(text);
  await speak(id, text, { onWords: (n) => spans.forEach((s, i) => s.classList.toggle("is-said", i < n)) });
  spans.forEach((s) => s.classList.add("is-said"));
  if (!ctx.alive()) throw new Left();
  if (!keep) { await ctx.wait(500); if (ctx.alive()) ui.words.classList.remove("is-on"); }
  if (!(await ctx.wait(250))) throw new Left();
}
const sayId = (ctx, id, opts) => say(ctx, line(id), opts);
function showWords(text) {
  const spans = text ? text.split(/\s+/).map((w) => el("span", "", w)) : [];
  ui.words.replaceChildren(...spans.flatMap((s, i) => (i ? [" ", s] : [s])));
  ui.words.classList.toggle("is-on", Boolean(text));
  return spans;
}
async function pause(ctx, ms) { if (!(await ctx.wait(ms))) throw new Left(); }
function guard(scene) { return (...args) => scene(...args).catch((e) => { if (!(e instanceof Left)) { console.error(e); attract(); } }); }

// ---------- answers: choices and fields ----------
/** Shows choices as plain lines; resolves with the chosen value. Digits choose too. */
function choose(ctx, options, cls = "") {
  return new Promise((resolve, reject) => {
    const list = el("ol", `choices ${cls}`);
    options.forEach(([label, value], i) => {
      const b = el("button", "", el("i", "", String(i + 1)), label);
      b.onclick = () => done(value);
      list.append(el("li", "", b));
    });
    const done = (v) => { if (!ctx.alive()) return; keys = null; clearTimeout(idle); ui.answer.replaceChildren(); resolve(v); };
    keys = (k) => { const n = Number(k) - 1; if (options[n]) done(options[n][1]); };
    const idle = setTimeout(() => { if (ctx.alive()) attract(); reject(new Left()); }, IDLE.ask);
    ui.answer.replaceChildren(list);
  });
}
/** The birth date: year, month and day as three fields that move on by themselves. */
function askDate(ctx) {
  return new Promise((resolve, reject) => {
    const field = (ph, len, label) => { const i = el("input"); i.inputMode = "numeric"; i.placeholder = ph; i.maxLength = len; i.setAttribute("aria-label", label); return i; };
    const y = field("1999", 4, "태어난 해"); const m = field("03", 2, "태어난 달"); const d = field("14", 2, "태어난 날");
    const note = el("p", "note", "");
    const go = el("button", "go", "적기");
    const form = el("form", "date", el("label", "", y, el("span", "", "년")), el("label", "", m, el("span", "", "월")), el("label", "", d, el("span", "", "일")), go);
    const fields = [y, m, d];
    fields.forEach((f, i) => f.addEventListener("input", () => {
      f.value = f.value.replace(/\D/g, "");
      if (f.value.length >= f.maxLength && fields[i + 1]) fields[i + 1].focus();
      note.textContent = "";
    }));
    const idle = setTimeout(() => { if (ctx.alive()) attract(); reject(new Left()); }, IDLE.ask);
    form.onsubmit = (e) => {
      e.preventDefault();
      const birth = { year: Number(y.value), month: Number(m.value), day: Number(d.value) };
      if (!sajuOf(birth)) { note.textContent = "날짜를 다시 확인해 주세요"; return; }
      clearTimeout(idle); ui.answer.replaceChildren(); resolve(birth);
    };
    ui.answer.replaceChildren(form, note);
    y.focus();
  });
}
function askName(ctx) {
  return new Promise((resolve, reject) => {
    const input = el("input"); input.maxLength = 10; input.placeholder = "이름"; input.autocomplete = "off"; input.setAttribute("aria-label", "이름");
    const form = el("form", "name", input, el("button", "go", "적기"));
    const idle = setTimeout(() => { if (ctx.alive()) attract(); reject(new Left()); }, IDLE.ask);
    form.onsubmit = (e) => {
      e.preventDefault();
      const name = input.value.replace(/[^\p{L}\p{N} ]/gu, "").trim().slice(0, 10);
      if (!name) return;
      clearTimeout(idle); ui.answer.replaceChildren(); resolve(name);
    };
    ui.answer.replaceChildren(form);
    input.focus();
  });
}

// ---------- the start ----------
let nearSaid = 0;
const attract = guard(async () => {
  const ctx = enter("attract");
  visitor = fresh();
  ui.card.replaceChildren();
  // once someone stands in front of it, it calls them now and then (after the first press, which
  // the browser needs before it plays any sound)
  const stopWatch = watch((seen) => { if (seen.face) eyes.follow(seen.centre.x, seen.centre.y); });
  while (ctx.alive()) {
    await ctx.wait(1000);
    if (!ctx.alive()) break;
    if (cameraReady() && performance.now() - nearSaid > 25000 && faceInView) {
      nearSaid = performance.now();
      const l = line(`near${1 + Math.floor(Math.random() * 3)}`);
      await speak(l.id, l.text).catch(() => {});
    }
  }
  stopWatch();
});
let faceInView = false;
watch((seen) => { faceInView = Boolean(seen.face && seen.box.w > 0.12); });

// ---------- the questions ----------
const ask = guard(async () => {
  const ctx = enter("ask");
  visitor = fresh();
  await pause(ctx, 900);
  await sayId(ctx, "hello");
  await sayId(ctx, "birth", { keep: true });
  visitor.birth = await askDate(ctx);
  await sayId(ctx, "hour", { keep: true });
  const hour = await choose(ctx, [...HOURS.map((h, i) => [`${h.label} · ${h.from}~${HOURS[(i + 1) % 12].from}`, h.mid]), ["모름", null]], "hours");
  visitor.saju = sajuOf(hour === null ? visitor.birth : { ...visitor.birth, hour, minute: 0 });
  showPillars(visitor.saju);
  await sayId(ctx, "written");
  if (server) {
    await sayId(ctx, "gender", { keep: true });
    visitor.gender = await choose(ctx, [["남자", "male"], ["여자", "female"]]);
  }
  await sayId(ctx, "name", { keep: true });
  visitor.name = await askName(ctx);
  if (server && visitor.saju.age >= 19) {
    await sayId(ctx, "partner", { keep: true });
    const yes = await choose(ctx, [["그려 주세요 · 얼굴 사진이 AI(OpenAI)로 전송돼요", true], ["괜찮아요", false]], "partner");
    visitor.couple = yes ? { wanted: true } : null;
  }
  await sayId(ctx, "face");
  capture();
});
function pillarText(saju) {
  const p = saju.pillars;
  return [[p.year, "年"], [p.month, "月"], [p.day, "日"], [p.hour, "時"]].filter(([x]) => x).map(([x, w]) => `${hanja(x)}${w}`).join("  ");
}
function showPillars(saju) { $(".pillars").textContent = saju ? pillarText(saju) : ""; }

// ---------- the capture ----------
// ARTIFICIAL: what counts as looking straight, a turn, a usable size; how long each part may take
const STRAIGHT = { yaw: 9, pitch: 14, roll: 12 };
const TURN = 15; const STAGE_MS = Number(params.get("stage")) || 22000; const TROUBLE_EVERY = 6000;
const capture = guard(async () => {
  const ctx = enter("capture");
  try { await startCamera(ui.video); } catch (error) {
    console.error(error); await sayId(ctx, "noCamera"); await pause(ctx, 3000); return attract();
  }
  const frames = []; // measured values of the straight frames
  let best = null; let latest = null; let lastStill = 0;
  const live = ui.live.getContext("2d");
  const stopWatch = watch((seen) => {
    latest = seen;
    drawLive(live, seen);
    if (!seen.face) return;
    eyes.follow(seen.centre.x, seen.centre.y);
    const { yaw, pitch, roll } = seen.pose;
    const sized = seen.box.w > 0.2 && seen.box.w < 0.62;
    if (Math.abs(yaw) < STRAIGHT.yaw && Math.abs(pitch) < STRAIGHT.pitch && Math.abs(roll) < STRAIGHT.roll && sized && seen.smile < 0.5 && seen.jaw < 0.25 && seen.blink < 0.5) {
      frames.push(measureFrame(seen));
      const now = performance.now();
      if ((!best || Math.abs(yaw) + Math.abs(pitch) < best.score - 1) && now - lastStill > 250) {
        best = { score: Math.abs(yaw) + Math.abs(pitch), marks: seen.marks, width: seen.width, height: seen.height, photo: still() }; lastStill = now;
      }
    }
  });
  const values = () => median(frames.slice(-90));
  const spoken = new Set();
  const comment = async (keys) => {
    for (const key of keys) {
      if (spoken.has(key)) continue;
      const l = liveLine(key, values());
      if (!l) continue;
      spoken.add(key);
      await say(ctx, l);
      return true;
    }
    return false;
  };
  // waits for `ok()` (checked on every frame), saying what is wrong now and then
  const until = async (ok, cue) => {
    ui.cue.textContent = cue; ui.cue.classList.toggle("is-on", Boolean(cue));
    const began = performance.now(); let told = performance.now();
    while (!ok()) {
      await pause(ctx, 100);
      if (performance.now() - began > STAGE_MS) return false;
      if (performance.now() - told > TROUBLE_EVERY) { told = performance.now(); const t = trouble(latest); if (t) await sayId(ctx, t); }
    }
    return true;
  };
  try {
    await sayId(ctx, "front");
    if (!(await until(() => frames.length >= 25, "정면"))) { if (frames.length < 8) { await sayId(ctx, "none"); return attract(); } }
    await sayId(ctx, "still");
    // the most striking features first, while the face is still held straight
    const order = () => standouts(values()).map((f) => f.key);
    await comment(order().filter((k) => k !== "noseDepth"));
    await comment(order().filter((k) => k !== "noseDepth"));
    await sayId(ctx, "left");
    let side = 0;
    await until(() => { const y = latest?.face ? latest.pose.yaw : 0; if (Math.abs(y) > TURN) side = Math.sign(y); return side !== 0; }, side >= 0 ? "← 천천히" : "천천히 →");
    await comment(["noseDepth"]);
    await sayId(ctx, "right");
    await until(() => latest?.face && Math.sign(latest.pose.yaw) === -side && Math.abs(latest.pose.yaw) > TURN, side > 0 ? "천천히 →" : "← 천천히");
    await comment(["jawCheek", "faceRatio", ...order()]);
    await sayId(ctx, "back");
    const had = frames.length;
    await until(() => frames.length >= had + 20, "정면");
    await comment(order());
  } finally {
    ui.cue.classList.remove("is-on");
    stopWatch();
  }
  visitor.values = values();
  visitor.face = { ...best, values: visitor.values, frames: frames.length };
  if (visitor.couple?.wanted) orderCouple(visitor);
  scan();
});
function trouble(seen) {
  if (!seen) return "none";
  if (!seen.face) return seen.light < 50 ? "dark" : "none";
  if (seen.box.w < 0.2) return "far";
  if (seen.box.w > 0.62) return "near";
  if (Math.abs(seen.centre.x - 0.5) > 0.17 || Math.abs(seen.centre.y - 0.5) > 0.2) return "center";
  if (Math.abs(seen.pose.roll) > STRAIGHT.roll || Math.abs(seen.pose.pitch) > STRAIGHT.pitch) return "tilt";
  return null;
}
/** The middle value of every measure over the frames: one bad frame cannot move it. */
function median(list) {
  const out = {};
  if (!list.length) return out;
  for (const key of Object.keys(list[0])) {
    const v = list.map((x) => x[key]).filter(Number.isFinite).sort((a, b) => a - b);
    if (v.length) out[key] = v[Math.floor(v.length / 2)];
  }
  return out;
}
/** The points over the camera picture, faint, with a few live numbers beside the features. */
const LIVE_KEYS = [["eyeTilt", "eyeLeftOuter", "°"], ["noseWidth", "noseLeft", "%"], ["mouthFace", "mouthLeft", "%"], ["jawCheek", "jawLeft", "%"]];
let liveValues = null; let liveAt = 0;
function drawLive(g, seen) {
  const c = g.canvas; const W = (c.width = c.clientWidth * devicePixelRatio); const H = (c.height = c.clientHeight * devicePixelRatio);
  g.clearRect(0, 0, W, H);
  if (!seen.face) return;
  // the video is shown mirrored and cropped to cover the box: the same mapping here
  const vw = seen.width; const vh = seen.height; const s = Math.max(W / vw, H / vh);
  const ox = (W - vw * s) / 2; const oy = (H - vh * s) / 2;
  const at = (m) => ({ x: W - (ox + m.x * vw * s), y: oy + m.y * vh * s });
  g.fillStyle = "rgba(232,220,203,0.55)";
  for (const m of seen.marks) { const p = at(m); g.fillRect(p.x - 0.8, p.y - 0.8, 1.6, 1.6); }
  const now = performance.now();
  if (now - liveAt > 200) { try { liveValues = measureFrame(seen); } catch { liveValues = null; } liveAt = now; }
  if (!liveValues) return;
  g.font = `${Math.round(H / 48)}px "Plex Mono", monospace`; g.textBaseline = "middle";
  for (const [key, point, unit] of LIVE_KEYS) {
    const idx = { eyeLeftOuter: 33, noseLeft: 98, mouthLeft: 61, jawLeft: 172 }[point];
    const p = at(seen.marks[idx]); const v = liveValues[key];
    if (!Number.isFinite(v)) continue;
    const x = p.x + W * 0.07;
    g.strokeStyle = "rgba(201,54,43,0.7)"; g.lineWidth = 1;
    g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(x - 4, p.y); g.stroke();
    g.fillStyle = "rgba(232,220,203,0.85)"; g.fillText(`${v.toFixed(1)}${unit}`, x, p.y);
  }
}

// ---------- the measuring ----------
const scan = guard(async () => {
  const ctx = enter("scan");
  const shown = playScan(ui.scan, visitor.face, EDGES);
  try {
    await pause(ctx, 1200);
    await sayId(ctx, "measured", { keep: true });
    await pause(ctx, Math.max(0, shown.length - 1200 - 4500) + 2500);
  } finally { shown.stop(); }
  read();
});

// ---------- the readings ----------
const read = guard(async () => {
  const ctx = enter("read");
  for (;;) {
    const left = TOPICS.filter((t) => !visitor.heard.includes(t.id));
    if (!left.length) break;
    await sayId(ctx, visitor.heard.length ? `more${1 + (visitor.heard.length % 3)}` : "ask", { keep: true });
    const id = await choose(ctx, [...left.map((t) => [t.label, t.id]), ["이제 됐어요", "enough"]], "topics");
    if (id === "enough") break;
    visitor.heard.push(id);
    $(".topic").textContent = TOPICS.find((t) => t.id === id).label;
    for (const l of readingLines(id, visitor.values, visitor.saju)) await say(ctx, l);
    $(".topic").textContent = "";
    if (id === "bond" && visitor.couple?.image) await showCouple(ctx);
  }
  end();
});

// ---------- the end ----------
const end = guard(async () => {
  const ctx = enter("end");
  if (visitor.couple?.image && !visitor.couple.shown) await showCouple(ctx);
  await sayId(ctx, "end1");
  await sayId(ctx, "end2");
  showCard();
  await sayId(ctx, "end3", { keep: true });
  document.body.dataset.scene = "card";
  await pause(ctx, IDLE.card);
  attract();
});
function showCard() {
  const v = visitor.values;
  const mesh = el("canvas", "mesh"); mesh.width = 360; mesh.height = 440;
  drawMesh(mesh, visitor.face);
  const date = new Date();
  ui.card.replaceChildren(
    el("div", "card-face", mesh),
    el("div", "card-text",
      el("p", "card-kicker", "오늘의 상 · 相"),
      el("h2", "", visitor.name),
      el("p", "card-pillars", visitor.saju ? pillarText(visitor.saju) : ""),
      el("p", "card-line", cardLine(v)),
      el("ul", "card-words", ...cardWords(v).map((w) => el("li", "", w))),
      el("p", "card-foot", `${date.getFullYear()}. ${date.getMonth() + 1}. ${date.getDate()} · 얼굴 사진은 저장되지 않았습니다 · 휴대폰으로 찍어 가세요`)));
}
function drawMesh(canvas, face) {
  const g = canvas.getContext("2d"); const W = canvas.width; const H = canvas.height;
  if (!face?.marks) return;
  const xs = face.marks.map((m) => 1 - m.x); const ys = face.marks.map((m) => m.y);
  const minX = Math.min(...xs); const minY = Math.min(...ys);
  const s = Math.min(W / ((Math.max(...xs) - minX) * face.width), H / ((Math.max(...ys) - minY) * face.height)) * 0.9;
  const at = (i) => ({ x: W / 2 + ((xs[i] - (minX + Math.max(...xs)) / 2) * face.width) * s, y: H / 2 + ((ys[i] - (minY + Math.max(...ys)) / 2) * face.height) * s });
  g.strokeStyle = "rgba(40,30,26,0.35)"; g.lineWidth = 0.6;
  if (EDGES) { g.beginPath(); for (const { start, end: e } of EDGES) { const a = at(start); const b = at(e); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); } g.stroke(); }
}

// ---------- the couple picture (only with a server, config.js) ----------
function orderCouple(v) {
  const photo = cropFace(v.face);
  if (!photo) return;
  const partner = v.gender === "female" ? "male" : "female";
  const age = Math.min(50, Math.max(20, Math.floor(v.saju.age / 10) * 10));
  v.couple = { wanted: true, image: null };
  fetch(`${server}/api/couple`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ photos: [photo], spec: { partner, age, pole: null, face: null } }) })
    .then((r) => (r.ok ? r.json() : null)).then((d) => { if (d?.image && visitor === v) v.couple.image = d.image; }).catch(() => {});
}
function cropFace(face) {
  if (!face?.photo || !face.marks) return null;
  const xs = face.marks.map((m) => (1 - m.x) * face.width); const ys = face.marks.map((m) => m.y * face.height);
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2; const cy = (Math.min(...ys) + Math.max(...ys)) / 2;
  const h = (Math.max(...ys) - Math.min(...ys)) * 1.7; const w = h * 0.8;
  const c = el("canvas"); c.width = 800; c.height = 1000;
  c.getContext("2d").drawImage(face.photo, cx - w / 2, cy - h / 2, w, h, 0, 0, 800, 1000);
  return c.toDataURL("image/jpeg", 0.85);
}
async function showCouple(ctx) {
  visitor.couple.shown = true;
  const img = el("img", ""); img.src = visitor.couple.image; img.alt = "AI가 그린 가상의 인연";
  ui.card.replaceChildren(el("figure", "couple", img, el("figcaption", "", "AI가 그린 가상의 얼굴입니다")));
  document.body.dataset.scene = "couple";
  await sayId(ctx, "partnerShow");
  await pause(ctx, 6000);
  ui.card.replaceChildren();
  document.body.dataset.scene = "read";
}

// ---------- the room ----------
let keys = null;
addEventListener("keydown", (e) => {
  if (e.key === "Escape") { attract(); return; }
  if (e.target.closest?.("input")) return;
  if (/^[0-9]$/.test(e.key) && keys) { keys(e.key === "0" ? "10" : e.key); return; }
  if (e.key === " " || e.key === "Enter") hush();
});
addEventListener("pointerdown", () => {
  unlockVoice();
  if (document.body.dataset.scene === "attract") ask();
  else if (document.body.dataset.scene === "card") attract();
});

await loadVoice();
// the camera starts with the page, so that the eyes can follow whoever comes near
startCamera(ui.video).catch((e) => console.warn("camera", e));
attract();
