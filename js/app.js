// 대길 관상 감정소 · 화면과 흐름
//
//   idle(대기: 거울에 얼굴이 들어오면 자동 시작) → greet(인사) → capture(3초 무표정 + 웃기)
//   → measure(사진 위에 측정선) → read(감정서가 한 칸씩 채워짐, 질문 하나) → closing(마지막 이야기) → done(감정서 발급)
//
// 카메라와 얼굴 인식은 처음 한 번 켜서 계속 돌리고(eye), 각 장면은 eye가 주는 최신 프레임을 받아서 씁니다.
// 얼굴 사진과 측정값은 이 브라우저 안에서만 쓰고 어디로도 보내지 않습니다.
(function () {
  "use strict";
  const { content: C, engine: E, createCharacter } = window.DG;
  const params = new URLSearchParams(location.search);
  const MP_VER = "0.10.14";
  const LOCAL_MP = new URL("vendor/mediapipe/", location.href).href;
  const CDN_MP = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${MP_VER}/`;
  const RELAX = params.get("relax") === "1"; // 자동 테스트용: 웃는 사진도 받아들임
  const T = { type: 32, after: 900, perChar: 42 };

  // ---------- 화면 만들기 ----------
  const stage = document.getElementById("stage");
  const h = (tag, cls, ...kids) => { const n = document.createElement(tag); if (cls) n.className = cls; for (const k of kids) if (k != null) n.append(k); return n; };
  const master = createCharacter();

  const STEPS = ["촬영", "측정", "감정", "감정서"];
  const steps = h("ol", "steps", ...STEPS.map((s, i) => h("li", "", h("i", "", String(i + 1)), s)));
  const logo = h("div", "logo", h("b", "", "大吉觀相鑑定所"), h("span", "", "대길 관상 감정소"));
  const topbar = h("header", "topbar", logo, steps);

  const video = h("video", ""); video.muted = true; video.playsInline = true; video.autoplay = true;
  const live = h("canvas", "live");
  const photo = h("canvas", "photo"); photo.width = 1000; photo.height = 1000;
  const guide = h("div", "guide"); const ring = h("div", "ring"); const chip = h("div", "chip", "거울");
  const hud = h("div", "hud"); const count = h("div", "count"); const flash = h("div", "flash");
  const msg = h("div", "msg", "거울을 준비하고 있어요...");
  const mirror = h("section", "mirror", video, live, photo, guide, ring, chip, count, flash, hud, msg);

  const actor = h("div", "actor", master.el);
  const said = h("p", "");
  const bubble = h("div", "bubble", h("span", "who", "대길"), said, h("span", "next", "▼"));
  const desk = h("aside", "desk");
  const choices = h("div", "choices");
  const after = h("div", "after");
  const sfxEl = h("div", "sfx");
  const toast = h("div", "toast");
  const debug = h("pre", "debug-panel");
  stage.append(h("div", "rays"), h("div", "dots"), topbar, mirror, desk, actor, bubble, choices, after, sfxEl, toast, debug);
  bubble.addEventListener("click", () => skip());

  // ---------- 상태 ----------
  const visitor = { no: 0, values: null, spread: null, shot: null, reading: null, question: null };
  let run = 0; let scene = ""; let skip = () => {}; let keys = () => {}; let speech = 0;
  let voiceOn = params.get("voice") === "1";

  function enter(name, step = 0) {
    run += 1; const mine = run;
    scene = name; stage.dataset.scene = name;
    skip = () => {}; keys = () => {}; eye.listen(null);
    choices.replaceChildren(); after.replaceChildren();
    bubble.classList.remove("waiting");
    master.talk(false);
    [...steps.children].forEach((li, i) => { li.className = i + 1 === step ? "on" : i + 1 < step ? "done" : ""; });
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
  const fill = (text) => E.fill(text, { no: visitor.no });
  function speakAloud(text) {
    if (!voiceOn || !("speechSynthesis" in window)) return;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(strip(text).replace(/[÷]/g, " 나누기 ").replace(/%p/g, "퍼센트포인트").replace(/%/g, "퍼센트").replace(/°/g, "도"));
    u.lang = "ko-KR"; u.rate = 1.05; u.pitch = 0.8;
    const v = speechSynthesis.getVoices().find((x) => /ko/i.test(x.lang) && /male|남|Injoon|Hyunsu/i.test(x.name)) || speechSynthesis.getVoices().find((x) => /ko/i.test(x.lang));
    if (v) u.voice = v;
    speechSynthesis.speak(u);
  }
  /** 대길이 한 문장 말함. hold: 다 쓴 뒤 머무는 시간(ms), null이면 다음 장면까지 그대로 둠. */
  async function say(ctx, line, { hold, pose } = {}) {
    line = fill(line);
    const whole = strip(line);
    const mine = ++speech; let rush = false;
    skip = () => { rush = true; };
    if (pose) master.pose(pose);
    bubble.classList.remove("waiting", "bump"); void bubble.offsetWidth; bubble.classList.add("on", "bump");
    setTimeout(() => bubble.classList.remove("bump"), 450);
    master.talk(true); speakAloud(line);
    for (let i = 1; i <= whole.length && !rush; i += 1) {
      said.textContent = whole.slice(0, i);
      if (!(await ctx.wait(T.type)) || mine !== speech) return false;
    }
    marked(said, line);
    master.talk(false);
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
  function choose(ctx, options, { idle = 0, fallback } = {}) {
    return new Promise((resolve) => {
      const picked = (i) => { if (!options[i] || !ctx.alive()) return; keys = () => {}; choices.replaceChildren(); resolve(options[i].value); };
      choices.replaceChildren(...options.map((o, i) => {
        const b = h("button", `choice ${o.cls || ""}`);
        if (o.han) b.append(h("span", "han", o.han));
        b.append(h("span", "", o.label));
        if (options.length > 1) b.append(h("kbd", "", String(i + 1)));
        b.style.setProperty("--i", i);
        b.addEventListener("click", () => picked(i));
        return b;
      }));
      keys = (k) => { if (/^[1-9]$/.test(k)) picked(Number(k) - 1); else if ((k === "Enter" || k === " ") && options.length === 1) picked(0); };
      if (idle) ctx.wait(idle).then((on) => { if (on && choices.childElementCount) picked(fallback ?? 0); });
    });
  }
  function sfx(text, x, y) {
    sfxEl.textContent = text; sfxEl.style.left = `${x}rem`; sfxEl.style.top = `${y}rem`;
    sfxEl.classList.remove("pop"); void sfxEl.offsetWidth; sfxEl.classList.add("pop");
  }
  function showToast(text) { toast.textContent = text; toast.classList.add("on"); setTimeout(() => toast.classList.remove("on"), 2000); }
  function nextNo() {
    let n = 1;
    try { n = Number(localStorage.getItem("daegil-no") || 0) + 1; localStorage.setItem("daegil-no", String(n)); } catch { n = Math.floor(Math.random() * 90) + 10; }
    return n;
  }
  const pad = (n) => String(n).padStart(4, "0");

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
      if (t - lastT < 30) return; lastT = t; // 초당 약 30번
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
      if (!mirror.classList.contains("frozen")) {
        const du = new vision.DrawingUtils(g);
        const good = state.mesh === "good";
        du.drawConnectors(lm, vision.FaceLandmarker.FACE_LANDMARKS_TESSELATION, { color: good ? "rgba(245,197,66,.55)" : "rgba(255,255,255,.22)", lineWidth: 1 });
        du.drawConnectors(lm, vision.FaceLandmarker.FACE_LANDMARKS_FACE_OVAL, { color: good ? "#f5c542" : "rgba(255,255,255,.7)", lineWidth: 3 });
      }
      master.look((0.5 - frame.x) * 2.2, (frame.y - 0.45) * 2);
      listener?.(frame);
    }
    return state;
  })();

  // ---------- 오른쪽 종이 ----------
  function paper(...kids) { const p = h("div", "paper", ...kids); desk.replaceChildren(p); return p; }
  function intakeCard() {
    paper(h("div", "intake",
      h("div", "kicker", "관상 감정 접수"),
      (() => { const t = h("h1", "", "觀相"); t.append(h("span", "", "얼굴에 길이 있다")); return t; })(),
      h("p", "lead", "얼굴 점 478개를 재서, 숫자로 근거를 대는 관상 감정서를 발급해 드립니다."),
      h("ol", "", ...[["一", "의자에 앉아 거울을 봐요", "얼굴이 보이면 대길이 알아서 시작해요"], ["二", "3초 무표정, 한 번 웃기", "좋은 장면 수십 장을 골라 평균을 냅니다"], ["三", "감정서를 받아 가요", "동물상, 오행형, 눈에 띄는 곳, 처방까지"]]
        .map(([n, a, b]) => h("li", "", h("b", "", n), (() => { const d = h("div", ""); d.append(h("strong", "", a), b); return d; })()))),
      h("p", "fine", "사진은 저장하지 않고, 이 화면을 떠나면 모두 지워집니다. 관상은 전통문화예요. 재미와 성찰로 즐겨 주세요.")));
  }

  // ---------- 1. 대기 ----------
  async function idle() {
    const ctx = enter("idle", 0);
    Object.assign(visitor, { values: null, spread: null, shot: null, reading: null, question: null });
    mirror.classList.remove("frozen", "capturing", "good"); eye.mesh = "soft"; chip.textContent = "거울";
    intakeCard();
    master.pose("idle");
    choose(ctx, [{ label: "감정 받기", value: true, cls: "primary" }]).then(() => greet());
    // 얼굴이 1.2초 넘게 거울 가운데에 있으면 시작
    let since = 0;
    eye.listen((f) => {
      const near = f && f.fill > 0.24 && Math.abs(f.x - 0.5) < 0.22;
      if (!near) { since = 0; return; }
      since ||= f.t;
      if (f.t - since > 1200 && ctx.alive()) greet();
    });
    for (let i = 0; ctx.alive(); i += 1) {
      const line = C.LINES.idle[i % C.LINES.idle.length];
      if (!(await say(ctx, line, { hold: 2600, pose: ["point", "laugh", "examine", "idle"][i % 4] }))) return;
    }
  }

  // ---------- 2. 인사 ----------
  async function greet() {
    const ctx = enter("greet", 1);
    visitor.no = nextNo();
    sfx("오!", 92, 22);
    if (!(await say(ctx, C.LINES.noticed, { hold: 900, pose: "shock" }))) return;
    if (!(await sayAll(ctx, C.LINES.intro, ["laugh", "point"]))) return;
    if (!eye.ready || params.get("sample") === "1") return useSample();
    capture();
  }

  // ---------- 3. 촬영 ----------
  function capture() {
    const ctx = enter("capture", 1);
    mirror.classList.add("capturing"); mirror.classList.remove("frozen"); chip.textContent = "촬영 중";
    say(ctx, C.LINES.hold, { hold: null, pose: "examine" });
    const light = document.createElement("canvas"); light.width = 48; light.height = 48;
    const lg = light.getContext("2d", { willReadFrequently: true });
    const frames = []; let best = null; let base = null; const smiles = [];
    let phase = "front"; let started = performance.now(); let lastFace = performance.now(); let smileAt = 0;
    let troubleAt = 0; let shown = null; let lit = { ok: true, weight: 1 }; let n = 0; let said3 = 3;
    const trouble = (code) => {
      if (!code) { troubleAt = 0; if (shown) { shown = null; say(ctx, C.LINES.hold, { hold: null, pose: "examine" }); } return; }
      troubleAt ||= performance.now();
      if (performance.now() - troubleAt > 900 && shown !== code && C.LINES.trouble[code]) { shown = code; say(ctx, C.LINES.trouble[code], { hold: null, pose: code === "near" ? "shock" : "point" }); }
    };
    // 20초 동안 얼굴이 안 보이면 대기로
    const watchdog = setInterval(() => { if (!ctx.alive()) return clearInterval(watchdog); if (performance.now() - lastFace > 20000) { clearInterval(watchdog); idle(); } }, 1000);
    eye.listen((f) => {
      if (!ctx.alive()) return;
      if (!f) { trouble("none"); mirror.classList.remove("good"); eye.mesh = "soft"; return; }
      lastFace = f.t;
      if (n++ % 6 === 0) lit = lighting(lg, f.raw, f.W);
      if (phase === "front") {
        const relaxed = f.t - started > 12000;
        let v = E.assess(f.raw, RELAX ? {} : f.blend, f.W, f.H, relaxed || RELAX);
        if (v.ok && !lit.ok) v = { ok: false, why: lit.why };
        mirror.classList.toggle("good", v.ok); eye.mesh = v.ok ? "good" : "soft";
        hud.textContent = `좌우 ${((v.pose?.yaw || 0) * 100).toFixed(0)} · 기울기 ${(v.pose?.roll || 0).toFixed(0)}° · 위아래 ${(v.pose?.pitch || 0).toFixed(0)}° · 밝기 ${lit.mean?.toFixed(0) ?? "-"} · 프레임 ${frames.length}/${E.CAPTURE.frames}${relaxed ? " · 완화" : ""}`;
        if (!v.ok) return trouble(v.why);
        trouble(null);
        frames.push({ values: E.measure(E.levelPoints(f.raw, v.pose.roll)), weight: v.weight * (lit.weight || 1) });
        if (!best || v.weight >= best.weight * 0.98) best = { weight: v.weight, shot: snapshot(f) };
        const p = frames.length / E.CAPTURE.frames;
        mirror.style.setProperty("--p", Math.min(1, p) * 0.75);
        const left = Math.ceil((1 - p) * 3);
        if (left < said3 && left > 0) { said3 = left; popCount(left); say(ctx, C.LINES.holding[3 - left], { hold: null, pose: "examine" }); }
        const late = f.t - started > 35000 && frames.length >= 15;
        if (frames.length >= E.CAPTURE.frames || late) {
          base = E.pool(frames); phase = "smile"; smileAt = f.t;
          sfx("좋아!", 30, 30);
          say(ctx, C.LINES.smile, { hold: null, pose: "laugh" });
        }
      } else if (phase === "smile") {
        const smile = ((f.blend.mouthSmileLeft ?? 0) + (f.blend.mouthSmileRight ?? 0)) / 2;
        const pose = E.poseOf(f.raw);
        if ((smile > 0.45 || RELAX) && Math.abs(pose.yaw) < 0.12) smiles.push(E.measure(E.levelPoints(f.raw, pose.roll)).mouthLift);
        mirror.style.setProperty("--p", 0.75 + 0.25 * Math.min(1, smiles.length / 10));
        if (smiles.length >= 10 || f.t - smileAt > 8000) { phase = "done"; finish(); }
      }
    });
    async function finish() {
      clearInterval(watchdog); eye.listen(null);
      const values = { ...base.values };
      if (smiles.length >= 5) values.smileLift = E.weightedMedian(smiles.map((v) => [v, 1])) - values.mouthLift;
      Object.assign(visitor, { values, spread: base.spread, shot: best.shot });
      flash.classList.remove("go"); void flash.offsetWidth; flash.classList.add("go");
      sfx("찰칵!", 30, 30);
      if (!(await say(ctx, smiles.length >= 5 ? C.LINES.smiled : C.LINES.snap, { hold: 900, pose: "laugh" }))) return;
      measure();
    }
  }
  function popCount(n) { count.textContent = String(n); count.classList.remove("pop"); void count.offsetWidth; count.classList.add("pop"); }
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
  function useSample() {
    const seed = Math.floor(Math.random() * 1e6) + 1; const W = 1280; const H = 720;
    const raw = E.pointsFromNamed(E.sampleLandmarks(seed, W / H), W, H);
    const values = E.measure(E.levelPoints(raw, E.poseOf(raw).roll));
    values.smileLift = 4 + ((seed % 7) - 3) * 0.9;
    visitor.no ||= nextNo();
    Object.assign(visitor, { values, spread: {}, shot: { image: null, W, H, landmarks: null, points: raw } });
    showToast("예시 얼굴로 진행해요");
    measure();
  }

  // ---------- 그림 도구 ----------
  function cropOf(shot, S) {
    const p = shot.points;
    const cx = (p.faceLeft.x + p.faceRight.x) / 2; const cy = (p.meshTop.y + p.chin.y) / 2 - (p.chin.y - p.meshTop.y) * 0.05;
    const size = Math.max(p.faceRight.x - p.faceLeft.x, p.chin.y - p.meshTop.y) * 1.55;
    const sx = cx - size / 2; const sy = cy - size / 2;
    return { sx, sy, size, S, map: (q) => ({ x: (1 - (q.x - sx) / size) * S, y: ((q.y - sy) / size) * S }) };
  }
  function drawShot(g, shot, crop, { dim = 0.2, mesh = 0 } = {}) {
    const S = crop.S;
    g.save(); g.clearRect(0, 0, S, S);
    if (shot.image) { g.translate(S, 0); g.scale(-1, 1); g.drawImage(shot.image, crop.sx, crop.sy, crop.size, crop.size, 0, 0, S, S); g.setTransform(1, 0, 0, 1, 0, 0); } else drawSketch(g, shot, crop);
    g.fillStyle = `rgba(12,12,20,${dim})`; g.fillRect(0, 0, S, S);
    const vision = eye.vision();
    if (mesh > 0 && shot.landmarks && vision) {
      g.strokeStyle = `rgba(245,197,66,${0.5 * mesh})`; g.lineWidth = S / 900; g.beginPath();
      for (const { start, end } of vision.FaceLandmarker.FACE_LANDMARKS_TESSELATION) {
        const a = crop.map({ x: shot.landmarks[start].x * shot.W, y: shot.landmarks[start].y * shot.H });
        const b = crop.map({ x: shot.landmarks[end].x * shot.W, y: shot.landmarks[end].y * shot.H });
        g.moveTo(a.x, a.y); g.lineTo(b.x, b.y);
      }
      g.stroke();
    } else if (mesh > 0) {
      g.fillStyle = `rgba(245,197,66,${mesh})`;
      for (const q of Object.values(shot.points)) { const a = crop.map(q); g.beginPath(); g.arc(a.x, a.y, S / 220, 0, 7); g.fill(); }
    }
    g.restore();
  }
  function drawSketch(g, shot, crop) {
    const S = crop.S; const P = (k) => crop.map(shot.points[k]);
    const grd = g.createRadialGradient(S / 2, S / 2, 10, S / 2, S / 2, S * 0.7); grd.addColorStop(0, "#3c415c"); grd.addColorStop(1, "#15172a");
    g.fillStyle = grd; g.fillRect(0, 0, S, S);
    const ring = ["meshTop", "foreheadRight", "templeRight", "faceRight", "cheekRight", "jawRight", "chinRight", "chin", "chinLeft", "jawLeft", "cheekLeft", "faceLeft", "templeLeft", "foreheadLeft"].map(P);
    g.fillStyle = "#f1c9a5"; g.strokeStyle = "#111"; g.lineWidth = S / 150; g.beginPath();
    ring.forEach((q, i) => { const n = ring[(i + 1) % ring.length]; const m = { x: (q.x + n.x) / 2, y: (q.y + n.y) / 2 }; if (!i) g.moveTo(m.x, m.y); else g.quadraticCurveTo(q.x, q.y, m.x, m.y); });
    g.quadraticCurveTo(ring[0].x, ring[0].y, (ring[0].x + ring[1].x) / 2, (ring[0].y + ring[1].y) / 2); g.closePath(); g.fill(); g.stroke();
    g.lineCap = "round";
    const line = (...ks) => { g.beginPath(); ks.map(P).forEach((q, i) => (i ? g.lineTo(q.x, q.y) : g.moveTo(q.x, q.y))); g.stroke(); };
    g.lineWidth = S / 110; line("browLeftInner", "browLeftTop", "browLeftOuter"); line("browRightInner", "browRightTop", "browRightOuter");
    g.lineWidth = S / 180;
    for (const s of ["Left", "Right"]) { const o = P(`eye${s}Outer`); const i = P(`eye${s}Inner`); const tp = P(`eye${s}Top`); const b = P(`eye${s}Bottom`); g.beginPath(); g.moveTo(o.x, o.y); g.quadraticCurveTo(tp.x, tp.y - (b.y - tp.y), i.x, i.y); g.quadraticCurveTo(b.x, b.y + (b.y - tp.y) * 0.6, o.x, o.y); g.stroke(); g.fillStyle = "#111"; g.beginPath(); g.arc((o.x + i.x) / 2, (tp.y + b.y) / 2, S / 120, 0, 7); g.fill(); }
    line("glabella", "noseTip", "noseBase"); line("noseLeft", "noseBase", "noseRight");
    const ml = P("mouthLeft"); const mr = P("mouthRight"); const ul = P("upperLip"); const ll = P("lowerLip");
    g.fillStyle = "#c2485a"; g.beginPath(); g.moveTo(ml.x, ml.y); g.quadraticCurveTo(ul.x, ul.y - S / 70, mr.x, mr.y); g.quadraticCurveTo(ll.x, ll.y + S / 55, ml.x, ml.y); g.fill(); g.stroke();
    g.fillStyle = "rgba(255,255,255,.8)"; g.font = `${S / 34}px 'Gowun Dodum', sans-serif`; g.textAlign = "right"; g.fillText("예시 얼굴", S - S / 30, S - S / 30); g.textAlign = "left";
  }
  function seg(g, a, b, t, color = "#f5c542", w = 6) {
    if (t <= 0) return;
    const x = a.x + (b.x - a.x) * t; const y = a.y + (b.y - a.y) * t;
    g.save(); g.lineCap = "round";
    g.strokeStyle = "#111"; g.lineWidth = w + 6; g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(x, y); g.stroke();
    g.strokeStyle = color; g.lineWidth = w; g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(x, y); g.stroke();
    for (const q of t >= 1 ? [a, b] : [a]) { g.fillStyle = color; g.beginPath(); g.arc(q.x, q.y, w + 3, 0, 7); g.fill(); g.lineWidth = 3; g.strokeStyle = "#111"; g.stroke(); }
    g.restore();
  }
  function tag(g, text, x, y, t = 1, color = "#fff") {
    if (t < 0.55 || !text) return;
    g.save(); g.globalAlpha = Math.min(1, (t - 0.55) / 0.3);
    g.font = "36px 'Black Han Sans', sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
    const w = g.measureText(text).width + 30;
    x = Math.max(w / 2 + 10, Math.min(g.canvas.width - w / 2 - 10, x));
    g.fillStyle = "#111"; g.beginPath(); g.roundRect(x - w / 2, y - 27, w, 54, 14); g.fill();
    g.fillStyle = color; g.fillText(text, x, y + 2); g.restore();
  }
  const fx = (v, d = 1) => (Number.isFinite(v) ? v.toFixed(d) : "-");
  function linesFor(key, P, v) {
    const L = (a, b, text, color) => ({ a: P(a), b: P(b), text, color });
    const vert = (top, bottom, x, text, color) => ({ a: { x, y: P(top).y }, b: { x, y: P(bottom).y }, text, color });
    const midX = (P("faceLeft").x + P("faceRight").x) / 2;
    const M = {
      faceRatio: [L("faceLeft", "faceRight", `폭 ${fx(v.faceRatio)}%`), vert("meshTop", "chin", midX, "길이", "#ffd8a8")],
      jawCheek: [L("faceLeft", "faceRight", "얼굴 폭", "#ffd8a8"), L("jawLeft", "jawRight", `턱 ${fx(v.jawCheek)}%`)],
      foreheadFace: [L("foreheadLeft", "foreheadRight", `이마 ${fx(v.foreheadFace)}%`), L("faceLeft", "faceRight", "얼굴 폭", "#ffd8a8")],
      eyeSize: [L("eyeLeftOuter", "eyeLeftInner", ""), L("eyeRightInner", "eyeRightOuter", `눈 ${fx(v.eyeSize)}%`), L("faceLeft", "faceRight", "얼굴 폭", "#ffd8a8")],
      eyeGap: [L("eyeLeftInner", "eyeRightInner", `${fx(v.eyeGap, 2)}배`), L("eyeLeftOuter", "eyeLeftInner", "", "#ffd8a8"), L("eyeRightInner", "eyeRightOuter", "", "#ffd8a8")],
      eyeTilt: [L("eyeLeftInner", "eyeLeftOuter", ""), L("eyeRightInner", "eyeRightOuter", `${fx(v.eyeTilt)}°`)],
      noseWidth: [L("noseLeft", "noseRight", `코 ${fx(v.noseWidth)}%`), L("faceLeft", "faceRight", "얼굴 폭", "#ffd8a8")],
      mouthFace: [L("mouthLeft", "mouthRight", `입 ${fx(v.mouthFace)}%`), L("faceLeft", "faceRight", "얼굴 폭", "#ffd8a8")],
      lipFull: [L("upperLip", "upperLipInner", ""), L("lowerLipInner", "lowerLip", `입술 ${fx(v.lipFull)}%`), L("mouthLeft", "mouthRight", "", "#ffd8a8")],
      mouthLift: [L("mouthLeft", "mouthRight", `입꼬리 ${fx(v.mouthLift)}%`)],
      philtrumLower: [L("noseBase", "upperLip", `인중 ${fx(v.philtrumLower)}%`), L("upperLip", "chin", "", "#ffd8a8")],
      chinWidth: [L("chinLeft", "chinRight", `턱끝 ${fx(v.chinWidth)}%`), L("jawLeft", "jawRight", "턱 폭", "#ffd8a8")],
      symmetry: [L("glabella", "chin", `균형 ${fx(v.symmetry, 0)}점`, "#e599f7")],
      smileLift: [L("mouthLeft", "mouthRight", `웃음 +${fx(v.smileLift)}%p`)],
    };
    return M[key] || [];
  }
  /** 거울에 사진을 띄우고 draw(g, P, t)를 1초 남짓 애니메이션 */
  function onMirror(draw, ms = 1100, { mesh = 0, dim = 0.25 } = {}) {
    const g = photo.getContext("2d"); const crop = cropOf(visitor.shot, 1000); const P = (k) => crop.map(visitor.shot.points[k]);
    mirror.classList.add("frozen"); mirror.classList.remove("capturing", "good");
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

  // ---------- 4. 측정 ----------
  async function measure() {
    const ctx = enter("measure", 2);
    chip.textContent = "측정 중";
    const v = visitor.values;
    const rows = h("div", "rows");
    paper(h("div", "log", h("h3", "", "測定 記錄"), h("div", "sub", `측정 기록지 · 제 ${pad(visitor.no)}호 손님`), rows));
    const row = (name, value, note) => { rows.append(h("div", "row", (() => { const d = h("span", "", name); if (note) d.append(h("small", "", note)); return d; })(), h("b", "", value))); rows.scrollTo({ top: rows.scrollHeight, behavior: "smooth" }); };
    const done = [];
    const all = (g, P) => done.forEach((d) => d(g, P, 1));
    const by = (P) => (P("browLeftTop").y + P("browRightTop").y + P("browLeftInner").y + P("browRightInner").y) / 4;
    const S = 1000;
    const hl = (g, y, t, c) => seg(g, { x: 50, y }, { x: S - 50, y }, t, c, 4);
    const steps = [
      { line: C.LINES.measure.mesh, pose: "examine", sfx: "번뜩!", draw: null, rows: () => { row("얼굴 점", `${visitor.shot.landmarks ? visitor.shot.landmarks.length : 48}개`); row("골라 합친 장면", visitor.shot.image ? `${E.CAPTURE.frames}장` : "예시"); } },
      { line: C.LINES.measure.thirds, pose: "point", draw: (g, P, t) => { const b = by(P); hl(g, P("meshTop").y, t, "#fff"); hl(g, b, t, "#f5c542"); hl(g, P("noseTip").y, t, "#f5c542"); hl(g, P("chin").y, t, "#fff"); tag(g, `상 ${fx(v.stopUpper, 0)}`, 110, (P("meshTop").y + b) / 2, t); tag(g, `중 ${fx(v.stopMiddle, 0)}`, 110, (b + P("noseTip").y) / 2, t, "#ffd43b"); tag(g, `하 ${fx(v.stopLower, 0)}`, 110, (P("noseTip").y + P("chin").y) / 2, t, "#ffd43b"); },
        rows: () => row("삼정 (위 : 가운데 : 아래)", `${fx(v.stopUpper, 0)} : ${fx(v.stopMiddle, 0)} : ${fx(v.stopLower, 0)}`, "얼굴 길이를 100으로") },
      { line: C.LINES.measure.eyes, pose: "examine", draw: (g, P, t) => { for (const k of ["faceLeft", "eyeLeftOuter", "eyeLeftInner", "eyeRightInner", "eyeRightOuter", "faceRight"]) { const q = P(k); seg(g, { x: q.x, y: q.y - 130 }, { x: q.x, y: q.y + 130 }, t, "#74c0fc", 3); } tag(g, `눈 사이 ${fx(v.eyeGap, 2)}배`, (P("eyeLeftInner").x + P("eyeRightInner").x) / 2, P("eyeLeftInner").y - 165, t, "#74c0fc"); },
        rows: () => { row("눈 사이 ÷ 눈 길이", `${fx(v.eyeGap, 2)}배`, `보통 ${C.FEATURES.eyeGap.center}배`); row("눈 길이 ÷ 얼굴 폭", `${fx(v.eyeSize)}%`, `보통 ${C.FEATURES.eyeSize.center}%`); } },
      { line: C.LINES.measure.widths, pose: "point", sfx: "슥슥", draw: (g, P, t) => { seg(g, P("foreheadLeft"), P("foreheadRight"), t, "#ffd43b"); seg(g, P("faceLeft"), P("faceRight"), t, "#ff8787"); seg(g, P("jawLeft"), P("jawRight"), t, "#ffd43b"); tag(g, `이마 ${fx(v.foreheadFace, 0)}%`, S / 2, P("foreheadLeft").y - 40, t); tag(g, `턱 ${fx(v.jawCheek, 0)}%`, S / 2, P("jawLeft").y + 44, t); },
        rows: () => { row("이마 폭 ÷ 얼굴 폭", `${fx(v.foreheadFace)}%`, `보통 ${C.FEATURES.foreheadFace.center}%`); row("턱 폭 ÷ 얼굴 폭", `${fx(v.jawCheek)}%`, `보통 ${C.FEATURES.jawCheek.center}%`); row("얼굴 폭 ÷ 길이", `${fx(v.faceRatio)}%`, `보통 ${C.FEATURES.faceRatio.center}%`); } },
      { line: C.LINES.measure.center, pose: "examine", draw: (g, P, t) => { seg(g, P("noseLeft"), P("noseRight"), t, "#69db7c"); seg(g, P("mouthLeft"), P("mouthRight"), t, "#69db7c"); tag(g, `코 ${fx(v.noseWidth)}%`, P("noseRight").x - 150, P("noseLeft").y, t); tag(g, `입 ${fx(v.mouthFace)}%`, P("mouthLeft").x + 140, P("mouthLeft").y + 6, t); },
        rows: () => { row("콧방울 폭 ÷ 얼굴 폭", `${fx(v.noseWidth)}%`, `보통 ${C.FEATURES.noseWidth.center}%`); row("입 폭 ÷ 얼굴 폭", `${fx(v.mouthFace)}%`, `보통 ${C.FEATURES.mouthFace.center}%`); } },
      { line: C.LINES.measure.balance, pose: "point", draw: (g, P, t) => { const a = P("glabella"); seg(g, { x: a.x, y: P("meshTop").y }, P("chin"), t, "#e599f7", 4); tag(g, `균형 ${fx(v.symmetry, 0)}점`, a.x, P("meshTop").y + 46, t, "#e599f7"); },
        rows: () => { row("좌우 균형", `${fx(v.symmetry, 1)}점`, "100점 만점"); if (v.faceWidthMm) row("얼굴 폭 (홍채 지름 11.7mm 기준)", `${fx(v.faceWidthMm / 10)}cm`); if (Number.isFinite(v.smileLift)) row("웃을 때 입꼬리", `+${fx(v.smileLift)}%p`, `보통 +${C.FEATURES.smileLift.center}%p`); } },
    ];
    if (!(await say(ctx, C.LINES.measure.start, { hold: 500, pose: "examine" }))) return;
    for (const s of steps) {
      if (s.sfx) sfx(s.sfx, 30, 22);
      say(ctx, s.line, { hold: null, pose: s.pose });
      const ok = s.draw ? await onMirror((g, P, t) => { all(g, P); s.draw(g, P, t); }, 1300, { mesh: 1 }) : await onMirror(() => {}, 1300, { mesh: (t) => t });
      if (!ok) return;
      if (s.draw) done.push(s.draw);
      s.rows();
      if (!(await ctx.wait(900))) return;
    }
    visitor.reading = E.readFace(visitor.values);
    renderDebug();
    sfx("흠...", 30, 22);
    if (!(await say(ctx, C.LINES.measure.done, { hold: 1300, pose: "think" }))) return;
    read();
  }

  // ---------- 5. 감정 ----------
  function certificate(r) {
    const thumb = h("canvas", ""); thumb.width = 280; thumb.height = 280;
    { const g = thumb.getContext("2d"); drawShot(g, visitor.shot, cropOf(visitor.shot, 280), { dim: 0 }); }
    const typeEl = h("b", "type", h("span", "blank", "")); const traitEl = h("div", "trait", "");
    const item = (id, mark, title) => { const dd = h("dd", "", h("span", "blank", "")); const el = h("div", "item", h("dt", "", h("span", "", mark), title), dd); el.dataset.id = id; return el; };
    const items = [item("form", "一", "타고난 그릇"), item("f0", "二", "부위 감정"), item("f1", "三", "부위 감정"), item("f2", "四", "부위 감정"), item("ask", "五", "특별 감정"), item("rx", "六", "대길의 처방")];
    const seal = h("div", "seal", "大吉");
    const date = new Date().toLocaleDateString("ko-KR");
    const el = h("div", "cert",
      h("header", "", h("div", "no", h("span", "", `제 ${pad(visitor.no)}호`), h("span", "", date)), h("h2", "", "觀相鑑定書"), h("div", "sub", "관 상 감 정 서")),
      h("div", "who", thumb, h("div", "", h("small", "", "한 줄 감정"), typeEl, traitEl)),
      h("dl", "", ...items),
      h("footer", "", h("div", "han", C.CLOSING.han), h("div", "ko", C.CLOSING.meaning), seal));
    paper(el).classList.add("certpaper");
    const set = (id, ...kids) => {
      const it = items.find((x) => x.dataset.id === id); const dd = it.querySelector("dd");
      dd.replaceChildren(...kids); dd.classList.add("filled");
      if (el.scrollHeight > el.clientHeight + 2) el.classList.add("tight");
      items.forEach((x) => x.classList.toggle("hot", x === it));
      it.querySelector("dt").append(h("span", "mini-seal", "印"));
    };
    return {
      setType(t) { typeEl.replaceChildren(h("span", "han", t.han), `${t.title}상`); typeEl.classList.add("filled"); traitEl.textContent = `${t.trait} 얼굴`; traitEl.classList.add("filled"); },
      set,
      title(id, text) { items.find((x) => x.dataset.id === id).querySelector("dt").lastChild.replaceWith(text); },
      seal() { if (el.scrollHeight > el.clientHeight + 2) el.classList.add("tight"); seal.classList.add("on"); items.forEach((x) => x.classList.remove("hot")); },
      el,
    };
  }
  const P_ = (text) => marked(h("p", ""), text);

  async function read() {
    const ctx = enter("read", 3);
    chip.textContent = "감정 중";
    const r = visitor.reading; const v = visitor.values;
    const cert = certificate(r);
    const slam = async () => { await master.slam(); sfx("쾅!", 128, 30); };

    // 동물상
    await onMirror(() => {}, 300, { mesh: 0.6 });
    if (!(await say(ctx, C.LINES.read.typeOpen, { pose: "think", hold: 700 }))) return;
    await slam(); cert.setType(r.type);
    if (!(await say(ctx, E.fill(C.LINES.read.typeIs, { type: r.type.title }), { pose: "laugh" }))) return;
    if (!(await say(ctx, r.type.say, { pose: "point" }))) return;

    // 오행형 + 삼정
    if (r.form) {
      const f = C.OHAENG[r.form.id];
      await onMirror((g, P, t) => { const pts = ["meshTop", "foreheadRight", "faceRight", "jawRight", "chin", "jawLeft", "faceLeft", "foreheadLeft"].map(P); g.save(); g.strokeStyle = f.color; g.lineWidth = 10; g.setLineDash([20, 14]); g.globalAlpha = t; g.beginPath(); pts.forEach((q, i) => (i ? g.lineTo(q.x, q.y) : g.moveTo(q.x, q.y))); g.closePath(); g.stroke(); g.restore(); tag(g, `${f.han} ${f.name}`, 500, P("chin").y + 60, t, "#ffd43b"); }, 1000);
      if (!(await say(ctx, E.fill(C.LINES.read.formOpen, { form: `${f.han}, ${f.name}` }), { pose: "examine" }))) return;
      if (!(await say(ctx, f.say, { pose: "point" }))) return;
      if (r.form.blend && !(await say(ctx, E.fill(C.LINES.read.formBlend, { blend: C.OHAENG[r.form.blend].name }), { pose: "think" }))) return;
    }
    if (r.stop) {
      await onMirror((g, P, t) => {
        const b = (P("browLeftTop").y + P("browRightTop").y) / 2;
        [[P("meshTop").y, b, "#74c0fc", "초년"], [b, P("noseTip").y, "#ffd43b", "중년"], [P("noseTip").y, P("chin").y, "#ff8787", "말년"]].forEach(([a, z, c, name], i) => {
          const tt = Math.max(0, Math.min(1, t * 3 - i)); if (!tt) return;
          g.globalAlpha = 0.25 * tt; g.fillStyle = c; g.fillRect(0, a, 1000, z - a); g.globalAlpha = 1; seg(g, { x: 30, y: a }, { x: 970, y: a }, tt, c, 4); tag(g, name, 500, (a + z) / 2, tt);
        });
      }, 1300);
      for (const [i, l] of r.stop.say.entries()) if (!(await say(ctx, l, { pose: i ? "laugh" : "point" }))) return;
    }
    await slam();
    cert.set("form", P_(`${r.form ? `⟦${C.OHAENG[r.form.id].han} ${C.OHAENG[r.form.id].name}⟧ · ` : ""}${r.stop ? r.stop.note : ""}`));

    // 눈에 띄는 곳 3군데
    if (!(await say(ctx, C.LINES.read.featuresOpen, { pose: "examine", hold: 800 }))) return;
    for (const [i, p] of r.top.entries()) {
      await onMirror((g, P, t) => { linesFor(p.key, P, v).forEach((l, j, arr) => { const tt = Math.max(0, Math.min(1, t * arr.length - j)); seg(g, l.a, l.b, tt, l.color || "#f5c542", 7); tag(g, l.text, (l.a.x + l.b.x) / 2, Math.min(l.a.y, l.b.y) - 44, tt); }); }, 1100);
      sfx(["오호!", "어디 보자", "하나 더!"][i], 30, 22);
      const lines = E.featureLines(p);
      if (!(await say(ctx, lines[0], { pose: "examine" }))) return;
      if (!(await say(ctx, lines[1], { pose: "point" }))) return;
      if (!(await say(ctx, lines[2], { pose: i === 2 ? "laugh" : "idle" }))) return;
      await slam();
      cert.title(`f${i}`, p.part);
      cert.set(`f${i}`, P_(p.body.note.replace(/^([^,]+),/, "⟦$1⟧,")), h("p", "", h("b", "", `${p.shown}`), ` · 백 명 중 ${p.rank}번째`));
    }
    for (let i = r.top.length; i < 3; i++) cert.set(`f${i}`, P_("고르게 자리 잡음"));

    // 질문 하나
    say(ctx, C.LINES.read.askOpen, { hold: null, pose: "point" });
    visitor.question = await choose(ctx, C.QUESTIONS.map((q) => ({ label: q.label, value: q.id, han: q.han })), { idle: 20000, fallback: Math.floor(Math.random() * 3) });
    if (!ctx.alive()) return;
    const q = C.QUESTIONS.find((x) => x.id === visitor.question);
    const ans = E.answer(r, q.id);
    if (!(await say(ctx, `${q.label}요? 좋아요.`, { pose: "laugh", hold: 700 }))) return;
    if (!(await sayAll(ctx, ans.lines, ["think", "point", "examine"]))) return;
    await slam();
    cert.title("ask", q.label);
    cert.set("ask", P_(ans.note));

    // 처방
    if (!(await say(ctx, C.LINES.read.rxOpen, { pose: "think", hold: 800 }))) return;
    if (!(await say(ctx, r.type.rx, { pose: "point" }))) return;
    await slam();
    cert.set("rx", P_(r.type.rx));
    closing(cert);
  }

  // ---------- 6. 마무리 ----------
  async function closing(cert) {
    const ctx = enter("closing", 3);
    const poses = ["idle", "think", "shock", "examine", "point", "laugh", "laugh"];
    for (const [i, l] of C.LINES.closing.entries()) if (!(await say(ctx, l, { pose: poses[i] }))) return;
    sfx("大吉!", 128, 70);
    await master.slam(); cert.seal();
    done(cert);
  }

  // ---------- 7. 발급 ----------
  async function done(cert) {
    const ctx = enter("done", 4);
    chip.textContent = "감정 완료";
    const save = h("button", "choice primary", "감정서 저장");
    const again = h("button", "choice quiet", "처음으로");
    save.addEventListener("click", () => saveCert(cert.el));
    again.addEventListener("click", () => idle());
    after.append(h("div", "row", save, again)); const c = consent(); if (c) after.append(c);
    keys = (k) => { if (k === "Enter") saveCert(cert.el); };
    say(ctx, C.LINES.bye, { hold: null, pose: "laugh" });
    // 손님이 떠나고 15초 지나거나, 60초가 지나면 대기로
    let goneSince = 0; const begun = performance.now();
    eye.listen((f) => { if (!ctx.alive()) return; if (f) goneSince = 0; else goneSince ||= performance.now(); });
    while (await ctx.wait(1000)) {
      const now = performance.now();
      if ((goneSince && now - goneSince > 15000) || now - begun > 60000) return idle();
    }
  }
  async function saveCert(el) {
    if (typeof html2canvas !== "function") return showToast("저장 기능을 불러오지 못했어요. 휴대폰으로 찍어 가세요.");
    try {
      const canvas = await html2canvas(el.closest(".paper"), { backgroundColor: "#fbf5e6", scale: 2 });
      const a = document.createElement("a"); a.download = `관상감정서_${pad(visitor.no)}.png`; a.href = canvas.toDataURL("image/png"); a.click();
      showToast("감정서를 저장했어요");
    } catch (e) { console.error(e); showToast("저장하지 못했어요. 휴대폰으로 찍어 가세요."); }
  }

  // ---------- 관람객 기준값 (동의한 사람만, 사진 없이 숫자만) ----------
  const NORM_KEY = "daegil-norms-v1"; const NORM_MIN = 30;
  const BASE = Object.fromEntries(Object.entries(C.FEATURES).map(([k, f]) => [k, { center: f.center, scale: f.scale }]));
  function loadNorms() { try { return JSON.parse(localStorage.getItem(NORM_KEY) || "[]"); } catch { return []; } }
  function applyNorms() {
    const rows = loadNorms();
    for (const [k, f] of Object.entries(C.FEATURES)) {
      const vals = rows.map((r) => r[k]).filter(Number.isFinite).sort((a, b) => a - b);
      if (vals.length < NORM_MIN || params.get("norms") === "base") { Object.assign(f, BASE[k]); continue; }
      const q = (p) => vals[Math.min(vals.length - 1, Math.floor(p * vals.length))];
      const sd = Math.max((q(0.75) - q(0.25)) / 1.349, BASE[k].scale * 0.5);
      const w = vals.length / (vals.length + 50);
      f.center = BASE[k].center * (1 - w) + q(0.5) * w; f.scale = BASE[k].scale * (1 - w) + sd * w;
    }
    return rows.length;
  }
  function consent() {
    if (!visitor.shot?.image) return null;
    const box = h("div", "consent", h("span", "", "사진 없이 비율 숫자만 남겨서, 다음 손님 측정을 더 정확하게 만들까요?"));
    const yes = h("button", "", "숫자만 보태기");
    yes.addEventListener("click", () => {
      const keep = Object.fromEntries([...Object.keys(C.FEATURES), "stopUpper", "stopMiddle", "stopLower"].filter((k) => Number.isFinite(visitor.values[k])).map((k) => [k, +visitor.values[k].toFixed(4)]));
      keep.d = new Date().toISOString().slice(0, 10);
      let n = 0; try { const rows = loadNorms(); rows.push(keep); localStorage.setItem(NORM_KEY, JSON.stringify(rows)); n = rows.length; } catch { /* 저장 못 함 */ }
      box.className = "consent done"; box.replaceChildren(`고마워요! 지금까지 ${n}명이 숫자를 보탰어요.`);
    });
    box.append(yes);
    return box;
  }
  function exportNorms() {
    const rows = loadNorms();
    const a = document.createElement("a"); a.download = `daegil-norms-${rows.length}.json`;
    a.href = URL.createObjectURL(new Blob([JSON.stringify(rows, null, 1)], { type: "application/json" })); a.click();
    showToast(`관람객 숫자 ${rows.length}명분을 내보냈어요`);
  }
  function renderDebug() {
    const v = visitor.values; if (!v) return; const r = visitor.reading;
    debug.textContent = [...Object.keys(C.FEATURES).map((k) => `${k.padEnd(14)} ${fx(v[k], 3).padStart(8)}  z ${fx(E.zOf(k, v[k]), 2).padStart(6)}  ±${fx(visitor.spread?.[k], 3)}`),
      `삼정 ${fx(v.stopUpper)} : ${fx(v.stopMiddle)} : ${fx(v.stopLower)}`, r ? `오행 ${r.form?.id} ${r.form?.blend ?? ""} · 삼정 ${r.stop?.state} · ${r.type.title}` : "",
      r ? `성향 ${Object.entries(r.type.axes).map(([a, s]) => `${a} ${s.toFixed(2)}`).join(" ")}` : ""].join("\n");
  }

  // ---------- 시작 ----------
  function fit() { document.documentElement.style.fontSize = `${Math.min(innerWidth / 192, innerHeight / 108)}px`; }
  addEventListener("resize", fit); fit();
  addEventListener("keydown", (e) => {
    if (e.repeat) return;
    const k = e.key;
    if (e.target.closest?.("button") && (k === " " || k === "Enter")) return;
    if (k === "Escape") return idle();
    if (k === "d" || k === "D" || k === "ㅇ") return void document.body.classList.toggle("debug");
    if (k === "m" || k === "M" || k === "ㅡ") { voiceOn = !voiceOn; if (!voiceOn) speechSynthesis?.cancel(); return showToast(voiceOn ? "목소리를 켰어요" : "목소리를 껐어요"); }
    if ((k === "N" || k === "ㅜ") && e.shiftKey) return exportNorms();
    if ((k === "s" || k === "S" || k === "ㄴ") && ["idle", "greet", "capture"].includes(scene)) return useSample();
    if (k === " ") e.preventDefault();
    if ((k === " " || k === "Enter") && !["idle", "done"].includes(scene) && !choices.childElementCount) return skip();
    keys(k);
  });
  addEventListener("click", (e) => { if (e.detail > 0) e.target.closest?.("button")?.blur(); });
  const normCount = applyNorms();
  window.__daegil = { visitor, E, C, eye };
  idle();
  if (params.get("sample") === "1") { msg.hidden = true; }
  else eye.start().then(() => { msg.hidden = true; if (normCount) showToast(`관람객 기준값 ${normCount}명분${normCount >= NORM_MIN ? " 적용 중" : `, ${NORM_MIN}명부터 적용`}`); })
    .catch((e) => { console.error(e); eye.error = e; msg.textContent = "카메라를 켤 수 없어요. 주소창의 카메라 권한을 허용하고 새로고침해 주세요. (S 키: 예시 얼굴)"; if (scene === "idle") say(enter("idle", 0), C.LINES.noCam, { hold: null, pose: "shock" }).then(() => { intakeCard(); }); });
})();
