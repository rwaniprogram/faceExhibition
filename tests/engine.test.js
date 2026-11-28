// node tests/engine.test.js : 예시 얼굴 300개로 측정·해석이 고르게 나오는지, 문장이 깨지지 않는지 확인
const C = require("../js/content.js");
const E = require("../js/engine.js");
const assert = require("assert");
const count = {}; let lines = 0;
for (let seed = 1; seed <= 300; seed++) {
  const p = E.pointsFromNamed(E.sampleLandmarks(seed * 7919), 1280, 720);
  const v = E.measure(E.levelPoints(p, E.poseOf(p).roll));
  v.smileLift = 4 + ((seed % 7) - 3);
  const r = E.readFace(v);
  assert(r.type.title && r.form && r.stop, "결과 빠짐");
  count[r.type.animal] = (count[r.type.animal] || 0) + 1;
  count[r.form.id] = (count[r.form.id] || 0) + 1;
  const all = [...r.top.flatMap(E.featureLines), ...["work", "love", "time"].flatMap((q) => E.answer(r, q).lines)];
  for (const l of all) { assert(!/undefined|NaN|\{\w+\}/.test(l), "깨진 문장: " + l); lines++; }
  if (seed === 1) { console.log(r.type.title, "|", r.form.id, "|", r.stop.name); all.forEach((l) => console.log("  " + l)); }
}
console.log(count, `${lines}문장 확인`);
