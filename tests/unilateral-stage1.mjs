// 單肢器械：預設總負重減半時，工作腿應等於雙腿版的每腿需求；鏡像不改數值。
import assert from 'node:assert/strict';
import { analyze, analyzeBilateral, createBody, defaultParams, forcesOf, LIFTS, withBody, BODY } from '../src/biomech.js';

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

// 對側為顯示姿勢：檢查足底高度、椅墊接觸，以及整條腿與旋轉盒體的淨空。
const pointBoxGap = (point, box) => {
  const x = point[0] - box.c[0], y = point[1] - box.c[1], z = point[2] - box.c[2];
  const c = Math.cos(box.rx), s = Math.sin(box.rx);
  const local = [x, y * c + z * s, -y * s + z * c];
  return Math.hypot(...local.map((v, i) => Math.max(0, Math.abs(v) - box.s[i] / 2)));
};
const between = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
for (const heightM of [1.5, 1.75, 2.0]) withBody(createBody({ heightM }), () => {
  for (const [lift] of pairs) for (let step = 0; step <= 20; step++) {
    const e = step / 20, pose = analyze(lift, defaultParams(lift), e).pose;
    const leg = mirrorLimb(pose.visualLegs.L);
    const soleY = leg.ankle[1] - BODY.ankleH;
    const lowestY = Math.min(soleY, leg.heel[1], leg.toe[1], leg.knee[1] - 0.067 * BODY.Lt);
    assert.ok(lowestY >= -1e-8, `${lift} ${heightM}m e=${e}: 對側腿穿過地面`);
    const seat = pose.boxes[0], seatTop = seat.c[1] + seat.s[1] / 2;
    if (lift === 'singlelegpress') {
      assert.ok(Math.abs(soleY) <= 0.02, `${lift} ${heightM}m e=${e}: 對側腳未踩地`);
    } else {
      const contact = Array.from({ length: 21 }, (_, i) => between(leg.hip, leg.knee, i / 20))
        .filter((p) => Math.abs(p[0] - seat.c[0]) <= seat.s[0] / 2 && Math.abs(p[2] - seat.c[2]) <= seat.s[2] / 2)
        .map((p) => p[1] - 0.067 * BODY.Lt - seatTop);
      assert.ok(contact.length && Math.min(...contact) >= -0.005 && Math.min(...contact) <= 0.020001,
        `${lift} ${heightM}m e=${e}: 對側大腿未貼椅墊`);
    }
    // 換邊時整台機器與人體一同鏡像；兩側都驗證同一組三維包圍盒。
    for (const side of ['R', 'L']) {
      const flip = side === 'R' ? (p) => p : mirror;
      const boxes = pose.boxes.map((b) => ({ ...b, c: flip(b.c) }));
      for (const [name, a, b, skip, radius] of [
        ['thigh', leg.hip, leg.knee, 0.1, 0.025],
        ['shank', leg.knee, leg.ankle, 0, 0.025],
        ['foot', leg.heel, leg.toe, 0, 0.025],
      ]) {
        for (let i = 0; i <= 20; i++) {
          const p = flip(between(a, b, skip + (1 - skip) * i / 20));
          for (const [index, box] of boxes.entries()) {
            if (index === 0 && name === 'thigh' && lift !== 'singlelegpress') continue; // 椅墊是指定接觸面
            assert.ok(pointBoxGap(p, box) >= radius - 1e-8,
              `${lift} ${heightM}m e=${e} ${side} ${name}: 與盒體 ${index} 相交`);
          }
        }
      }
    }
  }
});
console.log('單肢器械 PASS：4 項 × 5 點；每腿等價、對側不出力、鏡像與參數趨勢 ≤ 1e-9');
console.log('對側支撐與盒體淨空 PASS：3 種身材 × 4 項 × 21 點 × 左右工作腿');
