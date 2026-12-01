// What the grandmother says about the four pillars (saju.js), one or two lines for each question,
// put in between the face readings and the advice that ends them.
// The images of the ten day stems and the five elements follow the common popular descriptions of
// 사주 (갑목 = a tall tree, 병화 = the sun, ...); the 띠 matches are the usual 육합 and 삼합.
// ARTIFICIAL: every sentence below is written for this exhibition, not taken from a source. Left out
// on purpose, as in the face readings: death, illness, children, divorce, money lost for certain.
// ⟦...⟧ marks the words the page highlights.
import { STEMS_HAN, BRANCHES_HAN, ANIMALS, ELEMENTS, ELEMENTS_HAN, hanja } from "./saju.js";

/** The ten day stems: the picture, what kind of person, how they work, how they love. */
export const DAY = [
  { img: "하늘로 곧게 뻗은 큰 나무", self: "한번 정한 길은 ⟦굽히지 않는⟧ 사람", work: "앞장서서 ⟦판을 키우는⟧ 일", love: "곧고 ⟦한결같은⟧ 마음" },
  { img: "바위틈을 파고드는 덩굴", self: "부드러워 보여도 ⟦끝까지 살아남는⟧ 사람", work: "사람 사이를 ⟦엮고 잇는⟧ 일", love: "곁에 ⟦감기듯 스며드는⟧ 마음" },
  { img: "한낮의 태양", self: "어디서나 ⟦눈에 띄고 숨김이 없는⟧ 사람", work: "앞에 서서 ⟦사람을 비추는⟧ 일", love: "뜨겁고 ⟦숨김없는⟧ 마음" },
  { img: "어둠 속의 촛불", self: "겉은 조용해도 ⟦속이 뜨거운⟧ 사람", work: "섬세하게 ⟦불씨를 지키는⟧ 일", love: "한 사람만 ⟦오래 비추는⟧ 마음" },
  { img: "움직이지 않는 큰 산", self: "말수는 적어도 ⟦믿음직한⟧ 사람", work: "오래 ⟦버티며 지키는⟧ 일", love: "쉽게 흔들리지 않는 ⟦묵직한⟧ 마음" },
  { img: "씨앗을 품은 기름진 밭", self: "사람과 일을 ⟦길러 내는⟧ 사람", work: "작은 것을 ⟦키워 거두는⟧ 일", love: "챙기고 ⟦보살피는⟧ 마음" },
  { img: "아직 벼리지 않은 무쇠", self: "옳다고 믿으면 ⟦단칼에 자르는⟧ 사람", work: "어려운 걸 ⟦밀어붙여 끝내는⟧ 일", love: "서툴러도 ⟦의리 있는⟧ 마음" },
  { img: "갈고 닦은 보석", self: "눈이 높고 ⟦섬세한⟧ 사람", work: "작은 차이를 ⟦다듬어 빛내는⟧ 일", love: "까다롭지만 ⟦한번 빠지면 깊은⟧ 마음" },
  { img: "끝을 알 수 없는 큰 강", self: "속을 다 보이지 않는 ⟦깊은⟧ 사람", work: "넓게 ⟦흘러 다니며 모으는⟧ 일", love: "넓게 ⟦품어 주는⟧ 마음" },
  { img: "새벽에 내리는 이슬비", self: "조용히 ⟦스며들어 마음을 읽는⟧ 사람", work: "보이지 않는 데서 ⟦꼼꼼히 채우는⟧ 일", love: "말없이 ⟦적셔 오는⟧ 마음" },
];
// the five elements when there is much of one, and when one is missing
const MANY = [
  "나무 기운이 넘쳐 ⟦자라려는 욕심⟧이 크오. 가만히 있으면 답답해 못 견디오.",
  "불 기운이 넘쳐 ⟦빨리 타오르고⟧ 빨리 식소. 기분이 얼굴에 바로 드러나오.",
  "흙 기운이 넘쳐 ⟦무겁고 고집이⟧ 세오. 한번 앉으면 좀처럼 일어나지 않소.",
  "쇠 기운이 넘쳐 ⟦날이 서 있소⟧. 말 한마디가 칼처럼 들릴 때가 있소.",
  "물 기운이 넘쳐 ⟦생각이 깊고 많소⟧. 밤에 홀로 오래 깨어 있는 날이 많을 것이오.",
];
const NONE = [
  "나무 기운이 비어 ⟦시작하는 힘⟧이 모자라오. 마음먹고도 첫발이 늦소.",
  "불 기운이 비어 ⟦속을 드러내는 일⟧이 서투오. 차갑다는 말을 들어 보았을 것이오.",
  "흙 기운이 비어 ⟦뿌리내리기⟧가 어렵소. 한곳에 오래 머물지 못하오.",
  "쇠 기운이 비어 ⟦끊고 맺는 일⟧이 약하오. 싫은 소리를 못 해 손해를 보오.",
  "물 기운이 비어 ⟦쉬어 가는 법⟧을 모르오. 지쳐도 멈추지 않소.",
];
// this year against the day stem: 0 the same, 1 I feed it, 2 I cut it, 3 it cuts me, 4 it feeds me
const YEAR = [
  "올해는 ⟦그대와 같은 기운⟧이 들어오오. 곁에 사람이 모이지만, 그대 몫을 나눠 달라는 손도 함께 오오.",
  "올해는 ⟦그대의 기운이 밖으로 흘러나가는⟧ 해라, 재주를 보여 줄 판이 열리오. 다만 말은 아끼시오.",
  "올해는 ⟦그대가 쥐고 다스릴 것⟧이 들어오오. 돈과 일이 손에 잡히나, 욕심이 커지면 놓치오.",
  "올해는 ⟦그대를 누르는 기운⟧이 오오. 책임과 자리가 무거워지는 대신, 버티면 이름이 오르오.",
  "올해는 ⟦그대를 먹여 살리는 기운⟧이 들어오오. 배움과 도움이 오는 해이니, 받기만 하지는 마시오.",
];
// the six pairs (육합) and the three triangles (삼합) of the twelve animals
const PAIR = [1, 0, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2];
const TRIANGLE = [[8, 0, 4], [11, 3, 7], [2, 6, 10], [5, 9, 1]];

