// 新器械的可及範圍、握把軌跡、站姿平衡、扶手反力、頂點連續性及鐘擺力矩檢查。
import assert from 'node:assert/strict';
import { analyze, createBody, defaultParams, footMidZ, MACHINES, segmentPoints, withBody } from '../src/biomech.js';

const G = 9.81;
const deg = (r) => r * 180 / Math.PI;
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const crossX = (r, f) => r[1] * f[2] - r[2] * f[1];
const totalDownOf = (pose, body, loadKg) => (segmentPoints(pose).reduce((s, [, m]) => s + 2 * m, 0) * body.mass + loadKg) * G;

const b15 = createBody({ heightM: 1.5, massKg: 50, sex: 'female' });
const b175 = createBody();
const b20 = createBody({ heightM: 2, massKg: 110, sex: 'male' });
const bodies = [b15, b175, b20];
// 對應 tests/plausibility.mjs 的腰帶深蹲 model:footBalance 已知問題點數（N=40，共 41 點）。
const EXPECTED_BELT_OFF_MID = new Map([[1.5, 18], [1.75, 13], [2, 8]]);

for (const body of bodies) withBody(body, () => {
  const row = defaultParams('chestsupportedrowmachine');
  const top = analyze('chestsupportedrowmachine', row, 0).pose;
  const bottom = analyze('chestsupportedrowmachine', row, 1).pose;
  const forward = (pose) => pose.R.hand[2] - pose.R.shoulder[2];
  assert.ok(forward(bottom) - forward(top) > 0.25, '胸靠機握把應向胸前移動');
  for (let i = 0; i <= 20; i++) {
    const e = i / 20;
    const pose = analyze('chestsupportedrowmachine', row, e).pose;
    assert.ok(pose.ok && pose.R.elbow[1] < pose.R.shoulder[1], `${body.heightM} m 胸靠機 e=${e} 手肘位置`);
  }

  const tbar = defaultParams('tbarrow');
  const pivotZ = -1.45 + 0.10 * Math.max(0, body.heightM - 1.75);
  for (let i = 0; i <= 20; i++) {
    const e = i / 20;
    const pose = analyze('tbarrow', tbar, e).pose;
    const radius = Math.hypot(pose.bar[1] - 0.08, pose.bar[2] - pivotZ);
    assert.ok(pose.ok && Math.abs(radius - 1.61) < 1e-6, `${body.heightM} m T 槓 e=${e} 圓弧`);
    assert.ok(Math.abs(pose.cop[2] - footMidZ(pose)) < 0.0015, `${body.heightM} m T 槓 e=${e} 足中段平衡`);
  }

  // 腰帶深蹲：預設參數全行程足壓中心落在腳掌內；足中段容差 1 cm，達不到的點須有畫面提示且點數與已知問題一致。
  const belt = defaultParams('beltsquat');
  let offMidCount = 0;
  for (let i = 0; i <= 40; i++) {
    const e = i / 40;
    const res = analyze('beltsquat', belt, e);
    const { pose } = res;
    assert.ok(pose.ok, `${body.heightM} m 腰帶蹲 e=${e} 姿勢可達`);
    assert.ok(pose.cop[2] >= pose.R.heel[2] - 1e-9 && pose.cop[2] <= pose.R.toe[2] + 1e-9,
      `${body.heightM} m 腰帶蹲 e=${e} 預設參數壓力中心落在腳掌內`);
    assert.ok(pose.contacts?.ok, `${body.heightM} m 腰帶蹲 e=${e} 接觸平衡`);
    assert.equal(pose.support.hand[1], 0, `${body.heightM} m 腰帶蹲預設扶手不出力`);
    assert.ok(!pose.warn.some((w) => w.includes('重心落在腳跟後方')), `${body.heightM} m 腰帶蹲預設無腳跟後方失衡`);
    const midErr = Math.abs(pose.cop[2] - footMidZ(pose));
    if (midErr > 0.01) {
      offMidCount++;
      assert.ok(pose.warn.some((w) => w.includes('無法維持足中段平衡')),
        `${body.heightM} m 腰帶蹲 e=${e} 偏離足中段 ${(midErr * 100).toFixed(2)} cm 應有畫面提示`);
    }
  }
  assert.equal(offMidCount, EXPECTED_BELT_OFF_MID.get(body.heightM),
    `${body.heightM} m 腰帶蹲偏離足中段 >1 cm 點數須與已知問題一致`);

  // 收緊踝活動度上限不應反向改善足中段平衡（驗證無 38°→65° 上限跳變）。
  const freeBot = analyze('beltsquat', belt, 1).pose;
  const cap40Bot = analyze('beltsquat', { ...belt, ankleDfCap: '40' }, 1).pose;
  assert.ok(Math.abs(cap40Bot.cop[2] - footMidZ(cap40Bot)) >= Math.abs(freeBot.cop[2] - footMidZ(freeBot)) - 1e-6,
    `${body.heightM} m 腰帶蹲設踝上限 40° 不應比不限制更接近足中段`);

  // 腰帶深蹲頂點與細步長連續性：e=0 與 e>0 同一求解路徑，無跳變。
  // 上限依據：
  // 1) 骨盆位移：全行程大腿弧長 Lt·gam(1) ≤ 0.503·1.68 ≈ 0.85 m，步長 Δe=1e-3 時連續位移 ≤ 1.5 mm；
  // 2) 軀幹角：接近 85° 解剖上限時 d(comZ)/d(phi) ∝ cos(phi) 降至 cos(85°)≈0.087，使局部 |dphi/de| 放大至 ~1.3–2.4°/1e-3，
  //    故步長 Δe=1e-3 的平滑上限取 3.0°，起點 e=0→1e-6 取 0.01° 與 0.01 mm。
  const p0 = analyze('beltsquat', belt, 0).pose;
  const pTiny = analyze('beltsquat', belt, 1e-6).pose;
  assert.ok(Math.abs(deg(pTiny.phi - p0.phi)) < 0.01, `${body.heightM} m 腰帶蹲頂點 phi 不連續`);
  assert.ok(Math.hypot(pTiny.Pc[1] - p0.Pc[1], pTiny.Pc[2] - p0.Pc[2]) < 1e-5, `${body.heightM} m 腰帶蹲頂點骨盆位置不連續`);
  let prevPose = p0;
  for (let i = 1; i <= 1000; i++) {
    const cur = analyze('beltsquat', belt, i / 1000).pose;
    const dPhi = Math.abs(deg(cur.phi - prevPose.phi));
    const dPcMm = Math.hypot(cur.Pc[1] - prevPose.Pc[1], cur.Pc[2] - prevPose.Pc[2]) * 1000;
    assert.ok(dPhi <= 3.0, `${body.heightM} m 腰帶蹲 e=${(i / 1000).toFixed(3)} phi 步長跳變 ${dPhi.toFixed(3)}° > 3.0°`);
    assert.ok(dPcMm <= 1.5, `${body.heightM} m 腰帶蹲 e=${(i / 1000).toFixed(3)} 骨盆步長跳變 ${dPcMm.toFixed(3)} mm > 1.5 mm`);
    prevPose = cur;
  }

  // 扶手輔助：掃描 e × 踝上限 × 負重 × 扶手設定；手力必須嚴格等於設定值（含 50% 上限），超出腳掌立即警告。
  for (const ankleDfCap of ['off', '25', '30']) {
    for (const load of [28, 60, 140]) {
      for (const handAssist of [0, 5, 15, 25]) {
        for (const e of [0, 0.5, 0.7, 0.9, 1]) {
          const P = { ...belt, ankleDfCap, load, handAssist };
          const r = analyze('beltsquat', P, e);
          const { pose } = r;
          const totalDown = totalDownOf(pose, body, load);
          const expectedHand = Math.min(handAssist * G, 0.5 * totalDown);
          const actualHand = 2 * pose.support.hand[1];
          const actualFoot = 2 * pose.support.foot[1];
          const maxRes = Math.max(...pose.contacts.residual.F.map(Math.abs), ...pose.contacts.residual.M.map(Math.abs));
          assert.ok(pose.ok && pose.contacts.ok && maxRes <= 1e-9,
            `${body.heightM} m 腰帶蹲 cap=${ankleDfCap} load=${load} hand=${handAssist} e=${e} 平衡失敗`);
          assert.ok(Math.abs(actualHand - expectedHand) <= 1e-6,
            `${body.heightM} m 腰帶蹲手力 ${actualHand} ≠ 設定 ${expectedHand}`);
          assert.ok(Math.abs(actualHand + actualFoot - totalDown) <= 1e-6,
            `${body.heightM} m 腰帶蹲手腳總垂直力未等於總重`);
          if (pose.cop[2] < pose.R.heel[2] - 1e-9) {
            assert.ok(pose.warn.some((w) => w.includes('重心落在腳跟後方')),
              `${body.heightM} m 腰帶蹲壓力中心超出腳跟未立即警告`);
          }
          if (pose.cop[2] > pose.R.toe[2] + 1e-9) {
            assert.ok(pose.warn.some((w) => w.includes('重心落在腳尖前方')),
              `${body.heightM} m 腰帶蹲壓力中心超出腳尖未立即警告`);
          }
        }
      }
    }
  }
  // 扶手輔助超過總重 50% 上限時應截斷並顯示提示。
  const overCap = analyze('beltsquat', { ...belt, load: 28, handAssist: 100 }, 0.5).pose;
  const maxHand = 0.5 * totalDownOf(overCap, body, 28);
  assert.ok(Math.abs(2 * overCap.support.hand[1] - maxHand) <= 1e-6, `${body.heightM} m 扶手 50% 上限截斷數值`);
  assert.ok(overCap.warn.some((w) => w.includes('超過總重 50% 上限')), `${body.heightM} m 扶手 50% 上限應顯示提示`);

  // 鐘擺深蹲：任何身材與站距頂端皆歸一化至滑桿設定值；人體所受擺臂合力對轉軸力矩除以骨盆切線力臂等於曲線設定值。
  const pend = defaultParams('pendulumsquat');
  const M = MACHINES.pendulumsquat;
  const pivot = [0, M.pivotY, M.pivotZ];
  for (const stance of [0, 0.4, 1]) {
    const pTop = analyze('pendulumsquat', { ...pend, stance }, 0).pose;
    assert.ok(Math.abs(pTop.effectiveLoadKg - pend.load) <= 1e-6,
      `${body.heightM} m 鐘擺蹲 stance=${stance} 頂端等效阻力應等於 ${pend.load} kg，實得 ${pTop.effectiveLoadKg}`);
  }
  let prevLoad = Infinity, prevAlpha = Infinity;
  for (let i = 0; i <= 20; i++) {
    const e = i / 20;
    const res = analyze('pendulumsquat', pend, e);
    const { pose } = res;
    assert.ok(pose.ok, `${body.heightM} m 鐘擺蹲 e=${e} 姿勢可達`);
    assert.ok(pose.contacts?.ok, `${body.heightM} m 鐘擺蹲 e=${e} 接觸求解通過`);
    const maxRes = Math.max(...pose.contacts.residual.F.map(Math.abs), ...pose.contacts.residual.M.map(Math.abs));
    assert.ok(maxRes <= 1e-9, `${body.heightM} m 鐘擺蹲 e=${e} 平衡殘差`);
    const padN = pose.support.N[1] * pose.f[1] + pose.support.N[2] * pose.f[2];
    assert.ok(padN > 0, `${body.heightM} m 鐘擺蹲 e=${e} 背墊為正向受壓`);
    assert.ok(pose.pendulumAlpha < prevAlpha && pose.effectiveLoadKg < prevLoad,
      `${body.heightM} m 鐘擺蹲 e=${e} 擺角與上重下輕阻力應單調下降`);
    const pivotMoment = 2 * (crossX(sub(pose.R.shoulder, pivot), pose.support.T)
      + crossX(sub(pose.contact.p, pivot), pose.support.N));
    const equivKg = pivotMoment / (M.radius * G);
    assert.ok(Math.abs(equivKg - pose.effectiveLoadKg) <= 0.1,
      `${body.heightM} m 鐘擺蹲 e=${e} 轉軸力矩等效 ${equivKg.toFixed(3)} kg ≠ 設定 ${pose.effectiveLoadKg.toFixed(3)} kg`);
    prevAlpha = pose.pendulumAlpha; prevLoad = pose.effectiveLoadKg;
  }
  const pend0 = analyze('pendulumsquat', pend, 0);
  const pend1 = analyze('pendulumsquat', pend, 1);
  assert.ok(pend1.pose.phi > pend0.pose.phi, `${body.heightM} m 鐘擺蹲背墊應隨擺臂轉動`);
  assert.ok(pend1.dem.trunkExt > 0, `${body.heightM} m 鐘擺蹲底點軀幹伸展需求應為正`);
});

