// 사주팔자: the four pillars (year, month, day, hour) from a birth date and time in Korea, and the
// five elements they hold. Only arithmetic here; what is said about them is in saju-lines.js.
//
// How it is counted (the usual way of the Korean fortune-telling apps):
// - the year and the month turn at the solar terms (입춘 starts the year, each 절 starts a month), found
//   from the sun's apparent longitude (Meeus, "Astronomical Algorithms", low accuracy: well under an hour);
// - the day counts on in the sixty-day cycle from 1949-10-01, a 갑자 day;
// - the hours are the twelve 시진, two hours each, starting at 23:30 KST (Korean time runs about half
//   an hour ahead of the sun), and the day turns at 23:30 too (no 야자시).
// Nothing typed here leaves the page.

export const STEMS = ["갑", "을", "병", "정", "무", "기", "경", "신", "임", "계"];
export const STEMS_HAN = ["甲", "乙", "丙", "丁", "戊", "己", "庚", "辛", "壬", "癸"];
export const BRANCHES = ["자", "축", "인", "묘", "진", "사", "오", "미", "신", "유", "술", "해"];
export const BRANCHES_HAN = ["子", "丑", "寅", "卯", "辰", "巳", "午", "未", "申", "酉", "戌", "亥"];
export const ANIMALS = ["쥐", "소", "호랑이", "토끼", "용", "뱀", "말", "양", "원숭이", "닭", "개", "돼지"];
export const ELEMENTS = ["목", "화", "토", "금", "수"];
export const ELEMENTS_HAN = ["木", "火", "土", "金", "水"];
const STEM_ELEMENT = [0, 0, 1, 1, 2, 2, 3, 3, 4, 4];
const BRANCH_ELEMENT = [4, 2, 0, 0, 2, 1, 1, 2, 3, 3, 2, 4];
// the twelve 시진 as they are offered on the page; the hour is the middle of each
export const HOURS = BRANCHES.map((b, i) => ({ branch: i, label: `${b}시`, from: `${String((23 + i * 2) % 24).padStart(2, "0")}:30`, mid: (i * 2) % 24 }));

const mod = (n, m) => ((n % m) + m) % m;
const rad = (d) => (d * Math.PI) / 180;

/** Julian day of a moment given in UTC milliseconds. */
const julian = (ms) => ms / 86400000 + 2440587.5;

/** The sun's apparent ecliptic longitude in degrees at a moment (UTC ms). */
export function sunLongitude(ms) {
  const t = (julian(ms) - 2451545) / 36525;
  const l0 = 280.46646 + 36000.76983 * t + 0.0003032 * t * t;
  const m = rad(357.52911 + 35999.05029 * t - 0.0001537 * t * t);
  const c = (1.914602 - 0.004817 * t - 0.000014 * t * t) * Math.sin(m) + (0.019993 - 0.000101 * t) * Math.sin(2 * m) + 0.000289 * Math.sin(3 * m);
  const omega = rad(125.04 - 1934.136 * t);
  return mod(l0 + c - 0.00569 - 0.00478 * Math.sin(omega), 360);
}

/** Days since 1970-01-01 of a calendar date (proleptic Gregorian). */
const civilDays = (y, m, d) => Math.floor(Date.UTC(y, m - 1, d) / 86400000);
const GAPJA_DAY = civilDays(1949, 10, 1);

/**
 * The four pillars. `birth` is {year, month, day, hour?, minute?} in Korean time; without an hour
 * there is no hour pillar. Each pillar is {stem, branch} as indexes into STEMS and BRANCHES.
 */
export function pillars({ year, month, day, hour = null, minute = 0 }) {
  const known = Number.isInteger(hour);
  // the moment, in UTC: KST is UTC+9; an unknown hour is read at noon
  const ms = Date.UTC(year, month - 1, day, (known ? hour : 12) - 9, known ? minute : 0);
  const lon = sunLongitude(ms);
  // months from 입춘 (315°): 0 = 인월
  const k = Math.floor(mod(lon - 315, 360) / 30);
  // before 입춘 the year has not turned yet; lon near 285–315 in Jan/Feb, and in December the term is 대설
  const sajuYear = month <= 2 && k >= 10 ? year - 1 : year;
  const yearStem = mod(sajuYear - 4, 10);
  const yearPillar = { stem: yearStem, branch: mod(sajuYear - 4, 12) };
  const monthPillar = { stem: mod(yearStem * 2 + 2 + k, 10), branch: mod(k + 2, 12) };
  // the day turns at 23:30
  const late = known && (hour > 23 || (hour === 23 && minute >= 30));
  const n = mod(civilDays(year, month, day) + (late ? 1 : 0) - GAPJA_DAY, 60);
  const dayPillar = { stem: n % 10, branch: n % 12 };
  let hourPillar = null;
  if (known) {
    const minutes = hour * 60 + minute;
    const branch = Math.floor(mod(minutes + 30, 1440) / 120); // 23:30 → 자
    hourPillar = { stem: mod(dayPillar.stem * 2 + branch, 10), branch };
  }
  return { year: yearPillar, month: monthPillar, day: dayPillar, hour: hourPillar };
}

/** How many of the eight (or six) characters fall on each element: [목, 화, 토, 금, 수]. */
export function elementCount(p) {
  const count = [0, 0, 0, 0, 0];
  for (const pillar of [p.year, p.month, p.day, p.hour]) {
    if (!pillar) continue;
    count[STEM_ELEMENT[pillar.stem]] += 1;
    count[BRANCH_ELEMENT[pillar.branch]] += 1;
  }
  return count;
}

/** Everything the lines need, for a birth; null when the date cannot be a real one. */
export function sajuOf(birth, now = new Date()) {
  const { year, month, day } = birth;
  if (![year, month, day].every(Number.isInteger) || year < 1900 || year > now.getFullYear()) return null;
  const check = new Date(Date.UTC(year, month - 1, day));
  if (check.getUTCMonth() !== month - 1 || check.getUTCDate() !== day) return null;
  const p = pillars(birth);
  const count = elementCount(p);
  const most = count.indexOf(Math.max(...count));
  const missing = count.map((c, i) => (c === 0 ? i : -1)).filter((i) => i >= 0);
  const self = STEM_ELEMENT[p.day.stem];
  // this year's pillar (at 입춘 of the current year it is already the new one; close enough for talk)
  const thisYear = { stem: mod(now.getFullYear() - 4, 10), branch: mod(now.getFullYear() - 4, 12) };
  const age = now.getFullYear() - year - (now.getMonth() + 1 < month || (now.getMonth() + 1 === month && now.getDate() < day) ? 1 : 0);
  return {
    birth, pillars: p, count, most, missing, self, dayStem: p.day.stem, animal: ANIMALS[p.year.branch], age,
    thisYear, // this year's element against mine: 0 the same, 1 I feed it, 2 I cut it, 3 it cuts me, 4 it feeds me
    yearRelation: mod(STEM_ELEMENT[thisYear.stem] - self, 5),
  };
}

/** "甲子" for a pillar. */
export const hanja = (pillar) => (pillar ? STEMS_HAN[pillar.stem] + BRANCHES_HAN[pillar.branch] : "");
export const hangul = (pillar) => (pillar ? STEMS[pillar.stem] + BRANCHES[pillar.branch] : "");
export const elementOfStem = (s) => STEM_ELEMENT[s];
