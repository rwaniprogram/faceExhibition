// 오대박의 얼굴 홈쇼핑 LIVE · 방송 대본과 토픽 풀이
// 화면에 나오는 말은 거의 다 이 파일에 있습니다. 짧게! 크게! 웃기게!
//   {name}  손님 이름(안 쓰면 "고객")
//   ⟦강조⟧  말풍선에서 분홍 글씨
// 숫자는 engine.js가 잰 값을 기준값(content.js)과 비교한 "상위 몇 %"입니다. 지어낸 숫자는 없습니다.
(function (root) {
  "use strict";
  const C = (root.DG && root.DG.content) || (typeof require === "function" ? require("./content.js") : null);
  const E = (root.DG && root.DG.engine) || (typeof require === "function" ? require("./engine.js") : null);

  const HOST = "오대박";

  // ---------- 방송 대본 ----------
  const SCRIPT = {
    title: ["오늘의 특가 상품은", "당신 얼굴!"],
    start: "출연하기",
    floats: ["재물운", "연애운", "첫인상", "전성기", "성격", "궁합"],
    notice: "사진은 저장 안 해요. 방송 끝나면 싹 지워져요!",
    hello: ["어서 오세요! ⟦{no}번째⟧ 출연자님!", "오늘 상품은 바로… ⟦당신 얼굴⟧입니다!"],
    askName: "상품명, 그러니까 이름이 뭐예요?",
    namePlaceholder: "이름 (안 써도 돼요)",
    nameOk: "확인",
    nameSkip: "비밀",
    gotName: (n) => `⟦${n}⟧! 이름부터 잘 팔리겠는데요?`,
    noName: "⟦비밀 상품⟧! 신비주의 마케팅, 좋아요!",
    askAge: "실례지만… 몇 년식이세요?",
    ages: ["10대", "20대", "30대", "40대", "50대", "60대+"],
    gotAge: ["연식 좋고요!", "딱 좋은 연식!", "클래식은 영원하죠!"],
    shootIntro: "자, 상품 촬영 들어갑니다!",
    shoot: {
      front: { say: "정면 샷! 편하게 저를 봐요.", cue: "정면" },
      left: { say: "왼쪽 옆태 갑니다!", cue: "← 살짝" },
      right: { say: "이번엔 오른쪽 옆태!", cue: "살짝 →" },
      smile: { say: "메인 컷! ⟦활짝⟧ 웃어요!", cue: "활짝!" },
    },
    nice: ["좋아요!", "캬~ 이 각도!", "팔려요, 팔려!", "완벽!"],
    trouble: {
      none: ["얼굴이 안 보여요!", "얼굴 보여 주기"],
      far: ["조금만 더 가까이!", "더 가까이"],
      near: ["어이쿠, 너무 가까워요!", "살짝 뒤로"],
      center: ["화면 가운데로 와요!", "가운데로"],
      yaw: ["정면을 봐 주세요!", "정면 보기"],
      pitch: ["고개를 똑바로!", "고개 똑바로"],
      roll: ["고개를 바로 세워요!", "고개 바로"],
      smile: ["웃는 건 이따가요! 지금은 무표정!", "무표정"],
      mouth: ["입은 살짝 다물어요!", "입 다물기"],
      blink: ["눈 떠요, 눈!", "눈 뜨기"],
      dark: ["조명 어디 갔어요? 밝은 쪽으로!", "밝은 쪽으로"],
      bright: ["너무 눈부셔요!", "빛 피하기"],
      uneven: ["한쪽만 밝아요! 정면 조명으로!", "조명 고르게"],
    },
    turnMore: "조금만 더 돌려요!",
    ponder: ["상품 검수 들어갑니다!", "얼굴 점 ⟦478개⟧ 확인!", "비율 계산 중…", "어머… 이건…!", "⟦물건⟧이네요!"],
    menuFirst: (n) => `${n}님 얼굴, 뭐부터 소개할까요?`,
    menuMore: ["또 뭐가 궁금해요?", "다음 상품 설명 갈까요?", "아직 안 끝났어요!"],
    enough: "주문 마감!",
    closing: ["주문 마감! ⟦완판⟧입니다!", "근데 비밀 하나 알려 드릴까요?", "얼굴 좋은 건 ⟦마음 좋은 것⟧만 못하대요.", "백범 김구 선생님이 아끼던 말이에요.", "그럼 정품 보증서 나갑니다!"],
    cardTitle: "얼굴 정품 보증서",
    cardFoot: "얼굴 좋은 건 마음 좋은 것만 못하다 · 백범 김구가 아낀 말",
    price: "가격: 측정 불가",
    priceWhy: "너무 귀해서",
    save: "보증서 저장",
    again: "처음으로",
    bye: "출연 감사합니다! 오늘도 ⟦대박⟧ 나세요!",
    noCam: "카메라가 안 켜져요! 카메라를 허락하거나 S 키를 눌러요.",
    ticker: ["☎ 주문 폭주! 상담원 연결 지연 중", "이 얼굴, 지금 아니면 못 봅니다", "무이자 0개월 · 반품 불가 · 평생 보증", "방청객 여러분 박수!", "사진은 저장하지 않습니다"],
  };

  // ---------- 부위별 한마디 ----------
  // [이름, 오대박의 한마디]
  const PITCH = {
    faceRatio: { high: ["넉넉한 얼굴형", "그릇 사이즈 ⟦XL⟧!"], low: ["갸름한 얼굴형", "생각 깊은 ⟦슬림핏⟧!"] },
    jawCheek: { high: ["단단한 턱", "뒷심 옵션 ⟦기본 탑재⟧!"], low: ["갸름한 턱", "순발력 ⟦터보⟧ 장착!"] },
    foreheadFace: { high: ["넓은 이마", "윗사람 복 ⟦무료 증정⟧!"], low: ["아담한 이마", "한 우물 파는 ⟦집중력⟧!"] },
    eyeSize: { high: ["큰 눈", "감정 표현 ⟦풀옵션⟧!"], low: ["깊은 눈", "사람 보는 눈 ⟦고성능⟧!"] },
    eyeGap: { high: ["여유 있는 미간", "마음 그릇 ⟦대용량⟧!"], low: ["모인 두 눈", "집중력 ⟦레이저급⟧!"] },
    eyeTilt: { high: ["올라간 눈꼬리", "승부욕 ⟦터보⟧!"], low: ["순한 눈꼬리", "정 많음 ⟦1+1⟧!"] },
    noseWidth: { high: ["넉넉한 콧방울", "돈 창고 ⟦대형 평수⟧!"], low: ["날렵한 코", "안목 ⟦프리미엄⟧!"] },
    mouthFace: { high: ["시원한 입", "말빨 ⟦무제한 요금제⟧!"], low: ["단정한 입", "말보다 ⟦실속형⟧!"] },
    lipFull: { high: ["도톰한 입술", "애정 표현 ⟦넉넉⟧!"], low: ["단정한 입술", "깔끔 ⟦담백 에디션⟧!"] },
    mouthLift: { high: ["올라간 입꼬리", "복 들어오는 ⟦구조⟧!"], low: ["반듯한 입꼬리", "약속은 ⟦꼭⟧ 지킴!"] },
    philtrumLower: { high: ["긴 인중", "끈기 배터리 ⟦오래가요⟧!"], low: ["짧은 인중", "재치 ⟦고속 충전⟧!"] },
    chinWidth: { high: ["넉넉한 턱끝", "말년 복 ⟦적립형⟧!"], low: ["갸름한 턱끝", "감각 ⟦예민 센서⟧!"] },
    symmetry: { high: ["반듯한 좌우", "흔들림 ⟦방지 기능⟧!"], low: ["개성 있는 좌우", "반전 매력 ⟦2종 세트⟧!"] },
    smileLift: { high: ["활짝 웃는 얼굴", "인기 ⟦폭발 버튼⟧!"], low: ["포커페이스", "속마음 ⟦보안 철저⟧!"] },
  };

  const EMOJI = { 호랑이: "🐯", 학: "🕊️", 강아지: "🐶", 고양이: "🐱", 사슴: "🦌", 부엉이: "🦉", 황소: "🐂", 제비: "🐦" };
  const BEST = { 호랑이: "사슴", 학: "제비", 강아지: "고양이", 고양이: "강아지", 사슴: "황소", 부엉이: "강아지", 황소: "사슴", 제비: "학" };

  // ---------- 토픽 ----------
  const TOPICS = [
    { id: "self", label: "나는 어떤 사람?", icon: "🙋" },
    { id: "money", label: "재물운", icon: "💰" },
    { id: "love", label: "연애운", icon: "💘" },
    { id: "first", label: "첫인상", icon: "👀" },
    { id: "peak", label: "내 전성기", icon: "🚀" },
  ];
  const SETS = {
    self: Object.keys(PITCH),
    money: ["noseWidth", "chinWidth", "foreheadFace", "mouthFace"],
    love: ["lipFull", "eyeSize", "eyeTilt", "smileLift", "eyeGap"],
    first: ["mouthLift", "smileLift", "eyeTilt", "eyeSize", "symmetry"],
    peak: ["philtrumLower", "chinWidth", "foreheadFace", "jawCheek"],
  };

  const finite = Number.isFinite;
  /** 그 방향으로 백 명 중 몇 번째인지 (1~50) */
  const rankOf = (z) => Math.max(1, Math.min(50, Math.round((1 - E.phi(Math.abs(z))) * 100)));

  /** 토픽에서 가장 눈에 띄는 부위 하나 */
  function standout(values, keys, skip = []) {
    let best = null;
    for (const key of keys) {
      if (skip.includes(key) || !PITCH[key]) continue;
      const z = E.zOf(key, values[key]);
      if (!finite(z)) continue;
      const f = C.FEATURES[key];
      const score = Math.abs(z) * f.vis * f.rel;
      if (!best || score > best.score) best = { key, z, score };
    }
    if (!best) return null;
    const dir = best.z >= 0 ? "high" : "low";
    const [tag, pitch] = PITCH[best.key][dir];
    return { ...best, dir, tag, pitch, rank: rankOf(best.z), part: C.FEATURES[best.key].part, body: C.FEATURES[best.key][dir], value: values[best.key] };
  }
  const zz = (values, key) => { const z = E.zOf(key, values[key]); return finite(z) ? Math.max(-3, Math.min(3, z)) : 0; };

  function moneyOf(values) {
    const s = 0.4 * zz(values, "noseWidth") + 0.3 * zz(values, "chinWidth") + 0.15 * zz(values, "foreheadFace") + 0.15 * zz(values, "mouthFace");
    return s > 0.3 ? { name: "돈 창고형", icon: "💰", say: "들어온 돈이 ⟦안 나가는⟧ 구조예요!" }
      : s < -0.3 ? { name: "가치 소비형", icon: "💎", say: "쓸 데만 ⟦확실하게⟧ 쓰는 타입!" }
        : { name: "밸런스형", icon: "⚖️", say: "벌고 쓰는 게 ⟦딱 균형⟧!" };
  }
  function warmthOf(values) {
    const t = 36.5 + 2.2 * zz(values, "mouthLift") + 2.2 * zz(values, "smileLift") - 1.4 * zz(values, "eyeTilt") + 1 * zz(values, "eyeSize");
    const temp = Math.max(31, Math.min(45, t));
    const grade = temp >= 39 ? { name: "핫팩급", icon: "🔥", say: "만나자마자 ⟦훈훈⟧해져요!" }
      : temp >= 35.5 ? { name: "봄날 온도", icon: "☀️", say: "딱 기분 좋은 ⟦봄날⟧ 첫인상!" }
        : { name: "시크 쿨톤", icon: "🧊", say: "처음엔 ⟦시크⟧, 알수록 따뜻!" };
    return { temp, ...grade };
  }
  const PEAKS = { even: [20, 70], middleLong: [35, 52], lowerLong: [50, 75] };
  function peakOf(values, ageBand) {
    const stop = E.sanjeongOf(values);
    const [a, b] = PEAKS[stop ? stop.state : "even"];
    const age = finite(ageBand) ? ageBand + 5 : null;
    let say;
    if (stop?.state === "even") say = "⟦평생 세일⟧! 내내 고르게 풀려요!";
    else if (age == null) say = `${a}세부터 ⟦본방송⟧ 시작!`;
    else if (age < a) say = `⟦D-${a - age}년⟧! 예약 주문 받습니다!`;
    else if (age <= b) say = "⟦지금⟧이 전성기! 생방송 중!";
    else say = "⟦앵콜 방송⟧ 들어갑니다! 2탄 준비!";
    return { from: a, to: b, state: stop ? stop.state : "even", say, label: stop?.state === "even" ? "평생 쭉" : `${a}~${b}세` };
  }

  /** 토픽 하나 풀이: 큰 스티커, 오대박의 말 몇 마디, 화면에 그릴 부위 */
  function topic(r, id, ctx = {}) {
    const v = r.values;
    const used = ctx.used || [];
    const s = standout(v, SETS[id], used) || standout(v, SETS[id]);
    const n = (s && `${s.tag}, ⟦상위 ${s.rank}%⟧!`) || "";
    if (id === "self") {
      const t = r.type;
      return { key: s?.key, sticker: [EMOJI[t.animal] || "⭐", `${t.title}상`], lines: [`이 상품은… ⟦${t.title}상⟧!`, t.say, `대표 옵션은 ${n}`, s?.pitch].filter(Boolean), pose: "cheer" };
    }
    if (id === "money") {
      const m = moneyOf(v);
      return { key: s?.key, sticker: [m.icon, m.name], lines: [`재물운은… ⟦${m.name}⟧!`, m.say, n, s ? `딱 맞는 일: ${s.body.work}` : ""].filter(Boolean), pose: "point" };
    }
    if (id === "love") {
      const mate = BEST[r.type.animal] || "강아지";
      return { key: s?.key, sticker: [EMOJI[mate] || "💘", `궁합 ${mate}상`], lines: [n, s ? s.body.love : "", `궁합 1순위는… ⟦${mate}상⟧!`, `${mate}상 만나면 ⟦할인⟧ 들어갑니다!`].filter(Boolean), pose: "wink" };
    }
    if (id === "first") {
      const w = warmthOf(v);
      return { key: s?.key, sticker: [w.icon, `${w.temp.toFixed(1)}℃`], lines: [`첫인상 온도… ⟦${w.temp.toFixed(1)}도⟧!`, `${w.name}! ${w.say}`, n].filter(Boolean), pose: w.temp >= 39 ? "shock" : "point" };
    }
    if (id === "peak") {
      const p = peakOf(v, ctx.age);
      return { key: s?.key, sticker: ["🚀", p.label], lines: [`전성기는… ⟦${p.label}⟧!`, p.say, n, s?.pitch].filter(Boolean), pose: "cheer" };
    }
    return null;
  }

  /** 보증서에 적을 것 */
  function cardOf(r, ctx = {}) {
    const v = r.values;
    const w = warmthOf(v); const m = moneyOf(v); const p = peakOf(v, ctx.age);
    const tags = [];
    const used = [];
    for (let i = 0; i < 3; i++) { const s = standout(v, SETS.self, used); if (!s) break; used.push(s.key); tags.push(`#${s.tag.replace(/\s/g, "")}`); }
    return {
      product: `${r.type.title}상`, icon: EMOJI[r.type.animal] || "⭐",
      specs: [["재물운", `${m.icon} ${m.name}`], ["연애 궁합", `${EMOJI[BEST[r.type.animal]] || "💘"} ${BEST[r.type.animal] || "강아지"}상`], ["첫인상", `${w.icon} ${w.temp.toFixed(1)}℃`], ["전성기", `🚀 ${p.label}`]],
      tags,
    };
  }

  function fill(text, vars) { return String(text).replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m)); }

  const api = { HOST, SCRIPT, PITCH, TOPICS, SETS, EMOJI, BEST, standout, topic, cardOf, moneyOf, warmthOf, peakOf, rankOf, fill };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.DG = Object.assign(root.DG || {}, { show: api });
})(typeof window !== "undefined" ? window : globalThis);
