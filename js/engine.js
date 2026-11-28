// 대길 관상 감정소 · 측정과 해석 엔진 (카메라 없이 테스트할 수 있는 순수 함수들)
//
//  1. getPoints      MediaPipe 478점 중 필요한 점을 픽셀 좌표로
//  2. poseOf         고개 각도(좌우 돌림, 위아래, 기울기)를 추정해 쓸 수 있는 프레임만 거름
//  3. levelPoints    고개 기울기(roll)를 펴서 수평을 맞춤
//  4. measure        얼굴 비율 20여 개 계산 (참고 프로젝트 features.js와 같은 정의)
//  5. pool           여러 프레임의 가중 중앙값으로 흔들림 제거
//  6. readFace       비율 → 기준 대비 z점수·백분위 → 부위 풀이, 오행형, 삼정, 성향 유형, 시기, 처방
(function (root) {
  "use strict";
  const C = (root.DG && root.DG.content) || (typeof require === "function" ? require("./content.js") : null);

  const LM = {
    meshTop: 10, glabella: 168, chin: 152, faceLeft: 234, faceRight: 454, templeLeft: 127, templeRight: 356,
    cheekLeft: 93, cheekRight: 323, jawLeft: 172, jawRight: 397, foreheadLeft: 54, foreheadRight: 284,
    eyeLeftOuter: 33, eyeLeftInner: 133, eyeLeftTop: 159, eyeLeftBottom: 145,
    eyeRightInner: 362, eyeRightOuter: 263, eyeRightTop: 386, eyeRightBottom: 374,
    noseTip: 1, noseBase: 2, noseLeft: 98, noseRight: 327, upperLip: 0, lowerLip: 17, upperLipInner: 13, lowerLipInner: 14,
    mouthLeft: 61, mouthRight: 291, browLeftOuter: 70, browLeftInner: 107, browLeftTop: 105,
    browRightOuter: 300, browRightInner: 336, browRightTop: 334, chinLeft: 176, chinRight: 400,
    irisLeftA: 469, irisLeftB: 471, irisRightA: 474, irisRightB: 476,
  };
  const IRIS_MM = 11.7;
  const finite = Number.isFinite;
  const mean = (...v) => { const f = v.flat().filter(finite); return f.length ? f.reduce((a, b) => a + b, 0) / f.length : NaN; };
  const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
  const H = (a, b) => Math.abs(a.x - b.x);
  const V = (a, b) => Math.abs(a.y - b.y);
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const DEG = 180 / Math.PI;

  function getPoints(landmarks, w, h) {
    const p = {};
    for (const [name, i] of Object.entries(LM)) {
      const q = landmarks[i];
      if (q) p[name] = { x: q.x * w, y: q.y * h, z: (q.z || 0) * w };
    }
    return p;
  }

  /** yaw: 코끝이 얼굴 가운데서 벗어난 정도(0 = 정면, ±0.5 = 옆), roll·pitch는 도(°). */
  function poseOf(p) {
    const roll = Math.atan2(p.eyeRightOuter.y - p.eyeLeftOuter.y, p.eyeRightOuter.x - p.eyeLeftOuter.x) * DEG;
    const span = p.faceRight.x - p.faceLeft.x;
    const yaw = span ? (p.noseTip.x - p.faceLeft.x) / span - 0.5 : 0;
    const up = { y: p.meshTop.y - p.chin.y, z: p.meshTop.z - p.chin.z };
    const pitch = Math.atan2(up.z, -up.y) * DEG;
    return { roll, yaw, pitch };
  }

  /** 두 눈을 잇는 선이 수평이 되도록 모든 점을 돌림. */
  function levelPoints(p, rollDeg) {
    const r = -rollDeg / DEG;
    const c = mean(p.eyeLeftOuter.x, p.eyeRightOuter.x);
    const d = mean(p.eyeLeftOuter.y, p.eyeRightOuter.y);
    const cos = Math.cos(r); const sin = Math.sin(r);
    const out = {};
    for (const [k, q] of Object.entries(p)) {
      const x = q.x - c; const y = q.y - d;
      out[k] = { x: c + x * cos - y * sin, y: d + x * sin + y * cos, z: q.z };
    }
    return out;
  }

  const tilt = (outer, inner) => Math.atan2(inner.y - outer.y, Math.abs(inner.x - outer.x)) * DEG;

  function symmetryScore(p, faceW, faceH, lw, rw) {
    const mid = mean(p.faceLeft.x, p.faceRight.x);
    const lc = { x: mean(p.eyeLeftOuter.x, p.eyeLeftInner.x), y: mean(p.eyeLeftOuter.y, p.eyeLeftInner.y) };
    const rc = { x: mean(p.eyeRightOuter.x, p.eyeRightInner.x), y: mean(p.eyeRightOuter.y, p.eyeRightInner.y) };
    const eyeW = Math.abs(lw - rw) / Math.max(1, mean(lw, rw));
    const eyeL = Math.abs(lc.y - rc.y) / faceH;
    const nose = Math.abs(p.noseTip.x - mid) / faceW;
    const mouth = Math.abs(mean(p.mouthLeft.x, p.mouthRight.x) - mid) / faceW;
    const chin = Math.abs(p.chin.x - mid) / faceW;
    const cheek = Math.abs(dist(p.cheekLeft, p.noseTip) - dist(p.cheekRight, p.noseTip)) / faceW;
    const penalty = eyeW * 0.22 + eyeL * 2.4 * 0.16 + nose * 2.8 * 0.19 + mouth * 2.5 * 0.16 + chin * 2.5 * 0.14 + cheek * 1.8 * 0.13;
    return clamp(100 - penalty * 100, 0, 100);
  }

  /** 한 프레임의 모든 비율. 단위는 content.js의 FEATURES와 같음. */
  function measure(p) {
    const faceH = V(p.meshTop, p.chin);
    const faceW = H(p.faceLeft, p.faceRight);
    const jawW = H(p.jawLeft, p.jawRight);
    const lw = H(p.eyeLeftOuter, p.eyeLeftInner);
    const rw = H(p.eyeRightInner, p.eyeRightOuter);
    const eyeW = mean(lw, rw);
    const noseW = H(p.noseLeft, p.noseRight);
    const mouthW = H(p.mouthLeft, p.mouthRight);
    const eyeGapPx = H(p.eyeLeftInner, p.eyeRightInner);
    const lowerPx = V(p.noseBase, p.chin);
    const browY = mean(["browLeftOuter", "browLeftInner", "browLeftTop", "browRightOuter", "browRightInner", "browRightTop"].map((k) => p[k].y));
    const total = p.chin.y - p.meshTop.y;
    const v = {
      faceRatio: (faceW / faceH) * 100,
      jawCheek: (jawW / faceW) * 100,
      foreheadFace: (H(p.foreheadLeft, p.foreheadRight) / faceW) * 100,
      eyeSize: (eyeW / faceW) * 100,
      eyeGap: eyeGapPx / eyeW,
      eyeTilt: mean(tilt(p.eyeLeftOuter, p.eyeLeftInner), tilt(p.eyeRightOuter, p.eyeRightInner)),
      eyeOpen: mean(V(p.eyeLeftTop, p.eyeLeftBottom) / lw, V(p.eyeRightTop, p.eyeRightBottom) / rw),
      eyeAsym: (Math.abs(lw - rw) / eyeW) * 100,
      noseWidth: (noseW / faceW) * 100,
      mouthFace: (mouthW / faceW) * 100,
      lipFull: ((V(p.upperLip, p.upperLipInner) + V(p.lowerLipInner, p.lowerLip)) / mouthW) * 100,
      mouthLift: ((mean(p.upperLip.y, p.lowerLip.y) - mean(p.mouthLeft.y, p.mouthRight.y)) / mouthW) * 100,
      philtrumLower: (V(p.noseBase, p.upperLip) / Math.max(1, lowerPx)) * 100,
      chinWidth: (H(p.chinLeft, p.chinRight) / jawW) * 100,
      symmetry: symmetryScore(p, faceW, faceH, lw, rw),
      fwhr: faceW / Math.max(1e-6, V(p.glabella, p.upperLip)),
      // 삼정: 머리선 대신 메시 윗끝을 쓰므로 상정은 실제보다 짧게 나옵니다(판정에는 중정·하정만 사용).
      stopUpper: ((browY - p.meshTop.y) / total) * 100,
      stopMiddle: ((p.noseTip.y - browY) / total) * 100,
      stopLower: ((p.chin.y - p.noseTip.y) / total) * 100,
      // 오안: 얼굴 가로를 다섯 칸으로 (왼쪽 여백, 왼눈, 미간, 오른눈, 오른쪽 여백), 눈 길이 기준 배수
      fiveL: H(p.faceLeft, p.eyeLeftOuter) / eyeW,
      fiveR: H(p.eyeRightOuter, p.faceRight) / eyeW,
    };
    if (p.irisLeftA && p.irisRightA) {
      const iris = mean(H(p.irisLeftA, p.irisLeftB), H(p.irisRightA, p.irisRightB));
      if (iris > 0) {
        const mm = IRIS_MM / iris;
        Object.assign(v, { faceWidthMm: faceW * mm, faceHeightMm: faceH * mm, eyeWidthMm: eyeW * mm, noseWidthMm: noseW * mm, mouthWidthMm: mouthW * mm });
      }
    }
    return v;
  }

  // ---------- 촬영 판정 ----------
  const CAPTURE = { minFill: 0.3, maxFill: 0.86, maxCenter: 0.2, maxYaw: 0.075, maxPitch: 16, maxRoll: 18, smile: 0.35, jaw: 0.15, blink: 0.5, frames: 45 };

  /** 이 프레임을 쓸 수 있나? relaxed: 오래 걸리면 위아래 각도 검사를 끔. */
  function assess(p, blend, w, h, relaxed = false) {
    const fill = V(p.meshTop, p.chin) / h;
    if (fill < CAPTURE.minFill) return { ok: false, why: "far" };
    if (fill > CAPTURE.maxFill) return { ok: false, why: "near" };
    if (Math.abs(p.noseTip.x / w - 0.5) > CAPTURE.maxCenter || Math.abs(p.noseTip.y / h - 0.5) > 0.3) return { ok: false, why: "center" };
    const pose = poseOf(p);
    if (Math.abs(pose.yaw) > CAPTURE.maxYaw * (relaxed ? 1.4 : 1)) return { ok: false, why: "yaw", pose };
    if (!relaxed && Math.abs(pose.pitch) > CAPTURE.maxPitch) return { ok: false, why: "pitch", pose };
    if (Math.abs(pose.roll) > CAPTURE.maxRoll) return { ok: false, why: "roll", pose };
    const b = blend || {};
    const smile = mean(b.mouthSmileLeft ?? 0, b.mouthSmileRight ?? 0);
    const blink = mean(b.eyeBlinkLeft ?? 0, b.eyeBlinkRight ?? 0);
    if (blink > CAPTURE.blink) return { ok: false, why: null, pose };
    if (smile > CAPTURE.smile) return { ok: false, why: "smile", pose };
    if ((b.jawOpen ?? 0) > CAPTURE.jaw) return { ok: false, why: "mouth", pose };
    const weight = clamp(1 - Math.abs(pose.yaw) / 0.15) * clamp(1 - Math.abs(pose.roll) / 40) * (1 - 0.5 * smile);
    return { ok: weight > 0.05, why: null, pose, weight, fill };
  }

  function weightedMedian(pairs) {
    const items = pairs.filter(([v, w]) => finite(v) && w > 0).sort((a, b) => a[0] - b[0]);
    if (!items.length) return NaN;
    const total = items.reduce((a, [, w]) => a + w, 0);
    let run = 0;
    for (const [v, w] of items) { run += w; if (run >= total / 2) return v; }
    return items[items.length - 1][0];
  }
  /** frames: [{values, weight}] → 항목별 가중 중앙값 + 흔들림(사분위 범위) */
  function pool(frames) {
    const keys = new Set(frames.flatMap((f) => Object.keys(f.values)));
    const out = {}; const spread = {};
    for (const k of keys) {
      out[k] = weightedMedian(frames.map((f) => [f.values[k], f.weight]));
      const s = frames.map((f) => f.values[k]).filter(finite).sort((a, b) => a - b);
      if (s.length > 4) spread[k] = s[Math.floor(s.length * 0.75)] - s[Math.floor(s.length * 0.25)];
    }
    return { values: out, spread };
  }

  // ---------- 해석 ----------
  const zOf = (key, v) => { const f = C.FEATURES[key]; return f && finite(v) ? (v - f.center) / f.scale : NaN; };
  /** 표준정규 누적분포: z점수를 "100명 중 몇 번째"로 바꾸려고 씀 */
  function phi(z) {
    const t = 1 / (1 + 0.2316419 * Math.abs(z));
    const d = 0.3989423 * Math.exp(-z * z / 2);
    const p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
    return z > 0 ? 1 - p : p;
  }
  const SIDE_AT = 0.6; // 이만큼(사람 사이 차이 0.6칸) 벗어나야 "크다/작다"로 읽음

  // 단위를 소리 내 읽을 때의 마지막 글자 (조사 고르기용)
  const UNIT_SOUND = { "%": "트", "배": "배", "°": "도", "점": "점", "%p": "트" };
  function fmt(key, v) {
    const f = C.FEATURES[key];
    if (!finite(v)) return "-";
    return `${v.toFixed(f ? f.digits : 1)}${f ? f.unit : ""}`;
  }
  /** "18.8%" 뒤에 붙일 조사: 퍼센트 → 예요, 점 → 이에요 */
  function copula(key) {
    const u = C.FEATURES[key]?.unit;
    return josa(UNIT_SOUND[u] || "다", "이에요", "예요");
  }

  function readParts(values) {
    const parts = [];
    for (const [key, f] of Object.entries(C.FEATURES)) {
      const v = values[key];
      const z = zOf(key, v);
      if (!finite(z)) continue;
      const dir = z >= SIDE_AT ? "high" : z <= -SIDE_AT ? "low" : "middle";
      const pct = phi(z);
      const rank = Math.max(1, Math.min(50, Math.round((dir === "low" ? pct : 1 - pct) * 100)));
      parts.push({ key, part: f.part, label: f.label, value: v, z, dir, rank, shown: fmt(key, v), typical: fmt(key, f.center), body: dir === "middle" ? null : f[dir], score: Math.abs(z) * f.vis * f.rel });
    }
    return parts.sort((a, b) => b.score - a.score);
  }

  function ohaengOf(values) {
    const R = C.OHAENG_RULES;
    const zR = zOf("faceRatio", values.faceRatio);
    const zJ = zOf("jawCheek", values.jawCheek);
    const zF = zOf("foreheadFace", values.foreheadFace);
    if (![zR, zJ, zF].every(finite)) return null;
    const zC = finite(zOf("chinWidth", values.chinWidth)) ? zOf("chinWidth", values.chinWidth) : 0;
    const zD = (values.foreheadFace - values.jawCheek - R.foreheadOverJaw.center) / R.foreheadOverJaw.scale;
    const scores = { wood: -zR + zD, fire: -zD, metal: zJ + zF, water: zR - zC, earth: R.tuBase - Math.abs(zR) - R.tuDiffWeight * Math.abs(zD) };
    const ranked = Object.entries(scores).sort((a, b) => b[1] - a[1]);
    const blend = ranked[0][1] - ranked[1][1] <= R.mixWithin ? ranked[1][0] : null;
    const lo = ranked[ranked.length - 1][1]; const hi = ranked[0][1];
    const share = Object.fromEntries(Object.entries(scores).map(([k, s]) => [k, hi > lo ? 0.2 + 0.8 * (s - lo) / (hi - lo) : 0.5]));
    return { id: ranked[0][0], blend, scores, share };
  }

  function sanjeongOf(values) {
    const S = C.SANJEONG;
    const m = values.stopMiddle; const l = values.stopLower;
    if (!finite(m) || !finite(l) || m <= 0 || l <= 0) return null;
    const gap = (m - l) / ((m + l) / 2) - S.center;
    const state = Math.abs(gap) <= S.evenWithin ? "even" : gap > 0 ? "middleLong" : "lowerLong";
    return { state, gap, upper: values.stopUpper, middle: m, lower: l, ...S[state] };
  }

  /** 기울어진 부위들의 성향 점수를 더해서 동물상을 정함 */
  function typeOf(parts) {
    const axes = { drive: 0, social: 0, feel: 0, steady: 0 };
    for (const p of parts) {
      if (!p.body) continue;
      const w = Math.min(Math.abs(p.z), 2.5) * C.FEATURES[p.key].rel;
      for (const [a, s] of Object.entries(p.body.axes || {})) axes[a] += s * w;
    }
    const ranked = Object.entries(axes).map(([a, s]) => ({ axis: a, score: s, pole: `${a}${s >= 0 ? "+" : "-"}` })).sort((x, y) => Math.abs(y.score) - Math.abs(x.score));
    const main = C.TYPES[ranked[0].pole];
    const flavor = C.FLAVOR[ranked[1].pole];
    return { axes, ranked, pole: ranked[0].pole, sub: ranked[1].pole, ...main, flavor, title: `${flavor} ${main.animal}` };
  }

  function fill(text, vars) { return text.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m)); }

  /** 전체 감정 결과 */
  function readFace(values) {
    const parts = readParts(values);
    const leaning = parts.filter((p) => p.body);
    const top = leaning.slice(0, 3);
    const form = ohaengOf(values);
    const stop = sanjeongOf(values);
    const type = typeOf(parts);
    const keywords = [...new Set(top.map((p) => p.body.note.split(", ")[1]))].slice(0, 3);
    return { values, parts, leaning, top, form, stop, type, keywords };
  }

  const HIGHLOW = new Set(["symmetry", "mouthLift", "eyeTilt", "smileLift"]);

  /** 부위 하나를 말하는 대사: 생김새 두 문장 + 숫자 근거 한 문장 */
  function featureLines(p) {
    const f = C.FEATURES[p.key];
    const shown = p.key === "symmetry" ? p.value.toFixed(0) + "점" : p.shown;
    const typical = p.key === "symmetry" ? f.center.toFixed(0) + "점" : p.typical;
    let said = f.spoken.replace("{v}", shown);
    // "~의 19.5%" → "~의 19.5%예요" / "기울어 있어" → "기울어 있어요"
    said = /(있어|올라가)$/.test(said) ? `${said}요` : `${said}${copula(p.key)}`;
    const rank = `${said}. 보통 사람은 ${typical}쯤이라, 백 명 중 ⟦${p.rank}번째⟧로 ${HIGHLOW.has(p.key) ? (p.dir === "high" ? "높은" : "낮은") : (p.dir === "high" ? "큰" : "작은")} 편이에요.`;
    return [p.body.say[0], rank, p.body.say[1]];
  }

  /** 질문 하나 더: 대사 몇 문장과 감정서에 적을 한 줄 */
  function answer(r, id) {
    const L = [];
    let note = "";
    if (id === "work") {
      const p = r.leaning.find((x) => x.body.work);
      const nose = r.parts.find((x) => x.key === "noseWidth");
      L.push(`일로 보면 ${r.type.say}`);
      if (p) L.push(`${p.body.name}${josa(p.body.name, "을", "를")} 보니 ⟦${p.body.work}⟧에서 빛나요.`);
      if (nose) L.push(nose.dir === "high" ? "재물 창고인 코가 넉넉해서, ⟦버는 것보다 지키는 데 강해요⟧." : nose.dir === "low" ? "코가 날렵해서 ⟦쓰는 기준만 세우면⟧ 돈이 차곡차곡 쌓여요." : "코가 보통 크기라 ⟦번 만큼 꾸준히⟧ 모이는 흐름이에요.");
      note = p ? `${p.body.work}에서 빛남` : "내 방식이 통하는 자리에서 빛남";
    } else if (id === "love") {
      const p = r.leaning.find((x) => x.body.love);
      L.push(`사람 사이에서는 ⟦${r.type.trait}⟧ 사람이에요.`);
      if (p) L.push(`${p.body.name}${josa(p.body.name, "을", "를")} 보면, 사랑할 때도 ⟦${p.body.love}⟧.`);
      if (r.form) { const helper = C.OHAENG[C.OHAENG[r.form.id].gen]; L.push(`오행으로 보면 손님을 살려 주는 짝은 ⟦${helper.name}⟧, ${helper.look}이에요.`); note = `${helper.name} 얼굴과 서로 살려 주는 궁합`; }
      else note = r.type.trait + " 사람";
    } else {
      L.push(r.type.time);
      if (r.stop) L.push(r.stop.time);
      const later = r.leaning.find((x) => ["jawCheek", "chinWidth", "philtrumLower"].includes(x.key));
      if (later) L.push(`${later.body.name}${josa(later.body.name, "이", "가")} 있으니 ⟦${later.dir === "high" ? "뒤로 갈수록 든든해져요" : "빠르게 기회를 잡을 때 풀려요"}⟧.`);
      note = r.stop ? r.stop.time : r.type.time;
    }
    return { lines: L, note };
  }

  /** 받침에 맞는 조사 */
  function josa(word, withFinal, without) {
    const w = String(word).replace(/[⟦⟧\s)'"]+$/g, "");
    const ch = w[w.length - 1] || "";
    if (/[0-9]/.test(ch)) return "013678".includes(ch) ? withFinal : without;
    const code = ch.charCodeAt(0) - 0xac00;
    if (code < 0 || code > 11171) return withFinal;
    return code % 28 ? withFinal : without;
  }

  // ---------- 예시 얼굴 (카메라 없이 확인용) ----------
  // MediaPipe 표준 얼굴 모델(canonical_face_model.obj, Apache 2.0)의 좌표(cm, y 위쪽)
  const CANON = {
    meshTop: [0, 8.262, 4.482], glabella: [0, 3.271, 5.236], foreheadLeft: [-6.279, 6.615, 1.426], foreheadRight: [6.279, 6.615, 1.426],
    chin: [0, -9.403, 4.264], faceLeft: [-7.664, 0.673, -2.436], faceRight: [7.664, 0.673, -2.436], templeLeft: [-7.743, 2.365, -2.005], templeRight: [7.743, 2.365, -2.005],
    cheekLeft: [-7.542, -1.049, -2.431], cheekRight: [7.542, -1.049, -2.431], jawLeft: [-5.941, -6.224, -0.631], jawRight: [5.941, -6.224, -0.631],
    eyeLeftOuter: [-4.446, 2.664, 3.173], eyeLeftInner: [-1.856, 2.585, 3.758], eyeRightInner: [1.856, 2.585, 3.758], eyeRightOuter: [4.446, 2.664, 3.173],
    noseTip: [0, -1.127, 7.476], noseBase: [0, -2.089, 6.058], noseLeft: [-1.406, -1.714, 5.241], noseRight: [1.406, -1.714, 5.241],
    upperLip: [0, -3.406, 5.98], lowerLip: [0, -5.365, 5.535], mouthLeft: [-2.456, -4.343, 4.284], mouthRight: [2.456, -4.343, 4.284],
    eyeLeftTop: [-3.177, 2.964, 3.877], eyeLeftBottom: [-3.177, 2.294, 3.776], eyeRightTop: [3.177, 2.964, 3.877], eyeRightBottom: [3.177, 2.294, 3.776],
    upperLipInner: [0, -3.994, 5.219], lowerLipInner: [0, -4.542, 5.405],
    browLeftOuter: [-5.721, 4.255, 2.831], browLeftInner: [-1.396, 5.012, 5.316], browLeftTop: [-3.987, 5.109, 4.466],
    browRightOuter: [5.721, 4.255, 2.831], browRightInner: [1.396, 5.012, 5.316], browRightTop: [3.987, 5.109, 4.466],
    chinLeft: [-2.309, -8.974, 3.609], chinRight: [2.309, -8.974, 3.609],
  };
  /** 정규화 좌표(0..1)의 이름 붙은 점들. tweak으로 조금씩 바꿔 매번 다른 예시를 만듦. */
  function sampleLandmarks(seed = 1, aspect = 16 / 9) {
    let s = (seed % 2147483646) + 1;
    const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647 - 0.5; };
    // 표준 모델은 실제 사람 평균과 조금 달라서(코가 좁고 입술이 얇음) 평균 얼굴에 가깝게 고친 뒤 무작위로 흔듭니다.
    const k = { wide: 0.95 * (1 + rnd() * 0.1), jaw: 1.04 * (1 + rnd() * 0.08), fore: 1.045 * (1 + rnd() * 0.05), eye: 1.05 * (1 + rnd() * 0.1), open: 1.2 * (1 + rnd() * 0.4),
      nose: 1.38 * (1 + rnd() * 0.12), mouth: 1.11 * (1 + rnd() * 0.12), lip: 2.6 * (1 + rnd() * 0.4), low: 1 + rnd() * 0.14, chin: 1.07 * (1 + rnd() * 0.06), tilt: 0.16 + rnd() * 0.3 };
    const out = {};
    for (const [name, [x, y, z]] of Object.entries(CANON)) {
      let X = x * k.wide; let Y = y;
      if (/^jaw/.test(name)) X *= k.jaw;
      if (/^chin(Left|Right)/.test(name)) X *= k.jaw * k.chin;
      if (/^forehead/.test(name)) X *= k.fore;
      if (/^eye/.test(name)) {
        { const inner = 1.98; const w = 2.59 * k.eye; const t = (Math.abs(x) - 1.856) / 2.59; X = Math.sign(x) * (inner + t * w); }
        if (/Top/.test(name)) Y = 2.63 + (y - 2.63) * k.open;
        if (/Bottom/.test(name)) Y = 2.63 + (y - 2.63) * k.open;
        if (/Outer/.test(name)) Y += k.tilt;
      }
      if (/^nose(Left|Right)/.test(name)) X *= k.nose;
      if (/^mouth/.test(name)) { X *= k.mouth; Y -= 0.1 + rnd() * 0.15; }
      if (name === "upperLip") Y = -3.45 - 0.35;
      if (name === "upperLipInner") Y = -3.8 - 0.6 * k.lip * 0.5;
      if (name === "lowerLipInner") Y = -4.4;
      if (name === "lowerLip") Y = -4.4 - 0.85 * k.lip * 0.5;
      if (Y < -1.2) Y = -1.2 + (Y + 1.2) * k.low;
      out[name] = { x: 0.5 + X / 44 / aspect, y: 0.47 - Y / 44, z: -z / 44 / aspect };
    }
    for (const [side, a, b] of [["Left", "irisLeftA", "irisLeftB"], ["Right", "irisRightA", "irisRightB"]]) {
      const cx = (out[`eye${side}Outer`].x + out[`eye${side}Inner`].x) / 2; const cy = (out[`eye${side}Top`].y + out[`eye${side}Bottom`].y) / 2;
      out[a] = { x: cx - 0.585 / 44 / aspect, y: cy, z: 0 }; out[b] = { x: cx + 0.585 / 44 / aspect, y: cy, z: 0 };
    }
    return out;
  }
  /** 이름 붙은 정규화 점 → getPoints와 같은 픽셀 점 */
  function pointsFromNamed(named, w, h) {
    return Object.fromEntries(Object.entries(named).map(([k, q]) => [k, { x: q.x * w, y: q.y * h, z: q.z * w }]));
  }

  const api = { LM, CAPTURE, getPoints, poseOf, levelPoints, measure, assess, pool, weightedMedian, zOf, phi, readParts, ohaengOf, sanjeongOf, typeOf, readFace, featureLines, answer, josa, fill, fmt, sampleLandmarks, pointsFromNamed };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.DG = Object.assign(root.DG || {}, { engine: api });
})(typeof window !== "undefined" ? window : globalThis);
