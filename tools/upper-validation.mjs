// 肩推與拉類研究指標：僅讀取模型姿勢、接觸力，不改產品力學設定。
import { BODY, MACHINES, forcesOf, solvePose } from '../src/biomech.js';

const G = 9.81;
const deg = (x) => x * 180 / Math.PI;
const sub = (a, b) => a.map((x, i) => x - b[i]);
const dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const length = (v) => Math.hypot(...v);
const clamp = (x) => Math.max(-1, Math.min(1, x));

export const upperMetrics = new Set([
  'elbowFlexionRom', 'trunkFlexionRom', 'barShoulderApRange', 'barShoulderSiRange',
  'shoulderMomentPeakBw', 'shoulderPlaneRom', 'shoulderAxialRom', 'scapularProtractionRom',
]);
const noModel = new Set(['shoulderPlaneRom', 'shoulderAxialRom', 'scapularProtractionRom']);

// 下拉／坐姿划船以固定堆疊公斤數計算，BAR_RATIO 不會改變它們的負重。
// 研究以個人體重百分比配重；暫時覆寫堆疊重量，運算後立即還原。
export function withUpperStack(lift, fraction, run) {
  if (fraction === undefined) return run();
  if (!['pulldown', 'cablerow'].includes(lift) || !Number.isFinite(fraction) || fraction <= 0) {
    throw new Error(`無效上肢滑輪負重：${lift}/${fraction}`);
  }
  const machine = MACHINES[lift], previous = machine.stackKg;
  try {
    machine.stackKg = BODY.mass * fraction;
    return run();
  } finally {
    machine.stackKg = previous;
  }
}

function at(lift, params, e) {
  const pose = solvePose(lift, params, e);
  if (!pose.ok) throw new Error(`${lift} 姿勢失敗，e=${e.toFixed(3)}：${pose.conflict || ''}`);
  return pose;
}

function elbowFlexion(pose) {
  const { shoulder, elbow, hand } = pose.R;
  const upper = sub(elbow, shoulder), forearm = sub(hand, elbow);
  return deg(Math.acos(clamp(dot(upper, forearm) / (length(upper) * length(forearm)))));
}

// analyze().joints.shoulder 使用相同「上臂＋前臂外力繞肩的向量長度」；
// 直接取外力可避免群體全程重做肌肉最佳化，且維持同一肩力矩定義。
function shoulderMoment(lift, params, pose) {
  const shoulder = pose.R.shoulder, moment = [0, 0, 0];
  for (const force of forcesOf(pose, params, lift)) {
    if (!['upper', 'fore'].includes(force.region)) continue;
    const part = cross(sub(force.p, shoulder), force.F);
    for (let i = 0; i < 3; i++) moment[i] += part[i];
  }
  // 原表 Nm/BW 的 BW 為以 kg 報告的體重數值（見驗證文件的量綱核對）。
  return length(moment) / BODY.mass;
}

export function upperValue(lift, measure, params, poseCache = null) {
  const { metric, sample } = measure;
  if (!upperMetrics.has(metric)) throw new Error(`未支援上肢指標：${metric}`);
  if (noModel.has(metric)) return { value: null, atE: 1 };
  if (sample.type !== 'range' && sample.type !== 'peak') throw new Error(`上肢指標不支援 ${sample.type}`);
  const values = [];
  for (let i = 0; i <= 400; i++) {
    let pose = poseCache?.get(i);
    if (!pose) {
      pose = at(lift, params, i / 400);
      poseCache?.set(i, pose);
    }
    const shoulder = pose.R.shoulder;
    let value;
    if (metric === 'elbowFlexionRom') value = elbowFlexion(pose);
    else if (metric === 'trunkFlexionRom') value = deg(pose.phi);
    else if (metric === 'barShoulderApRange') value = pose.bar[2] - shoulder[2];
    else if (metric === 'barShoulderSiRange') value = pose.bar[1] - shoulder[1];
    else value = shoulderMoment(lift, params, pose);
    if (!Number.isFinite(value)) throw new Error(`${lift}/${metric} 非有限數`);
    values.push(value);
  }
  if (sample.type === 'range') return { value: Math.max(...values) - Math.min(...values), atE: 1 };
  const value = Math.max(...values);
  return { value, atE: values.indexOf(value) / 400 };
}
