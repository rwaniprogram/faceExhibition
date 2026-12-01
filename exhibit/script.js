// Every word the thing in the machine says, in one place. Each line has an id; the voice for it is
// made from this file (tools/voice/export.mjs writes voice/lines.json, tools/voice/make.py speaks it).
// After changing a sentence here, run both tools again, or that line stays silent (its words are
// still shown).
// The voice cannot say what is typed in (a name, a date), so no spoken line contains one; the name
// and the pillars are only written on the screen.
// ARTIFICIAL: every sentence below is written for this exhibition, not taken from a source. Left out
// on purpose: death, illness, children, divorce, money lost for certain.

/** Lines said at fixed moments. */
export const SAY = {
  // the start screen, now and then, once someone is in front of the camera
  near1: "이리 와 보거라...",
  near2: "네 얼굴이... 보이는구나.",
  near3: "가까이... 더 가까이.",
  // the questions
  hello: "왔구나. 오래... 기다렸다.",
  birth: "언제 태어났느냐. 태어난 날에... 이미 다 적혀 있다.",
  hour: "태어난 시는 아느냐. 모르면... 모른다고 해라.",
  gender: "남자냐... 여자냐.",
  name: "이름을 대거라. 적어 둘 것이니.",
  written: "그래... 적었다.",
  face: "이제... 얼굴을 보여 다오.",
  // the capture
  front: "나를... 똑바로 보거라.",
  still: "움직이지 마라. 보고 있다.",
  left: "고개를... 이쪽으로 천천히 돌려라.",
  right: "이번엔... 저쪽이다.",
  back: "다시... 나를 보거라.",
  // when the camera cannot see well (said at most every few seconds)
  none: "얼굴이 안 보인다. 가까이 오너라.",
  far: "멀다... 더 가까이.",
  near: "너무 가깝다. 조금 물러서라.",
  dark: "어둡구나. 빛 쪽으로 오너라.",
  center: "가운데로... 오너라.",
  tilt: "고개를 바로 세워라.",
  noCamera: "거울이 흐리구나... 카메라를 확인해라.",
  // after the capture, while the measurements rise over the face
  measured: "다 보았다. 네 얼굴은 이제... 숫자로 다 남았다.",
  // the questions about the reading
  ask: "무엇이... 제일 궁금하냐.",
  more1: "또 무엇이 궁금하냐.",
  more2: "아직... 남은 게 있느냐.",
  more3: "더 듣고 싶으냐.",
  // the end
  end1: "이제 가거라.",
  end2: "오늘 들은 건... 잊어도 된다.",
  end3: "네 얼굴은... 내가 기억하마.",
  // the couple picture (only when the picture server is set, config.js)
  partner: "너와 맞는 얼굴을... 하나 그려 주랴.",
  partnerShow: "보이느냐. 네 인연의 얼굴이다.",
};

/** What can be asked after the capture. */
export const TOPICS = [
  { id: "self", label: "나는 어떤 사람인가" },
  { id: "money", label: "일과 돈" },
  { id: "love", label: "사랑" },
  { id: "time", label: "나의 때" },
  { id: "bond", label: "나와 맞는 사람" },
];

/** The features read from the face: the measured ratio (measure/calibration.js), what it is called
 *  on the screen, what is said while the camera is still on (live), and one sentence for each
 *  question. `hi` is for a value above the typical face, `lo` below. */
