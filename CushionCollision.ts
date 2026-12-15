import { BALL } from '../../app/GameConfig';
import { CUSHIONS } from '../table/CushionGeometry';
import type { PhysicsBall } from './PhysicsBall';
import { PHYSICS as P } from './PhysicsConfig';
export function collideCushions({ position: p, velocity: v, angularVelocity: w }: PhysicsBall) {
  let hit = false;
  for (const c of CUSHIONS) for (const [i, j] of [[0, 1], [1, 2], [3, 0]]) {
    const [ax, az] = c[i], ex = c[j][0] - ax, ez = c[j][1] - az;
    const t = Math.max(0, Math.min(1, ((p.x - ax) * ex + (p.z - az) * ez) / (ex * ex + ez * ez)));
    const dx = p.x - ax - ex * t, dz = p.z - az - ez * t, d = Math.hypot(dx, dz);
    if (d >= BALL.radius || !d) continue;
    const nx = dx / d, nz = dz / d; p.x += nx * (BALL.radius - d); p.z += nz * (BALL.radius - d);
    const vn = v.x * nx + v.z * nz; if (vn >= 0) continue;
    const vt = (-v.x * nz + v.z * nx) * (1 - P.cushionFriction) + w.y * P.sideToCushion, out = -vn * P.cushionE;
    v.x = out * nx - vt * nz; v.z = out * nz + vt * nx;
    w.x = v.x * 0.6; w.z = v.z * 0.6; w.y *= 0.6; hit = true;
  }
  return hit;
}
