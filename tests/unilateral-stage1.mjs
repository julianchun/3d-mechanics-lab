// 單肢器械：預設總負重減半時，工作腿應等於雙腿版的每腿需求；鏡像不改數值。
import assert from 'node:assert/strict';
import { analyze, analyzeBilateral, defaultParams, forcesOf, LIFTS } from '../src/biomech.js';

const pairs = [
  ['singlelegext', 'legext', {}],
  ['singlelegcurlseated', 'legcurl', { posture: 'seated' }],
  ['singlelegcurlprone', 'legcurl', { posture: 'lying' }],
  ['singlelegpress', 'legpress', {}],
];
const mirror = (v) => [-v[0], v[1], v[2]];
const mirrorLimb = (limb) => Object.fromEntries(Object.entries(limb).map(([key, value]) =>
  [key, Array.isArray(value) && value.length === 3 ? mirror(value) : value]));
const near = (a, b, name) => assert.ok(Number.isFinite(a) && Math.abs(a - b) <= 1e-9, `${name}: ${a} ≠ ${b}`);
const compare = (a, b, name) => {
  assert.deepEqual(Object.keys(a).sort(), Object.keys(b).sort(), `${name} 欄位`);
  for (const key of Object.keys(a)) near(a[key], b[key], `${name}.${key}`);
};
const compareResult = (a, b, name) => {
  compare(a.dem, b.dem, `${name}.dem`);
  compare(Object.fromEntries(Object.entries(a.mus).map(([id, m]) => [id, m.a])),
    Object.fromEntries(Object.entries(b.mus).map(([id, m]) => [id, m.a])), `${name}.mus`);
};

for (const [single, dual, set] of pairs) {
  assert.deepEqual(LIFTS[single].unilateral, { work: 'R' });
  const P = defaultParams(single), dualP = { ...defaultParams(dual), ...set };
  let idleAnkle;
  for (const e of [0, 0.25, 0.5, 0.75, 1]) {
    const one = analyze(single, P, e), two = analyze(dual, dualP, e);
    assert.ok(one.pose.ok && two.pose.ok, `${single}@${e} 姿勢可達`);
    near(one.pose.barW, two.pose.barW / 2, `${single}@${e} 示範總負重`);
    compareResult(one, two, `${single}@${e} 每腿等價`);
    if (idleAnkle) assert.deepEqual(one.pose.L.ankle, idleAnkle, `${single}@${e} 對側靜止`);
    idleAnkle = one.pose.L.ankle;
    const forces = forcesOf(one.pose, P, single);
    assert.ok(forces.every((f) => f.side === 'R'), `${single}@${e} 只有工作側外力`);
    const mirrored = { ...one.pose, R: mirrorLimb(one.pose.L), L: mirrorLimb(one.pose.R) };
    const leftForces = forces.map((f) => ({ ...f, p: mirror(f.p), F: mirror(f.F), side: 'L' }));
    const switched = analyzeBilateral(single, P, e, { pose: mirrored, forces: leftForces });
    compareResult(switched.L, one, `${single}@${e} 換邊鏡像`);
    assert.ok(Object.values(switched.R.dem).every((v) => Math.abs(v) <= 1e-9), `${single}@${e} 對側不出力`);
  }
}

// 技術參數改變時仍承接原機台的方向趨勢，不另為單腿版設定肌肉偏好。
for (const [single, dual, set] of pairs) {
  const choices = single === 'singlelegpress' ? [{ footHigh: 0.2 }, { footHigh: 0.8 }, { depth: 0.5 }]
    : [{ cam: 'gravity' }, { cam: 'flat' }, { depth: 0.8 }];
  for (const choice of choices) for (const e of [0, 0.5, 1]) {
    compareResult(analyze(single, { ...defaultParams(single), ...choice }, e),
      analyze(dual, { ...defaultParams(dual), ...set, ...choice }, e), `${single}@${e} 參數趨勢 ${JSON.stringify(choice)}`);
  }
}
const pressPeak = (footHigh, key) => Math.max(...Array.from({ length: 21 }, (_, i) =>
  analyze('singlelegpress', { ...defaultParams('singlelegpress'), footHigh }, i / 20).dem[key]));
assert.ok(pressPeak(0.8, 'hipExt') > pressPeak(0.2, 'hipExt'), '單腿腿推高腳位髖伸需求較高');
assert.ok(pressPeak(0.2, 'kneeExt') > pressPeak(0.8, 'kneeExt'), '單腿腿推低腳位膝伸需求較高');
const extP = { ...defaultParams('singlelegext'), cam: 'gravity' };
assert.ok(analyze('singlelegext', extP, 0.1).dem.kneeExt > analyze('singlelegext', extP, 0.9).dem.kneeExt,
  '單腿無凸輪腿伸近伸直端力矩較高');
console.log('單肢器械 PASS：4 項 × 5 點；每腿等價、對側不出力、鏡像與參數趨勢 ≤ 1e-9');