export const FEATURES = [
  {
    key: "upperThird", name: "이마",
    live: { hi: "이마가 넓구나...", lo: "이마가... 좁구나." },
    hi: {
      self: "이마가 넓구나. 생각이 먼저고, 몸은 나중에 따라가는 사람이다.",
      money: "넓은 이마는 윗사람 덕을 본다. 혼자보다 누군가의 밑에서 먼저 큰다.",
      love: "이마가 넓은 사람은 사랑도 머리로 한다. 재다가 놓친 적이 있을 게다.",
      time: "이마는 어린 날의 운이다. 넓은 걸 보니 일찍부터 눈에 띄었겠구나.",
      bond: "너는 말이 통하는 사람한테 끌린다. 얼굴보다 머릿속을 본다.",
    },
    lo: {
      self: "이마가 좁다. 머리로 재기 전에 몸이 먼저 나가는구나.",
      money: "이마가 좁으면 물려받을 건 적다. 대신 제 손으로 번 건 오래 간다.",
      love: "이마가 좁은 사람은 마음이 가면 바로 간다. 그래서 잘 다친다.",
      time: "이마의 운이 좁으니 젊은 날은 고되다. 네 때는... 늦게 온다.",
      bond: "너는 생각 많은 사람을 만나야 한다. 네가 못 보는 걸 봐 줄 사람.",
    },
  },
  {
    key: "eyeTilt", name: "눈꼬리",
    live: { hi: "눈꼬리가... 위로 들렸구나.", lo: "눈꼬리가 처졌구나..." },
    hi: {
      self: "눈꼬리가 위로 들렸구나. 지는 걸 못 참는 눈이다.",
      money: "올라간 눈은 기회를 먼저 본다. 남보다 한발 빠르다.",
      love: "들린 눈꼬리는 먼저 다가가는 쪽이다. 기다리는 걸 못 해.",
      time: "눈에 힘이 있으니 서른 즈음에 한 번 크게 치고 나간다.",
      bond: "너는 너를 받아 주는 사람을 만나야 한다. 둘 다 세면 부딪친다.",
    },
    lo: {
      self: "눈꼬리가 처졌구나. 순해 보여도, 고집은 속에 숨겨 두었어.",
      money: "처진 눈은 사람을 믿는다. 돈은 사람을 통해 들어오고... 사람 때문에 샌다.",
      love: "처진 눈은 정이 많다. 한번 준 마음은 쉽게 못 거둔다.",
      time: "눈이 순하니 서두르지 마라. 마흔 줄에 들어서야 제 자리가 보인다.",
      bond: "너는 너를 끌어 줄 사람한테 기운다. 앞서 걷는 사람.",
    },
  },
  {
    key: "eyeGap", name: "미간",
    live: { hi: "미간이 넓다...", lo: "미간이... 좁구나." },
    hi: {
      self: "미간이 넓다. 속이 넓은 척하지만... 다 기억하고 있지?",
      money: "미간이 넓으면 돈 그릇이 크다. 다만 새는 데도 많다.",
      love: "미간이 넓은 사람은 너그럽다. 그래서 만만하게 보이기도 해.",
      time: "미간은 서른 전후의 운이다. 넓으니 그 무렵 길이 트인다.",
      bond: "너는 빈틈없는 사람을 만나야 한다. 네가 놓치는 걸 챙겨 줄 사람.",
    },
    lo: {
      self: "미간이 좁구나. 한 가지를 붙들면 끝까지 판다.",
      money: "미간이 좁으면 셈이 밝다. 작은 돈을 모아 큰돈을 만든다.",
      love: "미간이 좁은 사람은 질투가 깊다. 아닌 척해도... 다 보인다.",
      time: "미간이 좁으니 서른 무렵에 한 번 막힌다. 그 고비만 넘겨라.",
      bond: "너는 느긋한 사람을 만나야 숨을 쉰다.",
    },
  },
  {
    key: "noseWidth", name: "콧방울",
    live: { hi: "콧방울이... 두툼하구나.", lo: "코가 곧고... 가늘구나." },
    hi: {
      self: "콧방울이 두툼하다. 제 몫은 반드시 챙기는 사람이다.",
      money: "콧방울은 재물 창고다. 네 창고는 두툼하구나. 들어온 건 잘 안 나간다.",
      love: "코가 두툼한 사람은 사랑에도 욕심이 있다. 나눠 갖는 걸 싫어해.",
      time: "코는 마흔의 운이다. 콧방울이 두툼하니... 마흔 줄에 재물이 모인다.",
      bond: "너는 너보다 가벼운 사람을 만나야 웃는다.",
    },
    lo: {
      self: "코가 곧고 가늘구나. 자존심 하나로 버티는 사람이다.",
      money: "코가 가늘면 돈이 머물지 않는다. 버는 재주는 있으니, 지키는 법을 배워라.",
      love: "코가 가는 사람은 자존심 때문에 먼저 연락을 못 한다.",
      time: "코가 가늘어 마흔 무렵 한 번 흔들린다. 그때는 욕심을 줄여라.",
      bond: "너는 듬직한 사람을 만나야 한다. 네 자존심을 받아 줄 사람.",
    },
  },
  {
    key: "noseDepth", name: "코 높이",
    live: { hi: "코가... 높이 섰구나.", lo: "코가 낮다... 둥글게 사는 코다." },
    hi: {
      self: "코가 높이 섰다. 남한테 숙이는 걸 제일 싫어하는구나.",
      money: "높은 코는 제 이름으로 돈을 번다. 남 밑에서는 오래 못 버틴다.",
      love: "코가 높은 사람은 눈도 높다. 아무나 곁에 두지 않는다.",
      time: "코가 섰으니 마흔 줄에 이름이 선다.",
      bond: "너는 너를 낮춰 줄 사람이 아니라, 올려다봐 줄 사람을 찾는구나.",
    },
    lo: {
      self: "코가 낮다. 모난 데 없이 둥글게 사는 사람이다.",
      money: "낮은 코는 혼자보다 여럿이 번다. 동업 운이 있다.",
      love: "코가 낮은 사람은 상대에게 맞춰 준다. 그러다 저를 잃지 마라.",
      time: "코의 운이 낮으니 큰 한 방보다는 조금씩 오른다.",
      bond: "너는 앞에 나서는 사람과 맞는다. 네가 뒤를 받친다.",
    },
  },
  {
    key: "mouthFace", name: "입",
    live: { hi: "입이 크구나...", lo: "입이... 작구나." },
    hi: {
      self: "입이 크구나. 말로 사람을 움직이는 입이다.",
      money: "큰 입은 먹을 복이 있다. 굶을 일은 없겠구나.",
      love: "입이 큰 사람은 좋으면 좋다고 말한다. 숨길 줄을 몰라.",
      time: "입은 말년의 운이다. 큰 입이니, 늙어서도 사람이 모인다.",
      bond: "너는 네 말을 들어 줄 사람을 만나야 한다.",
    },
    lo: {
      self: "입이 작구나. 말을 아끼고... 대신 다 듣고 있다.",
      money: "작은 입은 실속을 챙긴다. 남이 모르게 모은다.",
      love: "입이 작은 사람은 좋아도 말을 못 한다. 그래서 늘 늦는다.",
      time: "입이 작으니 말년은 조용하다. 조용한 게 나쁜 건 아니다.",
      bond: "너는 네 대신 말해 줄 사람을 만나야 한다.",
    },
  },
  {
    key: "jawCheek", name: "턱",
    live: { hi: "턱이... 단단하구나.", lo: "턱이 갸름하구나..." },
    hi: {
      self: "턱이 단단하다. 한번 버티면... 꺾이지 않겠어.",
      money: "턱은 땅이다. 네 땅은 넓으니, 집과 터를 갖는다.",
      love: "턱이 단단한 사람은 한번 정하면 오래 간다.",
      time: "턱은 늦은 운이다. 단단하니 갈수록 나아진다.",
      bond: "너는 부드러운 사람을 만나야 한다. 둘 다 단단하면 깨진다.",
    },
    lo: {
      self: "턱이 갸름하구나. 끝이 여려서 마무리가 약하다.",
      money: "턱이 좁으면 터가 자주 바뀐다. 한곳에 오래 머물지 못해.",
      love: "턱이 갸름한 사람은 마음이 자주 흔들린다. 그래도 진심은 진심이다.",
      time: "턱이 갸름하니 젊을 때 벌어 둬라. 늦은 운은 얇다.",
      bond: "너는 버텨 줄 사람을 만나야 한다. 흔들릴 때 잡아 줄 사람.",
    },
  },
  {
    key: "mouthLift", name: "입꼬리",
    live: { hi: "입꼬리가 올라가 있구나...", lo: "입꼬리가... 내려앉았어." },
    hi: {
      self: "입꼬리가 올라가 있구나. 웃으면서 속을 감추는 사람이다.",
      money: "올라간 입꼬리는 사람을 부른다. 사람이 곧 돈이다.",
      love: "웃는 입꼬리는 사람을 끈다. 다만... 아무한테나 웃지 마라.",
      time: "입꼬리가 들렸으니 늦게까지 운이 붙는다.",
      bond: "너는 너만큼 웃는 사람을 만나야 한다.",
    },
    lo: {
      self: "입꼬리가 내려앉았어. 속으로 삼키는 게 많구나.",
      money: "입꼬리가 처지면 복이 흘러내린다. 자주 웃어라. 억지로라도.",
      love: "처진 입꼬리는 속정이 깊다. 겉으론 아무도 몰라도.",
      time: "입꼬리가 처져 있으니, 쉰 전에 한 번 크게 내려놓게 된다.",
      bond: "너는 너를 웃게 할 사람을 만나야 한다.",
    },
  },
];

