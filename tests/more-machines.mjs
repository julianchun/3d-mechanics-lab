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
});

console.log('新增器械握把軌跡、T 槓圓弧及三身材平衡 PASS');
