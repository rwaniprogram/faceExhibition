// node tests/engine.test.js : 예시 얼굴 300개로 측정·풀이가 고르게 나오고, 대사가 깨지지 않는지 확인
const E = require("../js/engine.js");
const S = require("../js/show.js");
const assert = require("assert");
const count = {}; let lines = 0;
for (let seed = 1; seed <= 300; seed++) {
  const p = E.pointsFromNamed(E.sampleLandmarks(seed * 7919), 1280, 720);
  const v = E.measure(E.levelPoints(p, E.poseOf(p).roll));
  v.smileLift = 4 + ((seed % 7) - 3);
  const r = E.readFace(v);
  assert(r.type.title, "동물상 빠짐");
  count[r.type.animal] = (count[r.type.animal] || 0) + 1;
  const used = [];
  for (const t of S.TOPICS) {
    const a = S.topic(r, t.id, { age: (seed % 6 + 1) * 10, used });
    assert(a && a.lines.length >= 2 && a.sticker.length === 2, `${t.id} 풀이 빠짐`);
    if (a.key) used.push(a.key);
    for (const l of [...a.lines, ...a.sticker]) { assert(!/undefined|NaN|null|\{\w+\}/.test(l), "깨진 문장: " + l); assert(l.replace(/[⟦⟧]/g, "").length <= 30, "너무 긴 문장: " + l); lines++; }
  }
  const c = S.cardOf(r, { age: 30 });
  assert(c.specs.length === 4 && c.tags.length === 3, "보증서 빠짐");
}
console.log(count, `${lines}문장 확인`);
