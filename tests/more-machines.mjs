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
// 對應 tests/plausibility.mjs 的腰帶深蹲 model:footBalance 已知問題點數（N=40，共 41 點，預設 torso=15°、handAssist=0）。
const EXPECTED_BELT_OFF_MID = new Map([[1.5, 25], [1.75, 25], [2, 24]]);
const EXPECTED_BELT_OUTSIDE = new Map([[1.5, 8], [1.75, 10], [2, 12]]);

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

  // 腰帶深蹲：軀幹前傾由技術參數 torso 與深度 e 決定（phi = torso·e，無 165° 逐動作上限）；
  // 小腿在踝活動度內求足中段平衡，達不到時由實際 pose.cop 顯示單句提示與所需扶手垂直力，且點數與已知問題一致。
  const belt = defaultParams('beltsquat');
  let offMidCount = 0, outsideCount = 0;
  for (let i = 0; i <= 40; i++) {
    const e = i / 40;
    const res = analyze('beltsquat', belt, e);
    const { pose } = res;
    assert.ok(pose.ok, `${body.heightM} m 腰帶蹲 e=${e} 姿勢可達`);
    assert.ok(pose.contacts?.ok, `${body.heightM} m 腰帶蹲 e=${e} 接觸平衡`);
    assert.equal(pose.support.hand[1], 0, `${body.heightM} m 腰帶蹲預設扶手不出力`);
    assert.ok(Math.abs(deg(pose.phi) - belt.torso * e) <= 1e-9,
      `${body.heightM} m 腰帶蹲 e=${e} 軀幹前傾應等於 torso·e`);
    const mid = footMidZ(pose);
    const midErr = Math.abs(pose.cop[2] - mid);
    const behindHeel = pose.cop[2] < pose.R.heel[2] - 1e-9;
    const aheadToe = pose.cop[2] > pose.R.toe[2] + 1e-9;
    if (midErr > 0.01) {
      offMidCount++;
      assert.ok(pose.warn.some((w) => w.includes('需扶手約') || w.includes('無法回到腳掌中段')),
        `${body.heightM} m 腰帶蹲 e=${e} 偏離足中段 ${(midErr * 100).toFixed(2)} cm 應提示所需扶手力`);
      assert.ok(pose.requiredHandKg !== null && pose.requiredHandKg > 0,
        `${body.heightM} m 腰帶蹲 e=${e} 應算出有限的所需扶手垂直力`);
      // 驗證所需扶手垂直力的靜力矩精確性：若施加該垂直力（不計 50% 截斷），足壓中心精確回到足中段。
      const totalDown = totalDownOf(pose, body, belt.load);
      const reqN = pose.requiredHandKg * G;
      const zCom = pose.cop[2];
      const copWithReq = (totalDown * zCom - reqN * pose.R.hand[2]) / (totalDown - reqN);
      assert.ok(Math.abs(copWithReq - mid) <= 1e-6,
        `${body.heightM} m 腰帶蹲 e=${e} 所需扶手力代入後足壓中心應回到足中段`);
    }
    if (behindHeel || aheadToe) {
      outsideCount++;
      assert.ok(pose.warn.some((w) => w.includes(behindHeel ? '重心落在腳跟後方' : '重心落在腳尖前方')),
        `${body.heightM} m 腰帶蹲 e=${e} 超出腳掌應立即警告`);
    }
    // 同一姿勢的前後平衡提示合併為一句（不含膝路徑與截斷提示）。
    const balWarns = pose.warn.filter((w) => !w.includes('水平面方向差') && !w.includes('超過總重 50% 上限'));
    assert.ok(balWarns.length <= 1, `${body.heightM} m 腰帶蹲 e=${e} 前後平衡提示應合併為一句，實得 ${balWarns.length} 句`);
  }
  assert.equal(offMidCount, EXPECTED_BELT_OFF_MID.get(body.heightM),
    `${body.heightM} m 腰帶蹲偏離足中段 >1 cm 點數須與已知問題一致`);
  assert.equal(outsideCount, EXPECTED_BELT_OUTSIDE.get(body.heightM),
    `${body.heightM} m 腰帶蹲超出腳掌點數須與已知問題一致`);

  // 軀幹前傾參數：phi 只由 torso 與 e 決定（含深度全蹲 1.0 + 45°，驗證已移除 165° 軀幹—大腿限制）。
  for (const torso of [0, 15, 30, 45]) {
    for (const ankleDfCap of ['off', '30']) {
      const pDeep = analyze('beltsquat', { ...belt, depth: 1, torso, ankleDfCap }, 1).pose;
      assert.ok(Math.abs(deg(pDeep.phi) - torso) <= 1e-9,
        `${body.heightM} m 腰帶蹲 torso=${torso}° cap=${ankleDfCap} 底點 phi 應等於 ${torso}°`);
    }
  }

  // 當所需扶手垂直力小於總重 50% 上限時，將 handAssist 設為該值應讓實際 pose.cop 精確回到足中段。
  const eCheck = 0.4;
  const rMid0 = analyze('beltsquat', belt, eCheck).pose;
  if (rMid0.requiredHandKg > 0 && rMid0.requiredHandKg * G < 0.5 * totalDownOf(rMid0, body, belt.load)) {
    const rMidBal = analyze('beltsquat', { ...belt, handAssist: rMid0.requiredHandKg }, eCheck).pose;
    assert.ok(Math.abs(rMidBal.cop[2] - footMidZ(rMidBal)) <= 1e-5,
      `${body.heightM} m 腰帶蹲施加所需扶手力 ${rMid0.requiredHandKg.toFixed(1)} kg 應回到足中段`);
  }

  // 審查 5：掃多個踝上限與行程 e，收緊踝上限時偏離足中段與所需扶手力皆須單調不減。
  const caps = ['off', '40', '35', '30', '25'];
  for (const e of [0, 0.25, 0.5, 0.75, 1]) {
    let prevErr = -Infinity, prevReq = -Infinity;
    for (const ankleDfCap of caps) {
      const pCap = analyze('beltsquat', { ...belt, ankleDfCap }, e).pose;
      const rearErr = footMidZ(pCap) - pCap.cop[2];
      const req = pCap.requiredHandKg ?? Infinity;
      assert.ok(rearErr >= prevErr - 1e-6,
        `${body.heightM} m 腰帶蹲 e=${e} cap=${ankleDfCap} 偏腳跟量應隨收緊踝上限單調不減`);
      assert.ok(req >= prevReq - 1e-6,
        `${body.heightM} m 腰帶蹲 e=${e} cap=${ankleDfCap} 所需扶手力應隨收緊踝上限單調不減`);
      prevErr = rearErr; prevReq = req;
    }
  }

  // 審查 2：腰帶深蹲頂點與細步長連續性，以二階差分與 1% 區間總變化量作運動學依據標準。
  // 1) 軀幹角 phi = rad(torso)·e 為嚴格線性，故二階差分 |Δ²phi| ≤ 1e-9°、任 1% 區間總變化量等於 0.01·torso；
  // 2) 骨盆位移：任 1% 區間總位移不得超過純幾何弧長上界 (Lt·gam(1) + Ls·rad(41))·0.01；
  //    二階差分在小腿角碰觸 45° 上限之 C0 轉折處受 Ls·|Δ(dθ/de)|·Δe ≤ Ls·2.0·1e-3 約束（2 m 身材 ≤ 0.9 mm）。
  const p0 = analyze('beltsquat', belt, 0).pose;
  const pTiny = analyze('beltsquat', belt, 1e-6).pose;
  assert.ok(Math.abs(deg(pTiny.phi - p0.phi)) < 0.01, `${body.heightM} m 腰帶蹲頂點 phi 不連續`);
  assert.ok(Math.hypot(pTiny.Pc[1] - p0.Pc[1], pTiny.Pc[2] - p0.Pc[2]) < 1e-5, `${body.heightM} m 腰帶蹲頂點骨盆位置不連續`);
  const Ncont = 1000;
  const contPoses = Array.from({ length: Ncont + 1 }, (_, i) => analyze('beltsquat', belt, i / Ncont).pose);
  const gam1 = (70 + (118 - 70) * belt.depth) * Math.PI / 180;
  const pcSpan1PctMm = (body.Lt * gam1 + body.Ls * (41 * Math.PI / 180)) * 0.01 * 1000;
  const pcSecondDiffBoundMm = body.Ls * 2.0 * (1 / Ncont) * 1000;
  for (let i = 1; i <= Ncont; i++) {
    const cur = contPoses[i], prev = contPoses[i - 1];
    if (i >= 2) {
      const prev2 = contPoses[i - 2];
      const ddPhi = Math.abs(deg(cur.phi - 2 * prev.phi + prev2.phi));
      const ddPcMm = Math.hypot(
        cur.Pc[1] - 2 * prev.Pc[1] + prev2.Pc[1],
        cur.Pc[2] - 2 * prev.Pc[2] + prev2.Pc[2],
      ) * 1000;
      assert.ok(ddPhi <= 1e-9, `${body.heightM} m 腰帶蹲 e=${(i / Ncont).toFixed(3)} phi 二階差分 ${ddPhi} > 1e-9°`);
      assert.ok(ddPcMm <= pcSecondDiffBoundMm,
        `${body.heightM} m 腰帶蹲 e=${(i / Ncont).toFixed(3)} 骨盆二階差分 ${ddPcMm.toFixed(3)} mm > ${pcSecondDiffBoundMm.toFixed(3)} mm`);
    }
    if (i >= 10) {
      const past = contPoses[i - 10];
      const spanPhi = Math.abs(deg(cur.phi - past.phi));
      const spanPcMm = Math.hypot(cur.Pc[1] - past.Pc[1], cur.Pc[2] - past.Pc[2]) * 1000;
      assert.ok(Math.abs(spanPhi - belt.torso * 0.01) <= 1e-9,
        `${body.heightM} m 腰帶蹲 1% 區間 phi 變化 ${spanPhi.toFixed(4)}° ≠ ${(belt.torso * 0.01).toFixed(4)}°`);
      assert.ok(spanPcMm <= pcSpan1PctMm,
        `${body.heightM} m 腰帶蹲 1% 區間骨盆位移 ${spanPcMm.toFixed(3)} mm > 弧長上界 ${pcSpan1PctMm.toFixed(3)} mm`);
    }
  }

  // 扶手輔助：掃描 e × 踝上限 × 負重 × 扶手設定；手力必須嚴格等於設定值（含 50% 上限），超出腳掌立即警告，且提示偏移數值與實際 pose.cop 一致。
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
  // 審查 3：扶手輔助 > 0 時，提示中的偏移公分必須對應實際 pose.cop 而非不含手力的系統重心。
  const rAssist0 = analyze('beltsquat', { ...belt, handAssist: 0 }, 0.8).pose;
  const rAssist25 = analyze('beltsquat', { ...belt, handAssist: 25 }, 0.8).pose;
  const expectedCm25 = Math.abs(rAssist25.cop[2] - footMidZ(rAssist25)) * 100;
  const expectedHeel25 = (rAssist25.R.heel[2] - rAssist25.cop[2]) * 100;
  const expectedText25 = expectedHeel25 > 1e-7
    ? `超出腳跟 ${expectedHeel25.toFixed(1)} cm`
    : `偏腳跟 ${expectedCm25.toFixed(1)} cm`;
  assert.ok(rAssist25.cop[2] > rAssist0.cop[2], `${body.heightM} m 扶手 25 kg 應使實際壓力中心前移`);
  assert.ok(rAssist25.warn.some((w) => w.includes(expectedText25)),
    `${body.heightM} m 扶手 25 kg 提示應對應實際 pose.cop（預期含「${expectedText25}」，實得 ${JSON.stringify(rAssist25.warn)}）`);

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

  // 審查 4：鐘擺壓力中心邊界與超出腳掌（無 2 cm 延遲）警告路徑測試。
  const pendHeelEdge = analyze('pendulumsquat', { ...pend, push: 0 }, 0.5).pose;
  const pendToeEdge = analyze('pendulumsquat', { ...pend, push: 1 }, 0.5).pose;
  assert.ok(!pendHeelEdge.warn.some((w) => w.includes('重心落在腳跟後方')), `${body.heightM} m 鐘擺 push=0 在邊界上不誤報`);
  assert.ok(!pendToeEdge.warn.some((w) => w.includes('重心落在腳尖前方')), `${body.heightM} m 鐘擺 push=1 在邊界上不誤報`);
  const pendBehind = analyze('pendulumsquat', { ...pend, push: -0.05 }, 0.5).pose;
  const pendAhead = analyze('pendulumsquat', { ...pend, push: 1.05 }, 0.5).pose;
  assert.ok(pendBehind.warn.some((w) => w.includes('重心落在腳跟後方')),
    `${body.heightM} m 鐘擺 push=-0.05 超出腳跟（<2 cm）應立即警告`);
  assert.ok(pendAhead.warn.some((w) => w.includes('重心落在腳尖前方')),
    `${body.heightM} m 鐘擺 push=1.05 超出腳尖（<2 cm）應立即警告`);
});

