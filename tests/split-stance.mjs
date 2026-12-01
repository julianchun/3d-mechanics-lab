// 分腿站姿（階段 2）：靜力平衡殘差、摩擦錐、外層迭代與不動點一致、三身材與非預設滑桿組合掃描、
// 後膝左右範圍、小腿／大腿線段對凳體 3D 淨空、H 局部最優（H±δ）、鏡像不變量、原型方向與敏感度掃描。
import assert from 'node:assert/strict';
import {
  analyze, analyzeBilateral, analyzeSplitAtH, BODY, checkSplitFinalizeBalance, createBody, defaultParams,
  isSplitNewtonConverged, LIFTS, reoptimizeSplitHOnPose, solveSplitHExact, SPLIT_BENCH_CLEAR_MARGIN,
  SPLIT_FOOT_HALF_WIDTH, SPLIT_FRICTION_MU, SPLIT_REAR_KNEE_LAT_RATIO, splitBenchClear, splitBenchIssue,
  splitRearForceLineLength, validate, withBody, withSplitNewtonTol,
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

function segIntersectsBox(a, b, bx, margin = 0) {
  let t0 = 0, t1 = 1;
  for (let i = 0; i < 3; i++) {
    const loB = bx.c[i] - bx.s[i] / 2 - margin;
    const hiB = bx.c[i] + bx.s[i] / 2 + margin;
    const d = b[i] - a[i];
    if (Math.abs(d) < 1e-12) {
      if (a[i] < loB || a[i] > hiB) return false;
    } else {
      let lo = (loB - a[i]) / d, hi = (hiB - a[i]) / d;
      if (lo > hi) [lo, hi] = [hi, lo];
      t0 = Math.max(t0, lo);
      t1 = Math.min(t1, hi);
      if (t0 > t1) return false;
    }
  }
  return true;
}

function compareSide(actual, expected, label) {
  assert.deepEqual(Object.keys(actual.dem).sort(), Object.keys(expected.dem).sort(), `${label}.dem 欄位`);
  for (const [k, v] of Object.entries(expected.dem)) near(actual.dem[k], v, `${label}.dem.${k}`);
  for (const [id, m] of Object.entries(expected.mus)) near(actual.mus[id].a, m.a, `${label}.mus.${id}`);
}

function assertValidSplitState(r, lift, P, label) {
  const { pose, contacts: ct } = r;
  assert.ok(pose.ok, `${label} pose.ok 應為 true`);
  assert.ok(ct && ct.ok, `${label} 接觸失敗：${ct?.warnings?.join('；')}`);
  for (const axis of ['F', 'M']) {
    ct.residual[axis].forEach((v, idx) => near(v, 0, `${label} 殘差 ${axis}[${idx}]`));
  }
  assert.ok(Math.abs(ct.frontShareActual - P.frontShare) <= 1e-6,
    `${label} 前腳份額 ${ct.frontShareActual} ≠ ${P.frontShare}`);
  for (const [name, c] of [['front', ct.front], ['rear', ct.rear]]) {
    const Fy = c.F[1];
    const Fh = Math.hypot(c.F[0], c.F[2]);
    assert.ok(Fy > 0, `${label} ${name} 離地`);
    assert.ok(Fh <= SPLIT_FRICTION_MU * Fy + 1e-9,
      `${label} ${name} 超出摩擦錐 (${Fh} > ${SPLIT_FRICTION_MU * Fy})`);
  }
  // 後膝左右偏移範圍檢查（≤ 0.55× 骨盆半寬，不跨過身體中線且不大幅外翻）
  const maxLat = SPLIT_REAR_KNEE_LAT_RATIO * BODY.hipHalf;
  const latOff = Math.abs(pose.L.knee[0] - pose.L.hip[0]);
  assert.ok(latOff <= maxLat + 1e-9,
    `${label} 後膝左右偏移 ${(latOff * 100).toFixed(2)} cm 超過上限 ${(maxLat * 100).toFixed(2)} cm`);
  // 不穿地、不穿凳、線段淨空
  assert.ok(pose.R.heel[1] >= 0 && pose.R.toe[1] >= 0 && pose.R.knee[1] >= 0.05, `${label} 前腿穿地`);
  assert.ok(pose.L.knee[1] >= 0.05, `${label} 後膝過低 (${pose.L.knee[1]})`);
  if (lift === 'bulgariansplitsquat') {
    const pad = pose.boxes[0];
    const benchTop = pad.c[1] + pad.s[1] / 2;
    const benchFrontZ = pad.c[2] + pad.s[2] / 2;
    assert.ok(pose.L.ankle[1] >= benchTop && pose.L.toe[1] >= benchTop,
      `${label} 後腳穿透凳面 (ankle=${pose.L.ankle[1]}, toe=${pose.L.toe[1]}, top=${benchTop})`);
    assert.ok(Math.abs(pose.L.ankle[0]) <= pad.s[0] / 2 - SPLIT_FOOT_HALF_WIDTH + 1e-9,
      `${label} 後腳懸出凳側 (|x|=${Math.abs(pose.L.ankle[0]).toFixed(4)} > ${(pad.s[0] / 2 - SPLIT_FOOT_HALF_WIDTH).toFixed(4)})`);
    assert.ok(pose.L.hip[2] >= benchFrontZ + 0.02 - 1e-9,
      `${label} 後髖未在凳前緣前方 (hipZ=${pose.L.hip[2]}, front=${benchFrontZ})`);
    for (const [bi, bx] of pose.boxes.entries()) {
      assert.ok(!segIntersectsBox(pose.L.knee, pose.L.ankle, bx, SPLIT_BENCH_CLEAR_MARGIN - 1e-6),
        `${label} 後小腿線段穿透凳體 box[${bi}]`);
      assert.ok(!segIntersectsBox(pose.L.hip, pose.L.knee, bx, SPLIT_BENCH_CLEAR_MARGIN - 1e-6),
        `${label} 後大腿線段穿透凳體 box[${bi}]`);
    }
    assert.ok(pose.R.hand[1] >= 0.12, `${label} 啞鈴過低`);
  } else {
    assert.ok(pose.L.toe[1] >= -1e-8 && pose.L.heel[1] >= 0, `${label} 後腳穿地`);
  }
}

const bodies = [
  createBody({ heightM: 1.5, massKg: 50, sex: 'female' }),
  createBody(),
  createBody({ heightM: 2.0, massKg: 110, sex: 'male' }),
];

// 1. 預設參數：三身材全行程（21 點）皆可達、不穿地／不穿凳、殘差 ≤ 1e-9、摩擦錐、後膝範圍、線段淨空。
for (const body of bodies) withBody(body, () => {
  for (const lift of SPLIT_LIFTS) {
    assert.deepEqual(LIFTS[lift].unilateral, { work: 'R', mode: 'split' });
    const P = defaultParams(lift);
    assert.equal(validate(lift, P), null, `${body.heightM} m ${lift} 預設 validate 應通過`);
    for (let i = 0; i <= 20; i++) {
      const e = i / 20;
      const r = analyze(lift, P, e);
      assertValidSplitState(r, lift, P, `${body.heightM} m ${lift} e=${e}`);
      if (lift !== 'bulgariansplitsquat') assert.equal(r.contacts.outerIters, 1, '平地分腿應 1 次外層迭代即精確');
      else assert.ok(r.contacts.outerIters <= 8, `預設保加利亞應於 8 次內收斂（實際 ${r.contacts.outerIters}）`);
    }
  }
});

// 2. 審查重現案例回歸鎖定：確保不丟錯、不接受壞姿勢、不穿凳、不崩壞後膝。
{
  // 審查 1：原本外層迭代在 e=41/48 丟錯卡死
  const p1 = { ...defaultParams('bulgariansplitsquat'), stride: 0.34, torso: 25, frontShare: 0.60 };
  const r1 = solveSplitHExact('bulgariansplitsquat', p1, 41 / 48);
  assertValidSplitState(r1, 'bulgariansplitsquat', p1, '審查 1 重現點');
  const reopt1 = reoptimizeSplitHOnPose('bulgariansplitsquat', p1, r1.pose, r1.contacts.hMax);
  assert.ok(Math.abs(reopt1.H - r1.contacts.H) <= 1e-4, `審查 1 最終姿勢重解 H 應一致 (${reopt1.H} vs ${r1.contacts.H})`);

  // 審查 2a / 2b：原本 Newton 未收斂卻回報 ok=true 或後膝大幅外翻
  for (const torso of [30, 35]) {
    const p2 = { ...defaultParams('bulgariansplitsquat'), stride: 0.34, torso, frontShare: 0.55 };
    const r2 = analyze('bulgariansplitsquat', p2, 1);
    assert.equal(r2.pose.ok, false, `審查 2 (torso=${torso}) 應判姿勢不成立`);
    assert.ok(r2.pose.conflict && r2.pose.conflict.length >= 6, `審查 2 (torso=${torso}) 須提供中文原因`);
    assert.notEqual(validate('bulgariansplitsquat', p2), null, `審查 2 (torso=${torso}) validate 應擋下`);
  }

  // 審查 2c / 3：1.5 m 身材滑桿極端值不跨中線、不穿凳
  withBody(bodies[0], () => {
    const p2c = { ...defaultParams('bulgariansplitsquat'), stride: 0.34, torso: 15, frontShare: 0.55 };
    const r2c = analyze('bulgariansplitsquat', p2c, 0);
    assert.ok(r2c.pose.L.knee[0] < 0, `1.5 m 後膝不得跨過身體中線 (x=${r2c.pose.L.knee[0]})`);
    if (r2c.pose.ok) assertValidSplitState(r2c, 'bulgariansplitsquat', p2c, '審查 2c');

    for (const ov of [{ frontShare: 0.55 }, { torso: 35 }]) {
      const p3 = { ...defaultParams('bulgariansplitsquat'), ...ov };
      const r3 = analyze('bulgariansplitsquat', p3, 1);
      assert.equal(r3.pose.ok, false, `1.5 m 保加利亞 ${JSON.stringify(ov)} 應因穿凳判不成立`);
      assert.ok(r3.pose.conflict.includes('平凳'), `原因應說明碰觸平凳：${r3.pose.conflict}`);
    }
  });

  // 2d. 複審 5 難收斂點（外層迭代實測 20 次；上限已提高至 50 次）
  const hardBody = createBody({ heightM: 1.79, massKg: 109, sex: 'female' });
  withBody(hardBody, () => {
    const pHard = { ...defaultParams('bulgariansplitsquat'), stride: 0.35, frontShare: 0.86, torso: 1, load: 32, depth: 0.06 };
    const rHard = solveSplitHExact('bulgariansplitsquat', pHard, 0.135);
    assertValidSplitState(rHard, 'bulgariansplitsquat', pHard, '複審 5 難收斂點');
    assert.ok(rHard.contacts.outerIters <= 50,
      `複審 5 難收斂點外層迭代應於上限 50 次內收斂（實際 ${rHard.contacts.outerIters}）`);
    const reoptHard = reoptimizeSplitHOnPose('bulgariansplitsquat', pHard, rHard.pose, rHard.contacts.hMax);
    assert.ok(Math.abs(reoptHard.H - rHard.contacts.H) <= 1e-4,
      `複審 5 最終姿勢重解 H 應一致 (${reoptHard.H} vs ${rHard.contacts.H})`);
    assert.equal(validate('bulgariansplitsquat', pHard), null, '複審 5 難收斂點 validate 應通過');
  });

  // 2e. Newton 殘差與 finalize 平衡／份額殘差檢查單元測試＋端對端鎖定（移除檢查即會失敗）
  assert.equal(isSplitNewtonConverged(0, 0), true, '零殘差應判定 Newton 收斂');
  assert.equal(isSplitNewtonConverged(1e-9, -1e-9), true, '容差邊界 1e-9 應判定收斂');
  assert.equal(isSplitNewtonConverged(1e-8, 0), false, 'Z 殘差超限應判未收斂');
  assert.equal(isSplitNewtonConverged(0, -2e-9), false, 'X 殘差超限應判未收斂');
  assert.equal(isSplitNewtonConverged(NaN, 0), false, 'NaN 應判未收斂');
  assert.equal(isSplitNewtonConverged(0, Infinity), false, 'Infinity 應判未收斂');

  const okContact = { ok: true, residual: { F: [0, 0, 0], M: [0, 0, 0] }, warnings: [] };
  assert.equal(checkSplitFinalizeBalance(0.70, 0.703, okContact), null, '份額與殘差合格應回傳 null');
  const shareErr = checkSplitFinalizeBalance(0.70, 0.706, okContact);
  assert.ok(typeof shareErr === 'string' && shareErr.includes('前腳負重比例'), `份額差 > 0.005 應回報中文原因：${shareErr}`);
  const momErr = checkSplitFinalizeBalance(0.70, 0.70, { ok: true, residual: { F: [0, 0, 0], M: [0, 2e-6, 0] }, warnings: [] });
  assert.ok(typeof momErr === 'string' && momErr.includes('殘差'), `力矩殘差 > 1e-6 應回報中文原因：${momErr}`);
  const frcErr = checkSplitFinalizeBalance(0.70, 0.70, { ok: true, residual: { F: [2e-6, 0, 0], M: [0, 0, 0] }, warnings: [] });
  assert.ok(typeof frcErr === 'string' && frcErr.includes('殘差'), `合力殘差 > 1e-6 應回報中文原因：${frcErr}`);
  const warnErr = checkSplitFinalizeBalance(0.70, 0.70, { ok: false, residual: { F: [0, 0, 0], M: [0, 0, 0] }, warnings: ['超出摩擦錐'] });
  assert.ok(typeof warnErr === 'string' && warnErr.includes('摩擦錐'), `contactRes.ok=false 應回報原因：${warnErr}`);

  // 端對端（Newton 呼叫端測試接縫）：注入不可能達成的容差，驗證 solveAtY 呼叫端未收斂時必設 pose.ok=false 與中文原因
  // （若將 biomech.js 的 newtonOk 寫死為 true 或刪掉 else cur.pose.ok = false，此測試必失敗）
  withSplitNewtonTol(-1, () => {
    const rNewtonFail = analyzeSplitAtH('splitsquat', defaultParams('splitsquat'), 0.5, 100);
    assert.equal(rNewtonFail.pose._reachOk, true, 'Newton 接縫案例雙腿幾何應可及');
    assert.equal(rNewtonFail.pose._newtonOk, false, 'Newton 容差注入為負時 _newtonOk 應為 false');
    assert.equal(rNewtonFail.pose.ok, false, 'Newton 未收斂時呼叫端必須將 pose.ok 設為 false');
    assert.ok(typeof rNewtonFail.pose.conflict === 'string' && rNewtonFail.pose.conflict.includes('平衡'),
      `Newton 未收斂應回報中文平衡原因：${rNewtonFail.pose.conflict}`);
    const vNewtonFail = validate('splitsquat', defaultParams('splitsquat'));
    assert.ok(typeof vNewtonFail === 'string' && vNewtonFail.includes('平衡'),
      `Newton 未收斂時 validate 應擋下並回報中文平衡原因：${vNewtonFail}`);
  });

  // 端對端：固定 H 超出摩擦錐時，姿勢幾何與 Newton 皆成立，只能被 finalize 平衡檢查擋下
  const rOverH = analyzeSplitAtH('splitsquat', defaultParams('splitsquat'), 0.5, 500);
  assert.equal(rOverH.pose._newtonOk, true, '端對端摩擦超限案例 Newton 應已收斂');
  assert.equal(rOverH.pose._reachOk, true, '端對端摩擦超限案例雙腿可及');
  assert.equal(rOverH.contacts.ok, false, '端對端 H=500 應觸發接觸摩擦超限');
  assert.equal(rOverH.pose.ok, false, 'finalize 必須因接觸不成立將 pose.ok 改為 false');
  assert.ok(rOverH.pose.conflict && rOverH.pose.conflict.includes('摩擦錐'), `finalize 應回報摩擦錐原因：${rOverH.pose.conflict}`);

  // 2f. 大腿線段對凳體淨空與後腳側邊界直接案例（小腿未碰凳、骨盆在凳前、僅大腿穿凳）
  const baseBulg = analyze('bulgariansplitsquat', defaultParams('bulgariansplitsquat'), 0.5);
  const pad0 = baseBulg.pose.boxes[0];
  const padFrontZ = pad0.c[2] + pad0.s[2] / 2;
  const padTopY = pad0.c[1] + pad0.s[1] / 2;
  const thighHitPose = {
    boxes: baseBulg.pose.boxes,
    L: {
      hip: [-0.10, padTopY + 0.03, padFrontZ + 0.04], // 位於凳前緣前方 4 cm（> 2 cm）
      knee: [-0.10, padTopY - 0.10, padFrontZ - 0.04], // 穿入凳墊下方，令大腿線段貫穿凳墊
      ankle: [-0.10, padTopY - 0.20, padFrontZ + 0.24], // 小腿斜向前下、全程低於凳墊底緣且遠離兩側凳腳
    },
  };
  assert.equal(baseBulg.pose.boxes.some((bx) => segIntersectsBox(thighHitPose.L.knee, thighHitPose.L.ankle, bx, SPLIT_BENCH_CLEAR_MARGIN)),
    false, '合成大腿穿凳案例的小腿線段必須不碰凳');
  assert.equal(baseBulg.pose.boxes.some((bx) => segIntersectsBox(thighHitPose.L.hip, thighHitPose.L.knee, bx, SPLIT_BENCH_CLEAR_MARGIN)),
    true, '合成大腿穿凳案例的大腿線段必須碰凳');
  assert.equal(splitBenchClear(thighHitPose), false, '僅大腿線段碰觸凳體時 splitBenchClear 必須回傳 false');
  const thighReason = splitBenchIssue(thighHitPose);
  assert.ok(typeof thighReason === 'string' && thighReason.includes('小腿或大腿') && thighReason.includes('平凳'),
    `大腿穿凳應回報專屬中文原因：${thighReason}`);
  const thighClearPose = {
    boxes: baseBulg.pose.boxes,
    L: { ...thighHitPose.L, knee: [-0.10, padTopY - 0.10, padFrontZ + 0.08] },
  };
  assert.equal(splitBenchClear(thighClearPose), true, '大腿移出凳體淨空後 splitBenchClear 應回傳 true');
  assert.equal(splitBenchIssue(thighClearPose), null, '淨空成立時 splitBenchIssue 應回傳 null');
  const overhangPose = {
    boxes: baseBulg.pose.boxes,
    L: {
      hip: [-0.10, padTopY + 0.25, padFrontZ + 0.12],
      knee: [-0.10, padTopY + 0.08, padFrontZ + 0.12],
      ankle: [-(pad0.s[0] / 2 - SPLIT_FOOT_HALF_WIDTH + 0.02), padTopY + 0.08, padFrontZ - 0.04],
    },
  };
  assert.equal(baseBulg.pose.boxes.some((bx) => segIntersectsBox(overhangPose.L.knee, overhangPose.L.ankle, bx, SPLIT_BENCH_CLEAR_MARGIN)),
    false, '合成懸側案例的小腿不應碰凳');
  assert.equal(baseBulg.pose.boxes.some((bx) => segIntersectsBox(overhangPose.L.hip, overhangPose.L.knee, bx, SPLIT_BENCH_CLEAR_MARGIN)),
    false, '合成懸側案例的大腿不應碰凳');
  assert.equal(splitBenchClear(overhangPose), false, '後踝超出凳墊左右邊界（扣半腳寬）時 splitBenchClear 應回傳 false');
  const overhangReason = splitBenchIssue(overhangPose);
  assert.ok(typeof overhangReason === 'string' && overhangReason.includes('左右邊界') && overhangReason.includes('平凳'),
    `後踝超出凳側應回報獨立中文原因：${overhangReason}`);
  const hipNearBenchPose = {
    boxes: baseBulg.pose.boxes,
    L: {
      hip: [-0.10, padTopY + 0.25, padFrontZ + 0.01], // 距凳前緣僅 1 cm（< 2 cm 下限）
      knee: [-0.10, padTopY + 0.10, padFrontZ + 0.12],
      ankle: [-0.10, padTopY + 0.08, padFrontZ - 0.04],
    },
  };
  assert.equal(baseBulg.pose.boxes.some((bx) => segIntersectsBox(hipNearBenchPose.L.knee, hipNearBenchPose.L.ankle, bx, SPLIT_BENCH_CLEAR_MARGIN)),
    false, '合成髖近凳緣案例的小腿不應碰凳');
  assert.equal(baseBulg.pose.boxes.some((bx) => segIntersectsBox(hipNearBenchPose.L.hip, hipNearBenchPose.L.knee, bx, SPLIT_BENCH_CLEAR_MARGIN)),
    false, '合成髖近凳緣案例的大腿不應碰凳');
  assert.equal(splitBenchClear(hipNearBenchPose), false, '髖位於凳前緣 2 cm 內時 splitBenchClear 應回傳 false');
  const hipReason = splitBenchIssue(hipNearBenchPose);
  assert.ok(typeof hipReason === 'string' && hipReason.includes('骨盆') && hipReason.includes('前緣') && hipReason.includes('平凳'),
    `髖過於靠近平凳前緣應回報獨立中文原因：${hipReason}`);
  assert.equal(new Set([thighReason, overhangReason, hipReason]).size, 3, '三種平凳衝突原因須各自獨立');

  // 2g. 後腳反力線共用長度函式檢核（前腳 > 75% 時固定在下限 0.35 m）
  near(splitRearForceLineLength({ contacts: { frontShareActual: 0.70 } }), 0.45, 'fs=0.70 後腳反力線長');
  near(splitRearForceLineLength({ contacts: { frontShareActual: 0.80 } }), 0.35, 'fs=0.80 後腳反力線夾限');
  near(splitRearForceLineLength({ contacts: { frontShareActual: 0.90 } }), 0.35, 'fs=0.90 後腳反力線夾限');
  near(splitRearForceLineLength({ contacts: { frontShareActual: 0.55 } }), 1.05 * (0.45 / 0.55), 'fs=0.55 後腳反力線長');
}

// 3. 滑桿端點與非預設組合掃描（三種身材 × 三動作 × 中間 e 值）：不得丟錯，有效點嚴格滿足力學與淨空，無效點須有中文原因。
let sweepCount = 0, sweepOk = 0, sweepRejected = 0;
for (const body of bodies) withBody(body, () => {
  for (const lift of SPLIT_LIFTS) {
    const base = defaultParams(lift);
    const strides = lift === 'splitsquat' ? [0.30, 0.42, 0.54] : [0.34, 0.44, 0.54];
    const loads = lift === 'splitsquat' ? [undefined] : [4, 36];
    for (const stride of strides) {
      for (const frontShare of [0.55, 0.70, 0.90]) {
        for (const torso of [0, 15, 35]) {
          for (const depth of [0, 1]) {
            for (const load of loads) {
              const P = { ...base, stride, frontShare, torso, depth, ...(load !== undefined ? { load } : {}) };
              for (const e of [0, 0.37, 0.5, 0.83, 1]) {
                sweepCount++;
                const r = analyze(lift, P, e);
                const tag = `${body.heightM}m ${lift} s=${stride} fs=${frontShare} t=${torso} d=${depth} e=${e}`;
                if (r.pose.ok) {
                  sweepOk++;
                  assertValidSplitState(r, lift, P, tag);
                } else {
                  sweepRejected++;
                  assert.ok(typeof r.pose.conflict === 'string' && r.pose.conflict.length >= 6,
                    `${tag} pose.ok=false 卻缺少中文原因`);
                }
              }
            }
          }
        }
      }
    }
  }
});
// 鎖住掃描總數與可達／擋下下限（實測 4050 點中可達 3615、淨空／平衡擋下 435），避免淨空或平衡檢查靜默失效
assert.equal(sweepCount, 4050, `掃描總點數應為 4050（實際 ${sweepCount}）`);
assert.ok(sweepOk >= 3605 && sweepRejected >= 430,
  `掃描可達／擋下數量異常：可達 ${sweepOk}（下限 3605）、擋下 ${sweepRejected}（下限 430）`);

// 4. H 局部最優（H±δ 成本不更低，除非碰到摩擦錐邊界）與最終姿勢重解 H 一致性檢查（涵蓋內部最優、負 H 與邊界解）。
const hOptCases = [
  ['splitsquat', defaultParams('splitsquat'), 0, '分腿蹲頂點（內部正 H）'],
  ['splitsquat', defaultParams('splitsquat'), 1, '分腿蹲底點（邊界 H）'],
  ['splitsquat', { ...defaultParams('splitsquat'), frontShare: 0.90 }, 1, '分腿蹲 fs=0.90 底點（內部正 H）'],
  ['splitsquat', { ...defaultParams('splitsquat'), stride: 0.30, torso: 0, frontShare: 0.90 }, 0, '分腿蹲短站距直立 fs=0.90 頂點（內部負 H）'],
  ['bulgariansplitsquat', defaultParams('bulgariansplitsquat'), 1, '保加利亞底點（邊界 H）'],
  ['bulgariansplitsquat', { ...defaultParams('bulgariansplitsquat'), stride: 0.34, torso: 25, frontShare: 0.60 }, 41 / 48, '保加利亞非預設內部點'],
  ['bulgariansplitsquat', { ...defaultParams('bulgariansplitsquat'), frontShare: 0.90, torso: 0 }, 0, '保加利亞 fs=0.90 直立頂點（內部 H）'],
  ['staticlunge', { ...defaultParams('staticlunge'), frontShare: 0.90 }, 0.37, '弓步 fs=0.90 中間 e'],
];
const DELTA_H = 0.5;
for (const [lift, P, e, label] of hOptCases) {
  const exact = solveSplitHExact(lift, P, e);
  assertValidSplitState(exact, lift, P, label);
  const { H, hMax } = exact.contacts;
  const cOpt = exact.R.cost + exact.L.cost;
  // (a) 最終姿勢上重解 H，驗證不動點一致 ≤ 1e-4 N
  const reopt = reoptimizeSplitHOnPose(lift, P, exact.pose, hMax);
  assert.ok(Math.abs(reopt.H - H) <= 1e-4,
    `${label} 最終姿勢重解 H 不一致：原 ${H.toFixed(5)} vs 重解 ${reopt.H.toFixed(5)} N`);
  // (b) 最終姿勢上 H ± δ（未超出摩擦錐邊界者）成本不得更低（嚴格局部最優檢查）
  const cAtH = reopt.costAt(H);
  assert.ok(Math.abs(cAtH - cOpt) <= 1e-6, `${label} costAt(H) 與完整 analyze 成本應一致`);
  for (const dir of [-1, 1]) {
    const hPert = H + dir * DELTA_H;
    if (Math.abs(hPert) > hMax) continue; // 超出摩擦錐邊界者跳過
    const cPert = reopt.costAt(hPert);
    assert.ok(cPert >= cAtH - 1e-6,
      `${label} 最終姿勢下 H=${H.toFixed(2)} 偏移 ${dir > 0 ? '+' : ''}${DELTA_H} N 後成本更低 (${cPert.toFixed(6)} < ${cAtH.toFixed(6)})`);
    if (lift !== 'bulgariansplitsquat') {
      const pert = analyzeSplitAtH(lift, P, e, hPert);
      assert.ok(pert.R.cost + pert.L.cost >= cOpt - 1e-6,
        `${label} 平地完整重算 H 偏移後成本更低`);
    }
  }
  // (c) 內插路徑 analyze() 與精確路徑 solveSplitHExact() 的偏差合理（成本差 ≤ 0.005）
  const interp = analyze(lift, P, e);
  assertValidSplitState(interp, lift, P, `${label} (interp)`);
  const cInterp = interp.R.cost + interp.L.cost;
  assert.ok(Math.abs(cInterp - cOpt) <= 0.005,
    `${label} 內插與精確成本差過大 (${cInterp.toFixed(5)} vs ${cOpt.toFixed(5)})`);
}
// 4b. 分段內插誤差檢查（9 固定節點＋摩擦錐轉折二分與曲率自適應細分）：
// 逐一取 8 個非二進分點（保證走內插路徑），比較 H、前後腿髖／膝力矩與總成本對精確解的誤差。
// 注意：下方各組容差僅針對所列測試案例訂定，**並非**全滑桿空間的全域上限（1,100 組隨機抽樣 × 49 點所見最大誤差見 methods.md）。
// 若將節點退化為 [0, 1] 並停用細分，平滑曲線誤差將升至 dH ≈ 4–10 N、力矩 ≈ 1.5–7.3 N·m，此區段必會失敗。
const INTERP_SAMPLES = [0.05, 0.19, 0.31, 0.44, 0.57, 0.69, 0.81, 0.94];
const interpCases = [
  ['splitsquat', defaultParams('splitsquat'), '分腿蹲預設', { dH: 0.5, dMom: 0.4, dCost: 0.001 }],
  ['splitsquat', { ...defaultParams('splitsquat'), stride: 0.42, torso: 10, frontShare: 0.90 }, '分腿蹲 fs=0.90', { dH: 0.6, dMom: 0.4, dCost: 0.001 }],
  ['bulgariansplitsquat', { ...defaultParams('bulgariansplitsquat'), stride: 0.42, torso: 0, frontShare: 0.90 }, '保加利亞 fs=0.90 直立', { dH: 0.5, dMom: 0.3, dCost: 0.001 }],
  ['bulgariansplitsquat', { ...defaultParams('bulgariansplitsquat'), stride: 0.34, torso: 25, frontShare: 0.60 }, '保加利亞陡變內部點（非全域上限）', { dH: 1.0, dMom: 0.6, dCost: 0.002 }],
  ['staticlunge', { ...defaultParams('staticlunge'), frontShare: 0.90 }, '弓步 fs=0.90', { dH: 0.5, dMom: 0.3, dCost: 0.001 }],
];
let interpChecks = 0;
for (const [lift, P, label, tol] of interpCases) {
  for (const e of INTERP_SAMPLES) {
    const exact = solveSplitHExact(lift, P, e);
    if (!exact.pose.ok) continue;
    const interp = analyze(lift, P, e);
    assertValidSplitState(interp, lift, P, `${label}@${e} (interp)`);
    assert.equal(interp.contacts.interpolated, true, `${label}@${e} 應走內插路徑`);
    const dH = Math.abs(interp.contacts.H - exact.contacts.H);
    const dHipR = Math.abs(interp.R.dem.hipExt - exact.R.dem.hipExt);
    const dKneeR = Math.abs(interp.R.dem.kneeExt - exact.R.dem.kneeExt);
    const dHipL = Math.abs(interp.L.dem.hipExt - exact.L.dem.hipExt);
    const dKneeL = Math.abs(interp.L.dem.kneeExt - exact.L.dem.kneeExt);
    const dCost = Math.abs((interp.R.cost + interp.L.cost) - (exact.R.cost + exact.L.cost));
    assert.ok(dH <= tol.dH, `${label}@${e} 內插 H 誤差 ${dH.toFixed(3)} N > ${tol.dH} N`);
    assert.ok(dHipR <= tol.dMom && dKneeR <= tol.dMom && dHipL <= tol.dMom && dKneeL <= tol.dMom,
      `${label}@${e} 內插力矩誤差過大 (R: ${dHipR.toFixed(2)}/${dKneeR.toFixed(2)}, L: ${dHipL.toFixed(2)}/${dKneeL.toFixed(2)} > ${tol.dMom} N·m)`);
    assert.ok(dCost <= tol.dCost, `${label}@${e} 內插成本誤差 ${dCost.toFixed(5)} > ${tol.dCost}`);
    interpChecks++;
  }
}
assert.ok(interpChecks >= 36, `內插檢核點數不足（實際 ${interpChecks}）`);

// 4c. 審查必修 1 重現組合（跨摩擦錐轉折點陡跳）：e∈[0,1] 每 0.01 取點，要求 |ΔH| ≤ 2 N、各關節力矩差 ≤ 1.5 N·m
{
  const reproBody = createBody({ heightM: 1.878, massKg: 58.4, sex: 'male' });
  const pRepro = { ...defaultParams('bulgariansplitsquat'), stride: 0.35, frontShare: 0.61, torso: 31, load: 30, depth: 0.45 };
  withBody(reproBody, () => {
    assert.equal(validate('bulgariansplitsquat', pRepro), null, '審查必修 1 重現組合 validate 應通過');
    for (let i = 0; i <= 100; i++) {
      const e = i / 100;
      const exact = solveSplitHExact('bulgariansplitsquat', pRepro, e);
      const interp = analyze('bulgariansplitsquat', pRepro, e);
      assertValidSplitState(interp, 'bulgariansplitsquat', pRepro, `審查重現@${e.toFixed(2)}`);
      const dH = Math.abs(interp.contacts.H - exact.contacts.H);
      assert.ok(dH <= 2.0, `審查重現@${e.toFixed(2)} |ΔH|=${dH.toFixed(3)} N > 2 N`);
      for (const side of ['R', 'L']) {
        for (const [axis, exVal] of Object.entries(exact[side].dem)) {
          const dMom = Math.abs(interp[side].dem[axis] - exVal);
          assert.ok(dMom <= 1.5, `審查重現@${e.toFixed(2)} ${side}.${axis} 力矩差 ${dMom.toFixed(3)} > 1.5 N·m`);
        }
      }
    }
  });
  // 起點段非觸界陡彎案例（鎖定曲率自適應細分）
  const steepBody = createBody({ heightM: 1.977, massKg: 95.8, sex: 'female' });
  const pSteep = { stride: 0.36, frontShare: 0.62, torso: 31, depth: 0.96, load: 22, brace: 0.3, prefGA: -0.88, prefGH: -0.46 };
  withBody(steepBody, () => {
    for (const e of [2 / 48, 3 / 48]) {
      const exact = solveSplitHExact('staticlunge', pSteep, e);
      const interp = analyze('staticlunge', pSteep, e);
      const dH = Math.abs(interp.contacts.H - exact.contacts.H);
      const dHip = Math.max(Math.abs(interp.R.dem.hipExt - exact.R.dem.hipExt), Math.abs(interp.L.dem.hipExt - exact.L.dem.hipExt));
      assert.ok(dH <= 2.0 && dHip <= 1.5, `起點段陡彎@${e.toFixed(4)} 誤差超限 (dH=${dH.toFixed(2)}, dHip=${dHip.toFixed(2)})`);
    }
  });
}

// 確認負 H 案例確實出現負值（驗證介面負向文字分支有真實物理場景）
assert.ok(solveSplitHExact('splitsquat', { ...defaultParams('splitsquat'), stride: 0.30, torso: 0, frontShare: 0.90 }, 0).contacts.H < -5,
  '短站距直立 fs=0.90 頂點應為負 H');

// 5. 鏡像不變量：換邊（R↔L + X 鏡像）後左右需求完全互換、數值差 ≤ 1e-9。
for (const lift of SPLIT_LIFTS) {
  const P = defaultParams(lift);
  for (const e of [0, 0.5, 1]) {
    const orig = analyzeBilateral(lift, P, e);
    const swapped = analyzeBilateral(lift, P, e, swapMirror(orig.pose, orig.forces));
    compareSide(swapped.R, orig.L, `${lift}@${e} 鏡像 R←L`);
    compareSide(swapped.L, orig.R, `${lift}@${e} 鏡像 L←R`);
  }
}

// 6. 對照計畫書 §5.1 原型方向：H=0 時後腿出現大屈髖需求（hipExt 顯著為負）；
//    最佳 H > 0 顯著降低後腿屈髖需求與前腿髖伸需求，並使總肌肉成本嚴格低於或等於 H=0。
for (const lift of SPLIT_LIFTS) {
  const P = defaultParams(lift);
  const at0 = analyzeSplitAtH(lift, P, 1, 0);
  const opt = analyze(lift, P, 1);
  assert.ok(at0.L.dem.hipExt < -80, `${lift} H=0 時後腿應出現大屈髖需求（實際 ${at0.L.dem.hipExt.toFixed(1)} N·m）`);
  assert.ok(opt.contacts.H > 0, `${lift} 底點最佳 H 應為正值（實際 ${opt.contacts.H.toFixed(1)} N）`);
  assert.ok(Math.abs(opt.L.dem.hipExt) < Math.abs(at0.L.dem.hipExt) - 20,
    `${lift} 最佳 H 應顯著降低後腿屈髖需求（H=0: ${at0.L.dem.hipExt.toFixed(1)} → opt: ${opt.L.dem.hipExt.toFixed(1)}）`);
  assert.ok(opt.R.dem.hipExt < at0.R.dem.hipExt - 20,
    `${lift} 最佳 H 應降低前腿髖伸需求（H=0: ${at0.R.dem.hipExt.toFixed(1)} → opt: ${opt.R.dem.hipExt.toFixed(1)}）`);
  assert.ok(opt.R.cost + opt.L.cost < at0.R.cost + at0.L.cost - 0.1, `${lift} 最佳 H 成本應顯著低於 H=0`);
  assert.ok(opt.contacts.unimodal, `${lift} 底點成本曲線應單峰`);
}

// 7. 敏感度表（只輸出不判對錯）：frontShare 0.55／0.70／0.90 × H ∈ {0, 最佳值, 摩擦錐上限}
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

console.log(`分腿站姿 PASS：預設 3×3×21 + 非預設端點掃描 ${sweepCount} 點（可達 ${sweepOk}、淨空／平衡擋下 ${sweepRejected}）、H 局部最優與重解一致、殘差 ≤ ${TOL}`);