// 審查 1 與審查 6 的所有重現組合：手力等於設定值，超出腳跟立即警告（無 2 cm 延遲）。
const reviewCases = [
  [b175, { ankleDfCap: '25', handAssist: 5 }, 0.9],
  [b175, { ankleDfCap: '25', handAssist: 5 }, 0.7],
  [b15, { ankleDfCap: '30', handAssist: 15 }, 0.9],
  [b15, { load: 140, handAssist: 25 }, 0.825],
  [b15, { load: 140, handAssist: 25 }, 0.85],
  [b15, { load: 140, handAssist: 25 }, 0.875],
  [b15, { load: 140, handAssist: 25 }, 0.95],
];
for (const [body, override, e] of reviewCases) withBody(body, () => {
  const P = { ...defaultParams('beltsquat'), ...override };
  const r = analyze('beltsquat', P, e);
  const expectedHand = Math.min(P.handAssist * G, 0.5 * totalDownOf(r.pose, body, P.load));
  assert.ok(Math.abs(2 * r.pose.support.hand[1] - expectedHand) <= 1e-6,
    `審查重現組合 ${body.heightM} m ${JSON.stringify(override)} e=${e} 手力應等於設定值`);
  assert.ok(r.pose.contacts.ok, `審查重現組合 ${body.heightM} m ${JSON.stringify(override)} e=${e} 應平衡`);
  assert.ok(r.mus.vasti.a > 0.1, `審查重現組合 ${body.heightM} m ${JSON.stringify(override)} e=${e} 股廣肌應有合理負荷`);
});
withBody(b175, () => {
  const r = analyze('beltsquat', { ...defaultParams('beltsquat'), ankleDfCap: '30' }, 1);
  assert.ok(r.pose.cop[2] < r.pose.R.heel[2] && r.pose.cop[2] > r.pose.R.heel[2] - 0.02,
    '審查 6 重現：預設 1.75 m 踝上限 30° 應超出腳跟但小於 2 cm');
  assert.ok(r.pose.warn.some((w) => w.includes('重心落在腳跟後方')),
    '審查 6 重現：一超出腳跟即應顯示警告');
});

console.log('新增器械握把軌跡、腰帶深蹲平衡／連續性／扶手反力、鐘擺深蹲轉軸力矩與頂端歸一化、T 槓圓弧 PASS');