// 審查 1 與審查 6 的所有重現組合：手力等於設定值，超出腳跟立即警告（無 2 cm 延遲），且單姿勢平衡提示合併成一句。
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
  const balWarns = r.pose.warn.filter((w) => !w.includes('水平面方向差') && !w.includes('超過總重 50% 上限'));
  assert.ok(balWarns.length <= 1, `審查重現組合 ${body.heightM} m ${JSON.stringify(override)} e=${e} 平衡提示應合併為一句`);
});
withBody(b175, () => {
  // 驗證無 2 cm 延遲：預設 1.75 m e=1 超出腳跟僅約 0.4 cm（<2 cm），立即觸發警告。
  const r = analyze('beltsquat', defaultParams('beltsquat'), 1);
  assert.ok(r.pose.cop[2] < r.pose.R.heel[2] && r.pose.cop[2] > r.pose.R.heel[2] - 0.02,
    '審查 6 重現：預設 1.75 m e=1 應超出腳跟但小於 2 cm');
  assert.ok(r.pose.warn.some((w) => w.includes('重心落在腳跟後方')),
    '審查 6 重現：一超出腳跟即應顯示警告');
  // 加上 ankleDfCap=30° 時，踝上限與腳跟警告及所需扶手力合併成同一句。
  const rCap = analyze('beltsquat', { ...defaultParams('beltsquat'), ankleDfCap: '30' }, 1);
  assert.equal(rCap.pose.warn.length, 1, '踝上限與前後平衡提示應合併成一句');
  assert.ok(rCap.pose.warn[0].includes('踝背屈已達設定上限 30°') && rCap.pose.warn[0].includes('重心落在腳跟後方') && rCap.pose.warn[0].includes('需扶手約'),
    '合併提示應包含踝上限、腳跟越界與所需扶手力');
});

console.log('新增器械握把軌跡、腰帶深蹲平衡／連續性／扶手反力、鐘擺深蹲轉軸力矩與頂端歸一化／越界警告、T 槓圓弧 PASS');
