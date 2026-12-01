// 分腿站姿（階段 2）：靜力平衡殘差、摩擦錐、外層迭代收斂、三身材淨空、鏡像不變量、原型方向與敏感度掃描。
import assert from 'node:assert/strict';
import {
  analyze, analyzeBilateral, analyzeSplitAtH, BODY, createBody, defaultParams,
  LIFTS, SPLIT_FRICTION_MU, validate, withBody,
} from '../src/biomech.js';

const SPLIT_LIFTS = ['splitsquat', 'bulgariansplitsquat', 'staticlunge'];
const TOL = 1e-9;
const near = (a, b, label) => assert.ok(Number.isFinite(a) && Math.abs(a - b) <= TOL, `${label}: ${a} ≠ ${b}`);

const mirrorX = (v) => [-v[0], v[1], v[2]];
const mirrorAxialX = (v) => [v[0], -v[1], -v[2]];
const mirrorLimb = (limb) => Object.fromEntries(Object.entries(limb).map(([key, value]) =>
  [key, Array.isArray(value) && value.length === 3
    ? (key === 'hinge' || key === 'hipAbdAxis' ? mirrorAxialX(value) : mirrorX(value)) : value]));

function swapMirror(pose, forces) {
  const mirrored = { ...pose, R: mirrorLimb(pose.L), L: mirrorLimb(pose.R) };
  for (const key of ['Pc', 'SC', 'u', 'f']) if (pose[key]) mirrored[key] = mirrorX(pose[key]);
  if (pose.lat) mirrored.lat = mirrorAxialX(pose.lat);
  return {
    pose: mirrored,
    forces: forces.map((f) => ({
      ...f, p: mirrorX(f.p), F: mirrorX(f.F),
      side: f.side === 'R' ? 'L' : f.side === 'L' ? 'R' : 'mid',
    })),
  };
}

function compareSide(actual, expected, label) {
  assert.deepEqual(Object.keys(actual.dem).sort(), Object.keys(expected.dem).sort(), `${label}.dem 欄位`);
  for (const [k, v] of Object.entries(expected.dem)) near(actual.dem[k], v, `${label}.dem.${k}`);
  for (const [id, m] of Object.entries(expected.mus)) near(actual.mus[id].a, m.a, `${label}.mus.${id}`);
}

const bodies = [
  createBody({ heightM: 1.5, massKg: 50, sex: 'female' }),
  createBody(),
  createBody({ heightM: 2.0, massKg: 110, sex: 'male' }),
];

// 1. 三身材全行程：可達、不穿地／不穿凳、靜力平衡殘差 ≤ 1e-9、摩擦錐不違反、外層迭代收斂。
for (const body of bodies) withBody(body, () => {
  for (const lift of SPLIT_LIFTS) {
    assert.deepEqual(LIFTS[lift].unilateral, { work: 'R', mode: 'split' });
    const P = defaultParams(lift);
    assert.equal(validate(lift, P), null, `${body.heightM} m ${lift} validate 應通過`);
    for (let i = 0; i <= 20; i++) {
      const e = i / 20;
      const r = analyze(lift, P, e);
      const { pose, contacts: ct } = r;
      assert.ok(pose.ok, `${body.heightM} m ${lift} e=${e} 姿勢不成立`);
      assert.ok(ct && ct.ok, `${body.heightM} m ${lift} e=${e} 接觸失敗：${ct?.warnings?.join('；')}`);
      for (const axis of ['F', 'M']) {
        ct.residual[axis].forEach((v, idx) => near(v, 0, `${body.heightM} m ${lift} e=${e} 殘差 ${axis}[${idx}]`));
      }
      // 檢查前腳垂直份額符合參數設定
      assert.ok(Math.abs(ct.frontShareActual - P.frontShare) <= 1e-6,
        `${body.heightM} m ${lift} e=${e} 前腳份額 ${ct.frontShareActual} ≠ ${P.frontShare}`);
      // 檢查每隻腳的摩擦錐 |F_horiz| ≤ μ·F_y
      for (const [name, c] of [['front', ct.front], ['rear', ct.rear]]) {
        const Fy = c.F[1];
        const Fh = Math.hypot(c.F[0], c.F[2]);
        assert.ok(Fy > 0, `${body.heightM} m ${lift} e=${e} ${name} 離地`);
        assert.ok(Fh <= SPLIT_FRICTION_MU * Fy + 1e-9,
          `${body.heightM} m ${lift} e=${e} ${name} 超出摩擦錐 (${Fh} > ${SPLIT_FRICTION_MU * Fy})`);
      }
      // 外層迭代收斂檢查
      assert.ok(ct.outerIters >= 1 && ct.outerIters <= 15, `${body.heightM} m ${lift} e=${e} 迭代次數異常`);
      if (lift !== 'bulgariansplitsquat') assert.equal(ct.outerIters, 1, '平地分腿應 1 次外層迭代即精確');
      // 不穿地、不穿凳、啞鈴不觸地
      assert.ok(pose.R.heel[1] >= 0 && pose.R.toe[1] >= 0 && pose.R.knee[1] >= 0.05,
        `${body.heightM} m ${lift} e=${e} 前腿穿地`);
      assert.ok(pose.L.knee[1] >= 0.05, `${body.heightM} m ${lift} e=${e} 後膝過低 (${pose.L.knee[1]})`);
      if (lift === 'bulgariansplitsquat') {
        const bench = pose.boxes[0];
        const benchTop = bench.c[1] + bench.s[1] / 2;
        const benchFrontZ = bench.c[2] + bench.s[2] / 2;
        assert.ok(pose.L.ankle[1] >= benchTop && pose.L.toe[1] >= benchTop - 0.015,
          `${body.heightM} m bulgarian e=${e} 後腳穿透凳面 (ankle=${pose.L.ankle[1]}, toe=${pose.L.toe[1]}, top=${benchTop})`);
        assert.ok(pose.L.knee[2] > benchFrontZ + 0.02,
          `${body.heightM} m bulgarian e=${e} 後膝撞入凳前緣 (kneeZ=${pose.L.knee[2]}, front=${benchFrontZ})`);
        assert.ok(pose.R.hand[1] >= 0.12, `${body.heightM} m bulgarian e=${e} 啞鈴過低`);
      } else {
        assert.ok(pose.L.toe[1] >= -1e-8 && pose.L.heel[1] >= 0,
          `${body.heightM} m ${lift} e=${e} 後腳穿地`);
      }
    }
  }
});

