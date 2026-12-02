// 三維準靜態接觸：wrench 是其他外力對世界原點的合力 F 與合力矩 M。
// contacts[i] = {p, components:['x','y','z'], normal, mu, bilateral}；預設只傳垂直力。
// closure.pairs = [{a,b,axis,value}] 表示 a、b 上大小相反的已指定水平力。
// closure.horizontal='verticalShare'（預設）按垂直份額分攤外部水平力；'free' 取最小力平方。
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const AXIS = { x: 0, y: 1, z: 2 };

function minimumNorm(columns, target) {
  const gram = Array.from({ length: 6 }, (_, i) => Array.from({ length: 7 }, (_, j) =>
    j === 6 ? target[i] : columns.reduce((sum, col) => sum + col[i] * col[j], 0)));
  const scale = Math.max(1, ...gram.flatMap((row) => row.slice(0, 6).map(Math.abs)));
  let rank = 0;
  const pivots = [];
  for (let c = 0; c < 6; c++) {
    let pivot = rank;
    for (let r = rank + 1; r < 6; r++) if (Math.abs(gram[r][c]) > Math.abs(gram[pivot][c])) pivot = r;
    if (Math.abs(gram[pivot][c]) <= 1e-13 * scale) continue;
    [gram[rank], gram[pivot]] = [gram[pivot], gram[rank]];
    const d = gram[rank][c];
    for (let j = c; j <= 6; j++) gram[rank][j] /= d;
    for (let r = 0; r < 6; r++) if (r !== rank) {
      const k = gram[r][c];
      for (let j = c; j <= 6; j++) gram[r][j] -= k * gram[rank][j];
    }
    pivots.push(c);
    rank++;
  }
  const lambda = Array(6).fill(0);
  pivots.forEach((c, i) => { lambda[c] = gram[i][6]; });
  return columns.map((col) => col.reduce((sum, v, i) => sum + v * lambda[i], 0));
}

