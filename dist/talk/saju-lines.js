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
  "나무 기운이 넘쳐서 ⟦자라려는 욕심⟧이 커요. 가만히 있으면 답답해서 못 견뎌요.",
  "불 기운이 넘쳐서 ⟦빨리 타오르고⟧ 빨리 식어요. 기분이 얼굴에 바로 드러나요.",
  "흙 기운이 넘쳐서 ⟦무겁고 고집이⟧ 세요. 한번 앉으면 잘 안 일어나요.",
  "쇠 기운이 넘쳐서 ⟦날이 서 있어요⟧. 말 한마디가 칼처럼 들릴 때가 있어요.",
  "물 기운이 넘쳐서 ⟦생각이 깊고 많아요⟧. 밤에 혼자 오래 깨어 있는 날이 많죠.",
];
const NONE = [
  "나무 기운이 비어 있어서 ⟦시작하는 힘⟧이 모자라요. 마음먹고도 첫발이 늦어요.",
  "불 기운이 비어 있어서 ⟦속을 드러내는 일⟧이 서툴러요. 차갑다는 말을 들어 봤을 거예요.",
  "흙 기운이 비어 있어서 ⟦뿌리내리기⟧가 어려워요. 한곳에 오래 머물지 못해요.",
  "쇠 기운이 비어 있어서 ⟦끊고 맺는 일⟧이 약해요. 싫은 소리를 못 해서 손해를 봐요.",
  "물 기운이 비어 있어서 ⟦쉬어 가는 법⟧을 몰라요. 지쳐도 멈추지 않아요.",
];
// this year against the day stem: 0 the same, 1 I feed it, 2 I cut it, 3 it cuts me, 4 it feeds me
const YEAR = [
  "올해는 ⟦나와 같은 기운⟧이 들어와요. 곁에 사람이 모이지만, 내 몫을 나눠 달라는 손도 같이 와요.",
  "올해는 ⟦내 기운이 밖으로 흘러나가는⟧ 해예요. 재주를 보여 줄 판이 열려요. 말은 아껴요.",
  "올해는 ⟦내가 쥐고 다스릴 것⟧이 들어오는 해예요. 돈과 일이 손에 잡히지만, 욕심이 커지면 놓쳐요.",
  "올해는 ⟦나를 누르는 기운⟧이 와요. 책임과 자리가 무거워지는 대신, 버티면 이름이 올라가요.",
  "올해는 ⟦나를 먹여 살리는 기운⟧이 들어와요. 배움과 도움이 오는 해예요. 받기만 하지 마요.",
];
// the six pairs (육합) and the three triangles (삼합) of the twelve animals
const PAIR = [1, 0, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2];
const TRIANGLE = [[8, 0, 4], [11, 3, 7], [2, 6, 10], [5, 9, 1]];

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
        `태어난 날을 짚어 보니, ${name}님은 ⟦${day.img}⟧로 태어났어요. ${day.self}이에요.`,
        ...(most ? [most] : none ? [none] : []),
      ];
    case "work":
      return [`사주로 보면 ${name}님한테 맞는 건 ${day.work}이에요.`, ...(none && most ? [none] : [])];
    case "love":
      return [`${day.img} 같은 사람이라, 사랑도 ${day.love}으로 해요.`];
    case "time":
      return [`${saju.age}살, 지금 ${name}님의 해를 보면... ${YEAR[saju.yearRelation]}`];
    case "bond": {
      const near = friends(saju.pillars.year.branch);
      return [`${saju.animal}띠에게는 ⟦${near.join(", ")}띠⟧가 잘 붙어요. 그리고 ${elementName(feeds(saju.self))} 기운을 많이 가진 사람이 ${name}님을 살려요.`];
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