// 2. 鏡像不變量：換邊（R↔L + X 鏡像）後左右需求完全互換、數值差 ≤ 1e-9。
for (const lift of SPLIT_LIFTS) {
  const P = defaultParams(lift);
  for (const e of [0, 0.5, 1]) {
    const orig = analyzeBilateral(lift, P, e);
    const swapped = analyzeBilateral(lift, P, e, swapMirror(orig.pose, orig.forces));
    compareSide(swapped.R, orig.L, `${lift}@${e} 鏡像 R←L`);
    compareSide(swapped.L, orig.R, `${lift}@${e} 鏡像 L←R`);
  }
}

// 3. 對照計畫書 §5.1 原型方向：H=0 時後腿出現大屈髖需求（hipExt 顯著為負）；
//    最佳 H > 0 顯著降低後腿屈髖需求與前腿髖伸需求，並使總肌肉成本嚴格低於或等於 H=0 與邊界。
for (const lift of SPLIT_LIFTS) {
  const P = defaultParams(lift);
  const at0 = analyzeSplitAtH(lift, P, 1, 0);
  const opt = analyze(lift, P, 1);
  const atMax = analyzeSplitAtH(lift, P, 1, opt.contacts.hMax);
  assert.ok(at0.L.dem.hipExt < -80, `${lift} H=0 時後腿應出現大屈髖需求（實際 ${at0.L.dem.hipExt.toFixed(1)} N·m）`);
  assert.ok(opt.contacts.H > 0, `${lift} 底點最佳 H 應為正值（實際 ${opt.contacts.H.toFixed(1)} N）`);
  assert.ok(Math.abs(opt.L.dem.hipExt) < Math.abs(at0.L.dem.hipExt) - 20,
    `${lift} 最佳 H 應顯著降低後腿屈髖需求（H=0: ${at0.L.dem.hipExt.toFixed(1)} → opt: ${opt.L.dem.hipExt.toFixed(1)}）`);
  assert.ok(opt.R.dem.hipExt < at0.R.dem.hipExt - 20,
    `${lift} 最佳 H 應降低前腿髖伸需求（H=0: ${at0.R.dem.hipExt.toFixed(1)} → opt: ${opt.R.dem.hipExt.toFixed(1)}）`);
  const optCost = opt.R.cost + opt.L.cost;
  assert.ok(optCost <= at0.R.cost + at0.L.cost + 1e-6, `${lift} 最佳 H 成本應 ≤ H=0`);
  assert.ok(optCost <= atMax.R.cost + atMax.L.cost + 1e-6, `${lift} 最佳 H 成本應 ≤ 摩擦上限`);
  assert.ok(opt.contacts.unimodal, `${lift} 底點成本曲線應單峰`);
}

// 4. 敏感度表（只輸出不判對錯）：frontShare 0.55／0.70／0.90 × H ∈ {0, 最佳值, 摩擦錐上限}
if (process.argv.includes('--sensitivity')) {
  console.log('\n=== 分腿站姿敏感度（底點 e=1，預設 1.75 m / 75 kg）===');
  for (const lift of SPLIT_LIFTS) {
    console.log(`\n[${lift}]`);
    console.log('| frontShare | H 條件 | H (N) | 前腿髖 (N·m) | 前腿膝 (N·m) | 後腿髖 (N·m) | 後腿膝 (N·m) | 總成本 |');
    console.log('|---:|---|---:|---:|---:|---:|---:|---:|');
    for (const fs of [0.55, 0.70, 0.90]) {
      const P = { ...defaultParams(lift), frontShare: fs };
      const opt = analyze(lift, P, 1);
      const hMax = opt.contacts.hMax;
      for (const [label, r] of [
        ['H = 0', analyzeSplitAtH(lift, P, 1, 0)],
        ['最佳 H', opt],
        ['摩擦上限', analyzeSplitAtH(lift, P, 1, hMax)],
      ]) {
        console.log(`| ${fs.toFixed(2)} | ${label} | ${r.contacts.H.toFixed(1)} | ${r.R.dem.hipExt.toFixed(1)} | ${r.R.dem.kneeExt.toFixed(1)} | ${r.L.dem.hipExt.toFixed(1)} | ${r.L.dem.kneeExt.toFixed(1)} | ${(r.R.cost + r.L.cost).toFixed(3)} |`);
      }
    }
  }
}

console.log(`分腿站姿 PASS：3 動作 × 3 身材 × 21 點；殘差 ≤ ${TOL}、摩擦錐、鏡像與 §5.1 方向全數通過`);