export function solveContacts(contacts, wrench, closure = {}) {
  if (!contacts.length) throw new Error('至少需要一個接觸點');
  const externalF = wrench.F || [0, 0, 0], externalM = wrench.M || [0, 0, 0];
  const allowed = contacts.map((c) => c.dirs ? null : (c.components || ['y']));
  const fixed = contacts.map(() => [0, 0, 0]);
  for (const { a, b, axis, value } of closure.pairs || []) {
    if (a === b || !contacts[a] || !contacts[b] || !['x', 'z'].includes(axis) || !Number.isFinite(value))
      throw new Error('成對水平力的接觸點、方向或大小無效');
    if (!allowed[a]?.includes(axis) || !allowed[b]?.includes(axis)) throw new Error('接觸點不可傳遞指定的成對水平力');
    fixed[a][AXIS[axis]] += value;
    fixed[b][AXIS[axis]] -= value;
  }
  const horizontal = closure.horizontal || 'verticalShare';
  const columns = [], owners = [];
  for (let i = 0; i < contacts.length; i++) {
    if (contacts[i].dirs) {
      contacts[i].dirs.forEach((dir, idx) => {
        columns.push([...dir, ...cross(contacts[i].p, dir)]);
        owners.push({ i, dir, isNormal: idx === 0 });
      });
      continue;
    }
    for (const axis of allowed[i]) {
      if (!(axis in AXIS)) throw new Error(`未知力分量：${axis}`);
      if (horizontal === 'verticalShare' && axis !== 'y' && externalF[1] !== 0 &&
          contacts.every((_, j) => allowed[j]?.includes(axis))) continue;
      const f = [0, 0, 0]; f[AXIS[axis]] = 1;
      columns.push([...f, ...cross(contacts[i].p, f)]);
      owners.push({ i, axis });
    }
  }
  if (horizontal !== 'free' && horizontal !== 'verticalShare') throw new Error('未知水平力封閉方式');
  // 全部接觸點可傳遞該水平分量時，Fh_i/Fy_i = -Fh_external/(-Fy_external)。
  if (horizontal === 'verticalShare' && externalF[1] !== 0) {
    for (let i = 0; i < contacts.length; i++) {
      const item = owners.find((o) => o.i === i && o.axis === 'y');
      if (!item) continue;
      const col = columns[owners.indexOf(item)];
      for (const axis of ['x', 'z']) if (contacts.every((_, j) => allowed[j]?.includes(axis))) {
        const ratio = externalF[AXIS[axis]] / externalF[1];
        const f = [0, 0, 0]; f[AXIS[axis]] = ratio;
        const moment = cross(contacts[i].p, f);
        for (let k = 0; k < 3; k++) { col[k] += f[k]; col[k + 3] += moment[k]; }
      }
    }
  }
  const fixedF = fixed.reduce((s, f) => s.map((v, j) => v + f[j]), [0, 0, 0]);
  const fixedM = contacts.reduce((s, c, i) => s.map((v, j) => v + cross(c.p, fixed[i])[j]), [0, 0, 0]);
  const target = [...externalF.map((v, i) => -v - fixedF[i]), ...externalM.map((v, i) => -v - fixedM[i])];
  const active = new Set(columns.map((_, i) => i));
  const values = Array(columns.length).fill(0);
  const warnings = [];
  for (let iteration = 0; iteration <= contacts.length; iteration++) {
    const ids = [...active];
    const solved = minimumNorm(ids.map((j) => columns[j]), target);
    ids.forEach((j, k) => { values[j] = solved[k]; });
    let worst = -1, mostNegative = -1e-10;
    for (const j of ids) {
      const o = owners[j];
      const isNormal = o.dir ? o.isNormal : o.axis === 'y';
      if (isNormal && !contacts[o.i].bilateral && values[j] < mostNegative) {
        worst = j; mostNegative = values[j];
      }
    }
    if (worst < 0) break;
    const dropContact = owners[worst].i;
    warnings.push(`接觸點 ${dropContact} 離地`);
    if (owners[worst].dir) {
      for (const j of ids) if (owners[j].i === dropContact) { active.delete(j); values[j] = 0; }
    } else {
      active.delete(worst); values[worst] = 0;
    }
  }
  const forces = contacts.map((c, i) => ({ ...c, F: [...fixed[i]] }));
  owners.forEach(({ i, axis, dir }, j) => {
    const v = values[j];
    if (dir) {
      for (let k = 0; k < 3; k++) forces[i].F[k] += v * dir[k];
      return;
    }
    forces[i].F[AXIS[axis]] += v;
    if (horizontal === 'verticalShare' && axis === 'y' && externalF[1] !== 0)
      for (const h of ['x', 'z']) if (contacts.every((_, k) => allowed[k]?.includes(h)))
        forces[i].F[AXIS[h]] += v * externalF[AXIS[h]] / externalF[1];
  });
  const totalF = forces.reduce((s, c) => s.map((v, j) => v + c.F[j]), [...externalF]);
  const totalM = forces.reduce((s, c) => s.map((v, j) => v + cross(c.p, c.F)[j]), [...externalM]);
  for (let i = 0; i < forces.length; i++) {
    const c = forces[i], n = contacts[i].normal || [0, 1, 0], N = dot(c.F, n);
    const tangent = Math.hypot(...c.F.map((v, j) => v - N * n[j]));
    if (!contacts[i].bilateral && N < -1e-9) warnings.push(`接觸點 ${i} 離地`);
    if (contacts[i].mu !== undefined && tangent > contacts[i].mu * Math.max(0, N) + 1e-9)
      warnings.push(`接觸點 ${i} 超出摩擦錐`);
  }
  const residual = { F: totalF, M: totalM };
  if ([...totalF, ...totalM].some((v) => Math.abs(v) > 1e-9)) warnings.push('合力或合力矩未平衡');
  return { forces, residual, ok: warnings.length === 0, warnings };
}