// "덩굴로", "태양으로": 으로 after a final consonant other than ㄹ
const ro = (word) => { const c = word.charCodeAt(word.length - 1) - 0xac00; return c >= 0 && c % 28 && c % 28 !== 8 ? "으로" : "로"; };
const elementName = (i) => `${ELEMENTS[i]}(${ELEMENTS_HAN[i]})`;
/** The element that feeds mine (인성) is the one before it. */
const feeds = (i) => (i + 4) % 5;

/** The pillars as the page writes them: "庚午년 辛巳월 庚辰일 庚辰시". */
export function pillarText(saju) {
  const p = saju.pillars;
  return [[p.year, "년"], [p.month, "월"], [p.day, "일"], [p.hour, "시"]].filter(([x]) => x).map(([x, w]) => `${hanja(x)}${w}`).join(" ");
}

/** The animals that go with this year branch. */
export function friends(branch) {
  const tri = TRIANGLE.find((t) => t.includes(branch)).filter((b) => b !== branch);
  return [PAIR[branch], ...tri].map((b) => ANIMALS[b]);
}

/** The lines for one question, or [] without a birth date. */
export function sajuLines(saju, topic, name) {
  if (!saju) return [];
  const day = DAY[saju.dayStem];
  const most = saju.count[saju.most] >= 3 ? MANY[saju.most] : null;
  const none = saju.missing.length ? NONE[saju.missing[0]] : null;
  switch (topic) {
    case "self":
      return [
        `태어난 날을 짚어 보니, 그대는 ⟦${day.img}⟧${ro(day.img)} 태어났소. ${day.self}이오.`,
        ...(most ? [most] : none ? [none] : []),
      ];
    case "work":
      return [`사주로 보면, 그대에게 맞는 것은 ${day.work}이오.`, ...(none && most ? [none] : [])];
    case "love":
      return [`${day.img} 같은 사람이라, 사랑도 ${day.love}으로 하오.`];
    case "time":
      return [`${saju.age}살... 지금 그대의 해를 보면, ${YEAR[saju.yearRelation]}`];
    case "bond": {
      const near = friends(saju.pillars.year.branch);
      return [`${saju.animal}띠에게는 ⟦${near.join(", ")}띠⟧가 잘 붙소. 그리고 ${elementName(feeds(saju.self))} 기운을 많이 지닌 사람이 그대를 살리오.`];
    }
    default:
      return [];
  }
}

/** One short line for the card. */
export function sajuTag(saju) {
  return saju ? `${DAY[saju.dayStem].img}, ${saju.animal}띠` : "";
}
export { STEMS_HAN, BRANCHES_HAN };