/** Said while the camera is on, from measures that no question reads. */
export const LIVE_EXTRA = {
  symmetry: { hi: "좌우가... 고르구나.", lo: "왼쪽과 오른쪽이 다르구나... 얼굴이 둘이야." },
  faceRatio: { hi: "얼굴이 넓적하구나...", lo: "얼굴이... 길구나." },
};

/** When no feature stands out for a question. */
export const EVEN = {
  self: "얼굴이 고르구나. 어디 하나 튀는 데가 없어. 그래서 속을 알기가 더 어렵다.",
  money: "얼굴이 고르니 돈도 고르게 들어온다. 크게 벌지도, 크게 잃지도 않는다.",
  love: "고른 얼굴은 무난한 사랑을 한다. 무난한 게... 제일 어렵다.",
  time: "고른 얼굴에는 정해진 때가 없다. 네가 움직이는 때가 곧 네 때다.",
  bond: "너는 누구와도 맞는다. 그게 문제다.",
};

// ---- 사주 (saju.js): one sentence for each question ----
// the ten day stems: what kind of person, what work, how they love
const STEM = [
  ["하늘로 곧게 뻗은 큰 나무", "한번 정한 길은 굽히지 않는", "앞장서서 판을 키우는 일", "곧고 한결같은"],
  ["바위틈을 파고드는 덩굴", "부드러워 보여도 끝까지 살아남는", "사람 사이를 엮고 잇는 일", "곁에 감기듯 스며드는"],
  ["한낮의 태양", "어디서나 눈에 띄고 숨김이 없는", "앞에 서서 사람을 비추는 일", "뜨겁고 숨김없는"],
  ["어둠 속의 촛불", "겉은 조용해도 속이 뜨거운", "섬세하게 불씨를 지키는 일", "한 사람만 오래 비추는"],
  ["움직이지 않는 큰 산", "말수는 적어도 믿음직한", "오래 버티며 지키는 일", "쉽게 흔들리지 않는"],
  ["씨앗을 품은 기름진 밭", "사람과 일을 길러 내는", "작은 것을 키워 거두는 일", "챙기고 보살피는"],
  ["아직 벼리지 않은 무쇠", "옳다고 믿으면 단칼에 자르는", "어려운 걸 밀어붙여 끝내는 일", "서툴러도 의리 있는"],
  ["갈고 닦은 보석", "눈이 높고 섬세한", "작은 차이를 다듬어 빛내는 일", "까다롭지만 한번 빠지면 깊은"],
  ["끝을 알 수 없는 큰 강", "속을 다 보이지 않는 깊은", "넓게 흘러 다니며 모으는 일", "넓게 품어 주는"],
  ["새벽에 내리는 이슬비", "조용히 스며들어 마음을 읽는", "보이지 않는 데서 꼼꼼히 채우는 일", "말없이 적셔 오는"],
];
// "산으로", "나무로", "촛불로": 으로 after a final consonant other than ㄹ
const ro = (word) => { const c = (word.charCodeAt(word.length - 1) - 0xac00) % 28; return `${word}${c === 0 || c === 8 ? "로" : "으로"}`; };
export const SAJU = {
  self: STEM.map(([img, who]) => `태어난 날을 짚어 보니... 너는 ${ro(img)} 태어났다. ${who} 사람이다.`),
  money: STEM.map(([, , work]) => `사주로 보면, 너한테 맞는 건 ${work}이다.`),
  love: STEM.map(([img, , , love]) => `${img} 같은 사람이라... 사랑도 ${love} 마음으로 한다.`),
  // this year's element against the day stem: 0 the same, 1 I feed it, 2 I cut it, 3 it cuts me, 4 it feeds me
  time: [
    "올해는 너와 같은 기운이 들어온다. 사람이 모이지만, 네 몫을 나눠 달라는 손도 같이 온다.",
    "올해는 네 기운이 밖으로 흘러나가는 해다. 재주를 보일 판이 열린다. 말은 아껴라.",
    "올해는 네가 쥐고 다스릴 것이 들어온다. 돈과 일이 손에 잡힌다. 욕심을 부리면 놓친다.",
    "올해는 너를 누르는 기운이 온다. 어깨가 무겁겠지만... 버티면 이름이 오른다.",
    "올해는 너를 먹여 살리는 기운이 들어온다. 누군가 뒤에서 밀어 준다. 받기만 하지 마라.",
  ],
  // by the year animal: its 육합 partner and the two others of its 삼합
  bond: ["쥐", "소", "호랑이", "토끼", "용", "뱀", "말", "양", "원숭이", "닭", "개", "돼지"].map((animal, i) => {
    const PAIR = [1, 0, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2];
    const TRIANGLE = [[8, 0, 4], [11, 3, 7], [2, 6, 10], [5, 9, 1]];
    const NAMES = ["쥐", "소", "호랑이", "토끼", "용", "뱀", "말", "양", "원숭이", "닭", "개", "돼지"];
    const near = [PAIR[i], ...TRIANGLE.find((t) => t.includes(i)).filter((b) => b !== i)].map((b) => NAMES[b]);
    return `${animal}띠에게는... ${near[0]}띠, ${near[1]}띠, ${near[2]}띠가 붙는다.`;
  }),
};

/** Every spoken line by id, for the voice tools and the player. */
export function allLines() {
  const lines = { ...SAY };
  for (const f of FEATURES) {
    lines[`live_${f.key}_hi`] = f.live.hi; lines[`live_${f.key}_lo`] = f.live.lo;
    for (const t of TOPICS) { lines[`${t.id}_${f.key}_hi`] = f.hi[t.id]; lines[`${t.id}_${f.key}_lo`] = f.lo[t.id]; }
  }
  for (const [key, l] of Object.entries(LIVE_EXTRA)) { lines[`live_${key}_hi`] = l.hi; lines[`live_${key}_lo`] = l.lo; }
  for (const t of TOPICS) lines[`${t.id}_even`] = EVEN[t.id];
  for (const [topic, list] of Object.entries(SAJU)) list.forEach((text, i) => { lines[`saju_${topic}_${i}`] = text; });
  return lines;
}
