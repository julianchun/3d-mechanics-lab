// 階段 0 不變量：雙側分析須重現半身結果；鏡像交換側別；接觸反力須平衡。
import assert from 'node:assert/strict';
import { add, analyze, analyzeBilateral, BODY, cross, defaultParams, LIFTS, limbView, mul, norm, solveContacts, trunkFrame3 } from '../src/biomech.js';
import { CATALOG } from '../src/catalog.js';

const TOL = 1e-9;
const near = (actual, expected, label) => {
  assert.ok(Number.isFinite(actual) && Math.abs(actual - expected) <= TOL,
    `${label}: ${actual} ≠ ${expected}`);
};
const compare = (actual, expected, label) => {
  assert.deepEqual(Object.keys(actual).sort(), Object.keys(expected).sort(), `${label} 欄位`);
  for (const [key, value] of Object.entries(expected)) near(actual[key], value, `${label}.${key}`);
};
const compareAnalysis = (actual, expected, label) => {
  compare(actual.dem, expected.dem, `${label}.dem`);
  compare(Object.fromEntries(Object.entries(actual.mus).map(([id, m]) => [id, m.a])),
    Object.fromEntries(Object.entries(expected.mus).map(([id, m]) => [id, m.a])), `${label}.mus`);
};

const selectable = CATALOG.filter((c) => !c.planned && LIFTS[c.lift] && !LIFTS[c.lift].unilateral);
assert.equal(selectable.length, 75, '可選清單項目數');
for (const c of selectable) for (const e of [0, 0.25, 0.5, 0.75, 1]) {
  const P = { ...defaultParams(c.lift), ...c.set };
  const legacy = analyze(c.lift, P, e);
  const bilateral = analyzeBilateral(c.lift, P, e);
  assert.ok(bilateral.pose.L, `${c.id}@${e} 缺左肢`);
  assert.ok(bilateral.forces.every((f) => ['R', 'L', 'mid'].includes(f.side)), `${c.id}@${e} 缺力的側別`);
  for (const side of ['R', 'L']) compareAnalysis(bilateral[side], legacy, `${c.id}@${e}.${side}`);
}

const mirrorX = (v) => [-v[0], v[1], v[2]];
const mirrorAxialX = (v) => [v[0], -v[1], -v[2]];
const mirrorLimb = (limb) => Object.fromEntries(Object.entries(limb).map(([key, value]) =>
  [key, Array.isArray(value) && value.length === 3
    ? (key === 'hinge' || key === 'hipAbdAxis' ? mirrorAxialX(value) : mirrorX(value)) : value]));
const swapMirror = ({ pose, forces }) => {
  const mirrored = { ...pose, R: mirrorLimb(pose.L), L: mirrorLimb(pose.R) };
  for (const key of ['Pc', 'SC', 'u', 'f'])
    if (pose[key]) mirrored[key] = mirrorX(pose[key]);
  if (pose.lat) mirrored.lat = mirrorAxialX(pose.lat);
  return { pose: mirrored, forces: forces.map((f) => ({ ...f, p: mirrorX(f.p), F: mirrorX(f.F),
    side: f.side === 'R' ? 'L' : f.side === 'L' ? 'R' : 'mid' })) };
};
for (const [id, field] of [['squat-high', 'knee'], ['db-curl', 'elbow']]) {
  const c = selectable.find((entry) => entry.id === id), P = { ...defaultParams(c.lift), ...c.set };
  const base = analyzeBilateral(c.lift, P, 0.5);
  const pose = { ...base.pose, R: { ...base.pose.R }, L: { ...base.pose.L } };
  pose.L[field] = [...pose.L[field]];
  pose.L[field][2] += 0.025;
  if (id === 'db-curl') { pose.R.foreRot = 0.2; pose.L.foreRot = -0.3; }
  const forces = base.forces.map((f) => f.side === 'L' ? { ...f, F: f.F.map((v) => v * 1.15) } : f);
  const original = analyzeBilateral(c.lift, P, 0.5, { pose, forces });
  const swapped = analyzeBilateral(c.lift, P, 0.5, swapMirror({ pose, forces }));
  compareAnalysis(swapped.R, original.L, `${id} 鏡像右側`);
  compareAnalysis(swapped.L, original.R, `${id} 鏡像左側`);
}

