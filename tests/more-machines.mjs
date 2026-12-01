// 新器械的可及範圍、握把軌跡及站姿平衡檢查。
import assert from 'node:assert/strict';
import { analyze, createBody, defaultParams, footMidZ, withBody } from '../src/biomech.js';

const bodies = [
  createBody({ heightM: 1.5, massKg: 50, sex: 'female' }),
  createBody(),
  createBody({ heightM: 2, massKg: 110, sex: 'male' }),
];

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
  const belt = defaultParams('beltsquat');
  for (let i = 0; i <= 20; i++) {
    const e = i / 20;
    const res = analyze('beltsquat', belt, e);
    const { pose } = res;
    assert.ok(pose.ok, `${body.heightM} m 腰帶蹲 e=${e} 姿勢可達`);
    assert.ok(pose.cop[2] >= pose.R.heel[2] - 1e-9 && pose.cop[2] <= pose.R.toe[2] + 1e-9,
      `${body.heightM} m 腰帶蹲 e=${e} 壓力中心落在腳掌內`);
    assert.ok(pose.contacts?.ok, `${body.heightM} m 腰帶蹲 e=${e} 接觸平衡`);
    assert.equal(pose.support.hand[1], 0, `${body.heightM} m 腰帶蹲預設扶手不出力`);
    assert.ok(!pose.warn.some((w) => w.includes('重心落在腳跟後方')), `${body.heightM} m 腰帶蹲無腳跟後方失衡`);
  }
  const beltBot = analyze('beltsquat', belt, 1);
  const squatBot = analyze('squat', { ...defaultParams('squat'), barPos: 'high' }, 1);
  assert.ok(beltBot.pose.phi < squatBot.pose.phi, `${body.heightM} m 腰帶蹲底點應比高槓深蹲直立`);

  let prevFoot = Infinity, prevHand = -1, prevVasti = Infinity;
  for (const handAssist of [0, 5, 10, 15, 20, 25]) {
    const r = analyze('beltsquat', { ...belt, handAssist }, 1);
    const { pose } = r;
    const maxRes = Math.max(...pose.contacts.residual.F.map(Math.abs), ...pose.contacts.residual.M.map(Math.abs));
    assert.ok(pose.ok && pose.contacts.ok && maxRes <= 1e-9, `${body.heightM} m 腰帶蹲扶手 ${handAssist} kg 平衡`);
    assert.ok(pose.cop[2] >= pose.R.heel[2] - 1e-9 && pose.cop[2] <= pose.R.toe[2] + 1e-9,
      `${body.heightM} m 腰帶蹲扶手 ${handAssist} kg 足底壓力中心`);
    assert.ok(pose.support.hand[1] > prevHand && pose.support.foot[1] < prevFoot && r.mus.vasti.a < prevVasti,
      `${body.heightM} m 腰帶蹲扶手 ${handAssist} kg 單調分攤`);
    prevHand = pose.support.hand[1]; prevFoot = pose.support.foot[1]; prevVasti = r.mus.vasti.a;
  }

  const pend = defaultParams('pendulumsquat');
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
    prevAlpha = pose.pendulumAlpha; prevLoad = pose.effectiveLoadKg;
  }
  const pend0 = analyze('pendulumsquat', pend, 0);
  const pend1 = analyze('pendulumsquat', pend, 1);
  assert.ok(pend1.pose.phi > pend0.pose.phi, `${body.heightM} m 鐘擺蹲背墊應隨擺臂轉動`);
  if (Math.abs(body.heightM - 1.75) < 1e-6) {
    assert.ok(Math.abs(pend0.pose.effectiveLoadKg - 70) < 0.2, '預設身材頂端等效阻力維持 70 kg');
    assert.ok(pend1.dem.trunkExt > 0, '預設身材底點軀幹伸展需求應為正');
  }
});

console.log('新增器械握把軌跡、腰帶深蹲平衡與扶手輔助、鐘擺深蹲接觸與阻力曲線、T 槓圓弧 PASS');
