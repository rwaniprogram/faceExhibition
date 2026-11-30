// 함박 관상 클리닉 · 화면과 흐름
//
//   start(시작 화면) → hello(접수: 이름·나이대) → shoot(정면 → 왼쪽 → 오른쪽 → 활짝 웃기)
//   → ponder(정밀 검사) → menu(궁금한 걸 골라서 → read 진찰, 여러 번) → "처방전 받기" → closing → card(관상 처방전)
//
// 카메라와 얼굴 인식은 처음 한 번 켜서 계속 돌리고(eye), 각 장면은 eye가 주는 최신 프레임을 받아 씁니다.
// 얼굴 사진과 측정값은 이 브라우저 안에서만 쓰고 어디로도 보내지 않습니다.
(function () {
  "use strict";
  const { content: C, engine: E, show: S, createHost } = window.DG;
  const params = new URLSearchParams(location.search);
  const MP_VER = "0.10.14";
  const LOCAL_MP = new URL("vendor/mediapipe/", location.href).href;
  const CDN_MP = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${MP_VER}/`;
  const RELAX = params.get("relax") === "1"; // 자동 테스트용: 정지 사진 영상도 통과
  const T = { type: 30, after: 700, perChar: 45, menuIdle: 90000, cardIdle: 60000 };
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

  // ---------- 화면 만들기 ----------
  const stage = document.getElementById("stage");
  const h = (tag, cls, ...kids) => { const n = document.createElement(tag); if (cls) n.className = cls; for (const k of kids) if (k != null) n.append(k); return n; };
  const host = createHost();

  const studio = h("div", "room", h("div", "light"), h("div", "wains"), h("div", "rail"));

  const orderNum = h("b", "", "72");
  const ecgCanvas = h("canvas", ""); ecgCanvas.width = 440; ecgCanvas.height = 96;
  const topbar = h("header", "topbar",
    h("div", "sign", h("i", "cross"), h("b", "", S.CLINIC), h("small", "", `원장 ${S.HOST.replace(" 원장", "")}`)),
    h("div", "vitals", h("span", "lamp", "진료 중"), h("div", "ecg", ecgCanvas, orderNum, h("small", "", "bpm"))));

  const video = h("video", ""); video.muted = true; video.playsInline = true; video.autoplay = true;
  const live = h("canvas", "live-mesh");
  const photo = h("canvas", "photo"); photo.width = 1000; photo.height = 1000;
  const cue = h("div", "cue"); const label = h("div", "label", "얼굴 촬영"); const bar = h("div", "bar"); const flash = h("div", "flash");
  const shots = h("div", "shots", ...["정면", "왼쪽", "오른쪽", "웃기"].map((n) => h("span", "", n)));
  const hud = h("div", "hud");
  const msg = h("div", "msg", "카메라 준비 중…");
  const tv = h("section", "tv", video, live, photo, h("div", "oval"), h("div", "scan"), label, h("div", "onair", "REC"), cue, shots, bar, flash, hud, msg);

  const sticker = h("div", "sticker", h("div", "ic"), h("div", "tx"));
  const hostZone = h("div", "host-zone", host.el);
  const desk = h("div", "desk", h("div", "plate", h("small", "", "원장"), h("b", "", S.HOST.replace(" 원장", ""))));
  const said = h("p", "");
  const bubble = h("div", "bubble", h("span", "who", S.HOST), said, h("span", "next", "▼"));
  const choices = h("div", "choices");
  const card = h("div", "card");
  const pow = h("div", "pow");
  const toast = h("div", "toast");
  const debug = h("pre", "debug-panel");
  const confetti = h("canvas", "confetti"); confetti.width = 1920; confetti.height = 1080;
  const tickerRun = h("div", "run", ...[...S.SCRIPT.ticker, ...S.SCRIPT.ticker].map((t) => h("span", "", t)));
  const ticker = h("div", "ticker", h("b", "", "진료 안내"), tickerRun);

  const startBtn = h("button", "choice go", S.SCRIPT.start);
  const board = h("div", "board", h("h2", "", S.SCRIPT.deptTitle),
    h("ul", "", ...S.SCRIPT.depts.map(([ic, name], i) => { const li = h("li", "", h("i", "", ic), name); li.style.setProperty("--i", i); return li; })),
    h("p", "", S.SCRIPT.hours));
  const start = h("div", "start", h("span", "kicker", "오늘의 환자 모집"), h("h1", "", h("span", "", S.SCRIPT.title[0]), h("strong", "", S.SCRIPT.title[1])), startBtn, h("p", "promise", S.SCRIPT.notice), board);

  stage.append(studio, topbar, tv, card, sticker, hostZone, desk, bubble, choices, start, pow, ticker, confetti, toast, debug);
  bubble.addEventListener("click", () => skip());

  // ---------- 상태 ----------
  const fresh = () => ({ no: 0, name: "", age: null, values: null, spread: null, shot: null, reading: null, heard: [], used: [] });
  let visitor = fresh();
  let run = 0; let scene = ""; let skip = () => {}; let keys = () => {}; let speech = 0;
  let voiceOn = params.get("voice") === "1";

  function enter(name) {
    run += 1; const mine = run;
    scene = name; stage.dataset.scene = name;
    skip = () => {}; keys = () => {}; eye.listen(null);
    choices.replaceChildren(); choices.className = "choices";
    bubble.classList.remove("waiting");
    host.talk(false);
    const alive = () => mine === run;
    const wait = (ms) => new Promise((r) => setTimeout(() => r(alive()), ms));
    return { alive, wait };
  }
  const strip = (s) => s.replace(/[⟦⟧]/g, "");
  function marked(node, text) {
    node.replaceChildren();
    String(text).split(/⟦|⟧/).forEach((chunk, i) => { if (chunk) node.append(i % 2 ? h("em", "", chunk) : chunk); });
    return node;
  }
  const fill = (text) => S.fill(text, { no: visitor.no, name: visitor.name || "고객" });
  function speakAloud(text) {
    if (!voiceOn || !("speechSynthesis" in window)) return;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(strip(text).replace(/%/g, "퍼센트").replace(/℃/g, "도").replace(/~/g, "에서 "));
    u.lang = "ko-KR"; u.rate = 1.15; u.pitch = 1.2;
    const v = speechSynthesis.getVoices().find((x) => /ko/i.test(x.lang));
    if (v) u.voice = v;
    speechSynthesis.speak(u);
  }
  /** 원장님 한마디. hold: 다 쓴 뒤 머무는 시간(ms), null이면 다음 말까지 그대로 둠. */
  async function say(ctx, line, { hold, pose } = {}) {
    line = fill(line);
    const whole = strip(line);
    const mine = ++speech; let rush = false;
    skip = () => { rush = true; };
    if (pose) host.pose(pose);
    bubble.classList.remove("waiting"); bubble.classList.add("on");
    host.talk(true); speakAloud(line); sound.blip();
    for (let i = 1; i <= whole.length && !rush; i += 1) {
      said.textContent = whole.slice(0, i);
      if (!(await ctx.wait(T.type)) || mine !== speech) return false;
    }
    marked(said, line);
    host.talk(false);
    if (hold === null) { skip = () => {}; return true; }
    let next = false; skip = () => { next = true; };
    bubble.classList.add("waiting");
    const stay = hold ?? T.after + whole.length * T.perChar;
    for (let spent = 0; spent < stay && !next; spent += 80) if (!(await ctx.wait(80)) || mine !== speech) return false;
    return true;
  }
  async function sayAll(ctx, lines, poses = []) {
    for (const [i, l] of lines.entries()) if (!(await say(ctx, l, { pose: poses[i % (poses.length || 1)] }))) return false;
    return true;
  }
  function choose(ctx, options, { idle = 0, fallback, grid = false } = {}) {
    return new Promise((resolve) => {
      const picked = (i) => { if (!options[i] || options[i].disabled || !ctx.alive()) return; keys = () => {}; sound.ding(); choices.replaceChildren(); resolve(options[i].value); };
      choices.classList.toggle("grid", grid);
      choices.replaceChildren(...options.map((o, i) => {
        const b = h("button", `choice ${o.cls || ""}`);
        if (o.icon) b.append(h("span", "ic", o.icon));
        b.append(h("span", "", o.label));
        if (options.length > 1 && !o.disabled) b.append(h("kbd", "", String(i + 1)));
        b.style.setProperty("--i", i);
        b.addEventListener("click", () => picked(i));
        return b;
      }));
      keys = (k) => { if (/^[1-9]$/.test(k)) picked(Number(k) - 1); else if ((k === "Enter" || k === " ") && options.length === 1) picked(0); };
      if (idle) ctx.wait(idle).then((on) => { if (on && choices.childElementCount) picked(fallback ?? 0); });
    });
  }
  function showSticker(icon, text) {
    sticker.classList.remove("on"); void sticker.offsetWidth;
    sticker.querySelector(".ic").textContent = icon; sticker.querySelector(".tx").textContent = text;
    sticker.classList.add("on");
  }
  const hideSticker = () => sticker.classList.remove("on");
  function boom(text, x = 40, y = 30) {
    pow.textContent = text; pow.style.left = `${x}rem`; pow.style.top = `${y}rem`;
    pow.classList.remove("go"); void pow.offsetWidth; pow.classList.add("go");
  }
  function setCue(text) { cue.textContent = text || ""; cue.classList.remove("pop"); void cue.offsetWidth; if (text) cue.classList.add("pop"); }
  function showToast(text) { toast.textContent = text; toast.classList.add("on"); setTimeout(() => toast.classList.remove("on"), 2200); }
  function nextNo() {
    let n = 1;
    try { n = Number(localStorage.getItem("face-shop-no") || 0) + 1; localStorage.setItem("face-shop-no", String(n)); } catch { n = Math.floor(Math.random() * 90) + 10; }
    return n;
  }
  const pad = (n) => String(n).padStart(4, "0");

  // ---------- 원장님 두근두근 (재미용 장식: 좋은 장면마다 원장님 심박이 오르고 천천히 내려옴) ----------
  // 목표 심박(target)만 올리고, 보이는 숫자와 심전도 속도는 매 프레임 부드럽게 따라갑니다.
  let target = 72; let bpm = 72;
  function heartUp(n) { target = Math.min(160, target + Math.max(1, Math.round(n / 25))); }
  setInterval(() => { if (target > 72) target -= 1; }, 900);
  (() => {
    const g = ecgCanvas.getContext("2d"); const W = ecgCanvas.width; const H = ecgCanvas.height;
    const ys = new Float32Array(W).fill(H * 0.6); let phase = 0; let last = performance.now(); let x = 0;
    const wave = (p) => { // 한 박자(0~1)의 심전도 모양: P파, QRS, T파
      const bump = (c, w, a) => a * Math.exp(-((p - c) ** 2) / (2 * w * w));
      return bump(0.12, 0.025, 0.12) - bump(0.24, 0.008, 0.12) + bump(0.27, 0.012, 1) - bump(0.30, 0.01, 0.3) + bump(0.5, 0.045, 0.22);
    };
    const frame = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      bpm += (target - bpm) * Math.min(1, dt * 1.5);
      orderNum.textContent = String(Math.round(bpm));
      const steps = Math.max(1, Math.round(dt * 160));
      for (let i = 0; i < steps; i += 1) { phase = (phase + (bpm / 60) * (dt / steps)) % 1; x = (x + 1) % W; ys[x] = H * 0.62 - wave(phase) * H * 0.5; }
      g.clearRect(0, 0, W, H); g.lineWidth = 4; g.lineCap = "round"; g.lineJoin = "round";
      for (let k = 1; k < W; k += 1) {
        const i = (x + 1 + k) % W; const j = (x + k) % W; if (i === 0) continue;
        g.strokeStyle = `rgba(62,224,173,${(k / W) ** 1.6})`; g.beginPath(); g.moveTo(j, ys[j]); g.lineTo(i, ys[i]); g.stroke();
      }
      g.fillStyle = "#bfffe9"; g.beginPath(); g.arc(x, ys[x], 5, 0, 7); g.fill();
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  })();

  // ---------- 소리 (WebAudio로 직접 만든 짧은 효과음) ----------
  const sound = (() => {
    let ac = null;
    const ctx = () => { try { ac ||= new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === "suspended") ac.resume(); } catch { ac = null; } return ac; };
    const tone = (f, t0, dur, type = "sine", vol = 0.15) => {
      const a = ctx(); if (!a) return;
      const o = a.createOscillator(); const g = a.createGain();
      o.type = type; o.frequency.value = f; g.gain.setValueAtTime(vol, a.currentTime + t0); g.gain.exponentialRampToValueAtTime(0.001, a.currentTime + t0 + dur);
      o.connect(g).connect(a.destination); o.start(a.currentTime + t0); o.stop(a.currentTime + t0 + dur + 0.05);
    };
    let lastBlip = 0;
    return {
      unlock: ctx,
      blip() { const now = performance.now(); if (now - lastBlip < 120) return; lastBlip = now; tone(880 + Math.random() * 200, 0, 0.05, "square", 0.03); },
      ding() { tone(1320, 0, 0.25, "sine", 0.12); tone(1760, 0.08, 0.3, "sine", 0.1); },
      shutter() { tone(200, 0, 0.06, "square", 0.12); tone(120, 0.05, 0.08, "square", 0.1); },
      kaching() { [1046, 1318, 1568, 2093].forEach((f, i) => tone(f, i * 0.06, 0.25, "triangle", 0.12)); },
      drum() { for (let i = 0; i < 14; i++) tone(90 + (i % 2) * 20, i * 0.06, 0.05, "square", 0.08); },
      tada() { [523, 659, 784, 1046].forEach((f, i) => tone(f, i * 0.09, 0.5, "sawtooth", 0.06)); },
      boing() { const a = ctx(); if (!a) return; const o = a.createOscillator(); const g = a.createGain(); o.type = "sine"; o.frequency.setValueAtTime(220, a.currentTime); o.frequency.exponentialRampToValueAtTime(660, a.currentTime + 0.25); g.gain.setValueAtTime(0.15, a.currentTime); g.gain.exponentialRampToValueAtTime(0.001, a.currentTime + 0.35); o.connect(g).connect(a.destination); o.start(); o.stop(a.currentTime + 0.4); },
    };
  })();

  // ---------- 색종이 ----------
  function party(ms = 2600) {
    // 종이 조각처럼: 위로 터졌다가 중력과 공기 저항으로 천천히 흔들리며 내려오고, 끝에는 서서히 사라집니다.
    const g = confetti.getContext("2d"); const colors = ["#14a37f", "#3ee0ad", "#ffd54a", "#f2577c", "#5bc3f0", "#ffffff"];
    const bits = Array.from({ length: 130 }, () => { const a = -Math.PI / 2 + (Math.random() - 0.5) * 1.6; const sp = 9 + Math.random() * 9; return { x: 400 + Math.random() * 1120, y: 1000, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * 1.6, r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.2, sw: Math.random() * 6, w: 12 + Math.random() * 10, c: colors[Math.floor(Math.random() * colors.length)] }; });
    const t0 = performance.now(); let last = t0;
    const frame = (now) => {
      const t = now - t0; const k = Math.min(2, (now - last) / 16.7); last = now;
      g.clearRect(0, 0, 1920, 1080); g.globalAlpha = Math.max(0, Math.min(1, (ms + 900 - t) / 900));
      for (const b of bits) {
        b.vy += 0.32 * k; b.vx *= 0.985 ** k; b.vy *= 0.985 ** k; b.vy = Math.min(b.vy, 4.5);
        b.sw += 0.06 * k; b.x += (b.vx + Math.sin(b.sw) * 1.2) * k; b.y += b.vy * k; b.r += b.vr * k;
        g.save(); g.translate(b.x, b.y); g.rotate(b.r); g.scale(1, Math.cos(b.sw * 1.7)); g.fillStyle = b.c; g.fillRect(-b.w / 2, -b.w / 4, b.w, b.w / 2); g.restore();
      }
      if (t < ms + 900) requestAnimationFrame(frame); else g.clearRect(0, 0, 1920, 1080);
    };
    requestAnimationFrame(frame);
  }

  // ---------- 눈(카메라 + 얼굴 인식) ----------
  const eye = (() => {
    let landmarker = null; let vision = null; let listener = null; let lastT = -1;
    const g = live.getContext("2d");
    const state = { ready: false, error: null, latest: null, vision: () => vision, mesh: "soft" };
    async function load(base) {
      vision = await import(`${base}vision_bundle.mjs`);
      const files = await vision.FilesetResolver.forVisionTasks(`${base}wasm`);
      const model = base === LOCAL_MP ? `${base}face_landmarker.task` : "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task";
      const make = (delegate) => vision.FaceLandmarker.createFromOptions(files, { baseOptions: { modelAssetPath: model, delegate }, runningMode: "VIDEO", numFaces: 1, outputFaceBlendshapes: true });
      // 기본은 CPU(어느 PC에서나 같은 결과). 그래픽카드가 좋은 PC는 ?gpu=1
      if (params.get("gpu") !== "1") return make("CPU");
      try { return await make("GPU"); } catch (e) { console.warn("GPU를 못 써서 CPU로 돌립니다", e); return make("CPU"); }
    }
    state.start = async () => {
      const cam = navigator.mediaDevices.getUserMedia({ audio: false, video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: "user" } });
      const order = params.get("cdn") === "1" ? [CDN_MP, LOCAL_MP] : [LOCAL_MP, CDN_MP];
      let err = null;
      for (const base of order) { try { landmarker = await load(base); break; } catch (e) { err = e; console.warn("얼굴 인식 모델을 못 불러옴:", base, e); } }
      if (!landmarker) throw err || new Error("모델 없음");
      video.srcObject = await cam; await video.play();
      state.ready = true; tick();
    };
    state.listen = (fn) => { listener = fn; };
    function tick() {
      requestAnimationFrame(tick);
      if (!video.videoWidth || video.readyState < 2) return;
      const t = performance.now();
      if (t - lastT < 30) return; lastT = t;
      const W = video.videoWidth; const H = video.videoHeight;
      if (live.width !== W) { live.width = W; live.height = H; }
      let res; try { res = landmarker.detectForVideo(video, t); } catch (e) { console.warn(e); return; }
      const lm = res.faceLandmarks?.[0];
      g.clearRect(0, 0, W, H);
      if (!lm) { state.latest = null; listener?.(null); return; }
      const blend = Object.fromEntries((res.faceBlendshapes?.[0]?.categories ?? []).map((c) => [c.categoryName, c.score]));
      const raw = E.getPoints(lm, W, H);
      const frame = { lm, blend, raw, W, H, t, fill: (raw.chin.y - raw.meshTop.y) / H, x: raw.noseTip.x / W, y: raw.noseTip.y / H };
      state.latest = frame;
      if (!tv.classList.contains("frozen") && scene === "shoot") {
        const du = new vision.DrawingUtils(g);
        const good = state.mesh === "good";
        du.drawConnectors(lm, vision.FaceLandmarker.FACE_LANDMARKS_TESSELATION, { color: good ? "rgba(62,224,173,.45)" : "rgba(255,255,255,.18)", lineWidth: 1 });
        du.drawConnectors(lm, vision.FaceLandmarker.FACE_LANDMARKS_FACE_OVAL, { color: good ? "#3ee0ad" : "rgba(255,255,255,.6)", lineWidth: 3 });
      }
      host.look((0.5 - frame.x) * 2.2, (frame.y - 0.45) * 2);
      listener?.(frame);
    }
    return state;
  })();

  // ---------- 1. 시작 화면 ----------
  function startScreen() {
    const ctx = enter("start");
    visitor = fresh();
    tv.classList.remove("frozen", "shooting", "good", "scanning"); setCue(""); hideSticker(); bubble.classList.remove("on");
    host.pose("cheer");
    startBtn.onclick = () => { if (ctx.alive()) { sound.unlock(); sound.ding(); hello(); } };
    keys = (k) => { if (k === "Enter" || k === " ") startBtn.click(); };
  }

  // ---------- 2. 인사, 이름, 연식 ----------
  async function hello() {
    const ctx = enter("hello");
    visitor.no = nextNo();
    label.textContent = `환자번호 ${pad(visitor.no)}`;
    boom("어서 와요!", 30, 30); sound.drum();
    if (!(await say(ctx, S.SCRIPT.hello[0], { pose: "cheer", hold: 1400 }))) return;
    if (!(await say(ctx, S.SCRIPT.hello[1], { pose: "point" }))) return;
    if (!(await say(ctx, S.SCRIPT.notice, { pose: "wink", hold: 1600 }))) return;
    // 이름
    say(ctx, S.SCRIPT.askName, { hold: null, pose: "think" });
    const name = await askName(ctx);
    if (!ctx.alive()) return;
    visitor.name = name;
    if (!(await say(ctx, name ? S.SCRIPT.gotName(name) : S.SCRIPT.noName, { pose: "cheer", hold: 1300 }))) return;
    // 연식
    say(ctx, S.SCRIPT.askAge, { hold: null, pose: "think" });
    const age = await choose(ctx, S.SCRIPT.ages.map((a, i) => ({ label: a, value: (i + 1) * 10 })), { grid: true, idle: 30000, fallback: 2 });
    if (!ctx.alive()) return;
    visitor.age = age;
    sound.boing();
    if (!(await say(ctx, pick(S.SCRIPT.gotAge), { pose: "wink", hold: 1000 }))) return;
    if (!eye.ready || params.get("sample") === "1") return useSample(ctx);
    shoot();
  }
  function askName(ctx) {
    return new Promise((resolve) => {
      const input = h("input", ""); input.maxLength = 8; input.placeholder = S.SCRIPT.namePlaceholder; input.autocomplete = "off";
      const ok = h("button", "choice primary", S.SCRIPT.nameOk); const no = h("button", "choice", S.SCRIPT.nameSkip);
      const done = (v) => { if (!ctx.alive()) return resolve(""); keys = () => {}; sound.ding(); choices.replaceChildren(); resolve(v.trim().slice(0, 8)); };
      ok.addEventListener("click", () => done(input.value)); no.addEventListener("click", () => done(""));
      input.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.isComposing) { e.preventDefault(); done(input.value); } e.stopPropagation(); });
      choices.replaceChildren(h("div", "namebox", input, h("div", "row", ok, no)));
      setTimeout(() => input.focus(), 50);
      keys = (k) => { if (k === "Enter") done(input.value); };
      ctx.wait(45000).then((on) => { if (on && choices.contains(input)) done(input.value); });
    });
  }

  // ---------- 3. 상품 촬영 ----------
  function shoot() {
    const ctx = enter("shoot");
    tv.classList.add("shooting"); tv.classList.remove("frozen", "scanning");
    [...shots.children].forEach((s) => (s.className = ""));
    const light = document.createElement("canvas"); light.width = 48; light.height = 48;
    const lg = light.getContext("2d", { willReadFrequently: true });
    const frames = []; let best = null; let base = null; const smiles = [];
    const order = ["front", "left", "right", "smile"];
    let phase = -1; let phaseAt = 0; let started = performance.now(); let lastFace = performance.now();
    let troubleAt = 0; let shown = null; let lit = { ok: true, weight: 1 }; let n = 0; let turned = 0; let firstSide = 0;
    const setPhase = (i) => {
      phase = i; phaseAt = performance.now();
      [...shots.children].forEach((s, j) => (s.className = j < i ? "done" : j === i ? "on" : ""));
      if (i >= order.length) return;
      const step = S.SCRIPT.shoot[order[i]];
      setCue(step.cue); sound.ding();
      say(ctx, step.say, { hold: null, pose: order[i] === "smile" ? "cheer" : "point" });
    };
    const nice = () => { boom(pick(S.SCRIPT.nice), 18 + Math.random() * 30, 20 + Math.random() * 20); sound.shutter(); flash.classList.remove("go"); void flash.offsetWidth; flash.classList.add("go"); heartUp(30 + Math.floor(Math.random() * 60)); };
    const trouble = (code) => {
      if (!code) { troubleAt = 0; if (shown) { shown = null; setCue(S.SCRIPT.shoot[order[phase]].cue); say(ctx, S.SCRIPT.shoot[order[phase]].say, { hold: null, pose: "point" }); } return; }
      troubleAt ||= performance.now();
      const t = S.SCRIPT.trouble[code];
      if (t && performance.now() - troubleAt > 900 && shown !== code) { shown = code; setCue(t[1]); say(ctx, t[0], { hold: null, pose: code === "near" ? "shock" : "think" }); }
    };
    // 20초 동안 얼굴이 안 보이면 처음으로
    const watchdog = setInterval(() => { if (!ctx.alive()) return clearInterval(watchdog); if (performance.now() - lastFace > 20000) { clearInterval(watchdog); startScreen(); } }, 1000);
    (async () => {
      if (!(await say(ctx, S.SCRIPT.shootIntro, { pose: "cheer", hold: 900 }))) return;
      setPhase(0);
    })();
    eye.listen((f) => {
      if (!ctx.alive() || phase < 0 || phase >= order.length) return;
      if (!f) { trouble("none"); tv.classList.remove("good"); eye.mesh = "soft"; return; }
      lastFace = f.t;
      if (n++ % 6 === 0) lit = lighting(lg, f.raw, f.W);
      const now = performance.now();
      const what = order[phase];
      if (what === "front") {
        const relaxed = now - phaseAt > 12000;
        let v = E.assess(f.raw, RELAX ? {} : f.blend, f.W, f.H, relaxed || RELAX);
        if (v.ok && !lit.ok) v = { ok: false, why: lit.why };
        tv.classList.toggle("good", v.ok); eye.mesh = v.ok ? "good" : "soft";
        hud.textContent = `좌우 ${((v.pose?.yaw || 0) * 100).toFixed(0)} · 기울기 ${(v.pose?.roll || 0).toFixed(0)}° · 위아래 ${(v.pose?.pitch || 0).toFixed(0)}° · 밝기 ${lit.mean?.toFixed(0) ?? "-"} · ${frames.length}/${E.CAPTURE.frames}`;
        if (!v.ok) return trouble(v.why);
        trouble(null);
        frames.push({ values: E.measure(E.levelPoints(f.raw, v.pose.roll)), weight: v.weight * (lit.weight || 1) });
        if (!best || v.weight >= best.weight * 0.98) best = { weight: v.weight, shot: snapshot(f) };
        tv.style.setProperty("--p", (frames.length / E.CAPTURE.frames) * 0.55);
        const late = now - phaseAt > 35000 && frames.length >= 15;
        if (frames.length >= E.CAPTURE.frames || late) { base = E.pool(frames); nice(); setPhase(1); }
      } else if (what === "left" || what === "right") {
        // 옆태: 고개를 돌렸다가(좌우 아무 쪽이나, 두 번째는 반대쪽) 잠깐 머물면 통과. 측정에는 쓰지 않는 재미 단계.
        const yaw = E.poseOf(f.raw).yaw;
        const want = what === "left" ? 0 : -firstSide;
        const ok = RELAX ? now - phaseAt > 900 : Math.abs(yaw) > 0.09 && (want === 0 || Math.sign(yaw) === want);
        tv.classList.toggle("good", ok);
        if (ok) turned += 1; else turned = Math.max(0, turned - 1);
        if (!ok && now - phaseAt > 3500 && shown !== "turn") { shown = "turn"; say(ctx, S.SCRIPT.turnMore, { hold: null, pose: "think" }); }
        tv.style.setProperty("--p", 0.55 + (phase - 1 + Math.min(1, turned / 8)) * 0.15);
        if (turned >= 8 || now - phaseAt > 9000) { if (what === "left") firstSide = Math.sign(yaw) || 1; turned = 0; shown = null; nice(); setPhase(phase + 1); }
      } else if (what === "smile") {
        const smile = ((f.blend.mouthSmileLeft ?? 0) + (f.blend.mouthSmileRight ?? 0)) / 2;
        const pose = E.poseOf(f.raw);
        const ok = (smile > 0.45 || RELAX) && Math.abs(pose.yaw) < 0.12;
        tv.classList.toggle("good", ok);
        if (ok) smiles.push(E.measure(E.levelPoints(f.raw, pose.roll)).mouthLift);
        tv.style.setProperty("--p", 0.85 + 0.15 * Math.min(1, smiles.length / 10));
        if (smiles.length >= 10 || now - phaseAt > 9000) { setPhase(order.length); finish(); }
      }
    });
    async function finish() {
      clearInterval(watchdog); eye.listen(null);
      const values = { ...base.values };
      if (smiles.length >= 5) values.smileLift = E.weightedMedian(smiles.map((v) => [v, 1])) - values.mouthLift;
      Object.assign(visitor, { values, spread: base.spread, shot: best.shot });
      nice(); boom("찰칵!", 30, 30); setCue("");
      tv.classList.remove("shooting", "good");
      if (!(await ctx.wait(700))) return;
      ponder();
    }
    void started;
  }
  function lighting(lg, p, W) {
    const x0 = Math.max(0, p.faceLeft.x); const x1 = Math.min(W, p.faceRight.x); const y0 = Math.max(0, p.meshTop.y); const y1 = p.chin.y;
    if (x1 - x0 < 20 || y1 - y0 < 20) return { ok: true, weight: 1 };
    lg.drawImage(video, x0, y0, x1 - x0, y1 - y0, 0, 0, 48, 48);
    const d = lg.getImageData(0, 0, 48, 48).data;
    let sum = 0; let left = 0; let right = 0;
    for (let i = 0; i < d.length; i += 4) { const y = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]; sum += y; if ((i / 4) % 48 < 24) left += y; else right += y; }
    const mean = sum / 2304; const diff = Math.abs(left - right) / Math.max(1, left + right);
    if (mean < 50) return { ok: false, why: "dark", mean };
    if (mean > 238) return { ok: false, why: "bright", mean };
    if (diff > 0.3) return { ok: false, why: "uneven", mean };
    return { ok: true, mean, weight: 1 - Math.min(0.5, diff) };
  }
  function snapshot(f) {
    const c = document.createElement("canvas"); c.width = f.W; c.height = f.H;
    c.getContext("2d").drawImage(video, 0, 0);
    return { image: c, W: f.W, H: f.H, landmarks: f.lm.map((q) => ({ x: q.x, y: q.y })), points: f.raw };
  }
  function useSample(ctx) {
    const seed = Math.floor(Math.random() * 1e6) + 1; const W = 1280; const H = 720;
    const raw = E.pointsFromNamed(E.sampleLandmarks(seed, W / H), W, H);
    const values = E.measure(E.levelPoints(raw, E.poseOf(raw).roll));
    values.smileLift = 4 + ((seed % 7) - 3) * 0.9;
    visitor.no ||= nextNo();
    Object.assign(visitor, { values, spread: {}, shot: { image: null, W, H, landmarks: null, points: raw } });
    if (ctx) showToast("카메라 없이 예시 얼굴로 진행해요");
    ponder();
  }

  // ---------- 그림 도구 ----------
  function cropOf(shot, Sz) {
    const p = shot.points;
    const cx = (p.faceLeft.x + p.faceRight.x) / 2; const cy = (p.meshTop.y + p.chin.y) / 2 - (p.chin.y - p.meshTop.y) * 0.05;
    const size = Math.max(p.faceRight.x - p.faceLeft.x, p.chin.y - p.meshTop.y) * 1.55;
    const sx = cx - size / 2; const sy = cy - size / 2;
    return { sx, sy, size, S: Sz, map: (q) => ({ x: (1 - (q.x - sx) / size) * Sz, y: ((q.y - sy) / size) * Sz }) };
  }
  function drawShot(g, shot, crop, { dim = 0.15, mesh = 0 } = {}) {
    const Sz = crop.S;
    g.save(); g.clearRect(0, 0, Sz, Sz);
    if (shot.image) { g.translate(Sz, 0); g.scale(-1, 1); g.drawImage(shot.image, crop.sx, crop.sy, crop.size, crop.size, 0, 0, Sz, Sz); g.setTransform(1, 0, 0, 1, 0, 0); } else drawSketch(g, shot, crop);
    g.fillStyle = `rgba(14,11,38,${dim})`; g.fillRect(0, 0, Sz, Sz);
    const vision = eye.vision();
    if (mesh > 0 && shot.landmarks && vision) {
      g.strokeStyle = `rgba(62,224,173,${0.5 * mesh})`; g.lineWidth = Sz / 900; g.beginPath();
      for (const { start: a0, end: b0 } of vision.FaceLandmarker.FACE_LANDMARKS_TESSELATION) {
        const a = crop.map({ x: shot.landmarks[a0].x * shot.W, y: shot.landmarks[a0].y * shot.H });
        const b = crop.map({ x: shot.landmarks[b0].x * shot.W, y: shot.landmarks[b0].y * shot.H });
        g.moveTo(a.x, a.y); g.lineTo(b.x, b.y);
      }
      g.stroke();
    } else if (mesh > 0) {
      g.fillStyle = `rgba(62,224,173,${mesh})`;
      for (const q of Object.values(shot.points)) { const a = crop.map(q); g.beginPath(); g.arc(a.x, a.y, Sz / 220, 0, 7); g.fill(); }
    }
    g.restore();
  }
  function drawSketch(g, shot, crop) {
    const Sz = crop.S; const P = (k) => crop.map(shot.points[k]);
    const grd = g.createLinearGradient(0, 0, 0, Sz); grd.addColorStop(0, "#1d3047"); grd.addColorStop(1, "#0f1b2b");
    g.fillStyle = grd; g.fillRect(0, 0, Sz, Sz);
    const ring = ["meshTop", "foreheadRight", "templeRight", "faceRight", "cheekRight", "jawRight", "chinRight", "chin", "chinLeft", "jawLeft", "cheekLeft", "faceLeft", "templeLeft", "foreheadLeft"].map(P);
    g.fillStyle = "#f3c9a6"; g.strokeStyle = "#22304a"; g.lineWidth = Sz / 130; g.beginPath();
    ring.forEach((q, i) => { const nx = ring[(i + 1) % ring.length]; const m = { x: (q.x + nx.x) / 2, y: (q.y + nx.y) / 2 }; if (!i) g.moveTo(m.x, m.y); else g.quadraticCurveTo(q.x, q.y, m.x, m.y); });
    g.quadraticCurveTo(ring[0].x, ring[0].y, (ring[0].x + ring[1].x) / 2, (ring[0].y + ring[1].y) / 2); g.closePath(); g.fill(); g.stroke();
    g.lineCap = "round";
    const line = (...ks) => { g.beginPath(); ks.map(P).forEach((q, i) => (i ? g.lineTo(q.x, q.y) : g.moveTo(q.x, q.y))); g.stroke(); };
    g.lineWidth = Sz / 100; line("browLeftInner", "browLeftTop", "browLeftOuter"); line("browRightInner", "browRightTop", "browRightOuter");
    g.lineWidth = Sz / 170;
    for (const s of ["Left", "Right"]) { const o = P(`eye${s}Outer`); const i = P(`eye${s}Inner`); const tp = P(`eye${s}Top`); const b = P(`eye${s}Bottom`); g.fillStyle = "#fff"; g.beginPath(); g.moveTo(o.x, o.y); g.quadraticCurveTo(tp.x, tp.y - (b.y - tp.y), i.x, i.y); g.quadraticCurveTo(b.x, b.y + (b.y - tp.y) * 0.6, o.x, o.y); g.fill(); g.stroke(); g.fillStyle = "#22304a"; g.beginPath(); g.arc((o.x + i.x) / 2, (tp.y + b.y) / 2, Sz / 90, 0, 7); g.fill(); }
    line("glabella", "noseTip", "noseBase"); line("noseLeft", "noseBase", "noseRight");
    const ml = P("mouthLeft"); const mr = P("mouthRight"); const ul = P("upperLip"); const ll = P("lowerLip");
    g.fillStyle = "#ff6f91"; g.beginPath(); g.moveTo(ml.x, ml.y); g.quadraticCurveTo(ul.x, ul.y - Sz / 70, mr.x, mr.y); g.quadraticCurveTo(ll.x, ll.y + Sz / 55, ml.x, ml.y); g.fill(); g.stroke();
    g.fillStyle = "rgba(255,255,255,.85)"; g.font = `${Sz / 30}px 'Jua', sans-serif`; g.textAlign = "right"; g.fillText("예시 얼굴", Sz - Sz / 30, Sz - Sz / 30); g.textAlign = "left";
  }
  function seg(g, a, b, t, color = "#3ee0ad", w = 6) {
    if (t <= 0) return;
    const x = a.x + (b.x - a.x) * t; const y = a.y + (b.y - a.y) * t;
    g.save(); g.lineCap = "round";
    g.strokeStyle = "rgba(15,27,43,.7)"; g.lineWidth = w + 6; g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(x, y); g.stroke();
    g.strokeStyle = color; g.lineWidth = w; g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(x, y); g.stroke();
    for (const q of t >= 1 ? [a, b] : [a]) { g.fillStyle = color; g.beginPath(); g.arc(q.x, q.y, w + 4, 0, 7); g.fill(); g.lineWidth = 4; g.strokeStyle = "#22304a"; g.stroke(); }
    g.restore();
  }
  function tag(g, text, x, y, t = 1, color = "#ffffff") {
    if (t < 0.55 || !text) return;
    g.save(); g.globalAlpha = Math.min(1, (t - 0.55) / 0.3);
    g.font = "44px 'Jua', sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
    const w = g.measureText(text).width + 40;
    x = Math.max(w / 2 + 10, Math.min(g.canvas.width - w / 2 - 10, x)); y = Math.max(40, y);
    g.fillStyle = "rgba(12,107,85,.95)"; g.beginPath(); g.roundRect(x - w / 2, y - 32, w, 64, 32); g.fill();
    g.fillStyle = color; g.fillText(text, x, y + 2); g.restore();
  }
  const fx = (v, d = 1) => (Number.isFinite(v) ? v.toFixed(d) : "-");
  function linesFor(key, P, v) {
    const L = (a, b, text, color) => ({ a: P(a), b: P(b), text, color });
    const vert = (top, bottom, x, text, color) => ({ a: { x, y: P(top).y }, b: { x, y: P(bottom).y }, text, color });
    const midX = (P("faceLeft").x + P("faceRight").x) / 2;
    const soft = "rgba(255,255,255,.75)";
    const M = {
      faceRatio: [L("faceLeft", "faceRight", `폭 ${fx(v.faceRatio)}%`), vert("meshTop", "chin", midX, "", soft)],
      jawCheek: [L("faceLeft", "faceRight", "", soft), L("jawLeft", "jawRight", `턱 ${fx(v.jawCheek)}%`)],
      foreheadFace: [L("foreheadLeft", "foreheadRight", `이마 ${fx(v.foreheadFace)}%`), L("faceLeft", "faceRight", "", soft)],
      eyeSize: [L("eyeLeftOuter", "eyeLeftInner", ""), L("eyeRightInner", "eyeRightOuter", `눈 ${fx(v.eyeSize)}%`), L("faceLeft", "faceRight", "", soft)],
      eyeGap: [L("eyeLeftInner", "eyeRightInner", `미간 ${fx(v.eyeGap, 2)}배`), L("eyeLeftOuter", "eyeLeftInner", "", soft), L("eyeRightInner", "eyeRightOuter", "", soft)],
      eyeTilt: [L("eyeLeftInner", "eyeLeftOuter", ""), L("eyeRightInner", "eyeRightOuter", `${fx(v.eyeTilt)}°`)],
      noseWidth: [L("noseLeft", "noseRight", `코 ${fx(v.noseWidth)}%`), L("faceLeft", "faceRight", "", soft)],
      mouthFace: [L("mouthLeft", "mouthRight", `입 ${fx(v.mouthFace)}%`), L("faceLeft", "faceRight", "", soft)],
      lipFull: [L("upperLip", "upperLipInner", ""), L("lowerLipInner", "lowerLip", `입술 ${fx(v.lipFull)}%`), L("mouthLeft", "mouthRight", "", soft)],
      mouthLift: [L("mouthLeft", "mouthRight", `입꼬리 ${fx(v.mouthLift)}%`)],
      philtrumLower: [L("noseBase", "upperLip", `인중 ${fx(v.philtrumLower)}%`), L("upperLip", "chin", "", soft)],
      chinWidth: [L("chinLeft", "chinRight", `턱끝 ${fx(v.chinWidth)}%`), L("jawLeft", "jawRight", "", soft)],
      symmetry: [L("glabella", "chin", `균형 ${fx(v.symmetry, 0)}점`, "#ffd54a")],
      smileLift: [L("mouthLeft", "mouthRight", `웃음 +${fx(v.smileLift)}`)],
    };
    return M[key] || [];
  }
  /** TV에 찍힌 사진을 띄우고 draw(g, P, t)를 애니메이션 */
  function onTv(draw, ms = 1100, { mesh = 0, dim = 0.15 } = {}) {
    const g = photo.getContext("2d"); const crop = cropOf(visitor.shot, 1000); const P = (k) => crop.map(visitor.shot.points[k]);
    tv.classList.add("frozen"); tv.classList.remove("shooting", "good");
    const t0 = performance.now(); const mine = run;
    return new Promise((resolve) => {
      const frame = () => {
        if (mine !== run) return resolve(false);
        const t = Math.min(1, (performance.now() - t0) / ms);
        drawShot(g, visitor.shot, crop, { dim, mesh: typeof mesh === "function" ? mesh(t) : mesh });
        draw(g, P, t);
        if (t < 1) requestAnimationFrame(frame); else resolve(true);
      };
      frame();
    });
  }
  const drawLines = (key) => (g, P, t) => {
    const ls = linesFor(key, P, visitor.values).map((l, j, arr) => { const lin = Math.max(0, Math.min(1, t * arr.length - j)); return { ...l, tt: 1 - (1 - lin) ** 3 }; });
    ls.forEach((l) => seg(g, l.a, l.b, l.tt, l.color || "#3ee0ad"));
    ls.forEach((l) => tag(g, l.text, (l.a.x + l.b.x) / 2, Math.min(l.a.y, l.b.y) - 52, l.tt));
  };

  // ---------- 4. 상품 검수 ----------
  async function ponder() {
    const ctx = enter("ponder");
    visitor.reading = E.readFace(visitor.values);
    renderDebug();
    label.textContent = `환자번호 ${pad(visitor.no)} · 검사 중`;
    tv.classList.add("scanning");
    const L = S.SCRIPT.ponder;
    onTv(() => {}, 1600, { mesh: (t) => t, dim: 0.3 });
    if (!(await say(ctx, L[0], { pose: "point", hold: 700 }))) return;
    onTv(() => {}, 300, { mesh: 1, dim: 0.3 });
    sound.drum();
    if (!(await say(ctx, L[1], { pose: "think", hold: 600 }))) return;
    for (const key of ["faceRatio", "eyeSize", "noseWidth", "mouthFace"]) {
      if (!(await onTv(drawLines(key), 650, { mesh: 0.6, dim: 0.3 }))) return;
      sound.blip(); heartUp(20);
      if (!(await ctx.wait(250))) return;
    }
    if (!(await say(ctx, L[2], { pose: "think", hold: 500 }))) return;
    tv.classList.remove("scanning");
    onTv(() => {}, 300, { mesh: 0, dim: 0 });
    sound.boing(); boom("헉!", 112, 22);
    if (!(await say(ctx, L[3], { pose: "shock", hold: 700 }))) return;
    sound.kaching(); heartUp(300); party(1800);
    if (!(await say(ctx, L[4], { pose: "cheer", hold: 900 }))) return;
    menu(true);
  }

  // ---------- 5. 무엇부터 볼까요 ----------
  async function menu(first = false) {
    const ctx = enter("menu");
    hideSticker();
    label.textContent = `환자번호 ${pad(visitor.no)}`;
    onTv(() => {}, 200, { mesh: 0, dim: 0 });
    const left = S.TOPICS.filter((t) => !visitor.heard.includes(t.id));
    if (!left.length) return closing();
    say(ctx, first ? S.SCRIPT.menuFirst(visitor.name || "고객") : pick(S.SCRIPT.menuMore), { hold: null, pose: "point" });
    const options = [...left.map((t) => ({ label: t.label, icon: t.icon, value: t.id })), ...(visitor.heard.length ? [{ label: S.SCRIPT.enough, icon: "📋", value: "end", cls: "hot" }] : [])];
    const id = await choose(ctx, options, { idle: T.menuIdle, fallback: options.length - 1 });
    if (!ctx.alive()) return;
    if (id === "end") return closing();
    read(id);
  }

  // ---------- 6. 풀이 ----------
  async function read(id) {
    const ctx = enter("read");
    const r = visitor.reading;
    const t = S.topic(r, id, { age: visitor.age, used: visitor.used });
    visitor.heard.push(id); if (t.key) visitor.used.push(t.key);
    sound.drum();
    if (!(await say(ctx, `${S.TOPICS.find((x) => x.id === id).label} 진찰!`, { pose: "think", hold: 500 }))) return;
    if (t.key) await onTv(drawLines(t.key), 1100, { dim: 0.2 });
    if (!ctx.alive()) return;
    showSticker(t.sticker[0], t.sticker[1]); sound.kaching(); heartUp(150 + Math.floor(Math.random() * 200));
    boom(pick(["오호!", "이야!", "대박!", "건강!"]), 20 + Math.random() * 30, 18);
    for (const [i, line] of t.lines.entries()) if (!(await say(ctx, line, { pose: i === 0 ? t.pose : pick(["point", "wink", "cheer"]) }))) return;
    menu();
  }

  // ---------- 7. 주문 마감 ----------
  async function closing() {
    const ctx = enter("closing");
    hideSticker();
    const L = S.SCRIPT.closing;
    sound.tada(); party(3200); heartUp(999);
    boom("완치!", 30, 28);
    if (!(await say(ctx, L[0], { pose: "cheer", hold: 1200 }))) return;
    if (!(await say(ctx, L[1], { pose: "think" }))) return;
    if (!(await say(ctx, L[2], { pose: "wink" }))) return;
    if (!(await say(ctx, L[3], { pose: "point" }))) return;
    if (!(await say(ctx, L[4], { pose: "cheer", hold: 900 }))) return;
    showCard();
  }

  // ---------- 8. 관상 처방전 ----------
  async function showCard() {
    const ctx = enter("card");
    const r = visitor.reading;
    const c = S.cardOf(r, { age: visitor.age });
    const thumb = h("canvas", ""); thumb.width = 400; thumb.height = 400;
    drawShot(thumb.getContext("2d"), visitor.shot, cropOf(visitor.shot, 400), { dim: 0 });
    const date = new Date().toLocaleDateString("ko-KR");
    const stamp = h("div", "stamp", "완치");
    const product = h("div", "product", h("span", "ic", c.icon), c.product);
    card.replaceChildren(
      h("header", "", h("div", "", h("b", "", S.SCRIPT.cardTitle), h("small", "", S.CLINIC)), h("span", "", `No.${pad(visitor.no)}`, h("br"), date)),
      h("div", "hero", thumb, h("div", "", h("span", "limited", `환자 · ${visitor.name || "익명"}${visitor.age ? ` · ${visitor.age}대` : ""}`), product, h("div", "tags", c.tags.join(" ")))),
      h("div", "sect", "처방 내역"),
      h("div", "specs", ...c.specs.map(([k, v]) => h("div", "spec", h("small", "", k), h("b", "", v)))),
      h("div", "bottom", h("div", "price", h("s", "", S.SCRIPT.priceWhy), h("b", "", S.SCRIPT.price)), h("div", "rx", h("small", "", "원장님 처방"), c.rx)),
      h("footer", "", h("span", "quote", S.SCRIPT.cardFoot), h("span", "signoff", `원장 ${S.HOST.replace(" 원장", "")}`, h("i", "", "(인)"), stamp)));
    setTimeout(() => { if (ctx.alive()) { stamp.classList.add("on"); sound.shutter(); } }, 1300);
    say(ctx, S.SCRIPT.bye, { hold: null, pose: "wink" });
    const options = [{ label: S.SCRIPT.save, icon: "💾", value: "save", cls: "primary" }, { label: S.SCRIPT.again, icon: "🔁", value: "again" }];
    if (visitor.shot?.image && !visitor.shared) options.push({ label: "숫자만 기부", icon: "📊", value: "share" });
    for (;;) {
      const v = await choose(ctx, options, { idle: T.cardIdle, fallback: 1 });
      if (!ctx.alive()) return;
      if (v === "again") return startScreen();
      if (v === "save") await saveCard();
      if (v === "share") { shareNumbers(); options.pop(); }
    }
  }
  async function saveCard() {
    if (typeof html2canvas !== "function") return showToast("저장 기능을 못 불러왔어요. 휴대폰으로 찍어 가세요!");
    try {
      const canvas = await html2canvas(card, { backgroundColor: null, scale: 2 });
      const a = document.createElement("a"); a.download = `관상처방전_${pad(visitor.no)}.png`; a.href = canvas.toDataURL("image/png"); a.click();
      showToast("처방전을 저장했어요!");
    } catch (e) { console.error(e); showToast("저장하지 못했어요. 휴대폰으로 찍어 가세요!"); }
  }

  // ---------- 관람객 기준값 (동의한 사람만, 사진 없이 숫자만) ----------
  const NORM_KEY = "daegil-norms-v1"; const NORM_MIN = 30;
  const BASE = Object.fromEntries(Object.entries(C.FEATURES).map(([k, f]) => [k, { center: f.center, scale: f.scale }]));
  function loadNorms() { try { return JSON.parse(localStorage.getItem(NORM_KEY) || "[]"); } catch { return []; } }
  function applyNorms() {
    const rows = loadNorms();
    for (const [k, f] of Object.entries(C.FEATURES)) {
      const vals = rows.map((row) => row[k]).filter(Number.isFinite).sort((a, b) => a - b);
      if (vals.length < NORM_MIN || params.get("norms") === "base") { Object.assign(f, BASE[k]); continue; }
      const q = (p) => vals[Math.min(vals.length - 1, Math.floor(p * vals.length))];
      const sd = Math.max((q(0.75) - q(0.25)) / 1.349, BASE[k].scale * 0.5);
      const w = vals.length / (vals.length + 50);
      f.center = BASE[k].center * (1 - w) + q(0.5) * w; f.scale = BASE[k].scale * (1 - w) + sd * w;
    }
    return rows.length;
  }
  function shareNumbers() {
    const keep = Object.fromEntries([...Object.keys(C.FEATURES), "stopUpper", "stopMiddle", "stopLower"].filter((k) => Number.isFinite(visitor.values[k])).map((k) => [k, +visitor.values[k].toFixed(4)]));
    keep.d = new Date().toISOString().slice(0, 10);
    let n = 0; try { const rows = loadNorms(); rows.push(keep); localStorage.setItem(NORM_KEY, JSON.stringify(rows)); n = rows.length; } catch { /* 저장 못 함 */ }
    visitor.shared = true;
    showToast(`고마워요! 지금까지 ${n}명이 숫자를 보탰어요`);
  }
  function exportNorms() {
    const rows = loadNorms();
    const a = document.createElement("a"); a.download = `face-norms-${rows.length}.json`;
    a.href = URL.createObjectURL(new Blob([JSON.stringify(rows, null, 1)], { type: "application/json" })); a.click();
    showToast(`관람객 숫자 ${rows.length}명분을 내보냈어요`);
  }
  function renderDebug() {
    const v = visitor.values; if (!v) return; const r = visitor.reading;
    debug.textContent = [...Object.keys(C.FEATURES).map((k) => `${k.padEnd(14)} ${fx(v[k], 3).padStart(8)}  z ${fx(E.zOf(k, v[k]), 2).padStart(6)}`),
      `삼정 ${fx(v.stopUpper)} : ${fx(v.stopMiddle)} : ${fx(v.stopLower)}`, r ? `${r.type.title} · 삼정 ${r.stop?.state}` : ""].join("\n");
  }

  // ---------- 시작 ----------
  function fit() { document.documentElement.style.fontSize = `${Math.min(innerWidth / 192, innerHeight / 108)}px`; }
  addEventListener("resize", fit); fit();
  addEventListener("keydown", (e) => {
    if (e.repeat) return;
    const k = e.key;
    if (e.target.closest?.("input")) return;
    if (e.target.closest?.("button") && (k === " " || k === "Enter")) return;
    if (k === "Escape") return startScreen();
    if (k === "d" || k === "D" || k === "ㅇ") return void document.body.classList.toggle("debug");
    if (k === "m" || k === "M" || k === "ㅡ") { voiceOn = !voiceOn; if (!voiceOn) speechSynthesis?.cancel(); return showToast(voiceOn ? "목소리를 켰어요" : "목소리를 껐어요"); }
    if ((k === "N" || k === "ㅜ") && e.shiftKey) return exportNorms();
    if ((k === "s" || k === "S" || k === "ㄴ") && scene === "shoot") return useSample(true);
    if (k === " ") e.preventDefault();
    if ((k === " " || k === "Enter") && !["start", "card"].includes(scene) && !choices.childElementCount) return skip();
    keys(k);
  });
  addEventListener("click", (e) => { if (e.detail > 0) e.target.closest?.("button")?.blur(); });
  const normCount = applyNorms();
  window.__faceShop = { get visitor() { return visitor; }, E, C, S, eye };
  startScreen();
  if (params.get("sample") === "1") { msg.hidden = true; }
  else eye.start().then(() => { msg.hidden = true; if (normCount >= NORM_MIN) showToast(`관람객 기준값 ${normCount}명분 적용 중`); })
    .catch((e) => { console.error(e); eye.error = e; msg.textContent = S.SCRIPT.noCam; });
})();