// 中線力分成兩半；兩側局部姿勢欄位分別覆蓋共用欄位。
{
  const c = selectable.find((entry) => entry.id === 'db-curl'), P = { ...defaultParams(c.lift), ...c.set };
  const base = analyzeBilateral(c.lift, P, 0.5);
  const force = { p: [0, 1, 0], F: [4, -20, 6], region: 'fore', side: 'mid' };
  const pose = { ...base.pose, R: { ...base.pose.R, foreRot: 0.2 }, L: { ...base.pose.L, foreRot: -0.3 } };
  const right = limbView(pose, [force], 'R'), left = limbView(pose, [force], 'L');
  assert.equal(right.pose.foreRot, 0.2);
  assert.equal(left.pose.foreRot, -0.3);
  assert.deepEqual(right.forces[0].F, [2, -10, 3]);
  assert.deepEqual(left.forces[0].F, [-2, -10, 3]);
}

// 舊平面軀幹的零角度路徑逐欄位相同；非零角度維持正交座標。
{
  const Pc = [0, 0.9, 0], u = [0, Math.cos(0.3), Math.sin(0.3)], lat = [1, 0, 0];
  const frame = trunkFrame3(Pc, { flex: 0.3 });
  assert.deepEqual(frame, { Pc, u, f: norm(cross(lat, u)), lat, SC: add(Pc, mul(u, BODY.Ltr)) });
  const tilted = trunkFrame3([0, 0.9, 0], { flex: 0.3, side: 0.2, rot: -0.1 });
  for (const axis of ['u', 'f', 'lat']) near(Math.hypot(...tilted[axis]), 1, `軀幹 ${axis} 單位長`);
  for (const [a, b] of [['u', 'f'], ['u', 'lat'], ['f', 'lat']])
    near(tilted[a].reduce((sum, v, i) => sum + v * tilted[b][i], 0), 0, `軀幹 ${a}·${b}`);
}

const balanced = (result, label) => {
  assert.ok(result.ok, `${label}: ${result.warnings.join('、')}`);
  for (const axis of ['F', 'M']) result.residual[axis].forEach((v, i) => near(v, 0, `${label} ${axis}[${i}]`));
};
{
  const triangle = solveContacts([{ p: [0, 0, 0] }, { p: [1, 0, 0] }, { p: [0, 0, 1] }],
    { F: [0, -100, 0], M: [30, 0, -20] });
  balanced(triangle, '三點垂直反力');
  [50, 20, 30].forEach((value, i) => near(triangle.forces[i].F[1], value, `三點分配 ${i}`));

  const two = [{ p: [-1, 0, 0] }, { p: [1, 0, 0] }];
  balanced(solveContacts(two, { F: [0, -100, 0], M: [0, 0, 0] }), '兩點支撐');
  const outside = solveContacts(two, { F: [0, -100, 0], M: [10, 0, 0] });
  assert.equal(outside.ok, false, '兩點支撐線外應報未平衡');

  const four = solveContacts([[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, z]) => ({ p: [x, 0, z] })),
    { F: [0, -100, 0], M: [0, 0, 0] });
  balanced(four, '四點最小力平方');
  four.forces.forEach((f, i) => near(f.F[1], 25, `四點分配 ${i}`));
  const active = solveContacts([[-1, -1], [1, -1], [-1, 1], [1, 1], [5, 0]]
    .map(([x, z]) => ({ p: [x, 0, z] })), { F: [0, -100, 0], M: [0, 0, 50] });
  assert.ok(active.warnings.some((w) => w.includes('離地')), '非負限制應移除離地接觸');
  near(active.forces[4].F[1], 0, '離地接觸垂直力');
  for (const axis of ['F', 'M']) active.residual[axis].forEach((v, i) => near(v, 0, `非負限制 ${axis}[${i}]`));

  const paired = solveContacts([
    { p: [-1, 0, 0], components: ['y', 'z'], mu: 0.5 },
    { p: [1, 0, 0], components: ['y', 'z'], mu: 0.5 },
  ], { F: [0, -100, 0], M: [0, -20, 0] }, { pairs: [{ a: 0, b: 1, axis: 'z', value: 10 }] });
  balanced(paired, '成對水平力');
  near(paired.forces[0].F[2], 10, '水平力前側');
  near(paired.forces[1].F[2], -10, '水平力後側');

  const shareContacts = [-0.1, 0.1].map((x) => ({ p: [x, 0, 0], components: ['x', 'y', 'z'], mu: 0.5 }));
  const shared = solveContacts(shareContacts, { F: [20, -100, 10], M: [0, 0, 0] });
  balanced(shared, '水平外力按垂直份額');
  shared.forces.forEach((f, i) => {
    near(f.F[0], -10, `水平 X 分配 ${i}`);
    near(f.F[1], 50, `垂直分配 ${i}`);
    near(f.F[2], -5, `水平 Z 分配 ${i}`);
  });
  const slipping = solveContacts(shareContacts.map((c) => ({ ...c, mu: 0.5 })),
    { F: [80, -100, 0], M: [0, 0, 0] });
  assert.ok(slipping.warnings.some((w) => w.includes('摩擦錐')), '超出摩擦錐應警告');

  // 自訂法向／切向基底（dirs）：使用真正傾斜（非座標軸方向）的背墊法向與斜足板法／切向共同平衡。
  const plateRad = 15 * Math.PI / 180, padRad = 20 * Math.PI / 180;
  const fUp = [0, Math.cos(plateRad), -Math.sin(plateRad)];
  const fTan = [0, Math.sin(plateRad), Math.cos(plateRad)];
  const nPad = [0, Math.sin(padRad), Math.cos(padRad)];
  const footContacts = [
    { p: [0.2, 0.1, 0.25], dirs: [fUp, fTan], normal: fUp, mu: 0.5 },
    { p: [-0.2, 0.1, 0.25], dirs: [fUp, fTan], normal: fUp, mu: 0.5 },
  ];
  const padContacts = [
    { p: [0.2, 1.0, -0.35], dirs: [nPad], normal: nPad, bilateral: false },
    { p: [-0.2, 1.0, -0.35], dirs: [nPad], normal: nPad, bilateral: false },
  ];
  const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const wrenchFor = (fn, ft, nb) => {
    const fFoot = add(mul(fUp, fn), mul(fTan, ft)), fPad = mul(nPad, nb);
    const all = [
      [footContacts[0].p, fFoot], [footContacts[1].p, fFoot],
      [padContacts[0].p, fPad], [padContacts[1].p, fPad],
    ];
    return {
      F: all.reduce((s, [, f]) => s.map((v, i) => v - f[i]), [0, 0, 0]),
      M: all.reduce((s, [p, f]) => s.map((v, i) => v - cross(p, f)[i]), [0, 0, 0]),
    };
  };
  const tilted = solveContacts([...footContacts, ...padContacts], wrenchFor(100, 20, 30), { horizontal: 'free' });
  balanced(tilted, '真正傾斜的背墊與足板自訂基底');
  near(dot3(tilted.forces[2].F, nPad), 30, '斜背墊正向受壓');
  near(Math.hypot(...add(tilted.forces[2].F, mul(nPad, -30))), 0, '斜背墊無非零切向分量');
  near(dot3(tilted.forces[0].F, fUp), 100, '斜足板法向');
  near(dot3(tilted.forces[0].F, fTan), 20, '斜足板切向');
  const pullPad = solveContacts([...footContacts, ...padContacts], wrenchFor(100, 10, -30), { horizontal: 'free' });
  assert.ok(pullPad.warnings.some((w) => w.includes('離地')), '單向斜背墊不可產生吸拉反力');
  near(Math.hypot(...pullPad.forces[2].F), 0, '離墊斜背墊反力歸零');
  const slipFoot = solveContacts([...footContacts, ...padContacts], wrenchFor(100, 70, 30), { horizontal: 'free' });
  assert.ok(slipFoot.warnings.some((w) => w.includes('摩擦錐')), '斜足板超出摩擦錐應警告');
}

console.log(`雙側架構 PASS：${selectable.length} 項 × 5 點，鏡像與接觸平衡殘差 ≤ ${TOL}`);
